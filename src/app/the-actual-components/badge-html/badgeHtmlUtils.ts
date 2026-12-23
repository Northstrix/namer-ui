/**
 * Pure utilities, vector geometry, and color/layout helpers for BadgeHtml.
 */

export const NAMER_BADGE_VIEWBOX = "0 0 400 160";

export const NAMER_BADGE_GLYPH_PATHS: readonly { id: string; d: string }[] = [
  {
    id: "resh",
    d: "M 7.5 8.5 C 19 6.2 34 5.5 46 5.5 C 92 5.5 123.5 19.5 123.5 63.5 L 123.5 154.5 L 96.5 154.5 L 96.5 69.5 C 96.5 39.5 78.5 30.2 43.5 30.2 C 30 30.2 17.5 31.2 7.5 32.5 Z",
  },
  {
    id: "mem",
    d: "M 154.5 7.5 L 180.5 7.5 L 191.5 38.5 C 201 16.5 218.5 5.5 239.5 5.5 C 274.5 5.5 293.5 28.5 293.5 67.5 L 293.5 154.5 L 217.5 154.5 L 217.5 131.5 L 266.5 131.5 L 266.5 73.5 C 266.5 42.5 256.5 29.5 236.5 29.5 C 218.5 29.5 205.5 44.5 197.5 83.5 L 186.5 154.5 L 158.5 154.5 L 176.5 67.5 Z",
  },
  {
    id: "nun",
    d: "M 323.5 8.5 C 331 6.4 339.5 5.5 347.5 5.5 C 377.5 5.5 392.5 20.5 392.5 47.5 L 392.5 154.5 L 321.5 154.5 L 321.5 131.5 L 365.5 131.5 L 365.5 50.5 C 365.5 35.5 358.5 30.2 341.5 30.2 C 335 30.2 329.5 30.6 325.5 31.2 Z",
  },
];

export const DEFAULT_BADGE_COLORS = {
  backgroundColor: "#111111",
  hoverBackgroundColor: "#141414",
  borderColor: "#242424",
  hoverBorderColor: "#303030",
  topTextColor: "#a1a1aa",
  hoverTopTextColor: "#e1e1e1",
  bottomTextColor: "#f5f5f5",
  hoverBottomTextColor: "#ffffff",
  logoBackgroundColor: "#111111",
  hoverLogoBackgroundColor: "#1a1a1a",
  logoOutlineColor: "#242424",
  hoverLogoOutlineColor: "#303030",
  logoSvgColor: "#ffffff",
  logoGradientColors: ["#4776cb", "#a19fe5", "#6cc606"] as [
    string,
    string,
    string,
  ],
} as const;

export function sanitizeBadgeHref(href?: string): string | undefined {
  if (!href) return undefined;
  const trimmed = href.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return trimmed;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export interface BadgeDirectionMetrics {
  dir: "ltr" | "rtl";
  textAlign: "left" | "right";
  gradientX1: string;
  gradientX2: string;
  gradientAngle: number;
  arrowScaleX: number;
}

export function resolveBadgeDirection(
  isRTL: boolean,
  customAngle?: number
): BadgeDirectionMetrics {
  const defaultAngle = isRTL ? 225 : 135;
  return isRTL
    ? {
        dir: "rtl",
        textAlign: "right",
        gradientX1: "100%",
        gradientX2: "0%",
        gradientAngle: customAngle ?? defaultAngle,
        arrowScaleX: -1,
      }
    : {
        dir: "ltr",
        textAlign: "left",
        gradientX1: "0%",
        gradientX2: "100%",
        gradientAngle: customAngle ?? defaultAngle,
        arrowScaleX: 1,
      };
}

export function resolveLogoBoxBorder(
  outlineWidth: string | number | undefined,
  outlineColor: string
): string {
  if (outlineWidth === undefined) return "none";
  if (typeof outlineWidth === "number") {
    return outlineWidth <= 0 ? "none" : `${outlineWidth}px solid ${outlineColor}`;
  }
  const clean = outlineWidth.trim();
  if (!clean || clean === "0" || clean === "0px" || clean === "none") {
    return "none";
  }
  return `${clean} solid ${outlineColor}`;
}

export function normalizeGradientStops(
  colors?: [string, string, string] | string[]
): [string, string, string] {
  if (!colors || colors.length === 0) {
    return [...DEFAULT_BADGE_COLORS.logoGradientColors];
  }
  if (colors.length === 1) {
    return [colors[0], colors[0], colors[0]];
  }
  if (colors.length === 2) {
    return [colors[0], colors[0], colors[1]];
  }
  return [colors[0], colors[1], colors[2]];
}

export function resolveLogoBoxBackground(options: {
  mode: "gradient" | "solid";
  solidColor: string;
  gradientColors?: [string, string, string] | string[];
  angle: number;
}): string {
  if (options.mode === "solid") {
    return options.solidColor;
  }
  const stops = normalizeGradientStops(options.gradientColors);
  return `linear-gradient(${options.angle}deg, ${stops[0]}, ${stops[1]}, ${stops[2]})`;
}
