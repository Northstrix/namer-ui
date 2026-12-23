"use client";

import React from "react";
import KineticFanLoop, { type KineticFanItem } from "./KineticFanLoop";

const PREVIEW_ITEMS: KineticFanItem[] = [
  { id: "it-depends-1", eyebrow: "Question", label: "Can CSS do smooth 3D?", detail: "It depends." },
  { id: "it-depends-2", eyebrow: "Question", label: "Should I add a shader?", detail: "It depends." },
  { id: "it-depends-3", eyebrow: "Timeline · 01", label: "Namer UI Core Kit", detail: "MIT" },
  { id: "it-depends-4", eyebrow: "Timeline · 02", label: "Pure Grayscale Obsidian", detail: "R=G=B" },
  { id: "it-depends-5", eyebrow: "Timeline · 03", label: "EN · עב · ES", detail: "Tri-Lingual" },
  { id: "it-depends-6", eyebrow: "Question", label: "Keep animations smooth?", detail: "Always." },
];

export default function KineticFanLoopPreviewDemo() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-white p-3">
      <KineticFanLoop
        items={PREVIEW_ITEMS}
        height="220px"
        fanSpreadDeg={18}
        radiusPx={160}
        intervalMs={2100}
        accentColor="#4776cb"
        backgroundColor="#fafafa"
        borderColor="#dcdcdc"
        horizonBorderColor="rgba(0,0,0,0.08)"
        cardBackgroundColor="#f2f2f2"
        activeCardBackgroundColor="#ffffff"
        cardBorderColor="#dcdcdc"
        activeCardTextColor="#111111"
        inactiveCardTextColor="#555555"
        detailTextColor="#555555"
        eyebrowColor="#737373"
        stepperBackgroundColor="#ffffff"
        stepperTextColor="#262626"
      />
    </div>
  );
}
