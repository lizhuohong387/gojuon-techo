export interface Point2D {
  x: number;
  y: number;
}

export interface StrokeEvaluation {
  ok: boolean;
  score: number;
  reason?: 'reversed' | 'wrong-start' | 'too-short' | 'off-path';
  hint?: string;
}

function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function polylineLength(pts: Point2D[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += dist(pts[i - 1], pts[i]);
  }
  return len;
}

function resamplePolyline(pts: Point2D[], count: number): Point2D[] {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: count }, () => pts[0]);

  const totalLen = polylineLength(pts);
  if (totalLen < 0.001) {
    return Array.from({ length: count }, () => pts[0]);
  }

  const out: Point2D[] = [pts[0]];
  const step = totalLen / (count - 1);
  let acc = 0;
  let i = 1;
  let prev = pts[0];

  while (out.length < count - 1 && i < pts.length) {
    const curr = pts[i];
    const segLen = dist(prev, curr);
    if (acc + segLen >= step) {
      const t = segLen > 0 ? (step - acc) / segLen : 0;
      const nx = prev.x + (curr.x - prev.x) * t;
      const ny = prev.y + (curr.y - prev.y) * t;
      const np = { x: nx, y: ny };
      out.push(np);
      prev = np;
      acc = 0;
    } else {
      acc += segLen;
      prev = curr;
      i++;
    }
  }

  while (out.length < count) {
    out.push(pts[pts.length - 1]);
  }
  return out;
}

export function sampleSvgPathElement(
  pathEl: SVGPathElement,
  samples = 24
): Point2D[] {
  try {
    const total = pathEl.getTotalLength();
    if (!Number.isFinite(total) || total <= 0) return [];
    const pts: Point2D[] = [];
    for (let i = 0; i < samples; i++) {
      const pt = pathEl.getPointAtLength((i / (samples - 1)) * total);
      pts.push({ x: pt.x, y: pt.y });
    }
    return pts;
  } catch {
    return [];
  }
}

/**
 * 寬容型手機觸控筆順判定（座標空間：KanjiVG 0..109）
 * 目標：防止明顯畫錯起筆位置或方向相反（如 シ vs ツ），同時對手指微幅偏移保持友善。
 */
export function evaluateUserStroke(
  rawUserPts: Point2D[],
  targetPts: Point2D[]
): StrokeEvaluation {
  if (rawUserPts.length === 0 || targetPts.length === 0) {
    return { ok: false, score: 0, reason: 'too-short', hint: '請落筆書寫呢一筆' };
  }

  const targetLen = polylineLength(targetPts);
  const userLen = polylineLength(rawUserPts);

  // 短點筆畫（例如 シ、ツ、い、う 的短點）採高寬容判定
  if (targetLen < 17) {
    const tMid = targetPts[Math.floor(targetPts.length / 2)];
    const uMid = rawUserPts[Math.floor(rawUserPts.length / 2)];
    const dMid = dist(uMid, tMid);
    if (dMid <= 34 && userLen <= 58) {
      return { ok: true, score: Math.max(70, Math.round(100 - dMid * 0.9)) };
    }
    return {
      ok: false,
      score: 30,
      reason: 'wrong-start',
      hint: '短點位置偏咗少少，試下喺紅點附近輕輕一點',
    };
  }

  const N = 20;
  const u = resamplePolyline(rawUserPts, N);
  const t = resamplePolyline(targetPts, N);

  let forwardDistSum = 0;
  let reverseDistSum = 0;
  for (let i = 0; i < N; i++) {
    forwardDistSum += dist(u[i], t[i]);
    reverseDistSum += dist(u[i], t[N - 1 - i]);
  }
  const forwardMean = forwardDistSum / N;
  const reverseMean = reverseDistSum / N;

  const startDist = dist(u[0], t[0]);
  const endDist = dist(u[N - 1], t[N - 1]);
  const startToTargetEnd = dist(u[0], t[N - 1]);

  // 1. 檢查是否完全畫反方向（如由下向上變成由上向下）
  if (
    startToTargetEnd < startDist * 0.8 &&
    reverseMean < forwardMean * 0.82 &&
    reverseMean < 28
  ) {
    return {
      ok: false,
      score: 25,
      reason: 'reversed',
      hint: '方向相反咗！試下由紅點開始跟住箭嘴方向畫',
    };
  }

  // 2. 檢查長度會否過短（漏畫後半段）
  if (userLen < targetLen * 0.42) {
    return {
      ok: false,
      score: 35,
      reason: 'too-short',
      hint: '呢一筆未畫完，試下再拉長少少',
    };
  }

  // 3. 檢查起筆位置
  if (startDist > 34) {
    return {
      ok: false,
      score: 30,
      reason: 'wrong-start',
      hint: '起筆位置偏咗少少，試下由紅點起筆',
    };
  }

  // 4. 檢查整體路徑與收筆位置
  if (forwardMean > 26 || endDist > 38 || userLen > targetLen * 2.3) {
    return {
      ok: false,
      score: 45,
      reason: 'off-path',
      hint: '軌跡稍微偏離，試下跟住淡紅虛線畫',
    };
  }

  const score = Math.max(65, Math.min(100, Math.round(100 - forwardMean * 1.3)));
  return { ok: true, score };
}
