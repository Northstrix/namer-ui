"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BooleanOperator,
  clampCellSize,
  computeCursorWaveBoost,
  evaluateBooleanCell,
  pickMosaicColor,
} from "./booleanMosaicUtils";
import { cn } from "@/lib/utils";

export interface BooleanMosaicProps {
  /** Bitwise logic operator used to evaluate cell coordinates */
  operator?: BooleanOperator;
  /** Square tile dimension in CSS pixels [8..48] */
  cellSize?: number;
  /** Gap between adjacent mosaic cells in CSS pixels */
  cellGap?: number;
  /** Animation phase speed multiplier [0..4] */
  speed?: number;
  /** Discrete bitwise modulo ring divisor [2..16] */
  modulus?: number;
  /** Palette applied to active Boolean cells */
  palette?: string[];
  /** Pause/resume time drift */
  paused?: boolean;
  /** Enable cursor radial disturbance field */
  interactive?: boolean;
  /** Surface background color (equal-channel neutral black default) */
  backgroundColor?: string;
  /** Neutral gray shade `[min, max]` [0..255] for unlit background logic cells */
  idleCellRange?: [number, number];
  /** Outer border color */
  borderColor?: string;
  /** Hover border color */
  hoverBorderColor?: string;
  /** Outer corner radius */
  borderRadius?: string;
  /** Optional foreground content overlay */
  children?: React.ReactNode;
  className?: string;
  onCellClick?: (operator: BooleanOperator) => void;
}

export default function BooleanMosaic({
  operator = "XOR",
  cellSize = 18,
  cellGap = 2,
  speed = 1,
  modulus = 9,
  palette = ["#4776cb", "#a19fe5", "#6cc606", "#39bdff"],
  paused = false,
  interactive = true,
  backgroundColor = "#0a0a0a",
  idleCellRange = [18, 40],
  borderColor,
  hoverBorderColor,
  borderRadius = "16px",
  children,
  className,
  onCellClick,
}: BooleanMosaicProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const [hovered, setHovered] = useState(false);

  const safeCellSize = clampCellSize(cellSize);
  const safeGap = Math.max(0, Math.min(8, cellGap));
  const safeSpeed = Math.max(0, Math.min(4, speed));
  const paletteKey = palette.join("|");

  const idleMin = idleCellRange[0];
  const idleMax = idleCellRange[1];

  const liveRef = useRef({
    operator,
    safeCellSize,
    safeGap,
    safeSpeed,
    modulus,
    palette,
    paused,
    interactive,
    backgroundColor,
    idleMin,
    idleMax,
  });
  liveRef.current = {
    operator,
    safeCellSize,
    safeGap,
    safeSpeed,
    modulus,
    palette,
    paused,
    interactive,
    backgroundColor,
    idleMin,
    idleMax,
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    let size = { w: 320, h: 240 };
    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = { w, h };
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    updateSize();

    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    let inView = true;
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    let tick = 0;
    let rafId = 0;
    let lastDrawMs = 0;
    const frameStepMs = 1000 / 24;

    const drawGrid = (phaseTick: number) => {
      const cfg = liveRef.current;
      const step = cfg.safeCellSize + cfg.safeGap;
      const cols = Math.ceil(size.w / step);
      const rows = Math.ceil(size.h / step);
      const ptr = pointerRef.current;

      ctx.fillStyle = cfg.backgroundColor;
      ctx.fillRect(0, 0, size.w, size.h);

      for (let r = 0; r < rows; r++) {
        const y = r * step;
        for (let c = 0; c < cols; c++) {
          const x = c * step;
          const boost = cfg.interactive
            ? computeCursorWaveBoost(
                x + cfg.safeCellSize * 0.5 - ptr.x,
                y + cfg.safeCellSize * 0.5 - ptr.y,
                140,
                ptr.active
              )
            : 0;

          const cell = evaluateBooleanCell({
            ix: c,
            iy: r,
            tick: phaseTick,
            operator: cfg.operator,
            modulus: cfg.modulus,
            cursorBoost: boost,
          });

          if (cell.lit || boost > 0.32) {
            ctx.globalAlpha = Math.min(0.95, 0.32 + cell.intensity * 0.65);
            ctx.fillStyle = pickMosaicColor(cfg.palette, cell.paletteIndex);
          } else {
            ctx.globalAlpha = 1;
            const shade = Math.round(
              cfg.idleMin + cell.intensity * (cfg.idleMax - cfg.idleMin)
            );
            ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
          }

          ctx.fillRect(x, y, cfg.safeCellSize, cfg.safeCellSize);
        }
      }
      ctx.globalAlpha = 1;
    };

    const loop = (nowMs: number) => {
      rafId = window.requestAnimationFrame(loop);
      const cfg = liveRef.current;
      if (!inView || cfg.paused) return;
      if (nowMs - lastDrawMs < frameStepMs) return;

      const dtSec = lastDrawMs === 0 ? 0.016 : (nowMs - lastDrawMs) / 1000;
      lastDrawMs = nowMs;

      if (!reducedMotion) {
        tick += dtSec * 3.2 * cfg.safeSpeed;
      }
      drawGrid(tick);
    };

    drawGrid(tick);
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, [paletteKey, safeCellSize, safeGap, safeSpeed, operator, modulus, paused, interactive, backgroundColor, idleMin, idleMax]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    pointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  };

  return (
    <div
      ref={containerRef}
      data-testid="boolean-mosaic-root"
      onPointerMove={handlePointerMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        pointerRef.current.active = false;
      }}
      onClick={() => onCellClick?.(operator)}
      style={{
        borderRadius,
        backgroundColor,
        borderColor: hovered ? hoverBorderColor : borderColor,
      }}
      className={cn(
        "relative overflow-hidden border transition-colors duration-200 select-none",
        !borderColor && (hovered ? "border-white/30" : "border-border"),
        onCellClick && "cursor-pointer",
        className
      )}
    >
      <canvas
        ref={canvasRef}
        data-testid="boolean-mosaic-canvas"
        aria-hidden="true"
        className="pointer-events-none block h-full w-full"
      />
      {children && (
        <div className="relative z-10 flex h-full w-full items-center justify-center">
          {children}
        </div>
      )}
    </div>
  );
}
