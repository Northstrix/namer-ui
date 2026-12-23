

"use client";

import React, { useMemo, useState } from "react";
import AzulejoViewMosaic, {
  AzulejoTileArt,
  type AzulejoPalette,
  type AzulejoPaletteId,
  type AzulejoTileItem,
  type TileRotation,
} from "./AzulejoViewMosaic";
import {
  AZULEJO_PALETTES,
  DEFAULT_AZULEJO_ITEMS,
  nextTileRotation,
  resolveAzulejoPalette,
  swapAzulejoPrimarySecondary,
} from "./azulejoMosaicUtils";
import ColorPicker from "@/app/the-actual-components/color-picker/ColorPicker";
import {
  COLOR_DERIVATION_SCHEMES,
  deriveColorScheme,
  generateKvVariations,
  getRelativeLuminance,
  mixRgb,
  parseColorToHsva,
  type ColorDerivationScheme,
} from "@/app/the-actual-components/color-picker/colorPickerUtils";
import { hsvaToRgba } from "@uiw/color-convert";
import { useApp, useTranslation } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";
import {
  StudioSlider,
  StudioSwitch,
} from "@/components/studio/StudioControls";
import { RotateCw } from "lucide-react";

const COPY = {
  en: {
    columns: "Grid Columns",
    pixelGap: "Pixel Lattice Gap",
    tileRadius: "Tile Radius",
    showToolbar: "Show Toolbar",
    showTileMeta: "Show Tile Metadata",
    allowRotation: "Allow Rotation",
    allowExport: "Allow SVG/CSS Export",
    hexstarRotate: "Rotate 6-Pointed Per Tile",
    alternateSwap: "Alternate Light/Dark Glaze",
    pixelOriginCenter: "Shimmer Origin: Center",
    pixelOriginPointer: "Shimmer Origin: Pointer",
    pixelFocusTrigger: "Trigger Shimmer on Focus",
    cardAura: "Card Radial Aura & Zoom",
    customSchemeToggle: "Custom Glaze Builder (ColorPicker)",
    customSchemeDarkBase: "Dark Ceramic Base",
    customSchemeLightBase: "Porcelain Light Base",
    customSchemeTitle: "Local Custom Color Scheme",
    customSchemeSubtitle:
      "Pick any hue and harmonic derivation scheme locally for this demo without altering the core component or presets.",
    standaloneTitle: "Standalone Tile Specimen",
    wallTitle: "Decorated Wall Mode (Selected Tile Array)",
    wallSubtitle:
      "Select one or more motifs below to preview how an array of your chosen tiles repeats across an architectural wall.",
    wallPresetSelected: "Selected Tile",
    wallPresetAlternating6: "6-Pointed + Greek",
    wallPresetFusions: "4 Cultural Fusions",
    wallPresetAll: "All Motifs",
    rotateStandalone: "Rotate 90°",
  },
  he: {
    columns: "עמודות רשת",
    pixelGap: "מרווח רשת פיקסלים",
    tileRadius: "רדיוס אריח",
    showToolbar: "הצג סרגל כלים",
    showTileMeta: "הצג פרטי אריח",
    allowRotation: "אפשר סיבוב",
    allowExport: "אפשר ייצוא SVG/CSS",
    hexstarRotate: "סובב אריח 6-קודקודים",
    alternateSwap: "החלף בהיר/כהה לסירוגין",
    pixelOriginCenter: "מוצא נצנוץ: מרכז",
    pixelOriginPointer: "מוצא נצנוץ: סמן",
    pixelFocusTrigger: "הפעל נצנוץ בפוקוס",
    cardAura: "הילת כרטיס ותקריב עדין",
    customSchemeToggle: "בונה צבעים מקומי (ColorPicker)",
    customSchemeDarkBase: "בסיס קרמי כהה",
    customSchemeLightBase: "בסיס פורצלן בהיר",
    customSchemeTitle: "ערכת צבעים מקומית מותאמת",
    customSchemeSubtitle:
      "בחרו צבע בסיס וסכמת הרמוניה מקומית עבור הדגמה זו בלבד, תוך שמירה על הערכות המוכנות.",
    standaloneTitle: "תצוגת אריח בודד",
    wallTitle: "מצב קיר מעוטר (מערך האריחים הנבחרים)",
    wallSubtitle:
      "בחרו אריח אחד או יותר כדי לראות כיצד מערך האריחים הנבחרים נפרס יחד על קיר שלם.",
    wallPresetSelected: "אריח נבחר",
    wallPresetAlternating6: "6-קודקודים + יווני",
    wallPresetFusions: "4 שילובים תרבותיים",
    wallPresetAll: "כל הדגמים",
    rotateStandalone: "סובב 90°",
  },
  es: {
    columns: "Columnas",
    pixelGap: "Paso de Píxeles",
    tileRadius: "Radio del Azulejo",
    showToolbar: "Mostrar Barra",
    showTileMeta: "Mostrar Metadatos",
    allowRotation: "Permitir Rotación",
    allowExport: "Exportar SVG/CSS",
    hexstarRotate: "Rotar 6 Puntas por Pieza",
    alternateSwap: "Alternar Azul Claro/Oscuro",
    pixelOriginCenter: "Origen Destello: Centro",
    pixelOriginPointer: "Origen Destello: Cursor",
    pixelFocusTrigger: "Destello al Enfocar",
    cardAura: "Aura Radial y Zoom",
    customSchemeToggle: "Esquema Local (ColorPicker)",
    customSchemeDarkBase: "Base Cerámica Oscura",
    customSchemeLightBase: "Base Porcelana Clara",
    customSchemeTitle: "Esquema de Color Local",
    customSchemeSubtitle:
      "Elige cualquier color y derivación armónica localmente para esta demo sin modificar el componente ni sus preajustes.",
    standaloneTitle: "Azulejo Individual",
    wallTitle: "Muro Decorado (Arreglo de Azulejos)",
    wallSubtitle:
      "Selecciona uno o más motivos para previsualizar cómo se repite un arreglo de tus azulejos elegidos sobre un muro.",
    wallPresetSelected: "Azulejo Actual",
    wallPresetAlternating6: "6 Puntas + Griego",
    wallPresetFusions: "4 Fusiones Culturales",
    wallPresetAll: "Todos",
    rotateStandalone: "Girar 90°",
  },
} as const;

export default function AzulejoViewMosaicFullPageDemo() {
  const t = useTranslation();
  const { lang } = useApp();
  const isRTL = useIsRTL();
  const c = COPY[lang === "he" || lang === "es" ? lang : "en"];

  // Core existing state
  const [paletteId, setPaletteId] = useState<AzulejoPaletteId>("lisboa");
  const [showPixelShimmer, setShowPixelShimmer] = useState(true);
  const [enableViewTransitions, setEnableViewTransitions] = useState(true);
  const [groutGap, setGroutGap] = useState(12);
  const [pixelSpeed, setPixelSpeed] = useState(42);

  // Extended component options
  const [columns, setColumns] = useState<2 | 3 | 4>(4);
  const [pixelGap, setPixelGap] = useState(6);
  const [tileRadiusPx, setTileRadiusPx] = useState(10);
  const [showToolbar, setShowToolbar] = useState(true);
  const [showTileMeta, setShowTileMeta] = useState(true);
  const [allowTileRotation, setAllowTileRotation] = useState(true);
  const [allowSvgExport, setAllowSvgExport] = useState(true);
  const [hexstarRotatePerTile, setHexstarRotatePerTile] = useState(false);
  const [alternateWallColors, setAlternateWallColors] = useState(false);

  // Optional <pixel-canvas> enhancements
  const [pixelOriginCenter, setPixelOriginCenter] = useState(false);
  const [pixelTriggerOnFocus, setPixelTriggerOnFocus] = useState(false);
  const [enableCardAura, setEnableCardAura] = useState(false);

  // Optional local ColorPicker scheme customizer (keeps presets untouched when off)
  const [useCustomColorScheme, setUseCustomColorScheme] = useState(false);
  const [customSeedColor, setCustomSeedColor] = useState("#00A2FA");
  const [derivationScheme, setDerivationScheme] =
    useState<ColorDerivationScheme>("analogous");
  const [customDarkBase, setCustomDarkBase] = useState(false);

  // Standalone & Decorated Wall showcase state
  const [selectedItem, setSelectedItem] = useState<AzulejoTileItem>(
    DEFAULT_AZULEJO_ITEMS[2] // defaults to 6-pointed hexstar
  );
  const [standaloneRotation, setStandaloneRotation] = useState<TileRotation>(0);
  const [wallTileIds, setWallTileIds] = useState<string[]>([
    "sagres-hexstar",
    "egeu-meander",
    "sevilha-spanish",
    "gzhel-flower",
    "iznik-turkish",
    "rouen-french",
  ]);

  const customPalette = useMemo<AzulejoPalette>(() => {
    const hsva = parseColorToHsva(customSeedColor);
    const derived = deriveColorScheme(hsva, derivationScheme);
    const variations = generateKvVariations(customSeedColor, 15);
    const lum = getRelativeLuminance(customSeedColor);

    const primary =
      lum > 0.35 ? variations[3] ?? customSeedColor : customSeedColor;
    const secondary =
      derived.find((s) => s.id !== "base")?.hex ??
      variations[Math.min(11, variations.length - 1)] ??
      customSeedColor;
    const accent =
      derived[derived.length - 1]?.hex ??
      variations[variations.length - 2] ??
      "#7dd3fc";

    const primaryRgb = hsvaToRgba(parseColorToHsva(primary));
    const base = customDarkBase
      ? mixRgb(primaryRgb, { r: 8, g: 12, b: 22 }, 0.88)
      : mixRgb(primaryRgb, { r: 248, g: 251, b: 255 }, 0.94);
    const grout = customDarkBase
      ? mixRgb(primaryRgb, { r: 16, g: 24, b: 42 }, 0.72)
      : mixRgb(primaryRgb, { r: 226, g: 234, b: 244 }, 0.78);

    return {
      id: "custom-local",
      label: "Custom Glaze",
      base,
      primary,
      secondary,
      accent,
      grout,
      shimmerColors: [base, accent, secondary, primary],
      isDark: customDarkBase,
    };
  }, [customSeedColor, derivationScheme, customDarkBase]);

  const activePaletteObj = useMemo(
    () =>
      useCustomColorScheme
        ? customPalette
        : resolveAzulejoPalette(AZULEJO_PALETTES[paletteId]),
    [useCustomColorScheme, customPalette, paletteId]
  );

  const activeSwappedPalette = useMemo(
    () => swapAzulejoPrimarySecondary(activePaletteObj),
    [activePaletteObj]
  );

  const wallPool = useMemo(() => {
    const picked = DEFAULT_AZULEJO_ITEMS.filter((item) =>
      wallTileIds.includes(item.id)
    );
    return picked.length > 0 ? picked : [selectedItem];
  }, [wallTileIds, selectedItem]);

  const toggleWallTileId = (id: string) => {
    setWallTileIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      return [...prev, id];
    });
  };

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="flex w-full flex-col gap-5">
      {/* Studio Controls — Core + Extended Azulejo & Pixel-Canvas Options */}
      <div className="flex flex-col gap-4 rounded-xl border border-[var(--border-subtle)] bg-surface-base p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StudioSlider
            label={t("azulejo_grout_label")}
            value={groutGap}
            min={4}
            max={24}
            step={2}
            unit="px"
            onChange={setGroutGap}
            isRTL={isRTL}
          />

          <StudioSlider
            label={t("azulejo_shimmer_speed_label")}
            value={pixelSpeed}
            min={15}
            max={90}
            step={5}
            onChange={setPixelSpeed}
            isRTL={isRTL}
          />

          <StudioSlider
            label={c.pixelGap}
            value={pixelGap}
            min={4}
            max={16}
            step={1}
            unit="px"
            onChange={setPixelGap}
            isRTL={isRTL}
          />

          <StudioSlider
            label={c.tileRadius}
            value={tileRadiusPx}
            min={0}
            max={20}
            step={2}
            unit="px"
            onChange={setTileRadiusPx}
            isRTL={isRTL}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StudioSwitch
            label={
              showPixelShimmer
                ? t("azulejo_shimmer_on")
                : t("azulejo_shimmer_off")
            }
            checked={showPixelShimmer}
            onChange={setShowPixelShimmer}
            isRTL={isRTL}
          />

          <StudioSwitch
            label={
              enableViewTransitions
                ? t("azulejo_vt_on")
                : t("azulejo_vt_off")
            }
            checked={enableViewTransitions}
            onChange={setEnableViewTransitions}
            isRTL={isRTL}
          />

          <StudioSwitch
            label={c.hexstarRotate}
            checked={hexstarRotatePerTile}
            onChange={setHexstarRotatePerTile}
            isRTL={isRTL}
          />

          <StudioSwitch
            label={c.alternateSwap}
            checked={alternateWallColors}
            onChange={setAlternateWallColors}
            isRTL={isRTL}
          />

          <StudioSwitch
            label={c.showToolbar}
            checked={showToolbar}
            onChange={setShowToolbar}
            isRTL={isRTL}
          />

          <StudioSwitch
            label={c.showTileMeta}
            checked={showTileMeta}
            onChange={setShowTileMeta}
            isRTL={isRTL}
          />

          <StudioSwitch
            label={c.allowRotation}
            checked={allowTileRotation}
            onChange={setAllowTileRotation}
            isRTL={isRTL}
          />

          <StudioSwitch
            label={c.allowExport}
            checked={allowSvgExport}
            onChange={setAllowSvgExport}
            isRTL={isRTL}
          />
        </div>

        {/* Optional <pixel-canvas> Enhancements + Columns + Local ColorPicker Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#202020] pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <StudioSwitch
              label={c.cardAura}
              checked={enableCardAura}
              onChange={setEnableCardAura}
              isRTL={isRTL}
            />
            <StudioSwitch
              label={
                pixelOriginCenter ? c.pixelOriginCenter : c.pixelOriginPointer
              }
              checked={pixelOriginCenter}
              onChange={setPixelOriginCenter}
              isRTL={isRTL}
            />
            <StudioSwitch
              label={c.pixelFocusTrigger}
              checked={pixelTriggerOnFocus}
              onChange={setPixelTriggerOnFocus}
              isRTL={isRTL}
            />
            <StudioSwitch
              label={c.customSchemeToggle}
              checked={useCustomColorScheme}
              onChange={setUseCustomColorScheme}
              isRTL={isRTL}
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-white/60">{c.columns}:</span>
            <div className="inline-flex rounded-lg border border-[#242424] bg-[#111111] p-0.5">
              {([2, 3, 4] as const).map((colCount) => (
                <button
                  key={colCount}
                  type="button"
                  onClick={() => setColumns(colCount)}
                  className={`min-h-[28px] rounded-md px-2.5 text-xs transition-colors ${
                    columns === colCount
                      ? "bg-[#00a2fa] font-bold text-white"
                      : "font-medium text-white/65 hover:text-white"
                  }`}
                >
                  {colCount}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Optional Local ColorPicker Custom Scheme Panel */}
      {useCustomColorScheme && (
        <div className="grid grid-cols-1 gap-5 rounded-xl border border-[#242424] bg-[#0d0d0d] p-4 lg:grid-cols-[minmax(0,360px)_1fr]">
          <ColorPicker
            value={customSeedColor}
            onValueChange={setCustomSeedColor}
            isRTL={isRTL}
            showAlpha={false}
            showContrast={false}
            showPalette={true}
            showVariations={true}
            showPresetColors={true}
            showHarmonies={true}
            showColorDerivation={true}
            derivationScheme={derivationScheme}
            onDerivationSchemeChange={setDerivationScheme}
            saturationHeight={116}
          />

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#222222] bg-[#111111] p-4">
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-white">
                {c.customSchemeTitle}
              </h4>
              <p className="text-xs leading-relaxed text-white/65">
                {c.customSchemeSubtitle}
              </p>

              <div className="flex flex-wrap gap-1.5 pt-2">
                {COLOR_DERIVATION_SCHEMES.map((sch) => (
                  <button
                    key={sch.id}
                    type="button"
                    onClick={() => setDerivationScheme(sch.id)}
                    className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                      derivationScheme === sch.id
                        ? "border-[#00a2fa] bg-[#00a2fa] font-bold text-white"
                        : "border-[#262626] bg-[#161616] font-medium text-white/70 hover:text-white"
                    }`}
                  >
                    {sch.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#222222] pt-3">
              <div className="flex items-center gap-2">
                {[
                  activePaletteObj.base,
                  activePaletteObj.primary,
                  activePaletteObj.secondary,
                  activePaletteObj.accent,
                  activePaletteObj.grout,
                ].map((hex, i) => (
                  <span
                    key={i}
                    title={hex}
                    className="h-6 w-6 rounded-md border border-white/15"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              <StudioSwitch
                label={
                  customDarkBase ? c.customSchemeDarkBase : c.customSchemeLightBase
                }
                checked={customDarkBase}
                onChange={setCustomDarkBase}
                isRTL={isRTL}
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Interactive AzulejoViewMosaic */}
      <AzulejoViewMosaic
        palette={useCustomColorScheme ? customPalette : paletteId}
        onPaletteChange={(nextId) => {
          setUseCustomColorScheme(false);
          setPaletteId(nextId);
        }}
        columns={columns}
        tileRadius={`${tileRadiusPx}px`}
        groutGap={groutGap}
        showPixelShimmer={showPixelShimmer}
        pixelGap={pixelGap}
        pixelSpeed={pixelSpeed}
        pixelOrigin={pixelOriginCenter ? "center" : "pointer"}
        pixelTriggerOnFocus={pixelTriggerOnFocus}
        enableCardAura={enableCardAura}
        hexstarRotatePerTile={hexstarRotatePerTile}
        alternateWallColors={alternateWallColors}
        enableViewTransitions={enableViewTransitions}
        showToolbar={showToolbar}
        showTileMeta={showTileMeta}
        allowTileRotation={allowTileRotation}
        allowSvgExport={allowSvgExport}
        isRTL={isRTL}
        onSelectItem={(item) => {
          if (item) setSelectedItem(item);
        }}
        labels={{
          allCategories: t("azulejo_cat_all"),
          gridMode: t("azulejo_mode_grid"),
          spotlightMode: t("azulejo_mode_spotlight"),
          remixTiles: t("azulejo_remix"),
          rotateTile: t("azulejo_rotate"),
          copySvg: t("azulejo_copy_svg"),
          copyCss: t("azulejo_copy_css"),
          copied: t("azulejo_copied"),
          closeInspector: t("azulejo_close_inspector"),
          wallPreview: t("azulejo_wall_preview"),
          singlePreview: t("azulejo_single_preview"),
          searchPlaceholder: t("azulejo_search_placeholder"),
          emptyTitle: t("azulejo_empty_title"),
          emptyDescription: t("azulejo_empty_desc"),
          resetFilters: t("azulejo_reset_filters"),
        }}
      />

      {/* Standalone Tile + Decorated Wall Mode Showcase */}
      <div className="grid grid-cols-1 gap-5 rounded-xl border border-[#242424] bg-[#0a0a0a] p-4 sm:p-5 lg:grid-cols-[260px_1fr]">
        {/* Standalone Tile Specimen */}
        <div className="flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-white">
              {c.standaloneTitle}
            </h3>
            <p className="text-xs text-white/60">
              {selectedItem.title} · {selectedItem.origin}
            </p>
          </div>

          <div
            className="relative aspect-square w-full overflow-hidden border"
            style={{
              borderRadius: `${tileRadiusPx}px`,
              borderColor: activePaletteObj.grout,
              backgroundColor: activePaletteObj.base,
            }}
          >
            <AzulejoTileArt
              motif={selectedItem.motif}
              palette={activePaletteObj}
              rotation={standaloneRotation}
            />
          </div>

          <button
            type="button"
            onClick={() =>
              setStandaloneRotation((r) => nextTileRotation(r))
            }
            className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-[#242424] bg-[#141414] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-[#343434] hover:bg-[#1e1e1e]"
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {c.rotateStandalone} ({standaloneRotation}°)
            </span>
          </button>
        </div>

        {/* Decorated Wall Mode (Array of Selected Tiles) */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">{c.wallTitle}</h3>
              <p className="text-xs text-white/60">{c.wallSubtitle}</p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setWallTileIds([selectedItem.id])}
                className="rounded-md border border-[#262626] bg-[#141414] px-2.5 py-1 text-[11px] font-medium text-white/80 hover:bg-[#1e1e1e]"
              >
                {c.wallPresetSelected}
              </button>
              <button
                type="button"
                onClick={() =>
                  setWallTileIds(["sagres-hexstar", "egeu-meander"])
                }
                className="rounded-md border border-[#262626] bg-[#141414] px-2.5 py-1 text-[11px] font-medium text-white/80 hover:bg-[#1e1e1e]"
              >
                {c.wallPresetAlternating6}
              </button>
              <button
                type="button"
                onClick={() =>
                  setWallTileIds([
                    "sevilha-spanish",
                    "gzhel-flower",
                    "iznik-turkish",
                    "rouen-french",
                  ])
                }
                className="rounded-md border border-[#262626] bg-[#141414] px-2.5 py-1 text-[11px] font-medium text-white/80 hover:bg-[#1e1e1e]"
              >
                {c.wallPresetFusions}
              </button>
              <button
                type="button"
                onClick={() =>
                  setWallTileIds(DEFAULT_AZULEJO_ITEMS.map((i) => i.id))
                }
                className="rounded-md border border-[#262626] bg-[#141414] px-2.5 py-1 text-[11px] font-medium text-white/80 hover:bg-[#1e1e1e]"
              >
                {c.wallPresetAll}
              </button>
            </div>
          </div>

          {/* Multi-select tile array chips */}
          <div className="flex flex-wrap gap-1.5">
            {DEFAULT_AZULEJO_ITEMS.map((item) => {
              const active = wallTileIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleWallTileId(item.id)}
                  className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                    active
                      ? "border-[#00a2fa] bg-[#00a2fa] font-bold text-white"
                      : "border-[#242424] bg-[#131313] font-medium text-white/65 hover:text-white"
                  }`}
                >
                  {item.title}
                </button>
              );
            })}
          </div>

          {/* 5x3 Architectural Wall Grid of True Square Tiles */}
          <div
            className="grid grid-cols-5 overflow-hidden rounded-lg border border-[#222222]"
            style={{
              gap: `${Math.max(2, Math.round(groutGap / 2))}px`,
              padding: `${Math.max(2, Math.round(groutGap / 2))}px`,
              backgroundColor: activePaletteObj.grout,
            }}
          >
            {Array.from({ length: 15 }).map((_, idx) => {
              const row = Math.floor(idx / 5);
              const col = idx % 5;
              const tile = wallPool[idx % wallPool.length];
              const rotAngles: TileRotation[] = [0, 90, 270, 180];
              const quadIdx = (row % 2) * 2 + (col % 2);
              const rot: TileRotation =
                tile.motif === "hexstar" && !hexstarRotatePerTile
                  ? 0
                  : rotAngles[quadIdx];
              const cellPalette =
                alternateWallColors && (row + col) % 2 === 1
                  ? activeSwappedPalette
                  : activePaletteObj;

              return (
                <div
                  key={idx}
                  className="relative aspect-square w-full overflow-hidden"
                  style={{
                    backgroundColor: cellPalette.base,
                    borderRadius: `${Math.max(0, Math.round(tileRadiusPx / 2))}px`,
                  }}
                >
                  <AzulejoTileArt
                    motif={tile.motif}
                    palette={cellPalette}
                    rotation={rot}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}