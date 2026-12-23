"use client";

import React, { useEffect, useId, useState } from "react";
import {
  computeCustomSwitchWordFit,
  computeSwitchWordBaseSize,
  type InkMetrics,
} from "./customSwitchUtils";

export interface CustomSwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  onText?: string;
  offText?: string;
  isRTL?: boolean;
  disabled?: boolean;
  accentColor?: string;
  trackColor?: string;
  trackHoverColor?: string;
  knobColor?: string;
  knobActiveColor?: string;
  onTextColor?: string;
  offTextColor?: string;
  labelColor?: string;
  borderColor?: string;
  width?: number;
  height?: number;
  inset?: number;
  ledGlow?: boolean;
  className?: string;
}

declare global {
  interface Window {
    __kvTglInk?: Map<string, InkMetrics>;
    __kvTglFam?: string | null;
    __kvTglCx?: CanvasRenderingContext2D | null;
    __kvTglFontHooked?: boolean;
    __kvTglDprWatch?: boolean;
  }
}

export const CustomSwitch: React.FC<CustomSwitchProps> = ({
  checked,
  defaultChecked = false,
  onChange,
  label,
  onText = "ON",
  offText = "OFF",
  isRTL = false,
  disabled = false,
  accentColor = "#00a2fa",
  trackColor = "#202024",
  trackHoverColor = "#2a2a30",
  knobColor = "#d9dce2",
  knobActiveColor = "#ffffff",
  onTextColor = "rgba(0, 0, 0, 0.78)",
  offTextColor = "#8a919c",
  labelColor = "#a3a3a3",
  borderColor,
  width = 66,
  height = 28,
  inset = 3,
  ledGlow = false,
  className = "",
}) => {
  const isControlled = checked !== undefined;
  const [internalChecked, setInternalChecked] = useState(defaultChecked);
  const currentChecked = isControlled ? !!checked : internalChecked;

  const [, setFontTick] = useState(0);
  const labelId = useId();

  useEffect(() => {
    const bump = () => setFontTick((x) => x + 1);
    window.addEventListener("kv-tgl-fonts", bump);
    if (
      typeof document !== "undefined" &&
      document.fonts &&
      typeof document.fonts.addEventListener === "function" &&
      !window.__kvTglFontHooked
    ) {
      window.__kvTglFontHooked = true;
      document.fonts.addEventListener("loadingdone", () => {
        window.__kvTglInk = new Map();
        window.__kvTglFam = null;
        window.dispatchEvent(new Event("kv-tgl-fonts"));
      });
    }
    if (typeof window !== "undefined" && window.matchMedia && !window.__kvTglDprWatch) {
      window.__kvTglDprWatch = true;
      const watch = () => {
        const mq = window.matchMedia(
          `(resolution: ${window.devicePixelRatio || 1}dppx)`
        );
        const h = () => {
          window.dispatchEvent(new Event("kv-tgl-fonts"));
          watch();
        };
        if (mq.addEventListener) mq.addEventListener("change", h, { once: true });
      };
      watch();
    }
    return () => window.removeEventListener("kv-tgl-fonts", bump);
  }, []);

  const knobSize = Math.max(12, height - inset * 2);
  const zoneW = Math.max(20, width - knobSize - inset * 3);
  const zoneH = Math.max(18, height);
  const innerW = Math.max(16, zoneW - 8);
  const sharedBase = computeSwitchWordBaseSize(onText, offText, height);

  const fontFam =
    typeof document !== "undefined" && document.body
      ? getComputedStyle(document.body).fontFamily || "sans-serif"
      : "sans-serif";

  const measureWord = (word: string) => {
    let metrics: InkMetrics | undefined;
    if (typeof window !== "undefined" && typeof document !== "undefined") {
      try {
        const cache = (window.__kvTglInk = window.__kvTglInk || new Map());
        const fam = (window.__kvTglFam = window.__kvTglFam || fontFam);
        const key = `${fam}|${word}`;
        if (!cache.has(key)) {
          const cx =
            window.__kvTglCx ||
            (window.__kvTglCx = document
              .createElement("canvas")
              .getContext("2d"));
          if (cx) {
            cx.font = `700 100px ${fam}`;
            cx.textAlign = "left";
            cx.textBaseline = "alphabetic";
            cx.direction = "ltr";
            const tm = cx.measureText(word);
            if (
              tm.width > 0 &&
              tm.actualBoundingBoxAscent + tm.actualBoundingBoxDescent > 0
            ) {
              cache.set(key, {
                l: tm.actualBoundingBoxLeft,
                r: tm.actualBoundingBoxRight,
                up: tm.actualBoundingBoxAscent,
                down: tm.actualBoundingBoxDescent,
              });
            }
          }
        }
        metrics = cache.get(key);
      } catch {
        // Fallback estimation inside computeCustomSwitchWordFit
      }
    }
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    return computeCustomSwitchWordFit(
      word,
      metrics,
      dpr,
      zoneW,
      zoneH,
      innerW,
      sharedBase
    );
  };

  const fOn = measureWord(onText);
  const fOff = measureWord(offText);

  const drawLabelSvg = (
    word: string,
    fit: ReturnType<typeof computeCustomSwitchWordFit>,
    color: string
  ) => (
    <svg
      className="kv-tgl__cv"
      viewBox={`0 0 ${zoneW} ${zoneH}`}
      aria-hidden="true"
      focusable="false"
      style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }}
    >
      <text
        x={fit.x}
        y={fit.y}
        fill={color}
        fontSize={fit.fontSize}
        fontWeight="700"
        letterSpacing={fit.letterSpacing || undefined}
        direction="ltr"
        textRendering="geometricPrecision"
        style={{ fontFamily: fontFam }}
      >
        {word}
      </text>
    </svg>
  );

  const handleToggle = (next: boolean) => {
    if (disabled) return;
    if (!isControlled) setInternalChecked(next);
    onChange?.(next);
  };

  const ringColor = borderColor ?? (currentChecked ? "rgba(255,255,255,0.24)" : "rgba(255,255,255,0.12)");
  const trackShadow =
    ledGlow && currentChecked
      ? `0 0 18px ${accentColor}55, inset 0 0 0 1px ${ringColor}, inset 0 -1px 2px rgba(0,0,0,0.22)`
      : borderColor
      ? currentChecked
        ? `inset 0 0 0 1px ${borderColor}, inset 0 -1px 2px rgba(0,0,0,0.22)`
        : `inset 0 0 0 1px ${borderColor}, inset 0 1px 3px rgba(0,0,0,0.65)`
      : undefined;

  return (
    <div
      data-testid="custom-switch-root"
      className={`inline-flex items-center justify-between gap-3 ${
        label ? "w-full" : ""
      } ${className}`.trim()}
      style={{ direction: isRTL ? "rtl" : "ltr" }}
    >
      {label && (
        <span
          id={labelId}
          className={`text-sm font-medium ${disabled ? "opacity-50" : ""}`}
          style={{ color: labelColor }}
        >
          {label}
        </span>
      )}
      <span
        className="kv-tgl"
        data-disabled={disabled ? "true" : "false"}
        style={
          {
            "--kv-tgl-dir": isRTL ? -1 : 1,
            "--kv-tgl-w": `${width}px`,
            "--kv-tgl-h": `${height}px`,
            "--kv-tgl-in": `${inset}px`,
            "--kv-tgl-k": `${knobSize}px`,
            "--kv-tgl-accent": accentColor,
            "--kv-tgl-track": trackColor,
            "--kv-tgl-track-hover": trackHoverColor,
            "--kv-tgl-knob": knobColor,
            "--kv-tgl-knob-active": knobActiveColor,
            "--kv-tgl-on-ink": onTextColor,
            "--kv-tgl-off-ink": offTextColor,
          } as React.CSSProperties
        }
      >
        <input
          type="checkbox"
          role="switch"
          className="kv-tgl__in"
          checked={currentChecked}
          disabled={disabled}
          aria-labelledby={label ? labelId : undefined}
          aria-label={!label ? `${onText} / ${offText}` : undefined}
          onChange={(e) => handleToggle(e.target.checked)}
        />
        <span
          className="kv-tgl__track"
          aria-hidden="true"
          style={trackShadow ? { boxShadow: trackShadow } : undefined}
        />
        <span className="kv-tgl__word kv-tgl__word--on" aria-hidden="true">
          {drawLabelSvg(onText, fOn, onTextColor)}
        </span>
        <span className="kv-tgl__word kv-tgl__word--off" aria-hidden="true">
          {drawLabelSvg(offText, fOff, offTextColor)}
        </span>
        <span className="kv-tgl__knob" aria-hidden="true" />
      </span>
    </div>
  );
};

export default CustomSwitch;
