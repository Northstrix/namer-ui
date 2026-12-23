"use client";

import { Suspense } from "react";
import { Sparkle } from "lucide-react";
import MagicText from "@/app/the-actual-components/magic-text/MagicText";
import { useTranslation } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";
import LimitedWidthWrapper from "../limited-width-wrapper";
import ButtonSection from "./button-section";
import HeroSpecimenWorkbench from "./HeroSpecimenWorkbench";

interface TwoColumnLayoutProps {
  previewCardRef?: React.Ref<HTMLDivElement>;
  onHeroReady?: () => void;
}

export default function TwoColumnLayout({
  previewCardRef,
  onHeroReady,
}: TwoColumnLayoutProps) {
  const t = useTranslation();
  const isRTL = useIsRTL();

  const stunningWord = t("hero_word_stunning");

  return (
    <Suspense fallback={null}>
      <section className="hero-unified-section pointer-events-none" data-testid="hero-section">
        <LimitedWidthWrapper maxWidth="1548px">
          <div className="grid grid-cols-1 lg:grid-cols-2 items-center gap-7 lg:gap-10 w-full">
            {/* Editorial Copy Column — clean unboxed typography across all viewports */}
            <div
              data-testid="hero-editorial-panel"
              dir={isRTL ? "rtl" : "ltr"}
              className="flex flex-col justify-center min-w-0 pointer-events-none"
            >
              <div className="pointer-events-auto flex flex-col items-center lg:items-start justify-center text-center lg:text-start px-2 sm:px-4 lg:px-0 lg:pe-4">
                <h1 className="font-bold tracking-[-0.03em] leading-[1.06] text-[clamp(2.25rem,3.6vw,3.45rem)] text-foreground">
                  {t("hero_top_text_prefix")}{" "}
                  <MagicText
                    sparkleIcon={<Sparkle size={26} stroke="none" color="#ff7a00" />}
                    starSize="clamp(20px, 1.8vw, 30px)"
                    mirrored={isRTL}
                  >
                    {stunningWord}
                  </MagicText>{" "}
                  {t("hero_top_text_suffix")}
                </h1>

                <p className="mt-4 max-w-[52ch] text-base sm:text-[17px] leading-relaxed text-foreground/80">
                  {t("hero_subtext")}
                </p>

                <ButtonSection />
              </div>
            </div>

            {/* Interactive Toolcraft Specimen Workbench Column */}
            <div className="min-w-0 w-full flex pointer-events-auto">
              <HeroSpecimenWorkbench
                cardRef={previewCardRef}
                onHeroReady={onHeroReady}
              />
            </div>
          </div>
        </LimitedWidthWrapper>
      </section>
    </Suspense>
  );
}
