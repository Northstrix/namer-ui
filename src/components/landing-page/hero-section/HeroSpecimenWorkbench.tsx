
"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import type { BooleanOperator as MosaicOperator } from "@/app/the-actual-components/boolean-mosaic/booleanMosaicUtils";
import {
  AZULEJO_PALETTES,
  generateAzulejoMotifShapes,
  resolveAzulejoPalette,
  swapAzulejoPrimarySecondary,
  type AzulejoMotif,
  type AzulejoPalette,
  type AzulejoPaletteId,
} from "@/app/the-actual-components/azulejo-view-mosaic/azulejoMosaicUtils";
import VhsPack from "@/app/the-actual-components/vhs-pack/VhsPack";
import CustomCheckbox from "@/app/the-actual-components/custom-checkbox/CustomCheckbox";
import RefinedChronicleButton from "@/app/the-actual-components/refined-chronicle-button/RefinedChronicleButton";
import { RadioGroup } from "@/components/ui/radio-group-custom";
import { useApp, useTranslation } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";
import { cn } from "@/lib/utils";
import {
  HERO_MOSAIC_OPS,
  HERO_SPECIMENS,
  HERO_VHS_PASSES,
  type HeroSpecimenId,
  type HeroVhsPassKey,
  buildHeroComponentHref,
  getHeroSpecimenById,
  toggleHeroVhsPass,
} from "./heroShowcaseUtils";

const SPANISH_DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const SPANISH_MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const AZULEJO_SYMMETRY_ANGLES = [0, 90, 270, 180] as const;
const AZULEJO_PALETTE_OPTIONS: Array<{ value: AzulejoPaletteId; label: string }> = [
  { value: "lisboa", label: "Lisboa" },
  { value: "porto", label: "Porto" },
  { value: "aveiro", label: "Aveiro" },
  { value: "noite", label: "Noite" },
];

const loadBooleanMosaic = () =>
  import("@/app/the-actual-components/boolean-mosaic/demo-preview");
const loadColorPicker = () =>
  import("@/app/the-actual-components/color-picker/ColorPicker");
const loadWordCard = () =>
  import("@/app/the-actual-components/word-card/WordCard");
const loadCalendar = () =>
  import("@/app/the-actual-components/calendar/Calendar");

const LazyBooleanMosaicPreviewDemo = dynamic(loadBooleanMosaic, { ssr: false });
const LazyColorPicker = dynamic(loadColorPicker, { ssr: false });
const LazyWordCard = dynamic(loadWordCard, { ssr: false });
const LazyCalendar = dynamic(
  () => loadCalendar().then((m) => m.Calendar),
  { ssr: false }
);

function AzulejoHeroSquare({
  motif,
  palette,
  rotation,
}: {
  motif: AzulejoMotif;
  palette: AzulejoPalette;
  rotation: number;
}) {
  const shapes = useMemo(
    () => generateAzulejoMotifShapes(motif, palette),
    [motif, palette]
  );

  return (
    <div
      className="relative h-[128px] w-[128px] overflow-hidden"
      style={{ backgroundColor: palette.base }}
    >
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="block h-full w-full select-none"
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: "transform 360ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {shapes.map((shape, index) => {
          if (shape.kind === "rect") {
            return (
              <rect
                key={index}
                x={shape.x}
                y={shape.y}
                width={shape.width}
                height={shape.height}
                rx={shape.rx}
                fill={shape.fill}
                stroke={shape.stroke}
                strokeWidth={shape.strokeWidth}
                opacity={shape.opacity}
              />
            );
          }
          if (shape.kind === "circle") {
            return (
              <circle
                key={index}
                cx={shape.cx}
                cy={shape.cy}
                r={shape.r}
                fill={shape.fill}
                stroke={shape.stroke}
                strokeWidth={shape.strokeWidth}
                opacity={shape.opacity}
              />
            );
          }
          if (shape.kind === "polygon") {
            return (
              <polygon
                key={index}
                points={shape.points}
                fill={shape.fill}
                stroke={shape.stroke}
                strokeWidth={shape.strokeWidth}
                opacity={shape.opacity}
              />
            );
          }
          return (
            <path
              key={index}
              d={shape.d}
              fill={shape.fill}
              stroke={shape.stroke}
              strokeWidth={shape.strokeWidth}
              strokeLinecap={shape.strokeLinecap}
              opacity={shape.opacity}
            />
          );
        })}
      </svg>
      {/* Subtle porcelain glaze sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 36%, transparent 60%, rgba(10,36,88,0.1) 100%)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
        }}
      />
    </div>
  );
}

export interface HeroSpecimenWorkbenchProps {
  cardRef?: React.Ref<HTMLDivElement>;
  onHeroReady?: () => void;
}

export default function HeroSpecimenWorkbench({
  cardRef,
  onHeroReady,
}: HeroSpecimenWorkbenchProps = {}) {
  const t = useTranslation();
  const { lang } = useApp();
  const isRTL = useIsRTL();

  // Default specimen: vhs-pack displaying its calibration chessboard
  const [activeId, setActiveId] = useState<HeroSpecimenId>("vhs-pack");
  const [visitedTabs, setVisitedTabs] = useState<Partial<Record<HeroSpecimenId, boolean>>>({
    "vhs-pack": true,
  });
  const heroSignaledRef = useRef(false);

  const handleSelectTab = useCallback((nextId: HeroSpecimenId) => {
    setActiveId(nextId);
    setVisitedTabs((prev) => (prev[nextId] ? prev : { ...prev, [nextId]: true }));
  }, []);

  const handleVhsReady = useCallback(() => {
    if (!heroSignaledRef.current) {
      heroSignaledRef.current = true;
      onHeroReady?.();
    }
  }, [onHeroReady]);

  // Gently preload secondary Hero specimen chunks in idle time after initial Hero paint
  useEffect(() => {
    const preload = () => {
      void loadColorPicker();
      void loadBooleanMosaic();
      void loadWordCard();
      void loadCalendar();
    };
    const fallbackReadyTimer = window.setTimeout(handleVhsReady, 1000);
    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (win.requestIdleCallback) {
      const idleId = win.requestIdleCallback(preload, { timeout: 1400 });
      return () => {
        window.clearTimeout(fallbackReadyTimer);
        win.cancelIdleCallback?.(idleId);
      };
    }
    const timerId = window.setTimeout(preload, 500);
    return () => {
      window.clearTimeout(fallbackReadyTimer);
      window.clearTimeout(timerId);
    };
  }, [handleVhsReady]);

  // VHS Pack pass toggles
  const [vhsPasses, setVhsPasses] = useState<Record<HeroVhsPassKey, boolean>>({
    vhsMagneticTape: true,
    vhsTrackingSync: true,
    vhsFmDropouts: false,
    crtScanlines: true,
    ruttEtraScan: false,
    colourizerFoil: false,
  });
  const [hoveredVhsPass, setHoveredVhsPass] = useState<HeroVhsPassKey | null>(null);

  // Color Picker state
  const [pickerColor, setPickerColor] = useState<string>("#00A2FA");

  // Boolean Mosaic controls (initial 14px matches /components preview identically)
  const [mosaicOp, setMosaicOp] = useState<MosaicOperator>("XOR");
  const [mosaicDensity, setMosaicDensity] = useState<14 | 22>(14);

  // Azulejo Tile preview controls (cycles motif every 1 second when active)
  const [azulejoPaletteId, setAzulejoPaletteId] = useState<AzulejoPaletteId>("lisboa");
  const [azulejoTick, setAzulejoTick] = useState<number>(0);
  const [azulejoPaused, setAzulejoPaused] = useState<boolean>(false);

  useEffect(() => {
    if (activeId !== "azulejo-view-mosaic" || azulejoPaused) return;
    const intervalId = window.setInterval(() => {
      setAzulejoTick((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [activeId, azulejoPaused]);

  const activeAzulejoPalette = useMemo(
    () => resolveAzulejoPalette(AZULEJO_PALETTES[azulejoPaletteId]),
    [azulejoPaletteId]
  );

  const HERO_AZULEJO_MOTIFS: readonly AzulejoMotif[] = [
    "hexstar",
    "meander",
    "wave",
    "diamond",
    "sunburst",
    "turkish",
    "french",
  ];
  const activeAzulejoMotif = HERO_AZULEJO_MOTIFS[azulejoTick % HERO_AZULEJO_MOTIFS.length];
  // Calendar selection state
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  const activeSpecimen = useMemo(
    () => getHeroSpecimenById(activeId),
    [activeId]
  );

  const inspectHref = buildHeroComponentHref(activeSpecimen.slug, lang);

  const vhsEnabledMap = useMemo(
    () => ({
      ...vhsPasses,
      colourizerDualtone: false,
      chromaSmear: true,
      colourizerPosterize: false,
      colourizerGrain: false,
      crtPhosphorGlow: false,
      crtCurvature: false,
    }),
    [vhsPasses]
  );

  const calendarCustom = useMemo(
    () => ({
      bgColor: "#0C0C0C",
      outlineColor: "#242424",
      outlineWidth: 1,
      outlineRadius: 10,
      padding: "10px 12px",
      dayButtonWidth: 28,
      dayButtonHeight: 24,
      navButtonWidth: 24,
      navButtonHeight: 24,
      horizontalGap: 5,
      verticalGap: 3,
      headerSpacing: 6,
      dayButtonFontSize: "11px",
      weekLabelFontSize: "10px",
      monthYearFontSize: "13px",
      dayFontWeight: "500",
      weekLabelFontWeight: "600",
      monthYearFontWeight: "700",
      dayBorderWidth: 1,
      dayBorderRadius: 6,
      navBorderWidth: 1,
      navBorderRadius: 6,
      chevronIconSize: 14,
      chevronStrokeWidth: 2,
      dayButtondefaultBg: "transparent",
      dayButtondefaultText: "rgba(255, 255, 255, 0.88)",
      dayButtondefaultBorder: "#242424",
      dayButtonhoverBg: "#161616",
      dayButtonhoverText: "#ffffff",
      dayButtonhoverBorder: "rgba(255, 255, 255, 0.4)",
      dayButtonactiveBg: "hsl(var(--accent))",
      dayButtonactiveText: "#ffffff",
      dayButtonactiveBorder: "hsl(var(--accent))",
      navButtondefaultBg: "#161616",
      navButtondefaultText: "rgba(255, 255, 255, 0.88)",
      navButtondefaultBorder: "#242424",
      navButtonhoverBg: "#242424",
      navButtonhoverText: "#ffffff",
      navButtonhoverBorder: "#242424",
      weekLabelColor: "rgba(255, 255, 255, 0.65)",
      monthYearColor: "#ffffff",
    }),
    []
  );

  const layerClass = (id: HeroSpecimenId) =>
    cn(
      "absolute inset-0 transition-opacity duration-150",
      activeId === id
        ? "opacity-100 z-10 pointer-events-auto"
        : "opacity-0 z-0 pointer-events-none"
    );

  return (
    <div
      ref={cardRef}
      data-testid="hero-specimen-workbench"
      data-active-specimen={activeId}
      dir={isRTL ? "rtl" : "ltr"}
      className="flex flex-col justify-between w-full rounded-xl border border-[#242424] bg-[#090909] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] overflow-hidden"
    >
      {/* Subtle Outlined Segmented Specimen Selector Rail */}
      <RadioGroup
        value={activeId}
        onChange={(next) => handleSelectTab(next as HeroSpecimenId)}
        rtl={isRTL}
        size="xs"
        wrap={true}
        testIdPrefix="hero-tab"
        inactiveBg="#161616"
        inactiveFg="rgba(255, 255, 255, 0.72)"
        inactiveBorderColor="#242424"
        hoverBg="#242424"
        hoverFg="#ffffff"
        hoverBorderColor="#242424"
        activeBg="#00a2fa"
        activeFg="#ffffff"
        activeBorderColor="#00a2fa"
        activeFontWeight={700}
        options={HERO_SPECIMENS.map((spec) => ({
          value: spec.id,
          label: t(spec.labelKey),
        }))}
        className="rounded-none border-x-0 border-t-0 border-b border-[#242424] bg-[#090909] px-3 py-2.5"
      />

      {/* Uniform Responsive Specimen Stage (adapts to viewport height with zero jump across tabs) */}
      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between">
        <div
          className="relative w-full overflow-hidden rounded-[10px] border border-[#242424] bg-[#0A0A0A]"
          style={{
            height:
              activeId === "color-picker"
                ? "calc(clamp(292px, 38vh, 356px) + 53px)"
                : "clamp(292px, 38vh, 356px)",
          }}
        >
          {activeId === "vhs-pack" && (
            <div className="flex h-full w-full items-center justify-center overflow-hidden bg-[#0A0A0A]">
              <VhsPack
                src=""
                useCalibrationFallback={true}
                alt="VHS Pack default calibration chessboard specimen"
                enabledEffects={vhsEnabledMap}
                aspectRatio="auto"
                borderRadius="0px"
                borderColor="transparent"
                backgroundColor="#0A0A0A"
                className="h-full w-full"
                onReady={handleVhsReady}
              />
            </div>
          )}

          {/* On-demand Color Picker panel framed crisply without cramped contrast grid */}
          {visitedTabs["color-picker"] && (
            <div
              data-testid="hero-color-picker-stage"
              aria-hidden={activeId !== "color-picker"}
              className={cn(
                layerClass("color-picker"),
                "flex h-full w-full items-center justify-center overflow-hidden bg-[#0A0A0A] p-3"
              )}
            >
              <div className="w-full max-w-[392px]">
                <LazyColorPicker
                  value={pickerColor}
                  onValueChange={setPickerColor}
                  isRTL={isRTL}
                  showAlpha={false}
                  showContrast={false}
                  showPalette={false}
                  showVariations={false}
                  showHarmonies={false}
                  showPresetColors={false}
                  showEyedropper={true}
                  saturationHeight={106}
                  saturationBorderColor="#242424"
                  hueTrackBorderColor="rgba(255, 255, 255, 0.14)"
                  inputHeight={36}
                  inputBg="#0A0A0A"
                  inputBorderColor="#242424"
                  inputTextColor="#ffffff"
                  floatingLabelBg="#0C0C0C"
                  floatingLabelTextColor="rgba(255, 255, 255, 0.65)"
                  floatingLabelActiveTextColor="#ffffff"
                  floatingLabelFocusBorderColor="hsl(var(--accent))"
                  dropdownHeight={36}
                  dropdownMenuBg="#0C0C0C"
                  dropdownMenuBorderColor="#242424"
                  dropdownMenuTextColor="rgba(255, 255, 255, 0.85)"
                  dropdownMenuHoverBg="rgba(255, 255, 255, 0.08)"
                  dropdownMenuActiveBg="hsl(var(--accent))"
                  dropdownMenuActiveTextColor="#ffffff"
                  dropdownChevronColor="rgba(255, 255, 255, 0.65)"
                  actionButtonBg="#161616"
                  actionButtonHoverBg="#242424"
                  actionButtonBorderColor="#242424"
                  actionButtonTextColor="#ffffff"
                  containerBg="#0C0C0C"
                  containerBorderColor="#242424"
                  containerPadding="10px"
                  containerElementGap="8px"
                  showLetterTop={false}
                  colorPreviewPosition="top"
                  previewBgFallback="#0A0A0A"
                  previewBorderColor="#242424"
                  previewHeight={36}
                />
              </div>
            </div>
          )}

          {/* On-demand Boolean Mosaic identical to /components card preview, paused off-tab */}
          {visitedTabs["boolean-mosaic"] && (
            <div
              data-testid="hero-boolean-mosaic-stage"
              aria-hidden={activeId !== "boolean-mosaic"}
              className={cn(layerClass("boolean-mosaic"), "h-full w-full overflow-hidden")}
            >
              <LazyBooleanMosaicPreviewDemo
                operator={mosaicOp}
                cellSize={mosaicDensity}
                paused={activeId !== "boolean-mosaic"}
              />
            </div>
          )}

          {/* On-demand Word Card */}
          {visitedTabs["word-card"] && (
            <div
              data-testid="hero-word-card-stage"
              aria-hidden={activeId !== "word-card"}
              className={cn(
                layerClass("word-card"),
                "flex h-full w-full items-center justify-center overflow-hidden bg-[#0A0A0A] p-3"
              )}
            >
              <LazyWordCard
                word={lang === "he" ? "Desert" : "נמר"}
                translations={
                  lang === "he"
                    ? ["מִדְבָּר"]
                    : lang === "es"
                    ? ["Leopardo", "Tigre"]
                    : ["Leopard", "Tiger"]
                }
                definition={
                  lang === "he"
                    ? "אזור גאוגרפי צחיח המאופיין במיעוט משקעים, בטמפרטורות קיצוניות ובצמחייה דלילה."
                    : lang === "es"
                    ? "Sustantivo hebreo (נמר) que significa leopardo o tigre — origen del nombre Namer UI."
                    : "Hebrew noun (נמר) meaning leopard or tiger — the namesake behind Namer UI."
                }
                cardTagLabel={
                  lang === "he"
                    ? "טבע וגאוגרפיה"
                    : lang === "es"
                    ? "Hebreo"
                    : "Hebrew"
                }
                labelTranslationSingle={
                  lang === "he"
                    ? "תרגום"
                    : lang === "es"
                    ? "Traducción"
                    : "Translation"
                }
                labelTranslationMultiple={
                  lang === "he"
                    ? "תרגומים"
                    : lang === "es"
                    ? "Traducciones"
                    : "Translations"
                }
                labelDefinition={
                  lang === "he"
                    ? "הגדרה"
                    : lang === "es"
                    ? "Definición"
                    : "Definition"
                }
                isCardRTL={isRTL}
                isWordRTL={lang !== "he"}
                cardWidth="min(100%, 340px)"
                cardPadding="1.1rem 1.25rem"
                wordFontSize="1.65rem"
                wordMarginBottom="0.4rem"
                separatorMargin="0.6rem 0"
                cardTagMarginBottom="0.6rem"
                primaryColor="hsl(var(--accent))"
                accentColor="#242424"
                lampEnabled={true}
                lampTopColor="#ffffff"
                lampShadowColor="rgba(255, 255, 255, 0.5)"
                glowEnabled={true}
                glowGradient={`
                  radial-gradient(circle, hsl(var(--accent)) 10%, hsla(var(--accent) / 0) 20%),
                  radial-gradient(circle at 40% 40%, #ffffff 5%, rgba(255,255,255,0) 15%),
                  radial-gradient(circle at 60% 60%, hsl(var(--accent)) 10%, hsla(var(--accent) / 0) 20%),
                  radial-gradient(circle at 40% 60%, #ffffff 10%, rgba(255,255,255,0) 20%),
                  repeating-conic-gradient(
                    from 236.84deg at 50% 50%,
                    hsl(var(--accent)) 0%,
                    #ffffff calc(25% / 5),
                    hsl(var(--accent)) calc(50% / 5),
                    #ffffff calc(75% / 5),
                    hsl(var(--accent)) calc(100% / 5)
                  )
                `}
                cardBackground="linear-gradient(180deg, #121212 0%, #0C0C0C 100%)"
                borderColor="#242424"
                wordColor="#ffffff"
                translationTextColor="rgba(255, 255, 255, 0.9)"
                definitionTextColor="rgba(255, 255, 255, 0.68)"
                definitionLabelColor="hsl(var(--accent))"
                definitionIconColor="hsl(var(--accent))"
                translationLabelColor="hsl(var(--accent))"
                translationIconColor="hsl(var(--accent))"
                cardTagBackground="hsla(var(--accent) / 0.14)"
                cardTagBorderColor="hsla(var(--accent) / 0.45)"
                cardTagTextColor="#ffffff"
                cardTagIconColor="hsl(var(--accent))"
              />
            </div>
          )}

          {/* On-demand Azulejo Tile Mosaic (centered 5x3 grid of true 128x128 squares, cycles every 1s) */}
          {visitedTabs["azulejo-view-mosaic"] && (
            <div
              data-testid="hero-azulejo-stage"
              aria-hidden={activeId !== "azulejo-view-mosaic"}
              className={cn(
                layerClass("azulejo-view-mosaic"),
                "relative h-full w-full overflow-hidden bg-[#0A0A0A]"
              )}
            >
              <div
                className="absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2"
                style={{
                  gridTemplateColumns: "repeat(5, 128px)",
                  gridTemplateRows: "repeat(3, 128px)",
                  gap: "3px",
                  padding: "3px",
                  backgroundColor: activeAzulejoPalette.grout,
                }}
              >
                {Array.from({ length: 15 }).map((_, idx) => {
                  const row = Math.floor(idx / 5);
                  const col = idx % 5;
                  const quadIdx = (row % 2) * 2 + (col % 2);
                  const isHex = activeAzulejoMotif === "hexstar";
                  const tileRotation = isHex ? 0 : AZULEJO_SYMMETRY_ANGLES[quadIdx];
                  const tilePalette =
                    isHex && (row + col) % 2 === 1
                      ? swapAzulejoPrimarySecondary(activeAzulejoPalette)
                      : activeAzulejoPalette;

                  return (
                    <AzulejoHeroSquare
                      key={idx}
                      motif={activeAzulejoMotif}
                      palette={tilePalette}
                      rotation={tileRotation}
                    />
                  );
                })}
              </div>

              {/* Subtle edge vignette to frame cropped outer squares cleanly */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  boxShadow: "inset 0 0 28px rgba(0, 0, 0, 0.45)",
                }}
              />
            </div>
          )}

          {/* On-demand Calendar */}
          {visitedTabs["calendar"] && (
            <div
              data-testid="hero-calendar-stage"
              aria-hidden={activeId !== "calendar"}
              className={cn(
                layerClass("calendar"),
                "flex h-full w-full items-center justify-center overflow-hidden bg-[#0A0A0A] p-2.5"
              )}
            >
              <LazyCalendar
                isRTL={isRTL}
                dayNames={lang === "es" ? SPANISH_DAYS : undefined}
                monthNames={lang === "es" ? SPANISH_MONTHS : undefined}
                weekLabelTrim={2}
                selected={selectedDate}
                onSelect={(date) => {
                  if (date instanceof Date) setSelectedDate(date);
                }}
                custom={calendarCustom}
              />
            </div>
          )}
        </div>

        {/* Inline Precision Parameter Strip using CustomCheckbox, RadioGroup & RefinedChronicleButton */}
        {activeId !== "color-picker" && (
          <div className="mt-3 flex min-h-[28px] flex-wrap items-center justify-between gap-2.5 border-t border-[#242424] pt-3">
            {activeId === "vhs-pack" && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="me-1 font-mono text-[11px] uppercase tracking-wider text-white/65">
                  {t("hero_vhs_passes_label")}
                </span>
                {HERO_VHS_PASSES.map((pass) => {
                  const enabled = vhsPasses[pass.key];
                  const isPillHovered = hoveredVhsPass === pass.key;
                  return (
                    <div
                      key={pass.key}
                      onMouseEnter={() => setHoveredVhsPass(pass.key)}
                      onMouseLeave={() =>
                        setHoveredVhsPass((prev) =>
                          prev === pass.key ? null : prev
                        )
                      }
                      className={cn(
                        "inline-flex items-center rounded-md border px-2 py-1 transition-colors",
                        enabled
                          ? "border-[#ffffff] bg-[#ffffff]"
                          : "border-[#242424] bg-[#161616] hover:bg-[#242424] hover:border-[#242424]"
                      )}
                    >
                      <CustomCheckbox
                        checked={enabled}
                        onChange={() =>
                          setVhsPasses((prev) => toggleHeroVhsPass(prev, pass.key))
                        }
                        label={t(pass.labelKey)}
                        direction={isRTL ? "rtl" : "ltr"}
                        accentColor="#00a2fa"
                        checkmarkColor="#ffffff"
                        backgroundColor="#161616"
                        borderColor={
                          enabled
                            ? "#00a2fa"
                            : isPillHovered
                            ? "#303030"
                            : "#242424"
                        }
                        outlineHoverColor={enabled ? "#00a2fa" : "#303030"}
                        borderRadius={4}
                        borderWidth={1.5}
                        size={14}
                        labelColor={
                          enabled ? "#000000" : "rgba(255, 255, 255, 0.72)"
                        }
                        labelFontSize={11}
                        labelFontWeight={enabled ? 700 : 500}
                        labelSpacing={6}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {activeId === "boolean-mosaic" && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-white/65">
                    {t("hero_boolean_gate_label")}
                  </span>
                  <RadioGroup
                    value={mosaicOp}
                    onChange={(next) => setMosaicOp(next as MosaicOperator)}
                    rtl={isRTL}
                    size="xs"
                    wrap={false}
                    inactiveBg="#161616"
                    inactiveFg="rgba(255, 255, 255, 0.72)"
                    inactiveBorderColor="#242424"
                    hoverBg="#242424"
                    hoverFg="#ffffff"
                    hoverBorderColor="#242424"
                    activeBg="#00a2fa"
                    activeFg="#ffffff"
                    activeBorderColor="#00a2fa"
                    activeFontWeight={700}
                    options={HERO_MOSAIC_OPS.map((op) => ({
                      value: op,
                      label: op,
                    }))}
                    className="w-fit bg-[#0A0A0A] border-[#242424]"
                  />
                </div>

                <RefinedChronicleButton
                  type="button"
                  isRTL={isRTL}
                  buttonHeight={28}
                  padding="0.2rem 0.65rem"
                  fontSize={11}
                  fontWeight={500}
                  borderRadius={6}
                  borderVisible={true}
                  hoverBorderVisible={true}
                  backgroundColor="#161616"
                  hoverBackgroundColor="#242424"
                  textColor="rgba(255, 255, 255, 0.85)"
                  hoverTextColor="#ffffff"
                  borderColor="#242424"
                  hoverBorderColor="#242424"
                  onClick={() =>
                    setMosaicDensity((prev) => (prev === 14 ? 22 : 14))
                  }
                >
                  <span className="font-mono tabular-nums">{mosaicDensity}px cell</span>
                </RefinedChronicleButton>
              </>
            )}

            {activeId === "word-card" && (
              <p className="font-mono text-xs text-white/65">
                {t("hero_word_card_hint")}
              </p>
            )}

            {activeId === "azulejo-view-mosaic" && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-white/65">
                    {t("hero_azulejo_palette_label")}
                  </span>
                  <RadioGroup
                    value={azulejoPaletteId}
                    onChange={(next) =>
                      setAzulejoPaletteId(next as AzulejoPaletteId)
                    }
                    rtl={isRTL}
                    size="xs"
                    wrap={false}
                    inactiveBg="#161616"
                    inactiveFg="rgba(255, 255, 255, 0.72)"
                    inactiveBorderColor="#242424"
                    hoverBg="#242424"
                    hoverFg="#ffffff"
                    hoverBorderColor="#242424"
                    activeBg="#00a2fa"
                    activeFg="#ffffff"
                    activeBorderColor="#00a2fa"
                    activeFontWeight={700}
                    options={AZULEJO_PALETTE_OPTIONS}
                    className="w-fit bg-[#0A0A0A] border-[#242424]"
                  />
                </div>

                <RefinedChronicleButton
                  type="button"
                  isRTL={isRTL}
                  buttonHeight={28}
                  padding="0 0.65rem"
                  fontSize={11}
                  fontWeight={500}
                  borderRadius={6}
                  borderVisible={true}
                  hoverBorderVisible={true}
                  backgroundColor="#161616"
                  hoverBackgroundColor="#242424"
                  textColor="rgba(255, 255, 255, 0.85)"
                  hoverTextColor="#ffffff"
                  borderColor="#242424"
                  hoverBorderColor="#242424"
                  iconTextGap="0.35rem"
                  onClick={() => setAzulejoPaused((prev) => !prev)}
                >
                  {azulejoPaused ? (
                    <Play size={11} className="shrink-0" />
                  ) : (
                    <Pause size={11} className="shrink-0" />
                  )}
                  <span className="font-mono capitalize">{activeAzulejoMotif}</span>
                </RefinedChronicleButton>
              </>
            )}

            {activeId === "calendar" && (
              <div className="flex w-full items-center justify-between gap-2">
                <p className="font-mono text-xs text-white/65">
                  {t("hero_calendar_hint")}
                </p>
                <span className="shrink-0 font-mono text-xs tabular-nums text-accent">
                  {selectedDate.toISOString().slice(0, 10)}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Workbench Footer Bar */}
      <div className="flex items-center justify-between gap-3 border-t border-[#242424] bg-[#090909] px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="truncate text-xs font-medium text-white">
            {t(activeSpecimen.labelKey)}
          </span>
          <span className="hidden sm:inline font-mono text-[11px] text-white/60 tabular-nums">
            {activeSpecimen.techTag}
          </span>
        </div>
        <Link
          href={inspectHref}
          data-testid="hero-inspect-link"
          className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#242424] bg-[#161616] px-3 py-1 text-xs font-medium text-white transition-colors hover:border-[#242424] hover:bg-[#242424]"
        >
          <span>{t("hero_inspect_component")}</span>
          {isRTL ? <ArrowLeft size={14} /> : <ArrowRight size={14} />}
        </Link>
      </div>
    </div>
  );
}