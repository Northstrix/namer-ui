"use client";

import React from "react";
import Mossy3DText from "./Mossy3DText";

export default function Mossy3DTextPreviewDemo() {
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#f7f7f7]">
      <Mossy3DText
        text="נמר"
        height="100%"
        ropeCount={6}
        mossDensity={240}
        neutralColor="#b8b8b8"
        gridNeutralColor="#cfcfcf"
      />
    </div>
  );
}
