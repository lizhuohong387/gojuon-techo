import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Grid,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { KanjiVGData, loadKanjiVG } from '../../utils/kanjivg';

interface StrokeAnimatorProps {
  char: string;
  hex: string;
  showGrid: boolean;
  showGuide: boolean;
  onToggleGrid?: () => void;
  onToggleGuide?: () => void;
  compact?: boolean;
  autoPlay?: boolean;
  replaySignal?: number;
}

export const StrokeAnimator: React.FC<StrokeAnimatorProps> = ({
  char,
  hex,
  showGrid,
  showGuide,
  onToggleGrid,
  onToggleGuide,
  compact = false,
  autoPlay = true,
  replaySignal = 0,
}) => {
  const [svgData, setSvgData] = useState<KanjiVGData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<'normal' | 'slow'>('normal');
  // activeStrokeIdx: which stroke (0-based) is currently animating or inspected
  const [activeStrokeIdx, setActiveStrokeIdx] = useState(0);
  // strokeProgress: 0..1 progress of activeStrokeIdx
  const [strokeProgress, setStrokeProgress] = useState(1);
  // completedAll: true when showing full character in idle state
  const [completedAll, setCompletedAll] = useState(true);
  const [penPos, setPenPos] = useState<{ x: number; y: number } | null>(null);

  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const pathLengths = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const cancelRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  // Load KanjiVG SVG whenever hex changes
  useEffect(() => {
    let alive = true;
    cancelRaf();
    setLoading(true);
    setPenPos(null);

    loadKanjiVG(hex).then((data) => {
      if (!alive) return;
      setSvgData(data);
      setLoading(false);
      if (data.strokes.length > 0 && autoPlay) {
        setCompletedAll(false);
        setActiveStrokeIdx(0);
        setStrokeProgress(0);
        setIsPlaying(true);
      } else {
        setCompletedAll(true);
        setActiveStrokeIdx(Math.max(0, data.strokes.length - 1));
        setStrokeProgress(1);
        setIsPlaying(false);
      }
    });

    return () => {
      alive = false;
      cancelRaf();
    };
  }, [hex, autoPlay, cancelRaf]);

  // Measure SVG path lengths once rendered
  useEffect(() => {
    if (!svgData) return;
    pathLengths.current = svgData.strokes.map((_, idx) => {
      const el = pathRefs.current[idx];
      if (!el) return 100;
      try {
        return Math.max(1, el.getTotalLength());
      } catch {
        return 100;
      }
    });
  }, [svgData]);

  // External replay trigger (e.g. Space key)
  useEffect(() => {
    if (replaySignal > 0 && svgData && svgData.strokes.length > 0) {
      setCompletedAll(false);
      setActiveStrokeIdx(0);
      setStrokeProgress(0);
      setIsPlaying(true);
    }
  }, [replaySignal, svgData]);

  // Animation loop
  useEffect(() => {
    if (!isPlaying || !svgData || svgData.strokes.length === 0) {
      cancelRaf();
      return;
    }

    lastTimeRef.current = performance.now();
    const speedFactor = speed === 'slow' ? 0.52 : 1.0;

    const tick = (now: number) => {
      const dt = Math.min(0.06, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;

      setStrokeProgress((prevProg) => {
        const len = pathLengths.current[activeStrokeIdx] || 80;
        // Normalize stroke duration between 0.38s and 0.95s based on stroke length
        const durationSec = Math.max(0.38, Math.min(0.95, len / 120)) / speedFactor;
        const nextProg = prevProg + dt / durationSec;

        const pathEl = pathRefs.current[activeStrokeIdx];
        if (pathEl) {
          try {
            const pt = pathEl.getPointAtLength(Math.min(1, nextProg) * len);
            setPenPos({ x: pt.x, y: pt.y });
          } catch {
            // ignore
          }
        }

        if (nextProg >= 1) {
          if (activeStrokeIdx + 1 < svgData.strokes.length) {
            setActiveStrokeIdx((idx) => idx + 1);
            return 0;
          } else {
            setIsPlaying(false);
            setCompletedAll(true);
            setPenPos(null);
            return 1;
          }
        }
        return nextProg;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return cancelRaf;
  }, [isPlaying, activeStrokeIdx, speed, svgData, cancelRaf]);

  const strokeCount = svgData?.strokes.length ?? 0;

  const handlePlayPause = () => {
    if (strokeCount === 0) return;
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (completedAll || (activeStrokeIdx === strokeCount - 1 && strokeProgress >= 1)) {
      setCompletedAll(false);
      setActiveStrokeIdx(0);
      setStrokeProgress(0);
    }
    setIsPlaying(true);
  };

  const handleReplay = () => {
    if (strokeCount === 0) return;
    setCompletedAll(false);
    setActiveStrokeIdx(0);
    setStrokeProgress(0);
    setIsPlaying(true);
  };

  const handlePrevStroke = () => {
    if (strokeCount === 0) return;
    setIsPlaying(false);
    setCompletedAll(false);
    setPenPos(null);
    setActiveStrokeIdx((prev) => Math.max(0, prev - 1));
    setStrokeProgress(1);
  };

  const handleNextStroke = () => {
    if (strokeCount === 0) return;
    setIsPlaying(false);
    setCompletedAll(false);
    setPenPos(null);
    setActiveStrokeIdx((prev) => Math.min(strokeCount - 1, prev + 1));
    setStrokeProgress(1);
  };

  const displayedStrokeNum =
    strokeCount === 0
      ? 0
      : completedAll
      ? strokeCount
      : Math.min(strokeCount, activeStrokeIdx + 1);

  return (
    <div className="flex flex-col items-center w-full">
      {/* Square SVG Stage */}
      <div
        className={`relative w-full aspect-square rounded-2xl border border-paper-border dark:border-sumi-darkBorder bg-paper dark:bg-sumi-darkBg overflow-hidden shadow-inner ${
          compact ? 'max-w-[140px]' : 'max-w-[320px]'
        }`}
      >
        <svg
          viewBox={svgData?.viewBox || '0 0 109 109'}
          className="w-full h-full block"
          role="img"
          aria-label={`${char} 筆順動畫`}
        >
          {/* Mi-zi-ge Guide Grid (米字格) */}
          {showGrid && (
            <g
              stroke="currentColor"
              className="text-paper-border dark:text-sumi-darkBorder"
              strokeWidth="0.65"
            >
              <line x1="54.5" y1="0" x2="54.5" y2="109" strokeDasharray="2.5 2.5" />
              <line x1="0" y1="54.5" x2="109" y2="54.5" strokeDasharray="2.5 2.5" />
              <line x1="0" y1="0" x2="109" y2="109" strokeDasharray="2 3" opacity="0.55" />
              <line x1="109" y1="0" x2="0" y2="109" strokeDasharray="2 3" opacity="0.55" />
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

          {/* Fallback outline if KanjiVG SVG unavailable */}
          {!loading && (!svgData || svgData.source === 'fallback' || strokeCount === 0) && (
            <text
              x="54.5"
              y="77"
              textAnchor="middle"
              className="jp-text fill-sumi/35 dark:fill-sumi-darkText/35"
              fontSize="74"
              fontWeight="600"
            >
              {char}
            </text>
          )}

          {/* Faint tracing guide underlay (描紅底圖) */}
          {svgData && strokeCount > 0 && showGuide && (
            <g
              fill="none"
              stroke="currentColor"
              className="text-sumi/15 dark:text-sumi-darkText/15"
              strokeWidth="5.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {svgData.strokes.map((s) => (
                <path key={`guide-${s.id}`} d={s.d} />
              ))}
            </g>
          )}

          {/* Animated / Stepped Strokes */}
          {svgData && strokeCount > 0 && (
            <g fill="none" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round">
              {svgData.strokes.map((s, idx) => {
                const len = pathLengths.current[idx] || 150;
                const isDone = completedAll || idx < activeStrokeIdx;
                const isCurrent = !completedAll && idx === activeStrokeIdx;

                let strokeDasharray: string | undefined;
                let strokeDashoffset: number | undefined;
                let opacity = 0;

                if (isDone) {
                  opacity = 1;
                } else if (isCurrent) {
                  opacity = 1;
                  strokeDasharray = `${len}`;
                  strokeDashoffset = Math.max(0, len * (1 - strokeProgress));
                }

                return (
                  <path
                    key={s.id}
                    ref={(el) => {
                      pathRefs.current[idx] = el;
                    }}
                    d={s.d}
                    className={
                      isCurrent
                        ? 'stroke-vermilion'
                        : 'stroke-sumi dark:stroke-sumi-darkText'
                    }
                    style={{
                      opacity,
                      strokeDasharray,
                      strokeDashoffset,
                    }}
                  />
                );
              })}
            </g>
          )}

          {/* Stroke Start Numbers (1, 2, 3...) */}
          {!compact && svgData && strokeCount > 0 && (
            <g>
              {svgData.strokes.map((s, idx) => {
                const isCurrent = !completedAll && idx === activeStrokeIdx;
                const isVisible = completedAll || idx <= activeStrokeIdx || showGuide;
                if (!isVisible) return null;

                return (
                  <g key={`num-${s.id}`} transform={`translate(${s.startX}, ${s.startY})`}>
                    <circle
                      r={isCurrent ? 5.6 : 4.6}
                      className={
                        isCurrent
                          ? 'fill-vermilion'
                          : 'fill-indigojp dark:fill-indigojp-dark opacity-90'
                      }
                    />
                    <text
                      x="0"
                      y="1.8"
                      textAnchor="middle"
                      fontSize="5.4"
                      fontWeight="700"
                      className="fill-white dark:fill-sumi-darkBg select-none"
                    >
                      {s.index}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Animated Brush Tip Dot */}
          {isPlaying && penPos && (
            <circle
              cx={penPos.x}
              cy={penPos.y}
              r="3.8"
              className="fill-vermilion stroke-white"
              strokeWidth="1.2"
            />
          )}
        </svg>

        {/* Top-right stroke counter badge */}
        {!compact && (
          <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-paper-card/90 dark:bg-sumi-darkCard/90 border border-paper-border dark:border-sumi-darkBorder text-sumi-muted dark:text-sumi-darkSubtle">
            {strokeCount > 0 ? `第 ${displayedStrokeNum} / ${strokeCount} 筆` : '描紅模式'}
          </div>
        )}
      </div>

      {/* Controls Bar (Full Mode Only) */}
      {!compact && (
        <div className="w-full max-w-[320px] mt-3 space-y-2">
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={handlePlayPause}
              disabled={strokeCount === 0}
              className="min-h-[44px] flex-1 px-3 rounded-xl bg-vermilion hover:bg-vermilion-hover disabled:opacity-40 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? '暫停' : '播放筆順'}</span>
            </button>

            <button
              type="button"
              onClick={handleReplay}
              disabled={strokeCount === 0}
              aria-label="重播筆順"
              title="重播筆順"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-paper-muted dark:bg-sumi-darkMuted hover:bg-paper-border/60 dark:hover:bg-sumi-darkBorder disabled:opacity-40 flex items-center justify-center transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 'normal' ? 'slow' : 'normal'))}
              disabled={strokeCount === 0}
              className="min-h-[44px] px-3 rounded-xl bg-paper-muted dark:bg-sumi-darkMuted hover:bg-paper-border/60 dark:hover:bg-sumi-darkBorder disabled:opacity-40 text-xs font-semibold text-indigojp dark:text-indigojp-dark transition-colors"
            >
              {speed === 'slow' ? '慢速' : '標準'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={handlePrevStroke}
              disabled={strokeCount === 0 || (!completedAll && activeStrokeIdx <= 0)}
              className="min-h-[44px] flex-1 px-2.5 rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted disabled:opacity-40 text-xs font-medium flex items-center justify-center gap-1 transition-colors"
            >
              <SkipBack className="w-3.5 h-3.5" />
              <span>上一筆</span>
            </button>

            <button
              type="button"
              onClick={handleNextStroke}
              disabled={strokeCount === 0 || (!completedAll && activeStrokeIdx >= strokeCount - 1)}
              className="min-h-[44px] flex-1 px-2.5 rounded-xl border border-paper-border dark:border-sumi-darkBorder hover:bg-paper-muted dark:hover:bg-sumi-darkMuted disabled:opacity-40 text-xs font-medium flex items-center justify-center gap-1 transition-colors"
            >
              <span>下一筆</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            {onToggleGrid && (
              <button
                type="button"
                onClick={onToggleGrid}
                title="顯示／隱藏米字格"
                className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-colors ${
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
                title="顯示／隱藏描紅底圖"
                className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-colors ${
                  showGuide
                    ? 'border-indigojp/50 bg-indigojp-soft text-indigojp dark:bg-indigojp-darkSoft dark:text-indigojp-dark'
                    : 'border-paper-border dark:border-sumi-darkBorder text-sumi-muted'
                }`}
              >
                <Layers className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
