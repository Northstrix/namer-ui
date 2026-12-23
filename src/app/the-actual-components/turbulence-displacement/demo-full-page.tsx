"use client";

import React, { useState } from "react";
import TurbulenceDisplacement from "./TurbulenceDisplacement";
import {
  ColorMatrixMode,
  TurbulenceNoiseType,
  TurbulenceTrigger,
} from "./turbulenceUtils";
import { useTranslation } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";
import type { TranslationKey } from "@/lib/translations";
import NamerLogoSvg from "@/components/NamerLogoSvg";
import {
  StudioRadio,
  StudioSlider,
  StudioSwitch,
} from "@/components/studio/StudioControls";

const TRIGGER_LABELS: Record<TurbulenceTrigger, TranslationKey> = {
  hover: "turbulence_mode_hover",
  click: "turbulence_mode_click",
  always: "turbulence_mode_always",
};

const MATRIX_LABELS: Record<ColorMatrixMode, TranslationKey> = {
  none: "turbulence_matrix_none",
  contrast: "turbulence_matrix_contrast",
  duotone: "turbulence_matrix_duotone",
  hueRotate: "turbulence_matrix_hueRotate",
};

export default function TurbulenceDisplacementFullPageDemo() {
  const t = useTranslation();
  const isRTL = useIsRTL();
  const [trigger, setTrigger] = useState<TurbulenceTrigger>("hover");
  const [noiseType, setNoiseType] = useState<TurbulenceNoiseType>("fractalNoise");
  const [matrixMode, setMatrixMode] = useState<ColorMatrixMode>("none");
  const [activeScale, setActiveScale] = useState(34);
  const [freqX, setFreqX] = useState(0.018);
  const [animateFlow, setAnimateFlow] = useState(true);

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className="flex w-full flex-col gap-5 rounded-xl border border-border bg-surface-void p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <StudioRadio
            value={trigger}
            options={(["hover", "click", "always"] as const).map((mode) => ({
              value: mode,
              label: t(TRIGGER_LABELS[mode]),
            }))}
            onChange={setTrigger}
            isRTL={isRTL}
          />

          <StudioRadio
            value={noiseType}
            options={(["fractalNoise", "turbulence"] as const).map((kind) => ({
              value: kind,
              label: kind,
            }))}
            onChange={setNoiseType}
            isRTL={isRTL}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <StudioRadio
            value={matrixMode}
            options={(["none", "contrast", "duotone", "hueRotate"] as const).map(
              (cm) => ({
                value: cm,
                label: t(MATRIX_LABELS[cm]),
              })
            )}
            onChange={setMatrixMode}
            isRTL={isRTL}
          />

          <StudioSwitch
            label={
              animateFlow
                ? t("turbulence_flow_on")
                : t("turbulence_flow_off")
            }
            checked={animateFlow}
            onChange={setAnimateFlow}
            isRTL={isRTL}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StudioSlider
          label={t("turbulence_scale_label")}
          value={activeScale}
          min={6}
          max={72}
          step={2}
          onChange={setActiveScale}
          isRTL={isRTL}
        />

        <StudioSlider
          label={t("turbulence_freq_label")}
          value={freqX}
          min={0.004}
          max={0.06}
          step={0.002}
          formatValue={(v) => v.toFixed(3)}
          onChange={setFreqX}
          isRTL={isRTL}
        />
      </div>

      <TurbulenceDisplacement
        trigger={trigger}
        turbulenceType={noiseType}
        baseFrequencyX={freqX}
        baseFrequencyY={Number((freqX * 1.6).toFixed(4))}
        activeScale={activeScale}
        restScale={trigger === "always" ? activeScale : 0}
        colorMatrixMode={matrixMode}
        colorMatrixTarget="graphic"
        duotoneShadowColor="#080808"
        duotoneHighlightColor="#00a2fa"
        animateFlow={animateFlow}
        backgroundColor="#0c0c0c"
        borderColor="#262626"
        activeBorderColor="#00a2fa"
        padding="48px 24px"
        className="w-full"
      >
        <div className="flex flex-col items-center justify-center gap-4 text-center select-none">
          <NamerLogoSvg variant="gradient" width={140} />
          <div className="text-3xl sm:text-5xl font-black tracking-tight text-foreground">
            NAMER OPTICAL FIELD
          </div>
          <p className="max-w-md text-sm text-muted-foreground">
            {t("turbulence_stage_caption")}
          </p>
        </div>
      </TurbulenceDisplacement>
    </div>
  );
}
