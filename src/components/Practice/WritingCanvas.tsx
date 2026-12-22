import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, Undo2 } from 'lucide-react';
import { KanjiVGData, loadKanjiVG } from '../../utils/kanjivg';

interface Point {
  x: number; // normalized 0..1 relative to canvas CSS size
  y: number;
  pressure: number;
}

interface WritingCanvasProps {
  char: string;
  hex: string;
  showGrid: boolean;
  showGuide: boolean;
  isDark: boolean;
}

export const WritingCanvas: React.FC<WritingCanvasProps> = ({
  char,
  hex,
  showGrid,
  showGuide,
  isDark,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Point[][]>([]);
  const currentStrokeRef = useRef<Point[] | null>(null);
  const activePointerIdRef = useRef<number | null>(null);

  const [strokeCount, setStrokeCount] = useState(0);
  const [svgData, setSvgData] = useState<KanjiVGData | null>(null);

  // Load KanjiVG guide data for vector tracing underlay
  useEffect(() => {
    let alive = true;
    loadKanjiVG(hex).then((data) => {
      if (alive) setSvgData(data);
    });
    return () => {
      alive = false;
    };
  }, [hex]);

  // Clear strokes when character changes
  useEffect(() => {
    strokesRef.current = [];
    currentStrokeRef.current = null;
    activePointerIdRef.current = null;
    setStrokeCount(0);
  }, [hex]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const width = Math.max(100, Math.floor(rect.width));
    const height = Math.max(100, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 3);

    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const inkColor = isDark ? '#F0EDE7' : '#1F2421';
    ctx.strokeStyle = inkColor;
    ctx.fillStyle = inkColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const baseWidth = Math.max(5.5, width * 0.032);
    const allStrokes = currentStrokeRef.current
      ? [...strokesRef.current, currentStrokeRef.current]
      : strokesRef.current;

    for (const stroke of allStrokes) {
      if (stroke.length === 0) continue;

      if (stroke.length === 1) {
        const p = stroke[0];
        ctx.beginPath();
        ctx.arc(p.x * width, p.y * height, baseWidth * 0.52, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      ctx.beginPath();
      ctx.lineWidth = baseWidth;
      ctx.moveTo(stroke[0].x * width, stroke[0].y * height);

      for (let i = 1; i < stroke.length - 1; i++) {
        const curr = stroke[i];
        const next = stroke[i + 1];
        const midX = ((curr.x + next.x) / 2) * width;
        const midY = ((curr.y + next.y) / 2) * height;
        ctx.quadraticCurveTo(curr.x * width, curr.y * height, midX, midY);
      }

      const last = stroke[stroke.length - 1];
      ctx.lineTo(last.x * width, last.y * height);
      ctx.stroke();
    }

    ctx.restore();
  }, [isDark]);

  // Observe container resize for crisp HiDPI updates
  useEffect(() => {
    redraw();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => {
      redraw();
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [redraw, strokeCount, hex]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
      pressure: e.pressure && e.pressure > 0 ? e.pressure : 0.5,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    const pt = getNormalizedPoint(e);
    if (!pt) return;

    activePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    currentStrokeRef.current = [pt];
    redraw();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId || !currentStrokeRef.current) return;
    e.preventDefault();
    const pt = getNormalizedPoint(e);
    if (!pt) return;

    const last = currentStrokeRef.current[currentStrokeRef.current.length - 1];
    const distSq = (pt.x - last.x) ** 2 + (pt.y - last.y) ** 2;
    if (distSq < 0.000015) return; // debounce sub-pixel jitter

    currentStrokeRef.current.push(pt);
    redraw();
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (currentStrokeRef.current && currentStrokeRef.current.length > 0) {
      strokesRef.current = [...strokesRef.current, currentStrokeRef.current];
      setStrokeCount(strokesRef.current.length);
    }
    currentStrokeRef.current = null;
    activePointerIdRef.current = null;
    redraw();
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redraw();
  };

  const handleClear = () => {
    strokesRef.current = [];
    currentStrokeRef.current = null;
    setStrokeCount(0);
    redraw();
  };

  return (
    <div className="flex flex-col items-center w-full">
      <div
        ref={containerRef}
        className="canvas-writing-surface relative w-full max-w-[380px] aspect-square rounded-2xl border-2 border-paper-border dark:border-sumi-darkBorder bg-paper dark:bg-sumi-darkBg overflow-hidden shadow-inner"
      >
        {/* Underlay SVG for Mi-zi-ge Grid & Faint Tracing Guide (non-interactive) */}
        <svg
          viewBox={svgData?.viewBox || '0 0 109 109'}
          className="pointer-events-none absolute inset-0 w-full h-full select-none"
          aria-hidden="true"
        >
          {showGrid && (
            <g
              stroke="currentColor"
              className="text-paper-border dark:text-sumi-darkBorder"
              strokeWidth="0.6"
            >
              <line x1="54.5" y1="0" x2="54.5" y2="109" strokeDasharray="2.5 2.5" />
              <line x1="0" y1="54.5" x2="109" y2="54.5" strokeDasharray="2.5 2.5" />
              <line x1="0" y1="0" x2="109" y2="109" strokeDasharray="2 3" opacity="0.5" />
              <line x1="109" y1="0" x2="0" y2="109" strokeDasharray="2 3" opacity="0.5" />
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

          {showGuide && svgData && svgData.strokes.length > 0 && (
            <g
              fill="none"
              stroke="currentColor"
              className="text-vermilion/20 dark:text-vermilion/25"
              strokeWidth="5.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {svgData.strokes.map((s) => (
                <path key={`trace-${s.id}`} d={s.d} />
              ))}
            </g>
          )}

          {showGuide && (!svgData || svgData.strokes.length === 0) && (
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
        </svg>

        {/* Interactive High-DPI HTML5 Canvas */}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          aria-label={`${char} 手寫練習畫布`}
          className="canvas-writing-surface relative z-10 w-full h-full block cursor-crosshair"
        />

        {/* Subtle placeholder prompt when empty */}
        {strokeCount === 0 && (
          <div className="pointer-events-none absolute bottom-2.5 inset-x-0 text-center text-[11px] text-sumi-muted/70 dark:text-sumi-darkSubtle/70 select-none">
            使用手指、觸控筆或滑鼠在此臨摹書寫
          </div>
        )}
      </div>

      {/* Canvas Action Buttons */}
      <div className="w-full max-w-[380px] mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleUndo}
          disabled={strokeCount === 0}
          className="min-h-[46px] px-4 rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper-card dark:bg-sumi-darkCard hover:bg-paper-muted dark:hover:bg-sumi-darkMuted disabled:opacity-40 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
        >
          <Undo2 className="w-4 h-4" />
          <span>復原上一筆</span>
        </button>

        <button
          type="button"
          onClick={handleClear}
          disabled={strokeCount === 0}
          className="min-h-[46px] px-4 rounded-xl border border-paper-border dark:border-sumi-darkBorder bg-paper-card dark:bg-sumi-darkCard hover:bg-vermilion-soft hover:text-vermilion hover:border-vermilion/40 dark:hover:bg-vermilion-darkSoft disabled:opacity-40 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
        >
          <Eraser className="w-4 h-4" />
          <span>清空重寫</span>
        </button>
      </div>
    </div>
  );
};
