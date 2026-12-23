"use client";

import React, { useState } from "react";
import BooleanMosaic from "./BooleanMosaic";
import type { BooleanOperator } from "./booleanMosaicUtils";
import { useTranslation } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";
import { useToast } from "@/hooks/use-toast";
import {
  StudioButton,
  StudioRadio,
  StudioSlider,
} from "@/components/studio/StudioControls";
import { Pause, Play } from "lucide-react";

const OPERATORS: BooleanOperator[] = ["XOR", "AND", "OR", "NAND", "XNOR"];

const PALETTE_PRESETS: Array<{
  id: string;
  labelKey: string;
  colors: string[];
}> = [
  {
    id: "namer",
    labelKey: "boolean_mosaic_palette_namer",
    colors: ["#4776cb", "#a19fe5", "#6cc606", "#39bdff"],
  },
  {
    id: "obsidian",
    labelKey: "boolean_mosaic_palette_mono",
    colors: ["#f5f5f5", "#c4c4c4", "#8a8a8a", "#525252"],
  },
  {
    id: "signal",
    labelKey: "boolean_mosaic_palette_signal",
    colors: ["#f2ea41", "#f48b3d", "#f24079", "#8740f2"],
  },
];

export default function BooleanMosaicFullPageDemo() {
  const t = useTranslation();
  const isRTL = useIsRTL();
  const { toast } = useToast();
  const [operator, setOperator] = useState<BooleanOperator>("XOR");
  const [cellSize, setCellSize] = useState(18);
  const [speed, setSpeed] = useState(1);
  const [paletteIdx, setPaletteIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const activePreset = PALETTE_PRESETS[paletteIdx];

  return (
    <div
      className="flex w-full flex-col gap-5 rounded-xl border border-border bg-surface-void p-4 sm:p-6"
      data-testid="boolean-mosaic-demo"
    >
      {/* Interactive Toolbar */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface-recessed p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <StudioRadio
            value={operator}
            options={OPERATORS.map((op) => ({ value: op, label: op }))}
            isRTL={isRTL}
            onChange={(op) => setOperator(op)}
          />

          <StudioButton
            isRTL={isRTL}
            active={paused}
            onClick={() => setPaused((p) => !p)}
          >
            <span className="inline-flex items-center gap-1.5">
              {paused ? (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>{t("boolean_mosaic_resume")}</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-[#00A2FA]" />
                  <span>{t("boolean_mosaic_pause")}</span>
                </>
              )}
            </span>
          </StudioButton>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] items-center gap-3">
          <StudioSlider
            label={t("boolean_mosaic_cell_label")}
            value={cellSize}
            min={10}
            max={34}
            step={1}
            unit="px"
            isRTL={isRTL}
            onChange={setCellSize}
          />

          <StudioSlider
            label={t("boolean_mosaic_speed_label")}
            value={speed}
            min={0.2}
            max={2.4}
            step={0.2}
            isRTL={isRTL}
            formatValue={(v) => `${v.toFixed(1)}x`}
            onChange={setSpeed}
          />

          <StudioRadio
            value={activePreset.id}
            options={PALETTE_PRESETS.map((preset) => ({
              value: preset.id,
              label: t(preset.labelKey),
            }))}
            isRTL={isRTL}
            onChange={(id) => {
              const found = PALETTE_PRESETS.findIndex((p) => p.id === id);
              if (found >= 0) setPaletteIdx(found);
            }}
          />
        </div>
      </div>

      {/* Interactive Surface */}
      <BooleanMosaic
        operator={operator}
        cellSize={cellSize}
        cellGap={2}
        speed={speed}
        modulus={9}
        palette={activePreset.colors}
        paused={paused}
        interactive
        className="h-[340px] w-full"
        onCellClick={(op) =>
          toast({
            title: t("boolean_mosaic_title"),
            description: `${t("boolean_mosaic_toast_gate")}: ${op}`,
          })
        }
      >
        <div className="pointer-events-none rounded-xl border border-white/15 bg-[#0a0a0a]/85 px-5 py-3 text-center backdrop-blur-md">
          <div className="font-mono text-sm font-semibold text-zinc-100">
            {operator} MATRIX FIELD
          </div>
          <div className="mt-0.5 text-xs text-zinc-400">
            {t("boolean_mosaic_hint")}
          </div>
        </div>
      </BooleanMosaic>
    </div>
  );
}
