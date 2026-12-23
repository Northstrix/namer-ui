"use client";

import React, { useState } from "react";
import Mossy3DText from "./Mossy3DText";
import { useTranslation } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";
import {
  StudioButton,
  StudioCheckbox,
  StudioRadio,
  StudioSlider,
} from "@/components/studio/StudioControls";
import { RotateCcw } from "lucide-react";

export default function Mossy3DTextFullPageDemo() {
  const t = useTranslation();
  const isRTL = useIsRTL();
  const [text, setText] = useState("נמר");
  const [ropeCount, setRopeCount] = useState(7);
  const [mossEnabled, setMossEnabled] = useState(true);
  const [ropesEnabled, setRopesEnabled] = useState(true);
  const [showRetroGrid, setShowRetroGrid] = useState(true);
  const [dropTrigger, setDropTrigger] = useState(0);

  return (
    <div className="flex w-full flex-col gap-5 rounded-xl border border-border bg-surface-void p-4 sm:p-6">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-recessed p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="w-fit">
            <StudioRadio
              value={text}
              isRTL={isRTL}
              wrap={false}
              testIdPrefix="mossy-text-preset"
              options={[
                { value: "נמר", label: "נמר" },
                { value: "NAMER", label: "NAMER" },
                { value: "2026", label: "2026" },
              ]}
              onChange={(preset) => setText(preset)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StudioCheckbox
              testId="mossy-toggle-moss"
              label={mossEnabled ? t("mossy_3d_moss_on") : t("mossy_3d_moss_off")}
              checked={mossEnabled}
              isRTL={isRTL}
              accentColor="#6cc606"
              onChange={setMossEnabled}
            />

            <StudioCheckbox
              testId="mossy-toggle-ropes"
              label={ropesEnabled ? t("mossy_3d_ropes_on") : t("mossy_3d_ropes_off")}
              checked={ropesEnabled}
              isRTL={isRTL}
              accentColor="#00a2fa"
              onChange={setRopesEnabled}
            />

            <StudioCheckbox
              testId="mossy-toggle-grid"
              label={showRetroGrid ? t("mossy_3d_grid_on") : t("mossy_3d_grid_off")}
              checked={showRetroGrid}
              isRTL={isRTL}
              accentColor="#a19fe5"
              onChange={setShowRetroGrid}
            />
          </div>
        </div>

        {ropesEnabled && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
            <div className="w-56">
              <StudioSlider
                label={t("mossy_3d_ropes_label")}
                value={ropeCount}
                min={2}
                max={10}
                step={1}
                isRTL={isRTL}
                onChange={setRopeCount}
              />
            </div>

            <StudioButton
              testId="mossy-drop-ropes-btn"
              variant="primary"
              isRTL={isRTL}
              onClick={() => setDropTrigger((n) => n + 1)}
            >
              <span className="inline-flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t("mossy_3d_drop_ropes")}</span>
              </span>
            </StudioButton>
          </div>
        )}
      </div>

      <div className="relative overflow-hidden rounded-lg border border-border/60 bg-surface-recessed">
        <Mossy3DText
          text={text}
          ropeCount={ropeCount}
          ropesEnabled={ropesEnabled}
          mossEnabled={mossEnabled}
          showRetroGrid={showRetroGrid}
          dropTrigger={dropTrigger}
          height="360px"
        />
      </div>

      <p className="text-center text-xs text-muted-foreground">
        {t("mossy_3d_text_hint")}
      </p>
    </div>
  );
}
