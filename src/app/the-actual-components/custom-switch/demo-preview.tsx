"use client";

import React, { useState } from "react";
import CustomSwitch from "@/app/the-actual-components/custom-switch/CustomSwitch";

export default function CustomSwitchPreview() {
  const [active, setActive] = useState(true);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-white p-6">
      <div className="flex items-center gap-4 rounded-xl border border-zinc-200 bg-white px-6 py-4 shadow-[0_2px_10px_rgba(0,0,0,0.06)]">
        <span className="text-sm font-medium text-zinc-900">Power</span>
        <CustomSwitch
          checked={active}
          onChange={setActive}
          accentColor="#00a2fa"
          trackColor="#202024"
          trackHoverColor="#2a2a30"
          knobColor="#d9dce2"
          knobActiveColor="#ffffff"
          offTextColor="#8a919c"
          onTextColor="rgba(0, 0, 0, 0.8)"
          borderColor="rgba(0, 0, 0, 0.14)"
          ledGlow={true}
        />
      </div>
    </div>
  );
}
