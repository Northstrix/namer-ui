"use client";

import React, { useEffect, useRef } from "react";

interface Star {
  nx: number;
  ny: number;
  layer: number;
  r: number;
  baseAlpha: number;
  flickAmp: number;
  spd1: number;
  spd2: number;
  phase1: number;
  phase2: number;
  sparkleSpd: number;
  sparklePhase: number;
  riseY: number;
  col: string;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function mulberry32(seed: number): () => number {
  let s = seed;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createInitialStars(): Star[] {
  const stars: Star[] = [];
  const rand = mulberry32(1959);
  for (let i = 0; i < 155; i++) {
    const sz = rand();
    const layer = sz < 0.65 ? 0 : sz < 0.9 ? 1 : 2;
    const r =
      layer === 0
        ? 0.55 + rand() * 0.5
        : layer === 1
        ? 0.95 + rand() * 0.55
        : 1.4 + rand() * 0.6;
    const riseY =
      layer === 0
        ? 0.0012 + rand() * 0.001
        : layer === 1
        ? 0.0024 + rand() * 0.0014
        : 0.004 + rand() * 0.0018;
    stars.push({
      nx: rand(),
      ny: rand(),
      layer,
      r,
      baseAlpha:
        layer === 0
          ? 0.28 + rand() * 0.36
          : layer === 1
          ? 0.48 + rand() * 0.34
          : 0.68 + rand() * 0.26,
      flickAmp:
        layer === 0
          ? 0.16 + rand() * 0.22
          : layer === 1
          ? 0.2 + rand() * 0.24
          : 0.24 + rand() * 0.24,
      spd1: 0.9 + rand() * 2.1,
      spd2: 2.3 + rand() * 3.8,
      phase1: rand() * Math.PI * 2,
      phase2: rand() * Math.PI * 2,
      sparkleSpd: 0.35 + rand() * 0.75,
      sparklePhase: rand() * Math.PI * 2,
      riseY,
      col:
        rand() > 0.84
          ? "#CFE4FF"
          : rand() > 0.68
          ? "#E5E2FF"
          : rand() > 0.93
          ? "#FFF6DF"
          : "#FFFFFF",
    });
  }
  return stars;
}

export interface StarfieldBackdropProps {
  contained?: boolean;
  backgroundColor?: string;
}

export default function StarfieldBackdrop({
  contained = false,
  backgroundColor = "#000000",
}: StarfieldBackdropProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const stars = createInitialStars();
    let starTime = 0;
    let starDpr = 1;
    let starW = contained ? canvas.clientWidth || 1200 : window.innerWidth;
    let starH = contained ? canvas.clientHeight || 600 : window.innerHeight;
    let lastMs = performance.now();
    let rafId = 0;

    const handleResize = () => {
      starDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (contained) {
        const parent = canvas.parentElement;
        starW = Math.max(240, parent?.clientWidth || canvas.clientWidth || window.innerWidth);
        starH = Math.max(180, parent?.clientHeight || canvas.clientHeight || 480);
      } else {
        starW = Math.max(320, window.innerWidth);
        starH = Math.max(240, window.innerHeight);
      }
      canvas.width = Math.round(starW * starDpr);
      canvas.height = Math.round(starH * starDpr);
    };

    const draw = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.0001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      starTime += dt;

      ctx.setTransform(starDpr, 0, 0, starDpr, 0, 0);
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, starW, starH);

      const pad = 14;
      const spanH = starH + pad * 2;
      for (const st of stars) {
        st.ny -= st.riseY * dt;
        if (st.ny < 0) {
          st.ny = 1 - (-st.ny % 1);
          st.nx = Math.random();
        }
        const x = st.nx * starW;
        const y = st.ny * spanH - pad;

        const wave =
          0.62 * Math.sin(starTime * st.spd1 + st.phase1) +
          0.38 * Math.sin(starTime * st.spd2 + st.phase2);
        const glint =
          st.layer === 2
            ? Math.pow(
                0.5 + 0.5 * Math.sin(starTime * st.sparkleSpd + st.sparklePhase),
                10
              )
            : 0;
        const alpha = clamp(
          st.baseAlpha + wave * st.flickAmp + glint * 0.28,
          0.08,
          1.0
        );
        const rad =
          st.r * (0.86 + 0.16 * (wave * 0.5 + 0.5) + glint * 0.26);

        if (st.layer === 2 && alpha > 0.35) {
          ctx.globalAlpha = alpha * 0.18;
          ctx.fillStyle = st.col;
          ctx.beginPath();
          ctx.arc(x, y, rad * 2.9, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.col;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();

        if (st.layer === 2 && glint > 0.25) {
          const arm = rad * (2.6 + glint * 2.4);
          ctx.globalAlpha = glint * 0.72;
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(x - arm, y);
          ctx.lineTo(x + arm, y);
          ctx.moveTo(x, y - arm);
          ctx.lineTo(x, y + arm);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(draw);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    let ro: ResizeObserver | null = null;
    if (contained && typeof ResizeObserver !== "undefined" && canvas.parentElement) {
      ro = new ResizeObserver(handleResize);
      ro.observe(canvas.parentElement);
    }
    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.removeEventListener("resize", handleResize);
      ro?.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [contained, backgroundColor]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="starfield-backdrop"
      aria-hidden="true"
      className={
        contained
          ? "pointer-events-none absolute inset-0 z-0 block h-full w-full"
          : "pointer-events-none fixed inset-0 z-0 block h-screen w-screen"
      }
      style={{ background: backgroundColor }}
    />
  );
}
