"use client";

import React, { useEffect, useState } from "react";
import SplitFlapBoard from "./SplitFlapBoard";

const BOARDS: string[][] = [
  ["{B} NAMER UI", "{P} OBSIDIAN", "{G} READY 3D"],
  ["{G} HELLO!", "{B} 12:45 PM", "{P} CRAFT UI"],
  ["{P} DESIGN", "{G} PHYSICS", "{B} VESTABOARD"],
];

export default function SplitFlapBoardPreview() {
  const [boardIdx, setBoardIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setBoardIdx((i) => (i + 1) % BOARDS.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex h-full w-full items-center justify-center bg-white p-4 sm:p-6">
      <div className="w-full max-w-[440px]">
        <SplitFlapBoard
          lines={BOARDS[boardIdx]}
          rows={3}
          cols={12}
          staggerMode="wave"
          spreadMs={320}
          stepDurationMs={64}
          headerLabel="STUDIO BOARD"
          chassisColor="#f7f7f7"
          borderColor="#d4d4d4"
          frameColor="#ebebeb"
          tileColor="#ffffff"
          upperTileColor="#ffffff"
          lowerTileColor="#f4f4f4"
          flapFrontColor="#fafafa"
          flapBackColor="#f0f0f0"
          seamColor="#d4d4d4"
          hingeColor="#b3b3b3"
          glyphColor="#141414"
          headerTextColor="#525252"
          buttonBackgroundColor="#ffffff"
          buttonTextColor="#171717"
        />
      </div>
    </div>
  );
}
