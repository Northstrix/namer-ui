/**
 * Pure TypeScript definitions, preset curves, pixel-aligned calibration chessboard solver,
 * color conversion helpers, and multi-pass pipeline sorting for VHS Pack.
 */

export type VhsEffectKey =
  | "vhsMagneticTape"
  | "vhsTrackingSync"
  | "vhsFmDropouts"
  | "crtScanlines"
  | "crtPhosphorMask"
  | "crtTubeOptics"
  | "ruttEtraScan"
  | "vidiconPickup"
  | "colourizerFoil"
  | "isometricPrismDither"
  | "timeBaseBurstGlitch"
  | "camcorderOsdWall";

export interface VhsSelectOption {
  value: number;
  labelKey: string;
  labelFallback: string;
}

export interface VhsControlDefinition {
  k: string;
  labelKey: string;
  labelFallback: string;
  t: "slider" | "select" | "color";
  min?: number;
  max?: number;
  step?: number;
  d: number | string;
  options?: VhsSelectOption[];
}

export interface VhsEffectDefinition {
  key: VhsEffectKey;
  prefix: string;
  nameKey: string;
  nameFallback: string;
  passOrder: number;
  defaultEnabled: boolean;
  controls: VhsControlDefinition[];
}

export type VhsEnabledMap = Record<VhsEffectKey, boolean>;
export type VhsEffectValues = Record<string, number | string>;
export type VhsValuesMap = Record<VhsEffectKey, VhsEffectValues>;

export interface VhsPresetDefinition {
  id: string;
  nameKey: string;
  nameFallback: string;
  enabled: Partial<VhsEnabledMap>;
  values?: Partial<Record<VhsEffectKey, Partial<VhsEffectValues>>>;
}

export interface ChessLayoutResult {
  s: number;
  cols: number;
  width: number;
  r: number;
}

export const VHS_EFFECT_DEFINITIONS: readonly VhsEffectDefinition[] = [
  {
    key: "vhsMagneticTape",
    prefix: "Vt",
    nameKey: "vhs_fx_magnetic_tape",
    nameFallback: "VHS Magnetic Tape",
    passOrder: 20,
    defaultEnabled: true,
    controls: [
      { k: "tapeWear", labelKey: "vhs_ctrl_vt_tapeWear", labelFallback: "Magnetic oxide wear", t: "slider", min: 0, max: 1, step: 0.01, d: 0.52 },
      { k: "chromaLag", labelKey: "vhs_ctrl_vt_chromaLag", labelFallback: "I/Q chroma smear", t: "slider", min: 0, max: 12, step: 0.1, d: 3.4 },
      { k: "whiteBend", labelKey: "vhs_ctrl_vt_whiteBend", labelFallback: "High-peak white bend", t: "slider", min: 0, max: 1, step: 0.01, d: 0.34 },
      { k: "combBleed", labelKey: "vhs_ctrl_vt_combBleed", labelFallback: "False-color comb bleed", t: "slider", min: 0, max: 1, step: 0.01, d: 0.3 },
      { k: "frameStep", labelKey: "vhs_ctrl_vt_frameStep", labelFallback: "Deck cadence stutter", t: "slider", min: 0, max: 0.35, step: 0.01, d: 0.05 },
      { k: "colorMix", labelKey: "vhs_ctrl_vt_colorMix", labelFallback: "Oxide color grade mix", t: "slider", min: 0, max: 1, step: 0.01, d: 0.18 },
      { k: "tapeTint", labelKey: "vhs_ctrl_vt_tapeTint", labelFallback: "Highlight phosphor tint", t: "color", d: "#eef6ff" },
      { k: "oxideCast", labelKey: "vhs_ctrl_vt_oxideCast", labelFallback: "Shadow oxide cast", t: "color", d: "#0b1322" },
    ],
  },
  {
    key: "vhsTrackingSync",
    prefix: "Tr",
    nameKey: "vhs_fx_tracking_sync",
    nameFallback: "VHS Tracking & Head Switch",
    passOrder: 30,
    defaultEnabled: true,
    controls: [
      { k: "tracking", labelKey: "vhs_ctrl_tr_tracking", labelFallback: "Tracking tear band", t: "slider", min: 0, max: 1, step: 0.01, d: 0.38 },
      { k: "headShear", labelKey: "vhs_ctrl_tr_headShear", labelFallback: "Head switch & top hook", t: "slider", min: 0, max: 1, step: 0.01, d: 0.32 },
      { k: "jitter", labelKey: "vhs_ctrl_tr_jitter", labelFallback: "Line jitter & sync slip", t: "slider", min: 0, max: 1, step: 0.01, d: 0.3 },
      { k: "flutter", labelKey: "vhs_ctrl_tr_flutter", labelFallback: "Burst slip & flutter", t: "slider", min: 0, max: 1, step: 0.01, d: 0.22 },
      { k: "snowTint", labelKey: "vhs_ctrl_tr_snowTint", labelFallback: "Tracking tear snow tint", t: "color", d: "#d8f0ff" },
    ],
  },
  {
    key: "vhsFmDropouts",
    prefix: "Dp",
    nameKey: "vhs_fx_fm_dropouts",
    nameFallback: "FM Clicks, Dropouts & RF",
    passOrder: 40,
    defaultEnabled: false,
    controls: [
      { k: "fmClicks", labelKey: "vhs_ctrl_dp_fmClicks", labelFallback: "FM white/black comets", t: "slider", min: 0, max: 1, step: 0.01, d: 0.45 },
      { k: "dropouts", labelKey: "vhs_ctrl_dp_dropouts", labelFallback: "Line dropouts (DOC fill)", t: "slider", min: 0, max: 1, step: 0.01, d: 0.38 },
      { k: "rfSnow", labelKey: "vhs_ctrl_dp_rfSnow", labelFallback: "Empty-channel RF snow", t: "slider", min: 0, max: 1, step: 0.01, d: 0.28 },
      { k: "ghostEcho", labelKey: "vhs_ctrl_dp_ghostEcho", labelFallback: "Multipath RF ghost echo", t: "slider", min: 0, max: 1, step: 0.01, d: 0.24 },
      { k: "sparkTint", labelKey: "vhs_ctrl_dp_sparkTint", labelFallback: "Comet & RF static tint", t: "color", d: "#e6f7ff" },
    ],
  },
  {
    key: "crtScanlines",
    prefix: "Cs",
    nameKey: "vhs_fx_crt_scanlines",
    nameFallback: "CRT Scanlines, Hum & Lens",
    passOrder: 100,
    defaultEnabled: true,
    controls: [
      { k: "scanDepth", labelKey: "vhs_ctrl_cs_scanDepth", labelFallback: "Gaussian scanlines", t: "slider", min: 0, max: 1, step: 0.01, d: 0.36 },
      { k: "scanDensity", labelKey: "vhs_ctrl_cs_scanDensity", labelFallback: "Scanline pitch density", t: "slider", min: 60, max: 280, step: 4, d: 156 },
      { k: "convergence", labelKey: "vhs_ctrl_cs_convergence", labelFallback: "Spectral gun convergence", t: "slider", min: 0, max: 1, step: 0.01, d: 0.28 },
      { k: "humBar", labelKey: "vhs_ctrl_cs_humBar", labelFallback: "AC hum bar & flicker", t: "slider", min: 0, max: 1, step: 0.01, d: 0.22 },
      { k: "degauss", labelKey: "vhs_ctrl_cs_degauss", labelFallback: "Magnet degauss swim", t: "slider", min: 0, max: 1, step: 0.01, d: 0 },
      { k: "beamTint", labelKey: "vhs_ctrl_cs_beamTint", labelFallback: "Electron beam bias tint", t: "color", d: "#eef8ff" },
    ],
  },
  {
    key: "crtPhosphorMask",
    prefix: "Cp",
    nameKey: "vhs_fx_crt_phosphor",
    nameFallback: "CRT Phosphor Grille",
    passOrder: 110,
    defaultEnabled: false,
    controls: [
      {
        k: "maskType",
        labelKey: "vhs_ctrl_cp_maskType",
        labelFallback: "Phosphor mask",
        t: "select",
        d: 1,
        options: [
          { value: 0, labelKey: "vhs_opt_cp_aperture", labelFallback: "Aperture Grille" },
          { value: 1, labelKey: "vhs_opt_cp_slot", labelFallback: "Slot Mask" },
          { value: 2, labelKey: "vhs_opt_cp_shadow", labelFallback: "Shadow Triad" },
          { value: 3, labelKey: "vhs_opt_cp_mono", labelFallback: "Monochrome P31" },
        ],
      },
      { k: "maskMix", labelKey: "vhs_ctrl_cp_maskMix", labelFallback: "Phosphor cell depth", t: "slider", min: 0, max: 1, step: 0.01, d: 0.72 },
      { k: "triads", labelKey: "vhs_ctrl_cp_triads", labelFallback: "Triad density", t: "slider", min: 40, max: 280, step: 4, d: 144 },
      { k: "beamBloom", labelKey: "vhs_ctrl_cp_beamBloom", labelFallback: "Beam focus & halation", t: "slider", min: 0, max: 1, step: 0.01, d: 0.44 },
      { k: "monoTint", labelKey: "vhs_ctrl_cp_monoTint", labelFallback: "Phosphor & halation tint", t: "color", d: "#52ff9b" },
    ],
  },
  {
    key: "crtTubeOptics",
    prefix: "Cg",
    nameKey: "vhs_fx_crt_optics",
    nameFallback: "Tube Curvature & Power Switch",
    passOrder: 120,
    defaultEnabled: false,
    controls: [
      { k: "curvature", labelKey: "vhs_ctrl_cg_curvature", labelFallback: "Optional screen curvature", t: "slider", min: 0, max: 0.45, step: 0.01, d: 0.22 },
      { k: "vignette", labelKey: "vhs_ctrl_cg_vignette", labelFallback: "Optional corner dim", t: "slider", min: 0, max: 0.8, step: 0.01, d: 0.26 },
      { k: "glassGlare", labelKey: "vhs_ctrl_cg_glassGlare", labelFallback: "Glass reflection sheen", t: "slider", min: 0, max: 1, step: 0.01, d: 0.22 },
      { k: "shutter", labelKey: "vhs_ctrl_cg_shutter", labelFallback: "Beam rolling shutter", t: "slider", min: 0, max: 1, step: 0.01, d: 0 },
      { k: "power", labelKey: "vhs_ctrl_cg_power", labelFallback: "Power-off raster collapse", t: "slider", min: 0, max: 1, step: 0.01, d: 0 },
      { k: "glareTint", labelKey: "vhs_ctrl_cg_glareTint", labelFallback: "Glass reflection tint", t: "color", d: "#9ecbff" },
    ],
  },
  {
    key: "ruttEtraScan",
    prefix: "Sd",
    nameKey: "vhs_fx_rutt_etra",
    nameFallback: "Rutt-Etra Scan Processor",
    passOrder: 50,
    defaultEnabled: false,
    controls: [
      { k: "deflect", labelKey: "vhs_ctrl_sd_deflect", labelFallback: "Rutt-Etra deflection push", t: "slider", min: 0, max: 1, step: 0.01, d: 0.56 },
      { k: "lines", labelKey: "vhs_ctrl_sd_lines", labelFallback: "Raster scan lines", t: "slider", min: 28, max: 180, step: 2, d: 72 },
      { k: "overshoot", labelKey: "vhs_ctrl_sd_overshoot", labelFallback: "Edge overshoot ringing", t: "slider", min: 0, max: 1, step: 0.01, d: 0.42 },
      { k: "oscWave", labelKey: "vhs_ctrl_sd_oscWave", labelFallback: "Trace oscillator wave", t: "slider", min: 0, max: 1, step: 0.01, d: 0.24 },
      { k: "jitter", labelKey: "vhs_ctrl_sd_jitter", labelFallback: "Column trace jitter", t: "slider", min: 0, max: 1, step: 0.01, d: 0.18 },
      { k: "tint", labelKey: "vhs_ctrl_sd_tint", labelFallback: "Trace phosphor color", t: "color", d: "#39bdff" },
    ],
  },
  {
    key: "vidiconPickup",
    prefix: "Pt",
    nameKey: "vhs_fx_vidicon_pickup",
    nameFallback: "Vidicon Pickup Tube & Keyer",
    passOrder: 60,
    defaultEnabled: false,
    controls: [
      { k: "exposure", labelKey: "vhs_ctrl_pt_exposure", labelFallback: "Pickup tube gain", t: "slider", min: 0.5, max: 2, step: 0.01, d: 1.15 },
      { k: "lagTrail", labelKey: "vhs_ctrl_pt_lagTrail", labelFallback: "Over-knee highlight trail", t: "slider", min: 0, max: 1, step: 0.01, d: 0.52 },
      { k: "outline", labelKey: "vhs_ctrl_pt_outline", labelFallback: "Differentiator edge key", t: "slider", min: 0, max: 1, step: 0.01, d: 0.36 },
      { k: "matteMix", labelKey: "vhs_ctrl_pt_matteMix", labelFallback: "Two-tone keyer mix", t: "slider", min: 0, max: 1, step: 0.01, d: 0.28 },
      { k: "matrixShift", labelKey: "vhs_ctrl_pt_matrixShift", labelFallback: "3-tube optical calibration", t: "slider", min: 0, max: 1, step: 0.01, d: 0.35 },
      { k: "bokeh", labelKey: "vhs_ctrl_pt_bokeh", labelFallback: "Focus bokeh fringe", t: "slider", min: 0, max: 1, step: 0.01, d: 0.26 },
      { k: "mainColor", labelKey: "vhs_ctrl_pt_mainColor", labelFallback: "Keyer highlight matte", t: "color", d: "#ff9e44" },
      { k: "groundColor", labelKey: "vhs_ctrl_pt_groundColor", labelFallback: "Keyer dark ground", t: "color", d: "#162844" },
    ],
  },
  {
    key: "colourizerFoil",
    prefix: "Cf",
    nameKey: "vhs_fx_colourizer_foil",
    nameFallback: "Colourizer & Liquid Oil Foil",
    passOrder: 70,
    defaultEnabled: false,
    controls: [
      {
        k: "mode",
        labelKey: "vhs_ctrl_cf_mode",
        labelFallback: "Color synthesis mode",
        t: "select",
        d: 0,
        options: [
          { value: 0, labelKey: "vhs_opt_cf_wheel", labelFallback: "Colourizer 7-Stop Wheel" },
          { value: 1, labelKey: "vhs_opt_cf_oil", labelFallback: "Liquid Oil-Film Foil" },
          { value: 2, labelKey: "vhs_opt_cf_thermal", labelFallback: "Thermal Camera Ramp" },
          { value: 3, labelKey: "vhs_opt_cf_locks", labelFallback: "Colour-Lock Dropout Bands" },
          { value: 4, labelKey: "vhs_opt_cf_duotone", labelFallback: "Rec.709 Duotone & Contrast" },
        ],
      },
      { k: "mix", labelKey: "vhs_ctrl_cf_mix", labelFallback: "Synthesis mix", t: "slider", min: 0, max: 1, step: 0.01, d: 0.84 },
      { k: "phase", labelKey: "vhs_ctrl_cf_phase", labelFallback: "Spectrum wheel phase", t: "slider", min: 0, max: 1, step: 0.01, d: 0.3 },
      { k: "foilFlow", labelKey: "vhs_ctrl_cf_foilFlow", labelFallback: "Turbulence oil flow", t: "slider", min: 0, max: 1, step: 0.01, d: 0.42 },
      { k: "bands", labelKey: "vhs_ctrl_cf_bands", labelFallback: "Colour-lock & contrast drive", t: "slider", min: 0, max: 1, step: 0.01, d: 0.25 },
      { k: "highlightTint", labelKey: "vhs_ctrl_cf_highlightTint", labelFallback: "Duotone & foil highlight", t: "color", d: "#00a2fa" },
      { k: "shadowTint", labelKey: "vhs_ctrl_cf_shadowTint", labelFallback: "Duotone shadow floor", t: "color", d: "#080808" },
    ],
  },
  {
    key: "isometricPrismDither",
    prefix: "Ip",
    nameKey: "vhs_fx_isometric_prism",
    nameFallback: "Isometric Prism & Ordered Dither",
    passOrder: 80,
    defaultEnabled: false,
    controls: [
      { k: "scale", labelKey: "vhs_ctrl_ip_scale", labelFallback: "Prism facet scale", t: "slider", min: 6, max: 44, step: 1, d: 16 },
      { k: "refract", labelKey: "vhs_ctrl_ip_refract", labelFallback: "Bevel glass refraction", t: "slider", min: 0, max: 1, step: 0.01, d: 0.54 },
      { k: "turbWarp", labelKey: "vhs_ctrl_ip_turbWarp", labelFallback: "Turbulence flow warp", t: "slider", min: 0, max: 1, step: 0.01, d: 0.32 },
      { k: "ditherMix", labelKey: "vhs_ctrl_ip_ditherMix", labelFallback: "Ordered 4x4 Bayer dither", t: "slider", min: 0, max: 1, step: 0.01, d: 0.44 },
      { k: "duotoneMix", labelKey: "vhs_ctrl_ip_duotoneMix", labelFallback: "Rec.709 duotone glaze", t: "slider", min: 0, max: 1, step: 0.01, d: 0.38 },
      { k: "prismTint", labelKey: "vhs_ctrl_ip_prismTint", labelFallback: "Prism specular accent", t: "color", d: "#39bdff" },
      { k: "shadowTint", labelKey: "vhs_ctrl_ip_shadowTint", labelFallback: "Facet shadow ink", t: "color", d: "#0b1526" },
    ],
  },
  {
    key: "timeBaseBurstGlitch",
    prefix: "Gw",
    nameKey: "vhs_fx_timebase_glitch",
    nameFallback: "Time-Base Tears & Burst Glitch",
    passOrder: 90,
    defaultEnabled: false,
    controls: [
      { k: "intensity", labelKey: "vhs_ctrl_gw_intensity", labelFallback: "Burst slice intensity", t: "slider", min: 0, max: 1, step: 0.01, d: 0.56 },
      { k: "speed", labelKey: "vhs_ctrl_gw_speed", labelFallback: "Glitch cadence speed", t: "slider", min: 0.2, max: 3.5, step: 0.05, d: 1.25 },
      { k: "melt", labelKey: "vhs_ctrl_gw_melt", labelFallback: "Vertical column melt", t: "slider", min: 0, max: 1, step: 0.01, d: 0.38 },
      { k: "paintDrag", labelKey: "vhs_ctrl_gw_paintDrag", labelFallback: "Wet smear column drag", t: "slider", min: 0, max: 1, step: 0.01, d: 0.24 },
      { k: "ringWave", labelKey: "vhs_ctrl_gw_ringWave", labelFallback: "Refractive ring shockwave", t: "slider", min: 0, max: 1, step: 0.01, d: 0.24 },
      { k: "rollHold", labelKey: "vhs_ctrl_gw_rollHold", labelFallback: "Interlaced vertical roll", t: "slider", min: -1, max: 1, step: 0.01, d: 0 },
      { k: "hueRot", labelKey: "vhs_ctrl_gw_hueRot", labelFallback: "Slice YIQ hue shift", t: "slider", min: 0, max: 1, step: 0.01, d: 0.46 },
      { k: "fringeTint", labelKey: "vhs_ctrl_gw_fringeTint", labelFallback: "Tear fringe accent", t: "color", d: "#39bdff" },
    ],
  },
  {
    key: "camcorderOsdWall",
    prefix: "Co",
    nameKey: "vhs_fx_camcorder_osd",
    nameFallback: "Video Wall, Grade & Camcorder OSD",
    passOrder: 10,
    defaultEnabled: false,
    controls: [
      { k: "tile", labelKey: "vhs_ctrl_co_tile", labelFallback: "Video mixer wall tiles", t: "slider", min: 1, max: 4, step: 1, d: 2 },
      { k: "exposure", labelKey: "vhs_ctrl_co_exposure", labelFallback: "Deck output gain", t: "slider", min: 0.5, max: 2, step: 0.01, d: 1.05 },
      { k: "saturation", labelKey: "vhs_ctrl_co_saturation", labelFallback: "Chroma saturation", t: "slider", min: 0, max: 2, step: 0.01, d: 1.15 },
      { k: "grain", labelKey: "vhs_ctrl_co_grain", labelFallback: "Dual-scale oxide grain", t: "slider", min: 0, max: 0.35, step: 0.01, d: 0.14 },
      { k: "blackLift", labelKey: "vhs_ctrl_co_blackLift", labelFallback: "Cold black pedestal", t: "slider", min: 0, max: 0.2, step: 0.005, d: 0.025 },
      { k: "osd", labelKey: "vhs_ctrl_co_osd", labelFallback: "Optional PLAY > timecode", t: "slider", min: 0, max: 1, step: 0.01, d: 0 },
      { k: "osdTint", labelKey: "vhs_ctrl_co_osdTint", labelFallback: "OSD & pedestal ink", t: "color", d: "#e6fff2" },
    ],
  },
];

export const VHS_PRESETS: readonly VhsPresetDefinition[] = [
  {
    id: "classic-vhs",
    nameKey: "vhs_preset_classic",
    nameFallback: "1994 Broadcast Tape",
    enabled: {
      vhsMagneticTape: true,
      vhsTrackingSync: true,
      crtScanlines: true,
    },
  },
  {
    id: "rf-dropouts",
    nameKey: "vhs_preset_dropouts",
    nameFallback: "RF Dropouts & Camcorder",
    enabled: {
      camcorderOsdWall: true,
      vhsMagneticTape: true,
      vhsFmDropouts: true,
      crtScanlines: true,
    },
    values: {
      camcorderOsdWall: { tile: 1, osd: 0.92, grain: 0.18 },
      vhsFmDropouts: { fmClicks: 0.62, dropouts: 0.52, rfSnow: 0.34, ghostEcho: 0.3 },
    },
  },
  {
    id: "rutt-etra",
    nameKey: "vhs_preset_rutt_etra",
    nameFallback: "Rutt-Etra Telemetry",
    enabled: {
      ruttEtraScan: true,
      crtPhosphorMask: true,
      crtTubeOptics: true,
    },
    values: {
      ruttEtraScan: { deflect: 0.68, lines: 84, overshoot: 0.5, tint: "#39bdff" },
      crtPhosphorMask: { maskType: 3, maskMix: 0.55, beamBloom: 0.5, monoTint: "#52ff9b" },
      crtTubeOptics: { curvature: 0.2, vignette: 0.28, glassGlare: 0.24 },
    },
  },
  {
    id: "prism-oil",
    nameKey: "vhs_preset_prism_oil",
    nameFallback: "Liquid Oil & Hex Prism",
    enabled: {
      colourizerFoil: true,
      isometricPrismDither: true,
      crtScanlines: true,
    },
    values: {
      colourizerFoil: { mode: 1, mix: 0.78, foilFlow: 0.48 },
      isometricPrismDither: { scale: 18, refract: 0.52, ditherMix: 0.42, duotoneMix: 0.28 },
    },
  },
  {
    id: "timebase-burst",
    nameKey: "vhs_preset_burst",
    nameFallback: "Time-Base Burst & Vidicon",
    enabled: {
      vidiconPickup: true,
      timeBaseBurstGlitch: true,
      crtPhosphorMask: true,
      crtTubeOptics: true,
    },
    values: {
      vidiconPickup: { exposure: 1.2, lagTrail: 0.58, outline: 0.42, matteMix: 0.16 },
      timeBaseBurstGlitch: { intensity: 0.62, melt: 0.4, ringWave: 0.3, hueRot: 0.5 },
      crtPhosphorMask: { maskType: 2, maskMix: 0.68, beamBloom: 0.42 },
    },
  },
];

export function createDefaultEnabledEffects(): VhsEnabledMap {
  const out = {} as VhsEnabledMap;
  for (const def of VHS_EFFECT_DEFINITIONS) {
    out[def.key] = def.defaultEnabled;
  }
  return out;
}

export function createDefaultVhsValues(): VhsValuesMap {
  const out = {} as VhsValuesMap;
  for (const def of VHS_EFFECT_DEFINITIONS) {
    const map: VhsEffectValues = {};
    for (const c of def.controls) {
      map[c.k] = c.d;
    }
    out[def.key] = map;
  }
  return out;
}

export function buildPresetState(presetId: string): {
  enabled: VhsEnabledMap;
  values: VhsValuesMap;
} {
  const baseEnabled = createDefaultEnabledEffects();
  const baseValues = createDefaultVhsValues();
  const preset = VHS_PRESETS.find((p) => p.id === presetId);
  if (!preset) {
    return { enabled: baseEnabled, values: baseValues };
  }

  for (const def of VHS_EFFECT_DEFINITIONS) {
    baseEnabled[def.key] = Boolean(preset.enabled[def.key]);
    const patch = preset.values?.[def.key];
    if (patch) {
      for (const [k, v] of Object.entries(patch)) {
        if (v !== undefined) {
          baseValues[def.key][k] = v;
        }
      }
    }
  }
  return { enabled: baseEnabled, values: baseValues };
}

export function getUniformName(prefix: string, controlKey: string): string {
  return `u${prefix}${controlKey.charAt(0).toUpperCase()}${controlKey.slice(1)}`;
}

export function hexToRgbArray(hex: string): [number, number, number] {
  const clean = (hex || "").trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = parseInt(clean[0] + clean[0], 16) / 255;
    const g = parseInt(clean[1] + clean[1], 16) / 255;
    const b = parseInt(clean[2] + clean[2], 16) / 255;
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return [r, g, b];
  }
  return [1, 1, 1];
}

export function sortActiveEffectDefinitions(
  enabled: Partial<Record<VhsEffectKey, boolean>>
): VhsEffectDefinition[] {
  return VHS_EFFECT_DEFINITIONS.filter((def) => Boolean(enabled[def.key])).sort(
    (a, b) => a.passOrder - b.passOrder
  );
}

export function computeImageFitScale(
  canvasWidth: number,
  canvasHeight: number,
  imageWidth: number,
  imageHeight: number,
  fit: "cover" | "contain"
): [number, number] {
  const safeCw = Math.max(1, canvasWidth);
  const safeCh = Math.max(1, canvasHeight);
  const safeIw = Math.max(1, imageWidth);
  const safeIh = Math.max(1, imageHeight);
  const canvasAspect = safeCw / safeCh;
  const imageAspect = safeIw / safeIh;
  const wider = imageAspect > canvasAspect;

  if (fit === "cover") {
    return wider ? [canvasAspect / imageAspect, 1] : [1, imageAspect / canvasAspect];
  }
  return wider ? [1, imageAspect / canvasAspect] : [canvasAspect / imageAspect, 1];
}

export function clampControlNumber(
  value: number,
  control: VhsControlDefinition
): number {
  if (!Number.isFinite(value)) {
    return typeof control.d === "number" ? control.d : 0;
  }
  const min = control.min ?? -Infinity;
  const max = control.max ?? Infinity;
  return Math.min(max, Math.max(min, value));
}

export function computeChessboardLayout(widthPx: number, heightPx: number): ChessLayoutResult {
  const W = Math.max(1, Math.floor(widthPx) || 1);
  const H = Math.max(1, Math.floor(heightPx) || 1);
  if (W < 27) {
    const cols = Math.max(1, Math.floor(W / 9));
    return { s: 9, cols, width: cols * 9, r: W - cols * 9 };
  }

  const cutOk = (s: number, rem: number): boolean => {
    if (rem === 0) return true;
    if (s >= 76) return rem >= 0.25 * s && rem <= 0.75 * s;
    if (s >= 30) return rem >= 0.33 * s && rem <= 0.67 * s;
    if (s >= 16) return rem >= 0.3 * s && rem <= 0.7 * s;
    return rem >= 3 && rem <= s - 3;
  };

  const wide = Math.floor(W / 3);
  const big = Math.min(130, wide) >= 97 && H >= 97;
  const better = (a: number[], b: number[]): boolean => {
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return a[i] > b[i];
    }
    return false;
  };

  let best = 9;
  let bestKey: number[] | null = null;
  const lo = big ? 32 : 9;
  const hi = big ? Math.min(130, wide) : Math.min(96, wide);

  for (let s = lo; s <= hi; s++) {
    const r = W % s;
    const rv = H % s;
    const vOK = cutOk(s, rv);
    const vDist = vOK ? 0 : Math.abs(rv / s - 0.5);
    const key = big
      ? [
          r === 0 ? (s >= 97 ? 5 : s >= 64 ? 4 : 1.6) : r <= 3 ? (s >= 97 ? 3 : s >= 64 ? 2 : 1.4) : s >= 64 ? 1 : 0.5,
          -r,
          r === 0 && rv === 0 ? 1 : 0,
          vOK ? 1 : 0,
          -vDist,
          s >= 112 && s <= 126 ? 1 : 0,
          -Math.abs(s - 119),
        ]
      : [r === 0 ? 1 : 0, -r, vOK ? 1 : 0, -vDist, s];

    if (!bestKey || better(key, bestKey)) {
      best = s;
      bestKey = key;
    }
  }

  const cols = Math.max(1, Math.floor(W / best));
  return { s: best, cols, width: cols * best, r: W - cols * best };
}

export function detectSoftwareWebGL(
  gl: WebGLRenderingContext | WebGL2RenderingContext | null | undefined
): boolean {
  if (!gl) return false;
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const unmasked = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "")
      : "";
    const basic = String(gl.getParameter(gl.RENDERER) || "");
    const renderer = `${unmasked} ${basic}`;
    return /SwiftShader|llvmpipe|softpipe|Software|Microsoft Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}
