"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import clsx from "clsx";
import { useApp, useTranslation } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";
import NamerLogoSvg from "@/components/NamerLogoSvg";
import CustomCheckbox from "@/app/the-actual-components/custom-checkbox/CustomCheckbox";
import { RadioGroup } from "@/components/ui/radio-group-custom";
import {
  AnimatedGithubIcon,
  AnimatedLanguagesIcon,
} from "@/components/animated-icons";
import StarfieldBackdrop from "@/components/landing-page/starfield/StarfieldBackdrop";

const loadMossy3DText = () =>
  import("@/app/the-actual-components/mossy-3d-text/Mossy3DText");

const LazyMossy3DText = dynamic(loadMossy3DText, {
  ssr: false,
  loading: () => (
    <div
      className="flex w-full items-center justify-center bg-[#0a0a0a]"
      style={{ height: "clamp(230px, 30vw, 350px)" }}
    >
      <NamerLogoSvg
        variant="solid"
        className="w-[180px] sm:w-[230px] text-[#3a3a3e] opacity-70"
      />
    </div>
  ),
});

function normalizeFooterPointer(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number }
): { x: number; y: number } {
  if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
  const relX = (clientX - rect.left) / rect.width;
  const relY = (clientY - rect.top) / rect.height;
  return {
    x: Math.max(-1, Math.min(1, relX * 2 - 1)),
    y: Math.max(-1, Math.min(1, relY * 2 - 1)),
  };
}

export interface FooterProps {
  onFooterElement?: (el: HTMLElement | null) => void;
  contentMaxWidth?: string;
  showStarfield?: boolean;
}

export default function Footer({
  onFooterElement,
  contentMaxWidth = "1200px",
  showStarfield = true,
}: FooterProps = {}) {
  const { lang, setLang } = useApp();
  const t = useTranslation();
  const isRTL = useIsRTL();

  const footerRef = useRef<HTMLElement | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0, active: false });
  const [isFooterHovered, setIsFooterHovered] = useState(false);
  const [shouldLoadScene, setShouldLoadScene] = useState(false);
  const [mossEnabled, setMossEnabled] = useState(true);
  const [ropesEnabled, setRopesEnabled] = useState(true);

  useEffect(() => {
    const el = footerRef.current;
    if (!el || shouldLoadScene) return;

    // Preload JS chunk gently once idle so Hero initial paint stays completely uncontested,
    // and mount WebGL either when scrolling within 1000px of the footer or after 1.4s idle.
    const preloadChunk = () => {
      void loadMossy3DText();
    };
    const triggerReady = () => {
      void loadMossy3DText();
      setShouldLoadScene(true);
    };

    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const preloadTimerId = window.setTimeout(preloadChunk, 450);
    const mountTimerId = window.setTimeout(triggerReady, 1400);
    const idleId = win.requestIdleCallback
      ? win.requestIdleCallback(preloadChunk, { timeout: 600 })
      : null;

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            triggerReady();
            observer?.disconnect();
          }
        },
        { rootMargin: "1000px 0px" }
      );
      observer.observe(el);
    }

    return () => {
      window.clearTimeout(preloadTimerId);
      window.clearTimeout(mountTimerId);
      if (idleId !== null && win.cancelIdleCallback) {
        win.cancelIdleCallback(idleId);
      }
      observer?.disconnect();
    };
  }, [shouldLoadScene]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const footerEl = footerRef.current;
    if (!footerEl) return;
    const rect = footerEl.getBoundingClientRect();
    const { x, y } = normalizeFooterPointer(e.clientX, e.clientY, rect);
    pointerTargetRef.current = { x, y, active: true };
    if (!isFooterHovered) setIsFooterHovered(true);
  };

  const handlePointerEnter = () => {
    setIsFooterHovered(true);
  };

  const handlePointerLeave = () => {
    setIsFooterHovered(false);
    pointerTargetRef.current = { x: 0, y: 0, active: false };
  };

  const getLinkWithLang = (href: string) =>
    lang === "en" ? href : `${href}?lang=${lang}`;

  const NameLink = (
    <Link
      href="https://maxim-bortnikov.netlify.app/"
      target="_blank"
      rel="noopener noreferrer"
      className="text-accent hover:underline"
    >
      {lang === "he" ? "מקסים בורטניקוב" : "Maxim Bortnikov"}
    </Link>
  );

  const NextLink = (
    <Link
      href="https://nextjs.org/"
      target="_blank"
      rel="noopener noreferrer"
      className="text-accent hover:underline"
    >
      Next.js
    </Link>
  );

  const PerplexityLink = (
    <Link
      href="https://www.perplexity.ai"
      target="_blank"
      rel="noopener noreferrer"
      className="text-accent hover:underline"
    >
      Perplexity
    </Link>
  );

  const FirebaseLink = (
    <Link
      href="https://firebase.studio/"
      target="_blank"
      rel="noopener noreferrer"
      className="text-accent hover:underline"
    >
      Firebase Studio
    </Link>
  );

  const GoogleAiStudioLink = (
    <Link
      href="https://aistudio.google.com/"
      target="_blank"
      rel="noopener noreferrer"
      className="text-accent hover:underline"
    >
      Google AI Studio
    </Link>
  );

  let inscription: React.ReactNode;
  if (lang === "he") {
    inscription = (
      <span dir="rtl">
        נבנה על ידי {NameLink} בעזרת {FirebaseLink}, {PerplexityLink}, {NextLink}{" "}
        ו‑{GoogleAiStudioLink}
      </span>
    );
  } else if (lang === "es") {
    inscription = (
      <span dir="ltr">
        Desarrollado por {NameLink} usando {NextLink}, {PerplexityLink},{" "}
        {FirebaseLink} y {GoogleAiStudioLink}
      </span>
    );
  } else {
    inscription = (
      <span dir="ltr">
        Built by {NameLink} using {NextLink}, {PerplexityLink}, {FirebaseLink},
        and {GoogleAiStudioLink}
      </span>
    );
  }

  return (
    <footer
      ref={(el) => {
        footerRef.current = el;
        onFooterElement?.(el);
      }}
      data-testid="namer-footer"
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      dir={isRTL ? "rtl" : "ltr"}
      className={clsx(
        "relative w-full overflow-hidden border-t border-[var(--border-subtle)]",
        "bg-[#141414] text-foreground",
        "px-5 sm:px-8 pt-12 pb-8"
      )}
      style={{ touchAction: "pan-y", backgroundColor: "#141414" }}
    >
      {showStarfield && (
        <StarfieldBackdrop contained backgroundColor="#141414" />
      )}
      <div
        className="relative z-10 mx-auto flex w-full flex-col"
        style={{ maxWidth: contentMaxWidth }}
      >
        {/* Top Multi-Column Obsidian Footer Grid */}
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand & attribution */}
          <div className="flex flex-col gap-3 sm:col-span-2 lg:col-span-5">
            <Link
              href={getLinkWithLang("/")}
              className="inline-flex w-fit items-center gap-3 text-xl font-bold tracking-tight text-foreground transition-colors hover:text-accent"
            >
        <a>  
          <img src="/logo.png" alt="logo" width="36" height="36" />
        </a>
              <span>{t("namer_ui")}</span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              {t("footer_tagline")}
            </p>
            <p
              className="mt-1 text-xs leading-relaxed text-muted-foreground/90"
              style={{ wordBreak: "break-word" }}
            >
              {inscription}
            </p>
          </div>

          {/* Explore column */}
          <div className="flex flex-col gap-3 lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground/85">
              {t("footer_col_explore")}
            </h3>
            <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href={getLinkWithLang("/components")}
                  className="transition-colors hover:text-foreground hover:underline underline-offset-4"
                >
                  {t("components")}
                </Link>
              </li>
              <li>
                <Link
                  href={getLinkWithLang("/showcase")}
                  className="transition-colors hover:text-foreground hover:underline underline-offset-4"
                >
                  {t("showcase")}
                </Link>
              </li>
              <li>
                <Link
                  href={getLinkWithLang("/attribution")}
                  className="transition-colors hover:text-foreground hover:underline underline-offset-4"
                >
                  {t("attribution")}
                </Link>
              </li>
              <li>
                <Link
                  href={getLinkWithLang("/")}
                  className="capitalize transition-colors hover:text-foreground hover:underline underline-offset-4"
                >
                  {t("home")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Ecosystem + Language switcher column */}
          <div className="flex flex-col justify-between gap-6 lg:col-span-4">
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground/85">
                {t("footer_col_ecosystem")}
              </h3>
              <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
                <li>
                  <Link
                    href={getLinkWithLang("/components")}
                    className="transition-colors hover:text-foreground hover:underline underline-offset-4"
                  >
                    {t("components")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="https://namer-ui-for-vue.netlify.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-foreground hover:underline underline-offset-4"
                  >
                    {t("vue-components")}
                  </Link>
                </li>
                <li>
                  <Link
                    href="https://github.com/Northstrix/namer-ui"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gh-icon-btn inline-flex items-center gap-2 transition-colors hover:text-foreground hover:underline underline-offset-4"
                  >
                    <AnimatedGithubIcon size={16} />
                    <span>GitHub</span>
                  </Link>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2">
              <span className="lang-icon-btn inline-flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground/85">
                <AnimatedLanguagesIcon size={15} />
                <span>{t("footer_col_language")}</span>
              </span>
              <RadioGroup
                value={lang}
                onChange={(next) => setLang(next as "en" | "he" | "es")}
                rtl={isRTL}
                size="xs"
                wrap={false}
                testIdPrefix="footer-lang"
                options={[
                  { value: "en", label: "EN" },
                  { value: "he", label: "עב" },
                  { value: "es", label: "ES" },
                ]}
                className="w-fit"
              />
            </div>
          </div>
        </div>

        {/* Centerpiece: Real Extruded 3D "נמר" Sculpture + Wrapping Retro Grid + Localized App-Gradient Moss + Falling PBD Ropes */}
        <div
          className="relative mt-8 rounded-xl border border-[var(--border-subtle)] bg-[#0a0a0a] overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]"
          style={{ minHeight: "clamp(230px, 30vw, 350px)" }}
        >
          {/* Overlaid Moss & Thread CustomCheckboxes on top of Mossy3DText (opaque panel, no blur over WebGL) */}
          <div
            data-testid="footer-mossy-controls"
            className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-center justify-center sm:justify-end gap-2"
          >
            <div
              className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-[var(--border-elevated)] bg-[#0f0f0f]/95 p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.72)]"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                data-testid="footer-toggle-moss"
                className={clsx(
                  "inline-flex w-fit items-center rounded-md border px-2 py-1 transition-colors",
                  mossEnabled
                    ? "border-[#6cc606]/50 bg-[#6cc606]/10"
                    : "border-[var(--border-hairline)] bg-surface-recessed"
                )}
              >
                <CustomCheckbox
                  checked={mossEnabled}
                  onChange={setMossEnabled}
                  label={mossEnabled ? t("mossy_3d_moss_on") : t("mossy_3d_moss_off")}
                  direction={isRTL ? "rtl" : "ltr"}
                  accentColor="#6cc606"
                  checkmarkColor="#050505"
                  backgroundColor="#151518"
                  borderColor="#2e2e36"
                  outlineHoverColor="#4d4d58"
                  borderRadius={4}
                  borderWidth={1.5}
                  size={15}
                  labelColor={mossEnabled ? "#fafafa" : "#a1a1aa"}
                  labelFontSize={11}
                  labelFontWeight={500}
                  labelSpacing={7}
                />
              </div>

              <div
                data-testid="footer-toggle-threads"
                className={clsx(
                  "inline-flex w-fit items-center rounded-md border px-2 py-1 transition-colors",
                  ropesEnabled
                    ? "border-[#00a2fa]/50 bg-[#00a2fa]/10"
                    : "border-[var(--border-hairline)] bg-surface-recessed"
                )}
              >
                <CustomCheckbox
                  checked={ropesEnabled}
                  onChange={setRopesEnabled}
                  label={ropesEnabled ? t("mossy_3d_ropes_on") : t("mossy_3d_ropes_off")}
                  direction={isRTL ? "rtl" : "ltr"}
                  accentColor="#00a2fa"
                  checkmarkColor="#050505"
                  backgroundColor="#151518"
                  borderColor="#2e2e36"
                  outlineHoverColor="#4d4d58"
                  borderRadius={4}
                  borderWidth={1.5}
                  size={15}
                  labelColor={ropesEnabled ? "#fafafa" : "#a1a1aa"}
                  labelFontSize={11}
                  labelFontWeight={500}
                  labelSpacing={7}
                />
              </div>
            </div>
          </div>

          {shouldLoadScene ? (
            <LazyMossy3DText
              text="נמר"
              gradientColors={["#4776cb", "#a19fe5", "#6cc606"]}
              neutralColor="#737373"
              gridNeutralColor="#484848"
              ropeCount={7}
              mossDensity={200}
              mossEnabled={mossEnabled}
              ropesEnabled={ropesEnabled}
              showRetroGrid={true}
              height="clamp(230px, 30vw, 350px)"
              externalPointerRef={pointerTargetRef}
              isContainerHovered={isFooterHovered}
            />
          ) : (
            <div
              className="flex w-full items-center justify-center bg-[#0a0a0a]"
              style={{ height: "clamp(230px, 30vw, 350px)" }}
            >
              <NamerLogoSvg
                variant="solid"
                className="w-[180px] sm:w-[230px] text-[#3a3a3e] opacity-70"
              />
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
