"use client";

import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { createPortal } from "react-dom";
import {
  hsvaToHex,
  hsvaToHsla,
  hsvaToRgba,
  rgbaToHsva,
  hslaToHsva,
  type HsvaColor,
} from "@uiw/color-convert";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  CheckCircle2,
  XCircle,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CvPipetteIcon } from "@/components/animated-icons";
import {
  ALL_COLOR_MODES,
  COLOR_DERIVATION_SCHEMES,
  DEFAULT_MODE_LABEL_SWITCH_WIDTHS,
  KV_PRESET_COLORS,
  KV_VAR_N,
  clamp,
  cmykToHsva,
  deriveColorScheme,
  formatContrastValue,
  formatHsva,
  generateKvVariations,
  generatePaletteSwatches,
  getBlendedContrastRatio,
  getWcagGrade,
  hsvaToCmyk,
  hsvaToOklab,
  hsvaToOklch,
  isValidHexInput,
  normalizeHex,
  oklabToHsva,
  oklchToHsva,
  parseColorToHsva,
  resolveFloatingInputLabel,
  type AlphaInputMode,
  type ColorChannelLayout,
  type ColorDerivationScheme,
  type ColorFormat,
  type ColorPickerPreset,
  type EyedropperPlacement,
  type FloatingLabelDisplayMode,
  type ModeLabelSwitchWidths,
  type PaletteSwatch,
} from "./colorPickerUtils";

export type {
  AlphaInputMode,
  ColorChannelLayout,
  ColorDerivationScheme,
  ColorFormat,
  ColorPickerPreset,
  EyedropperPlacement,
  FloatingLabelDisplayMode,
  ModeLabelSwitchWidths,
  PaletteSwatch,
};

// --- Component Props ---

export interface ColorPickerProps {
  value?: string;
  onValueChange?: (val: string) => void;
  isRTL?: boolean;
  showContrast?: boolean;

  // Alpha / Opacity support
  showAlpha?: boolean;
  alpha?: number;
  defaultAlpha?: number;
  onAlphaChange?: (alpha: number) => void;
  alphaLabel?: string;
  alphaInputMode?: AlphaInputMode;
  alphaInputLabel?: string;
  alphaInputLongLabel?: string;
  alphaTrackHeight?: number | string;
  alphaTrackRadius?: number | string;
  alphaTrackBorderWidth?: number;
  alphaTrackBorderColor?: string;
  alphaThumbSize?: number | string;
  alphaThumbRadius?: number | string;
  alphaThumbBorderWidth?: number;
  disableColorWhenZeroAlpha?: boolean;

  // Channel fields, layout & modes
  enabledModes?: Array<ColorFormat>;
  format?: ColorFormat;
  defaultFormat?: ColorFormat;
  onFormatChange?: (format: ColorFormat) => void;
  channelLayout?: ColorChannelLayout;
  singleLineInputs?: boolean;
  cmykTwoRowLayout?: boolean;
  hexInputOnOwnLine?: boolean;
  labelDisplayMode?: FloatingLabelDisplayMode;
  longLabelMinWidth?: number;
  modeLabelSwitchWidths?: ModeLabelSwitchWidths;

  // Mode selector labels
  hexLabel?: string;
  rgbLabel?: string;
  hslLabel?: string;
  hsvLabel?: string;
  oklchLabel?: string;
  oklabLabel?: string;
  cmykLabel?: string;
  modeLabel?: string;

  // Channel input labels (short & optional long variants)
  rLabel?: string;
  rLongLabel?: string;
  gLabel?: string;
  gLongLabel?: string;
  bLabel?: string;
  bLongLabel?: string;
  hLabel?: string;
  hLongLabel?: string;
  sLabel?: string;
  sLongLabel?: string;
  lLabel?: string;
  lLongLabel?: string;
  vLabel?: string;
  vLongLabel?: string;
  okLLabel?: string;
  okLLongLabel?: string;
  okCLabel?: string;
  okCLongLabel?: string;
  okHLabel?: string;
  okHLongLabel?: string;
  okALabel?: string;
  okALongLabel?: string;
  okBLabel?: string;
  okBLongLabel?: string;
  cLabel?: string;
  cLongLabel?: string;
  mLabel?: string;
  mLongLabel?: string;
  yLabel?: string;
  yLongLabel?: string;
  kLabel?: string;
  kLongLabel?: string;

  contrastBgLuminance?: number;
  contrastMode?: "dual" | "single";
  onWhiteLabel?: string;
  onBlackLabel?: string;
  contrastFailLabel?: string;
  contrastAALabel?: string;
  contrastAAALabel?: string;
  contrastChipBg?: string;
  contrastChipBorderColor?: string;
  colorPreviewAreaText?: string;

  // Container styling
  containerBg?: string;
  containerBorderColor?: string;
  containerBorderWidth?: number;
  containerRadius?: string;
  containerPadding?: string;
  containerElementGap?: string;

  // Saturation area
  saturationHeight?: number;
  saturationRadius?: number;
  saturationBorderColor?: string;
  saturationBorderWidth?: number;

  // Saturation THUMB
  saturationThumbWidth?: number | string;
  saturationThumbHeight?: number | string;
  saturationThumbRadius?: number | string;
  saturationThumbBorderStyle?: "solid" | "dashed" | "none";
  saturationThumbBorderWidth?: number;
  saturationThumbBorderColor?: string;
  saturationThumbBgColor?: string;
  saturationThumbBoxShadow?: string;

  // Hue TRACK
  hueTrackHeight?: number | string;
  hueTrackRadius?: number | string;
  hueTrackBorderWidth?: number;
  hueTrackBorderColor?: string;

  // Hue THUMB
  hueThumbSize?: number | string;
  hueThumbRadius?: number | string;
  hueThumbBorderWidth?: number;

  // Hue THUMB states
  hueThumbBgDefault?: string;
  hueThumbBgHover?: string;
  hueThumbBgActive?: string;
  hueThumbBorderDefault?: string;
  hueThumbBorderHover?: string;
  hueThumbBorderActive?: string;

  // Contrast customization
  contrastLabel?: string;
  contrastLabelSize?: string;
  contrastLabelColor?: string;
  contrastLabelWeight?: number;
  contrastValueSize?: string;
  contrastValueColor?: string;
  contrastValueWeight?: number;
  contrastFormat?: "value:1" | "1:value" | "value";
  contrastLabelGap?: string;
  contrastItemGap?: string;
  contrastBadgeGap?: string;
  showContrastAALabel?: boolean;
  showContrastAAALabel?: boolean;
  contrastAreaTopMargin?: string;

  // Input / display field
  inputHeight?: number;
  inputBg?: string;
  inputBorderColor?: string;
  inputBorderWidth?: number;
  inputRadius?: number;
  inputTextColor?: string;
  floatingLabelFocusBorderColor?: string;
  inputFocusRingColor?: string;
  inputErrorOutlineColor?: string;

  // Floating label styling
  floatingLabelBg?: string;
  floatingLabelTextColor?: string;
  floatingLabelActiveTextColor?: string;
  floatingLabelRadius?: number;
  floatingLabelBorderColor?: string;
  floatingLabelBorderWidth?: number;
  floatingLabelMainTextSize?: number;

  // Dropdown / combobox button
  dropdownHeight?: number;
  dropdownBg?: string;
  dropdownBorderColor?: string;
  dropdownBorderWidth?: number;
  dropdownRadius?: number;
  dropdownTextColor?: string;
  dropdownFocusBorderColor?: string;
  dropdownFocusRingColor?: string;
  dropdownChevronColor?: string;

  // Dropdown menu
  dropdownMenuBg?: string;
  dropdownMenuBorderColor?: string;
  dropdownMenuBorderWidth?: number;
  dropdownMenuRadius?: number;
  dropdownMenuTextColor?: string;
  dropdownMenuActiveTextColor?: string;
  dropdownMenuHoverBg?: string;
  dropdownMenuActiveBg?: string;
  modeDropdownWidth?: string;
  modeDropdownFullWidth?: boolean;

  // Preview / letter area
  showLetterTop?: boolean;
  previewBgFallback?: string;
  previewBorderColor?: string;
  previewBorderWidth?: number;
  previewRadius?: number;
  previewFontSize?: number;
  previewFontWeight?: number;
  previewTextColor?: string;
  colorPreviewPosition?: "top" | "contrast" | "none";
  previewWidth?: number | string;
  previewHeight?: number;

  // Badge group customization
  badgeBorderWidth?: number | string;
  badgeBorderRadius?: number | string;
  badgeFontSize?: number | string;
  badgeFontWeight?: number;
  badgeIconSize?: number | string;
  badgePadding?: string;
  badgeIconStrokeWidth?: number;
  badgeBgPass?: string;
  badgeBgFail?: string;
  badgeBorderPass?: string;
  badgeBorderFail?: string;
  badgeTextPass?: string;
  badgeTextFail?: string;

  // Eyedropper action
  showEyedropper?: boolean;
  eyedropperPlacement?: EyedropperPlacement;
  eyedropperOwnLine?: boolean;
  eyedropperEngine?: "magnifier" | "native";
  eyedropperLabel?: string;
  onEyedropperPick?: (hex: string) => void;
  actionButtonBg?: string;
  actionButtonHoverBg?: string;
  actionButtonTextColor?: string;
  actionButtonBorderColor?: string;
  actionButtonRadius?: number | string;

  // Kvish Variation Strip & Presets + Harmonies
  showPalette?: boolean;
  showVariations?: boolean;
  variationCount?: number;
  variationHeight?: number;
  variationRadius?: number;
  variationOutlineColor?: string;
  showPresetColors?: boolean;
  presetColors?: string[];
  presetColorsLabel?: string;
  showHarmonies?: boolean;
  harmoniesLabel?: string;
  paletteMode?: "variations" | "harmonies" | "all";
  paletteLabel?: string;
  paletteLabelColor?: string;
  paletteSwatchHeight?: number | string;
  paletteSwatchRadius?: number | string;
  paletteSwatchBorderColor?: string;
  paletteActiveRingColor?: string;
  paletteGap?: number | string;
  onPaletteSelect?: (hex: string, swatch: PaletteSwatch) => void;

  // Optional Color Derivation (vue-color-wheel harmony schemes, off by default)
  showColorDerivation?: boolean;
  derivationScheme?: ColorDerivationScheme;
  defaultDerivationScheme?: ColorDerivationScheme;
  onDerivationSchemeChange?: (scheme: ColorDerivationScheme) => void;
  colorDerivationLabel?: string;
  derivationSchemeLabels?: Partial<Record<ColorDerivationScheme, string>>;

  // Floating Tip Customization
  showSwatchTooltip?: boolean;
  tooltipBg?: string;
  tooltipBorderColor?: string;
  tooltipTextColor?: string;

  // Customizable Named Preset / Slot Swatches
  presets?: ColorPickerPreset[];
  presetLabel?: string;
  selectedPresetId?: string | null;
  onPresetSelect?: (preset: ColorPickerPreset) => void;
  showPresetNames?: boolean;
  presetColumns?: number;
  presetSwatchHeight?: number | string;
  presetRadius?: number | string;
  presetActiveBorderColor?: string;
  lockWhenPresetLinked?: boolean;

  // Primary "Use Color" Action Button
  onUse?: (colorValue: string, alpha: number) => void;
  useButtonLabel?: string;
  useButtonBg?: string;
  useButtonHoverBg?: string;
  useButtonTextColor?: string;
  useButtonBorderColor?: string;
  useButtonRadius?: number | string;
}

const CHECKERBOARD_CSS =
  "linear-gradient(45deg, rgba(160,160,160,0.22) 25%, transparent 25%), " +
  "linear-gradient(-45deg, rgba(160,160,160,0.22) 25%, transparent 25%), " +
  "linear-gradient(45deg, transparent 75%, rgba(160,160,160,0.22) 75%), " +
  "linear-gradient(-45deg, transparent 75%, rgba(160,160,160,0.22) 75%)";

// --- Interactive DOM + Canvas Magnifier Eyedropper (Kvish cvEyedrop) ---

declare global {
  interface Window {
    __cvEyedropActive?: boolean;
    __cvPtr?: { x: number; y: number };
  }
}

function openDomEyedropper(
  onPick: (hex: string) => void,
  isRTL: boolean
): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.__cvEyedropActive) return;
  window.__cvEyedropActive = true;

  const N = 11;
  const Z = 11;
  const LS = N * Z;
  const half = (N - 1) / 2;
  const OFF = 22;
  const GAP = 8;

  const ov = document.createElement("div");
  ov.setAttribute("data-cv-eyedrop", "1");
  ov.style.cssText =
    "position:fixed;inset:0;z-index:2147483000;cursor:crosshair;touch-action:none;background:transparent;";

  const wrap = document.createElement("div");
  wrap.style.cssText =
    "position:fixed;left:0;top:0;pointer-events:none;display:none;align-items:flex-start;gap:" +
    GAP +
    "px;z-index:2147483001;direction:ltr;flex-direction:" +
    (isRTL ? "row-reverse" : "row") +
    ";";

  const lens = document.createElement("canvas");
  lens.width = LS;
  lens.height = LS;
  lens.style.cssText = `width:${LS}px;height:${LS}px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1.5px #000,0 8px 24px rgba(0,0,0,.55);background:#121212;flex:none;`;

  const chip = document.createElement("div");
  chip.style.cssText =
    "display:flex;align-items:center;gap:7px;min-width:108px;box-sizing:border-box;flex-direction:" +
    (isRTL ? "row-reverse" : "row") +
    ";padding:" +
    (isRTL ? "5px 5px 5px 9px" : "5px 9px 5px 5px") +
    ";margin-top:" +
    (LS / 2 - 18) +
    "px;background:rgba(14,14,14,.95);border:1px solid rgba(255,255,255,.16);border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.5);font:600 12px ui-monospace,SFMono-Regular,Menlo,monospace;color:#fff;letter-spacing:.03em;direction:ltr;";

  const sw = document.createElement("span");
  sw.style.cssText =
    "width:26px;height:26px;border-radius:38%;border:2px solid #fff;box-shadow:0 0 0 1.5px #000;flex:none;box-sizing:border-box;background:#000;";
  const hexEl = document.createElement("span");
  hexEl.textContent = "#------";
  chip.append(sw, hexEl);
  wrap.append(lens, chip);
  ov.appendChild(wrap);

  const scratch = document.createElement("canvas");
  scratch.width = N;
  scratch.height = N;
  const sctx = scratch.getContext("2d", { willReadFrequently: true });
  const px1 = document.createElement("canvas");
  px1.width = 1;
  px1.height = 1;
  const pctx = px1.getContext("2d", { willReadFrequently: true });
  const lctx = lens.getContext("2d");
  if (!sctx || !pctx || !lctx) {
    ov.remove();
    window.__cvEyedropActive = false;
    return;
  }
  lctx.imageSmoothingEnabled = false;

  const hex2 = (v: number) =>
    Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0");
  const colCache = new Map<string, [number, number, number, number] | null>();
  const styleCache = new Map<
    Element,
    { bg: string; op: number; fill: string | null; fo: number }
  >();
  const rectCache = new Map<Element, DOMRect>();

  const toRgba = (str: string | null) => {
    if (!str || str === "transparent" || str === "none") return null;
    const cached = colCache.get(str);
    if (cached !== undefined) return cached;
    let out: [number, number, number, number] | null = null;
    const m = str.match(
      /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/
    );
    if (m) {
      const a =
        m[4] === undefined
          ? 1
          : m[4].endsWith("%")
          ? parseFloat(m[4]) / 100
          : parseFloat(m[4]);
      out = [+m[1], +m[2], +m[3], a];
    } else if (!/^url\(/.test(str) && !/^(currentcolor|inherit)$/i.test(str)) {
      try {
        pctx.clearRect(0, 0, 1, 1);
        pctx.fillStyle = "#010203";
        pctx.fillStyle = str;
        if (pctx.fillStyle !== "#010203") {
          pctx.fillRect(0, 0, 1, 1);
          const d = pctx.getImageData(0, 0, 1, 1).data;
          if (d[3]) out = [d[0], d[1], d[2], d[3] / 255];
        }
      } catch {
        // unsupported syntax
      }
    }
    if (out && !(out[3] > 0)) out = null;
    colCache.set(str, out);
    return out;
  };

  const styleOf = (e: Element) => {
    const st = styleCache.get(e);
    if (st) return st;
    const cs = getComputedStyle(e);
    const op = parseFloat(cs.opacity);
    const created = {
      bg: cs.backgroundColor,
      op: Number.isFinite(op) ? op : 1,
      fill: e instanceof SVGElement ? cs.fill : null,
      fo: parseFloat(cs.fillOpacity),
    };
    styleCache.set(e, created);
    return created;
  };

  const rectOf = (e: Element) => {
    let r = rectCache.get(e);
    if (!r) {
      r = e.getBoundingClientRect();
      rectCache.set(e, r);
    }
    return r;
  };

  const layersOf = (e: Element, x: number, y: number) => {
    const st = styleOf(e);
    const out: Array<[number, number, number, number]> = [];
    const pixelEl =
      e instanceof HTMLCanvasElement ||
      e instanceof HTMLImageElement ||
      e instanceof HTMLVideoElement;
    if (pixelEl) {
      const iw =
        e instanceof HTMLCanvasElement
          ? e.width
          : e instanceof HTMLImageElement
          ? e.naturalWidth
          : e.videoWidth;
      const ih =
        e instanceof HTMLCanvasElement
          ? e.height
          : e instanceof HTMLImageElement
          ? e.naturalHeight
          : e.videoHeight;
      const r = rectOf(e);
      if (iw && ih && r.width && r.height) {
        const px = Math.floor(((x - r.left) * iw) / r.width);
        const py = Math.floor(((y - r.top) * ih) / r.height);
        if (px >= 0 && py >= 0 && px < iw && py < ih) {
          try {
            pctx.clearRect(0, 0, 1, 1);
            pctx.drawImage(e, px, py, 1, 1, 0, 0, 1, 1);
            const d = pctx.getImageData(0, 0, 1, 1).data;
            if (d[3]) out.push([d[0], d[1], d[2], (d[3] / 255) * st.op]);
          } catch {
            // cross-origin pixels unreadable
          }
        }
      }
    } else if (e instanceof SVGElement && !(e instanceof SVGSVGElement)) {
      const f = toRgba(st.fill);
      if (f) {
        out.push([f[0], f[1], f[2], f[3] * (Number.isFinite(st.fo) ? st.fo : 1) * st.op]);
      }
    }
    const bg = toRgba(st.bg);
    if (bg) out.push([bg[0], bg[1], bg[2], bg[3] * st.op]);
    return out;
  };

  const compose = (x: number, y: number): [number, number, number] => {
    let r = 0;
    let g = 0;
    let b = 0;
    let a = 0;
    const els = document.elementsFromPoint(x, y);
    outer: for (const e of els) {
      if (e === ov || ov.contains(e)) continue;
      for (const lay of layersOf(e, x, y)) {
        const la = lay[3] * (1 - a);
        if (la <= 0) continue;
        r += lay[0] * la;
        g += lay[1] * la;
        b += lay[2] * la;
        a += la;
        if (a >= 0.995) break outer;
      }
    }
    const rest = 1 - a;
    return [
      Math.round(r + 255 * rest),
      Math.round(g + 255 * rest),
      Math.round(b + 255 * rest),
    ];
  };

  let mx = -1;
  let my = -1;
  let last: string | null = null;
  let raf = 0;

  const place = (x: number, y: number) => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const w = wrap.offsetWidth || LS + GAP + 108;
    const h = wrap.offsetHeight || LS;
    let ly = y + OFF;
    if (ly + h > H - 4) ly = y - OFF - h;
    let lx: number;
    if (!isRTL) {
      lx = x + OFF;
      if (lx + w > W - 4) lx = x - OFF - w;
    } else {
      lx = x - OFF - w;
      if (lx < 4) lx = x + OFF;
    }
    wrap.style.transform = `translate(${Math.max(4, Math.min(lx, W - w - 4))}px,${Math.max(
      4,
      ly
    )}px)`;
  };

  const render = () => {
    raf = 0;
    if (mx < 0) return;
    styleCache.clear();
    rectCache.clear();
    const img = sctx.createImageData(N, N);
    let center: [number, number, number] = [0, 0, 0];
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const c = compose(mx + i - half, my + j - half);
        const o = (j * N + i) * 4;
        img.data[o] = c[0];
        img.data[o + 1] = c[1];
        img.data[o + 2] = c[2];
        img.data[o + 3] = 255;
        if (i === half && j === half) center = c;
      }
    }
    sctx.putImageData(img, 0, 0);
    lctx.clearRect(0, 0, LS, LS);
    lctx.drawImage(scratch, 0, 0, N, N, 0, 0, LS, LS);
    lctx.strokeStyle = "#000";
    lctx.lineWidth = 3;
    lctx.strokeRect(half * Z, half * Z, Z, Z);
    lctx.strokeStyle = "#fff";
    lctx.lineWidth = 1.5;
    lctx.strokeRect(half * Z + 1, half * Z + 1, Z - 2, Z - 2);
    last = "#" + hex2(center[0]) + hex2(center[1]) + hex2(center[2]);
    sw.style.background = last;
    hexEl.textContent = last.toUpperCase();
  };

  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(render);
  };

  const move = (x: number, y: number) => {
    mx = x;
    my = y;
    wrap.style.display = "flex";
    place(x, y);
    schedule();
  };

  const done = (pick: boolean) => {
    window.removeEventListener("keydown", onKey, true);
    clearInterval(tick);
    if (raf) cancelAnimationFrame(raf);
    ov.remove();
    window.__cvEyedropActive = false;
    if (pick && last) onPick(last.toUpperCase());
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      done(false);
    }
  };

  ov.addEventListener("pointermove", (e) => move(e.clientX, e.clientY));
  ov.addEventListener("pointerdown", (e) => {
    move(e.clientX, e.clientY);
    if (e.pointerType === "mouse") {
      e.preventDefault();
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      render();
      done(true);
    }
  });
  ov.addEventListener("pointerup", (e) => {
    if (e.pointerType !== "mouse") {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      render();
      done(true);
    }
  });
  ov.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    done(false);
  });
  ov.addEventListener(
    "wheel",
    (e) => {
      for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
        if (el === ov || ov.contains(el)) continue;
        const cs = getComputedStyle(el);
        if (
          (/(auto|scroll)/.test(cs.overflowY) &&
            el.scrollHeight > el.clientHeight) ||
          (/(auto|scroll)/.test(cs.overflowX) &&
            el.scrollWidth > el.clientWidth)
        ) {
          el.scrollBy(e.deltaX, e.deltaY);
          break;
        }
      }
      e.preventDefault();
    },
    { passive: false }
  );
  window.addEventListener("keydown", onKey, true);
  const tick = window.setInterval(() => {
    if (mx >= 0) schedule();
  }, 90);
  document.body.appendChild(ov);
  if (window.__cvPtr) move(window.__cvPtr.x, window.__cvPtr.y);
}

// --- Kvish Variation Strip Subcomponent ---

type KvTipArea = "strip" | "swatches" | "harmonies" | "derivation";

const kvTipMotionVariants = {
  enter: { opacity: 0, filter: "blur(10px)", y: 10 },
  center: {
    opacity: 1,
    filter: "blur(0px)",
    y: 0,
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const },
  },
  exit: {
    opacity: 0,
    y: -10,
    filter: "blur(0px)",
    transition: { duration: 0.16, ease: "easeIn" as const },
  },
};

function KvVariationStrip({
  color,
  count = KV_VAR_N,
  height = 30,
  radius = 8,
  outlineColor = "#2a2a2a",
  isRTL,
  onPick,
  onTip,
  offTip,
}: {
  color: string;
  count?: number;
  height?: number;
  radius?: number;
  outlineColor?: string;
  isRTL: boolean;
  onPick: (hex: string) => void;
  onTip: (
    el: HTMLElement,
    hex: string,
    anchor?: HTMLElement | null,
    area?: KvTipArea
  ) => void;
  offTip: () => void;
}) {
  const same = (a: string, b: string) =>
    String(a).toLowerCase() === String(b).toLowerCase();

  const [base, setBase] = useState(color);
  const [swap, setSwap] = useState<{ from: string[]; id: number } | null>(null);
  const [stop, setStop] = useState(-1);

  const hoverRef = useRef(false);
  const focusRef = useRef(false);
  const pickRef = useRef<string | null>(null);
  const swapSeq = useRef(0);
  const shownRef = useRef<string[]>([]);
  const latest = useRef({ color, base });
  const cellRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  latest.current = { color, base };

  useLayoutEffect(() => {
    if (same(color, latest.current.base)) return;
    if (
      (hoverRef.current || focusRef.current) &&
      pickRef.current &&
      same(color, pickRef.current)
    ) {
      return;
    }
    pickRef.current = null;
    setBase(color);
    setStop(-1);
    setSwap(null);
  }, [color]);

  const release = () => {
    if (hoverRef.current || focusRef.current) return;
    const cur = latest.current;
    pickRef.current = null;
    if (same(cur.color, cur.base)) return;
    const still =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setSwap(still ? null : { from: shownRef.current, id: ++swapSeq.current });
    setBase(cur.color);
    setStop(-1);
  };

  useEffect(() => {
    if (!swap) return undefined;
    const id = window.setTimeout(
      () => setSwap((s) => (s === swap ? null : s)),
      600
    );
    return () => window.clearTimeout(id);
  }, [swap]);

  const items = useMemo(
    () => generateKvVariations(base, count),
    [base, count]
  );
  shownRef.current = items;
  const mid = Math.max(
    0,
    items.findIndex((x) => same(x, base))
  );
  const exact = same(items[mid] ?? "", color)
    ? mid
    : items.findIndex((x) => same(x, color));
  const tabAt =
    stop >= 0 && stop < items.length ? stop : exact >= 0 ? exact : mid;

  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const i = cellRefs.current.indexOf(
      document.activeElement as HTMLButtonElement | null
    );
    if (i < 0) return;
    const fwd = isRTL ? "ArrowLeft" : "ArrowRight";
    const back = isRTL ? "ArrowRight" : "ArrowLeft";
    let j = -1;
    if (e.key === fwd || e.key === "ArrowDown") {
      j = Math.min(items.length - 1, i + 1);
    } else if (e.key === back || e.key === "ArrowUp") {
      j = Math.max(0, i - 1);
    } else if (e.key === "Home") {
      j = 0;
    } else if (e.key === "End") {
      j = items.length - 1;
    }
    if (j < 0) return;
    e.preventDefault();
    cellRefs.current[j]?.focus({ preventScroll: true });
  };

  return (
    <div
      ref={wrapRef}
      dir={isRTL ? "rtl" : "ltr"}
      className="kv-var-wrap"
      style={
        {
          "--kv-var-h": `${height}px`,
          "--kv-var-radius": `${radius}px`,
          "--kv-border-2": outlineColor,
          direction: isRTL ? "rtl" : "ltr",
        } as React.CSSProperties
      }
    >
      <div
        className="kv-var"
        role="group"
        aria-label="Color variations"
        onKeyDown={onKey}
        onPointerEnter={() => {
          hoverRef.current = true;
        }}
        onPointerLeave={() => {
          hoverRef.current = false;
          offTip();
          release();
        }}
        onFocus={(e) => {
          focusRef.current = !!(
            e.target.matches && e.target.matches(":focus-visible")
          );
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            focusRef.current = false;
            offTip();
            release();
          }
        }}
      >
        <div className="kv-var__row">
          {items.map((hx, i) => (
            <button
              key={i}
              ref={(el) => {
                cellRefs.current[i] = el;
              }}
              type="button"
              className="kv-var__cell"
              aria-label={hx}
              tabIndex={i === tabAt ? 0 : -1}
              onClick={() => {
                pickRef.current = hx;
                onPick(hx);
              }}
              onPointerEnter={(e) =>
                onTip(e.currentTarget, hx, wrapRef.current, "strip")
              }
              onFocus={(e) => {
                setStop(i);
                onTip(e.currentTarget, hx, wrapRef.current, "strip");
              }}
            >
              <span className="kv-var__ol" aria-hidden="true" />
              <span
                className="kv-var__fill"
                aria-hidden="true"
                style={{
                  background: swap && swap.from[i] ? swap.from[i] : hx,
                }}
              >
                {swap && (
                  <span
                    key={swap.id}
                    className="kv-var__paint"
                    style={{ background: hx }}
                    onAnimationEnd={(e) => {
                      if (e.target === e.currentTarget) {
                        setSwap((s) => (s && s.id === swap.id ? null : s));
                      }
                    }}
                  />
                )}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// --- Floating Hex Tooltip + Kvish Preset Grid + Harmonies ---

function KvPaletteSection({
  color,
  hsva,
  isRTL,
  showVariations,
  variationCount,
  variationHeight,
  variationRadius,
  variationOutlineColor,
  showPresetColors,
  presetColors,
  presetColorsLabel,
  showHarmonies,
  harmoniesLabel,
  showColorDerivation,
  derivationScheme,
  onDerivationSchemeChange,
  colorDerivationLabel,
  derivationSchemeLabels,
  paletteLabel,
  paletteLabelColor,
  paletteSwatchBorderColor,
  paletteSwatchHeight,
  paletteSwatchRadius,
  paletteActiveRingColor,
  paletteGap,
  showSwatchTooltip,
  tooltipBg,
  tooltipBorderColor,
  tooltipTextColor,
  onPickHex,
  onHarmonySelect,
}: {
  color: string;
  hsva: HsvaColor;
  isRTL: boolean;
  showVariations: boolean;
  variationCount: number;
  variationHeight: number;
  variationRadius: number;
  variationOutlineColor: string;
  showPresetColors: boolean;
  presetColors: readonly string[];
  presetColorsLabel?: string;
  showHarmonies: boolean;
  harmoniesLabel: string;
  showColorDerivation: boolean;
  derivationScheme: ColorDerivationScheme;
  onDerivationSchemeChange: (scheme: ColorDerivationScheme) => void;
  colorDerivationLabel: string;
  derivationSchemeLabels?: Partial<Record<ColorDerivationScheme, string>>;
  paletteLabel?: string;
  paletteLabelColor: string;
  paletteSwatchBorderColor: string;
  paletteSwatchHeight: number | string;
  paletteSwatchRadius: number | string;
  paletteActiveRingColor: string;
  paletteGap: number | string;
  showSwatchTooltip: boolean;
  tooltipBg: string;
  tooltipBorderColor: string;
  tooltipTextColor: string;
  onPickHex: (hex: string) => void;
  onHarmonySelect?: (hex: string, swatch: PaletteSwatch) => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const tipTimer = useRef<number>(0);
  const [tip, setTip] = useState<{
    on: boolean;
    hex: string;
    x: number;
    y: number;
    area: KvTipArea;
    seq: number;
  }>({ on: false, hex: "", x: 0, y: 0, area: "strip", seq: 0 });

  useEffect(() => () => window.clearTimeout(tipTimer.current), []);

  const showTip = useCallback(
    (
      el: HTMLElement,
      hex: string,
      anchor?: HTMLElement | null,
      area: KvTipArea = "swatches"
    ) => {
      if (!showSwatchTooltip) return;
      const w = wrapRef.current;
      if (!w || !el) return;
      window.clearTimeout(tipTimer.current);
      const a = w.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      const c = (anchor || el).getBoundingClientRect();
      const x = Math.max(
        36,
        Math.min(Math.max(36, a.width - 36), b.left - a.left + b.width / 2)
      );
      const y = c.top - a.top;
      setTip((p) => {
        const same = p.on && p.area === area;
        return {
          on: true,
          hex,
          x,
          y,
          area,
          seq: same ? p.seq : p.seq + 1,
        };
      });
    },
    [showSwatchTooltip]
  );

  const hideTip = useCallback(() => {
    window.clearTimeout(tipTimer.current);
    tipTimer.current = window.setTimeout(
      () => setTip((p) => (p.on ? { ...p, on: false } : p)),
      70
    );
  }, []);

  const harmonies = useMemo(
    () => (showHarmonies ? generatePaletteSwatches(hsva, "harmonies") : []),
    [hsva, showHarmonies]
  );

  const derivedSwatches = useMemo(
    () => (showColorDerivation ? deriveColorScheme(hsva, derivationScheme) : []),
    [hsva, showColorDerivation, derivationScheme]
  );

  return (
    <div
      className="flex flex-col gap-1.5"
      dir={isRTL ? "rtl" : "ltr"}
      style={{ direction: isRTL ? "rtl" : "ltr" }}
    >
      {paletteLabel && (
        <span
          className="text-xs font-medium"
          style={{ color: paletteLabelColor }}
        >
          {paletteLabel}
        </span>
      )}
      <div
        ref={wrapRef}
        dir={isRTL ? "rtl" : "ltr"}
        className="kv-pal"
        style={
          {
            direction: isRTL ? "rtl" : "ltr",
            "--kv-border-2": variationOutlineColor,
          } as React.CSSProperties
        }
      >
        {showVariations && (
          <KvVariationStrip
            color={color}
            count={variationCount}
            height={variationHeight}
            radius={variationRadius}
            outlineColor={variationOutlineColor}
            isRTL={isRTL}
            onPick={onPickHex}
            onTip={showTip}
            offTip={hideTip}
          />
        )}

        {showPresetColors && presetColors.length > 0 && (
          <div
            className="kv-pal__grid"
            role="group"
            aria-label={presetColorsLabel || "Preset colors"}
            style={{
              marginTop: showVariations ? "var(--kv-pal-gap, 12px)" : 0,
            }}
          >
            {presetColors.map((rawHex) => {
              const hx = normalizeHex(rawHex);
              const isSelected = hx === normalizeHex(color);
              return (
                <button
                  key={hx}
                  type="button"
                  className="kv-sw kv-pal__sw"
                  style={{
                    background: hx,
                    borderColor: isSelected
                      ? paletteActiveRingColor
                      : paletteSwatchBorderColor,
                    boxShadow: isSelected
                      ? `0 0 0 1px ${paletteActiveRingColor}`
                      : undefined,
                  }}
                  aria-label={`Preset ${hx}`}
                  onClick={() => onPickHex(hx)}
                  onPointerEnter={(e) =>
                    showTip(e.currentTarget, hx, undefined, "swatches")
                  }
                  onPointerLeave={hideTip}
                  onFocus={(e) =>
                    showTip(e.currentTarget, hx, undefined, "swatches")
                  }
                  onBlur={hideTip}
                />
              );
            })}
          </div>
        )}

        {harmonies.length > 0 && (
          <div
            className="flex flex-col gap-1.5"
            data-testid="color-harmonies-section"
            style={{
              marginTop: showVariations || showPresetColors ? "10px" : 0,
            }}
          >
            {harmoniesLabel && (
              <span
                className="text-[11px] font-medium"
                style={{ color: paletteLabelColor }}
              >
                {harmoniesLabel}
              </span>
            )}
            <div
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${harmonies.length}, minmax(0, 1fr))`,
                gap: paletteGap,
              }}
            >
              {harmonies.map((swatch) => {
                const isActiveSwatch = swatch.hex === normalizeHex(color);
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    aria-label={`${swatch.label}: ${swatch.hex}`}
                    onClick={() => {
                      onPickHex(swatch.hex);
                      onHarmonySelect?.(swatch.hex, swatch);
                    }}
                    onPointerEnter={(e) =>
                      showTip(e.currentTarget, swatch.hex, undefined, "harmonies")
                    }
                    onPointerLeave={hideTip}
                    onFocus={(e) =>
                      showTip(e.currentTarget, swatch.hex, undefined, "harmonies")
                    }
                    onBlur={hideTip}
                    className="w-full transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    style={{
                      height: paletteSwatchHeight,
                      backgroundColor: swatch.hex,
                      borderRadius: paletteSwatchRadius,
                      border: isActiveSwatch
                        ? `2px solid ${paletteActiveRingColor}`
                        : `1px solid ${paletteSwatchBorderColor}`,
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {showColorDerivation && derivedSwatches.length > 0 && (
          <div
            className="flex flex-col gap-2 pt-1"
            data-testid="color-derivation-section"
          >
            <span
              className="text-[11px] font-medium"
              style={{ color: paletteLabelColor }}
            >
              {colorDerivationLabel}
            </span>
            <div
              className="flex flex-wrap items-center gap-1"
              role="tablist"
              aria-label={colorDerivationLabel}
            >
              {COLOR_DERIVATION_SCHEMES.map((item) => {
                const active = item.id === derivationScheme;
                const text = derivationSchemeLabels?.[item.id] ?? item.label;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onDerivationSchemeChange(item.id)}
                    className="rounded-md border px-2 py-0.5 font-mono text-[10px] leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    style={{
                      backgroundColor: active
                        ? paletteActiveRingColor
                        : "transparent",
                      borderColor: active
                        ? paletteActiveRingColor
                        : paletteSwatchBorderColor,
                      color: active ? "#050505" : paletteLabelColor,
                      fontWeight: active ? 600 : 500,
                    }}
                  >
                    {text}
                  </button>
                );
              })}
            </div>
            <div
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${derivedSwatches.length}, minmax(0, 1fr))`,
                gap: paletteGap,
              }}
            >
              {derivedSwatches.map((swatch) => {
                const isActiveSwatch = swatch.hex === normalizeHex(color);
                return (
                  <button
                    key={`${derivationScheme}-${swatch.id}`}
                    type="button"
                    aria-label={`${swatch.label}: ${swatch.hex}`}
                    onClick={() => {
                      onPickHex(swatch.hex);
                      onHarmonySelect?.(swatch.hex, swatch);
                    }}
                    onPointerEnter={(e) =>
                      showTip(
                        e.currentTarget,
                        swatch.hex,
                        undefined,
                        "derivation"
                      )
                    }
                    onPointerLeave={hideTip}
                    onFocus={(e) =>
                      showTip(
                        e.currentTarget,
                        swatch.hex,
                        undefined,
                        "derivation"
                      )
                    }
                    onBlur={hideTip}
                    className="w-full transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    style={{
                      height: paletteSwatchHeight,
                      backgroundColor: swatch.hex,
                      borderRadius: paletteSwatchRadius,
                      border: isActiveSwatch
                        ? `2px solid ${paletteActiveRingColor}`
                        : `1px solid ${paletteSwatchBorderColor}`,
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {showSwatchTooltip && (
          <AnimatePresence>
            {tip.on && (
              <div
                key={tip.seq}
                className="kv-tip"
                style={{ left: tip.x, top: tip.y }}
                aria-hidden="true"
              >
                <motion.div
                  variants={kvTipMotionVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="kv-tip__card"
                  style={{
                    background: tooltipBg,
                    borderColor: tooltipBorderColor,
                    color: tooltipTextColor,
                    willChange: "opacity, transform, filter",
                  }}
                >
                  {tip.hex.toUpperCase()}
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

// --- Dual Contrast Readings (KvContrastReadings) ---

function KvContrastReadings({
  color,
  alpha,
  isRTL,
  previewText,
  contrastLabel,
  onWhiteLabel,
  onBlackLabel,
  contrastFormat,
  contrastLabelColor,
  contrastValueColor,
  contrastChipBg,
  contrastChipBorderColor,
  badgeBgPass,
  badgeBgFail,
  badgeBorderPass,
  badgeBorderFail,
  badgeTextPass,
  badgeTextFail,
  contrastAALabel,
  contrastAAALabel,
  contrastFailLabel,
}: {
  color: string;
  alpha: number;
  isRTL: boolean;
  previewText: string;
  contrastLabel: string;
  onWhiteLabel: string;
  onBlackLabel: string;
  contrastFormat: "value:1" | "1:value" | "value";
  contrastLabelColor: string;
  contrastValueColor: string;
  contrastChipBg: string;
  contrastChipBorderColor: string;
  badgeBgPass: string;
  badgeBgFail: string;
  badgeBorderPass: string;
  badgeBorderFail: string;
  badgeTextPass: string;
  badgeTextFail: string;
  contrastAALabel: string;
  contrastAAALabel: string;
  contrastFailLabel: string;
}) {
  const rWhite = getBlendedContrastRatio(color, 1, alpha);
  const rBlack = getBlendedContrastRatio(color, 0, alpha);
  const rows = [
    { bg: "#ffffff", label: onWhiteLabel, r: rWhite },
    { bg: "#000000", label: onBlackLabel, r: rBlack },
  ];

  return (
    <div
      className="flex flex-col gap-1.5"
      role="group"
      aria-label={contrastLabel}
      dir={isRTL ? "rtl" : "ltr"}
      style={{ direction: isRTL ? "rtl" : "ltr" }}
    >
      <span
        className="text-xs font-medium"
        style={{ color: contrastLabelColor }}
      >
        {contrastLabel}
      </span>
      <div className="kv-cr">
        {rows.map((x, idx) => {
          const grade = getWcagGrade(x.r);
          const pass = grade !== "XX";
          const gradeLabel =
            grade === "AAA"
              ? contrastAAALabel
              : grade === "AA"
              ? contrastAALabel
              : contrastFailLabel;
          return (
            <div
              key={idx}
              className="kv-cr__chip"
              title={`${contrastLabel}: ${x.label} ${formatContrastValue(
                x.r,
                contrastFormat
              )}`}
              style={{
                background: contrastChipBg,
                borderColor: contrastChipBorderColor,
              }}
            >
              <span
                className="kv-sw kv-cr__tile relative overflow-hidden"
                style={{
                  background: x.bg,
                  borderColor: contrastChipBorderColor,
                }}
                aria-hidden="true"
              >
                <span
                  className="absolute inset-0 flex items-center justify-center font-bold"
                  style={{
                    color,
                    opacity: alpha,
                  }}
                >
                  {previewText}
                </span>
              </span>
              <span className="flex flex-col min-w-0 gap-0.5 flex-1">
                <span
                  className="text-[10px] leading-tight break-words"
                  style={{ color: contrastLabelColor }}
                >
                  {x.label}
                </span>
                <span className="flex items-center flex-wrap gap-x-2 gap-y-1">
                  <span
                    dir="ltr"
                    className="text-[11px] font-mono font-bold tabular-nums"
                    style={{ color: contrastValueColor, unicodeBidi: "isolate" }}
                  >
                    {formatContrastValue(x.r, contrastFormat)}
                  </span>
                  <span
                    className="inline-flex items-center gap-0.5 text-[9px] font-bold leading-none px-1.5 py-0.5 rounded border"
                    style={{
                      backgroundColor: pass ? badgeBgPass : badgeBgFail,
                      borderColor: pass ? badgeBorderPass : badgeBorderFail,
                      color: pass ? badgeTextPass : badgeTextFail,
                    }}
                  >
                    {pass ? (
                      <CheckCircle2 size={9} strokeWidth={2.25} />
                    ) : (
                      <XCircle size={9} strokeWidth={2.25} />
                    )}
                    <span>{gradeLabel}</span>
                  </span>
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- Main Component ---

export default function ColorPicker({
  value = "#00A2FA",
  onValueChange,
  isRTL = false,
  showContrast = true,

  // Alpha
  showAlpha,
  alpha,
  defaultAlpha = 1,
  onAlphaChange,
  alphaLabel = "Opacity",
  alphaInputMode = "slider",
  alphaInputLabel = "A",
  alphaInputLongLabel = "Alpha",
  alphaTrackHeight,
  alphaTrackRadius,
  alphaTrackBorderWidth,
  alphaTrackBorderColor,
  alphaThumbSize,
  alphaThumbRadius,
  alphaThumbBorderWidth,
  disableColorWhenZeroAlpha = false,

  colorPreviewAreaText = "A",
  enabledModes = [...ALL_COLOR_MODES],
  format: controlledFormat,
  defaultFormat = "hex",
  onFormatChange,
  channelLayout = "auto",
  singleLineInputs = false,
  cmykTwoRowLayout = true,
  hexInputOnOwnLine = true,
  labelDisplayMode = "auto",
  longLabelMinWidth = 112,
  modeLabelSwitchWidths,
  contrastBgLuminance,
  contrastMode,
  onWhiteLabel = "On white",
  onBlackLabel = "On black",
  contrastFailLabel = "XX",
  contrastAALabel = "AA",
  contrastAAALabel = "AAA",
  contrastChipBg,
  contrastChipBorderColor,

  hexLabel = "HEX",
  rgbLabel = "RGB",
  hslLabel = "HSL",
  hsvLabel = "HSV",
  oklchLabel = "OKLCH",
  oklabLabel = "OKLAB",
  cmykLabel = "CMYK",
  modeLabel = "Mode",
  contrastLabel = "Contrast",
  rLabel = "R",
  rLongLabel,
  gLabel = "G",
  gLongLabel,
  bLabel = "B",
  bLongLabel,
  hLabel = "H",
  hLongLabel,
  sLabel = "S",
  sLongLabel,
  lLabel = "L",
  lLongLabel,
  vLabel = "V",
  vLongLabel,
  okLLabel = "L%",
  okLLongLabel,
  okCLabel = "C",
  okCLongLabel,
  okHLabel = "H",
  okHLongLabel,
  okALabel = "a",
  okALongLabel,
  okBLabel = "b",
  okBLongLabel,
  cLabel = "C",
  cLongLabel,
  mLabel = "M",
  mLongLabel,
  yLabel = "Y",
  yLongLabel,
  kLabel = "K",
  kLongLabel,

  // Container (equal-channel neutral obsidian blacks by default)
  containerBg = "#0c0c0c",
  containerBorderColor = "#242424",
  containerBorderWidth = 1,
  containerRadius = "14px",
  containerPadding = "16px",
  containerElementGap = "14px",

  // Saturation
  saturationHeight = 140,
  saturationRadius = 8,
  saturationBorderColor = "#2a2a2a",
  saturationBorderWidth = 1,

  // Saturation thumb (matches Kvish 16x16 circle defaults, all customizable)
  saturationThumbWidth = 16,
  saturationThumbHeight = 16,
  saturationThumbRadius = 50,
  saturationThumbBorderStyle = "solid",
  saturationThumbBorderWidth = 2,
  saturationThumbBorderColor = "#ffffff",
  saturationThumbBgColor = "transparent",
  saturationThumbBoxShadow = "0 0 0 1px rgba(0, 0, 0, 0.5), 0 1px 5px 1px rgba(0, 0, 0, 0.45)",

  // Hue TRACK
  hueTrackHeight = 11,
  hueTrackRadius = "8px",
  hueTrackBorderWidth = 1,
  hueTrackBorderColor = "rgba(255,255,255,0.12)",

  // Hue THUMB
  hueThumbSize = 17,
  hueThumbRadius = "50%",
  hueThumbBorderWidth = 3,

  // Hue THUMB states
  hueThumbBgDefault = "#f0f0f0",
  hueThumbBgHover = "#e5e5e5",
  hueThumbBgActive = "#ffffff",
  hueThumbBorderDefault = "#e5e5e5",
  hueThumbBorderHover = "#f5f5f5",
  hueThumbBorderActive = "#ffffff",

  // Badges
  badgeBorderWidth = 1,
  badgeBorderRadius = "50px",
  badgeFontSize = "10px",
  badgeFontWeight = 600,
  badgeIconSize = 10,
  badgePadding = "0.25rem 0.5rem",
  badgeIconStrokeWidth = 2.25,
  badgeBgPass = "rgba(0, 162, 250, 0.14)",
  badgeBgFail = "rgba(38, 38, 38, 0.45)",
  badgeBorderPass = "rgba(0, 162, 250, 0.48)",
  badgeBorderFail = "#303030",
  badgeTextPass = "#39bdff",
  badgeTextFail = "#8c8c8c",

  // Contrast
  contrastLabelSize = "12px",
  contrastLabelColor = "#9a9a9a",
  contrastLabelWeight = 600,
  contrastValueSize = "14px",
  contrastValueColor = "#f5f5f5",
  contrastValueWeight = 500,
  contrastFormat = "value:1",
  contrastLabelGap = "0.125rem",
  contrastItemGap = "14px",
  contrastBadgeGap = "8px",
  showContrastAALabel = true,
  showContrastAAALabel = true,
  contrastAreaTopMargin = "0px",

  // Inputs
  inputHeight = 44,
  inputBg = "#090909",
  inputBorderColor = "#2a2a2a",
  inputBorderWidth = 1,
  inputRadius = 8,
  inputTextColor = "#f5f5f5",
  floatingLabelFocusBorderColor = "#00A2FA",
  inputErrorOutlineColor = "#ff3b5c",

  // Floating labels
  floatingLabelBg,
  floatingLabelTextColor = "#9a9a9a",
  floatingLabelActiveTextColor = "#ffffff",
  floatingLabelRadius = 4,
  floatingLabelBorderColor,
  floatingLabelBorderWidth = 0,
  floatingLabelMainTextSize = 13,

  // Dropdown
  dropdownHeight = 44,
  dropdownBg,
  dropdownBorderColor,
  dropdownBorderWidth,
  dropdownRadius,
  dropdownTextColor,
  dropdownFocusBorderColor,
  dropdownChevronColor = "#9a9a9a",

  // Dropdown menu (matches Kvish KvModeSelect portal menu)
  dropdownMenuBg = "rgba(9, 9, 9, 0.98)",
  dropdownMenuBorderColor = "#2a2a2a",
  dropdownMenuBorderWidth = 1,
  dropdownMenuRadius = 8,
  dropdownMenuTextColor = "#d4d4d4",
  dropdownMenuActiveTextColor = "#000000",
  dropdownMenuHoverBg = "rgba(255, 255, 255, 0.10)",
  dropdownMenuActiveBg = "#00A2FA",
  modeDropdownWidth = "118px",
  modeDropdownFullWidth = false,

  // Preview area
  previewBgFallback = "#090909",
  previewBorderColor = "rgba(255,255,255,0.16)",
  previewBorderWidth = 1,
  previewRadius = 8,
  previewFontSize = 18,
  previewFontWeight = 600,
  previewTextColor,

  colorPreviewPosition = "contrast",
  previewWidth = 44,
  previewHeight = inputHeight,

  // Action: Eyedropper
  showEyedropper = true,
  eyedropperPlacement = "auto",
  eyedropperOwnLine = false,
  eyedropperEngine = "magnifier",
  eyedropperLabel = "Pick color",
  onEyedropperPick,
  actionButtonBg,
  actionButtonHoverBg,
  actionButtonTextColor,
  actionButtonBorderColor,
  actionButtonRadius,

  // Kvish Variations + Presets + Harmonies + Optional Derivation
  showPalette = true,
  showVariations,
  variationCount = KV_VAR_N,
  variationHeight = 30,
  variationRadius = 8,
  variationOutlineColor,
  showPresetColors,
  presetColors = [...KV_PRESET_COLORS],
  presetColorsLabel,
  showHarmonies,
  harmoniesLabel = "Harmonies",
  paletteMode = "variations",
  paletteLabel,
  paletteLabelColor,
  paletteSwatchHeight = 24,
  paletteSwatchRadius = 8,
  paletteSwatchBorderColor,
  paletteActiveRingColor,
  paletteGap = 6,
  onPaletteSelect,

  showColorDerivation = false,
  derivationScheme,
  defaultDerivationScheme = "complementary",
  onDerivationSchemeChange,
  colorDerivationLabel = "Color derivation",
  derivationSchemeLabels,

  // Tooltip
  showSwatchTooltip = true,
  tooltipBg = "#151515",
  tooltipBorderColor = "#2a2a2a",
  tooltipTextColor = "#ffffff",

  // Named Slot / Brand Presets
  presets,
  presetLabel = "Presets",
  selectedPresetId,
  onPresetSelect,
  showPresetNames = true,
  presetColumns = 4,
  presetSwatchHeight = 28,
  presetRadius = 8,
  presetActiveBorderColor,
  lockWhenPresetLinked = false,

  // Primary "Use Color" Action Button
  onUse,
  useButtonLabel = "Use Color",
  useButtonBg,
  useButtonHoverBg,
  useButtonTextColor,
  useButtonBorderColor,
  useButtonRadius,
}: ColorPickerProps) {
  const normalizedModes = enabledModes.length ? enabledModes : ["hex"];
  const initialFormat = normalizedModes.includes(defaultFormat)
    ? defaultFormat
    : normalizedModes[0];

  const [hsva, setHsva] = useState<HsvaColor>(() => parseColorToHsva(value));
  const [internalFormat, setInternalFormat] = useState<ColorFormat>(initialFormat);
  const format: ColorFormat =
    controlledFormat && normalizedModes.includes(controlledFormat)
      ? controlledFormat
      : normalizedModes.includes(internalFormat)
      ? internalFormat
      : normalizedModes[0];
  const handleFormatChange = useCallback(
    (nextFormat: ColorFormat) => {
      if (controlledFormat === undefined) {
        setInternalFormat(nextFormat);
      }
      onFormatChange?.(nextFormat);
    },
    [controlledFormat, onFormatChange]
  );
  const [internalAlpha, setInternalAlpha] = useState<number>(() =>
    clamp(defaultAlpha, 0, 1)
  );
  const [internalDerivationScheme, setInternalDerivationScheme] =
    useState<ColorDerivationScheme>(defaultDerivationScheme);
  const resolvedDerivationScheme = derivationScheme ?? internalDerivationScheme;
  const handleDerivationSchemeChange = useCallback(
    (nextScheme: ColorDerivationScheme) => {
      if (derivationScheme === undefined) {
        setInternalDerivationScheme(nextScheme);
      }
      onDerivationSchemeChange?.(nextScheme);
    },
    [derivationScheme, onDerivationSchemeChange]
  );

  const [hexInput, setHexInput] = useState(() =>
    isValidHexInput(value)
      ? normalizeHex(value)
      : hsvaToHex(parseColorToHsva(value)).toUpperCase()
  );
  const [hexIsFocused, setHexIsFocused] = useState(false);
  const [hexError, setHexError] = useState(false);

  const [rgbInputs, setRgbInputs] = useState({ r: "0", g: "0", b: "0" });
  const [rgbIsFocused, setRgbIsFocused] = useState<string | null>(null);
  const [rgbErrors, setRgbErrors] = useState({ r: false, g: false, b: false });

  const [hslInputs, setHslInputs] = useState({ h: "0", s: "0", l: "0" });
  const [hslIsFocused, setHslIsFocused] = useState<string | null>(null);
  const [hslErrors, setHslErrors] = useState({ h: false, s: false, l: false });

  const [hsvInputs, setHsvInputs] = useState({ h: "0", s: "0", v: "0" });
  const [hsvIsFocused, setHsvIsFocused] = useState<string | null>(null);
  const [hsvErrors, setHsvErrors] = useState({ h: false, s: false, v: false });

  const [oklchInputs, setOklchInputs] = useState({ l: "0", c: "0", h: "0" });
  const [oklchIsFocused, setOklchIsFocused] = useState<string | null>(null);
  const [oklchErrors, setOklchErrors] = useState({
    l: false,
    c: false,
    h: false,
  });

  const [oklabInputs, setOklabInputs] = useState({ l: "0", a: "0", b: "0" });
  const [oklabIsFocused, setOklabIsFocused] = useState<string | null>(null);
  const [oklabErrors, setOklabErrors] = useState({
    l: false,
    a: false,
    b: false,
  });

  const [cmykInputs, setCmykInputs] = useState({
    c: "0",
    m: "0",
    y: "0",
    k: "0",
  });
  const [cmykIsFocused, setCmykIsFocused] = useState<string | null>(null);
  const [cmykErrors, setCmykErrors] = useState({
    c: false,
    m: false,
    y: false,
    k: false,
  });

  const rootRef = useRef<HTMLDivElement>(null);
  const [pickerWidth, setPickerWidth] = useState<number>(0);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const next = el.offsetWidth;
      if (next > 0) setPickerWidth(next);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const satContainerRef = useRef<HTMLDivElement>(null);
  const satDraggingRef = useRef(false);
  const lastHueRef = useRef(hsva.h);
  const lastSatRef = useRef(hsva.s);

  const resolvedShowAlpha =
    showAlpha !== undefined
      ? showAlpha
      : typeof onAlphaChange === "function" || alpha !== undefined;
  const resolvedAlpha = clamp(alpha !== undefined ? alpha : internalAlpha, 0, 1);

  const [alphaInput, setAlphaInput] = useState(() =>
    String(Math.round(resolvedAlpha * 100))
  );
  const [alphaIsFocused, setAlphaIsFocused] = useState(false);
  const [alphaError, setAlphaError] = useState(false);

  useEffect(() => {
    if (!alphaIsFocused) {
      setAlphaInput(String(Math.round(resolvedAlpha * 100)));
      setAlphaError(false);
    }
  }, [resolvedAlpha, alphaIsFocused]);

  const resolvedContrastMode: "dual" | "single" =
    contrastMode ?? (contrastBgLuminance !== undefined ? "single" : "dual");
  const resolvedBgLuminance = contrastBgLuminance ?? 0;

  // Computed style defaults inheriting neutral obsidian / caller theme tokens
  const resolvedDropdownBg = dropdownBg ?? inputBg;
  const resolvedDropdownBorderColor = dropdownBorderColor ?? inputBorderColor;
  const resolvedDropdownBorderWidth = dropdownBorderWidth ?? inputBorderWidth;
  const resolvedDropdownRadius = dropdownRadius ?? inputRadius;
  const resolvedDropdownTextColor = dropdownTextColor ?? inputTextColor;
  const resolvedDropdownFocusBorderColor =
    dropdownFocusBorderColor ?? floatingLabelFocusBorderColor;
  const resolvedFloatingLabelBg = floatingLabelBg ?? containerBg;

  const resolvedActionBg = actionButtonBg ?? inputBg;
  const resolvedActionHoverBg = actionButtonHoverBg ?? dropdownMenuHoverBg;
  const resolvedActionText = actionButtonTextColor ?? inputTextColor;
  const resolvedActionBorder = actionButtonBorderColor ?? inputBorderColor;
  const resolvedActionRadius = actionButtonRadius ?? inputRadius;

  const resolvedPaletteLabelColor =
    paletteLabelColor ?? floatingLabelTextColor;
  const resolvedPaletteBorder = paletteSwatchBorderColor ?? inputBorderColor;
  const resolvedPaletteRing =
    paletteActiveRingColor ?? floatingLabelFocusBorderColor;
  const resolvedVariationOutline =
    variationOutlineColor ?? paletteSwatchBorderColor ?? inputBorderColor;

  const resolvedContrastChipBg = contrastChipBg ?? inputBg;
  const resolvedContrastChipBorder =
    contrastChipBorderColor ?? inputBorderColor;

  const linkedPreset = useMemo(() => {
    if (!presets || !selectedPresetId) return null;
    return presets.find((p) => p.id === selectedPresetId) ?? null;
  }, [presets, selectedPresetId]);

  const effectiveHex = useMemo(() => {
    if (linkedPreset && isValidHexInput(linkedPreset.hex)) {
      return normalizeHex(linkedPreset.hex);
    }
    return hsvaToHex(hsva).toUpperCase();
  }, [hsva, linkedPreset]);

  // External value sync (preserving hue/sat on black/white)
  useEffect(() => {
    const src = linkedPreset ? linkedPreset.hex : value;
    const next = parseColorToHsva(src, lastHueRef.current, lastSatRef.current);
    lastHueRef.current = next.h;
    lastSatRef.current = next.s;
    setHsva(next);
    if (!hexIsFocused) {
      setHexInput(hsvaToHex(next).toUpperCase());
      setHexError(false);
    }
  }, [value, linkedPreset, hexIsFocused]);

  // All multi-format channel inputs sync
  useEffect(() => {
    if (!rgbIsFocused) {
      const { r, g, b } = hsvaToRgba(hsva);
      setRgbInputs({
        r: Math.round(r).toString(),
        g: Math.round(g).toString(),
        b: Math.round(b).toString(),
      });
      setRgbErrors({ r: false, g: false, b: false });
    }
    if (!hslIsFocused) {
      const { h, s, l } = hsvaToHsla(hsva);
      setHslInputs({
        h: Math.round(h).toString(),
        s: Math.round(s).toString(),
        l: Math.round(l).toString(),
      });
      setHslErrors({ h: false, s: false, l: false });
    }
    if (!hsvIsFocused) {
      setHsvInputs({
        h: Math.round(hsva.h).toString(),
        s: Math.round(hsva.s).toString(),
        v: Math.round(hsva.v).toString(),
      });
      setHsvErrors({ h: false, s: false, v: false });
    }
    if (!oklchIsFocused) {
      const { lPct, c, h } = hsvaToOklch(hsva);
      setOklchInputs({
        l: lPct.toFixed(1),
        c: c.toFixed(3),
        h: Math.round(h).toString(),
      });
      setOklchErrors({ l: false, c: false, h: false });
    }
    if (!oklabIsFocused) {
      const { lPct, a, b } = hsvaToOklab(hsva);
      setOklabInputs({
        l: lPct.toFixed(1),
        a: a.toFixed(3),
        b: b.toFixed(3),
      });
      setOklabErrors({ l: false, a: false, b: false });
    }
    if (!cmykIsFocused) {
      const { c, m, y, k } = hsvaToCmyk(hsva);
      setCmykInputs({
        c: Math.round(c).toString(),
        m: Math.round(m).toString(),
        y: Math.round(y).toString(),
        k: Math.round(k).toString(),
      });
      setCmykErrors({ c: false, m: false, y: false, k: false });
    }
  }, [
    hsva,
    format,
    rgbIsFocused,
    hslIsFocused,
    hsvIsFocused,
    oklchIsFocused,
    oklabIsFocused,
    cmykIsFocused,
  ]);

  const parseNumericChannel = (
    raw: string,
    min: number,
    max: number,
    allowPartialDecimal = false
  ) => {
    const trimmed = raw.trim();
    if (!trimmed.length) return { value: 0, isValid: false };
    if (allowPartialDecimal && (trimmed === "-" || trimmed.endsWith("."))) {
      return { value: 0, isValid: false };
    }
    const n = Number(trimmed);
    if (Number.isNaN(n) || !Number.isFinite(n)) {
      return { value: 0, isValid: false };
    }
    if (n < min || n > max) {
      return { value: clamp(n, min, max), isValid: false };
    }
    return { value: n, isValid: true };
  };

  const triggerChange = useCallback(
    (next: HsvaColor, source: "hex" | "external" = "external") => {
      lastHueRef.current = next.h;
      lastSatRef.current = next.s;
      setHsva(next);
      if (source !== "hex") {
        setHexInput(hsvaToHex(next).toUpperCase());
        setHexError(false);
      }
      const out = formatHsva(next, format);
      onValueChange?.(out);
    },
    [format, onValueChange]
  );

  // HEX handlers
  const handleHexChange = (val: string) => {
    if (val.length > 7) return;
    setHexInput(val);
    const trimmed = val.trim();
    if (!trimmed) {
      setHexError(false);
      return;
    }
    if (isValidHexInput(trimmed)) {
      setHexError(false);
      const normalized = normalizeHex(trimmed);
      const parsed = parseColorToHsva(
        normalized,
        lastHueRef.current,
        lastSatRef.current
      );
      triggerChange(parsed, "hex");
    } else {
      setHexError(true);
    }
  };

  const handleHexBlur = () => {
    setHexIsFocused(false);
    if (!isValidHexInput(hexInput)) {
      setHexInput(effectiveHex);
      setHexError(false);
    } else {
      setHexInput(normalizeHex(hexInput));
    }
  };

  // RGB handlers
  const handleRgbChannelChange = (channel: "r" | "g" | "b", raw: string) => {
    if (raw.length > 3) return;
    const next = { ...rgbInputs, [channel]: raw };
    setRgbInputs(next);
    const parsed = parseNumericChannel(raw, 0, 255);
    setRgbErrors((prev) => ({ ...prev, [channel]: !parsed.isValid }));
    if (
      parseNumericChannel(next.r, 0, 255).isValid &&
      parseNumericChannel(next.g, 0, 255).isValid &&
      parseNumericChannel(next.b, 0, 255).isValid
    ) {
      triggerChange(
        rgbaToHsva({
          r: Number(next.r),
          g: Number(next.g),
          b: Number(next.b),
          a: 1,
        }),
        "external"
      );
    }
  };

  // HSL handlers
  const handleHslChannelChange = (channel: "h" | "s" | "l", raw: string) => {
    if (raw.length > 3) return;
    const next = { ...hslInputs, [channel]: raw };
    setHslInputs(next);
    const maxMap = { h: 360, s: 100, l: 100 } as const;
    const parsed = parseNumericChannel(raw, 0, maxMap[channel]);
    setHslErrors((prev) => ({ ...prev, [channel]: !parsed.isValid }));
    if (
      parseNumericChannel(next.h, 0, 360).isValid &&
      parseNumericChannel(next.s, 0, 100).isValid &&
      parseNumericChannel(next.l, 0, 100).isValid
    ) {
      triggerChange(
        hslaToHsva({
          h: Number(next.h),
          s: Number(next.s),
          l: Number(next.l),
          a: 1,
        }),
        "external"
      );
    }
  };

  // HSV handlers
  const handleHsvChannelChange = (channel: "h" | "s" | "v", raw: string) => {
    if (raw.length > 3) return;
    const next = { ...hsvInputs, [channel]: raw };
    setHsvInputs(next);
    const maxMap = { h: 360, s: 100, v: 100 } as const;
    const parsed = parseNumericChannel(raw, 0, maxMap[channel]);
    setHsvErrors((prev) => ({ ...prev, [channel]: !parsed.isValid }));
    if (
      parseNumericChannel(next.h, 0, 360).isValid &&
      parseNumericChannel(next.s, 0, 100).isValid &&
      parseNumericChannel(next.v, 0, 100).isValid
    ) {
      triggerChange(
        {
          h: Number(next.h),
          s: Number(next.s),
          v: Number(next.v),
          a: 1,
        },
        "external"
      );
    }
  };

  // OKLCH handlers
  const handleOklchChannelChange = (channel: "l" | "c" | "h", raw: string) => {
    if (raw.length > 6) return;
    const next = { ...oklchInputs, [channel]: raw };
    setOklchInputs(next);
    const bounds = { l: [0, 100], c: [0, 0.4], h: [0, 360] } as const;
    const parsed = parseNumericChannel(
      raw,
      bounds[channel][0],
      bounds[channel][1],
      true
    );
    setOklchErrors((prev) => ({ ...prev, [channel]: !parsed.isValid }));
    const pl = parseNumericChannel(next.l, 0, 100, true);
    const pc = parseNumericChannel(next.c, 0, 0.4, true);
    const ph = parseNumericChannel(next.h, 0, 360, true);
    if (pl.isValid && pc.isValid && ph.isValid) {
      triggerChange(
        oklchToHsva({ lPct: pl.value, c: pc.value, h: ph.value }, lastSatRef.current),
        "external"
      );
    }
  };

  // OKLab handlers
  const handleOklabChannelChange = (channel: "l" | "a" | "b", raw: string) => {
    if (raw.length > 7) return;
    const next = { ...oklabInputs, [channel]: raw };
    setOklabInputs(next);
    const bounds = { l: [0, 100], a: [-0.4, 0.4], b: [-0.4, 0.4] } as const;
    const parsed = parseNumericChannel(
      raw,
      bounds[channel][0],
      bounds[channel][1],
      true
    );
    setOklabErrors((prev) => ({ ...prev, [channel]: !parsed.isValid }));
    const pl = parseNumericChannel(next.l, 0, 100, true);
    const pa = parseNumericChannel(next.a, -0.4, 0.4, true);
    const pb = parseNumericChannel(next.b, -0.4, 0.4, true);
    if (pl.isValid && pa.isValid && pb.isValid) {
      triggerChange(
        oklabToHsva(
          { lPct: pl.value, a: pa.value, b: pb.value },
          lastHueRef.current,
          lastSatRef.current
        ),
        "external"
      );
    }
  };

  // CMYK handlers
  const handleCmykChannelChange = (
    channel: "c" | "m" | "y" | "k",
    raw: string
  ) => {
    if (raw.length > 3) return;
    const next = { ...cmykInputs, [channel]: raw };
    setCmykInputs(next);
    const parsed = parseNumericChannel(raw, 0, 100);
    setCmykErrors((prev) => ({ ...prev, [channel]: !parsed.isValid }));
    const pc = parseNumericChannel(next.c, 0, 100);
    const pm = parseNumericChannel(next.m, 0, 100);
    const py = parseNumericChannel(next.y, 0, 100);
    const pk = parseNumericChannel(next.k, 0, 100);
    if (pc.isValid && pm.isValid && py.isValid && pk.isValid) {
      triggerChange(
        cmykToHsva(
          { c: pc.value, m: pm.value, y: py.value, k: pk.value },
          lastHueRef.current,
          lastSatRef.current
        ),
        "external"
      );
    }
  };

  // Pointer-captured Saturation-Brightness canvas drag
  const pickSaturationFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = satContainerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = Math.max(
        0,
        Math.min((clientX - rect.left) / Math.max(1, rect.width), 1)
      );
      const y = Math.max(
        0,
        Math.min(1 - (clientY - rect.top) / Math.max(1, rect.height), 1)
      );
      const newSat = isRTL ? (1 - x) * 100 : x * 100;
      const newBright = y * 100;
      triggerChange({ ...hsva, s: newSat, v: newBright }, "external");
    },
    [hsva, isRTL, triggerChange]
  );

  const zeroAlphaLocked =
    disableColorWhenZeroAlpha && resolvedShowAlpha && resolvedAlpha <= 0;
  const presetLocked = lockWhenPresetLinked && !!linkedPreset;
  const colorControlsLocked = zeroAlphaLocked || presetLocked;

  const handleSatPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (colorControlsLocked) return;
    e.preventDefault();
    satDraggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
    pickSaturationFromPointer(e.clientX, e.clientY);
  };

  const handleSatPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!satDraggingRef.current) return;
    pickSaturationFromPointer(e.clientX, e.clientY);
  };

  const handleSatPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    satDraggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Already released
    }
  };

  const handleAlphaChange = (nextPercent: number) => {
    const nextAlpha = clamp(nextPercent / 100, 0, 1);
    if (alpha === undefined) {
      setInternalAlpha(nextAlpha);
    }
    onAlphaChange?.(nextAlpha);
  };

  const applyPickedHex = useCallback(
    (rawHex: string) => {
      const normalized = normalizeHex(rawHex);
      const parsed = parseColorToHsva(
        normalized,
        lastHueRef.current,
        lastSatRef.current
      );
      triggerChange(parsed, "external");
      onEyedropperPick?.(normalized);
    },
    [onEyedropperPick, triggerChange]
  );

  const handleEyedropper = async () => {
    if (typeof window === "undefined") return;
    if (eyedropperEngine === "native" && "EyeDropper" in window) {
      try {
        const EyeDropperCtor = (
          window as unknown as {
            EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
          }
        ).EyeDropper;
        if (EyeDropperCtor) {
          const eyeDropper = new EyeDropperCtor();
          const result = await eyeDropper.open();
          if (result?.sRGBHex) {
            applyPickedHex(result.sRGBHex);
            return;
          }
        }
      } catch {
        // Cancelled or fallback to DOM magnifier
      }
    }
    openDomEyedropper(applyPickedHex, isRTL);
  };

  const contrastRatio = useMemo(() => {
    return getBlendedContrastRatio(
      effectiveHex,
      resolvedBgLuminance,
      resolvedShowAlpha ? resolvedAlpha : 1
    );
  }, [effectiveHex, resolvedBgLuminance, resolvedShowAlpha, resolvedAlpha]);

  const autoPreviewTextColor =
    hsva.v > 60 && hsva.s < 30 ? "#0a0a0a" : "#ffffff";
  const showModeDropdown = normalizedModes.length > 1;

  const previewBgWithAlpha = resolvedShowAlpha
    ? (() => {
        const { r, g, b } = hsvaToRgba(hsva);
        return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(
          b
        )}, ${resolvedAlpha})`;
      })()
    : effectiveHex || previewBgFallback;

  const resolvedRgbaFull = hsvaToRgba(hsva);
  const alphaGradient = isRTL
    ? `linear-gradient(to left, rgba(${Math.round(
        resolvedRgbaFull.r
      )}, ${Math.round(resolvedRgbaFull.g)}, ${Math.round(
        resolvedRgbaFull.b
      )}, 0), rgb(${Math.round(resolvedRgbaFull.r)}, ${Math.round(
        resolvedRgbaFull.g
      )}, ${Math.round(resolvedRgbaFull.b)}))`
    : `linear-gradient(to right, rgba(${Math.round(
        resolvedRgbaFull.r
      )}, ${Math.round(resolvedRgbaFull.g)}, ${Math.round(
        resolvedRgbaFull.b
      )}, 0), rgb(${Math.round(resolvedRgbaFull.r)}, ${Math.round(
        resolvedRgbaFull.g
      )}, ${Math.round(resolvedRgbaFull.b)}))`;

  const modeLabelMap: Record<ColorFormat, string> = {
    hex: hexLabel,
    rgb: rgbLabel,
    hsl: hslLabel,
    hsv: hsvLabel,
    oklch: oklchLabel,
    oklab: oklabLabel,
    cmyk: cmykLabel,
  };

  const resolvedShowVariations =
    showVariations ?? (showPalette && paletteMode !== "harmonies");
  const resolvedShowPresetColors =
    showPresetColors ?? (showPalette && paletteMode !== "harmonies");
  const resolvedShowHarmonies =
    showHarmonies ??
    (showPalette && (paletteMode === "harmonies" || paletteMode === "all"));

  const showAlphaSlider =
    resolvedShowAlpha && (alphaInputMode === "slider" || alphaInputMode === "both");
  const showAlphaInput =
    resolvedShowAlpha && (alphaInputMode === "input" || alphaInputMode === "both");

  const resolvedChannelLayout: Exclude<ColorChannelLayout, "auto"> =
    singleLineInputs
      ? "stacked"
      : channelLayout === "auto"
      ? format === "cmyk"
        ? cmykTwoRowLayout
          ? "two-row"
          : "inline"
        : "inline"
      : channelLayout;

  const isMultiRowChannels =
    resolvedChannelLayout === "two-row" || resolvedChannelLayout === "stacked";

  const resolvedEyedropperOwnLine =
    eyedropperOwnLine || eyedropperPlacement === "own-line";

  const showOwnLineEyedropper = showEyedropper && resolvedEyedropperOwnLine;

  const showBarEyedropper =
    showEyedropper && !resolvedEyedropperOwnLine && eyedropperPlacement === "bar";

  const showTopInlineEyedropper =
    showEyedropper &&
    !resolvedEyedropperOwnLine &&
    !showBarEyedropper &&
    (eyedropperPlacement === "inline" || eyedropperPlacement === "auto") &&
    showModeDropdown &&
    !isMultiRowChannels &&
    (format === "hex" || !showAlphaInput);

  const showGridSideEyedropper =
    showEyedropper &&
    !resolvedEyedropperOwnLine &&
    !showBarEyedropper &&
    (eyedropperPlacement === "inline" || eyedropperPlacement === "auto") &&
    !showTopInlineEyedropper;

  const resolvedModeLabelSwitchWidths = useMemo(
    () => ({
      ...DEFAULT_MODE_LABEL_SWITCH_WIDTHS,
      ...modeLabelSwitchWidths,
    }),
    [modeLabelSwitchWidths]
  );

  const resolveLong = (
    currentShort: string,
    defaultShort: string,
    explicitLong: string | undefined,
    defaultLong: string
  ) =>
    explicitLong ?? (currentShort === defaultShort ? defaultLong : undefined);

  const resolvedRLongLabel = resolveLong(rLabel, "R", rLongLabel, "Red");
  const resolvedGLongLabel = resolveLong(gLabel, "G", gLongLabel, "Green");
  const resolvedBLongLabel = resolveLong(bLabel, "B", bLongLabel, "Blue");
  const resolvedHLongLabel = resolveLong(hLabel, "H", hLongLabel, "Hue");
  const resolvedSLongLabel = resolveLong(sLabel, "S", sLongLabel, "Saturation");
  const resolvedLLongLabel = resolveLong(lLabel, "L", lLongLabel, "Lightness");
  const resolvedVLongLabel = resolveLong(vLabel, "V", vLongLabel, "Value");
  const resolvedOkLLongLabel = resolveLong(okLLabel, "L%", okLLongLabel, "Lightness %");
  const resolvedOkCLongLabel = resolveLong(okCLabel, "C", okCLongLabel, "Chroma");
  const resolvedOkHLongLabel = resolveLong(okHLabel, "H", okHLongLabel, "Hue");
  const resolvedOkALongLabel = resolveLong(okALabel, "a", okALongLabel, "Axis a");
  const resolvedOkBLongLabel = resolveLong(okBLabel, "b", okBLongLabel, "Axis b");
  const resolvedCLongLabel = resolveLong(cLabel, "C", cLongLabel, "Cyan");
  const resolvedMLongLabel = resolveLong(mLabel, "M", mLongLabel, "Magenta");
  const resolvedYLongLabel = resolveLong(yLabel, "Y", yLongLabel, "Yellow");
  const resolvedKLongLabel = resolveLong(kLabel, "K", kLongLabel, "Key");
  const resolvedAlphaLongLabel = resolveLong(
    alphaInputLabel,
    "A",
    alphaInputLongLabel,
    "Alpha"
  );

  const handleAlphaInputChange = (raw: string) => {
    if (raw.length > 3) return;
    setAlphaInput(raw);
    const parsed = parseNumericChannel(raw, 0, 100);
    setAlphaError(!parsed.isValid);
    if (parsed.isValid) {
      handleAlphaChange(parsed.value);
    }
  };

  const handleAlphaInputBlur = () => {
    setAlphaIsFocused(false);
    setAlphaInput(String(Math.round(resolvedAlpha * 100)));
    setAlphaError(false);
  };

  return (
    <div
      ref={rootRef}
      dir={isRTL ? "rtl" : "ltr"}
      data-testid="color-picker-root"
      className={cn("flex flex-col select-none w-full", isRTL && "rtl")}
      style={{
        backgroundColor: containerBg,
        borderStyle: "solid",
        borderColor: containerBorderColor,
        borderWidth: containerBorderWidth,
        borderRadius: containerRadius,
        padding: containerPadding,
        gap: containerElementGap,
        direction: isRTL ? "rtl" : "ltr",
      }}
    >
      {/* Saturation & Hue controls */}
      <div
        className={cn(
          "flex flex-col transition-opacity duration-200",
          colorControlsLocked && "opacity-45 pointer-events-none"
        )}
        style={{ gap: containerElementGap }}
        aria-disabled={colorControlsLocked}
      >
        <div
          ref={satContainerRef}
          onPointerDown={handleSatPointerDown}
          onPointerMove={handleSatPointerMove}
          onPointerUp={handleSatPointerUp}
          data-testid="saturation-area"
          className="relative w-full cursor-crosshair"
          style={{
            height: saturationHeight,
            borderRadius: saturationRadius,
            touchAction: "none",
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              borderRadius: saturationRadius,
              outline:
                saturationBorderWidth > 0
                  ? `${saturationBorderWidth}px solid ${saturationBorderColor}`
                  : "none",
              outlineOffset:
                saturationBorderWidth > 0 ? `-${saturationBorderWidth}px` : 0,
              overflow: "hidden",
              backgroundColor: `hsl(${hsva.h}, 100%, 50%)`,
              backgroundImage: `linear-gradient(to top, #000000, transparent), ${
                isRTL
                  ? "linear-gradient(to left, #ffffff, transparent)"
                  : "linear-gradient(to right, #ffffff, transparent)"
              }`,
            }}
          />
          <div
            data-testid="saturation-thumb"
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{
              zIndex: 2,
              left: isRTL ? `${100 - hsva.s}%` : `${hsva.s}%`,
              top: `${100 - hsva.v}%`,
              width: saturationThumbWidth,
              height: saturationThumbHeight,
              borderRadius: saturationThumbRadius,
              borderStyle: saturationThumbBorderStyle,
              borderWidth: saturationThumbBorderWidth,
              backgroundColor: saturationThumbBgColor,
              borderColor: saturationThumbBorderColor,
              boxShadow: saturationThumbBoxShadow,
            }}
          />
        </div>

        {/* Hue Slider */}
        <CustomSlider
          id="hue"
          ariaLabel="Hue"
          min={0}
          max={360}
          step={0.1}
          value={hsva.h}
          onValueChange={(newHue) => {
            triggerChange({ ...hsva, h: newHue }, "external");
          }}
          trackHeight={
            typeof hueTrackHeight === "number"
              ? `${hueTrackHeight}px`
              : hueTrackHeight
          }
          thumbWidth={
            typeof hueThumbSize === "number"
              ? `${hueThumbSize}px`
              : hueThumbSize
          }
          thumbHeight={
            typeof hueThumbSize === "number"
              ? `${hueThumbSize}px`
              : hueThumbSize
          }
          thumbBorderWidth={`${hueThumbBorderWidth}px`}
          thumbBorderRadius={
            typeof hueThumbRadius === "number"
              ? `${hueThumbRadius}px`
              : hueThumbRadius
          }
          trackBorderRadius={
            typeof hueTrackRadius === "number"
              ? `${hueTrackRadius}px`
              : hueTrackRadius
          }
          trackBorderWidth={`${hueTrackBorderWidth}px`}
          trackBorderColor={hueTrackBorderColor}
          colorTrackBackground={
            isRTL
              ? "linear-gradient(to left, red, yellow, lime, cyan, blue, magenta, red)"
              : "linear-gradient(to right, red, yellow, lime, cyan, blue, magenta, red)"
          }
          colorFillDefault="transparent"
          colorFillHover="transparent"
          colorFillActive="transparent"
          colorThumbDefault={hueThumbBgDefault}
          colorThumbHover={hueThumbBgHover}
          colorThumbActive={hueThumbBgActive}
          colorThumbBorderDefault={hueThumbBorderDefault}
          colorThumbBorderHover={hueThumbBorderHover}
          colorThumbBorderActive={hueThumbBorderActive}
          isRTL={isRTL}
          keyStep={1}
        />
      </div>

      {/* Optional Alpha / Opacity Slider */}
      {showAlphaSlider && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span style={{ color: resolvedPaletteLabelColor }}>
              {alphaLabel}
            </span>
            <span
              dir="ltr"
              className="font-mono tabular-nums"
              style={{ color: contrastValueColor, unicodeBidi: "isolate" }}
            >
              {Math.round(resolvedAlpha * 100)}%
            </span>
          </div>
          <CustomSlider
            id="alpha"
            ariaLabel={alphaLabel}
            min={0}
            max={100}
            step={1}
            value={Math.round(resolvedAlpha * 100)}
            onValueChange={handleAlphaChange}
            trackHeight={
              typeof (alphaTrackHeight ?? hueTrackHeight) === "number"
                ? `${alphaTrackHeight ?? hueTrackHeight}px`
                : ((alphaTrackHeight ?? hueTrackHeight) as string)
            }
            thumbWidth={
              typeof (alphaThumbSize ?? hueThumbSize) === "number"
                ? `${alphaThumbSize ?? hueThumbSize}px`
                : ((alphaThumbSize ?? hueThumbSize) as string)
            }
            thumbHeight={
              typeof (alphaThumbSize ?? hueThumbSize) === "number"
                ? `${alphaThumbSize ?? hueThumbSize}px`
                : ((alphaThumbSize ?? hueThumbSize) as string)
            }
            thumbBorderWidth={`${alphaThumbBorderWidth ?? hueThumbBorderWidth}px`}
            thumbBorderRadius={
              typeof (alphaThumbRadius ?? hueThumbRadius) === "number"
                ? `${alphaThumbRadius ?? hueThumbRadius}px`
                : ((alphaThumbRadius ?? hueThumbRadius) as string)
            }
            trackBorderRadius={
              typeof (alphaTrackRadius ?? hueTrackRadius) === "number"
                ? `${alphaTrackRadius ?? hueTrackRadius}px`
                : ((alphaTrackRadius ?? hueTrackRadius) as string)
            }
            trackBorderWidth={`${alphaTrackBorderWidth ?? 1}px`}
            trackBorderColor={alphaTrackBorderColor ?? inputBorderColor}
            colorTrackBackground={`${alphaGradient}, ${CHECKERBOARD_CSS}`}
            trackBackgroundSize="100% 100%, 8px 8px, 8px 8px, 8px 8px, 8px 8px"
            trackBackgroundPosition="0 0, 0 0, 0 4px, 4px -4px, -4px 0"
            colorFillDefault="transparent"
            colorFillHover="transparent"
            colorFillActive="transparent"
            colorThumbDefault={hueThumbBgDefault}
            colorThumbHover={hueThumbBgHover}
            colorThumbActive={hueThumbBgActive}
            colorThumbBorderDefault={hueThumbBorderDefault}
            colorThumbBorderHover={hueThumbBorderHover}
            colorThumbBorderActive={hueThumbBorderActive}
            isRTL={isRTL}
            keyStep={5}
          />
        </div>
      )}

      {/* Mode Switcher + Active Color Inputs + Inline / Two-Row / Own-Line Pipette */}
      <div
        className={cn(
          "flex flex-col gap-2",
          colorControlsLocked && "opacity-45 pointer-events-none"
        )}
      >
        {(colorPreviewPosition === "top" ||
          showTopInlineEyedropper ||
          showModeDropdown ||
          (format === "hex" &&
            !hexInputOnOwnLine &&
            resolvedChannelLayout !== "stacked" &&
            !showAlphaInput &&
            !showGridSideEyedropper)) && (
          <div
            className={cn(
              "flex w-full gap-2",
              modeDropdownFullWidth ? "flex-col" : "items-start"
            )}
          >
            {colorPreviewPosition === "top" && (
              <ColorPreviewBox
                bg={previewBgWithAlpha}
                label={colorPreviewAreaText}
                width={previewWidth}
                height={previewHeight}
                radius={previewRadius}
                borderColor={previewBorderColor}
                borderWidth={previewBorderWidth}
                fontSize={previewFontSize}
                fontWeight={previewFontWeight}
                fontColor={previewTextColor ?? autoPreviewTextColor}
              />
            )}

            {showTopInlineEyedropper && (
              <motion.button
                type="button"
                data-testid="eyedropper-inline-btn"
                initial="normal"
                animate="normal"
                whileHover="animate"
                whileFocus="animate"
                title={eyedropperLabel}
                aria-label={eyedropperLabel}
                onClick={handleEyedropper}
                className="mt-2 shrink-0 flex items-center justify-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                style={{
                  width: inputHeight,
                  height: inputHeight,
                  backgroundColor: resolvedActionBg,
                  borderColor: resolvedActionBorder,
                  borderWidth: inputBorderWidth,
                  borderRadius: resolvedActionRadius,
                  color: resolvedActionText,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = resolvedActionHoverBg;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = resolvedActionBg;
                }}
              >
                <CvPipetteIcon size={17} inheritAnimation />
              </motion.button>
            )}

            {showModeDropdown && (
              <div
                style={{
                  width:
                    modeDropdownFullWidth ||
                    format !== "hex" ||
                    hexInputOnOwnLine ||
                    isMultiRowChannels ||
                    showAlphaInput ||
                    showGridSideEyedropper
                      ? undefined
                      : modeDropdownWidth,
                  flex:
                    modeDropdownFullWidth ||
                    format !== "hex" ||
                    hexInputOnOwnLine ||
                    isMultiRowChannels ||
                    showAlphaInput ||
                    showGridSideEyedropper
                      ? 1
                      : undefined,
                  minWidth: 0,
                  flexShrink: 0,
                }}
              >
                <FloatingLabelSelect
                  value={format}
                  onChange={(f) => {
                    handleFormatChange(f as ColorFormat);
                    if (f === "hex") {
                      setHexInput(effectiveHex);
                      setHexError(false);
                    }
                  }}
                  label={modeLabel}
                  options={normalizedModes}
                  isRTL={isRTL}
                  t={(key) => modeLabelMap[key as ColorFormat] ?? key}
                  height={dropdownHeight}
                  bg={resolvedDropdownBg}
                  borderColor={resolvedDropdownBorderColor}
                  borderWidth={resolvedDropdownBorderWidth}
                  radius={resolvedDropdownRadius}
                  fontSize={floatingLabelMainTextSize}
                  textColor={resolvedDropdownTextColor}
                  focusBorderColor={resolvedDropdownFocusBorderColor}
                  focusRingColor={floatingLabelFocusBorderColor}
                  chevronColor={dropdownChevronColor}
                  floatingLabelBg={resolvedFloatingLabelBg}
                  floatingLabelTextColor={floatingLabelTextColor}
                  floatingLabelActiveTextColor={floatingLabelActiveTextColor}
                  floatingLabelRadius={floatingLabelRadius}
                  floatingLabelBorderColor={floatingLabelBorderColor}
                  floatingLabelBorderWidth={floatingLabelBorderWidth}
                  menuBg={dropdownMenuBg}
                  menuBorderColor={dropdownMenuBorderColor}
                  menuBorderWidth={dropdownMenuBorderWidth}
                  menuRadius={dropdownMenuRadius}
                  menuTextColor={dropdownMenuTextColor}
                  menuActiveTextColor={dropdownMenuActiveTextColor}
                  menuHoverBg={dropdownMenuHoverBg}
                  menuActiveBg={dropdownMenuActiveBg}
                />
              </div>
            )}

            {format === "hex" &&
              !hexInputOnOwnLine &&
              resolvedChannelLayout !== "stacked" &&
              !showAlphaInput &&
              !showGridSideEyedropper && (
                <div className="flex flex-col flex-1 gap-2 min-w-0">
                  <FloatingLabelInput
                    dataTestId="channel-input-hex"
                    value={hexInput}
                    onChange={handleHexChange}
                    onFocus={() => setHexIsFocused(true)}
                    onBlur={handleHexBlur}
                    label={hexLabel}
                    allowLongLabel={false}
                    labelDisplayMode={labelDisplayMode}
                    longLabelMinWidth={longLabelMinWidth}
                    pickerWidthPx={pickerWidth}
                    modeSwitchWidthPx={resolvedModeLabelSwitchWidths[format]}
                    isRTL={isRTL}
                    maxLength={7}
                    height={inputHeight}
                    bg={inputBg}
                    borderColor={inputBorderColor}
                    borderWidth={inputBorderWidth}
                    radius={inputRadius}
                    fontSize={floatingLabelMainTextSize}
                    textColor={inputTextColor}
                    focusBorderColor={floatingLabelFocusBorderColor}
                    floatingLabelBg={resolvedFloatingLabelBg}
                    floatingLabelTextColor={floatingLabelTextColor}
                    floatingLabelActiveTextColor={floatingLabelActiveTextColor}
                    floatingLabelRadius={floatingLabelRadius}
                    floatingLabelBorderColor={floatingLabelBorderColor}
                    floatingLabelBorderWidth={floatingLabelBorderWidth}
                    hasError={hexError}
                    errorOutlineColor={inputErrorOutlineColor}
                  />
                </div>
              )}
          </div>
        )}

        {/* Channel Inputs Grid (with optional row-spanning Eyedropper beside multi-row / 2-row CMYK) */}
        {(() => {
          type ChannelFieldDef = {
            key: string;
            value: string;
            onChange: (v: string) => void;
            onFocus: () => void;
            onBlur: () => void;
            label: string;
            longLabel?: string;
            allowLongLabel?: boolean;
            maxLength: number;
            lowercase?: boolean;
            inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
            hasError: boolean;
          };

          const fields: ChannelFieldDef[] = [];
          const hexInSeparateGrid =
            format === "hex" &&
            (hexInputOnOwnLine ||
              resolvedChannelLayout === "stacked" ||
              showAlphaInput ||
              showGridSideEyedropper);

          if (hexInSeparateGrid) {
            fields.push({
              key: "hex",
              value: hexInput,
              onChange: handleHexChange,
              onFocus: () => setHexIsFocused(true),
              onBlur: handleHexBlur,
              label: hexLabel,
              allowLongLabel: false,
              maxLength: 7,
              hasError: hexError,
            });
          } else if (format === "rgb") {
            fields.push(
              {
                key: "r",
                value: rgbInputs.r,
                onChange: (v) => handleRgbChannelChange("r", v),
                onFocus: () => setRgbIsFocused("r"),
                onBlur: () => setRgbIsFocused(null),
                label: rLabel,
                longLabel: resolvedRLongLabel,
                maxLength: 3,
                inputMode: "numeric",
                hasError: rgbErrors.r,
              },
              {
                key: "g",
                value: rgbInputs.g,
                onChange: (v) => handleRgbChannelChange("g", v),
                onFocus: () => setRgbIsFocused("g"),
                onBlur: () => setRgbIsFocused(null),
                label: gLabel,
                longLabel: resolvedGLongLabel,
                maxLength: 3,
                inputMode: "numeric",
                hasError: rgbErrors.g,
              },
              {
                key: "b",
                value: rgbInputs.b,
                onChange: (v) => handleRgbChannelChange("b", v),
                onFocus: () => setRgbIsFocused("b"),
                onBlur: () => setRgbIsFocused(null),
                label: bLabel,
                longLabel: resolvedBLongLabel,
                maxLength: 3,
                inputMode: "numeric",
                hasError: rgbErrors.b,
              }
            );
          } else if (format === "hsl") {
            fields.push(
              {
                key: "h",
                value: hslInputs.h,
                onChange: (v) => handleHslChannelChange("h", v),
                onFocus: () => setHslIsFocused("h"),
                onBlur: () => setHslIsFocused(null),
                label: hLabel,
                longLabel: resolvedHLongLabel,
                maxLength: 3,
                inputMode: "numeric",
                hasError: hslErrors.h,
              },
              {
                key: "s",
                value: hslInputs.s,
                onChange: (v) => handleHslChannelChange("s", v),
                onFocus: () => setHslIsFocused("s"),
                onBlur: () => setHslIsFocused(null),
                label: sLabel,
                longLabel: resolvedSLongLabel,
                maxLength: 3,
                inputMode: "numeric",
                hasError: hslErrors.s,
              },
              {
                key: "l",
                value: hslInputs.l,
                onChange: (v) => handleHslChannelChange("l", v),
                onFocus: () => setHslIsFocused("l"),
                onBlur: () => setHslIsFocused(null),
                label: lLabel,
                longLabel: resolvedLLongLabel,
                maxLength: 3,
                inputMode: "numeric",
                hasError: hslErrors.l,
              }
            );
          } else if (format === "hsv") {
            fields.push(
              {
                key: "h",
                value: hsvInputs.h,
                onChange: (v) => handleHsvChannelChange("h", v),
                onFocus: () => setHsvIsFocused("h"),
                onBlur: () => setHsvIsFocused(null),
                label: hLabel,
                longLabel: resolvedHLongLabel,
                maxLength: 3,
                inputMode: "numeric",
                hasError: hsvErrors.h,
              },
              {
                key: "s",
                value: hsvInputs.s,
                onChange: (v) => handleHsvChannelChange("s", v),
                onFocus: () => setHsvIsFocused("s"),
                onBlur: () => setHsvIsFocused(null),
                label: sLabel,
                longLabel: resolvedSLongLabel,
                maxLength: 3,
                inputMode: "numeric",
                hasError: hsvErrors.s,
              },
              {
                key: "v",
                value: hsvInputs.v,
                onChange: (v) => handleHsvChannelChange("v", v),
                onFocus: () => setHsvIsFocused("v"),
                onBlur: () => setHsvIsFocused(null),
                label: vLabel,
                longLabel: resolvedVLongLabel,
                maxLength: 3,
                inputMode: "numeric",
                hasError: hsvErrors.v,
              }
            );
          } else if (format === "oklch") {
            fields.push(
              {
                key: "l",
                value: oklchInputs.l,
                onChange: (v) => handleOklchChannelChange("l", v),
                onFocus: () => setOklchIsFocused("l"),
                onBlur: () => setOklchIsFocused(null),
                label: okLLabel,
                longLabel: resolvedOkLLongLabel,
                maxLength: 6,
                lowercase: true,
                inputMode: "decimal",
                hasError: oklchErrors.l,
              },
              {
                key: "c",
                value: oklchInputs.c,
                onChange: (v) => handleOklchChannelChange("c", v),
                onFocus: () => setOklchIsFocused("c"),
                onBlur: () => setOklchIsFocused(null),
                label: okCLabel,
                longLabel: resolvedOkCLongLabel,
                maxLength: 6,
                lowercase: true,
                inputMode: "decimal",
                hasError: oklchErrors.c,
              },
              {
                key: "h",
                value: oklchInputs.h,
                onChange: (v) => handleOklchChannelChange("h", v),
                onFocus: () => setOklchIsFocused("h"),
                onBlur: () => setOklchIsFocused(null),
                label: okHLabel,
                longLabel: resolvedOkHLongLabel,
                maxLength: 6,
                lowercase: true,
                inputMode: "decimal",
                hasError: oklchErrors.h,
              }
            );
          } else if (format === "oklab") {
            fields.push(
              {
                key: "l",
                value: oklabInputs.l,
                onChange: (v) => handleOklabChannelChange("l", v),
                onFocus: () => setOklabIsFocused("l"),
                onBlur: () => setOklabIsFocused(null),
                label: okLLabel,
                longLabel: resolvedOkLLongLabel,
                maxLength: 7,
                lowercase: true,
                inputMode: "decimal",
                hasError: oklabErrors.l,
              },
              {
                key: "a",
                value: oklabInputs.a,
                onChange: (v) => handleOklabChannelChange("a", v),
                onFocus: () => setOklabIsFocused("a"),
                onBlur: () => setOklabIsFocused(null),
                label: okALabel,
                longLabel: resolvedOkALongLabel,
                maxLength: 7,
                lowercase: true,
                inputMode: "decimal",
                hasError: oklabErrors.a,
              },
              {
                key: "b",
                value: oklabInputs.b,
                onChange: (v) => handleOklabChannelChange("b", v),
                onFocus: () => setOklabIsFocused("b"),
                onBlur: () => setOklabIsFocused(null),
                label: okBLabel,
                longLabel: resolvedOkBLongLabel,
                maxLength: 7,
                lowercase: true,
                inputMode: "decimal",
                hasError: oklabErrors.b,
              }
            );
          } else if (format === "cmyk") {
            fields.push(
              {
                key: "c",
                value: cmykInputs.c,
                onChange: (v) => handleCmykChannelChange("c", v),
                onFocus: () => setCmykIsFocused("c"),
                onBlur: () => setCmykIsFocused(null),
                label: cLabel,
                longLabel: resolvedCLongLabel,
                maxLength: 3,
                inputMode: "numeric",
                hasError: cmykErrors.c,
              },
              {
                key: "m",
                value: cmykInputs.m,
                onChange: (v) => handleCmykChannelChange("m", v),
                onFocus: () => setCmykIsFocused("m"),
                onBlur: () => setCmykIsFocused(null),
                label: mLabel,
                longLabel: resolvedMLongLabel,
                maxLength: 3,
                inputMode: "numeric",
                hasError: cmykErrors.m,
              },
              {
                key: "y",
                value: cmykInputs.y,
                onChange: (v) => handleCmykChannelChange("y", v),
                onFocus: () => setCmykIsFocused("y"),
                onBlur: () => setCmykIsFocused(null),
                label: yLabel,
                longLabel: resolvedYLongLabel,
                maxLength: 3,
                inputMode: "numeric",
                hasError: cmykErrors.y,
              },
              {
                key: "k",
                value: cmykInputs.k,
                onChange: (v) => handleCmykChannelChange("k", v),
                onFocus: () => setCmykIsFocused("k"),
                onBlur: () => setCmykIsFocused(null),
                label: kLabel,
                longLabel: resolvedKLongLabel,
                maxLength: 3,
                inputMode: "numeric",
                hasError: cmykErrors.k,
              }
            );
          }

          if (showAlphaInput && (format !== "hex" || hexInSeparateGrid)) {
            fields.push({
              key: "alpha",
              value: alphaInput,
              onChange: handleAlphaInputChange,
              onFocus: () => setAlphaIsFocused(true),
              onBlur: handleAlphaInputBlur,
              label: alphaInputLabel,
              longLabel: resolvedAlphaLongLabel,
              maxLength: 3,
              inputMode: "numeric",
              hasError: alphaError,
            });
          }

          if (fields.length === 0) return null;

          const cols =
            resolvedChannelLayout === "stacked"
              ? 1
              : resolvedChannelLayout === "two-row"
              ? 2
              : fields.length;

          const gridEl = (
            <div
              data-testid="channel-inputs-grid"
              data-layout={resolvedChannelLayout}
              className="grid gap-2 min-w-0 flex-1"
              style={{
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              }}
            >
              {fields.map((field) => (
                <FloatingLabelInput
                  key={field.key}
                  dataTestId={`channel-input-${field.key}`}
                  value={field.value}
                  onChange={field.onChange}
                  onFocus={field.onFocus}
                  onBlur={field.onBlur}
                  label={field.label}
                  longLabel={field.longLabel}
                  allowLongLabel={field.allowLongLabel}
                  labelDisplayMode={labelDisplayMode}
                  longLabelMinWidth={longLabelMinWidth}
                  pickerWidthPx={pickerWidth}
                  modeSwitchWidthPx={resolvedModeLabelSwitchWidths[format]}
                  isRTL={isRTL}
                  maxLength={field.maxLength}
                  lowercase={field.lowercase}
                  inputMode={field.inputMode}
                  height={inputHeight}
                  bg={inputBg}
                  borderColor={inputBorderColor}
                  borderWidth={inputBorderWidth}
                  radius={inputRadius}
                  fontSize={floatingLabelMainTextSize}
                  textColor={inputTextColor}
                  focusBorderColor={floatingLabelFocusBorderColor}
                  floatingLabelBg={resolvedFloatingLabelBg}
                  floatingLabelTextColor={floatingLabelTextColor}
                  floatingLabelActiveTextColor={floatingLabelActiveTextColor}
                  floatingLabelRadius={floatingLabelRadius}
                  floatingLabelBorderColor={floatingLabelBorderColor}
                  floatingLabelBorderWidth={floatingLabelBorderWidth}
                  hasError={field.hasError}
                  errorOutlineColor={inputErrorOutlineColor}
                />
              ))}
            </div>
          );

          if (!showGridSideEyedropper) {
            return gridEl;
          }

          return (
            <div
              data-testid="channel-with-eyedropper-row"
              className="grid w-full items-stretch gap-2"
              style={{
                gridTemplateColumns: `${inputHeight}px minmax(0, 1fr)`,
              }}
            >
              <div className="pt-2 flex">
                <motion.button
                  type="button"
                  data-testid="eyedropper-span-btn"
                  initial="normal"
                  animate="normal"
                  whileHover="animate"
                  whileFocus="animate"
                  title={eyedropperLabel}
                  aria-label={eyedropperLabel}
                  onClick={handleEyedropper}
                  className="w-full h-full flex items-center justify-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{
                    minHeight: inputHeight,
                    backgroundColor: resolvedActionBg,
                    borderColor: resolvedActionBorder,
                    borderWidth: inputBorderWidth,
                    borderRadius: resolvedActionRadius,
                    color: resolvedActionText,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = resolvedActionHoverBg;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = resolvedActionBg;
                  }}
                >
                  <CvPipetteIcon size={18} inheritAnimation />
                </motion.button>
              </div>
              {gridEl}
            </div>
          );
        })()}

        {showOwnLineEyedropper && (
          <motion.button
            type="button"
            data-testid="eyedropper-own-line-btn"
            initial="normal"
            animate="normal"
            whileHover="animate"
            whileFocus="animate"
            title={eyedropperLabel}
            aria-label={eyedropperLabel}
            onClick={handleEyedropper}
            className="w-full flex items-center justify-center gap-2 px-3 text-xs font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{
              height: inputHeight,
              backgroundColor: resolvedActionBg,
              borderColor: resolvedActionBorder,
              borderWidth: inputBorderWidth,
              color: resolvedActionText,
              borderRadius: resolvedActionRadius,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = resolvedActionHoverBg;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = resolvedActionBg;
            }}
          >
            <CvPipetteIcon size={16} inheritAnimation />
            <span className="truncate">{eyedropperLabel}</span>
          </motion.button>
        )}
      </div>

      {/* Utility Bar Eyedropper */}
      {showBarEyedropper && (
        <div
          className={cn(
            "flex items-center gap-2",
            colorControlsLocked && "opacity-45 pointer-events-none"
          )}
        >
          <motion.button
            type="button"
            initial="normal"
            animate="normal"
            whileHover="animate"
            whileFocus="animate"
            onClick={handleEyedropper}
            className="flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{
              backgroundColor: resolvedActionBg,
              borderColor: resolvedActionBorder,
              color: resolvedActionText,
              borderRadius: resolvedActionRadius,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = resolvedActionHoverBg;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = resolvedActionBg;
            }}
          >
            <CvPipetteIcon size={14} inheritAnimation />
            <span className="truncate">{eyedropperLabel}</span>
          </motion.button>
        </div>
      )}

      {/* Contrast Readings: Dual ("On white" / "On black") OR Single Background */}
      {showContrast && resolvedContrastMode === "dual" && (
        <div
          style={{
            marginTop: contrastAreaTopMargin || undefined,
          }}
        >
          <KvContrastReadings
            color={effectiveHex}
            alpha={resolvedShowAlpha ? resolvedAlpha : 1}
            isRTL={isRTL}
            previewText={colorPreviewAreaText}
            contrastLabel={contrastLabel}
            onWhiteLabel={onWhiteLabel}
            onBlackLabel={onBlackLabel}
            contrastFormat={contrastFormat}
            contrastLabelColor={contrastLabelColor}
            contrastValueColor={contrastValueColor}
            contrastChipBg={resolvedContrastChipBg}
            contrastChipBorderColor={resolvedContrastChipBorder}
            badgeBgPass={badgeBgPass}
            badgeBgFail={badgeBgFail}
            badgeBorderPass={badgeBorderPass}
            badgeBorderFail={badgeBorderFail}
            badgeTextPass={badgeTextPass}
            badgeTextFail={badgeTextFail}
            contrastAALabel={contrastAALabel}
            contrastAAALabel={contrastAAALabel}
            contrastFailLabel={contrastFailLabel}
          />
        </div>
      )}

      {showContrast && resolvedContrastMode === "single" && (
        <div
          className="flex items-center justify-between"
          style={{
            marginTop: contrastAreaTopMargin || undefined,
          }}
        >
          <div className="flex items-center" style={{ gap: contrastItemGap }}>
            {colorPreviewPosition === "contrast" && (
              <div
                className="relative inline-flex items-center justify-center select-none overflow-hidden"
                style={{
                  width: previewWidth,
                  height: previewHeight,
                  borderColor: previewBorderColor,
                  borderWidth: previewBorderWidth,
                  borderStyle: "solid",
                  borderRadius: previewRadius,
                  backgroundImage: resolvedShowAlpha
                    ? CHECKERBOARD_CSS
                    : undefined,
                  backgroundSize: "8px 8px",
                  backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0",
                }}
              >
                <div
                  className="absolute inset-0 flex items-center justify-center"
                  style={{
                    backgroundColor: previewBgWithAlpha,
                    color: previewTextColor ?? autoPreviewTextColor,
                    fontSize: previewFontSize,
                    fontWeight: previewFontWeight,
                  }}
                >
                  {colorPreviewAreaText}
                </div>
              </div>
            )}
            <div className="flex flex-col" style={{ gap: contrastLabelGap }}>
              <span
                style={{
                  fontSize: contrastLabelSize,
                  color: contrastLabelColor,
                  fontWeight: contrastLabelWeight,
                }}
              >
                {contrastLabel}
              </span>
              <span
                dir="ltr"
                style={{
                  fontSize: contrastValueSize,
                  color: contrastValueColor,
                  fontWeight: contrastValueWeight,
                  fontFamily: "monospace",
                  unicodeBidi: "isolate",
                }}
              >
                {formatContrastValue(contrastRatio, contrastFormat)}
              </span>
            </div>
          </div>
          <div className="flex" style={{ gap: contrastBadgeGap }}>
            {showContrastAALabel && (
              <Badge
                pass={contrastRatio >= 4.5}
                label={contrastAALabel}
                badgeBorderWidth={badgeBorderWidth}
                badgeBorderRadius={badgeBorderRadius}
                badgeFontSize={badgeFontSize}
                badgeFontWeight={badgeFontWeight}
                badgeIconSize={badgeIconSize}
                badgePadding={badgePadding}
                badgeIconStrokeWidth={badgeIconStrokeWidth}
                badgeBgPass={badgeBgPass}
                badgeBgFail={badgeBgFail}
                badgeBorderPass={badgeBorderPass}
                badgeBorderFail={badgeBorderFail}
                badgeTextPass={badgeTextPass}
                badgeTextFail={badgeTextFail}
              />
            )}
            {showContrastAAALabel && (
              <Badge
                pass={contrastRatio >= 7}
                label={contrastAAALabel}
                badgeBorderWidth={badgeBorderWidth}
                badgeBorderRadius={badgeBorderRadius}
                badgeFontSize={badgeFontSize}
                badgeFontWeight={badgeFontWeight}
                badgeIconSize={badgeIconSize}
                badgePadding={badgePadding}
                badgeIconStrokeWidth={badgeIconStrokeWidth}
                badgeBgPass={badgeBgPass}
                badgeBgFail={badgeBgFail}
                badgeBorderPass={badgeBorderPass}
                badgeBorderFail={badgeBorderFail}
                badgeTextPass={badgeTextPass}
                badgeTextFail={badgeTextFail}
              />
            )}
          </div>
        </div>
      )}

      {/* Kvish Variation Strip + Preset Swatches Grid + Harmonies + Optional Derivation */}
      {!colorControlsLocked &&
        (resolvedShowVariations ||
          resolvedShowPresetColors ||
          resolvedShowHarmonies ||
          showColorDerivation) && (
          <KvPaletteSection
            color={effectiveHex}
            hsva={hsva}
            isRTL={isRTL}
            showVariations={resolvedShowVariations}
            variationCount={variationCount}
            variationHeight={variationHeight}
            variationRadius={variationRadius}
            variationOutlineColor={resolvedVariationOutline}
            showPresetColors={resolvedShowPresetColors}
            presetColors={presetColors}
            presetColorsLabel={presetColorsLabel}
            showHarmonies={resolvedShowHarmonies}
            harmoniesLabel={harmoniesLabel}
            showColorDerivation={showColorDerivation}
            derivationScheme={resolvedDerivationScheme}
            onDerivationSchemeChange={handleDerivationSchemeChange}
            colorDerivationLabel={colorDerivationLabel}
            derivationSchemeLabels={derivationSchemeLabels}
            paletteLabel={paletteLabel}
            paletteLabelColor={resolvedPaletteLabelColor}
            paletteSwatchBorderColor={resolvedPaletteBorder}
            paletteSwatchHeight={paletteSwatchHeight}
            paletteSwatchRadius={paletteSwatchRadius}
            paletteActiveRingColor={resolvedPaletteRing}
            paletteGap={paletteGap}
            showSwatchTooltip={showSwatchTooltip}
            tooltipBg={tooltipBg}
            tooltipBorderColor={tooltipBorderColor}
            tooltipTextColor={tooltipTextColor}
            onPickHex={(hex) => {
              const parsed = parseColorToHsva(
                hex,
                lastHueRef.current,
                lastSatRef.current
              );
              triggerChange(parsed, "external");
            }}
            onHarmonySelect={onPaletteSelect}
          />
        )}

      {/* Customizable Named Preset / Slot Swatches */}
      {presets && presets.length > 0 && (
        <div className="flex flex-col gap-2">
          <span
            className="text-xs font-medium"
            style={{ color: resolvedPaletteLabelColor }}
          >
            {presetLabel}
          </span>
          <div
            className="grid gap-2"
            style={{
              gridTemplateColumns: `repeat(${Math.max(
                1,
                presetColumns
              )}, minmax(0, 1fr))`,
            }}
          >
            {presets.map((preset) => {
              const isSelected = selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    if (isValidHexInput(preset.hex)) {
                      const parsed = parseColorToHsva(
                        normalizeHex(preset.hex),
                        lastHueRef.current,
                        lastSatRef.current
                      );
                      triggerChange(parsed, "external");
                    }
                    onPresetSelect?.(preset);
                  }}
                  className="flex flex-col items-center gap-1 p-1 border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{
                    backgroundColor: resolvedActionBg,
                    borderRadius: presetRadius,
                    borderColor: isSelected
                      ? presetActiveBorderColor ?? floatingLabelFocusBorderColor
                      : resolvedPaletteBorder,
                  }}
                >
                  <span
                    className="w-full block"
                    style={{
                      height: presetSwatchHeight,
                      backgroundColor: preset.hex,
                      borderRadius: `calc(${
                        typeof presetRadius === "number"
                          ? `${presetRadius}px`
                          : presetRadius
                      } - 2px)`,
                    }}
                  />
                  {showPresetNames && preset.name && (
                    <span
                      className="w-full truncate text-[10px] font-medium px-0.5 text-center"
                      style={{ color: resolvedPaletteLabelColor }}
                    >
                      {preset.name}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional "Use Color" Primary Action Button */}
      {onUse && (
        <button
          type="button"
          onClick={() => onUse(formatHsva(hsva, format), resolvedAlpha)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99]"
          style={{
            backgroundColor: useButtonBg ?? floatingLabelFocusBorderColor,
            color: useButtonTextColor ?? "#050505",
            borderColor:
              useButtonBorderColor ??
              useButtonBg ??
              floatingLabelFocusBorderColor,
            borderRadius: useButtonRadius ?? inputRadius,
          }}
          onMouseEnter={(e) => {
            if (useButtonHoverBg) {
              e.currentTarget.style.backgroundColor = useButtonHoverBg;
            } else {
              e.currentTarget.style.filter = "brightness(1.08)";
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor =
              useButtonBg ?? floatingLabelFocusBorderColor;
            e.currentTarget.style.filter = "";
          }}
        >
          <Sparkles size={15} />
          <span>{useButtonLabel}</span>
        </button>
      )}
    </div>
  );
}

// --- Sub-Components ---

function Badge({
  pass,
  label,
  badgeBorderWidth = 1,
  badgeBorderRadius = "999px",
  badgeFontSize = "10px",
  badgeFontWeight = 700,
  badgeIconSize = 10,
  badgePadding = "0.25rem 0.5rem",
  badgeIconStrokeWidth = 1.5,
  badgeBgPass = "rgba(0, 162, 250, 0.14)",
  badgeBgFail = "rgba(38, 38, 38, 0.45)",
  badgeBorderPass = "rgba(0, 162, 250, 0.48)",
  badgeBorderFail = "#303030",
  badgeTextPass = "#39bdff",
  badgeTextFail = "#8c8c8c",
}: {
  pass: boolean;
  label: string;
  badgeBorderWidth?: number | string;
  badgeBorderRadius?: number | string;
  badgeFontSize?: number | string;
  badgeFontWeight?: number;
  badgeIconSize?: number | string;
  badgePadding?: string;
  badgeIconStrokeWidth?: number;
  badgeBgPass?: string;
  badgeBgFail?: string;
  badgeBorderPass?: string;
  badgeBorderFail?: string;
  badgeTextPass?: string;
  badgeTextFail?: string;
}) {
  const borderWidthStr =
    typeof badgeBorderWidth === "number"
      ? `${badgeBorderWidth}px`
      : badgeBorderWidth;
  const borderRadiusStr =
    typeof badgeBorderRadius === "number"
      ? `${badgeBorderRadius}px`
      : badgeBorderRadius;
  const fontSizeStr =
    typeof badgeFontSize === "number" ? `${badgeFontSize}px` : badgeFontSize;
  const iconSizeStr =
    typeof badgeIconSize === "number" ? `${badgeIconSize}px` : badgeIconSize;

  return (
    <div
      className="flex items-center gap-1 px-2 py-0.5 font-bold border select-none"
      style={{
        backgroundColor: pass ? badgeBgPass : badgeBgFail,
        borderColor: pass ? badgeBorderPass : badgeBorderFail,
        borderWidth: borderWidthStr,
        borderRadius: borderRadiusStr,
        fontSize: fontSizeStr,
        fontWeight: badgeFontWeight,
        padding: badgePadding,
        color: pass ? badgeTextPass : badgeTextFail,
      }}
    >
      {pass ? (
        <CheckCircle2
          size={Number(iconSizeStr.replace("px", ""))}
          strokeWidth={badgeIconStrokeWidth}
        />
      ) : (
        <XCircle
          size={Number(iconSizeStr.replace("px", ""))}
          strokeWidth={badgeIconStrokeWidth}
        />
      )}
      {label}
    </div>
  );
}

// --- Floating Label Input ---

type FloatingLabelInputProps = {
  value: string;
  onChange: (v: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  label: string;
  longLabel?: string;
  allowLongLabel?: boolean;
  labelDisplayMode?: FloatingLabelDisplayMode;
  longLabelMinWidth?: number;
  pickerWidthPx?: number;
  modeSwitchWidthPx?: number;
  dataTestId?: string;
  isRTL: boolean;
  maxLength?: number;
  lowercase?: boolean;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  height: number;
  bg: string;
  borderColor: string;
  borderWidth: number;
  radius: number;
  fontSize: number;
  textColor: string;
  focusBorderColor: string;
  floatingLabelBg: string;
  floatingLabelTextColor: string;
  floatingLabelActiveTextColor: string;
  floatingLabelRadius: number;
  floatingLabelBorderColor?: string;
  floatingLabelBorderWidth: number;
  hasError?: boolean;
  errorOutlineColor: string;
};

export const FloatingLabelInput: React.FC<FloatingLabelInputProps> = ({
  value,
  onChange,
  onFocus: externalOnFocus,
  onBlur: externalOnBlur,
  label,
  longLabel,
  allowLongLabel = true,
  labelDisplayMode = "auto",
  longLabelMinWidth = 112,
  pickerWidthPx,
  modeSwitchWidthPx,
  dataTestId,
  isRTL,
  hasError = false,
  maxLength = 64,
  lowercase = false,
  inputMode = "text",
  height,
  bg,
  borderColor,
  borderWidth,
  radius,
  fontSize,
  textColor,
  focusBorderColor,
  floatingLabelBg,
  floatingLabelTextColor,
  floatingLabelActiveTextColor,
  floatingLabelRadius,
  floatingLabelBorderColor,
  floatingLabelBorderWidth,
  errorOutlineColor,
}) => {
  const [isFocused, setIsFocused] = React.useState(false);
  const [isHovered, setIsHovered] = React.useState(false);
  const groupRef = React.useRef<HTMLDivElement>(null);
  const [boxWidth, setBoxWidth] = React.useState<number>(0);

  React.useLayoutEffect(() => {
    const el = groupRef.current;
    if (!el) return;
    const measure = () => {
      const next = el.clientWidth;
      if (next > 0) setBoxWidth(next);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        if (w > 0) setBoxWidth(w);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const displayedLabel = resolveFloatingInputLabel({
    shortLabel: label,
    longLabel,
    widthPx: boxWidth,
    pickerWidthPx,
    modeSwitchWidthPx,
    mode: labelDisplayMode,
    minWidthPx: longLabelMinWidth,
    allowLongLabel,
  });

  const hasValue = value.length > 0;
  const isRaised = isFocused || hasValue;

  const labelTextColor = hasError
    ? errorOutlineColor
    : isFocused
    ? floatingLabelActiveTextColor
    : floatingLabelTextColor;

  const hoverBorderColor =
    borderColor.toLowerCase() === "#2a2a2a" ||
    borderColor.toLowerCase() === "#242424"
      ? "#3a3a3a"
      : borderColor;

  const resolvedBorderColor = hasError
    ? errorOutlineColor
    : isFocused
    ? focusBorderColor
    : isHovered
    ? hoverBorderColor
    : borderColor;

  const handleFocus = () => {
    setIsFocused(true);
    externalOnFocus?.();
  };

  const handleBlur = () => {
    setIsFocused(false);
    externalOnBlur?.();
  };

  return (
    <div
      ref={groupRef}
      dir={isRTL ? "rtl" : "ltr"}
      className={[
        "floating-input-group relative w-full mt-2",
        isRTL ? "rtl" : "",
        isFocused ? "active" : "",
        hasValue ? "has-value" : "",
      ].join(" ")}
      style={{ direction: isRTL ? "rtl" : "ltr" }}
    >
      <input
        type="text"
        data-testid={dataTestId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={displayedLabel}
        className="floating-input w-full outline-none box-border font-mono transition-[border-color] duration-150 ease-out"
        maxLength={maxLength}
        autoComplete="off"
        inputMode={inputMode}
        spellCheck="false"
        style={{
          height,
          padding: "12px 10px 6px",
          fontSize,
          lineHeight: 1.4,
          backgroundColor: bg,
          borderRadius: radius,
          borderStyle: "solid",
          borderWidth,
          borderColor: resolvedBorderColor,
          color: textColor,
          direction: "ltr",
          unicodeBidi: "plaintext",
          textAlign: isRTL ? "right" : "left",
          textTransform: lowercase ? "none" : "uppercase",
          boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.1)",
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={handleFocus}
        onBlur={handleBlur}
      />
      <label
        className="floating-label absolute pointer-events-none max-w-[calc(100%-18px)] whitespace-nowrap overflow-hidden text-ellipsis transition-all duration-200 ease-out"
        style={{
          top: isRaised ? 1 : "50%",
          transform: "translateY(-50%)",
          ...(isRTL ? { right: 9, left: "auto" } : { left: 9, right: "auto" }),
          fontSize: isRaised ? Math.round(fontSize * 0.75 * 10) / 10 : fontSize,
          padding: isRaised ? "0 5px" : "0 6px",
          letterSpacing: isRaised ? "0.02em" : undefined,
          zIndex: 2,
          color: labelTextColor,
          borderRadius: floatingLabelRadius,
          borderStyle: floatingLabelBorderColor ? "solid" : "none",
          borderColor: floatingLabelBorderColor,
          borderWidth: floatingLabelBorderWidth,
          backgroundColor: floatingLabelBg,
        }}
      >
        {displayedLabel}
      </label>
    </div>
  );
};

// --- Floating Label Select (KvModeSelect Portal + Viewport Placement) ---

type FloatingLabelSelectProps = {
  value: string;
  onChange: (v: string) => void;
  label: string;
  options: string[];
  isRTL: boolean;
  t: (key: string) => string;
  height: number;
  bg: string;
  borderColor: string;
  borderWidth: number;
  radius: number;
  fontSize: number;
  textColor: string;
  focusBorderColor: string;
  focusRingColor: string;
  chevronColor: string;
  floatingLabelBg: string;
  floatingLabelTextColor: string;
  floatingLabelActiveTextColor: string;
  floatingLabelRadius: number;
  floatingLabelBorderColor?: string;
  floatingLabelBorderWidth: number;
  menuBg: string;
  menuBorderColor: string;
  menuBorderWidth: number;
  menuRadius: number;
  menuTextColor: string;
  menuActiveTextColor: string;
  menuHoverBg: string;
  menuActiveBg: string;
};

export const FloatingLabelSelect: React.FC<FloatingLabelSelectProps> = ({
  value,
  onChange,
  label,
  options,
  isRTL,
  t,
  height,
  bg,
  borderColor,
  borderWidth,
  radius,
  fontSize,
  textColor,
  focusBorderColor,
  chevronColor,
  floatingLabelBg,
  floatingLabelTextColor,
  floatingLabelActiveTextColor,
  floatingLabelRadius,
  floatingLabelBorderColor,
  floatingLabelBorderWidth,
  menuBg,
  menuBorderColor,
  menuBorderWidth,
  menuRadius,
  menuTextColor,
  menuActiveTextColor,
  menuHoverBg,
  menuActiveBg,
}) => {
  const [open, setOpen] = React.useState(false);
  const [isFocused, setIsFocused] = React.useState(false);
  const [isHovered, setIsHovered] = React.useState(false);
  const [menuPos, setMenuPos] = React.useState<{
    left: number;
    top: number;
    minWidth: number;
  } | null>(null);
  const hasValue = value !== null && value !== undefined && value !== "";
  const isActive = open || isFocused;
  const isRaised = isActive || hasValue;

  const buttonRef = React.useRef<HTMLButtonElement | null>(null);
  const listRef = React.useRef<HTMLDivElement | null>(null);

  const placeMenu = React.useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const minW = Math.max(120, Math.round(r.width));
    const estH = Math.min(220, options.length * 36 + 10);
    const spaceBelow = window.innerHeight - r.bottom - 8;
    const flipAbove = spaceBelow < estH && r.top > spaceBelow;
    const top = flipAbove ? Math.max(8, r.top - estH - 6) : r.bottom + 6;
    const left = isRTL
      ? Math.max(8, Math.min(r.right - minW, window.innerWidth - minW - 8))
      : Math.max(8, Math.min(r.left, window.innerWidth - minW - 8));
    setMenuPos({ left, top, minWidth: minW });
  }, [isRTL, options.length]);

  React.useLayoutEffect(() => {
    if (!open) {
      setMenuPos(null);
      return;
    }
    placeMenu();
  }, [open, placeMenu]);

  React.useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (
        !buttonRef.current?.contains(e.target as Node) &&
        !listRef.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      } else if (
        e.key === "ArrowDown" ||
        e.key === "ArrowUp" ||
        e.key === "Home" ||
        e.key === "End"
      ) {
        e.preventDefault();
        const idx = Math.max(0, options.indexOf(value));
        const nextIdx =
          e.key === "ArrowDown"
            ? (idx + 1) % options.length
            : e.key === "ArrowUp"
            ? (idx - 1 + options.length) % options.length
            : e.key === "Home"
            ? 0
            : options.length - 1;
        onChange(options[nextIdx]);
      }
    };
    const reposition = () => placeMenu();
    window.addEventListener("mousedown", handler);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      window.removeEventListener("mousedown", handler);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open, options, value, onChange, placeMenu]);

  const hoverBorderColor =
    borderColor.toLowerCase() === "#2a2a2a" ||
    borderColor.toLowerCase() === "#242424"
      ? "#3a3a3a"
      : borderColor;

  const resolvedBorderColor = isActive
    ? focusBorderColor
    : isHovered
    ? hoverBorderColor
    : borderColor;

  const currentLabel = value ? t(value) : label;

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className={[
        "floating-select-group relative w-full mt-2",
        isRTL ? "rtl" : "",
        isActive ? "active" : "",
        hasValue ? "has-value" : "",
      ].join(" ")}
      style={{ direction: isRTL ? "rtl" : "ltr" }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        data-testid="color-mode-select"
        className="floating-select w-full outline-none box-border font-mono uppercase cursor-pointer flex items-center justify-between transition-[border-color] duration-150 ease-out"
        style={{
          height,
          padding: "12px 10px 6px",
          fontSize,
          lineHeight: 1.4,
          backgroundColor: bg,
          borderRadius: radius,
          borderStyle: "solid",
          borderWidth,
          borderColor: resolvedBorderColor,
          color: textColor,
          direction: isRTL ? "rtl" : "ltr",
          textAlign: isRTL ? "right" : "left",
          boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.1)",
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={() => setOpen((o) => !o)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      >
        <span className="truncate">{currentLabel}</span>
        <ChevronDown
          size={15}
          className="ms-1 shrink-0 transition-transform duration-150"
          style={{ transform: open ? "rotate(180deg)" : undefined }}
          color={chevronColor}
        />
      </button>

      <label
        className="floating-label absolute pointer-events-none whitespace-nowrap overflow-hidden text-ellipsis transition-all duration-200 ease-out"
        style={{
          top: isRaised ? 1 : "50%",
          transform: "translateY(-50%)",
          ...(isRTL ? { right: 9, left: "auto" } : { left: 9, right: "auto" }),
          fontSize: isRaised ? Math.round(fontSize * 0.75 * 10) / 10 : fontSize,
          padding: isRaised ? "0 5px" : "0 6px",
          letterSpacing: isRaised ? "0.02em" : undefined,
          zIndex: 2,
          color: isActive ? floatingLabelActiveTextColor : floatingLabelTextColor,
          borderRadius: floatingLabelRadius,
          borderStyle: floatingLabelBorderColor ? "solid" : "none",
          borderColor: floatingLabelBorderColor,
          borderWidth: floatingLabelBorderWidth,
          backgroundColor: floatingLabelBg,
        }}
      >
        {label}
      </label>

      {open &&
        menuPos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={listRef}
            role="listbox"
            dir={isRTL ? "rtl" : "ltr"}
            className="scrollbar-recessed fixed z-[10000] p-1 border max-h-56 overflow-auto"
            style={{
              left: menuPos.left,
              top: menuPos.top,
              minWidth: menuPos.minWidth,
              backgroundColor: menuBg,
              borderRadius: menuRadius,
              borderStyle: "solid",
              borderColor: menuBorderColor,
              borderWidth: menuBorderWidth,
              boxShadow: "0 14px 36px rgba(0, 0, 0, 0.65)",
              direction: isRTL ? "rtl" : "ltr",
            }}
          >
            {options.map((opt) => {
              const active = opt === value;
              return (
                <button
                  key={opt}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                    buttonRef.current?.focus();
                  }}
                  className={cn(
                    "w-full px-2.5 py-2 rounded-[6px] text-[12px] font-mono uppercase cursor-pointer flex items-center justify-between gap-2 transition-colors",
                    active ? "font-semibold" : "font-normal"
                  )}
                  style={{
                    direction: isRTL ? "rtl" : "ltr",
                    backgroundColor: active ? menuActiveBg : "transparent",
                    color: active ? menuActiveTextColor : menuTextColor,
                  }}
                  onMouseEnter={(e) => {
                    if (!active)
                      e.currentTarget.style.backgroundColor = menuHoverBg;
                  }}
                  onMouseLeave={(e) => {
                    if (!active)
                      e.currentTarget.style.backgroundColor = "transparent";
                  }}
                >
                  <span className="truncate">{t(opt)}</span>
                  {active && <Check size={12} />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
};

// --- Color Preview Box ---

type ColorPreviewBoxProps = {
  label?: string;
  height?: string | number;
  width?: string | number;
  bg?: string;
  borderColor?: string;
  borderWidth?: string | number;
  radius?: string | number;
  fontSize?: string | number;
  fontWeight?: string | number;
  fontColor?: string;
};

export const ColorPreviewBox: React.FC<ColorPreviewBoxProps> = ({
  label,
  height,
  width,
  bg,
  borderColor,
  borderWidth,
  radius,
  fontSize,
  fontWeight,
  fontColor,
}) => {
  return (
    <div
      className="relative flex items-center justify-center mt-2 overflow-hidden"
      style={{
        width,
        height,
        borderRadius: radius,
        borderStyle: "solid",
        borderColor,
        borderWidth,
        backgroundImage: CHECKERBOARD_CSS,
        backgroundSize: "8px 8px",
        backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0",
      }}
    >
      <div
        className="absolute inset-0 flex items-center justify-center font-mono uppercase transition-all"
        style={{
          pointerEvents: "none",
          userSelect: "none",
          backgroundColor: bg,
          color: fontColor,
          fontSize,
          fontWeight,
        }}
      >
        {label}
      </div>
    </div>
  );
};

// --- Custom Slider ---

export interface CustomSliderProps {
  id: string;
  min?: number;
  max?: number;
  step?: number;
  value: number;
  onValueChange: (value: number) => void;
  disabled?: boolean;
  trackHeight?: string;
  thumbWidth?: string;
  thumbHeight?: string;
  width?: string;
  trackBorderRadius?: string;
  trackBorderWidth?: string;
  trackBorderColor?: string;
  thumbBorderRadius?: string;
  thumbBorderWidth?: string;
  colorTrackBackground?: string;
  trackBackgroundSize?: string;
  trackBackgroundPosition?: string;
  colorFillDefault?: string;
  colorFillHover?: string;
  colorFillActive?: string;
  colorThumbDefault?: string;
  colorThumbHover?: string;
  colorThumbActive?: string;
  colorThumbBorderDefault?: string;
  colorThumbBorderHover?: string;
  colorThumbBorderActive?: string;
  ariaLabel?: string;
  isRTL?: boolean;
  keyStep?: number;
}

export function CustomSlider({
  min = 0,
  max = 100,
  step = 1,
  value,
  onValueChange,
  disabled = false,
  trackHeight = "8px",
  thumbWidth = "20px",
  thumbHeight = "20px",
  width = "100%",
  trackBorderRadius = "8px",
  trackBorderWidth = "0px",
  trackBorderColor = "transparent",
  thumbBorderRadius = "50%",
  thumbBorderWidth = "2px",
  colorTrackBackground = "#181818",
  trackBackgroundSize,
  trackBackgroundPosition,
  colorFillDefault = "#00A2FA",
  colorFillHover = "#39BDFF",
  colorFillActive = "#39BDFF",
  colorThumbDefault = "#242424",
  colorThumbHover = "#181818",
  colorThumbActive = "#242424",
  colorThumbBorderDefault = "#00A2FA",
  colorThumbBorderHover = "#39BDFF",
  colorThumbBorderActive = "#FFFFFF",
  ariaLabel = "slider",
  isRTL = false,
  keyStep = 1,
}: CustomSliderProps) {
  const sliderRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [sliderWidth, setSliderWidth] = useState(0);

  const DEAD_ZONE = 8;

  const updateSliderWidth = useCallback(() => {
    if (sliderRef.current) {
      setSliderWidth(sliderRef.current.clientWidth);
    }
  }, []);

  useEffect(() => {
    updateSliderWidth();
    const ro =
      typeof ResizeObserver !== "undefined" && sliderRef.current
        ? new ResizeObserver(updateSliderWidth)
        : null;
    if (ro && sliderRef.current) {
      ro.observe(sliderRef.current);
    }
    window.addEventListener("resize", updateSliderWidth);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateSliderWidth);
    };
  }, [updateSliderWidth]);

  const percentage = ((value - min) / Math.max(1, max - min)) * 100;

  const handleInteraction = useCallback(
    (clientX: number) => {
      if (disabled || !sliderRef.current) return;
      const rect = sliderRef.current.getBoundingClientRect();
      const effectiveWidth = Math.max(1, rect.width - DEAD_ZONE * 2);
      const rawPct = isRTL
        ? ((rect.right - clientX - DEAD_ZONE) / effectiveWidth) * 100
        : ((clientX - rect.left - DEAD_ZONE) / effectiveWidth) * 100;

      const clampedPct = Math.max(0, Math.min(100, rawPct));
      let newValue = min + (clampedPct / 100) * (max - min);
      if (step !== 0) newValue = Math.round(newValue / step) * step;
      newValue = Math.max(min, Math.min(max, Number(newValue.toFixed(2))));
      onValueChange(newValue);
    },
    [disabled, min, max, step, onValueChange, isRTL]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    draggingRef.current = true;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Fallback safely
    }
    handleInteraction(e.clientX);
    sliderRef.current?.focus();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    handleInteraction(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Already released
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (
      e.key === "ArrowLeft" ||
      e.key === "ArrowRight" ||
      e.key === "ArrowUp" ||
      e.key === "ArrowDown"
    ) {
      e.preventDefault();
      const direction =
        (e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : -1) *
        (isRTL ? -1 : 1);
      const inc = keyStep ?? step;
      const newValue = Math.max(min, Math.min(max, value + direction * inc));
      onValueChange(newValue);
    } else if (e.key === "Home") {
      e.preventDefault();
      onValueChange(min);
    } else if (e.key === "End") {
      e.preventDefault();
      onValueChange(max);
    }
  };

  const fillColor =
    isDragging || isFocused
      ? colorFillActive
      : isHovered
      ? colorFillHover
      : colorFillDefault;
  const thumbColor =
    isDragging || isFocused
      ? colorThumbActive
      : isHovered
      ? colorThumbHover
      : colorThumbDefault;
  const thumbBorderColor =
    isDragging || isFocused
      ? colorThumbBorderActive
      : isHovered
      ? colorThumbBorderHover
      : colorThumbBorderDefault;

  const usableWidth = Math.max(sliderWidth - DEAD_ZONE * 2, 0);
  const computedFillWidth = (percentage / 100) * usableWidth;
  const parsedThumbWidth = parseFloat(thumbWidth.replace("px", "")) || 16;

  return (
    <div className="w-full">
      <div
        ref={sliderRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onMouseEnter={() => !disabled && setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onKeyDown={handleKeyDown}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        tabIndex={disabled ? -1 : 0}
        role="slider"
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-disabled={disabled}
        dir={isRTL ? "rtl" : "ltr"}
        className="relative flex items-center outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full"
        style={{
          width,
          height: thumbHeight,
          cursor: disabled ? "not-allowed" : "pointer",
          touchAction: "none",
        }}
      >
        <div
          style={{
            position: "absolute",
            height: trackHeight,
            top: "50%",
            transform: "translateY(-50%)",
            width: "100%",
            boxSizing: "border-box",
            ...(trackBackgroundSize || trackBackgroundPosition
              ? {
                  backgroundImage: colorTrackBackground,
                  backgroundSize: trackBackgroundSize,
                  backgroundPosition: trackBackgroundPosition,
                }
              : {
                  background: colorTrackBackground,
                }),
            borderRadius: trackBorderRadius,
            border: `${trackBorderWidth} solid ${trackBorderColor}`,
            zIndex: 1,
          }}
        />
        <div
          style={{
            position: "absolute",
            height: trackHeight,
            top: "50%",
            transform: "translateY(-50%)",
            width: `${percentage}%`,
            ...(isRTL ? { right: 0 } : { left: 0 }),
            background: fillColor,
            borderRadius: trackBorderRadius,
            zIndex: 2,
          }}
        />
        <div
          style={{
            position: "absolute",
            width: thumbWidth,
            height: thumbHeight,
            borderRadius: thumbBorderRadius,
            top: "50%",
            transform: "translateY(-50%)",
            background: thumbColor,
            border: `${thumbBorderWidth} solid ${thumbBorderColor}`,
            boxShadow: isHovered
              ? "0 4px 10px rgba(0,0,0,0.4)"
              : "0 2px 6px rgba(0,0,0,0.28)",
            transition: "box-shadow 0.15s ease, border-color 0.15s ease",
            zIndex: 3,
            pointerEvents: "none",
            ...(isRTL
              ? {
                  right: `calc(${DEAD_ZONE}px + ${computedFillWidth}px - ${
                    parsedThumbWidth / 2
                  }px)`,
                }
              : {
                  left: `calc(${DEAD_ZONE}px + ${computedFillWidth}px - ${
                    parsedThumbWidth / 2
                  }px)`,
                }),
          }}
        />
      </div>
    </div>
  );
}
