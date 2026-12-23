"use client";

import {
  Suspense,
  useState,
  useEffect,
  useRef,
  useCallback,
  type CSSProperties,
} from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import clsx from "clsx";

import TruncatingNavbar from "@/components/CustomizedTruncatingNavbar";
import LimitedWidthWrapper from "@/components/landing-page/limited-width-wrapper";
import UnifiedHeroLayout from "@/components/landing-page/hero-section/two-column-layout";
import HeroBackdrop from "@/components/landing-page/hero-section/HeroBackdrop";
import UnblurringWrapper from "@/components/landing-page/hero-section/unblurringWrapper";
import Footer from "@/components/landing-page/footer/Footer";
import {
  FOOTER_CAT_DELAY_MS,
  FOOTER_MIN_VISIBLE_TOP_PX,
  HERO_CAT_DELAY_MS,
  hasFooterTopEnteredViewport,
} from "@/components/landing-page/cat-vs-tree/catVsTreeUtils";

import { useTranslation, useApp } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";

const loadCatVsTreeOverlay = () =>
  import("@/components/landing-page/cat-vs-tree/CatVsTreeOverlay");

const LazyCatVsTreeOverlay = dynamic(loadCatVsTreeOverlay, { ssr: false });

export default function LandingPage() {
  const t = useTranslation();
  const { lang } = useApp();
  const isRTL = useIsRTL();

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [scrollContainerEl, setScrollContainerEl] =
    useState<HTMLDivElement | null>(null);
  const [heroContainerEl, setHeroContainerEl] =
    useState<HTMLDivElement | null>(null);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [heroPreviewEl, setHeroPreviewEl] = useState<HTMLDivElement | null>(
    null
  );
  const [footerEl, setFooterEl] = useState<HTMLElement | null>(null);
  const [isWindowLoaded, setIsWindowLoaded] = useState(
    typeof document !== "undefined" ? document.readyState === "complete" : false
  );
  const [areFontsReady, setAreFontsReady] = useState(false);
  const [heroSpecimenReady, setHeroSpecimenReady] = useState(false);
  const [heroDelayElapsed, setHeroDelayElapsed] = useState(false);
  const [footerEntered80Px, setFooterEntered80Px] = useState(false);
  const [footerDelayElapsed, setFooterDelayElapsed] = useState(false);

  const handleHeroReady = useCallback(() => {
    setHeroSpecimenReady(true);
  }, []);

  const assignScrollRef = useCallback((el: HTMLDivElement | null) => {
    scrollContainerRef.current = el;
    setScrollContainerEl(el);
  }, []);

  useEffect(() => {
    // Preserve the existing styles so they can be restored on unmount.
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;

    // Use the page's scroll container instead of native document scrolling.
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, []);

  // Track document load + font readiness so all hero elements are loaded before the 2.7s countdown starts
  useEffect(() => {
    let cancelled = false;

    const markLoaded = () => {
      if (!cancelled) setIsWindowLoaded(true);
    };

    if (document.readyState === "complete") {
      markLoaded();
    } else {
      window.addEventListener("load", markLoaded, { once: true });
    }

    const fontsObj = (document as unknown as { fonts?: { ready?: Promise<unknown> } }).fonts;
    if (fontsObj?.ready) {
      fontsObj.ready.then(() => {
        if (!cancelled) setAreFontsReady(true);
      });
    } else {
      setAreFontsReady(true);
    }

    // Fallback safety timer in case fonts.ready or WebGL callback is suppressed
    const fallbackId = window.setTimeout(() => {
      if (!cancelled) {
        setIsWindowLoaded(true);
        setAreFontsReady(true);
      }
    }, 1500);

    return () => {
      cancelled = true;
      window.removeEventListener("load", markLoaded);
      window.clearTimeout(fallbackId);
    };
  }, []);

  const allHeroElementsLoaded =
    isWindowLoaded && areFontsReady && heroSpecimenReady && Boolean(heroPreviewEl);

  // Wait 2.7s after all Hero elements have loaded, prefetching CatVsTreeOverlay chunk in the meantime
  useEffect(() => {
    if (!allHeroElementsLoaded) return;

    void loadCatVsTreeOverlay();
    const timerId = window.setTimeout(() => {
      setHeroDelayElapsed(true);
    }, HERO_CAT_DELAY_MS);

    return () => window.clearTimeout(timerId);
  }, [allHeroElementsLoaded]);

  // Detect when at least 80px of Footer's top height enters the viewport
  useEffect(() => {
    if (!footerEl) {
      setFooterEntered80Px(false);
      return;
    }

    let rafCheckId = 0;
    const evaluateFooter = () => {
      rafCheckId = 0;
      const rect = footerEl.getBoundingClientRect();
      const entered = hasFooterTopEnteredViewport(
        rect,
        window.innerHeight,
        FOOTER_MIN_VISIBLE_TOP_PX
      );
      setFooterEntered80Px(entered);
    };

    const scheduleEval = () => {
      if (rafCheckId) return;
      rafCheckId = window.requestAnimationFrame(evaluateFooter);
    };

    evaluateFooter();
    const scrollTarget = scrollContainerEl || window;
    scrollTarget.addEventListener("scroll", scheduleEval, { passive: true });
    window.addEventListener("resize", scheduleEval, { passive: true });

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(scheduleEval, {
        root: null,
        threshold: [0, 0.05, 0.1, 0.25],
      });
      observer.observe(footerEl);
    }

    return () => {
      if (rafCheckId) window.cancelAnimationFrame(rafCheckId);
      scrollTarget.removeEventListener("scroll", scheduleEval);
      window.removeEventListener("resize", scheduleEval);
      observer?.disconnect();
    };
  }, [footerEl, scrollContainerEl]);

  // Wait 3.2s after at least 80px of Footer top height has entered viewport before mounting on Footer
  useEffect(() => {
    if (!footerEntered80Px) {
      setFooterDelayElapsed(false);
      return;
    }

    void loadCatVsTreeOverlay();
    const timerId = window.setTimeout(() => {
      setFooterDelayElapsed(true);
    }, FOOTER_CAT_DELAY_MS);

    return () => window.clearTimeout(timerId);
  }, [footerEntered80Px]);

  const catPlacement: "hero" | "footer" | null =
    footerDelayElapsed && footerEntered80Px && footerEl
      ? "footer"
      : heroDelayElapsed && heroPreviewEl
      ? "hero"
      : null;

  const getLinkWithLang = (href: string) =>
    lang === "en" ? href : `${href}?lang=${lang}`;

  const scrollContainerStyle: CSSProperties = {
    position: "relative",
    zIndex: 10,
    height: "100vh",
    width: "100vw",
    overflowY: "auto",
    overflowX: "hidden",
    direction: isRTL ? "rtl" : "ltr",
    display: "flex",
    flexDirection: "column",
    scrollbarGutter: "stable",
  };

  const innerContentStyle: CSSProperties = {
    direction: isRTL ? "rtl" : "ltr",
    flexGrow: 1,
    width: "100%",
  };

  return (
    <Suspense fallback={null}>
      {catPlacement !== null && (
        <LazyCatVsTreeOverlay
          active={true}
          placement={catPlacement}
          anchorEl={catPlacement === "footer" ? footerEl : heroPreviewEl}
          mirrored={lang === "he"}
          scrollContainerEl={scrollContainerEl}
        />
      )}

      <UnblurringWrapper delay={0} duration={0.2}>
        <div style={scrollContainerStyle} ref={assignScrollRef}>
          {/* Sticky header */}
          <div
            style={{
              position: "sticky",
              top: 0,
              zIndex: 40,
              width: "100%",
            }}
          >
            <LimitedWidthWrapper expandToFull={isSearchOpen} maxWidth="1648px">
              <TruncatingNavbar
                icon="/logo.png"
                appName={t("namer_ui")}
                routes={[
                  {
                    name: t("components"),
                    link: getLinkWithLang("/components"),
                  },
                  {
                    name: t("vue-components"),
                    link: "https://namer-ui-for-vue.netlify.app/",
                    external: true,
                  },
                  {
                    name: t("showcase"),
                    link: getLinkWithLang("/showcase"),
                  },
                ]}
                homeRoute={getLinkWithLang("/")}
                scrolledBg="rgba(10, 10, 14, 0.9)"
                mobileBg="var(--surface-recessed)"
                outlineColor="hsl(var(--border))"
                navbarHoverOutline="var(--hovered-border)"
                placeholderText={t("search_placeholder_text")}
                shortcutKey="K"
                onSearchStateChange={setIsSearchOpen}
                scrollContainerRef={scrollContainerRef}
                baseMaxWidth="1200px"
                scrolledMaxWidth="1600px"
                buttonBg="var(--surface-base)"
                buttonOutline="hsl(var(--border))"
                buttonHoverBg="var(--surface-elevated)"
                keyAreaBg="var(--surface-card)"
                keyAreaOutline="hsl(var(--border))"
                keyAreaHoverOutline="var(--hovered-border)"
                keyAreaHoverBg="var(--surface-hover)"
                buttonIconGap={28}
                buttonHoverOutline="var(--hovered-border)"
              />
            </LimitedWidthWrapper>
          </div>

          {/* Main content */}
          <div
            style={innerContentStyle}
            className={clsx(isRTL && "rtl-content")}
          >
            <AnimatePresence>
              {isSearchOpen && (
                <motion.div
                  key="blur-overlay"
                  initial={{
                    backdropFilter: "blur(0px)",
                    opacity: 0,
                  }}
                  animate={{
                    backdropFilter: "blur(6px)",
                    opacity: 1,
                  }}
                  exit={{
                    backdropFilter: "blur(0px)",
                    opacity: 0,
                  }}
                  transition={{
                    duration: 0.35,
                    ease: "easeInOut",
                  }}
                  className="fixed inset-0 z-10 bg-black/40"
                />
              )}
            </AnimatePresence>

            <div
              ref={setHeroContainerEl}
              className="relative w-full min-h-screen overflow-hidden bg-[#02101a] -mt-[56px] pt-[56px] min-[940px]:-mt-[64px] min-[940px]:pt-[64px]"
            >
              <HeroBackdrop
                scrollContainerEl={scrollContainerEl}
                heroContainerEl={heroContainerEl}
                isRTL={isRTL}
              />
              <div className="relative z-10 pointer-events-none">
                <UnifiedHeroLayout
                  previewCardRef={setHeroPreviewEl}
                  onHeroReady={handleHeroReady}
                />
              </div>
            </div>

            <Footer
              onFooterElement={setFooterEl}
              contentMaxWidth="1548px"
              showStarfield={true}
            />
          </div>
        </div>
      </UnblurringWrapper>
    </Suspense>
  );
}
