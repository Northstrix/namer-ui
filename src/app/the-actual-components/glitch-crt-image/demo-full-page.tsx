"use client";

import React, { useState } from "react";
import GlitchCrtImage from "./GlitchCrtImage";
import { PhosphorPattern } from "./glitchCrtUtils";
import { useTranslation } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";
import { useToast } from "@/hooks/use-toast";
import { StudioRadio, StudioSlider } from "@/components/studio/StudioControls";

export default function GlitchCrtImageFullPageDemo() {
  const t = useTranslation();
  const isRTL = useIsRTL();
  const { toast } = useToast();
  const [trigger, setTrigger] = useState<"hover" | "click" | "always" | "interval">("interval");
  const [intensity, setIntensity] = useState(0.7);
  const [scanlineOpacity, setScanlineOpacity] = useState(0.34);
  const [rgbSplitSpread, setRgbSplitSpread] = useState(1);
  const [vignetteOpacity, setVignetteOpacity] = useState(0.72);
  const [noiseOpacity, setNoiseOpacity] = useState(0.08);
  const [curvature, setCurvature] = useState(0.45);
  const [phosphorPattern, setPhosphorPattern] = useState<PhosphorPattern>("triad");

  return (
    <div className="flex w-full flex-col gap-6 p-4 sm:p-6">
      {/* Interactive Controls */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface-recessed p-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <StudioRadio
            value={trigger}
            isRTL={isRTL}
            testIdPrefix="glitch-crt-mode"
            options={(["hover", "click", "always", "interval"] as const).map(
              (mode) => ({
                value: mode,
                label: t(`glitch_crt_mode_${mode}`),
              })
            )}
            onChange={(mode) => setTrigger(mode)}
          />

          <StudioRadio
            label={t("glitch_crt_pattern_label")}
            value={phosphorPattern}
            isRTL={isRTL}
            testIdPrefix="glitch-crt-pattern"
            options={(["triad", "grid", "none"] as const).map((pat) => ({
              value: pat,
              label: t(`glitch_crt_pattern_${pat}`),
            }))}
            onChange={(pat) => setPhosphorPattern(pat)}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StudioSlider
            label={t("glitch_crt_intensity_label")}
            value={intensity}
            min={0.15}
            max={1}
            step={0.05}
            isRTL={isRTL}
            accentColor="#a19fe5"
            hoverAccentColor="#c2c0f3"
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={setIntensity}
          />
          <StudioSlider
            label={t("glitch_crt_scanline_label")}
            value={scanlineOpacity}
            min={0}
            max={0.75}
            step={0.05}
            isRTL={isRTL}
            accentColor="#a19fe5"
            hoverAccentColor="#c2c0f3"
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={setScanlineOpacity}
          />
          <StudioSlider
            label={t("glitch_crt_rgb_spread_label")}
            value={rgbSplitSpread}
            min={0}
            max={2.4}
            step={0.1}
            isRTL={isRTL}
            accentColor="#a19fe5"
            hoverAccentColor="#c2c0f3"
            formatValue={(v) => `${v.toFixed(1)}x`}
            onChange={setRgbSplitSpread}
          />
          <StudioSlider
            label={t("glitch_crt_vignette_label")}
            value={vignetteOpacity}
            min={0}
            max={0.95}
            step={0.05}
            isRTL={isRTL}
            accentColor="#a19fe5"
            hoverAccentColor="#c2c0f3"
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={setVignetteOpacity}
          />
          <StudioSlider
            label={t("glitch_crt_noise_label")}
            value={noiseOpacity}
            min={0}
            max={0.45}
            step={0.05}
            isRTL={isRTL}
            accentColor="#a19fe5"
            hoverAccentColor="#c2c0f3"
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={setNoiseOpacity}
          />
          <StudioSlider
            label={t("glitch_crt_curvature_label")}
            value={curvature}
            min={0}
            max={1}
            step={0.05}
            isRTL={isRTL}
            accentColor="#a19fe5"
            hoverAccentColor="#c2c0f3"
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={setCurvature}
          />
        </div>
      </div>

      {/* Monitors */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <GlitchCrtImage
          src="/emily-karakis-HlJSzoWNhPY-unsplash.jpg"
          trigger={trigger}
          intensity={intensity}
          scanlineOpacity={scanlineOpacity}
          rgbSplitSpread={rgbSplitSpread}
          vignetteOpacity={vignetteOpacity}
          noiseOpacity={noiseOpacity}
          curvature={curvature}
          phosphorPattern={phosphorPattern}
          hoverZoom={1.03}
          aspectRatio="16 / 10"
        />
        <GlitchCrtImage
          src="/marek-piwnicki-OXKmcihJgEE-unsplash.jpg"
          alt="Tinted optical CRT landscape signal"
          trigger={trigger}
          intensity={intensity}
          scanlineOpacity={scanlineOpacity}
          rgbSplitSpread={rgbSplitSpread}
          vignetteOpacity={vignetteOpacity}
          noiseOpacity={noiseOpacity}
          curvature={curvature}
          phosphorPattern={phosphorPattern}
          hoverZoom={1.03}
          aspectRatio="16 / 10"
        />
      </div>
    </div>
  );
}
