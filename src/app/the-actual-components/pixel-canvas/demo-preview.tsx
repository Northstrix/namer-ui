"use client";

import React from "react";
import PixelCanvas from "./PixelCanvas";
import { Sparkles } from "lucide-react";

export default function PixelCanvasPreviewDemo() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-white p-4">
      <PixelCanvas
        colors={["#4776cb", "#a19fe5", "#6cc606"]}
        gap={6}
        speed={40}
        active
        backgroundColor="#fafafa"
        borderColor="#dcdcdc"
        activeBorderColor="#4776cb"
        className="h-full w-full min-h-[190px]"
      >
        <div className="flex flex-col items-center gap-2 rounded-xl border border-[#e0e0e0] bg-white/90 px-5 py-3.5 text-center backdrop-blur-sm">
          <Sparkles className="h-6 w-6 text-[#4776cb]" />
          <span className="text-sm font-semibold tracking-tight text-[#171717]">
            Pixel Canvas
          </span>
        </div>
      </PixelCanvas>
    </div>
  );
}
