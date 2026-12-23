"use client";

import React, { useId } from "react";
import {
  NAMER_SVG_HEIGHT,
  NAMER_SVG_VIEWBOX,
  NAMER_SVG_WIDTH,
  getNamerSvgPaths,
} from "./namerMarkVectors";

export interface NamerLogoSvgProps {
  /** Render fill style: Namer UI signature gradient, clean currentColor monochrome, or crisp outline */
  variant?: "gradient" | "solid" | "outline";
  /** Gradient color stops (defaults to Namer UI gradient: #4776cb, #a19fe5, #6cc606) */
  gradientColors?: [string, string, string];
  className?: string;
  width?: number | string;
  height?: number | string;
  ariaLabel?: string;
}

const GLYPH_PATHS = getNamerSvgPaths();

export default function NamerLogoSvg({
  variant = "gradient",
  gradientColors = ["#4776cb", "#a19fe5", "#6cc606"],
  className = "",
  width,
  height,
  ariaLabel = "נמר",
}: NamerLogoSvgProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `namer-svg-grad-${reactId}`;

  const fillValue =
    variant === "gradient"
      ? `url(#${gradId})`
      : variant === "solid"
        ? "currentColor"
        : "none";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={NAMER_SVG_VIEWBOX}
      width={width}
      height={height}
      role="img"
      aria-label={ariaLabel}
      data-testid="namer-svg-mark"
      className={className}
      style={{
        aspectRatio: `${NAMER_SVG_WIDTH} / ${NAMER_SVG_HEIGHT}`,
        display: "block",
      }}
    >
      {(variant === "gradient" || variant === "outline") && (
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={gradientColors[0]} />
            <stop offset="50%" stopColor={gradientColors[1]} />
            <stop offset="100%" stopColor={gradientColors[2]} />
          </linearGradient>
        </defs>
      )}
      <g>
        {GLYPH_PATHS.map((glyph) => (
          <path
            key={glyph.id}
            d={glyph.d}
            fill={fillValue}
            stroke={variant === "outline" ? `url(#${gradId})` : undefined}
            strokeWidth={variant === "outline" ? 3.5 : undefined}
            strokeLinejoin="round"
          />
        ))}
      </g>
    </svg>
  );
}
