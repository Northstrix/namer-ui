"use client";

import React from "react";
import StuddedTorusKnot from "./StuddedTorusKnot";

export default function StuddedTorusKnotPreviewDemo() {
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#f7f7f7]">
      <StuddedTorusKnot
        p={2}
        q={3}
        radius={1.0}
        tube={0.34}
        studRows={38}
        studPerRing={6}
        studHeight={0.25}
        studRadius={0.11}
        knotColor="#b4b4b4"
        studColor="#4776cb"
        backgroundColor="#f7f7f7"
        metalness={0.82}
        roughness={0.44}
        autoRotateSpeed={0.35}
        showStars={true}
        starCount={140}
        starColor="#4776cb"
        starSize={0.95}
        height="100%"
      />
    </div>
  );
}
