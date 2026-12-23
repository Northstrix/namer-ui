import {
  hexToHsva,
  hsvaToHex,
  hsvaToHsla,
  hsvaToRgba,
  rgbaToHsva,
  hslaToHsva,
  type HsvaColor,
} from "@uiw/color-convert";

export type ColorFormat =
  | "hex"
  | "rgb"
  | "hsl"
  | "hsv"
  | "oklch"
  | "oklab"
  | "cmyk";

export const ALL_COLOR_MODES: readonly ColorFormat[] = [
  "hex",
  "rgb",
  "hsl",
  "hsv",
  "oklch",
  "oklab",
  "cmyk",
];

export interface PaletteSwatch {
  id: string;
  hex: string;
  label: string;
  kind: "shade" | "tint" | "harmony";
}

export type ColorDerivationScheme =
  | "complementary"
  | "analogous"
  | "triadic"
  | "split-complementary"
  | "tetradic"
  | "monochromatic";

export const COLOR_DERIVATION_SCHEMES: ReadonlyArray<{
  id: ColorDerivationScheme;
  label: string;
}> = [
  { id: "complementary", label: "Complementary" },
  { id: "analogous", label: "Analogous" },
  { id: "triadic", label: "Triadic" },
  { id: "split-complementary", label: "Split" },
  { id: "tetradic", label: "Tetradic" },
  { id: "monochromatic", label: "Mono" },
];

export type FloatingLabelDisplayMode = "auto" | "short" | "long";
export type ColorChannelLayout = "auto" | "inline" | "two-row" | "stacked";
export type EyedropperPlacement = "auto" | "inline" | "own-line" | "bar";
export type AlphaInputMode = "slider" | "input" | "both";
export type ModeLabelSwitchWidths = Partial<Record<ColorFormat, number>>;

export const DEFAULT_MODE_LABEL_SWITCH_WIDTHS: Record<ColorFormat, number> = {
  hex: Infinity,
  rgb: 420,
  hsl: 420,
  hsv: 420,
  oklch: 440,
  oklab: 440,
  cmyk: 340,
};

export function resolveFloatingInputLabel({
  shortLabel,
  longLabel,
  widthPx,
  pickerWidthPx,
  modeSwitchWidthPx,
  mode = "auto",
  minWidthPx = 112,
  allowLongLabel = true,
}: {
  shortLabel: string;
  longLabel?: string;
  widthPx?: number;
  pickerWidthPx?: number;
  modeSwitchWidthPx?: number;
  mode?: FloatingLabelDisplayMode;
  minWidthPx?: number;
  allowLongLabel?: boolean;
}): string {
  if (!allowLongLabel || !longLabel || longLabel === shortLabel) return shortLabel;
  if (mode === "short") return shortLabel;
  if (mode === "long") return longLabel;
  if (
    typeof pickerWidthPx === "number" &&
    Number.isFinite(pickerWidthPx) &&
    pickerWidthPx > 0 &&
    typeof modeSwitchWidthPx === "number"
  ) {
    if (!Number.isFinite(modeSwitchWidthPx)) return shortLabel;
    return pickerWidthPx >= modeSwitchWidthPx ? longLabel : shortLabel;
  }
  if (typeof widthPx !== "number" || !Number.isFinite(widthPx) || widthPx <= 0) {
    return shortLabel;
  }
  return widthPx >= minWidthPx ? longLabel : shortLabel;
}

export interface ColorPickerPreset {
  id: string;
  hex: string;
  name?: string;
}

export interface OklabColor {
  lPct: number; // 0..100
  a: number; // roughly -0.4..0.4
  b: number; // roughly -0.4..0.4
}

export interface OklchColor {
  lPct: number; // 0..100
  c: number; // roughly 0..0.4
  h: number; // 0..360
}

export interface CmykColor {
  c: number; // 0..100
  m: number; // 0..100
  y: number; // 0..100
  k: number; // 0..100
}

export const KV_VAR_N = 15;

export const KV_PRESET_COLORS: readonly string[] = [
  "#00A2FA",
  "#A020F0",
  "#2CADF6",
  "#6366F1",
  "#D946EF",
  "#F97316",
  "#FBBF24",
  "#A3E635",
  "#22C55E",
  "#EF4444",
];

const HEX_SHORT_RE = /^#?[0-9a-f]{3}$/i;
const HEX_FULL_RE = /^#?[0-9a-f]{6}$/i;

export function isValidHexInput(raw: string): boolean {
  const s = raw.trim();
  return HEX_SHORT_RE.test(s) || HEX_FULL_RE.test(s);
}

export function normalizeHex(raw: string): string {
  let s = raw.trim().replace(/^#/, "").toUpperCase();
  if (s.length === 3 && /^[0-9A-F]{3}$/.test(s)) {
    s = s
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }
  if (!/^[0-9A-F]{6}$/.test(s)) {
    return "#000000";
  }
  return `#${s}`;
}

export function clamp(val: number, min: number, max: number): number {
  return Number.isNaN(val) ? min : Math.min(max, Math.max(min, val));
}

function srgbChannelToLinear(c8: number): number {
  const s = clamp(c8 / 255, 0, 1);
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function linearToSrgbChannel(lin: number): number {
  const c = clamp(lin, 0, 1);
  const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return clamp(Math.round(s * 255), 0, 255);
}

export function hsvaToOklab(hsva: HsvaColor): OklabColor {
  const { r, g, b } = hsvaToRgba(hsva);
  const lr = srgbChannelToLinear(r);
  const lg = srgbChannelToLinear(g);
  const lb = srgbChannelToLinear(b);

  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const okB = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  return {
    lPct: clamp(L * 100, 0, 100),
    a,
    b: okB,
  };
}

export function oklabToHsva(
  oklab: OklabColor,
  fallbackHue = 0,
  fallbackSat = 0,
  alpha = 1
): HsvaColor {
  const L = clamp(oklab.lPct / 100, 0, 1);
  const a = clamp(oklab.a, -0.5, 0.5);
  const b = clamp(oklab.b, -0.5, 0.5);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const lr = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const lb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  const parsed = rgbaToHsva({
    r: linearToSrgbChannel(lr),
    g: linearToSrgbChannel(lg),
    b: linearToSrgbChannel(lb),
    a: clamp(alpha, 0, 1),
  });

  return {
    h: parsed.s === 0 || parsed.v === 0 ? fallbackHue : parsed.h,
    s: parsed.v === 0 ? fallbackSat : parsed.s,
    v: parsed.v,
    a: parsed.a,
  };
}

export function hsvaToOklch(hsva: HsvaColor): OklchColor {
  const lab = hsvaToOklab(hsva);
  const c = Math.hypot(lab.a, lab.b);
  const h =
    c < 0.0001
      ? hsva.h
      : (((Math.atan2(lab.b, lab.a) * 180) / Math.PI) % 360 + 360) % 360;
  return {
    lPct: lab.lPct,
    c: clamp(c, 0, 0.4),
    h,
  };
}

export function oklchToHsva(
  oklch: OklchColor,
  fallbackSat = 0,
  alpha = 1
): HsvaColor {
  const lPct = clamp(oklch.lPct, 0, 100);
  const c = clamp(oklch.c, 0, 0.4);
  const h = ((oklch.h % 360) + 360) % 360;
  const rad = (h * Math.PI) / 180;
  const a = c * Math.cos(rad);
  const b = c * Math.sin(rad);
  const out = oklabToHsva({ lPct, a, b }, h, fallbackSat, alpha);
  return {
    ...out,
    h: c < 0.0005 ? h : out.h,
  };
}

export function hsvaToCmyk(hsva: HsvaColor): CmykColor {
  const { r, g, b } = hsvaToRgba(hsva);
  const r1 = r / 255;
  const g1 = g / 255;
  const b1 = b / 255;
  const k = 1 - Math.max(r1, g1, b1);
  if (k >= 0.9999) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }
  const inv = 1 - k;
  return {
    c: clamp(((1 - r1 - k) / inv) * 100, 0, 100),
    m: clamp(((1 - g1 - k) / inv) * 100, 0, 100),
    y: clamp(((1 - b1 - k) / inv) * 100, 0, 100),
    k: clamp(k * 100, 0, 100),
  };
}

export function cmykToHsva(
  cmyk: CmykColor,
  fallbackHue = 0,
  fallbackSat = 0,
  alpha = 1
): HsvaColor {
  const c = clamp(cmyk.c / 100, 0, 1);
  const m = clamp(cmyk.m / 100, 0, 1);
  const y = clamp(cmyk.y / 100, 0, 1);
  const k = clamp(cmyk.k / 100, 0, 1);
  const r = Math.round(255 * (1 - c) * (1 - k));
  const g = Math.round(255 * (1 - m) * (1 - k));
  const b = Math.round(255 * (1 - y) * (1 - k));
  const parsed = rgbaToHsva({ r, g, b, a: clamp(alpha, 0, 1) });
  return {
    h: parsed.s === 0 || parsed.v === 0 ? fallbackHue : parsed.h,
    s: parsed.v === 0 ? fallbackSat : parsed.s,
    v: parsed.v,
    a: parsed.a,
  };
}

export function parseColorToHsva(
  color: string,
  fallbackHue = 0,
  fallbackSat = 0
): HsvaColor {
  const str = (color || "").toLowerCase().trim();

  try {
    if (isValidHexInput(str)) {
      const normalized = normalizeHex(str);
      const parsed = hexToHsva(normalized);
      return {
        h: parsed.s === 0 || parsed.v === 0 ? fallbackHue : parsed.h,
        s: parsed.v === 0 ? fallbackSat : parsed.s,
        v: parsed.v,
        a: 1,
      };
    }

    if (str.startsWith("rgb")) {
      const p = str.match(/-?[\d.]+/g);
      if (p && p.length >= 3) {
        const parsed = rgbaToHsva({
          r: clamp(Number(p[0]), 0, 255),
          g: clamp(Number(p[1]), 0, 255),
          b: clamp(Number(p[2]), 0, 255),
          a: p[3] !== undefined ? clamp(Number(p[3]), 0, 1) : 1,
        });
        return {
          h: parsed.s === 0 || parsed.v === 0 ? fallbackHue : parsed.h,
          s: parsed.v === 0 ? fallbackSat : parsed.s,
          v: parsed.v,
          a: parsed.a,
        };
      }
    }

    if (str.startsWith("hsv")) {
      const p = str.match(/-?[\d.]+/g);
      if (p && p.length >= 3) {
        return {
          h: clamp(Number(p[0]), 0, 360),
          s: clamp(Number(p[1]), 0, 100),
          v: clamp(Number(p[2]), 0, 100),
          a: p[3] !== undefined ? clamp(Number(p[3]), 0, 1) : 1,
        };
      }
    }

    if (str.startsWith("hsl")) {
      const p = str.match(/-?[\d.]+/g);
      if (p && p.length >= 3) {
        const parsed = hslaToHsva({
          h: clamp(Number(p[0]), 0, 360),
          s: clamp(Number(p[1]), 0, 100),
          l: clamp(Number(p[2]), 0, 100),
          a: p[3] !== undefined ? clamp(Number(p[3]), 0, 1) : 1,
        });
        return {
          h: parsed.s === 0 || parsed.v === 0 ? fallbackHue : parsed.h,
          s: parsed.v === 0 ? fallbackSat : parsed.s,
          v: parsed.v,
          a: parsed.a,
        };
      }
    }

    if (str.startsWith("oklch")) {
      const m = str.match(
        /oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+(-?[\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)/
      );
      if (m) {
        const rawL = m[1];
        const lPct = rawL.endsWith("%")
          ? parseFloat(rawL)
          : parseFloat(rawL) * 100;
        const c = parseFloat(m[2]);
        const h = parseFloat(m[3]);
        const alpha =
          m[4] === undefined
            ? 1
            : m[4].endsWith("%")
            ? parseFloat(m[4]) / 100
            : parseFloat(m[4]);
        return oklchToHsva({ lPct, c, h }, fallbackSat, alpha);
      }
    }

    if (str.startsWith("oklab")) {
      const m = str.match(
        /oklab\(\s*([\d.]+%?)\s+(-?[\d.]+)\s+(-?[\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)/
      );
      if (m) {
        const rawL = m[1];
        const lPct = rawL.endsWith("%")
          ? parseFloat(rawL)
          : parseFloat(rawL) * 100;
        const a = parseFloat(m[2]);
        const b = parseFloat(m[3]);
        const alpha =
          m[4] === undefined
            ? 1
            : m[4].endsWith("%")
            ? parseFloat(m[4]) / 100
            : parseFloat(m[4]);
        return oklabToHsva({ lPct, a, b }, fallbackHue, fallbackSat, alpha);
      }
    }

    if (str.startsWith("cmyk")) {
      const p = str.match(/-?[\d.]+/g);
      if (p && p.length >= 4) {
        return cmykToHsva(
          {
            c: clamp(Number(p[0]), 0, 100),
            m: clamp(Number(p[1]), 0, 100),
            y: clamp(Number(p[2]), 0, 100),
            k: clamp(Number(p[3]), 0, 100),
          },
          fallbackHue,
          fallbackSat,
          p[4] !== undefined ? clamp(Number(p[4]), 0, 1) : 1
        );
      }
    }
  } catch {
    // Fall back to black below
  }

  return { h: fallbackHue, s: 0, v: 0, a: 1 };
}

export function formatHsva(hsva: HsvaColor, format: ColorFormat): string {
  switch (format) {
    case "hex":
      return hsvaToHex(hsva).toUpperCase();
    case "rgb": {
      const { r, g, b } = hsvaToRgba(hsva);
      return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
    }
    case "hsl": {
      const { h, s, l } = hsvaToHsla(hsva);
      return `hsl(${Math.round(h)}, ${Math.round(s)}%, ${Math.round(l)}%)`;
    }
    case "hsv":
      return `hsv(${Math.round(hsva.h)}, ${Math.round(hsva.s)}%, ${Math.round(
        hsva.v
      )}%)`;
    case "oklch": {
      const { lPct, c, h } = hsvaToOklch(hsva);
      return `oklch(${lPct.toFixed(1)}% ${c.toFixed(3)} ${Math.round(h)})`;
    }
    case "oklab": {
      const { lPct, a, b } = hsvaToOklab(hsva);
      return `oklab(${lPct.toFixed(1)}% ${a.toFixed(3)} ${b.toFixed(3)})`;
    }
    case "cmyk": {
      const { c, m, y, k } = hsvaToCmyk(hsva);
      return `cmyk(${Math.round(c)}%, ${Math.round(m)}%, ${Math.round(
        y
      )}%, ${Math.round(k)}%)`;
    }
  }
}

export function getRelativeLuminance(color: string): number {
  const hsva = parseColorToHsva(color);
  const { r, g, b } = hsvaToRgba(hsva);
  const [rs, gs, bs] = [r, g, b].map((ch) => {
    const s = ch / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function getContrastRatio(lum1: number, lum2: number): number {
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

/**
 * Computes effective contrast ratio when a foreground color with alpha [0..1]
 * is composited over a background luminance (approximated via flat sRGB mix).
 */
export function getBlendedContrastRatio(
  fgHex: string,
  bgLuminance: number,
  alpha = 1
): number {
  const safeAlpha = clamp(alpha, 0, 1);
  const fgLum = getRelativeLuminance(fgHex);
  if (safeAlpha >= 0.999) {
    return getContrastRatio(fgLum, bgLuminance);
  }
  const compositedLum = fgLum * safeAlpha + bgLuminance * (1 - safeAlpha);
  return getContrastRatio(compositedLum, bgLuminance);
}

export function getWcagGrade(ratio: number): "AAA" | "AA" | "XX" {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  return "XX";
}

export function formatContrastValue(
  ratio: number,
  format: "value:1" | "1:value" | "value"
): string {
  switch (format) {
    case "1:value":
      return `1:${ratio.toFixed(2)}`;
    case "value":
      return ratio.toFixed(2);
    default:
      return `${ratio.toFixed(2)}:1`;
  }
}

export function mixRgb(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number },
  t: number
): string {
  const k = clamp(t, 0, 1);
  const r = Math.round(a.r + (b.r - a.r) * k);
  const g = Math.round(a.g + (b.g - a.g) * k);
  const bl = Math.round(a.b + (b.b - a.b) * k);
  return hsvaToHex(rgbaToHsva({ r, g, b: bl, a: 1 })).toUpperCase();
}

/**
 * Kvish-faithful 15-step tonal variation strip generator.
 * Distributes darker and lighter 8-bit distinct shades around the active base
 * (reallocating spare stripes when a color sits close to black or white).
 */
export function generateKvVariations(
  color: string,
  n = KV_VAR_N
): string[] {
  const baseHsva = parseColorToHsva(color);
  const baseRgb = hsvaToRgba(baseHsva);
  const base = hsvaToHex(baseHsva).toUpperCase();
  const MAXA = 0.88;
  const FINE = 240;
  const count = Math.max(3, Math.round(n));
  const rest = count - 1;
  const black = { r: 0, g: 0, b: 0 };
  const white = { r: 255, g: 255, b: 255 };

  const mixAt = (to: { r: number; g: number; b: number }, alpha: number) =>
    mixRgb(baseRgb, to, alpha);

  const ramp = (to: { r: number; g: number; b: number }) => {
    const seen = new Set<string>([base]);
    const list: string[] = [];
    for (let j = 1; j <= FINE; j++) {
      const h = mixAt(to, (MAXA * j) / FINE);
      if (!seen.has(h)) {
        seen.add(h);
        list.push(h);
      }
    }
    return list;
  };

  const dark = ramp(black);
  const light = ramp(white);

  let nd = Math.floor(rest / 2);
  let nl = rest - nd;
  if (dark.length < nd) {
    nd = dark.length;
    nl = Math.min(light.length, rest - nd);
  } else if (light.length < nl) {
    nl = light.length;
    nd = Math.min(dark.length, rest - nl);
  }

  const pick = (
    to: { r: number; g: number; b: number },
    list: string[],
    k: number
  ): string[] => {
    if (k <= 0) return [];
    const direct: string[] = [];
    const seen = new Set<string>([base]);
    for (let i = 1; i <= k; i++) {
      const h = mixAt(to, (MAXA * i) / k);
      if (seen.has(h)) break;
      seen.add(h);
      direct.push(h);
    }
    if (direct.length === k) return direct;
    return Array.from({ length: k }, (_, i) => {
      const idx = Math.max(0, Math.round(((i + 1) * list.length) / k) - 1);
      return list[Math.min(list.length - 1, idx)] ?? base;
    });
  };

  return [
    ...pick(black, dark, nd).reverse(),
    base,
    ...pick(white, light, nl),
  ];
}

export function generatePaletteSwatches(
  hsva: HsvaColor,
  mode: "variations" | "harmonies" | "all" = "all"
): PaletteSwatch[] {
  const baseRgb = hsvaToRgba(hsva);
  const white = { r: 255, g: 255, b: 255 };
  const black = { r: 10, g: 10, b: 10 };
  const swatches: PaletteSwatch[] = [];

  if (mode === "variations" || mode === "all") {
    const tintSteps = [0.68, 0.36];
    tintSteps.forEach((step, idx) => {
      swatches.push({
        id: `tint-${idx}`,
        hex: mixRgb(baseRgb, white, step),
        label: `Tint +${Math.round(step * 100)}%`,
        kind: "tint",
      });
    });

    swatches.push({
      id: "base",
      hex: hsvaToHex(hsva).toUpperCase(),
      label: "Base",
      kind: "shade",
    });

    const shadeSteps = [0.34, 0.66];
    shadeSteps.forEach((step, idx) => {
      swatches.push({
        id: `shade-${idx}`,
        hex: mixRgb(baseRgb, black, step),
        label: `Shade -${Math.round(step * 100)}%`,
        kind: "shade",
      });
    });
  }

  if (mode === "harmonies" || mode === "all") {
    const baseHue = hsva.h;
    const baseSat = Math.max(hsva.s, 35);
    const baseVal = Math.max(hsva.v, 45);
    const harmonyAngles: Array<{ id: string; offset: number; label: string }> = [
      { id: "analog-neg", offset: -32, label: "Analogous -32 deg" },
      { id: "analog-pos", offset: 32, label: "Analogous +32 deg" },
      { id: "complement", offset: 180, label: "Complementary" },
    ];
    for (const h of harmonyAngles) {
      const hue = (((baseHue + h.offset) % 360) + 360) % 360;
      swatches.push({
        id: h.id,
        hex: hsvaToHex({ h: hue, s: baseSat, v: baseVal, a: 1 }).toUpperCase(),
        label: h.label,
        kind: "harmony",
      });
    }
  }

  return swatches;
}

const wrapHue = (deg: number) => ((deg % 360) + 360) % 360;

/**
 * Computes optional color-wheel harmony / tonal derivations from the active HSVA color.
 * Preserves vibrant saturation/brightness floors for chromatic wheel offsets while keeping
 * monochromatic variations locked to the active hue.
 */
export function deriveColorScheme(
  hsva: HsvaColor,
  scheme: ColorDerivationScheme = "complementary"
): PaletteSwatch[] {
  const baseHex = hsvaToHex(hsva).toUpperCase();
  const wheelSat = Math.max(hsva.s, 36);
  const wheelVal = Math.max(hsva.v, 44);
  const fromOffset = (
    id: string,
    offset: number,
    label: string,
    sMul = 1,
    vMul = 1
  ): PaletteSwatch => ({
    id,
    hex: hsvaToHex({
      h: wrapHue(hsva.h + offset),
      s: clamp(wheelSat * sMul, 8, 100),
      v: clamp(wheelVal * vMul, 12, 100),
      a: 1,
    }).toUpperCase(),
    label,
    kind: "harmony",
  });

  switch (scheme) {
    case "complementary":
      return [
        { id: "base", hex: baseHex, label: "Base", kind: "harmony" },
        fromOffset("comp-opposite", 180, "Complementary +180°"),
      ];

    case "analogous":
      return [
        fromOffset("analog-m30", -30, "Analogous -30°"),
        { id: "base", hex: baseHex, label: "Base", kind: "harmony" },
        fromOffset("analog-p30", 30, "Analogous +30°"),
      ];

    case "triadic":
      return [
        { id: "base", hex: baseHex, label: "Base", kind: "harmony" },
        fromOffset("triad-120", 120, "Triadic +120°"),
        fromOffset("triad-240", 240, "Triadic +240°"),
      ];

    case "split-complementary":
      return [
        { id: "base", hex: baseHex, label: "Base", kind: "harmony" },
        fromOffset("split-150", 150, "Split +150°"),
        fromOffset("split-210", 210, "Split +210°"),
      ];

    case "tetradic":
      return [
        { id: "base", hex: baseHex, label: "Base", kind: "harmony" },
        fromOffset("tet-90", 90, "Tetradic +90°"),
        fromOffset("tet-180", 180, "Tetradic +180°"),
        fromOffset("tet-270", 270, "Tetradic +270°"),
      ];

    case "monochromatic":
    default: {
      const h = hsva.h;
      const baseSat = Math.max(hsva.s, 18);
      const baseVal = clamp(hsva.v, 22, 96);
      const makeMono = (id: string, s: number, v: number, label: string): PaletteSwatch => ({
        id,
        hex: hsvaToHex({
          h,
          s: clamp(s, 6, 100),
          v: clamp(v, 10, 100),
          a: 1,
        }).toUpperCase(),
        label,
        kind: "harmony",
      });
      return [
        makeMono("mono-1", baseSat * 0.35, 96, "Mono Lightest"),
        makeMono("mono-2", baseSat * 0.68, Math.min(96, baseVal + 18), "Mono Tint"),
        { id: "base", hex: baseHex, label: "Base", kind: "harmony" },
        makeMono("mono-4", Math.min(100, baseSat * 1.05), baseVal * 0.68, "Mono Shade"),
        makeMono("mono-5", Math.min(100, baseSat * 1.1), baseVal * 0.4, "Mono Deep"),
      ];
    }
  }
}
