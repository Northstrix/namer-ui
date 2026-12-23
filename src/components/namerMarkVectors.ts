/**
 * Pure vector geometry for the "נמר" monogram inscription, traced accurately from Namer.png (456x456).
 * Normalized into viewBox `0 0 400 160` (preserving exact aspect 385:149 and stroke rhythm).
 * Shared by both <NamerLogoSvg /> (2D UI SVG) and buildExtrudedTextMesh() (3D Three.js sculpture).
 */

export const NAMER_SVG_VIEWBOX = "0 0 400 160";
export const NAMER_SVG_WIDTH = 400;
export const NAMER_SVG_HEIGHT = 160;

export type VectorSegment =
  | { cmd: "M"; x: number; y: number }
  | { cmd: "L"; x: number; y: number }
  | { cmd: "Q"; cx: number; cy: number; x: number; y: number }
  | { cmd: "C"; c1x: number; c1y: number; c2x: number; c2y: number; x: number; y: number }
  | { cmd: "Z" };

export interface NamerGlyphVector {
  id: "resh" | "mem" | "nun";
  label: string;
  segments: VectorSegment[];
}

// Raw image crop origin: x0 = 34, y0 = 153 -> translated into (7.5, 5.5) inside 400x160
// Shift helper computed accurately from measured boundary:
// Resh (ר): x 34..150 -> 7.5..123.5 ; y 153..302 -> 5.5..154.5
// Mem  (מ): x 181..320 -> 154.5..293.5 ; y 153..302 -> 5.5..154.5
// Nun  (נ): x 348..419 -> 321.5..392.5 ; y 153..302 -> 5.5..154.5

export const NAMER_GLYPH_VECTORS: readonly NamerGlyphVector[] = [
  {
    id: "resh",
    label: "ר",
    segments: [
      { cmd: "M", x: 7.5, y: 8.5 },
      { cmd: "C", c1x: 19, c1y: 6.2, c2x: 34, c2y: 5.5, x: 46, y: 5.5 },
      { cmd: "C", c1x: 92, c1y: 5.5, c2x: 123.5, c2y: 19.5, x: 123.5, y: 63.5 },
      { cmd: "L", x: 123.5, y: 154.5 },
      { cmd: "L", x: 96.5, y: 154.5 },
      { cmd: "L", x: 96.5, y: 69.5 },
      { cmd: "C", c1x: 96.5, c1y: 39.5, c2x: 78.5, c2y: 30.2, x: 43.5, y: 30.2 },
      { cmd: "C", c1x: 30, c1y: 30.2, c2x: 17.5, c2y: 31.2, x: 7.5, y: 32.5 },
      { cmd: "Z" },
    ],
  },
  {
    id: "mem",
    label: "מ",
    segments: [
      { cmd: "M", x: 154.5, y: 7.5 },
      { cmd: "L", x: 180.5, y: 7.5 },
      { cmd: "L", x: 191.5, y: 38.5 },
      { cmd: "C", c1x: 201, c1y: 16.5, c2x: 218.5, c2y: 5.5, x: 239.5, y: 5.5 },
      { cmd: "C", c1x: 274.5, c1y: 5.5, c2x: 293.5, c2y: 28.5, x: 293.5, y: 67.5 },
      { cmd: "L", x: 293.5, y: 154.5 },
      { cmd: "L", x: 217.5, y: 154.5 },
      { cmd: "L", x: 217.5, y: 131.5 },
      { cmd: "L", x: 266.5, y: 131.5 },
      { cmd: "L", x: 266.5, y: 73.5 },
      { cmd: "C", c1x: 266.5, c1y: 42.5, c2x: 256.5, c2y: 29.5, x: 236.5, y: 29.5 },
      { cmd: "C", c1x: 218.5, c1y: 29.5, c2x: 205.5, c2y: 44.5, x: 197.5, y: 83.5 },
      { cmd: "L", x: 186.5, y: 154.5 },
      { cmd: "L", x: 158.5, y: 154.5 },
      { cmd: "L", x: 176.5, y: 67.5 },
      { cmd: "Z" },
    ],
  },
  {
    id: "nun",
    label: "נ",
    segments: [
      { cmd: "M", x: 323.5, y: 8.5 },
      { cmd: "C", c1x: 331, c1y: 6.4, c2x: 339.5, c2y: 5.5, x: 347.5, y: 5.5 },
      { cmd: "C", c1x: 377.5, c1y: 5.5, c2x: 392.5, c2y: 20.5, x: 392.5, y: 47.5 },
      { cmd: "L", x: 392.5, y: 154.5 },
      { cmd: "L", x: 321.5, y: 154.5 },
      { cmd: "L", x: 321.5, y: 131.5 },
      { cmd: "L", x: 365.5, y: 131.5 },
      { cmd: "L", x: 365.5, y: 50.5 },
      { cmd: "C", c1x: 365.5, c1y: 35.5, c2x: 358.5, c2y: 30.2, x: 341.5, y: 30.2 },
      { cmd: "C", c1x: 335, c1y: 30.2, c2x: 329.5, c2y: 30.6, x: 325.5, y: 31.2 },
      { cmd: "Z" },
    ],
  },
];

export function segmentsToSvgPath(segments: readonly VectorSegment[]): string {
  return segments
    .map((s) => {
      switch (s.cmd) {
        case "M":
          return `M ${s.x} ${s.y}`;
        case "L":
          return `L ${s.x} ${s.y}`;
        case "Q":
          return `Q ${s.cx} ${s.cy} ${s.x} ${s.y}`;
        case "C":
          return `C ${s.c1x} ${s.c1y} ${s.c2x} ${s.c2y} ${s.x} ${s.y}`;
        case "Z":
          return "Z";
      }
    })
    .join(" ");
}

export function getNamerSvgPaths(): Array<{ id: string; label: string; d: string }> {
  return NAMER_GLYPH_VECTORS.map((g) => ({
    id: g.id,
    label: g.label,
    d: segmentsToSvgPath(g.segments),
  }));
}
