/**
 * Pure TypeScript bitwise algebra engine & cursor wave field math
 * for BooleanMosaic (inspired by Alexander Korotaev's "Genuary 7: Get inspired by Boolean algebra").
 */

export type BooleanOperator = "XOR" | "AND" | "OR" | "NAND" | "XNOR";

export interface BooleanMosaicEvalOptions {
  ix: number;
  iy: number;
  tick: number;
  operator: BooleanOperator;
  modulus?: number;
  cursorBoost?: number;
}

export interface MosaicCellVisual {
  lit: boolean;
  intensity: number;
  paletteIndex: number;
}

export function clampCellSize(size: number): number {
  if (!Number.isFinite(size)) return 16;
  return Math.max(8, Math.min(48, Math.round(size)));
}

export function computeCursorWaveBoost(
  dx: number,
  dy: number,
  radiusPx: number,
  active: boolean
): number {
  if (!active || radiusPx <= 0) return 0;
  const dist = Math.hypot(dx, dy);
  if (dist >= radiusPx) return 0;
  const normalized = 1 - dist / radiusPx;
  return normalized * normalized;
}

/**
 * Evaluates a discrete 2D bitwise algebra kernel shifted over time.
 * Produces crisp recursive Sierpinski/carpet/interference motifs depending on operator.
 */
export function evaluateBooleanCell({
  ix,
  iy,
  tick,
  operator,
  modulus = 9,
  cursorBoost = 0,
}: BooleanMosaicEvalOptions): MosaicCellVisual {
  const safeMod = Math.max(2, Math.round(modulus));
  const shiftX = Math.floor(tick);
  const shiftY = Math.floor(tick * 0.5);

  const a = Math.abs((ix + shiftX) | 0);
  const b = Math.abs((iy + shiftY) | 0);

  let raw = 0;
  switch (operator) {
    case "XOR":
      raw = a ^ b;
      break;
    case "AND":
      raw = a & b;
      break;
    case "OR":
      raw = a | b;
      break;
    case "NAND":
      raw = ~(a & b) & 0x3f;
      break;
    case "XNOR":
      raw = ~(a ^ b) & 0x3f;
      break;
  }

  const boostBits = cursorBoost > 0.28 ? 1 : 0;
  const harmonic = ((raw + boostBits) % safeMod + safeMod) % safeMod;
  const lit = harmonic === 0 || (operator === "XOR" && (raw & 7) === 0);

  // Compute smooth normalized energy in [0..1]
  const baseEnergy = lit ? 0.92 : Math.max(0.08, 1 - harmonic / safeMod);
  const intensity = Math.min(1, Math.max(0, baseEnergy + cursorBoost * 0.35));
  const paletteIndex = (raw + Math.floor(tick * 0.25)) >>> 0;

  return {
    lit,
    intensity,
    paletteIndex,
  };
}

export function pickMosaicColor(
  palette: readonly string[],
  paletteIndex: number
): string {
  if (!palette.length) return "#4776cb";
  const idx = ((paletteIndex % palette.length) + palette.length) % palette.length;
  return palette[idx];
}
