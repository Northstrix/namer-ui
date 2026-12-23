"use client";

import React from "react";
import GlitchCrtImage from "./GlitchCrtImage";

export default function GlitchCrtImagePreviewDemo() {
  return (
    <GlitchCrtImage
      src="/glitch-crt-image.jpg"
      trigger="always"
      intensity={0.55}
      speed={0.95}
      scanlineOpacity={0.22}
      vignetteOpacity={0.32}
      curvature={0.35}
      borderRadius="0px"
      borderColor="transparent"
      aspectRatio="auto"
      className="h-full w-full border-0 shadow-none"
    />
  );
}
