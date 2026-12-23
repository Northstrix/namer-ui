"use client";

import React from "react";
import VhsPack from "./VhsPack";

export default function VhsPackPreviewDemo() {
  return (
    <div className="h-full w-full overflow-hidden">
      <div className="h-full w-full scale-[1.1] transform-gpu">
        <VhsPack
          src="/assets/aistudio/landscape.jpg"
          alt="VHS Pack analog tape and CRT preview"
          fit="cover"
          aspectRatio="auto"
          borderRadius="0px"
          borderColor="transparent"
          enabledEffects={{
            vhsMagneticTape: true,
            vhsTrackingSync: true,
            crtScanlines: true,
            crtTubeOptics: false,
          }}
          values={{
            crtTubeOptics: {
              curvature: 0,
              vignette: 0.18,
              glassGlare: 0.16,
            },
          }}
          className="h-full w-full border-0 shadow-none"
        />
      </div>
    </div>
  );
}
