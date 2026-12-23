"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ColorMatrixMode,
  TurbulenceNoiseType,
  TurbulenceTrigger,
  resolveColorMatrixInstruction,
  sanitizeTurbulenceConfig,
} from "./turbulenceUtils";

export interface TurbulenceDisplacementProps {
  /** Content rendered inside the optical SVG filter stage (text, SVG art, images, cards) */
  children: React.ReactNode;
  /** Noise algorithm for <feTurbulence> (default: "fractalNoise") */
  turbulenceType?: TurbulenceNoiseType;
  /** Horizontal spatial noise frequency [0.001..0.25] (default: 0.016) */
  baseFrequencyX?: number;
  /** Vertical spatial noise frequency [0.001..0.25] (default: 0.028) */
  baseFrequencyY?: number;
  /** Fractal octave count [1..8] (default: 3) */
  numOctaves?: number;
  /** Deterministic PRNG seed for noise pattern (default: 7) */
  seed?: number;
  /** Interaction mode activating displacement ("hover", "click", or "always") */
  trigger?: TurbulenceTrigger;
  /** Resting displacement intensity in px (default: 0) */
  restScale?: number;
  /** Active displacement intensity in px (default: 34) */
  activeScale?: number;
  /** Optional <feColorMatrix> filter mode applied in the pipeline */
  colorMatrixMode?: ColorMatrixMode;
  /** Applies color matrix either to "graphic" output or "noise" field (default: "graphic") */
  colorMatrixTarget?: "graphic" | "noise";
  /** Intensity scalar used by contrast, saturate, or hueRotate modes (default: 1.55) */
  colorMatrixIntensity?: number;
  /** Shadow tint hex for "duotone" color matrix mode (default: "#080808") */
  duotoneShadowColor?: string;
  /** Highlight tint hex for "duotone" color matrix mode (default: "#00a2fa") */
  duotoneHighlightColor?: string;
  /** Continuously ripples turbulence frequency softly while active (default: true) */
  animateFlow?: boolean;
  /** Ripple speed multiplier when animateFlow is active (default: 1) */
  flowSpeed?: number;
  /** Surface container background fill color (default: "#0b0b0b") */
  backgroundColor?: string;
  /** Surface container border color (default: "#262626") */
  borderColor?: string;
  /** Highlight border color while distortion is active (default: "#4776cb") */
  activeBorderColor?: string;
  /** Corner radius of the outer stage container (default: "16px") */
  borderRadius?: string;
  /** Internal container padding (default: "24px") */
  padding?: string;
  /** Callback fired whenever active state toggles */
  onActiveChange?: (active: boolean) => void;
  className?: string;
  style?: React.CSSProperties;
}

export default function TurbulenceDisplacement({
  children,
  turbulenceType = "fractalNoise",
  baseFrequencyX = 0.016,
  baseFrequencyY = 0.028,
  numOctaves = 3,
  seed = 7,
  trigger = "hover",
  restScale = 0,
  activeScale = 34,
  colorMatrixMode = "none",
  colorMatrixTarget = "graphic",
  colorMatrixIntensity = 1.55,
  duotoneShadowColor = "#080808",
  duotoneHighlightColor = "#00a2fa",
  animateFlow = true,
  flowSpeed = 1,
  backgroundColor = "#0b0b0b",
  borderColor = "#262626",
  activeBorderColor = "#4776cb",
  borderRadius = "16px",
  padding = "24px",
  onActiveChange,
  className = "",
  style,
}: TurbulenceDisplacementProps) {
  const cleanId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const filterId = `namer-turb-${cleanId}`;

  const [hovered, setHovered] = useState(false);
  const [clickedActive, setClickedActive] = useState(false);

  const isActive =
    trigger === "always" ||
    (trigger === "hover" && hovered) ||
    (trigger === "click" && clickedActive);

  const cfg = useMemo(
    () =>
      sanitizeTurbulenceConfig({
        baseFrequencyX,
        baseFrequencyY,
        numOctaves,
        seed,
        restScale,
        activeScale,
      }),
    [baseFrequencyX, baseFrequencyY, numOctaves, seed, restScale, activeScale]
  );

  const colorInstruction = useMemo(
    () =>
      resolveColorMatrixInstruction(
        colorMatrixMode,
        colorMatrixIntensity,
        duotoneShadowColor,
        duotoneHighlightColor
      ),
    [colorMatrixMode, colorMatrixIntensity, duotoneShadowColor, duotoneHighlightColor]
  );

  const turbRef = useRef<SVGFETurbulenceElement | null>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement | null>(null);
  const currentScaleRef = useRef(isActive ? cfg.activeScale : cfg.restScale);

  const liveRef = useRef({
    isActive,
    restScale: cfg.restScale,
    activeScale: cfg.activeScale,
    fx: cfg.baseFrequencyX,
    fy: cfg.baseFrequencyY,
    animateFlow,
    flowSpeed,
  });
  liveRef.current = {
    isActive,
    restScale: cfg.restScale,
    activeScale: cfg.activeScale,
    fx: cfg.baseFrequencyX,
    fy: cfg.baseFrequencyY,
    animateFlow,
    flowSpeed,
  };

  useEffect(() => {
    onActiveChange?.(isActive);
  }, [isActive, onActiveChange]);

  useEffect(() => {
    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

    let rafId = 0;
    let lastTime = performance.now();
    let phase = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.002, (now - lastTime) / 1000));
      lastTime = now;
      const state = liveRef.current;

      const targetScale = state.isActive ? state.activeScale : state.restScale;
      if (prefersReducedMotion) {
        currentScaleRef.current = targetScale;
      } else {
        currentScaleRef.current +=
          (targetScale - currentScaleRef.current) * Math.min(1, dt * 11);
      }

      if (dispRef.current) {
        dispRef.current.setAttribute(
          "scale",
          currentScaleRef.current.toFixed(2)
        );
      }

      if (turbRef.current) {
        if (state.animateFlow && !prefersReducedMotion && currentScaleRef.current > 0.25) {
          phase += dt * state.flowSpeed * 2.1;
          const modX = state.fx + Math.sin(phase) * (state.fx * 0.22);
          const modY = state.fy + Math.cos(phase * 0.85) * (state.fy * 0.22);
          turbRef.current.setAttribute(
            "baseFrequency",
            `${Math.max(0.001, modX).toFixed(4)} ${Math.max(0.001, modY).toFixed(4)}`
          );
        } else {
          turbRef.current.setAttribute(
            "baseFrequency",
            `${state.fx.toFixed(4)} ${state.fy.toFixed(4)}`
          );
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleToggleClick = () => {
    if (trigger === "click") {
      setClickedActive((prev) => !prev);
    }
  };

  return (
    <div
      data-testid="turbulence-displacement-root"
      data-active={isActive ? "true" : "false"}
      onMouseEnter={() => {
        if (trigger === "hover") setHovered(true);
      }}
      onMouseLeave={() => {
        if (trigger === "hover") setHovered(false);
      }}
      onClick={handleToggleClick}
      onKeyDown={(e) => {
        if (trigger === "click" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          handleToggleClick();
        }
      }}
      role={trigger === "click" ? "button" : undefined}
      tabIndex={trigger === "click" ? 0 : undefined}
      className={`relative overflow-hidden transition-colors duration-200 ${
        trigger === "click" ? "cursor-pointer" : ""
      } ${className}`}
      style={{
        backgroundColor,
        border: `1px solid ${isActive ? activeBorderColor : borderColor}`,
        borderRadius,
        padding,
        ...style,
      }}
    >
      {/* Hidden SVG filter definition bound safely via unique useId() */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: "absolute", width: 0, height: 0, pointerEvents: "none" }}
      >
        <defs>
          <filter
            id={filterId}
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              ref={turbRef}
              type={turbulenceType}
              baseFrequency={`${cfg.baseFrequencyX} ${cfg.baseFrequencyY}`}
              numOctaves={cfg.numOctaves}
              seed={cfg.seed}
              result="turbNoise"
            />
            {colorInstruction.enabled && colorMatrixTarget === "noise" ? (
              <>
                <feColorMatrix
                  in="turbNoise"
                  type={colorInstruction.type}
                  values={colorInstruction.values}
                  result="gradedNoise"
                />
                <feDisplacementMap
                  ref={dispRef}
                  in="SourceGraphic"
                  in2="gradedNoise"
                  scale={isActive ? cfg.activeScale : cfg.restScale}
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </>
            ) : (
              <>
                <feDisplacementMap
                  ref={dispRef}
                  in="SourceGraphic"
                  in2="turbNoise"
                  scale={isActive ? cfg.activeScale : cfg.restScale}
                  xChannelSelector="R"
                  yChannelSelector="G"
                  result="displacedGraphic"
                />
                {colorInstruction.enabled && colorMatrixTarget === "graphic" ? (
                  <feColorMatrix
                    in={isActive ? "displacedGraphic" : "SourceGraphic"}
                    type={colorInstruction.type}
                    values={colorInstruction.values}
                  />
                ) : null}
              </>
            )}
          </filter>
        </defs>
      </svg>

      <div
        data-testid="turbulence-displacement-canvas"
        style={{
          filter: `url(#${filterId})`,
          willChange: "filter",
        }}
      >
        {children}
      </div>
    </div>
  );
}
