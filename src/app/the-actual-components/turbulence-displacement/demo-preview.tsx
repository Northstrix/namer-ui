"use client";

import React from "react";
import TurbulenceDisplacement from "./TurbulenceDisplacement";

export default function TurbulenceDisplacementPreviewDemo() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-white p-5">
      <TurbulenceDisplacement
        trigger="always"
        turbulenceType="fractalNoise"
        baseFrequencyX={0.018}
        baseFrequencyY={0.032}
        numOctaves={3}
        restScale={14}
        activeScale={14}
        animateFlow={true}
        flowSpeed={0.85}
        backgroundColor="#f7f7f7"
        borderColor="#dcdcdc"
        activeBorderColor="#4776cb"
        borderRadius="14px"
        padding="22px 26px"
        className="w-full max-w-[340px]"
      >
        <div className="flex flex-col items-center gap-2 text-center select-none">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[#4776cb]" />
            <span className="h-3 w-3 rounded-full bg-[#a19fe5]" />
            <span className="h-3 w-3 rounded-full bg-[#6cc606]" />
          </div>
          <span className="text-3xl font-black tracking-tight text-[#141414]">
            LIQUID OPTICS
          </span>
          <span className="text-xs font-medium tracking-widest text-[#525252] uppercase">
            feTurbulence · SVG Filter
          </span>
        </div>
      </TurbulenceDisplacement>
    </div>
  );
}
