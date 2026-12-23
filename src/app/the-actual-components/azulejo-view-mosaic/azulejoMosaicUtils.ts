import {
  PixelParticle,
  clampPixelGap,
  createPixelParticles,
  getDistanceToOrigin,
  stepPixelParticles,
} from "../pixel-canvas/pixelCanvasUtils";

export type AzulejoMotif =
  | "petal"
  | "star"
  | "hexstar"
  | "meander"
  | "spanish"
  | "flower"
  | "turkish"
  | "french"
  | "arch"
  | "wave"
  | "diamond"
  | "sunburst"
  | "clover"
  | "chevron";

export type TileRotation = 0 | 90 | 180 | 270;

export type AzulejoPaletteId = "lisboa" | "porto" | "aveiro" | "noite";

export type MosaicLayoutMode = "grid" | "spotlight";

export interface AzulejoPalette {
  id: AzulejoPaletteId | string;
  label: string;
  base: string;
  primary: string;
  secondary: string;
  accent: string;
  grout: string;
  shimmerColors: string[];
  isDark?: boolean;
}

export interface AzulejoTileItem {
  id: string;
  title: string;
  subtitle?: string;
  category: string;
  motif: AzulejoMotif;
  rotation?: TileRotation;
  description?: string;
  origin?: string;
  glazeFinish?: string;
  tags?: string[];
}

export type SvgShapePrimitive =
  | {
      kind: "rect";
      x: number;
      y: number;
      width: number;
      height: number;
      rx?: number;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      kind: "circle";
      cx: number;
      cy: number;
      r: number;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      kind: "path";
      d: string;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      strokeLinecap?: "round" | "square" | "butt";
      opacity?: number;
    }
  | {
      kind: "polygon";
      points: string;
      fill: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    };

export const AZULEJO_MOTIFS: readonly AzulejoMotif[] = [
  "petal",
  "star",
  "hexstar",
  "meander",
  "spanish",
  "flower",
  "turkish",
  "french",
  "arch",
  "wave",
  "diamond",
  "sunburst",
  "clover",
  "chevron",
];

// Strictly shades of cobalt, ultramarine, cerulean, sky-blue, porcelain-white, and cool blue-slate grout
export const AZULEJO_PALETTES: Record<AzulejoPaletteId, AzulejoPalette> = {
  lisboa: {
    id: "lisboa",
    label: "Lisboa Cobalto",
    base: "#f6fafe",
    primary: "#103a82",
    secondary: "#2563b8",
    accent: "#6aa8ea",
    grout: "#d0dceb",
    shimmerColors: ["#f6fafe", "#93c5fd", "#2563b8", "#103a82"],
    isDark: false,
  },
  porto: {
    id: "porto",
    label: "São Bento Ultramar",
    base: "#f1f6ff",
    primary: "#0c2d6b",
    secondary: "#1e52a8",
    accent: "#5592dc",
    grout: "#c3d3e7",
    shimmerColors: ["#f1f6ff", "#60a5fa", "#1e52a8", "#0c2d6b"],
    isDark: false,
  },
  aveiro: {
    id: "aveiro",
    label: "Ria de Aveiro",
    base: "#f2faff",
    primary: "#0e4d8a",
    secondary: "#2278c4",
    accent: "#78c3f9",
    grout: "#c7deef",
    shimmerColors: ["#f2faff", "#78c3f9", "#2278c4", "#0e4d8a"],
    isDark: false,
  },
  noite: {
    id: "noite",
    label: "Cobalto Noturno",
    base: "#081733",
    primary: "#3b82f6",
    secondary: "#1d4ed8",
    accent: "#bae6fd",
    grout: "#122a54",
    shimmerColors: ["#dbeafe", "#60a5fa", "#3b82f6", "#1d4ed8"],
    isDark: true,
  },
};

const LEGACY_PALETTE_MAP: Record<string, AzulejoPaletteId> = {
  aegean: "lisboa",
  terracotta: "porto",
  olive: "aveiro",
  obsidian: "noite",
};

export const DEFAULT_AZULEJO_ITEMS: AzulejoTileItem[] = [
  {
    id: "alfama-petal",
    title: "Alfama Roseta de Tapete",
    subtitle: "Four-fold tin-glazed cobalt rosette",
    category: "Floral",
    motif: "petal",
    rotation: 0,
    origin: "Lisboa, Portugal",
    glazeFinish: "Faiança Azul Cobalto",
    description:
      "Corner-anchored cobalt quarter rosettes framed by fine porcelain cercadura lines that bloom across four joined tiles.",
    tags: ["Tapete", "Alfama", "Cobalto"],
  },
  {
    id: "sao-bento-star",
    title: "Estrela de São Bento",
    subtitle: "Eight-point faience compass",
    category: "Geometric",
    motif: "star",
    rotation: 0,
    origin: "Porto, Portugal",
    glazeFinish: "Vidrado Estanhado",
    description:
      "Two interlocking cobalt squares framing an inner porcelain ring and four-pointed compass star.",
    tags: ["Porto", "Estrela", "8-Pontas"],
  },
  {
    id: "sagres-hexstar",
    title: "Estrela Trígona do Atlântico",
    subtitle: "Six-point dual-triangle hexagram",
    category: "Geometric",
    motif: "hexstar",
    rotation: 0,
    origin: "Sagres, Portugal",
    glazeFinish: "Porcelana Cobalto",
    description:
      "Two overlapping equilateral cobalt triangles surrounding a three-pointed compass emblem within a quasi-Greek stepped frame.",
    tags: ["Sagres", "Hexagrama", "6-Pontas"],
  },
  {
    id: "egeu-meander",
    title: "Meandro do Egeu",
    subtitle: "Quasi-Greek key & Azulejo rosette",
    category: "Architectural",
    motif: "meander",
    rotation: 0,
    origin: "Lisboa · Aegean Fusion",
    glazeFinish: "Esmalte Cicládico",
    description:
      "Four-fold Cycladic Greek-key meander frame enclosing a crisp Portuguese cobalt medallion.",
    tags: ["Meandro", "Egeu", "Clássico"],
  },
  {
    id: "sevilha-spanish",
    title: "Cruz de Sevilha e Lisboa",
    subtitle: "Quasi-Spanish Sevillano star-cross",
    category: "Geometric",
    motif: "spanish",
    rotation: 0,
    origin: "Lisboa · Sevilla Fusion",
    glazeFinish: "Cuenca Azul",
    description:
      "Iberian cross-and-almond lattice pairing Talavera scalloped motifs with crisp Portuguese cobalt glazing.",
    tags: ["Sevilla", "Talavera", "Ibérico"],
  },
  {
    id: "gzhel-flower",
    title: "Flor de Gzhel e Tejo",
    subtitle: "Azulejo-inspired folk cobalt bloom",
    category: "Floral",
    motif: "flower",
    rotation: 0,
    origin: "Lisboa · Gzhel Fusion",
    glazeFinish: "Cobalto Folclórico",
    description:
      "Sweeping eight-petal cobalt blossom accented with corner tendrils inside a Portuguese cercadura border.",
    tags: ["Gzhel", "Floral", "Cobalto"],
  },
  {
    id: "iznik-turkish",
    title: "Palmeta de Iznik",
    subtitle: "Quasi-Turkish ogival tulip cartouche",
    category: "Floral",
    motif: "turkish",
    rotation: 0,
    origin: "Lisboa · Iznik Fusion",
    glazeFinish: "Faiença Otomana",
    description:
      "Pointed Anatolian ogival medallion housing a stylized Iznik tulip silhouette framed by stepped corner brackets.",
    tags: ["Iznik", "Tulipa", "Medalhão"],
  },
  {
    id: "rouen-french",
    title: "Faiança de Nevers",
    subtitle: "Quasi-19th century French lambrequin",
    category: "Architectural",
    motif: "french",
    rotation: 0,
    origin: "Lisboa · Rouen Fusion",
    glazeFinish: "Faiança Clássica",
    description:
      "19th-century French scalloped lambrequin cartouche and pearl bead ring set in Portuguese cobalt glaze.",
    tags: ["Nevers", "Rouen", "XIX"],
  },
  {
    id: "coimbra-arch",
    title: "Arco Real de Coimbra",
    subtitle: "Cloister vaulted blue portal",
    category: "Architectural",
    motif: "arch",
    rotation: 0,
    origin: "Coimbra, Portugal",
    glazeFinish: "Brilho de Forno",
    description:
      "Stepped Manueline-era arched niche rendered in layered cobalt washes with corner medallion studs.",
    tags: ["Coimbra", "Arco", "Claustro"],
  },
  {
    id: "aveiro-wave",
    title: "Ondas da Ria de Aveiro",
    subtitle: "Flowing Atlantic ribbon curves",
    category: "Coastal",
    motif: "wave",
    rotation: 0,
    origin: "Aveiro, Portugal",
    glazeFinish: "Esmalte Atlântico",
    description:
      "Alternating deep and translucent cerulean arcs engineered to weave continuous maritime currents across a wall grid.",
    tags: ["Aveiro", "Ondas", "Atlântico"],
  },
  {
    id: "ribeira-diamond",
    title: "Losango da Ribeira",
    subtitle: "Faceted cobalt lozenge lattice",
    category: "Geometric",
    motif: "diamond",
    rotation: 0,
    origin: "Vila Nova de Gaia, Portugal",
    glazeFinish: "Cerâmica Vitrificada",
    description:
      "Two-tone cobalt lozenges bounded by quasi-Greek corner keys that lock into Mediterranean facade lattices.",
    tags: ["Ribeira", "Losango", "Fachada"],
  },
  {
    id: "sintra-sunburst",
    title: "Rosa dos Ventos de Sintra",
    subtitle: "Radiating maritime crest",
    category: "Floral",
    motif: "sunburst",
    rotation: 0,
    origin: "Sintra, Portugal",
    glazeFinish: "Cobalto Aquarelado",
    description:
      "Sixteen alternating cobalt and cerulean rays radiating from a porcelain ring, echoing historic Sintra palace tile friezes.",
    tags: ["Sintra", "Rosa", "Real"],
  },
  {
    id: "obidos-clover",
    title: "Trevo da Vila de Óbidos",
    subtitle: "Intersecting acanthus quatrefoil",
    category: "Architectural",
    motif: "clover",
    rotation: 0,
    origin: "Óbidos, Portugal",
    glazeFinish: "Porcelana Polida",
    description:
      "Crisp scalloped quatrefoil set against rich ultramarine corners, calibrated for 2x2 rotational courtyard panels.",
    tags: ["Óbidos", "Trevo", "Painel"],
  },
  {
    id: "viana-chevron",
    title: "Trama de Viana do Castelo",
    subtitle: "Stepped Minho diagonal weave",
    category: "Coastal",
    motif: "chevron",
    rotation: 0,
    origin: "Viana do Castelo, Portugal",
    glazeFinish: "Grés Azul Frio",
    description:
      "Layered cobalt diagonal ribbons inspired by northern Portuguese ceramic borders, shifting into nested diamonds when turned.",
    tags: ["Viana", "Trama", "Minho"],
  },
];

export function resolveAzulejoPalette(
  palette?: AzulejoPaletteId | AzulejoPalette | string
): AzulejoPalette {
  if (!palette) return AZULEJO_PALETTES.lisboa;
  if (typeof palette === "string") {
    const mapped = LEGACY_PALETTE_MAP[palette] ?? palette;
    return (
      AZULEJO_PALETTES[mapped as AzulejoPaletteId] ?? AZULEJO_PALETTES.lisboa
    );
  }
  return {
    ...AZULEJO_PALETTES.lisboa,
    ...palette,
    shimmerColors:
      palette.shimmerColors && palette.shimmerColors.length > 0
        ? palette.shimmerColors
        : [palette.base, palette.primary, palette.secondary, palette.accent],
  };
}

export function swapAzulejoPrimarySecondary(
  palette: AzulejoPalette
): AzulejoPalette {
  return {
    ...palette,
    primary: palette.secondary,
    secondary: palette.primary,
  };
}

export function nextTileRotation(current: TileRotation = 0): TileRotation {
  const normalized = (((Math.round(current / 90) * 90) % 360) + 360) % 360;
  return ((normalized + 90) % 360) as TileRotation;
}

export function normalizeTileRotation(rotation?: number): TileRotation {
  if (!Number.isFinite(rotation)) return 0;
  const snapped =
    (((Math.round((rotation as number) / 90) * 90) % 360) + 360) % 360;
  return snapped as TileRotation;
}

function buildSimpleCercaduraBorder(
  palette: AzulejoPalette,
  inverse = false
): SvgShapePrimitive[] {
  const strokeMain = inverse ? palette.base : palette.primary;
  const strokeSub = inverse ? palette.accent : palette.secondary;
  return [
    {
      kind: "rect",
      x: 3,
      y: 3,
      width: 94,
      height: 94,
      fill: "none",
      stroke: strokeMain,
      strokeWidth: 0.75,
      opacity: inverse ? 0.35 : 0.3,
    },
    {
      kind: "rect",
      x: 6,
      y: 6,
      width: 88,
      height: 88,
      fill: "none",
      stroke: strokeSub,
      strokeWidth: 0.45,
      opacity: inverse ? 0.25 : 0.22,
    },
  ];
}

function buildQuasiGreekCercaduraBorder(
  palette: AzulejoPalette
): SvgShapePrimitive[] {
  const { primary, secondary } = palette;
  return [
    {
      kind: "path",
      d: "M 3.5 13.0 L 3.5 3.5 L 13.0 3.5 L 13.0 9.5 L 7.5 9.5 L 7.5 6.5 L 10.0 6.5",
      fill: "none",
      stroke: primary,
      strokeWidth: 0.95,
      strokeLinecap: "square",
      opacity: 0.52,
    },
    {
      kind: "path",
      d: "M 87.0 3.5 L 96.5 3.5 L 96.5 13.0 L 90.5 13.0 L 90.5 7.5 L 93.5 7.5 L 93.5 10.0",
      fill: "none",
      stroke: primary,
      strokeWidth: 0.95,
      strokeLinecap: "square",
      opacity: 0.52,
    },
    {
      kind: "path",
      d: "M 96.5 87.0 L 96.5 96.5 L 87.0 96.5 L 87.0 90.5 L 92.5 90.5 L 92.5 93.5 L 90.0 93.5",
      fill: "none",
      stroke: primary,
      strokeWidth: 0.95,
      strokeLinecap: "square",
      opacity: 0.52,
    },
    {
      kind: "path",
      d: "M 13.0 96.5 L 3.5 96.5 L 3.5 87.0 L 9.5 87.0 L 9.5 92.5 L 6.5 92.5 L 6.5 90.0",
      fill: "none",
      stroke: primary,
      strokeWidth: 0.95,
      strokeLinecap: "square",
      opacity: 0.52,
    },
    {
      kind: "path",
      d: "M 15.5 3.5 H 84.5 M 96.5 15.5 V 84.5 M 84.5 96.5 H 15.5 M 3.5 84.5 V 15.5",
      fill: "none",
      stroke: secondary,
      strokeWidth: 0.65,
      opacity: 0.34,
    },
  ];
}

export function generateAzulejoMotifShapes(
  motif: AzulejoMotif,
  palette: AzulejoPalette
): SvgShapePrimitive[] {
  const { base, primary, secondary, accent } = palette;
  const simpleBorder = buildSimpleCercaduraBorder(palette);
  const greekPortBorder = buildQuasiGreekCercaduraBorder(palette);

  switch (motif) {
    case "petal":
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: base },
        { kind: "path", d: "M0 0 H52 A52 52 0 0 1 0 52 Z", fill: accent, opacity: 0.28 },
        { kind: "path", d: "M100 0 V52 A52 52 0 0 1 48 0 Z", fill: accent, opacity: 0.28 },
        { kind: "path", d: "M100 100 H48 A52 52 0 0 1 100 48 Z", fill: accent, opacity: 0.28 },
        { kind: "path", d: "M0 100 V48 A52 52 0 0 1 52 100 Z", fill: accent, opacity: 0.28 },
        { kind: "path", d: "M0 0 H42 A42 42 0 0 1 0 42 Z", fill: primary },
        { kind: "path", d: "M100 0 V42 A42 42 0 0 1 58 0 Z", fill: secondary },
        { kind: "path", d: "M100 100 H58 A42 42 0 0 1 100 58 Z", fill: primary },
        { kind: "path", d: "M0 100 V58 A42 42 0 0 1 42 100 Z", fill: secondary },
        { kind: "path", d: "M0 0 H25 A25 25 0 0 1 0 25 Z", fill: base, opacity: 0.92 },
        { kind: "path", d: "M100 0 V25 A25 25 0 0 1 75 0 Z", fill: base, opacity: 0.92 },
        { kind: "path", d: "M100 100 H75 A25 25 0 0 1 100 75 Z", fill: base, opacity: 0.92 },
        { kind: "path", d: "M0 100 V75 A25 25 0 0 1 25 100 Z", fill: base, opacity: 0.92 },
        { kind: "path", d: "M0 0 H12 A12 12 0 0 1 0 12 Z", fill: accent, opacity: 0.78 },
        { kind: "path", d: "M100 0 V12 A12 12 0 0 1 88 0 Z", fill: accent, opacity: 0.78 },
        { kind: "path", d: "M100 100 H88 A12 12 0 0 1 100 88 Z", fill: accent, opacity: 0.78 },
        { kind: "path", d: "M0 100 V88 A12 12 0 0 1 12 100 Z", fill: accent, opacity: 0.78 },
        { kind: "circle", cx: 50, cy: 50, r: 23, fill: "none", stroke: secondary, strokeWidth: 1.1, opacity: 0.65 },
        { kind: "polygon", points: "50,31 55,45 69,50 55,55 50,69 45,55 31,50 45,45", fill: primary },
        { kind: "circle", cx: 50, cy: 50, r: 9, fill: accent },
        { kind: "circle", cx: 50, cy: 50, r: 4, fill: base },
        ...simpleBorder,
      ];

    case "star":
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: base },
        { kind: "rect", x: 18, y: 18, width: 64, height: 64, fill: primary },
        {
          kind: "polygon",
          points: "50,6 94,50 50,94 6,50",
          fill: secondary,
          opacity: 0.94,
        },
        {
          kind: "polygon",
          points: "50,15 85,50 50,85 15,50",
          fill: "none",
          stroke: base,
          strokeWidth: 1.1,
          opacity: 0.78,
        },
        { kind: "circle", cx: 50, cy: 50, r: 21, fill: base },
        { kind: "circle", cx: 50, cy: 50, r: 16.5, fill: "none", stroke: secondary, strokeWidth: 1 },
        { kind: "polygon", points: "50,36 53.5,46.5 64,50 53.5,53.5 50,64 46.5,53.5 36,50 46.5,46.5", fill: primary },
        { kind: "circle", cx: 50, cy: 50, r: 4.5, fill: accent },
        ...greekPortBorder,
      ];

    case "hexstar":
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: base },
        {
          kind: "polygon",
          points: "50,7 87.24,71.5 12.76,71.5",
          fill: primary,
        },
        {
          kind: "polygon",
          points: "50,93 12.76,28.5 87.24,28.5",
          fill: secondary,
          opacity: 0.94,
        },
        {
          kind: "polygon",
          points: "50,85 19.69,32.5 80.31,32.5",
          fill: "none",
          stroke: base,
          strokeWidth: 1.1,
          opacity: 0.78,
        },
        { kind: "circle", cx: 50, cy: 50, r: 20.5, fill: base },
        { kind: "circle", cx: 50, cy: 50, r: 16, fill: "none", stroke: secondary, strokeWidth: 1 },
        {
          kind: "polygon",
          points: "50,35.5 53.64,47.9 62.56,57.25 50,54.2 37.44,57.25 46.36,47.9",
          fill: primary,
        },
        { kind: "circle", cx: 50, cy: 50, r: 4.2, fill: accent },
        ...greekPortBorder,
      ];

    case "meander":
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: base },
        {
          kind: "path",
          d: "M 22 14 H 15 V 20 H 8 V 8 H 74 V 20 H 58 V 14 H 66",
          fill: "none",
          stroke: primary,
          strokeWidth: 2.6,
          strokeLinecap: "square",
        },
        {
          kind: "path",
          d: "M 86 22 V 15 H 80 V 8 H 92 V 74 H 80 V 58 H 86 V 66",
          fill: "none",
          stroke: primary,
          strokeWidth: 2.6,
          strokeLinecap: "square",
        },
        {
          kind: "path",
          d: "M 78 86 H 85 V 80 H 92 V 92 H 26 V 80 H 42 V 86 H 34",
          fill: "none",
          stroke: primary,
          strokeWidth: 2.6,
          strokeLinecap: "square",
        },
        {
          kind: "path",
          d: "M 14 78 V 85 H 20 V 92 H 8 V 26 H 20 V 42 H 14 V 34",
          fill: "none",
          stroke: primary,
          strokeWidth: 2.6,
          strokeLinecap: "square",
        },
        {
          kind: "rect",
          x: 24.5,
          y: 24.5,
          width: 51,
          height: 51,
          fill: "none",
          stroke: secondary,
          strokeWidth: 1,
          opacity: 0.72,
        },
        { kind: "circle", cx: 50, cy: 50, r: 21, fill: secondary },
        { kind: "circle", cx: 50, cy: 50, r: 17.5, fill: base },
        { kind: "circle", cx: 50, cy: 50, r: 14, fill: "none", stroke: accent, strokeWidth: 1 },
        { kind: "polygon", points: "50,34 53.5,46.5 66,50 53.5,53.5 50,66 46.5,53.5 34,50 46.5,46.5", fill: primary },
        { kind: "circle", cx: 50, cy: 50, r: 4.5, fill: accent },
      ];

    case "spanish":
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: base },
        // Diagonal Sevillano almond petals
        { kind: "path", d: "M 62.7 62.7 Q 65.2 78.6 81.1 81.1 Q 78.6 65.2 62.7 62.7 Z", fill: secondary },
        { kind: "path", d: "M 37.3 62.7 Q 21.4 65.2 18.9 81.1 Q 34.8 78.6 37.3 62.7 Z", fill: secondary },
        { kind: "path", d: "M 37.3 37.3 Q 34.8 21.4 18.9 18.9 Q 21.4 34.8 37.3 37.3 Z", fill: secondary },
        { kind: "path", d: "M 62.7 37.3 Q 78.6 34.8 81.1 18.9 Q 65.2 21.4 62.7 37.3 Z", fill: secondary },
        // Iberian stepped cross
        {
          kind: "path",
          d: "M 41 11 H 59 V 41 H 89 V 59 H 59 V 89 H 41 V 59 H 11 V 41 H 41 Z",
          fill: primary,
        },
        {
          kind: "path",
          d: "M 44 15 H 56 V 44 H 85 V 56 H 56 V 85 H 44 V 56 H 15 V 44 H 44 Z",
          fill: "none",
          stroke: base,
          strokeWidth: 1.05,
          opacity: 0.72,
        },
        // Central Talavera rosette
        { kind: "circle", cx: 50, cy: 50, r: 16.5, fill: base },
        { kind: "circle", cx: 50, cy: 50, r: 13, fill: "none", stroke: secondary, strokeWidth: 1 },
        { kind: "polygon", points: "50,38 53,47 62,50 53,53 50,62 47,53 38,50 47,47", fill: primary },
        { kind: "circle", cx: 50, cy: 50, r: 4, fill: accent },
        // Corner Talavera droplets
        { kind: "circle", cx: 18.5, cy: 50, r: 2.3, fill: accent },
        { kind: "circle", cx: 81.5, cy: 50, r: 2.3, fill: accent },
        { kind: "circle", cx: 50, cy: 18.5, r: 2.3, fill: accent },
        { kind: "circle", cx: 50, cy: 81.5, r: 2.3, fill: accent },
        ...greekPortBorder,
      ];

    case "flower":
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: base },
        // Gzhel corner leaf flourishes
        { kind: "path", d: "M 13 24 Q 14 14 24 13 Q 19 20 13 24 Z", fill: accent, opacity: 0.85 },
        { kind: "path", d: "M 87 24 Q 86 14 76 13 Q 81 20 87 24 Z", fill: accent, opacity: 0.85 },
        { kind: "path", d: "M 87 76 Q 86 86 76 87 Q 81 80 87 76 Z", fill: accent, opacity: 0.85 },
        { kind: "path", d: "M 13 76 Q 14 86 24 87 Q 19 80 13 76 Z", fill: accent, opacity: 0.85 },
        // Diagonal cobalt folk petals
        { kind: "path", d: "M 58.8 54.7 Q 71.2 61.3 74.7 74.7 Q 61.3 71.2 54.7 58.8 Z", fill: secondary },
        { kind: "path", d: "M 45.3 58.8 Q 38.7 71.2 25.3 74.7 Q 28.8 61.3 41.2 54.7 Z", fill: secondary },
        { kind: "path", d: "M 41.2 45.3 Q 28.8 38.7 25.3 25.3 Q 38.7 28.8 45.3 41.2 Z", fill: secondary },
        { kind: "path", d: "M 54.7 41.2 Q 61.3 28.8 74.7 25.3 Q 71.2 38.7 58.8 45.3 Z", fill: secondary },
        // Cardinal primary Gzhel petals
        { kind: "path", d: "M 59.6 47.1 Q 73.0 43.0 85.0 50.0 Q 73.0 57.0 59.6 52.9 Z", fill: primary },
        { kind: "path", d: "M 52.9 59.6 Q 57.0 73.0 50.0 85.0 Q 43.0 73.0 47.1 59.6 Z", fill: primary },
        { kind: "path", d: "M 40.4 52.9 Q 27.0 57.0 15.0 50.0 Q 27.0 43.0 40.4 47.1 Z", fill: primary },
        { kind: "path", d: "M 47.1 40.4 Q 43.0 27.0 50.0 15.0 Q 57.0 27.0 52.9 40.4 Z", fill: primary },
        // Porcelain brush-stroke veins on cardinal petals
        { kind: "path", d: "M 61 50 H 78 M 39 50 H 22 M 50 61 V 78 M 50 39 V 22", fill: "none", stroke: base, strokeWidth: 1.15, strokeLinecap: "round", opacity: 0.78 },
        // Central Gzhel flower stamen
        { kind: "circle", cx: 50, cy: 50, r: 12.5, fill: base },
        { kind: "circle", cx: 50, cy: 50, r: 9, fill: accent },
        { kind: "circle", cx: 50, cy: 50, r: 4.5, fill: primary },
        ...simpleBorder,
      ];

    case "turkish":
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: base },
        // Outer Ottoman ogival shamsa cartouche
        {
          kind: "path",
          d: "M 50 7 C 72 22 86 36 93 50 C 86 64 72 78 50 93 C 28 78 14 64 7 50 C 14 36 28 22 50 7 Z",
          fill: primary,
        },
        // Inner porcelain ogive
        {
          kind: "path",
          d: "M 50 14 C 67 26 78 38 84 50 C 78 62 67 74 50 86 C 33 74 22 62 16 50 C 22 38 33 26 50 14 Z",
          fill: base,
        },
        // Inner cerulean ogive border
        {
          kind: "path",
          d: "M 50 19 C 64 29 73 39 78 50 C 73 61 64 71 50 81 C 36 71 27 61 22 50 C 27 39 36 29 50 19 Z",
          fill: "none",
          stroke: secondary,
          strokeWidth: 1.25,
        },
        // Stylized Iznik tulip / palmette silhouette inside the cartouche
        {
          kind: "path",
          d: "M 50 28 C 43 38 41 48 50 58 C 59 48 57 38 50 28 Z",
          fill: primary,
        },
        {
          kind: "path",
          d: "M 50 56 C 42 54 34 48 33 38 C 40 42 45 47 50 56 Z",
          fill: secondary,
        },
        {
          kind: "path",
          d: "M 50 56 C 58 54 66 48 67 38 C 60 42 55 47 50 56 Z",
          fill: secondary,
        },
        // Calyx & stem base
        { kind: "circle", cx: 50, cy: 61, r: 4.5, fill: accent },
        { kind: "path", d: "M 50 65.5 V 74 M 44 70 H 56", fill: "none", stroke: primary, strokeWidth: 1.5, strokeLinecap: "round" },
        ...greekPortBorder,
      ];

    case "french":
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: base },
        // Neoclassical Rouen / Nevers corner lozenge frame
        {
          kind: "rect",
          x: 14,
          y: 14,
          width: 72,
          height: 72,
          fill: "none",
          stroke: primary,
          strokeWidth: 1.2,
          opacity: 0.5,
        },
        // 12-lobe scalloped lambrequin ring
        { kind: "circle", cx: 78.0, cy: 50.0, r: 7.5, fill: secondary },
        { kind: "circle", cx: 74.2, cy: 64.0, r: 7.5, fill: secondary },
        { kind: "circle", cx: 64.0, cy: 74.2, r: 7.5, fill: secondary },
        { kind: "circle", cx: 50.0, cy: 78.0, r: 7.5, fill: secondary },
        { kind: "circle", cx: 36.0, cy: 74.2, r: 7.5, fill: secondary },
        { kind: "circle", cx: 25.8, cy: 64.0, r: 7.5, fill: secondary },
        { kind: "circle", cx: 22.0, cy: 50.0, r: 7.5, fill: secondary },
        { kind: "circle", cx: 25.8, cy: 36.0, r: 7.5, fill: secondary },
        { kind: "circle", cx: 36.0, cy: 25.8, r: 7.5, fill: secondary },
        { kind: "circle", cx: 50.0, cy: 22.0, r: 7.5, fill: secondary },
        { kind: "circle", cx: 64.0, cy: 25.8, r: 7.5, fill: secondary },
        { kind: "circle", cx: 74.2, cy: 36.0, r: 7.5, fill: secondary },
        // Inner porcelain & cobalt medallion
        { kind: "circle", cx: 50, cy: 50, r: 24.5, fill: primary },
        { kind: "circle", cx: 50, cy: 50, r: 20, fill: base },
        { kind: "circle", cx: 50, cy: 50, r: 16.5, fill: "none", stroke: accent, strokeWidth: 1.1 },
        // Pearl bead ring around perimeter
        { kind: "circle", cx: 87.5, cy: 50.0, r: 1.7, fill: accent },
        { kind: "circle", cx: 68.8, cy: 82.5, r: 1.7, fill: accent },
        { kind: "circle", cx: 31.2, cy: 82.5, r: 1.7, fill: accent },
        { kind: "circle", cx: 12.5, cy: 50.0, r: 1.7, fill: accent },
        { kind: "circle", cx: 31.2, cy: 17.5, r: 1.7, fill: accent },
        { kind: "circle", cx: 68.8, cy: 17.5, r: 1.7, fill: accent },
        // Central neoclassical fleur rosette
        { kind: "polygon", points: "50,35 54,46 65,50 54,54 50,65 46,54 35,50 46,46", fill: primary },
        { kind: "circle", cx: 50, cy: 50, r: 4.5, fill: accent },
        ...simpleBorder,
      ];

    case "arch":
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: base },
        { kind: "path", d: "M12 96 V50 A38 38 0 0 1 88 50 V96 Z", fill: accent, opacity: 0.24 },
        { kind: "path", d: "M16 96 V50 A34 34 0 0 1 84 50 V96 Z", fill: primary },
        { kind: "path", d: "M22 96 V51 A28 28 0 0 1 78 51 V96 Z", fill: base },
        { kind: "path", d: "M26.5 96 V52 A23.5 23.5 0 0 1 73.5 52 V96 Z", fill: secondary },
        { kind: "path", d: "M34 96 V55 A16 16 0 0 1 66 55 V96 Z", fill: base, opacity: 0.18 },
        { kind: "circle", cx: 50, cy: 48, r: 12, fill: base },
        { kind: "circle", cx: 50, cy: 48, r: 7.5, fill: accent },
        { kind: "circle", cx: 50, cy: 48, r: 3.2, fill: primary },
        { kind: "circle", cx: 18, cy: 18, r: 3.6, fill: secondary, opacity: 0.85 },
        { kind: "circle", cx: 82, cy: 18, r: 3.6, fill: secondary, opacity: 0.85 },
        ...greekPortBorder,
      ];

    case "wave":
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: base },
        { kind: "path", d: "M0 0 H100 A100 100 0 0 1 0 100 Z", fill: accent, opacity: 0.2 },
        { kind: "path", d: "M0 78 A78 78 0 0 0 78 0 H61 A61 61 0 0 1 0 61 Z", fill: primary },
        { kind: "path", d: "M0 46 A46 46 0 0 0 46 0 H31 A31 31 0 0 1 0 31 Z", fill: secondary },
        { kind: "path", d: "M100 22 A78 78 0 0 0 22 100 H39 A61 61 0 0 1 100 39 Z", fill: primary },
        { kind: "path", d: "M100 54 A46 46 0 0 0 54 100 H69 A31 31 0 0 1 100 69 Z", fill: accent },
        { kind: "circle", cx: 50, cy: 50, r: 6.5, fill: base },
        { kind: "circle", cx: 50, cy: 50, r: 3.5, fill: primary },
        ...simpleBorder,
      ];

    case "diamond":
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: base },
        { kind: "polygon", points: "50,6 94,50 50,50", fill: primary },
        { kind: "polygon", points: "50,50 94,50 50,94", fill: secondary },
        { kind: "polygon", points: "6,50 50,50 50,94", fill: primary },
        { kind: "polygon", points: "6,50 50,6 50,50", fill: secondary },
        { kind: "polygon", points: "50,23 77,50 50,77 23,50", fill: base },
        {
          kind: "polygon",
          points: "50,30 70,50 50,70 30,50",
          fill: "none",
          stroke: primary,
          strokeWidth: 1.1,
          opacity: 0.72,
        },
        { kind: "polygon", points: "50,36 64,50 50,64 36,50", fill: accent },
        { kind: "circle", cx: 50, cy: 50, r: 4, fill: primary },
        ...greekPortBorder,
      ];

    case "sunburst":
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: base },
        { kind: "polygon", points: "50,50 38,5 62,5", fill: primary },
        { kind: "polygon", points: "50,50 95,38 95,62", fill: primary },
        { kind: "polygon", points: "50,50 62,95 38,95", fill: primary },
        { kind: "polygon", points: "50,50 5,62 5,38", fill: primary },
        { kind: "polygon", points: "50,50 80,6 94,20", fill: secondary },
        { kind: "polygon", points: "50,50 94,80 80,94", fill: secondary },
        { kind: "polygon", points: "50,50 20,94 6,80", fill: secondary },
        { kind: "polygon", points: "50,50 6,20 20,6", fill: secondary },
        { kind: "circle", cx: 50, cy: 50, r: 22.5, fill: base },
        { kind: "circle", cx: 50, cy: 50, r: 18, fill: "none", stroke: primary, strokeWidth: 1.1 },
        { kind: "circle", cx: 50, cy: 50, r: 12.5, fill: accent },
        { kind: "circle", cx: 50, cy: 50, r: 5, fill: primary },
        ...greekPortBorder,
      ];

    case "clover":
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: primary },
        { kind: "circle", cx: 50, cy: 29, r: 19.5, fill: base },
        { kind: "circle", cx: 71, cy: 50, r: 19.5, fill: base },
        { kind: "circle", cx: 50, cy: 71, r: 19.5, fill: base },
        { kind: "circle", cx: 29, cy: 50, r: 19.5, fill: base },
        { kind: "circle", cx: 50, cy: 50, r: 20.5, fill: secondary },
        { kind: "circle", cx: 50, cy: 50, r: 16.5, fill: "none", stroke: base, strokeWidth: 1.05, opacity: 0.78 },
        { kind: "polygon", points: "50,35 65,50 50,65 35,50", fill: accent },
        { kind: "circle", cx: 50, cy: 50, r: 5, fill: base },
        ...buildSimpleCercaduraBorder(palette, true),
      ];

    case "chevron":
    default:
      return [
        { kind: "rect", x: 0, y: 0, width: 100, height: 100, fill: base },
        { kind: "polygon", points: "0,0 50,0 100,50 100,100 50,50 0,50", fill: primary },
        { kind: "polygon", points: "0,50 50,50 100,100 50,100", fill: secondary },
        { kind: "polygon", points: "54,4 96,4 96,46", fill: accent, opacity: 0.88 },
        { kind: "polygon", points: "4,72 28,96 4,96", fill: accent, opacity: 0.88 },
        { kind: "path", d: "M0 50 L50 100", fill: "none", stroke: base, strokeWidth: 1.2, opacity: 0.65 },
        { kind: "path", d: "M0 0 L100 100", fill: "none", stroke: base, strokeWidth: 1.1, opacity: 0.45 },
        ...simpleBorder,
      ];
  }
}

function escapeXmlAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function buildAzulejoTileSvgMarkup(
  motif: AzulejoMotif,
  palette: AzulejoPalette,
  rotation: TileRotation = 0,
  sizePx = 120
): string {
  const safeSize = Math.max(24, Math.min(1024, Math.round(sizePx)));
  const safeRotation = normalizeTileRotation(rotation);
  const shapes = generateAzulejoMotifShapes(motif, palette);

  const shapeTags = shapes
    .map((shape) => {
      const opacityAttr =
        shape.opacity !== undefined ? ` opacity="${shape.opacity}"` : "";
      const strokeAttr = shape.stroke
        ? ` stroke="${escapeXmlAttr(shape.stroke)}" stroke-width="${shape.strokeWidth ?? 1}"`
        : "";
      if (shape.kind === "rect") {
        const rxAttr = shape.rx !== undefined ? ` rx="${shape.rx}"` : "";
        return `<rect x="${shape.x}" y="${shape.y}" width="${shape.width}" height="${shape.height}"${rxAttr} fill="${escapeXmlAttr(shape.fill)}"${strokeAttr}${opacityAttr}/>`;
      }
      if (shape.kind === "circle") {
        return `<circle cx="${shape.cx}" cy="${shape.cy}" r="${shape.r}" fill="${escapeXmlAttr(shape.fill)}"${strokeAttr}${opacityAttr}/>`;
      }
      if (shape.kind === "polygon") {
        return `<polygon points="${escapeXmlAttr(shape.points)}" fill="${escapeXmlAttr(shape.fill)}"${strokeAttr}${opacityAttr}/>`;
      }
      const capAttr = shape.strokeLinecap
        ? ` stroke-linecap="${shape.strokeLinecap}"`
        : "";
      return `<path d="${escapeXmlAttr(shape.d)}" fill="${escapeXmlAttr(shape.fill)}"${strokeAttr}${capAttr}${opacityAttr}/>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${safeSize}" height="${safeSize}" viewBox="0 0 100 100"><g transform="rotate(${safeRotation} 50 50)">${shapeTags}</g><rect x="0.5" y="0.5" width="99" height="99" fill="none" stroke="${escapeXmlAttr(palette.grout)}" stroke-opacity="0.6" stroke-width="1"/></svg>`;
}

export function buildAzulejoCssBackgroundSnippet(
  motif: AzulejoMotif,
  palette: AzulejoPalette,
  rotation: TileRotation = 0,
  tileSizePx = 120
): string {
  const svg = buildAzulejoTileSvgMarkup(motif, palette, rotation, tileSizePx);
  const encoded = encodeURIComponent(svg);
  return `.azulejo-surface {\n  background-color: ${palette.base};\n  background-image: url("data:image/svg+xml,${encoded}");\n  background-repeat: repeat;\n  background-size: ${tileSizePx}px ${tileSizePx}px;\n}`;
}

export function sanitizeViewTransitionName(rawId: string): string {
  const cleaned = rawId
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!cleaned) return "vt-tile";
  return /^[a-z]/.test(cleaned) ? cleaned : `vt-${cleaned}`;
}

export function filterAndOrderTiles(
  items: readonly AzulejoTileItem[],
  category: string,
  query = ""
): AzulejoTileItem[] {
  const normalizedCat = category.trim().toLowerCase();
  const normalizedQuery = query.trim().toLowerCase();

  return items.filter((item) => {
    const matchesCategory =
      !normalizedCat ||
      normalizedCat === "all" ||
      item.category.toLowerCase() === normalizedCat;

    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;

    const haystack = [
      item.title,
      item.subtitle ?? "",
      item.category,
      item.origin ?? "",
      item.motif,
      ...(item.tags ?? []),
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function stepSelectedTileId(
  items: readonly AzulejoTileItem[],
  currentId: string | null,
  direction: 1 | -1
): string | null {
  if (items.length === 0) return null;
  if (!currentId) return items[0].id;
  const idx = items.findIndex((item) => item.id === currentId);
  if (idx === -1) return items[0].id;
  const nextIdx = (idx + direction + items.length) % items.length;
  return items[nextIdx].id;
}

export function createAzulejoPixelField(options: {
  width: number;
  height: number;
  gap: number;
  speed: number;
  colors: string[];
  reducedMotion: boolean;
  originX?: number;
  originY?: number;
  seed?: number;
}): PixelParticle[] {
  const safeGap = clampPixelGap(options.gap);
  const particles = createPixelParticles({
    width: options.width,
    height: options.height,
    gap: safeGap,
    colors:
      options.colors.length > 0
        ? options.colors
        : AZULEJO_PALETTES.lisboa.shimmerColors,
    speed: options.speed,
    reducedMotion: options.reducedMotion,
    originX: options.originX,
    originY: options.originY,
    seed: options.seed ?? 13,
  });

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.minSize = 0.6;
    p.maxSize = 2.6;
    p.maxSizeTarget =
      p.minSize +
      ((p.maxSizeTarget - 0.5) / 1.5) * (p.maxSize - p.minSize);
  }

  return particles;
}

export function stepAzulejoPixelField(options: {
  particles: PixelParticle[];
  active: boolean;
  speed: number;
  reducedMotion: boolean;
  pointerX?: number;
  pointerY?: number;
}): boolean {
  const { particles, active, speed, reducedMotion, pointerX, pointerY } =
    options;

  if (active && pointerX !== undefined && pointerY !== undefined) {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.delayMs = reducedMotion
        ? 0
        : getDistanceToOrigin(p.x, p.y, pointerX, pointerY) * 0.45;
    }
  }

  return stepPixelParticles(
    particles,
    active ? "appear" : "disappear",
    active ? Math.min(100, speed * 1.2) : speed,
    reducedMotion
  );
}