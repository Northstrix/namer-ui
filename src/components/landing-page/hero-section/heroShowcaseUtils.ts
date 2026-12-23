import type { BooleanOperator as MosaicOperator } from "@/app/the-actual-components/boolean-mosaic/booleanMosaicUtils";

export type HeroSpecimenId =
  | "vhs-pack"
  | "color-picker"
  | "boolean-mosaic"
  | "word-card"
  | "azulejo-view-mosaic"
  | "calendar";

export interface HeroSpecimenMeta {
  id: HeroSpecimenId;
  labelKey:
    | "hero_tab_vhs"
    | "hero_tab_color_picker"
    | "hero_tab_boolean"
    | "hero_tab_word_card"
    | "hero_tab_azulejo"
    | "hero_tab_calendar";
  slug: string;
  techTag: string;
}

export const HERO_SPECIMENS: HeroSpecimenMeta[] = [
  {
    id: "vhs-pack",
    labelKey: "hero_tab_vhs",
    slug: "vhs-pack",
    techTag: "GLSL Deck",
  },
  {
    id: "color-picker",
    labelKey: "hero_tab_color_picker",
    slug: "color-picker",
    techTag: "OKLCH / WCAG",
  },
  {
    id: "boolean-mosaic",
    labelKey: "hero_tab_boolean",
    slug: "boolean-mosaic",
    techTag: "2D Lattice",
  },
  {
    id: "word-card",
    labelKey: "hero_tab_word_card",
    slug: "word-card",
    techTag: "Rim Glow",
  },
  {
    id: "azulejo-view-mosaic",
    labelKey: "hero_tab_azulejo",
    slug: "azulejo-view-mosaic",
    techTag: "Ceramic SVG",
  },
  {
    id: "calendar",
    labelKey: "hero_tab_calendar",
    slug: "calendar",
    techTag: "Date Picker",
  },
];

export const HERO_MOSAIC_OPS: MosaicOperator[] = ["XOR", "AND", "NAND"];

export type HeroVhsPassKey =
  | "vhsMagneticTape"
  | "vhsTrackingSync"
  | "vhsFmDropouts"
  | "crtScanlines"
  | "ruttEtraScan"
  | "colourizerFoil";

export type HeroVhsPassLabelKey =
  | "hero_vhs_pass_tape"
  | "hero_vhs_pass_tracking"
  | "hero_vhs_pass_dropouts"
  | "hero_vhs_pass_scanlines"
  | "hero_vhs_pass_rutt_etra"
  | "hero_vhs_pass_oil_foil";

export const HERO_VHS_PASSES: Array<{
  key: HeroVhsPassKey;
  labelKey: HeroVhsPassLabelKey;
}> = [
  { key: "vhsMagneticTape", labelKey: "hero_vhs_pass_tape" },
  { key: "vhsTrackingSync", labelKey: "hero_vhs_pass_tracking" },
  { key: "vhsFmDropouts", labelKey: "hero_vhs_pass_dropouts" },
  { key: "crtScanlines", labelKey: "hero_vhs_pass_scanlines" },
  { key: "ruttEtraScan", labelKey: "hero_vhs_pass_rutt_etra" },
  { key: "colourizerFoil", labelKey: "hero_vhs_pass_oil_foil" },
];

export function getHeroSpecimenById(id: HeroSpecimenId): HeroSpecimenMeta {
  return (
    HERO_SPECIMENS.find((item) => item.id === id) ?? HERO_SPECIMENS[0]
  );
}

export function buildHeroComponentHref(slug: string, lang: string): string {
  const cleanSlug = slug.replace(/^\/+/, "");
  const base = `/components/${cleanSlug}`;
  return lang && lang !== "en" ? `${base}?lang=${encodeURIComponent(lang)}` : base;
}

export function toggleHeroVhsPass(
  current: Record<HeroVhsPassKey, boolean>,
  key: HeroVhsPassKey
): Record<HeroVhsPassKey, boolean> {
  return {
    ...current,
    [key]: !current[key],
  };
}