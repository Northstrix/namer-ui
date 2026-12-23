"use client";

import React from "react";
import {
  AZULEJO_PALETTES,
  generateAzulejoMotifShapes,
} from "./azulejoMosaicUtils";

export default function AzulejoViewMosaicPreviewDemo() {
  const palette = AZULEJO_PALETTES.lisboa;
  const shapes = generateAzulejoMotifShapes("petal", palette);

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ backgroundColor: palette.base }}
      aria-label="Portuguese cobalt blue ceramic azulejo motif preview"
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        className="block h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="azulejo-preview-glaze" cx="28%" cy="22%" r="78%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
            <stop offset="52%" stopColor="#dbeafe" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#0b2a66" stopOpacity="0.16" />
          </radialGradient>
        </defs>
        {shapes.map((shape, idx) => {
          if (shape.kind === "rect") {
            return (
              <rect
                key={idx}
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
                key={idx}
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
                key={idx}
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
              key={idx}
              d={shape.d}
              fill={shape.fill}
              stroke={shape.stroke}
              strokeWidth={shape.strokeWidth}
              strokeLinecap={shape.strokeLinecap}
              opacity={shape.opacity}
            />
          );
        })}
        <rect
          x="0"
          y="0"
          width="100"
          height="100"
          fill="url(#azulejo-preview-glaze)"
          pointerEvents="none"
        />
      </svg>
    </div>
  );
}
