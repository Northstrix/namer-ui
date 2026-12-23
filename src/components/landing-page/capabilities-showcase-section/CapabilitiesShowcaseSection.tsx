"use client";
import React, { useMemo } from "react";
import clsx from "clsx";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/context/app-context";
import SliderHeroSection from "@/app/the-actual-components/slider-hero-section/SliderHeroSection";
import LimitedWidthWrapper from "../limited-width-wrapper";
import ToastDefault from "./ToastDefault";
import ToastCustom from "./ToastCustom";
import useIsRTL from "@/hooks/useIsRTL";
import Disclaimer from "./Disclaimer";
import PositionAwareButton from "./PositionAwareButton";
import { COMPONENT_COUNT } from "@/lib/component-nav";

export default function CapabilitiesShowcaseSection() {
  const { toast } = useToast();
  const t = useTranslation();
  const isRTL = useIsRTL();

  const desktopTitleAlign = useMemo(() => (isRTL ? "right" : "left"), [isRTL]);

  const sliderOneProps = {
    textColor: "#ffffff",
    height: "100%",
    desktopFontSize: "24px",
    mobileFontSize: "20px",
    desktopShowcaseFontSize: "16px",
    mobileShowcaseFontSize: "15px",
    desktopPadding: { top: "24px", bottom: "26px", leftRight: "24px" },
    mobilePadding: { top: "18px", bottom: "20px", leftRight: "16px" },
    desktopTitleAlign,
    mobileTitleAlign: "center",
    desktopShowcaseAlign: desktopTitleAlign,
    mobileShowcaseAlign: "center",
  };

  const sliderTwoProps = {
    textColor: "#ffffff",
    height: "100%",
    desktopFontSize: "26px",
    mobileFontSize: "21px",
    desktopShowcaseFontSize: "17px",
    mobileShowcaseFontSize: "15px",
    desktopPadding: { top: "24px", bottom: "26px", leftRight: "24px" },
    mobilePadding: { top: "18px", bottom: "20px", leftRight: "16px" },
    desktopTitleAlign,
    mobileTitleAlign: "center",
    desktopShowcaseAlign: desktopTitleAlign,
    mobileShowcaseAlign: "center",
  };

  const componentCount = COMPONENT_COUNT || 0;
  const exploreLabelRaw = t("capabilities_showcase_explore_label");
  const exploreLabel = exploreLabelRaw.replace(
    "{{componentCount}}",
    String(componentCount)
  );

  const exploreButton = (
    <PositionAwareButton href="/components">{exploreLabel}</PositionAwareButton>
  );

  return (
    <>
      {/* Disclaimer Strip */}
      <div className="w-full border-y border-[var(--border-hairline)] bg-surface-trench py-6 md:py-8">
        <LimitedWidthWrapper>
          <Disclaimer />
        </LimitedWidthWrapper>
      </div>

      {/* Main Obsidian Showcase Grid */}
      <section
        data-testid="capabilities-showcase"
        dir={isRTL ? "rtl" : "ltr"}
        className="w-full bg-surface-sidebar py-14 text-foreground md:py-20"
      >
        <LimitedWidthWrapper>
          <div className="flex flex-col gap-10">
            {/* Editorial Header Row */}
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div
                className={clsx(
                  "max-w-2xl",
                  isRTL ? "text-center lg:text-right" : "text-center lg:text-left"
                )}
              >
                <span className="inline-block font-mono text-[11px] uppercase tracking-[0.18em] text-[#39bdff]">
                  01 — INTERACTIVE STAGE SPECIMENS
                </span>
                <h2 className="mt-2.5 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
                  {t("capabilities_showcase_title")}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-[1.05rem]">
                  {t("capabilities_showcase_subtext")}
                </p>
              </div>

              <div className="flex shrink-0 justify-center lg:justify-end">
                {exploreButton}
              </div>
            </div>

            {/* Balanced Dual-Specimen Bento Cards */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-surface-recessed shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] lg:col-span-6">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-surface-trench px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  <span>01 / {t("slider_hero_title")}</span>
                  <span className="text-[#39bdff]">GSAP</span>
                </div>
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <SliderHeroSection
                    {...sliderOneProps}
                    title={t("slider_hero_main_title")}
                    showcaseOptions={[
                      {
                        text: t("slider_hero_option_1"),
                        imageUrl:
                          "https://images.unsplash.com/photo-1491933382434-500287f9b54b?q=80&w=1920&auto=format&fit=crop",
                      },
                      {
                        text: t("slider_hero_option_2"),
                        imageUrl:
                          "https://images.unsplash.com/photo-1604671368394-2240d0b1bb6c?q=80&w=1920&auto=format&fit=crop",
                      },
                      {
                        text: t("slider_hero_option_3"),
                        imageUrl:
                          "https://images.unsplash.com/photo-1584006682522-dc17d6c0d9ac?q=80&w=1920&auto=format&fit=crop",
                      },
                    ]}
                    onOptionClick={(option) =>
                      toast({
                        title: t("namer_ui"),
                        description: `${t("slider_hero_toast_clicked")}: ${option}.`,
                      })
                    }
                  />
                </div>
              </div>

              <div className="flex flex-col overflow-hidden rounded-xl border border-[var(--border-elevated)] bg-surface-card shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] lg:col-span-6">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-surface-trench px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  <span>02 / {t("hero_slider_hero_title")}</span>
                  <span className="text-[#a19fe5]">PORTFOLIO</span>
                </div>
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <SliderHeroSection
                    {...sliderTwoProps}
                    activeOptionColor="#8b30d6"
                    imageChangeInterval={5000}
                    title={t("hero_slider_hero_title")}
                    showcaseOptions={[
                      {
                        text: t("hero_slider_hero_option_1"),
                        imageUrl:
                          "https://raw.githubusercontent.com/Northstrix/my-portfolio/refs/heads/main/public/blueberry-loom.webp",
                      },
                      {
                        text: t("hero_slider_hero_option_2"),
                        imageUrl:
                          "https://raw.githubusercontent.com/Northstrix/my-portfolio/refs/heads/main/public/namer-ui-for-vue.webp",
                      },
                      {
                        text: t("hero_slider_hero_option_3"),
                        imageUrl:
                          "https://raw.githubusercontent.com/Northstrix/my-portfolio/refs/heads/main/public/nof.webp",
                      },
                      {
                        text: t("hero_slider_hero_option_4"),
                        imageUrl:
                          "https://raw.githubusercontent.com/Northstrix/my-portfolio/refs/heads/main/public/merucav.webp",
                      },
                    ]}
                    onOptionClick={(option) =>
                      toast({
                        title: t("namer_ui"),
                        description: `${t("slider_hero_toast_clicked")}: ${option}.`,
                      })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Notification Architecture Specimen Strip (no giant icon clutter) */}
            <div className="rounded-xl border border-[var(--border-hairline)] bg-surface-trench/70 p-6 sm:p-8">
              <div className="mb-6 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                <span>03 / {t("satellite_toast_title")} &amp; {t("splashed_push_notifications_title")}</span>
                <span className="hidden sm:inline text-[#6cc606]">LTR · RTL READY</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-8 xl:justify-between">
                <div className="max-w-full scale-[0.94] sm:scale-100">
                  <ToastDefault
                    title="Default Toast"
                    content="This is the default toast styling."
                  />
                </div>
                <div className="max-w-full scale-[0.94] sm:scale-100">
                  <ToastCustom
                    isRTL
                    title="אוסקר ווילד"
                    content="החיים מחקים את האמנות יותר מאשר האמנות מחקה את החיים."
                  />
                </div>
                <div className="hidden max-w-full xl:block">
                  <ToastCustom
                    accentColor="hsl(var(--accent))"
                    title="Louise Bourgeois"
                    content="Art is a guaranty of sanity."
                  />
                </div>
              </div>
            </div>
          </div>
        </LimitedWidthWrapper>
      </section>
    </>
  );
}
