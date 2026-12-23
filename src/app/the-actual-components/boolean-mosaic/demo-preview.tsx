"use client";

import React from "react";
import BooleanMosaic from "./BooleanMosaic";
import type { BooleanOperator } from "./booleanMosaicUtils";

export interface BooleanMosaicPreviewDemoProps {
  operator?: BooleanOperator;
  cellSize?: number;
  label?: string;
  paused?: boolean;
}

export default function BooleanMosaicPreviewDemo({
  operator = "XOR",
  cellSize = 14,
  label,
  paused = false,
}: BooleanMosaicPreviewDemoProps = {}) {
  const symbolMap: Record<BooleanOperator, string> = {
    XOR: "^",
    AND: "&",
    OR: "|",
    NAND: "!&",
    XNOR: "!^",
  };
  const badgeText = label ?? `A ${symbolMap[operator]} B · BOOLEAN GRID`;

  return (
    <BooleanMosaic
      operator={operator}
      cellSize={cellSize}
      cellGap={2}
      speed={1}
      modulus={8}
      paused={paused}
      backgroundColor="#0a0a0a"
      idleCellRange={[18, 40]}
      borderRadius="0px"
      borderColor="transparent"
      hoverBorderColor="transparent"
      palette={["#4776cb", "#a19fe5", "#6cc606", "#39bdff"]}
      className="h-full w-full min-h-[200px] border-0"
    >
      <div className="rounded-xl border border-white/15 bg-[#0a0a0a]/85 px-4 py-2.5 text-center backdrop-blur-md">
        <span className="font-mono text-xs font-semibold tracking-wider text-zinc-100">
          {badgeText}
        </span>
      </div>
    </BooleanMosaic>
  );
}
