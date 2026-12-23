"use client";

import React, { useState } from "react";
import BadgeHtml from "./BadgeHtml";
import { useTranslation } from "@/context/app-context";
import type { TranslationKey } from "@/lib/translations";
import useIsRTL from "@/hooks/useIsRTL";
import {
  StudioButton,
  StudioCheckbox,
  StudioRadio,
} from "@/components/studio/StudioControls";
import { Sparkles } from "lucide-react";

type LogoMode = "namer-badge" | "svg-outline" | "custom-image" | "custom-node";
type ColorThemeId = "namer" | "electric" | "emerald" | "daylight";

const THEME_CONFIGS: Record<
  ColorThemeId,
  {
    labelKey: TranslationKey;
    backgroundColor: string;
    hoverBackgroundColor: string;
    borderColor: string;
    hoverBorderColor: string;
    topTextColor: string;
    hoverTopTextColor: string;
    bottomTextColor: string;
    hoverBottomTextColor: string;
    logoBackgroundColor: string;
    hoverLogoBackgroundColor: string;
    logoOutlineColor: string;
    hoverLogoOutlineColor: string;
    logoGradientColors: [string, string, string];
  }
> = {
  namer: {
    labelKey: "badge_html_theme_obsidian",
    backgroundColor: "#111111",
    hoverBackgroundColor: "#141414",
    borderColor: "#242424",
    hoverBorderColor: "#303030",
    topTextColor: "#a1a1aa",
    hoverTopTextColor: "#e1e1e1",
    bottomTextColor: "#f5f5f5",
    hoverBottomTextColor: "#ffffff",
    logoBackgroundColor: "#111111",
    hoverLogoBackgroundColor: "#1a1a1a",
    logoOutlineColor: "#242424",
    hoverLogoOutlineColor: "#303030",
    logoGradientColors: ["#4776cb", "#a19fe5", "#6cc606"],
  },
  electric: {
    labelKey: "badge_html_theme_electric",
    backgroundColor: "#0c0c0c",
    hoverBackgroundColor: "#161616",
    borderColor: "#2a2a2a",
    hoverBorderColor: "#00a2fa",
    topTextColor: "#949494",
    hoverTopTextColor: "#e0e0e0",
    bottomTextColor: "#ffffff",
    hoverBottomTextColor: "#ffffff",
    logoBackgroundColor: "#141414",
    hoverLogoBackgroundColor: "#1f1f1f",
    logoOutlineColor: "#00a2fa",
    hoverLogoOutlineColor: "#54c5ff",
    logoGradientColors: ["#00a2fa", "#7700FA", "#A2FA00"],
  },
  emerald: {
    labelKey: "badge_html_theme_emerald",
    backgroundColor: "#090909",
    hoverBackgroundColor: "#131313",
    borderColor: "#252525",
    hoverBorderColor: "#6cc606",
    topTextColor: "#9c9c9c",
    hoverTopTextColor: "#d6d6d6",
    bottomTextColor: "#f7f7f7",
    hoverBottomTextColor: "#ffffff",
    logoBackgroundColor: "#111111",
    hoverLogoBackgroundColor: "#191919",
    logoOutlineColor: "#333333",
    hoverLogoOutlineColor: "#A2FA00",
    logoGradientColors: ["#6cc606", "#A2FA00", "#00a2fa"],
  },
  daylight: {
    labelKey: "badge_html_theme_daylight",
    backgroundColor: "#ffffff",
    hoverBackgroundColor: "#f2f2f2",
    borderColor: "#d4d4d4",
    hoverBorderColor: "#4776cb",
    topTextColor: "#525252",
    hoverTopTextColor: "#1f1f1f",
    bottomTextColor: "#0f0f0f",
    hoverBottomTextColor: "#000000",
    logoBackgroundColor: "#f0f0f0",
    hoverLogoBackgroundColor: "#e5e5e5",
    logoOutlineColor: "#cccccc",
    hoverLogoOutlineColor: "#4776cb",
    logoGradientColors: ["#4776cb", "#a19fe5", "#58a804"],
  },
};

export default function BadgeHtmlFullPageDemo() {
  const t = useTranslation();
  const appIsRTL = useIsRTL();

  const [badgeIsRTL, setBadgeIsRTL] = useState(appIsRTL);
  const [logoMode, setLogoMode] = useState<LogoMode>("namer-badge");
  const [themeId, setThemeId] = useState<ColorThemeId>("namer");
  const [logoRadius, setLogoRadius] = useState<"0px" | "8px" | "9999px">("8px");
  const [logoOutlineWidth, setLogoOutlineWidth] = useState<"0px" | "1px" | "2px">("0px");
  const [animateFlip, setAnimateFlip] = useState(true);
  const [showArrow, setShowArrow] = useState(false);

  const theme = THEME_CONFIGS[themeId];

  const customNode = (
    <Sparkles
      size={17}
      strokeWidth={2.2}
      color="#ffffff"
    />
  );

  return (
    <div className="flex w-full flex-col gap-5 rounded-xl border border-border bg-surface-void p-4 sm:p-6">
      {/* Control Strip */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-recessed p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <StudioButton
              testId="badge-html-toggle-dir"
              active={badgeIsRTL}
              isRTL={appIsRTL}
              onClick={() => setBadgeIsRTL((v) => !v)}
            >
              {badgeIsRTL ? "RTL (עברית)" : "LTR (English)"}
            </StudioButton>

            <div className="w-fit">
              <StudioRadio<LogoMode>
                value={logoMode}
                isRTL={appIsRTL}
                testIdPrefix="badge-html-logo-mode"
                options={[
                  { value: "namer-badge", label: t("badge_html_logo_svg_grad") },
                  { value: "svg-outline", label: t("badge_html_logo_svg_outline") },
                  { value: "custom-image", label: t("badge_html_logo_img") },
                  { value: "custom-node", label: t("badge_html_logo_custom") },
                ]}
                onChange={setLogoMode}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-fit">
              <StudioRadio<"0px" | "8px" | "9999px">
                value={logoRadius}
                isRTL={appIsRTL}
                wrap={false}
                testIdPrefix="badge-html-radius"
                options={[
                  { value: "0px", label: "R:0px" },
                  { value: "8px", label: "R:8px" },
                  { value: "9999px", label: "R:50%" },
                ]}
                onChange={setLogoRadius}
              />
            </div>

            <div className="w-fit">
              <StudioRadio<"0px" | "1px" | "2px">
                value={logoOutlineWidth}
                isRTL={appIsRTL}
                wrap={false}
                testIdPrefix="badge-html-outline"
                options={[
                  { value: "0px", label: "O:0px" },
                  { value: "1px", label: "O:1px" },
                  { value: "2px", label: "O:2px" },
                ]}
                onChange={setLogoOutlineWidth}
              />
            </div>

            <StudioCheckbox
              testId="badge-html-toggle-flip"
              label={t("badge_html_flip_toggle")}
              checked={animateFlip}
              isRTL={appIsRTL}
              onChange={setAnimateFlip}
            />

            <StudioCheckbox
              testId="badge-html-toggle-arrow"
              label={t("badge_html_arrow_toggle")}
              checked={showArrow}
              isRTL={appIsRTL}
              onChange={setShowArrow}
            />
          </div>
        </div>
      </div>

      {/* Stage Area */}
      <div className="flex min-h-[240px] flex-col items-center justify-center gap-6 rounded-xl border border-border/70 bg-surface-recessed p-8">
        <BadgeHtml
          isRTL={badgeIsRTL}
          topText={badgeIsRTL ? "מופעל על ידי" : "Powered by"}
          bottomText={badgeIsRTL ? "נמר UI" : "Namer UI"}
          animateFlip={animateFlip}
          logoBackgroundMode={logoMode === "svg-outline" ? "solid" : "gradient"}
          logoSvgMode={logoMode === "svg-outline" ? "outline" : "solid"}
          logoSvgColor={
            logoMode === "svg-outline"
              ? theme.logoGradientColors[0]
              : "#ffffff"
          }
          logoSrc={logoMode === "custom-image" ? "/logo.png" : undefined}
          customLogo={logoMode === "custom-node" ? customNode : undefined}
          logoBorderRadius={logoRadius}
          logoOutlineWidth={logoOutlineWidth}
          showArrow={showArrow}
          href="https://namer-ui.vercel.app/"
          {...theme}
        />

        {/* Color Preset Switcher */}
        <div className="w-fit max-w-full">
          <StudioRadio<ColorThemeId>
            value={themeId}
            isRTL={appIsRTL}
            testIdPrefix="badge-html-theme"
            options={(Object.keys(THEME_CONFIGS) as ColorThemeId[]).map((id) => ({
              value: id,
              label: t(THEME_CONFIGS[id].labelKey),
            }))}
            onChange={setThemeId}
          />
        </div>
      </div>
    </div>
  );
}
