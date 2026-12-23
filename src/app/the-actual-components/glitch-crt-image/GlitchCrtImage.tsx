"use client";

import React, { useEffect, useState } from "react";
import {
  GlitchSlice,
  PhosphorPattern,
  buildCrtScanlineGradient,
  buildPhosphorOverlayPattern,
  clampRange,
  clampUnit,
  computeRgbOffsets,
  generateGlitchSlices,
} from "./glitchCrtUtils";
import { cn } from "@/lib/utils";

export interface GlitchCrtImageProps {
  /** Image source URL or local asset path */
  src: string;
  /** Accessible alt description */
  alt?: string;
  /** Interaction mode activating dynamic slice glitches */
  trigger?: "hover" | "click" | "always" | "interval";
  /** Chromatic split & horizontal slice displacement intensity [0..1] */
  intensity?: number;
  /** Glitch refresh speed multiplier [0.2..3] */
  speed?: number;
  /** Horizontal phosphor scanline darkness [0..0.8] */
  scanlineOpacity?: number;
  /** Vertical spacing in CSS pixels between scanlines [2..8] */
  scanlinePitch?: number;
  /** Toggle RGB phosphor triad micro-grille & CRT enhancement */
  phosphorTint?: boolean;
  /** Explicit phosphor aperture pattern ('triad', 'grid', or 'none') */
  phosphorPattern?: PhosphorPattern;
  /** Multiplier for chromatic RGB ghost channel separation */
  rgbSplitSpread?: number;
  /** Strength of curved cathode-tube corner vignette [0..0.95] */
  vignetteOpacity?: number;
  /** Optional phosphor color wash blended softly over the screen */
  tintColor?: string;
  /** Animated CRT static / grain noise opacity [0..0.5] */
  noiseOpacity?: number;
  /** Simulated CRT tube glass curvature bezel & glare highlight [0..1] */
  curvature?: number;
  /** Subtle optical zoom multiplier applied while active */
  hoverZoom?: number;
  /** Cycle period (ms) between automatic bursts when trigger='interval' */
  intervalMs?: number;
  /** Number of torn horizontal glitch bands when active */
  sliceCount?: number;
  /** CSS aspect ratio of the CRT monitor viewport */
  aspectRatio?: string;
  /** Outer bezel corner radius */
  borderRadius?: string;
  /** Optional custom outer frame border color */
  borderColor?: string;
  /** Optional background color behind the phosphor image plane */
  backgroundColor?: string;
  /** Optional caption bar background override */
  captionBackground?: string;
  /** Optional subtle label displayed along bottom bezel */
  caption?: string;
  className?: string;
  onGlitchStart?: () => void;
}

export default function GlitchCrtImage({
  src,
  alt = "CRT glitch image",
  trigger = "hover",
  intensity = 0.65,
  speed = 1,
  scanlineOpacity = 0.34,
  scanlinePitch = 3,
  phosphorTint = true,
  phosphorPattern,
  rgbSplitSpread = 1,
  vignetteOpacity = 0.72,
  tintColor,
  noiseOpacity = 0,
  curvature = 0,
  hoverZoom = 1,
  intervalMs = 2600,
  sliceCount = 6,
  aspectRatio = "16 / 10",
  borderRadius = "14px",
  borderColor,
  backgroundColor = "#080808",
  captionBackground,
  caption,
  className,
  onGlitchStart,
}: GlitchCrtImageProps) {
  const [hovered, setHovered] = useState(false);
  const [clickedActive, setClickedActive] = useState(false);
  const [intervalBurst, setIntervalBurst] = useState(false);
  const [tick, setTick] = useState(1);

  const safeIntensity = clampUnit(intensity);
  const safeNoise = clampRange(noiseOpacity, 0, 0.5);
  const safeCurvature = clampRange(curvature, 0, 1);
  const safeVignette = clampRange(vignetteOpacity, 0, 0.95);
  const safeZoom = clampRange(hoverZoom, 1, 1.18);
  const resolvedPattern: PhosphorPattern =
    phosphorPattern ?? (phosphorTint ? "triad" : "none");

  useEffect(() => {
    if (trigger !== "interval") {
      setIntervalBurst(false);
      return;
    }
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const safePeriod = Math.max(700, intervalMs);
    const burstDuration = Math.max(340, Math.round(safePeriod * 0.36));
    let timeoutId: number | undefined;

    const triggerBurst = () => {
      setIntervalBurst(true);
      onGlitchStart?.();
      timeoutId = window.setTimeout(() => {
        setIntervalBurst(false);
      }, burstDuration);
    };

    triggerBurst();
    const id = window.setInterval(triggerBurst, safePeriod);
    return () => {
      window.clearInterval(id);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [trigger, intervalMs, onGlitchStart]);

  const isActive =
    trigger === "always" ||
    (trigger === "hover" && hovered) ||
    (trigger === "click" && clickedActive) ||
    (trigger === "interval" && intervalBurst);

  useEffect(() => {
    if (!isActive) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const stepMs = Math.max(45, Math.round(95 / Math.max(0.25, speed)));
    const id = window.setInterval(() => {
      setTick((prev) => prev + 1);
    }, stepMs);

    return () => window.clearInterval(id);
  }, [isActive, speed]);

  const slices: GlitchSlice[] = isActive
    ? generateGlitchSlices(19, tick, sliceCount, safeIntensity)
    : [];
  const rgb = computeRgbOffsets(tick, safeIntensity, isActive, rgbSplitSpread);
  const scanlineGradient = buildCrtScanlineGradient(
    scanlineOpacity,
    scanlinePitch
  );
  const overlayBackgroundImage = buildPhosphorOverlayPattern(
    resolvedPattern,
    scanlineGradient
  );
  const imageZoomTransform =
    isActive && safeZoom > 1.001 ? `scale(${safeZoom})` : undefined;

  const activateOnce = () => {
    onGlitchStart?.();
    if (trigger === "click") {
      setClickedActive((v) => !v);
    }
  };

  return (
    <div
      role={trigger === "click" ? "button" : undefined}
      tabIndex={trigger === "click" ? 0 : undefined}
      data-active={isActive ? "true" : "false"}
      data-trigger={trigger}
      onClick={activateOnce}
      onKeyDown={(e) => {
        if (trigger === "click" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          activateOnce();
        }
      }}
      onPointerEnter={() => {
        setHovered(true);
        if (trigger === "hover") onGlitchStart?.();
      }}
      onPointerLeave={() => {
        setHovered(false);
      }}
      style={{
        aspectRatio,
        borderRadius,
        backgroundColor,
        borderColor,
      }}
      className={cn(
        "relative w-full overflow-hidden border border-white/15 bg-[#080808] shadow-[0_18px_42px_rgba(0,0,0,0.58)] select-none",
        trigger === "click" &&
          "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      {/* Base raster frame */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="block h-full w-full object-cover transition-transform duration-300"
        style={{
          transform: imageZoomTransform,
          filter: phosphorTint
            ? `contrast(${1.06 + safeIntensity * 0.08}) saturate(${
                1.08 + safeIntensity * 0.14
              })`
            : undefined,
        }}
      />

      {/* Red / Cyan RGB chromatic split ghosts */}
      <img
        src={src}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover mix-blend-screen"
        style={{
          opacity: isActive ? 0.42 : 0.14,
          transform: `translate3d(${rgb.rx}px, ${rgb.ry}px, 0)${
            imageZoomTransform ? ` ${imageZoomTransform}` : ""
          }`,
          filter: "saturate(1.7) hue-rotate(-28deg)",
        }}
      />
      <img
        src={src}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover mix-blend-screen"
        style={{
          opacity: isActive ? 0.42 : 0.14,
          transform: `translate3d(${rgb.bx}px, ${rgb.by}px, 0)${
            imageZoomTransform ? ` ${imageZoomTransform}` : ""
          }`,
          filter: "saturate(1.7) hue-rotate(152deg)",
        }}
      />

      {/* Horizontal slice displacements */}
      {isActive &&
        slices.map((slice, idx) => (
          <img
            key={idx}
            src={src}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            style={{
              clipPath: `inset(${slice.topPct}% 0 ${slice.bottomPct}% 0)`,
              transform: `translate3d(${slice.offsetX}px, ${slice.offsetY}px, 0)${
                imageZoomTransform ? ` ${imageZoomTransform}` : ""
              }`,
              filter: `hue-rotate(${slice.hueRotateDeg}deg) contrast(1.18)`,
            }}
          />
        ))}

      {/* Optional Phosphor Wash Tint */}
      {tintColor && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-color"
          style={{
            backgroundColor: tintColor,
            opacity: 0.45,
          }}
        />
      )}

      {/* Optional Animated CRT Grain / Static Noise */}
      {safeNoise > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-overlay"
          style={{
            opacity: safeNoise,
            backgroundImage:
              "repeating-radial-gradient(circle at 17% 32%, rgba(255,255,255,0.65) 0, rgba(0,0,0,0.65) 1px, transparent 2px)",
            backgroundSize: "6px 6px",
            backgroundPosition: `${(tick * 13) % 24}px ${(tick * 19) % 24}px`,
          }}
        />
      )}

      {/* CRT Phosphor aperture grille + scanlines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: overlayBackgroundImage,
        }}
      />

      {/* Optical glass vignette + optional barrel tube curvature glare */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            safeCurvature > 0
              ? `radial-gradient(ellipse at 28% 18%, rgba(255,255,255,${(
                  0.14 * safeCurvature
                ).toFixed(3)}) 0%, transparent 48%), radial-gradient(ellipse at center, transparent ${
                  Math.round(58 - safeCurvature * 10)
                }%, rgba(0, 0, 0, ${safeVignette.toFixed(3)}) 100%)`
              : `radial-gradient(ellipse at center, transparent 58%, rgba(0, 0, 0, ${safeVignette.toFixed(
                  3
                )}) 100%)`,
          boxShadow:
            safeCurvature > 0
              ? `inset 0 0 ${Math.round(28 + safeCurvature * 24)}px rgba(0, 0, 0, ${Math.min(
                  0.92,
                  safeVignette + safeCurvature * 0.14
                ).toFixed(2)}), inset 0 1px 0 rgba(255,255,255,${(
                  0.18 * safeCurvature
                ).toFixed(2)})`
              : "inset 0 0 28px rgba(0, 0, 0, 0.65)",
        }}
      />

      {caption && (
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between px-4 py-3 text-xs font-medium tracking-wide text-white/95",
            !captionBackground && "bg-gradient-to-t from-black/85 via-black/45 to-transparent"
          )}
          style={captionBackground ? { background: captionBackground } : undefined}
        >
          <span>{caption}</span>
        </div>
      )}
    </div>
  );
}
