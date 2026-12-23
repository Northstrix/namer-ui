export type ControlPoints = [number, number, number, number];

export interface EasingPreset {
  id: string;
  label: string;
  points: ControlPoints;
}

export const EASING_PRESETS: EasingPreset[] = [
  { id: "linear", label: "Linear", points: [0, 0, 1, 1] },
  { id: "ease", label: "Ease", points: [0.25, 0.1, 0.25, 1] },
  { id: "ease-in", label: "Ease In", points: [0.42, 0, 1, 1] },
  { id: "ease-out", label: "Ease Out", points: [0, 0, 0.58, 1] },
  { id: "ease-in-out", label: "Ease In Out", points: [0.42, 0, 0.58, 1] },
  { id: "snappy", label: "Snappy", points: [0.22, 1, 0.36, 1] },
  { id: "back-out", label: "Overshoot", points: [0.34, 1.56, 0.64, 1] },
  { id: "anticipate", label: "Anticipate", points: [0.36, -0.45, 0.66, 1] },
];

export const MIN_OVERSHOOT_Y = -0.6;
export const MAX_OVERSHOOT_Y = 1.6;

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function clampControlPoints(points: ControlPoints): ControlPoints {
  return [
    roundCoord(clamp(points[0], 0, 1)),
    roundCoord(clamp(points[1], MIN_OVERSHOOT_Y, MAX_OVERSHOOT_Y)),
    roundCoord(clamp(points[2], 0, 1)),
    roundCoord(clamp(points[3], MIN_OVERSHOOT_Y, MAX_OVERSHOOT_Y)),
  ];
}

export function roundCoord(val: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(val * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * 1D cubic Bernstein basis polynomial for endpoints 0 and 1.
 */
export function evalBezierAxis(t: number, p1: number, p2: number): number {
  const mt = 1 - t;
  return 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t;
}

export function evalBezierAxisDeriv(t: number, p1: number, p2: number): number {
  const mt = 1 - t;
  return 3 * mt * mt * p1 + 6 * mt * t * (p2 - p1) + 3 * t * t * (1 - p2);
}

/**
 * Solves `evalBezierAxis(t, x1, x2) = x` via Newton-Raphson + bisection fallback.
 */
export function solveTForX(x: number, x1: number, x2: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (Math.abs(x1 - 0) < 1e-6 && Math.abs(x2 - 1) < 1e-6) {
    // Potentially exact linear X when linear curve
  }

  let lo = 0;
  let hi = 1;
  let t = x;

  for (let i = 0; i < 8; i++) {
    const err = evalBezierAxis(t, x1, x2) - x;
    if (Math.abs(err) < 1e-6) return t;
    if (err < 0) lo = t;
    else hi = t;
    const deriv = evalBezierAxisDeriv(t, x1, x2);
    if (Math.abs(deriv) > 1e-5) {
      const next = t - err / deriv;
      if (next > lo && next < hi) {
        t = next;
        continue;
      }
    }
    t = 0.5 * (lo + hi);
  }

  for (let i = 0; i < 16; i++) {
    const mid = 0.5 * (lo + hi);
    const err = evalBezierAxis(mid, x1, x2) - x;
    if (Math.abs(err) < 1e-6) return mid;
    if (err < 0) lo = mid;
    else hi = mid;
  }

  return 0.5 * (lo + hi);
}

/**
 * Evaluates true CSS `cubic-bezier(x1, y1, x2, y2)` y-displacement at progress `x` in `[0, 1]`.
 */
export function evaluateCubicBezierAtX(
  x: number,
  points: ControlPoints
): number {
  const safeX = clamp(x, 0, 1);
  if (safeX === 0) return 0;
  if (safeX === 1) return 1;
  const [x1, y1, x2, y2] = points;
  if (x1 === y1 && x2 === y2) return safeX;
  const t = solveTForX(safeX, x1, x2);
  return evalBezierAxis(t, y1, y2);
}

export function formatCubicBezierCss(
  points: ControlPoints,
  precision = 2
): string {
  const formatted = points.map((v) => {
    const n = roundCoord(v, precision);
    return Number.isInteger(n) ? String(n) : String(n);
  });
  return `cubic-bezier(${formatted.join(", ")})`;
}

export type ParseBezierResult =
  | { ok: true; points: ControlPoints }
  | { ok: false; error: string };

export function parseBezierString(raw: string): ParseBezierResult {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) {
    return { ok: false, error: "Empty easing expression" };
  }

  const presetMatch = EASING_PRESETS.find((p) => p.id === trimmed);
  if (presetMatch) {
    return { ok: true, points: [...presetMatch.points] as ControlPoints };
  }

  const fnMatch = trimmed.match(/^cubic-bezier\(\s*([^)]+)\s*\)$/);
  const body = fnMatch ? fnMatch[1] : trimmed;
  const parts = body.split(",").map((p) => p.trim());

  if (parts.length !== 4 || parts.some((p) => p === "")) {
    return { ok: false, error: "Expected 4 numeric control values" };
  }

  const nums = parts.map(Number);
  if (nums.some((n) => !Number.isFinite(n))) {
    return { ok: false, error: "Invalid numeric coordinate" };
  }

  const [x1, y1, x2, y2] = nums;
  if (x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1) {
    return { ok: false, error: "X1 and X2 must stay between 0 and 1" };
  }

  return {
    ok: true,
    points: clampControlPoints([x1, y1, x2, y2]),
  };
}

export function findMatchingPresetId(
  points: ControlPoints,
  tolerance = 0.015
): string | null {
  for (const preset of EASING_PRESETS) {
    const matches = preset.points.every(
      (pv, idx) => Math.abs(pv - points[idx]) <= tolerance
    );
    if (matches) return preset.id;
  }
  return null;
}

export function sampleCurvePolyline(
  points: ControlPoints,
  steps = 36
): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const [x1, y1, x2, y2] = points;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    out.push({
      x: evalBezierAxis(t, x1, x2),
      y: evalBezierAxis(t, y1, y2),
    });
  }
  return out;
}
