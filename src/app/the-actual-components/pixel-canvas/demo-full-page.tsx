"use client";

import React, { useState } from "react";
import PixelCanvas from "./PixelCanvas";
import { useTranslation } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";
import { useToast } from "@/hooks/use-toast";
import { Layers, Sparkles, Cpu } from "lucide-react";
import {
  StudioSlider,
  StudioSwitch,
} from "@/components/studio/StudioControls";

export default function PixelCanvasFullPageDemo() {
  const t = useTranslation();
  const isRTL = useIsRTL();
  const { toast } = useToast();
  const [gap, setGap] = useState(6);
  const [speed, setSpeed] = useState(40);
  const [lockedActive, setLockedActive] = useState(false);

  const cards = [
    {
      id: "namer",
      title: t("pixel_canvas_card_1_title"),
      subtitle: t("pixel_canvas_card_1_sub"),
      colors: ["#4776cb", "#a19fe5", "#6cc606"],
      icon: Sparkles,
      accent: "#a19fe5",
    },
    {
      id: "cyber",
      title: t("pixel_canvas_card_2_title"),
      subtitle: t("pixel_canvas_card_2_sub"),
      colors: ["#e0f2fe", "#7dd3fc", "#0284c7"],
      icon: Cpu,
      accent: "#7dd3fc",
    },
    {
      id: "amber",
      title: t("pixel_canvas_card_3_title"),
      subtitle: t("pixel_canvas_card_3_sub"),
      colors: ["#fef08a", "#fde047", "#eab308"],
      icon: Layers,
      accent: "#fde047",
    },
  ];

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="flex w-full flex-col gap-6 p-4 sm:p-6">
      {/* Live controls */}
      <div className="grid grid-cols-1 items-center gap-3 rounded-xl border border-border bg-surface-recessed p-4 md:grid-cols-3">
        <StudioSlider
          label={t("pixel_canvas_gap_label")}
          value={gap}
          min={4}
          max={14}
          step={1}
          unit="px"
          accentColor="#a19fe5"
          hoverAccentColor="#c2c0f4"
          onChange={setGap}
          isRTL={isRTL}
        />

        <StudioSlider
          label={t("pixel_canvas_speed_label")}
          value={speed}
          min={10}
          max={90}
          step={1}
          accentColor="#a19fe5"
          hoverAccentColor="#c2c0f4"
          onChange={setSpeed}
          isRTL={isRTL}
        />

        <StudioSwitch
          label={
            lockedActive
              ? t("pixel_canvas_always_on")
              : t("pixel_canvas_hover_mode")
          }
          checked={lockedActive}
          onChange={setLockedActive}
          accentColor="#a19fe5"
          isRTL={isRTL}
        />
      </div>

      {/* Interactive cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {cards.map((card) => {
          const IconComp = card.icon;
          return (
            <PixelCanvas
              key={card.id}
              colors={card.colors}
              gap={gap}
              speed={speed}
              active={lockedActive}
              activeBorderColor={`${card.accent}88`}
              className="min-h-[250px] p-6"
              onClick={() =>
                toast({
                  title: card.title,
                  description: t("pixel_canvas_toast_clicked"),
                })
              }
            >
              <div className="flex flex-col items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0a]/85 px-5 py-4 text-center backdrop-blur-sm">
                <IconComp
                  className="h-7 w-7 transition-transform duration-300"
                  style={{ color: card.accent }}
                />
                <div className="space-y-1">
                  <div className="text-base font-semibold text-white">
                    {card.title}
                  </div>
                  <div className="text-xs text-zinc-400">{card.subtitle}</div>
                </div>
              </div>
            </PixelCanvas>
          );
        })}
      </div>
    </div>
  );
}
