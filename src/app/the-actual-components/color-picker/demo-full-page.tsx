"use client";
import React, { useState } from "react";
import ColorPicker, {
  type AlphaInputMode,
  type ColorChannelLayout,
  type ColorDerivationScheme,
  type ColorFormat,
  type ColorPickerPreset,
  type EyedropperPlacement,
  type FloatingLabelDisplayMode,
  type ModeLabelSwitchWidths,
} from "@/app/the-actual-components/color-picker/ColorPicker";
import {
  ALL_COLOR_MODES,
  COLOR_DERIVATION_SCHEMES,
  DEFAULT_MODE_LABEL_SWITCH_WIDTHS,
  deriveColorScheme,
  parseColorToHsva,
} from "@/app/the-actual-components/color-picker/colorPickerUtils";
import {
  StudioButton,
  StudioCheckbox,
  StudioColorPicker,
  StudioRadio,
  StudioSlider,
  StudioSwitch,
  StudioTextInput,
} from "@/components/studio/StudioControls";
import { useToast } from "@/hooks/use-toast";

const BRAND_PRESETS: ColorPickerPreset[] = [
  { id: "obsidian", hex: "#0A0A0A", name: "Obsidian" },
  { id: "cobalt", hex: "#4776CB", name: "Cobalt" },
  { id: "lavender", hex: "#A19FE5", name: "Iris" },
  { id: "lime", hex: "#6CC606", name: "Lime" },
];

type StudioState = {
  color: string;
  width: number;
  format: ColorFormat;
  enabledModes: ColorFormat[];
  channelLayout: ColorChannelLayout;
  singleLineInputs: boolean;
  cmykTwoRowLayout: boolean;
  hexInputOnOwnLine: boolean;
  labelDisplayMode: FloatingLabelDisplayMode;
  modeLabelSwitchWidths: Record<ColorFormat, number>;
  gLabel: string;
  gLongLabel: string;
  eyedropperPlacement: EyedropperPlacement;
  eyedropperOwnLine: boolean;
  showEyedropper: boolean;
  eyedropperEngine: "magnifier" | "native";
  showAlpha: boolean;
  alpha: number;
  alphaInputMode: AlphaInputMode;
  disableColorWhenZeroAlpha: boolean;
  showContrast: boolean;
  contrastMode: "dual" | "single";
  contrastFormat: "value:1" | "1:value" | "value";
  colorPreviewPosition: "top" | "contrast" | "none";
  colorPreviewAreaText: string;
  showUseButton: boolean;
  isRTL: boolean;
  modeDropdownFullWidth: boolean;
  showPalette: boolean;
  showVariations: boolean;
  variationCount: number;
  showPresetColors: boolean;
  showHarmonies: boolean;
  showColorDerivation: boolean;
  derivationScheme: ColorDerivationScheme;
  showSwatchTooltip: boolean;
  saturationHeight: number;
  saturationRadius: number;
  saturationThumbSize: number;
  saturationThumbBorderStyle: "solid" | "dashed" | "none";
  hueTrackHeight: number;
  hueThumbSize: number;
  inputHeight: number;
  inputRadius: number;
  containerRadius: number;
  containerPadding: number;
  containerBg: string;
  containerBorderColor: string;
  floatingLabelFocusBorderColor: string;
};

const INITIAL_STUDIO_STATE: StudioState = {
  color: "#00A2FA",
  width: 372,
  format: "rgb",
  enabledModes: [...ALL_COLOR_MODES],
  channelLayout: "auto",
  singleLineInputs: false,
  cmykTwoRowLayout: true,
  hexInputOnOwnLine: true,
  labelDisplayMode: "auto",
  modeLabelSwitchWidths: { ...DEFAULT_MODE_LABEL_SWITCH_WIDTHS },
  gLabel: "G",
  gLongLabel: "Green",
  eyedropperPlacement: "auto",
  eyedropperOwnLine: false,
  showEyedropper: true,
  eyedropperEngine: "magnifier",
  showAlpha: true,
  alpha: 0.9,
  alphaInputMode: "slider",
  disableColorWhenZeroAlpha: false,
  showContrast: true,
  contrastMode: "dual",
  contrastFormat: "value:1",
  colorPreviewPosition: "contrast",
  colorPreviewAreaText: "A",
  showUseButton: true,
  isRTL: false,
  modeDropdownFullWidth: false,
  showPalette: true,
  showVariations: true,
  variationCount: 15,
  showPresetColors: true,
  showHarmonies: false,
  showColorDerivation: true,
  derivationScheme: "triadic",
  showSwatchTooltip: true,
  saturationHeight: 148,
  saturationRadius: 8,
  saturationThumbSize: 16,
  saturationThumbBorderStyle: "solid",
  hueTrackHeight: 10,
  hueThumbSize: 16,
  inputHeight: 44,
  inputRadius: 8,
  containerRadius: 14,
  containerPadding: 16,
  containerBg: "#0c0c0c",
  containerBorderColor: "#242424",
  floatingLabelFocusBorderColor: "#00A2FA",
};

export default function ColorPickerDemo() {
  const { toast } = useToast();

  const [studio, setStudio] = useState<StudioState>(INITIAL_STUDIO_STATE);

  const [color1, setColor1] = useState("#00A2FA");
  const [color2, setColor2] = useState("#7B24D2");
  const [color3, setColor3] = useState("#EF4006");
  const [color4, setColor4] = useState("#24EF23");
  const [color5, setColor5] = useState("#B406EF");
  const [color6, setColor6] = useState("#4287f5");
  const [color7, setColor7] = useState("#D6001C");

  // Studio preset swatch card state
  const [studioColor, setStudioColor] = useState("#4776CB");
  const [studioAlpha, setStudioAlpha] = useState(0.85);
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);

  const patchStudio = (patch: Partial<StudioState>) =>
    setStudio((prev) => ({ ...prev, ...patch }));

  const toggleMode = (mode: ColorFormat) => {
    setStudio((prev) => {
      const exists = prev.enabledModes.includes(mode);
      if (exists && prev.enabledModes.length === 1) return prev;
      const nextModes = exists
        ? prev.enabledModes.filter((m) => m !== mode)
        : ALL_COLOR_MODES.filter(
            (m) => m === mode || prev.enabledModes.includes(m)
          );
      const nextFormat = nextModes.includes(prev.format)
        ? prev.format
        : nextModes[0];
      return { ...prev, enabledModes: nextModes, format: nextFormat };
    });
  };

  const activeDerivationCount = deriveColorScheme(
    parseColorToHsva(studio.color),
    studio.derivationScheme
  ).length;

  const activeModeThreshold = studio.modeLabelSwitchWidths[studio.format];
  const thresholdIsFinite =
    typeof activeModeThreshold === "number" && Number.isFinite(activeModeThreshold);
  const passModeSwitchWidths: ModeLabelSwitchWidths = {
    ...studio.modeLabelSwitchWidths,
    hex: Infinity,
  };

  const labelStyle: React.CSSProperties = {
    margin: 0,
    fontWeight: 500,
    color: "hsl(var(--muted-foreground))",
  };
  const colorValueStyle = (color: string): React.CSSProperties => ({
    color,
    fontWeight: 600,
    display: "block",
    marginTop: "4px",
  });

  return (
    <div className="flex flex-col gap-10 p-6 md:p-8 w-full max-w-[1240px] mx-auto">
      {/* Interactive Prop Studio */}
      <section
        data-testid="color-picker-prop-studio"
        className="w-full rounded-2xl border border-[#242424] bg-[#0a0a0a] p-5 md:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1d1d1d] pb-4 mb-6">
          <div>
            <h3 className="text-base font-semibold text-white">
              Interactive Prop Studio
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              Adjust container width, per-mode short/long label switch thresholds,
              single-line channel stacking, CMYK 2-row toggle, own-line eyedropper,
              harmonies, derivation schemes, and geometry live.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StudioButton
              testId="preset-cmyk-two-row"
              active={
                studio.format === "cmyk" &&
                studio.cmykTwoRowLayout &&
                !studio.singleLineInputs
              }
              onClick={() =>
                patchStudio({
                  format: "cmyk",
                  cmykTwoRowLayout: true,
                  singleLineInputs: false,
                  eyedropperOwnLine: false,
                  eyedropperPlacement: "auto",
                  width: 372,
                  labelDisplayMode: "auto",
                })
              }
            >
              CMYK 2-Row
            </StudioButton>
            <StudioButton
              testId="preset-stacked-per-line"
              active={studio.singleLineInputs && studio.eyedropperOwnLine}
              onClick={() =>
                patchStudio({
                  format: "rgb",
                  singleLineInputs: true,
                  eyedropperOwnLine: true,
                  labelDisplayMode: "auto",
                  width: 360,
                })
              }
            >
              Per-Line + Own-Line Pipette
            </StudioButton>
            <StudioButton
              testId="preset-alpha-input"
              active={studio.alphaInputMode === "input" && studio.width >= 440}
              onClick={() =>
                patchStudio({
                  format: "rgb",
                  showAlpha: true,
                  alphaInputMode: "input",
                  singleLineInputs: false,
                  channelLayout: "inline",
                  width: 480,
                  labelDisplayMode: "auto",
                })
              }
            >
              Wide + Alpha Input
            </StudioButton>
            <StudioButton
              testId="preset-reset-studio"
              variant="ghost"
              onClick={() => setStudio(INITIAL_STUDIO_STATE)}
            >
              Reset
            </StudioButton>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-8 items-start">
          {/* Live Stage */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#1d1d1d] bg-[#060606] p-4 sm:p-6 overflow-x-auto">
            <div className="mb-3 flex flex-wrap items-center justify-center gap-3 text-xs font-mono">
              <span className="text-neutral-400">
                Width: <strong className="text-white">{studio.width}px</strong>
              </span>
              <span className="text-neutral-600">|</span>
              <span className="text-neutral-400">
                Value: <strong style={{ color: studio.color }}>{studio.color}</strong>
              </span>
              {studio.showAlpha && (
                <>
                  <span className="text-neutral-600">|</span>
                  <span className="text-neutral-400">
                    Alpha:{" "}
                    <strong className="text-white">
                      {Math.round(studio.alpha * 100)}%
                    </strong>
                  </span>
                </>
              )}
              {studio.showColorDerivation && (
                <>
                  <span className="text-neutral-600">|</span>
                  <span className="text-neutral-400">
                    Derived Swatches:{" "}
                    <strong className="text-white">{activeDerivationCount}</strong>
                  </span>
                </>
              )}
            </div>

            <div
              data-testid="studio-picker-frame"
              style={{
                width: `min(100%, ${studio.width}px)`,
                transition: "width 120ms ease-out",
              }}
            >
              <ColorPicker
                value={studio.color}
                onValueChange={(next) => patchStudio({ color: next })}
                format={studio.format}
                onFormatChange={(next) => patchStudio({ format: next })}
                enabledModes={studio.enabledModes}
                channelLayout={studio.channelLayout}
                singleLineInputs={studio.singleLineInputs}
                cmykTwoRowLayout={studio.cmykTwoRowLayout}
                hexInputOnOwnLine={studio.hexInputOnOwnLine}
                labelDisplayMode={studio.labelDisplayMode}
                modeLabelSwitchWidths={passModeSwitchWidths}
                gLabel={studio.gLabel || "G"}
                gLongLabel={studio.gLongLabel || "Green"}
                eyedropperPlacement={studio.eyedropperPlacement}
                eyedropperOwnLine={studio.eyedropperOwnLine}
                showEyedropper={studio.showEyedropper}
                eyedropperEngine={studio.eyedropperEngine}
                showAlpha={studio.showAlpha}
                alpha={studio.alpha}
                onAlphaChange={(next) => patchStudio({ alpha: next })}
                alphaInputMode={studio.alphaInputMode}
                disableColorWhenZeroAlpha={studio.disableColorWhenZeroAlpha}
                showContrast={studio.showContrast}
                contrastMode={studio.contrastMode}
                contrastFormat={studio.contrastFormat}
                colorPreviewPosition={studio.colorPreviewPosition}
                colorPreviewAreaText={studio.colorPreviewAreaText || "A"}
                onUse={
                  studio.showUseButton
                    ? (val, a) =>
                        toast({
                          title: "Applied studio color",
                          description: `${val} (${Math.round(a * 100)}%)`,
                        })
                    : undefined
                }
                isRTL={studio.isRTL}
                modeDropdownFullWidth={studio.modeDropdownFullWidth}
                showPalette={studio.showPalette}
                showVariations={studio.showVariations}
                variationCount={studio.variationCount}
                showPresetColors={studio.showPresetColors}
                showHarmonies={studio.showHarmonies}
                showColorDerivation={studio.showColorDerivation}
                derivationScheme={studio.derivationScheme}
                onDerivationSchemeChange={(scheme) =>
                  patchStudio({ derivationScheme: scheme })
                }
                showSwatchTooltip={studio.showSwatchTooltip}
                saturationHeight={studio.saturationHeight}
                saturationRadius={studio.saturationRadius}
                saturationThumbWidth={studio.saturationThumbSize}
                saturationThumbHeight={studio.saturationThumbSize}
                saturationThumbBorderStyle={studio.saturationThumbBorderStyle}
                hueTrackHeight={studio.hueTrackHeight}
                hueThumbSize={studio.hueThumbSize}
                inputHeight={studio.inputHeight}
                inputRadius={studio.inputRadius}
                containerRadius={`${studio.containerRadius}px`}
                containerPadding={`${studio.containerPadding}px`}
                containerBg={studio.containerBg}
                containerBorderColor={studio.containerBorderColor}
                floatingLabelFocusBorderColor={studio.floatingLabelFocusBorderColor}
              />
            </div>
          </div>

          {/* Controls Panel powered by Namer UI Components */}
          <div className="flex flex-col gap-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <StudioSlider
                label="Picker Container Width"
                value={studio.width}
                min={270}
                max={540}
                step={2}
                unit="px"
                testId="ctrl-width"
                onChange={(w) => patchStudio({ width: w })}
              />
              <StudioSlider
                label={`${studio.format.toUpperCase()} Label Switch Width`}
                value={thresholdIsFinite ? activeModeThreshold : 540}
                min={280}
                max={540}
                step={2}
                unit={studio.format === "hex" ? " fixed" : "px"}
                disabled={studio.format === "hex"}
                testId="ctrl-mode-switch-width"
                onChange={(v) =>
                  patchStudio({
                    modeLabelSwitchWidths: {
                      ...studio.modeLabelSwitchWidths,
                      [studio.format]: v,
                    },
                  })
                }
              />
            </div>

            <StudioRadio
              label="Active Color Format"
              value={studio.format}
              testIdPrefix="ctrl-format"
              options={studio.enabledModes.map((m) => ({
                value: m,
                label: m.toUpperCase(),
              }))}
              onChange={(f) => patchStudio({ format: f })}
            />

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-neutral-400">
                Enabled Modes
              </span>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                {ALL_COLOR_MODES.map((m) => {
                  const enabled = studio.enabledModes.includes(m);
                  return (
                    <StudioCheckbox
                      key={m}
                      label={m.toUpperCase()}
                      checked={enabled}
                      testId={`ctrl-enable-mode-${m}`}
                      onChange={() => toggleMode(m)}
                    />
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <StudioRadio
                label="Channel Entry Layout"
                value={studio.channelLayout}
                testIdPrefix="ctrl-channel-layout"
                options={[
                  { value: "auto", label: "Auto" },
                  { value: "inline", label: "Inline" },
                  { value: "two-row", label: "2-Row" },
                  { value: "stacked", label: "Own Line" },
                ]}
                onChange={(v) => patchStudio({ channelLayout: v })}
              />

              <StudioRadio
                label="Eyedropper Placement"
                value={studio.eyedropperPlacement}
                testIdPrefix="ctrl-eyedropper-placement"
                options={[
                  { value: "auto", label: "Auto" },
                  { value: "inline", label: "Inline" },
                  { value: "own-line", label: "Own Line" },
                  { value: "bar", label: "Bar" },
                ]}
                onChange={(v) => patchStudio({ eyedropperPlacement: v })}
              />

              <StudioRadio
                label="Input Label Mode"
                value={studio.labelDisplayMode}
                testIdPrefix="ctrl-label-mode"
                options={[
                  { value: "auto", label: "Auto (Width)" },
                  { value: "short", label: "Short" },
                  { value: "long", label: "Long" },
                ]}
                onChange={(v) => patchStudio({ labelDisplayMode: v })}
              />

              <StudioRadio
                label="Alpha Control Mode"
                value={studio.alphaInputMode}
                testIdPrefix="ctrl-alpha-mode"
                options={[
                  { value: "slider", label: "Slider" },
                  { value: "input", label: "Input (A)" },
                  { value: "both", label: "Both" },
                ]}
                onChange={(v) => patchStudio({ alphaInputMode: v })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <StudioRadio
                label="Contrast Mode"
                value={studio.contrastMode}
                options={[
                  { value: "dual", label: "Dual" },
                  { value: "single", label: "Single" },
                ]}
                onChange={(v) => patchStudio({ contrastMode: v })}
              />

              <StudioRadio
                label="Preview Position"
                value={studio.colorPreviewPosition}
                options={[
                  { value: "contrast", label: "Contrast" },
                  { value: "top", label: "Top" },
                  { value: "none", label: "None" },
                ]}
                onChange={(v) => patchStudio({ colorPreviewPosition: v })}
              />
            </div>

            <StudioRadio
              label={`Color Derivation Scheme (${activeDerivationCount} swatches)`}
              value={studio.derivationScheme}
              testIdPrefix="ctrl-derivation"
              options={COLOR_DERIVATION_SCHEMES.map((s) => ({
                value: s.id,
                label: s.label,
              }))}
              onChange={(v) => patchStudio({ derivationScheme: v })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              <StudioSwitch
                label="singleLineInputs"
                checked={studio.singleLineInputs}
                testId="ctrl-single-line-inputs"
                onChange={(v) => patchStudio({ singleLineInputs: v })}
              />
              <StudioSwitch
                label="eyedropperOwnLine"
                checked={studio.eyedropperOwnLine}
                testId="ctrl-eyedropper-own-line"
                onChange={(v) => patchStudio({ eyedropperOwnLine: v })}
              />
              <StudioSwitch
                label="cmykTwoRowLayout"
                checked={studio.cmykTwoRowLayout}
                testId="ctrl-cmyk-two-row"
                onChange={(v) => patchStudio({ cmykTwoRowLayout: v })}
              />
              <StudioSwitch
                label="hexInputOnOwnLine"
                checked={studio.hexInputOnOwnLine}
                testId="ctrl-hex-own-line"
                onChange={(v) => patchStudio({ hexInputOnOwnLine: v })}
              />
              <StudioSwitch
                label="showAlpha"
                checked={studio.showAlpha}
                testId="ctrl-show-alpha"
                onChange={(v) => patchStudio({ showAlpha: v })}
              />
              <StudioSwitch
                label="zeroAlphaLock"
                checked={studio.disableColorWhenZeroAlpha}
                onChange={(v) => patchStudio({ disableColorWhenZeroAlpha: v })}
              />
              <StudioSwitch
                label="showEyedropper"
                checked={studio.showEyedropper}
                onChange={(v) => patchStudio({ showEyedropper: v })}
              />
              <StudioSwitch
                label="onUse Button"
                checked={studio.showUseButton}
                onChange={(v) => patchStudio({ showUseButton: v })}
              />
              <StudioSwitch
                label="showContrast"
                checked={studio.showContrast}
                onChange={(v) => patchStudio({ showContrast: v })}
              />
              <StudioSwitch
                label="showColorDerivation"
                checked={studio.showColorDerivation}
                testId="ctrl-show-derivation"
                onChange={(v) => patchStudio({ showColorDerivation: v })}
              />
              <StudioSwitch
                label="showHarmonies"
                checked={studio.showHarmonies}
                testId="ctrl-show-harmonies"
                onChange={(v) => patchStudio({ showHarmonies: v })}
              />
              <StudioSwitch
                label="showVariations"
                checked={studio.showVariations}
                onChange={(v) => patchStudio({ showVariations: v })}
              />
              <StudioSwitch
                label="showPresetColors"
                checked={studio.showPresetColors}
                onChange={(v) => patchStudio({ showPresetColors: v })}
              />
              <StudioSwitch
                label="isRTL"
                checked={studio.isRTL}
                onChange={(v) => patchStudio({ isRTL: v })}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <StudioSlider
                label="saturationHeight"
                value={studio.saturationHeight}
                min={90}
                max={240}
                unit="px"
                onChange={(v) => patchStudio({ saturationHeight: v })}
              />
              <StudioSlider
                label="saturationRadius"
                value={studio.saturationRadius}
                min={0}
                max={24}
                unit="px"
                onChange={(v) => patchStudio({ saturationRadius: v })}
              />
              <StudioSlider
                label="inputHeight"
                value={studio.inputHeight}
                min={34}
                max={58}
                unit="px"
                onChange={(v) => patchStudio({ inputHeight: v })}
              />
              <StudioSlider
                label="inputRadius"
                value={studio.inputRadius}
                min={0}
                max={20}
                unit="px"
                onChange={(v) => patchStudio({ inputRadius: v })}
              />
              <StudioSlider
                label="containerRadius"
                value={studio.containerRadius}
                min={0}
                max={28}
                unit="px"
                onChange={(v) => patchStudio({ containerRadius: v })}
              />
              <StudioSlider
                label="variationCount"
                value={studio.variationCount}
                min={5}
                max={21}
                step={2}
                onChange={(v) => patchStudio({ variationCount: v })}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <StudioColorPicker
                label="Focus Accent"
                value={studio.floatingLabelFocusBorderColor}
                onChange={(hex) =>
                  patchStudio({ floatingLabelFocusBorderColor: hex })
                }
              />
              <StudioColorPicker
                label="Surface Bg"
                value={studio.containerBg}
                onChange={(hex) => patchStudio({ containerBg: hex })}
              />
              <StudioColorPicker
                label="Border Color"
                value={studio.containerBorderColor}
                onChange={(hex) => patchStudio({ containerBorderColor: hex })}
              />
              <StudioTextInput
                label="Short G Label"
                value={studio.gLabel}
                maxLength={6}
                onChange={(v) => patchStudio({ gLabel: v })}
              />
              <StudioTextInput
                label="Long G Label"
                value={studio.gLongLabel}
                maxLength={14}
                onChange={(v) => patchStudio({ gLongLabel: v })}
              />
              <StudioTextInput
                label="Preview Text"
                value={studio.colorPreviewAreaText}
                maxLength={3}
                onChange={(v) => patchStudio({ colorPreviewAreaText: v })}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Preset Showcases & Localized Demos */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "32px",
          justifyContent: "center",
        }}
      >
        {/* 1. Default */}
        <div
          style={{
            width: "min(100%, 366px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div dir="ltr" style={{ textAlign: "center" }}>
            <h4 style={labelStyle}>1. Kvish Obsidian Default</h4>
            <span style={colorValueStyle(color1)}>{color1}</span>
          </div>
          <ColorPicker
            value={color1}
            onValueChange={setColor1}
            showAlpha={false}
            showContrast={true}
            contrastMode="dual"
            showPalette={true}
            showEyedropper={true}
          />
        </div>

        {/* 2. CMYK Two-Row + Brand Slots */}
        <div
          style={{
            width: "min(100%, 372px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div dir="ltr" style={{ textAlign: "center" }}>
            <h4 style={labelStyle}>2. Brand Slots + CMYK 2-Row</h4>
            <span style={colorValueStyle(studioColor)}>
              {studioColor} ({Math.round(studioAlpha * 100)}%)
            </span>
          </div>
          <ColorPicker
            value={studioColor}
            onValueChange={(next) => {
              setSelectedPreset(null);
              setStudioColor(next);
            }}
            enabledModes={[
              "hex",
              "oklch",
              "oklab",
              "rgb",
              "hsl",
              "hsv",
              "cmyk",
            ]}
            defaultFormat="cmyk"
            showAlpha={true}
            alpha={studioAlpha}
            onAlphaChange={setStudioAlpha}
            alphaLabel="Alpha"
            disableColorWhenZeroAlpha={true}
            showContrast={true}
            contrastMode="dual"
            showPalette={true}
            showColorDerivation={true}
            defaultDerivationScheme="tetradic"
            paletteLabel="Variations & Derivations"
            showEyedropper={true}
            eyedropperLabel="Eyedropper"
            presets={BRAND_PRESETS}
            presetLabel="Brand Slots"
            selectedPresetId={selectedPreset}
            onPresetSelect={(preset) => {
              setSelectedPreset(preset.id);
              setStudioColor(preset.hex);
            }}
            onUse={(val, a) =>
              toast({
                title: "Applied color",
                description: `${val} at ${Math.round(a * 100)}% opacity`,
              })
            }
            useButtonLabel="Apply Swatch"
            floatingLabelFocusBorderColor="#4776CB"
          />
        </div>

        {/* 3. Hebrew RTL */}
        <div
          style={{
            width: "min(100%, 372px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div dir="ltr" style={{ textAlign: "center" }}>
            <h4 style={labelStyle}>3. Hebrew RTL Demo</h4>
            <span style={colorValueStyle(color2)}>{color2}</span>
          </div>
          <ColorPicker
            value={color2}
            onValueChange={setColor2}
            isRTL={true}
            showAlpha={false}
            showContrast={true}
            contrastMode="dual"
            onWhiteLabel="על לבן"
            onBlackLabel="על שחור"
            showPalette={true}
            paletteLabel="גוונים והתאמות"
            hexLabel="הקס"
            rgbLabel="ארג׳יבי"
            hslLabel="האסאל"
            hsvLabel="האסוי"
            oklchLabel="אוקיי־אלסי"
            oklabLabel="אוקיי־לאב"
            cmykLabel="סי־אם־וואי־קיי"
            modeLabel="מצב"
            contrastLabel="ניגודיות"
            rLabel="א"
            gLabel="י"
            bLabel="כ"
            hLabel="ג"
            sLabel="ר"
            lLabel="ב"
            vLabel="ע"
            floatingLabelFocusBorderColor="#ffffff"
            floatingLabelActiveTextColor={color2}
            modeDropdownWidth="136px"
          />
        </div>

        {/* 4. Italian */}
        <div
          style={{
            width: "min(100%, 364px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div dir="ltr" style={{ textAlign: "center" }}>
            <h4 style={labelStyle}>4. Italian Demo</h4>
            <span style={colorValueStyle(color3)}>{color3}</span>
          </div>
          <ColorPicker
            value={color3}
            onValueChange={setColor3}
            enabledModes={["hex", "rgb", "hsl", "cmyk"]}
            saturationHeight={210}
            saturationRadius={0}
            saturationThumbRadius={0}
            defaultFormat="rgb"
            containerRadius="0px"
            inputRadius={0}
            previewRadius={0}
            showContrast={true}
            contrastMode="single"
            contrastBgLuminance={0}
            showPalette={false}
            showEyedropper={false}
            hexLabel="ESA"
            rgbLabel="RGB"
            hslLabel="TNL"
            modeLabel="Modo"
            contrastLabel="Rapporto di contrasto"
            rLabel="Rosso"
            gLabel="Verde"
            bLabel="Blu"
            hLabel="Ton"
            sLabel="Sat"
            lLabel="Lum"
            badgeBorderRadius="0px"
            contrastFormat="value"
            hueTrackHeight={14}
            hueTrackRadius="0px"
            hueTrackBorderColor="#242424"
            hueThumbSize={20}
            hueThumbRadius="none"
            modeDropdownWidth="120px"
            dropdownMenuRadius={0}
            contrastAreaTopMargin="8px"
          />
        </div>

        {/* 5. Light Mode */}
        <div
          style={{
            width: "min(100%, 380px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div dir="ltr" style={{ textAlign: "center" }}>
            <h4 style={labelStyle}>5. Light Mode Demo</h4>
            <span style={colorValueStyle(color4)}>{color4}</span>
          </div>
          <ColorPicker
            value={color4}
            onValueChange={setColor4}
            enabledModes={["hsl", "rgb", "oklch"]}
            defaultFormat="hsl"
            containerBg="#fafafa"
            containerBorderColor="#e0e0e0"
            inputBg="#ffffff"
            inputBorderColor="#d4d4d4"
            inputTextColor="#111111"
            floatingLabelTextColor="#0059B8"
            floatingLabelActiveTextColor="#0E82FF"
            floatingLabelFocusBorderColor="#333333"
            floatingLabelBorderColor="#333333"
            floatingLabelBorderWidth={1}
            contrastLabel="Contrast"
            onWhiteLabel="On white"
            onBlackLabel="On black"
            contrastChipBg="#ffffff"
            contrastChipBorderColor="#d4d4d4"
            tooltipBg="#181818"
            tooltipTextColor="#ffffff"
            rLabel="Red"
            gLabel="Green"
            bLabel="Blue"
            hLabel="Hue"
            sLabel="Sat"
            lLabel="Lum"
            showContrast={true}
            contrastMode="dual"
            contrastValueColor="#000000"
            dropdownMenuBg="#ffffff"
            dropdownMenuBorderColor="#e0e0e0"
            dropdownMenuTextColor="#333333"
            dropdownMenuActiveTextColor="#000000"
            dropdownMenuHoverBg="rgba(0,0,0,0.05)"
            dropdownMenuActiveBg="rgba(0,0,0,0.10)"
            modeDropdownWidth="96px"
            hueTrackHeight={14}
            hueTrackBorderColor="#333333"
            hueTrackBorderWidth={1}
            hueThumbSize={20}
            hueThumbBgDefault="#333333"
            hueThumbBgHover="#444444"
            hueThumbBgActive="#555555"
            hueThumbBorderDefault="#666666"
            hueThumbBorderHover="#777777"
            hueThumbBorderActive="#888888"
            saturationBorderColor="#333333"
            saturationBorderWidth={1}
            showPalette={true}
            paletteLabel="Variations & Presets"
            paletteLabelColor="#444444"
            paletteSwatchBorderColor="#d4d4d4"
            variationOutlineColor="#d4d4d4"
          />
        </div>

        {/* 6. Cantonese (Fixed balanced width, multi-mode Cantonese labels, aligned geometry) */}
        <div
          data-testid="cantonese-demo-card"
          style={{
            width: "min(100%, 360px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div dir="ltr" style={{ textAlign: "center" }}>
            <h4 style={labelStyle}>6. Cantonese Demo</h4>
            <span style={colorValueStyle(color5)}>{color5}</span>
          </div>
          <ColorPicker
            value={color5}
            onValueChange={setColor5}
            enabledModes={["hex", "rgb", "hsl", "cmyk"]}
            defaultFormat="rgb"
            containerRadius="20px"
            saturationHeight={160}
            saturationRadius={12}
            inputRadius={8}
            previewRadius={8}
            dropdownRadius={8}
            dropdownMenuRadius={10}
            hexLabel="十六進位"
            rgbLabel="紅綠藍"
            hslLabel="色相飽和度"
            cmykLabel="印刷四色"
            modeLabel="模式"
            rLabel="紅"
            rLongLabel="紅 (Red)"
            gLabel="綠"
            gLongLabel="綠 (Green)"
            bLabel="藍"
            bLongLabel="藍 (Blue)"
            hLabel="色相"
            sLabel="飽和"
            lLabel="亮度"
            cLabel="青"
            mLabel="洋紅"
            yLabel="黃"
            kLabel="黑"
            contrastLabel="對比度"
            contrastMode="single"
            contrastBgLuminance={0}
            contrastLabelColor="#9A9A9A"
            contrastValueColor="#FFFFFF"
            showPalette={false}
            badgeBorderRadius="8px"
            badgeBgPass="rgba(255, 215, 0, 0.16)"
            badgeBgFail="rgba(163, 163, 163, 0.14)"
            badgeBorderPass="rgba(255, 215, 0, 0.55)"
            badgeBorderFail="rgba(163, 163, 163, 0.4)"
            badgeTextPass="#FFD700"
            badgeTextFail="#B0B0B0"
            floatingLabelFocusBorderColor="#FFD700"
            floatingLabelActiveTextColor="#FFB020"
            contrastFormat="value"
            modeDropdownWidth="148px"
          />
        </div>

        {/* 7. French */}
        <div
          style={{
            width: "min(100%, 360px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div dir="ltr" style={{ textAlign: "center" }}>
            <h4 style={labelStyle}>7. French Demo</h4>
            <span style={colorValueStyle(color6)}>{color6}</span>
          </div>
          <ColorPicker
            value={color6}
            onValueChange={setColor6}
            enabledModes={["hex", "rgb", "hsv"]}
            containerRadius="4px"
            hueTrackRadius="4px"
            hueThumbRadius="4px"
            inputRadius={4}
            previewRadius={4}
            saturationRadius={4}
            saturationThumbRadius={4}
            dropdownRadius={4}
            dropdownMenuRadius={4}
            badgeBorderRadius="4px"
            hexLabel="HEX"
            rgbLabel="RVB"
            hsvLabel="TSV"
            modeLabel="Mode"
            rLabel="R"
            gLabel="V"
            bLabel="B"
            showContrast={false}
            showPalette={true}
            showPresetColors={false}
          />
        </div>

        {/* 8. Japanese */}
        <div
          style={{
            width: "min(100%, 386px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div dir="ltr" style={{ textAlign: "center" }}>
            <h4 style={labelStyle}>8. Japanese Demo</h4>
            <span style={colorValueStyle(color7)}>{color7}</span>
          </div>
          <ColorPicker
            value={color7}
            onValueChange={setColor7}
            containerBg="#0C0C0C"
            containerBorderColor="#242424"
            containerRadius="12px"
            containerPadding="24px"
            enabledModes={["hex", "rgb", "oklch", "cmyk"]}
            inputBg="#121212"
            inputBorderColor="#2E2E2E"
            inputBorderWidth={1}
            inputRadius={8}
            inputTextColor="#F5F5F5"
            inputErrorOutlineColor="#8CE300"
            saturationHeight={160}
            saturationRadius={8}
            saturationBorderColor="#2E2E2E"
            saturationBorderWidth={1}
            saturationThumbWidth={16}
            saturationThumbHeight={16}
            saturationThumbRadius={50}
            saturationThumbBorderStyle="solid"
            saturationThumbBorderWidth={1}
            saturationThumbBorderColor="#F5F5F5"
            hueTrackHeight={12}
            hueTrackRadius="6px"
            hueTrackBorderWidth={1}
            hueTrackBorderColor="#2E2E2E"
            hueThumbSize={20}
            hueThumbRadius="50%"
            hueThumbBorderWidth={1}
            hueThumbBgDefault="#1A1A1A"
            hueThumbBgHover="#262626"
            hueThumbBgActive="#333333"
            hueThumbBorderDefault="#F5F5F5"
            hueThumbBorderHover="#FFFFFF"
            hueThumbBorderActive="#FFFFFF"
            hexLabel="十六進数"
            rgbLabel="赤緑青"
            hslLabel="色相・彩度・明度"
            oklchLabel="OKLCH"
            cmykLabel="CMYK"
            modeLabel="表示モード"
            contrastLabel="コントラスト比"
            onWhiteLabel="白背景"
            onBlackLabel="黒背景"
            rLabel="赤"
            gLabel="緑"
            bLabel="青"
            hLabel="色相"
            sLabel="彩度"
            lLabel="明度"
            previewBgFallback="#121212"
            previewBorderColor="#2E2E2E"
            previewBorderWidth={1}
            previewRadius={8}
            previewFontSize={20}
            previewFontWeight={500}
            previewTextColor="#F5F5F5"
            floatingLabelBg="#0C0C0C"
            floatingLabelTextColor="#9A9A9A"
            floatingLabelActiveTextColor="#E13535"
            floatingLabelFocusBorderColor="#E13535"
            floatingLabelRadius={6}
            floatingLabelBorderColor="#2E2E2E"
            floatingLabelBorderWidth={1}
            dropdownHeight={48}
            dropdownBg="#121212"
            dropdownBorderColor="#2E2E2E"
            dropdownBorderWidth={1}
            dropdownRadius={8}
            dropdownTextColor="#F5F5F5"
            dropdownFocusBorderColor="#E13535"
            dropdownChevronColor="#9A9A9A"
            dropdownMenuBg="#0C0C0C"
            dropdownMenuBorderColor="#2E2E2E"
            dropdownMenuBorderWidth={1}
            dropdownMenuRadius={8}
            dropdownMenuTextColor="#E0E0E0"
            dropdownMenuActiveTextColor="#E13535"
            dropdownMenuHoverBg="rgba(225,53,53,0.1)"
            dropdownMenuActiveBg="rgba(225,53,53,0.15)"
            modeDropdownWidth="120px"
            badgeBgPass="rgba(227,53,53,0.18)"
            badgeBgFail="rgba(64,64,64,0.28)"
            badgeBorderPass="rgba(227,53,53,0.5)"
            badgeBorderFail="rgba(64,64,64,0.5)"
            badgeTextPass="#E13535"
            badgeTextFail="#808080"
            badgeBorderRadius="100px"
            badgeFontWeight={500}
            showPalette={true}
            paletteLabel="配色バリエーション"
          />
        </div>
      </div>
    </div>
  );
}
