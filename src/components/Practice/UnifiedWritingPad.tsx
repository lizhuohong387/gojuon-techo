import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Eraser,
  Eye,
  Grid,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import { KanjiVGData, loadKanjiVG } from '../../utils/kanjivg';
import {
  Point2D,
  evaluateUserStroke,
  sampleSvgPathElement,
} from '../../utils/strokeEvaluator';

export type WritingPadMode = 'guided' | 'free' | 'memory';

interface NormalizedPoint {
  x: number; // 0..1
  y: number; // 0..1
}

interface UnifiedWritingPadProps {
  char: string;
  hex: string;
  mode: WritingPadMode;
  isDark: boolean;
  showGrid?: boolean;
  showGuide?: boolean;
  onToggleGrid?: () => void;
  onToggleGuide?: () => void;
  onCompleteCharacter?: (mistakeCount: number) => void;
  onAttemptMistake?: () => void;
  autoDemoOnLoad?: boolean;
  maxWidthClass?: string;
}

export const UnifiedWritingPad: React.FC<UnifiedWritingPadProps> = ({
  char,
  hex,
  mode,
  isDark,
  showGrid = true,
  showGuide = true,
  onToggleGrid,
  onToggleGuide,
  onCompleteCharacter,
  onAttemptMistake,
  autoDemoOnLoad = false,
  maxWidthClass = 'max-w-[360px]',
}) => {
  const [svgData, setSvgData] = useState<KanjiVGData | null>(null);
  const [loading, setLoading] = useState(true);

  // Guided / memory step state
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'hint' | 'done';
    text: string;
  } | null>(null);
  const [memoryPeekStep, setMemoryPeekStep] = useState<number | null>(null);

  // Inline stroke demo animation state
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<'normal' | 'slow'>('normal');
  const [demoStrokeIdx, setDemoStrokeIdx] = useState(0);
  const [demoProgress, setDemoProgress] = useState(0);
  const [demoPenPos, setDemoPenPos] = useState<Point2D | null>(null);

  // Free drawing strokes state
  const [freeStrokeCount, setFreeStrokeCount] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hiddenPathRefs = useRef<(SVGPathElement | null)[]>([]);
  const sampledTargetsRef = useRef<Point2D[][]>([]);
  const pathLengthsRef = useRef<number[]>([]);

  const freeStrokesRef = useRef<NormalizedPoint[][]>([]);
  const activeStrokeRef = useRef<NormalizedPoint[] | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);

  const cancelDemoRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const width = Math.max(100, Math.floor(rect.width));
    const height = Math.max(100, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 3);

    if (
      canvas.width !== Math.round(width * dpr) ||
      canvas.height !== Math.round(height * dpr)
    ) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const inkColor = isDark ? '#F0EDE7' : '#1F2421';
    const activeColor = mode === 'free' ? inkColor : '#C84B31';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const baseWidth = Math.max(6, width * 0.034);

    const drawStroke = (pts: NormalizedPoint[], color: string) => {
      if (pts.length === 0) return;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x * width, pts[0].y * height, baseWidth * 0.52, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      ctx.beginPath();
      ctx.lineWidth = baseWidth;
      ctx.moveTo(pts[0].x * width, pts[0].y * height);
      for (let i = 1; i < pts.length - 1; i++) {
        const curr = pts[i];
        const next = pts[i + 1];
        const mx = ((curr.x + next.x) / 2) * width;
        const my = ((curr.y + next.y) / 2) * height;
        ctx.quadraticCurveTo(curr.x * width, curr.y * height, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x * width, last.y * height);
      ctx.stroke();
    };

    if (mode === 'free') {
      for (const stroke of freeStrokesRef.current) {
        drawStroke(stroke, inkColor);
      }
    }
    if (activeStrokeRef.current) {
      drawStroke(activeStrokeRef.current, activeColor);
    }

    ctx.restore();
  }, [isDark, mode]);

  // Reset state whenever character or mode changes
  useEffect(() => {
    let alive = true;
    cancelDemoRaf();
    setLoading(true);
    setCurrentStep(0);
    setCompleted(false);
    setMistakeCount(0);
    setFeedback(null);
    setMemoryPeekStep(null);
    setIsDemoPlaying(false);
    setDemoPenPos(null);
    freeStrokesRef.current = [];
    activeStrokeRef.current = null;
    activePointerIdRef.current = null;
    setFreeStrokeCount(0);

    loadKanjiVG(hex).then((data) => {
      if (!alive) return;
      setSvgData(data);
      setLoading(false);
      if (autoDemoOnLoad && data.strokes.length > 0 && mode !== 'memory') {
        setDemoStrokeIdx(0);
        setDemoProgress(0);
        setIsDemoPlaying(true);
      }
    });

    return () => {
      alive = false;
      cancelDemoRaf();
    };
  }, [hex, mode, autoDemoOnLoad, cancelDemoRaf]);

  // Sample target KanjiVG SVG paths once rendered
  useEffect(() => {
    if (!svgData || svgData.strokes.length === 0) {
      sampledTargetsRef.current = [];
      pathLengthsRef.current = [];
      return;
    }

    sampledTargetsRef.current = svgData.strokes.map((_, idx) => {
      const el = hiddenPathRefs.current[idx];
      if (!el) return [];
      return sampleSvgPathElement(el, 24);
    });

    pathLengthsRef.current = svgData.strokes.map((_, idx) => {
      const el = hiddenPathRefs.current[idx];
      if (!el) return 80;
      try {
        return Math.max(1, el.getTotalLength());
      } catch {
        return 80;
      }
    });
  }, [svgData]);

  // Observe container resize for crisp HiDPI canvas
  useEffect(() => {
    redrawCanvas();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => redrawCanvas());
    ro.observe(container);
    return () => ro.disconnect();
  }, [redrawCanvas, freeStrokeCount, hex, mode]);

  // Inline demo animation loop
  useEffect(() => {
    if (!isDemoPlaying || !svgData || svgData.strokes.length === 0) {
      cancelDemoRaf();
      return;
    }

    lastFrameRef.current = performance.now();
    const speedFactor = demoSpeed === 'slow' ? 0.52 : 1.05;

    const tick = (now: number) => {
      const dt = Math.min(0.06, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      setDemoProgress((prev) => {
        const len = pathLengthsRef.current[demoStrokeIdx] || 80;
        const duration = Math.max(0.35, Math.min(0.85, len / 125)) / speedFactor;
        const next = prev + dt / duration;

        const el = hiddenPathRefs.current[demoStrokeIdx];
        if (el) {
          try {
            const pt = el.getPointAtLength(Math.min(1, next) * len);
            setDemoPenPos({ x: pt.x, y: pt.y });
          } catch {
            // ignore
          }
        }

        if (next >= 1) {
          if (demoStrokeIdx + 1 < svgData.strokes.length) {
            setDemoStrokeIdx((i) => i + 1);
            return 0;
          } else {
            setIsDemoPlaying(false);
            setDemoPenPos(null);
            return 1;
          }
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return cancelDemoRaf;
  }, [isDemoPlaying, demoStrokeIdx, demoSpeed, svgData, cancelDemoRaf]);

  const strokeTotal = svgData?.strokes.length ?? 0;
  const effectiveInteractiveCheck =
    (mode === 'guided' || mode === 'memory') && strokeTotal > 0;

  const getNormalizedPoint = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): NormalizedPoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (effectiveInteractiveCheck && completed) return;
    e.preventDefault();

    // Stop demo animation as soon as user starts writing
    if (isDemoPlaying) {
      setIsDemoPlaying(false);
      setDemoPenPos(null);
    }

    const pt = getNormalizedPoint(e);
    if (!pt) return;
    activePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    activeStrokeRef.current = [pt];
    redrawCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId || !activeStrokeRef.current) return;
    e.preventDefault();
    const pt = getNormalizedPoint(e);
    if (!pt) return;

    const last = activeStrokeRef.current[activeStrokeRef.current.length - 1];
    const distSq = (pt.x - last.x) ** 2 + (pt.y - last.y) ** 2;
    if (distSq < 0.000015) return;

    activeStrokeRef.current.push(pt);
    redrawCanvas();
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const drawn = activeStrokeRef.current;
    activeStrokeRef.current = null;
    activePointerIdRef.current = null;

    if (!drawn || drawn.length === 0) {
      redrawCanvas();
      return;
    }

    if (!effectiveInteractiveCheck) {
      freeStrokesRef.current = [...freeStrokesRef.current, drawn];
      setFreeStrokeCount(freeStrokesRef.current.length);
      redrawCanvas();
      return;
    }

    // Evaluate against target stroke in KanjiVG 109x109 coordinate space
    const userPts109: Point2D[] = drawn.map((p) => ({
      x: p.x * 109,
      y: p.y * 109,
    }));
    const targetPts = sampledTargetsRef.current[currentStep] || [];
    const evalRes = evaluateUserStroke(userPts109, targetPts);

    if (evalRes.ok) {
      const nextStep = currentStep + 1;
      setMemoryPeekStep(null);
      if (nextStep >= strokeTotal) {
        setCurrentStep(strokeTotal);
        setCompleted(true);
        setFeedback({ type: 'done', text: '寫得好靚！全部筆順完成 ✓' });
        onCompleteCharacter?.(mistakeCount);
      } else {
        setCurrentStep(nextStep);
        setFeedback({
          type: 'ok',
          text: `第 ${currentStep + 1} 筆啱咗！繼續寫第 ${nextStep + 1} 筆`,
        });
      }
    } else {
      setMistakeCount((c) => c + 1);
      onAttemptMistake?.();
      setFeedback({
        type: 'hint',
        text: evalRes.hint || '再試一次，跟住紅點方向寫',
      });
    }

    redrawCanvas();
  };

  const handleReplayDemo = () => {
    if (strokeTotal === 0) return;
    if (isDemoPlaying) {
      setIsDemoPlaying(false);
      setDemoPenPos(null);
      return;
    }
    setDemoStrokeIdx(0);
    setDemoProgress(0);
    setIsDemoPlaying(true);
  };

  const handleResetPad = () => {
    setIsDemoPlaying(false);
    setDemoPenPos(null);
    setCurrentStep(0);
    setCompleted(false);
    setMistakeCount(0);
    setFeedback(null);
    setMemoryPeekStep(null);
    freeStrokesRef.current = [];
    activeStrokeRef.current = null;
    setFreeStrokeCount(0);
    redrawCanvas();
  };

  const handleUndoFree = () => {
    if (freeStrokesRef.current.length === 0) return;
    freeStrokesRef.current = freeStrokesRef.current.slice(0, -1);
    setFreeStrokeCount(freeStrokesRef.current.length);
    redrawCanvas();
  };

  // Compute direction arrow near start of current guided stroke
  const currentTargetPts = sampledTargetsRef.current[currentStep] || [];
  let arrowAngleDeg: number | null = null;
  let arrowPos: Point2D | null = null;
  if (currentTargetPts.length >= 4) {
    const p0 = currentTargetPts[0];
    const p3 = currentTargetPts[Math.min(4, currentTargetPts.length - 1)];
    const dx = p3.x - p0.x;
    const dy = p3.y - p0.y;
    if (Math.hypot(dx, dy) > 3) {
      arrowAngleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      arrowPos = {
        x: p0.x + (dx / Math.hypot(dx, dy)) * 10,
        y: p0.y + (dy / Math.hypot(dx, dy)) * 10,
      };
    }
  }

  const activeGuidedStroke =
    effectiveInteractiveCheck && !completed && svgData
      ? svgData.strokes[currentStep]
      : null;

  return (
    <div className={`w-full ${maxWidthClass} mx-auto flex flex-col items-center`}>
      {/* Unified Single Square Stage */}
      <div
        ref={containerRef}
        className={`canvas-writing-surface relative w-full aspect-square rounded-2xl border-2 bg-paper dark:bg-sumi-darkBg overflow-hidden shadow-inner transition-colors ${
          completed
            ? 'border-emerald-500/70'
            : feedback?.type === 'hint'
            ? 'border-amber-500/70'
            : 'border-paper-border dark:border-sumi-darkBorder'
        }`}
      >
        <svg
          viewBox={svgData?.viewBox || '0 0 109 109'}
          className="pointer-events-none absolute inset-0 w-full h-full select-none"
          aria-hidden="true"
        >
          {/* Hidden measurement paths (always present when svgData loaded) */}
          {svgData && strokeTotal > 0 && (
            <g opacity="0">
              {svgData.strokes.map((s, idx) => (
                <path
                  key={`measure-${s.id}`}
                  ref={(el) => {
                    hiddenPathRefs.current[idx] = el;
                  }}
                  d={s.d}
                />
              ))}
            </g>
          )}

          {/* Mi-zi-ge Guide Grid */}
          {showGrid && (
            <g
              stroke="currentColor"
              className="text-paper-border dark:text-sumi-darkBorder"
              strokeWidth="0.65"
            >
              <line x1="54.5" y1="0" x2="54.5" y2="109" strokeDasharray="2.5 2.5" />
              <line x1="0" y1="54.5" x2="109" y2="54.5" strokeDasharray="2.5 2.5" />
              <line x1="0" y1="0" x2="109" y2="109" strokeDasharray="2 3" opacity="0.45" />
              <line x1="109" y1="0" x2="0" y2="109" strokeDasharray="2 3" opacity="0.45" />
              <rect
                x="10"
                y="10"
                width="89"
                height="89"
                fill="none"
                strokeDasharray="2 2"
                opacity="0.45"
              />
            </g>
          )}

          {/* Fallback glyph if KanjiVG unavailable */}
          {!loading && strokeTotal === 0 && showGuide && mode !== 'memory' && (
            <text
              x="54.5"
              y="77"
              textAnchor="middle"
              className="jp-text fill-vermilion/20"
              fontSize="74"
              fontWeight="600"
            >
              {char}
            </text>
          )}

          {/* Full Faint Underlay Guide (Guided / Free mode when showGuide ON) */}
          {svgData &&
            strokeTotal > 0 &&
            showGuide &&
            mode !== 'memory' &&
            !isDemoPlaying && (
              <g
                fill="none"
                stroke="currentColor"
                className="text-sumi/12 dark:text-sumi-darkText/15"
                strokeWidth="5.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {svgData.strokes.map((s) => (
                  <path key={`underlay-${s.id}`} d={s.d} />
                ))}
              </g>
            )}

          {/* Completed Strokes in Guided / Memory Mode (snapped cleanly into crisp Sumi ink) */}
          {effectiveInteractiveCheck &&
            !isDemoPlaying &&
            svgData &&
            currentStep > 0 && (
              <g
                fill="none"
                strokeWidth="5.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {svgData.strokes.slice(0, currentStep).map((s) => (
                  <path
                    key={`done-${s.id}`}
                    d={s.d}
                    className={
                      completed
                        ? 'stroke-emerald-700 dark:stroke-emerald-400 transition-colors'
                        : 'stroke-sumi dark:stroke-sumi-darkText'
                    }
                  />
                ))}
              </g>
            )}

          {/* Active Guided Stroke Dashed Prompt + Pulsing Start Badge + Direction Arrow */}
          {activeGuidedStroke &&
            !isDemoPlaying &&
            (mode === 'guided' || memoryPeekStep === currentStep) && (
              <g>
                <path
                  d={activeGuidedStroke.d}
                  fill="none"
                  className="stroke-vermilion/55"
                  strokeWidth="5.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="4 4.5"
                />
                {arrowPos && arrowAngleDeg !== null && (
                  <g
                    transform={`translate(${arrowPos.x}, ${arrowPos.y}) rotate(${arrowAngleDeg})`}
                  >
                    <polygon
                      points="3.8,0 -2.6,-2.8 -1.4,0 -2.6,2.8"
                      className="fill-vermilion"
                    />
                  </g>
                )}
                <g
                  transform={`translate(${activeGuidedStroke.startX}, ${activeGuidedStroke.startY})`}
                >
                  <circle r="7.5" className="fill-vermilion/20 animate-ping" />
                  <circle r="5.2" className="fill-vermilion" />
                  <text
                    x="0"
                    y="1.9"
                    textAnchor="middle"
                    fontSize="5.4"
                    fontWeight="700"
                    className="fill-white select-none"
                  >
                    {activeGuidedStroke.index}
                  </text>
                </g>
              </g>
            )}

          {/* Inline Animated Stroke Demo Overlay */}
          {isDemoPlaying && svgData && strokeTotal > 0 && (
            <g fill="none" strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round">
              {svgData.strokes.map((s, idx) => {
                const len = pathLengthsRef.current[idx] || 100;
                const isDone = idx < demoStrokeIdx;
                const isCurrent = idx === demoStrokeIdx;
                if (!isDone && !isCurrent) return null;
                return (
                  <path
                    key={`demo-${s.id}`}
                    d={s.d}
                    className={
                      isCurrent
                        ? 'stroke-vermilion'
                        : 'stroke-indigojp dark:stroke-indigojp-dark'
                    }
                    style={
                      isCurrent
                        ? {
                            strokeDasharray: `${len}`,
                            strokeDashoffset: Math.max(0, len * (1 - demoProgress)),
                          }
                        : undefined
                    }
                  />
                );
              })}
              {svgData.strokes.slice(0, demoStrokeIdx + 1).map((s) => (
                <g key={`dnum-${s.id}`} transform={`translate(${s.startX}, ${s.startY})`}>
                  <circle r="4.8" className="fill-vermilion" />
                  <text
                    x="0"
                    y="1.8"
                    textAnchor="middle"
                    fontSize="5.2"
                    fontWeight="700"
                    className="fill-white"
                  >
                    {s.index}
                  </text>
                </g>
              ))}
              {demoPenPos && (
                <circle
                  cx={demoPenPos.x}
                  cy={demoPenPos.y}
                  r="4"
                  className="fill-vermilion stroke-white"
                  strokeWidth="1.2"
                />
              )}
            </g>
          )}
        </svg>

        {/* Interactive High-DPI HTML5 Canvas */}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          aria-label={`${char} 同格手寫畫布`}
          className="canvas-writing-surface relative z-10 w-full h-full block cursor-crosshair"
        />

        {/* Top-left compact badge: stroke progress */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 z-20 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-paper-card/90 dark:bg-sumi-darkCard/90 border border-paper-border dark:border-sumi-darkBorder text-sumi-muted dark:text-sumi-darkSubtle">
          {isDemoPlaying
            ? `筆順示範 ${demoStrokeIdx + 1} / ${strokeTotal}`
            : effectiveInteractiveCheck
            ? completed
              ? `完成 ${strokeTotal} / ${strokeTotal} 筆 ✓`
              : `第 ${currentStep + 1} / ${strokeTotal} 筆`
            : strokeTotal > 0
            ? `自由臨摹（共 ${strokeTotal} 筆）`
            : '自由描紅'}
        </div>

        {/* Celebratory Hanko Stamp on Completion */}
        {completed && (
          <div className="pointer-events-none absolute top-2.5 right-2.5 z-20 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 shadow-sm">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
            <span>過關</span>
          </div>
        )}
      </div>

      {/* Live Micro-Feedback Banner (fixed min-height prevents layout jump) */}
      <div className="w-full mt-2 min-h-[28px] flex items-center justify-center">
        {feedback ? (
          <p
            className={`text-xs font-medium text-center px-3 py-1 rounded-full ${
              feedback.type === 'done'
                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                : feedback.type === 'ok'
                ? 'bg-indigojp-soft text-indigojp dark:bg-indigojp-darkSoft dark:text-indigojp-dark'
                : 'bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-300'
            }`}
          >
            {feedback.text}
          </p>
        ) : (
          <p className="text-[11px] text-sumi-muted dark:text-sumi-darkSubtle text-center">
            {mode === 'guided'
              ? '跟住紅點編號與虛線逐筆畫，畫啱自動亮起下一筆'
              : mode === 'memory'
              ? '憑記憶寫出呢個假名，卡住可按「偷睇提示」'
              : '自由反覆臨摹，可隨時按「播筆順」喺同格預覽動畫'}
          </p>
        )}
      </div>

      {/* Compact Single-Row Thumb Controls right below canvas */}
      <div className="w-full mt-2 flex items-center justify-between gap-1.5">
        {mode !== 'memory' ? (
          <>
            <button
              type="button"
              onClick={handleReplayDemo}
              disabled={strokeTotal === 0}
              className="min-h-[44px] flex-1 min-w-0 px-2.5 rounded-xl bg-indigojp-soft dark:bg-indigojp-darkSoft text-indigojp dark:text-indigojp-dark hover:opacity-90 disabled:opacity-40 text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
            >
              {isDemoPlaying ? <Pause className="w-4 h-4 shrink-0" /> : <Play className="w-4 h-4 shrink-0" />}
              <span>{isDemoPlaying ? '暫停' : '播筆順'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDemoSpeed((s) => (s === 'normal' ? 'slow' : 'normal'))}
              disabled={strokeTotal === 0}
              title="切換筆順動畫速度"
              className="min-h-[44px] px-2.5 rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper-card dark:bg-sumi-darkCard text-xs font-semibold text-sumi-muted dark:text-sumi-darkSubtle whitespace-nowrap shrink-0"
            >
              {demoSpeed === 'slow' ? '慢速' : '標準'}
            </button>

            {mode === 'free' && (
              <button
                type="button"
                onClick={handleUndoFree}
                disabled={freeStrokeCount === 0}
                aria-label="復原上一筆"
                title="復原上一筆"
                className="min-h-[44px] min-w-[42px] rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper-card dark:bg-sumi-darkCard disabled:opacity-40 flex items-center justify-center shrink-0"
              >
                <Undo2 className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handleResetPad}
              aria-label="清空重寫"
              title="清空重寫"
              className={`min-h-[44px] rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper-card dark:bg-sumi-darkCard hover:text-vermilion text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
                mode === 'free' ? 'min-w-[42px] px-2 sm:px-3' : 'px-3'
              }`}
            >
              {mode === 'free' ? <Eraser className="w-4 h-4 shrink-0" /> : <RotateCcw className="w-4 h-4 shrink-0" />}
              <span className={mode === 'free' ? 'hidden sm:inline' : ''}>重寫</span>
            </button>

            {onToggleGrid && (
              <button
                type="button"
                onClick={onToggleGrid}
                aria-label="米字格"
                title="顯示／隱藏米字格"
                className={`min-h-[44px] min-w-[42px] rounded-xl border flex items-center justify-center shrink-0 ${
                  showGrid
                    ? 'border-indigojp/50 bg-indigojp-soft text-indigojp dark:bg-indigojp-darkSoft dark:text-indigojp-dark'
                    : 'border-paper-border dark:border-sumi-darkBorder text-sumi-muted'
                }`}
              >
                <Grid className="w-4 h-4" />
              </button>
            )}

            {onToggleGuide && (
              <button
                type="button"
                onClick={onToggleGuide}
                aria-label="描紅底圖"
                title="顯示／隱藏描紅底圖"
                className={`min-h-[44px] min-w-[42px] rounded-xl border flex items-center justify-center shrink-0 ${
                  showGuide
                    ? 'border-indigojp/50 bg-indigojp-soft text-indigojp dark:bg-indigojp-darkSoft dark:text-indigojp-dark'
                    : 'border-paper-border dark:border-sumi-darkBorder text-sumi-muted'
                }`}
              >
                <Layers className="w-4 h-4" />
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={completed || strokeTotal === 0}
              onClick={() => setMemoryPeekStep(currentStep)}
              className="min-h-[44px] flex-1 px-3 rounded-xl border border-amber-400/60 bg-amber-50/80 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 disabled:opacity-40 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Eye className="w-4 h-4" />
              <span>偷睇第 {Math.min(strokeTotal, currentStep + 1)} 筆提示</span>
            </button>
            <button
              type="button"
              onClick={handleResetPad}
              className="min-h-[44px] px-3.5 rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper-card dark:bg-sumi-darkCard text-xs font-semibold flex items-center gap-1"
            >
              <RotateCcw className="w-4 h-4" />
              <span>重寫</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
