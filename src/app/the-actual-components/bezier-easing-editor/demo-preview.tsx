"use client";

import React, { useState } from "react";
import BezierEasingEditor from "./BezierEasingEditor";
import { ControlPoints } from "./bezierEasingUtils";

export default function BezierEasingEditorPreview() {
  const [points, setPoints] = useState<ControlPoints>([0.34, 1.56, 0.64, 1]);

  return (
    <div className="flex h-full w-full items-center justify-center bg-white p-3 sm:p-4">
      <div className="w-full max-w-[330px]">
        <BezierEasingEditor
          value={points}
          onChange={(next) => setPoints(next)}
          title="EASING CURVE"
          previewDurationMs={1050}
          surfaceColor="#ffffff"
          borderColor="#d4d4d4"
          plotBackgroundColor="#f8f8f8"
          gridColor="#e5e5e5"
          curveColor="#171717"
          controlBackgroundColor="#f2f2f2"
          activeControlBackgroundColor="#e6e6e6"
          textColor="#171717"
          mutedTextColor="#666666"
          shuttleTrackColor="#f2f2f2"
          inputBackgroundColor="#fafafa"
          accentColor="#4776cb"
        />
      </div>
    </div>
  );
}
