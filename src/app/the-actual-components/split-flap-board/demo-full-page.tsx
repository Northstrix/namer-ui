"use client";

import React, { useState } from "react";
import SplitFlapBoard from "./SplitFlapBoard";
import { StaggerMode } from "./splitFlapUtils";
import { useApp } from "@/context/app-context";
import {
  StudioButton,
  StudioCheckbox,
  StudioRadio,
  StudioSlider,
} from "@/components/studio/StudioControls";

interface BoardPreset {
  id: string;
  labelEn: string;
  labelHe: string;
  labelEs: string;
  lines: string[];
  isRTL: boolean;
}

const PRESETS: BoardPreset[] = [
  {
    id: "namer",
    labelEn: "Namer Brand",
    labelHe: "מותג נמר",
    labelEs: "Marca Namer",
    lines: ["{B} NAMER UI", "{P} OBSIDIAN", "{G} CRAFTED UI"],
    isRTL: false,
  },
  {
    id: "transit",
    labelEn: "Departures",
    labelHe: "לוח המראות",
    labelEs: "Salidas",
    lines: ["GATE B14  ON TIME", "{G} TLV -> NYC 09:40", "{B} BOARDING NOW"],
    isRTL: false,
  },
  {
    id: "hebrew",
    labelEn: "Hebrew RTL",
    labelHe: "עברית RTL",
    labelEs: "Hebreo RTL",
    lines: ["{B} שלום נמר", "{P} רכיבי ממשק", "{G} עיצוב חי"],
    isRTL: true,
  },
  {
    id: "spanish",
    labelEn: "LATAM Studio",
    labelHe: "ספרדית",
    labelEs: "Estudio Vivo",
    lines: ["{P} DISENO", "{B} INTERACTIVO", "{G} LISTO 100%"],
    isRTL: false,
  },
];

const STAGGER_MODES: { value: StaggerMode; en: string; he: string; es: string }[] = [
  { value: "wave", en: "Wave", he: "גל", es: "Ola" },
  { value: "center-out", en: "Center Out", he: "מהמרכז", es: "Centro" },
  { value: "columns", en: "Columns", he: "עמודות", es: "Columnas" },
  { value: "random", en: "Random", he: "אקראי", es: "Aleatorio" },
];

export default function SplitFlapBoardFullPage() {
  const { lang } = useApp();
  const [presetId, setPresetId] = useState("namer");
  const [textValue, setTextValue] = useState(PRESETS[0].lines.join("\n"));
  const [staggerMode, setStaggerMode] = useState<StaggerMode>("wave");
  const [stepDurationMs, setStepDurationMs] = useState(66);
  const [spreadMs, setSpreadMs] = useState(360);
  const [boardRTL, setBoardRTL] = useState(false);
  const [replayTrigger, setReplayTrigger] = useState(0);

  const labels =
    lang === "he"
      ? {
          presets: "תבניות תצוגה",
          editor: "ערוך שורות (תומך {B} {P} {G} {R} {O})",
          stagger: "סדר פתיחה",
          speed: "מהירות עלה",
          spread: "פיזור תזמון",
          rtlToggle: "יישור לימין (RTL)",
          replay: "הפעל מחדש",
          header: "לוח תצוגה מכני",
        }
      : lang === "es"
        ? {
            presets: "Plantillas de tablero",
            editor: "Editar filas (admite {B} {P} {G} {R} {O})",
            stagger: "Coreografía",
            speed: "Duración por paso",
            spread: "Dispersión",
            rtlToggle: "Alineación RTL",
            replay: "Reproducir",
            header: "TABLERO MECÁNICO",
          }
        : {
            presets: "Board Presets",
            editor: "Edit Board Lines (supports {B} {P} {G} {R} {O})",
            stagger: "Choreography",
            speed: "Flap Step Speed",
            spread: "Launch Spread",
            rtlToggle: "RTL Alignment",
            replay: "Replay",
            header: "MECHANICAL MATRIX",
          };

  const lines = textValue.split("\n").slice(0, 4);
  while (lines.length < 3) lines.push("");

  const selectPreset = (preset: BoardPreset) => {
    setPresetId(preset.id);
    setTextValue(preset.lines.join("\n"));
    setBoardRTL(preset.isRTL);
  };

  return (
    <div
      dir={lang === "he" ? "rtl" : "ltr"}
      className="flex w-full flex-col gap-5 rounded-xl border border-[#242424] bg-[#0e0e0e] p-4 sm:p-6"
    >
      <SplitFlapBoard
        lines={lines}
        rows={lines.length}
        cols={16}
        staggerMode={staggerMode}
        spreadMs={spreadMs}
        stepDurationMs={stepDurationMs}
        isRTL={boardRTL}
        headerLabel={labels.header}
        replayLabel={labels.replay}
        replayTrigger={replayTrigger}
      />

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#202020] bg-[#121212] p-4 lg:grid-cols-12">
        {/* Left: Presets + Line Editor */}
        <div className="flex flex-col gap-3 lg:col-span-7">
          <StudioRadio
            label={labels.presets}
            value={presetId}
            options={PRESETS.map((p) => ({
              value: p.id,
              label:
                lang === "he" ? p.labelHe : lang === "es" ? p.labelEs : p.labelEn,
            }))}
            onChange={(id) => {
              const found = PRESETS.find((p) => p.id === id);
              if (found) selectPreset(found);
            }}
            isRTL={lang === "he"}
          />

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-[#8e8e8e]">{labels.editor}</span>
            <textarea
              rows={3}
              value={textValue}
              onChange={(e) => setTextValue(e.target.value)}
              dir={boardRTL ? "rtl" : "ltr"}
              className="w-full resize-none rounded-lg border border-[#2a2a2a] bg-[#080808] px-3 py-2 font-mono text-sm text-[#f5f5f5] focus:border-[#4776cb] focus:outline-none"
            />
          </label>
        </div>

        {/* Right: Timing & Stagger Controls */}
        <div className="flex flex-col justify-between gap-3.5 lg:col-span-5">
          <StudioRadio
            label={labels.stagger}
            value={staggerMode}
            options={STAGGER_MODES.map((m) => ({
              value: m.value,
              label: lang === "he" ? m.he : lang === "es" ? m.es : m.en,
            }))}
            onChange={(mode) => {
              setStaggerMode(mode);
              setReplayTrigger((n) => n + 1);
            }}
            isRTL={lang === "he"}
          />

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            <StudioSlider
              label={labels.speed}
              value={stepDurationMs}
              min={35}
              max={130}
              step={1}
              unit="ms"
              accentColor="#4776cb"
              hoverAccentColor="#6b96e8"
              onChange={setStepDurationMs}
              isRTL={lang === "he"}
            />

            <StudioSlider
              label={labels.spread}
              value={spreadMs}
              min={0}
              max={800}
              step={20}
              unit="ms"
              accentColor="#6cc606"
              hoverAccentColor="#8ee82c"
              onChange={setSpreadMs}
              isRTL={lang === "he"}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1e1e1e] pt-2.5">
            <StudioCheckbox
              label={labels.rtlToggle}
              checked={boardRTL}
              onChange={setBoardRTL}
              accentColor="#4776cb"
              isRTL={lang === "he"}
            />

            <StudioButton
              isRTL={lang === "he"}
              onClick={() => setReplayTrigger((n) => n + 1)}
            >
              {labels.replay}
            </StudioButton>
          </div>
        </div>
      </div>
    </div>
  );
}
