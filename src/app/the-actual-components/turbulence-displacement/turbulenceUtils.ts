/**
 * Pure SVG <feTurbulence> + <feColorMatrix> + <feDisplacementMap> math helpers
 * for TurbulenceDisplacement (inspired by yoksel's SVG filter laboratory).
 */

export type TurbulenceNoiseType = "fractalNoise" | "turbulence";
export type ColorMatrixMode =
  | "none"
  | "contrast"
  | "saturate"
  | "hueRotate"
  | "duotone";
export type TurbulenceTrigger = "hover" | "click" | "always";

export interface SanitizedTurbulenceConfig {
  baseFrequencyX: number;
  baseFrequencyY: number;
  numOctaves: number;
  seed: number;
  restScale: number;
  activeScale: number;
}

export interface ColorMatrixInstruction {
  enabled: boolean;
  type: "matrix" | "saturate" | "hueRotate";
  values: string;
}

export function clampFloat(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return v < min ? min : v > max ? max : v;
}

export function sanitizeTurbulenceConfig(input: {
  baseFrequencyX?: number;
  baseFrequencyY?: number;
  numOctaves?: number;
  seed?: number;
  restScale?: number;
  activeScale?: number;
}): SanitizedTurbulenceConfig {
  return {
    baseFrequencyX: clampFloat(input.baseFrequencyX ?? 0.016, 0.001, 0.25),
    baseFrequencyY: clampFloat(input.baseFrequencyY ?? 0.028, 0.001, 0.25),
    numOctaves: Math.round(clampFloat(input.numOctaves ?? 3, 1, 8)),
    seed: Math.round(clampFloat(input.seed ?? 7, 0, 9999)),
    restScale: clampFloat(input.restScale ?? 0, 0, 140),
    activeScale: clampFloat(input.activeScale ?? 34, 0, 140),
  };
}

export function hexToRgbNorm(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const parsed = Number.parseInt(full, 16);
  if (Number.isNaN(parsed)) return [0.3, 0.46, 0.8];
  return [
    ((parsed >> 16) & 255) / 255,
    ((parsed >> 8) & 255) / 255,
    (parsed & 255) / 255,
  ];
}

/**
 * Generates a 4x5 SVG <feColorMatrix> boosting/reducing contrast centered at 0.5 while preserving alpha.
 */
export function buildContrastColorMatrix(contrastAmount = 1.6): string {
  const c = clampFloat(contrastAmount, 0.2, 4.0);
  const offset = 0.5 * (1 - c);
  const f = (n: number) => n.toFixed(4);
  return [
    `${f(c)} 0 0 0 ${f(offset)}`,
    `0 ${f(c)} 0 0 ${f(offset)}`,
    `0 0 ${f(c)} 0 ${f(offset)}`,
    `0 0 0 1 0`,
  ].join(" ");
}

/**
 * Generates a 4x5 Rec.709 luminance duotone <feColorMatrix> mapping shadows -> highlights cleanly.
 */
export function buildDuotoneColorMatrix(
  shadowHex = "#080808",
  highlightHex = "#00a2fa"
): string {
  const [sr, sg, sb] = hexToRgbNorm(shadowHex);
  const [hr, hg, hb] = hexToRgbNorm(highlightHex);
  const dr = hr - sr;
  const dg = hg - sg;
  const db = hb - sb;
  const lr = 0.2126;
  const lg = 0.7152;
  const lb = 0.0722;
  const f = (n: number) => n.toFixed(4);

  return [
    `${f(dr * lr)} ${f(dr * lg)} ${f(dr * lb)} 0 ${f(sr)}`,
    `${f(dg * lr)} ${f(dg * lg)} ${f(dg * lb)} 0 ${f(sg)}`,
    `${f(db * lr)} ${f(db * lg)} ${f(db * lb)} 0 ${f(sb)}`,
    `0 0 0 1 0`,
  ].join(" ");
}

export function resolveColorMatrixInstruction(
  mode: ColorMatrixMode,
  intensity = 1.6,
  shadowHex = "#080808",
  highlightHex = "#00a2fa"
): ColorMatrixInstruction {
  switch (mode) {
    case "contrast":
      return {
        enabled: true,
        type: "matrix",
        values: buildContrastColorMatrix(intensity),
      };
    case "saturate":
      return {
        enabled: true,
        type: "saturate",
        values: clampFloat(intensity, 0, 5).toFixed(3),
      };
    case "hueRotate":
      return {
        enabled: true,
        type: "hueRotate",
        values: clampFloat(intensity * 90, -360, 360).toFixed(1),
      };
    case "duotone":
      return {
        enabled: true,
        type: "matrix",
        values: buildDuotoneColorMatrix(shadowHex, highlightHex),
      };
    case "none":
    default:
      return {
        enabled: false,
        type: "saturate",
        values: "1",
      };
  }
}
