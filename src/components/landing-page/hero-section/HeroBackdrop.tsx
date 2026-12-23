"use client";

import React, { useEffect, useRef } from "react";
import dynamic from "next/dynamic";

const LazySpiralPines = dynamic(
  () => import("@/components/backgrounds/SpiralPines"),
  { ssr: false }
);

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/**
 * Smooth cubic ease-in-out curve for scroll-driven darkening progression.
 */
function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export interface HeroBackdropProps {
  scrollContainerEl: HTMLDivElement | null;
  heroContainerEl: HTMLDivElement | null;
  isRTL?: boolean;
}

export default function HeroBackdrop({
  scrollContainerEl,
  heroContainerEl,
  isRTL = false,
}: HeroBackdropProps) {
  const primaryShadowRef = useRef<HTMLDivElement | null>(null);
  const deepShadowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const target: EventTarget = scrollContainerEl || window;
    let rafId = 0;

    const applyShadow = () => {
      rafId = 0;
      const scrollTop = scrollContainerEl
        ? scrollContainerEl.scrollTop
        : window.scrollY;
      const heroHeight =
        heroContainerEl?.getBoundingClientRect().height ||
        window.innerHeight ||
        900;

      const maxScroll = Math.max(220, heroHeight * 0.68);
      const raw = clamp01(scrollTop / maxScroll);
      // Respond smoothly from the very first scroll pixel with an eased curve
      const eased = easeInOutCubic(Math.pow(raw, 0.78));

      if (primaryShadowRef.current) {
        const opacity = 0.24 + 0.76 * eased;
        const heightPct = 34 + 50 * eased;
        primaryShadowRef.current.style.opacity = opacity.toFixed(4);
        primaryShadowRef.current.style.height = `${heightPct.toFixed(2)}%`;
      }

      if (deepShadowRef.current) {
        const deepOpacity = 0.1 + 0.85 * eased;
        deepShadowRef.current.style.opacity = deepOpacity.toFixed(4);
      }
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(applyShadow);
    };

    applyShadow();
    target.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      target.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [scrollContainerEl, heroContainerEl]);

  return (
    <div
      data-testid="hero-spiral-pines-backdrop"
      className="absolute inset-0 z-0 overflow-hidden bg-[#02101a]"
      style={{ containerType: "size" }}
    >
      <LazySpiralPines
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "max(100cqw, calc(100cqh * 16 / 9))",
          height: "max(100cqh, calc(100cqw * 9 / 16))",
          aspectRatio: "16 / 9",
        }}
      />

      {/* Uniform atmospheric darkening + subtle directional text-legibility scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isRTL
            ? "radial-gradient(ellipse 68% 74% at 74% 50%, rgba(4, 5, 8, 0.44) 0%, rgba(4, 5, 8, 0.14) 64%, transparent 100%), linear-gradient(180deg, rgba(6, 7, 10, 0.68) 0%, rgba(6, 7, 10, 0.50) 46%, rgba(6, 7, 10, 0.62) 100%)"
            : "radial-gradient(ellipse 68% 74% at 26% 50%, rgba(4, 5, 8, 0.44) 0%, rgba(4, 5, 8, 0.14) 64%, transparent 100%), linear-gradient(180deg, rgba(6, 7, 10, 0.68) 0%, rgba(6, 7, 10, 0.50) 46%, rgba(6, 7, 10, 0.62) 100%)",
        }}
      />

      {/* Subtle 110px eased top shadow (72% -> 0%) to darken top edge of hero scene */}
      <div
        data-testid="hero-eased-top-shadow"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0"
        style={{
          height: "110px",
          background:
            "linear-gradient(to bottom, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0.675) 15%, rgba(0, 0, 0, 0.551) 30%, rgba(0, 0, 0, 0.371) 48%, rgba(0, 0, 0, 0.191) 66%, rgba(0, 0, 0, 0.056) 84%, rgba(0, 0, 0, 0) 100%)",
        }}
      />

      {/* Scroll-driven multi-stop eased bottom shadow fading cleanly into #000 */}
      <div
        ref={primaryShadowRef}
        data-testid="hero-eased-bottom-shadow"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0"
        style={{
          height: "34%",
          opacity: 0.24,
          willChange: "opacity, height",
          background:
            "linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.04) 18%, rgba(0, 0, 0, 0.14) 36%, rgba(0, 0, 0, 0.34) 55%, rgba(0, 0, 0, 0.58) 73%, rgba(0, 0, 0, 0.84) 89%, #000 100%)",
        }}
      />

      {/* Extra lower-edge darkening wash that deepens with downward scroll */}
      <div
        ref={deepShadowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%]"
        style={{
          opacity: 0.1,
          willChange: "opacity",
          background:
            "linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.28) 45%, rgba(0, 0, 0, 0.72) 80%, #000 100%)",
        }}
      />
    </div>
  );
}
