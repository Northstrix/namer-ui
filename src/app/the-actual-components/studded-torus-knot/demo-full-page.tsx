"use client";

import React, { useState } from "react";
import StuddedTorusKnot from "./StuddedTorusKnot";
import { useTranslation } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";
import type { TranslationKey } from "@/lib/translations";
import {
  StudioButton,
  StudioRadio,
  StudioSlider,
  StudioSwitch,
} from "@/components/studio/StudioControls";

interface FinishPreset {
  id: string;
  labelKey: TranslationKey;
  knotColor: string;
  studColor: string;
  starColor: string;
  metalness: number;
  roughness: number;
}

const FINISH_PRESETS: FinishPreset[] = [
  {
    id: "obsidian-iris",
    labelKey: "studded_torus_finish_obsidian",
    knotColor: "#181818",
    studColor: "#a19fe5",
    starColor: "#ffffff",
    metalness: 0.88,
    roughness: 0.42,
  },
  {
    id: "cobalt-steel",
    labelKey: "studded_torus_finish_cobalt",
    knotColor: "#4f4f4f",
    studColor: "#00a2fa",
    starColor: "#9ee2ff",
    metalness: 0.9,
    roughness: 0.36,
  },
  {
    id: "lime-graphite",
    labelKey: "studded_torus_finish_lime",
    knotColor: "#161616",
    studColor: "#6cc606",
    starColor: "#d9ff9e",
    metalness: 0.85,
    roughness: 0.48,
  },
];

const WINDING_PRESETS: Array<{ id: string; p: number; q: number; label: string }> = [
  { id: "2-3", p: 2, q: 3, label: "(2, 3)" },
  { id: "3-4", p: 3, q: 4, label: "(3, 4)" },
  { id: "3-5", p: 3, q: 5, label: "(3, 5)" },
  { id: "4-7", p: 4, q: 7, label: "(4, 7)" },
];

export default function StuddedTorusKnotFullPageDemo() {
  const t = useTranslation();
  const isRTL = useIsRTL();
  const [winding, setWinding] = useState({ p: 2, q: 3 });
  const [finishId, setFinishId] = useState("obsidian-iris");
  const [studRows, setStudRows] = useState(44);
  const [studHeight, setStudHeight] = useState(0.24);
  const [showStars, setShowStars] = useState(true);

  const finish =
    FINISH_PRESETS.find((f) => f.id === finishId) ?? FINISH_PRESETS[0];
  const windingId = `${winding.p}-${winding.q}`;

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className="flex w-full flex-col gap-5 rounded-xl border border-border bg-surface-void p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
        <StudioRadio
          value={windingId}
          options={WINDING_PRESETS.map((preset) => ({
            value: preset.id,
            label: preset.label,
          }))}
          onChange={(id) => {
            const match = WINDING_PRESETS.find((p) => p.id === id);
            if (match) setWinding({ p: match.p, q: match.q });
          }}
          isRTL={isRTL}
        />

        <div className="flex flex-wrap items-center gap-2">
          {FINISH_PRESETS.map((item) => (
            <StudioButton
              key={item.id}
              active={finishId === item.id}
              isRTL={isRTL}
              onClick={() => setFinishId(item.id)}
            >
              <span className="inline-flex items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm border border-white/25"
                  style={{ backgroundColor: item.studColor }}
                />
                <span>{t(item.labelKey)}</span>
              </span>
            </StudioButton>
          ))}

          <StudioSwitch
            testId="studded-torus-toggle-stars"
            label={
              showStars
                ? t("studded_torus_stars_on")
                : t("studded_torus_stars_off")
            }
            checked={showStars}
            onChange={setShowStars}
            isRTL={isRTL}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StudioSlider
          label={t("studded_torus_rows_label")}
          value={studRows}
          min={20}
          max={72}
          step={2}
          onChange={setStudRows}
          isRTL={isRTL}
        />

        <StudioSlider
          label={t("studded_torus_height_label")}
          value={studHeight}
          min={0.1}
          max={0.44}
          step={0.02}
          formatValue={(v) => v.toFixed(2)}
          onChange={setStudHeight}
          isRTL={isRTL}
        />
      </div>

      <div className="relative overflow-hidden rounded-xl border border-border/70 bg-surface-trench">
        <StuddedTorusKnot
          p={winding.p}
          q={winding.q}
          studRows={studRows}
          studHeight={studHeight}
          knotColor={finish.knotColor}
          studColor={finish.studColor}
          starColor={finish.starColor}
          showStars={showStars}
          metalness={finish.metalness}
          roughness={finish.roughness}
          backgroundColor="#080808"
          height="380px"
        />
      </div>

      <p className="text-center text-xs text-muted-foreground">
        {t("studded_torus_hint")}
      </p>
    </div>
  );
}
