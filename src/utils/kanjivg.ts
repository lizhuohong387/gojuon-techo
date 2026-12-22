import { withBase } from './assetPath';

export interface ParsedStroke {
  index: number; // 1-based stroke number
  id: string;
  d: string;
  startX: number;
  startY: number;
  labelX: number;
  labelY: number;
}

export interface KanjiVGData {
  hex: string;
  viewBox: string;
  strokes: ParsedStroke[];
  source: 'kanjivg' | 'fallback';
}

const cache = new Map<string, KanjiVGData>();

function extractStartPoint(pathD: string): { x: number; y: number } {
  // Parse the initial M/m command from SVG path data
  const match = pathD.match(/[Mm]\s*(-?\d*\.?\d+)[\s,]+(-?\d*\.?\d+)/);
  if (match) {
    return {
      x: parseFloat(match[1]),
      y: parseFloat(match[2]),
    };
  }
  return { x: 54, y: 54 };
}

function parseKanjiVGSvg(svgText: string, hex: string): KanjiVGData | null {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    if (!svgEl) return null;

    const viewBox = svgEl.getAttribute('viewBox') || '0 0 109 109';
    const pathEls = Array.from(doc.querySelectorAll('path[d]')).filter((el) => {
      const id = el.getAttribute('id') || '';
      // KanjiVG stroke paths have ids like kvg:03042-s1
      return id.includes('-s') || !id;
    });

    if (pathEls.length === 0) return null;

    // Extract optional stroke number label positions from KanjiVG <text> nodes
    const textEls = Array.from(doc.querySelectorAll('text'));
    const labelCoords = new Map<number, { x: number; y: number }>();

    for (const textEl of textEls) {
      const num = parseInt((textEl.textContent || '').trim(), 10);
      if (Number.isNaN(num)) continue;
      const transform = textEl.getAttribute('transform') || '';
      const matMatch = transform.match(/matrix\([^)]+\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\)/);
      if (matMatch) {
        labelCoords.set(num, {
          x: parseFloat(matMatch[1]),
          y: parseFloat(matMatch[2]),
        });
      }
    }

    const strokes: ParsedStroke[] = pathEls.map((el, idx) => {
      const d = el.getAttribute('d') || '';
      const start = extractStartPoint(d);
      const num = idx + 1;
      const label = labelCoords.get(num);
      return {
        index: num,
        id: el.getAttribute('id') || `stroke-${num}`,
        d,
        startX: start.x,
        startY: start.y,
        labelX: label ? label.x : start.x,
        labelY: label ? label.y : start.y,
      };
    });

    return {
      hex,
      viewBox,
      strokes,
      source: 'kanjivg',
    };
  } catch {
    return null;
  }
}

export async function loadKanjiVG(hex: string): Promise<KanjiVGData> {
  const normalizedHex = hex.toLowerCase().padStart(5, '0');
  const cached = cache.get(normalizedHex);
  if (cached) return cached;

  const url = withBase(`kanjivg/${normalizedHex}.svg`);

  try {
    const res = await fetch(url);
    if (res.ok) {
      const text = await res.text();
      const parsed = parseKanjiVGSvg(text, normalizedHex);
      if (parsed && parsed.strokes.length > 0) {
        cache.set(normalizedHex, parsed);
        return parsed;
      }
    }
  } catch {
    // Graceful fallback below
  }

  const fallback: KanjiVGData = {
    hex: normalizedHex,
    viewBox: '0 0 109 109',
    strokes: [],
    source: 'fallback',
  };
  cache.set(normalizedHex, fallback);
  return fallback;
}
