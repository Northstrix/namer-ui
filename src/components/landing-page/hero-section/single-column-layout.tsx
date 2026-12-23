"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import clsx from "clsx";
import { useTranslation } from "@/context/app-context";
import { useToast } from "@/hooks/use-toast";
import useIsRTL from "@/hooks/useIsRTL";
import { HeroCollage, HeroCardConfig } from "./hero-collage";
import ButtonSection from "./button-section";
import Spiral from "@/app/the-actual-components/spiral/Spiral";
import { FishyButton } from "@/app/the-actual-components/fishy-button/FishyButton";
import WonderlandCard from "@/app/the-actual-components/wonderland-card/WonderlandCard";
import { ShamayimToggleSwitch } from "@/app/the-actual-components/shamayim-toggle-switch/ShamayimToggleSwitch";
import SliderHeroSection from "@/app/the-actual-components/slider-hero-section/SliderHeroSection";
import MagicText from "@/app/the-actual-components/magic-text/MagicText";
import { IconFlareFilled, IconJewishStarFilled, IconBoltFilled } from "@tabler/icons-react";

const isRTLCheck = (text: string): boolean =>
  /[\u0590-\u05FF\u0600-\u06FF\u0700-\u074F]/.test(text || "");

const lerp = (
  x: number,
  x1: number,
  x2: number,
  y1: number,
  y2: number
): number => {
  if (x <= x1) return y1;
  if (x >= x2) return y2;
  return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);
};

export default function SingleColumnLayout() {
  const { toast } = useToast();
  const t = useTranslation();
  const isRTL = useIsRTL();
  const [windowWidth, setWindowWidth] = useState<number>(640);

  useEffect(() => {
    const checkScreen = () => {
      setWindowWidth(window.innerWidth);
    };
    checkScreen();
    window.addEventListener("resize", checkScreen);
    return () => {
      window.removeEventListener("resize", checkScreen);
    };
  }, []);

  const stunningWord = t("hero_word_stunning");

  const sparkleIcon = useMemo(() => {
    if (isRTL) {
      return <IconJewishStarFilled size={28} color="currentColor" />;
    }
    if (
      stunningWord.toLowerCase().includes("impresionante") ||
      stunningWord.toLowerCase().includes("asombroso")
    ) {
      return <IconBoltFilled size={28} color="currentColor" />;
    }
    return <IconFlareFilled size={28} color="currentColor" />;
  }, [isRTL, stunningWord]);

  const sliderMainTitle = t("hero_slider_hero_title");
  const opt1 = t("hero_slider_hero_option_1");
  const opt2 = t("hero_slider_hero_option_2");
  const opt3 = t("hero_slider_hero_option_3");
  const opt4 = t("hero_slider_hero_option_4");

  const sliderOptions = useMemo(
    () => [
      {
        text: opt1,
        imageUrl:
          "https://raw.githubusercontent.com/Northstrix/my-portfolio/refs/heads/main/public/blueberry-loom.webp",
      },
      {
        text: opt2,
        imageUrl:
          "https://raw.githubusercontent.com/Northstrix/my-portfolio/refs/heads/main/public/namer-ui-for-vue.webp",
      },
      {
        text: opt3,
        imageUrl:
          "https://raw.githubusercontent.com/Northstrix/my-portfolio/refs/heads/main/public/nof.webp",
      },
      {
        text: opt4,
        imageUrl:
          "https://raw.githubusercontent.com/Northstrix/my-portfolio/refs/heads/main/public/merucav.webp",
      },
    ],
    [opt1, opt2, opt3, opt4]
  );

  const desktopTitleAlign = isRTLCheck(sliderMainTitle) ? "right" : "left";

  const fishyDemo = useMemo(
    () => (
      <div className="flex flex-col gap-12 w-full p-8 items-center justify-center bg-white">
        <div className="flex flex-wrap items-center justify-center gap-6 w-full">
          <FishyButton
            type="button"
            className="button--1"
            onClick={() =>
              toast({
                title: t("namer_ui"),
                description: t("fishy_button_toast_1"),
              })
            }
          >
            One
          </FishyButton>
          <FishyButton
            type="button"
            className="button--2"
            borderRadius="4px"
            fishSpeed="1.9s"
            onClick={() =>
              toast({
                title: t("namer_ui"),
                description: t("fishy_button_toast_2"),
              })
            }
          >
            Dos
          </FishyButton>
          <FishyButton
            type="button"
            className="button--3"
            onClick={() =>
              toast({
                title: t("namer_ui"),
                description: t("fishy_button_toast_3"),
              })
            }
          >
            שלוש
          </FishyButton>
        </div>
      </div>
    ),
    [toast, t]
  );

  const logoDemo = useMemo(
    () => (
      <div className="flex items-center justify-center bg-white w-full h-full">
        <div
          style={{
            aspectRatio: "1 / 1",
            width: "196px",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            background: "var(--surface-pure-white)",
          }}
        >
          <img
            src="/logo.png"
            alt="App Logo"
            width={76}
            height={76}
            style={{ display: "block", objectFit: "contain" }}
          />
        </div>
      </div>
    ),
    []
  );

  const wonderlandDemo = useMemo(
    () => (
      <WonderlandCard
        imageSrc="https://raw.githubusercontent.com/Northstrix/wonderland-card/refs/heads/main/public/second-card-image.png"
        inscription={["啟蒙"]}
        componentWidth="480px"
        aspectRatio="3/4"
        imageHeightPercentage={78}
        borderRadius="20px"
        cols={24}
        flipHue={0}
        flipRange={1}
        maxTiltDeg={12}
        fillParent
      />
    ),
    []
  );

  const spiralDemo = useMemo(
    () => (
      <div className="flex items-center justify-center w-full h-full bg-[hsl(var(--accent))]">
        <div className="flex items-center justify-center max-w-[400px] aspect-square cursor-pointer">
          <Spiral
            spiralColor="250, 250, 250"
            defaultDistortion={1}
            hoverDistortion={4}
            clickDistortion={6}
            strokeWidth={3.14}
          />
        </div>
      </div>
    ),
    []
  );

  const toggleDemo = useMemo(
    () => (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: "0.95rem",
          height: "100%",
          width: "100%",
          borderRadius: "0.5rem",
          backgroundImage: "linear-gradient(45deg, var(--demo-sky-start), var(--demo-sky-end))",
          fontSize: "1.02rem",
          padding: "1rem",
          direction: "ltr",
        }}
      >
        <div
          style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "0.625em" }}
        >
          <span style={{ color: "var(--demo-sky-ink)", fontWeight: 500 }}>Mobile Data</span>
          <ShamayimToggleSwitch
            defaultState={true}
            onChange={(isOn) =>
              toast({
                title: t("namer_ui"),
                description: isOn
                  ? t("shamayim_toggle_switch_toast_top_on")
                  : t("shamayim_toggle_switch_toast_top_off"),
              })
            }
          />
        </div>
        <div
          style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "0.625em" }}
        >
          <ShamayimToggleSwitch
            defaultState={true}
            mirrored
            onChange={(isOn) =>
              toast({
                title: t("namer_ui"),
                description: isOn
                  ? t("shamayim_toggle_switch_toast_bottom_on")
                  : t("shamayim_toggle_switch_toast_bottom_off"),
              })
            }
          />
          <span style={{ color: "var(--demo-sky-ink)", fontWeight: 500 }}>נתונים סלולריים</span>
        </div>
      </div>
    ),
    [toast, t]
  );

  const heroCards = useMemo(() => {
    const fishyLeft = `${lerp(windowWidth, 390, 1280, 42, 37).toFixed(2)}%`;

    const baseCards: HeroCardConfig[] = [
      {
        id: 1,
        element: fishyDemo,
        width: 200,
        height: 271,
        zIndex: 7,
        style: { left: fishyLeft, top: isRTL ? "24%" : "14%" },
        animationDuration: "9.2s",
        borderRadius: "12px",
      },
      {
        id: 2,
        element: spiralDemo,
        width: 220,
        height: 220,
        zIndex: 3,
        style: { right: isRTL ? "8%" : "13%", top: isRTL ? "37%" : "39%" },
        animationDuration: "3.2s",
        borderRadius: "50%",
      },
      {
        id: 3,
        element: wonderlandDemo,
        width: 300,
        height: 400,
        zIndex: 5,
        style: { left: "0%", bottom: "11%" },
        animationDuration: "7.2s",
        borderRadius: "20px",
      },
      {
        id: 4,
        element: toggleDemo,
        width: 320,
        height: 156,
        zIndex: 2,
        style: { right: "9%", top: "2%" },
        animationDuration: "6.1s",
        borderRadius: "10px",
      },
      {
        id: 5,
        element: (
          <SliderHeroSection
            title={sliderMainTitle}
            showcaseOptions={sliderOptions}
            onOptionClick={(option) =>
              toast({
                title: t("namer_ui"),
                description: `${t("slider_hero_toast_clicked")}: ${option}`,
              })
            }
            desktopVersionBottomThreshold={100}
            onOptionHover={() => {}}
            desktopTitleAlign={desktopTitleAlign}
            desktopFontSize="19px"
            mobileFontSize="19px"
            desktopShowcaseFontSize="13.6px"
            mobileShowcaseFontSize="13.6px"
            height="100%"
            desktopPadding={{ top: "5px", bottom: "13px", leftRight: "11px" }}
            mobilePadding={{ top: "8px", bottom: "8px", leftRight: "2px" }}
            darkenImages={0.62}
          />
        ),
        width: 334,
        height: 244,
        zIndex: 4,
        style: { right: "10px", bottom: "3%" },
        animationDuration: "7.8s",
        outline: true,
      },
      {
        id: 6,
        element: logoDemo,
        width: 196,
        height: 196,
        zIndex: 1,
        style: { right: "1%", top: "16%" },
        animationDuration: "4.6s",
        borderRadius: "18.4px",
      },
    ];

    if (isRTL) {
      baseCards.forEach((card) => {
        const { left, right, ...rest } = card.style;
        if (left !== undefined) {
          card.style = { ...rest, right: left };
        } else if (right !== undefined) {
          card.style = { ...rest, left: right };
        }
      });
    }

    return baseCards;
  }, [
    windowWidth,
    isRTL,
    sliderMainTitle,
    sliderOptions,
    desktopTitleAlign,
    fishyDemo,
    spiralDemo,
    wonderlandDemo,
    toggleDemo,
    logoDemo,
    toast,
    t,
  ]);

  return (
    <Suspense fallback={null}>
      <section
        className={clsx(
          "relative w-full overflow-x-hidden flex flex-col items-center text-center gap-8 pb-8"
        )}
      >
        {/* Text Section */}
        <div
          className="flex flex-col items-center justify-center"
          dir={isRTL ? "rtl" : "ltr"}
        >
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-foreground mt-[24px]">
            {t("hero_top_text_prefix")}{" "}
            <MagicText sparkleIcon={sparkleIcon} mirrored={isRTL}>
              {stunningWord}
            </MagicText>{" "}
            {t("hero_top_text_suffix")}
          </h1>

          <p className="mt-5 max-w-xl text-muted-foreground text-base md:text-lg mx-auto">
            {t("hero_subtext")}
          </p>

          <ButtonSection />
        </div>

        {/* Collage */}
        <div className="relative w-full flex items-center justify-center pt-4">
          <HeroCollage cards={heroCards} outlineDisabled={false} isRTL={isRTL} />
        </div>
      </section>
    </Suspense>
  );
}
