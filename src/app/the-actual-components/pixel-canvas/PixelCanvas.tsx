"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  PixelParticle,
  clampPixelGap,
  createPixelParticles,
  getDistanceToOrigin,
  stepPixelParticles,
} from "./pixelCanvasUtils";
import { cn } from "@/lib/utils";

export interface PixelCanvasProps {
  /** Palette of hex colors sampled across matrix pixels */
  colors?: string[];
  /** Spacing between pixel centers in CSS px (clamped >= 4) */
  gap?: number;
  /** Shimmer animation speed [0..100] */
  speed?: number;
  /** Disable focus-triggered ripple animation */
  noFocus?: boolean;
  /** Keep pixel matrix actively shimmering without hover */
  active?: boolean;
  /** Optional center card content rendered above the canvas */
  children?: React.ReactNode;
  /** Outer surface corner radius */
  borderRadius?: string;
  /** Obsidian surface fill color */
  backgroundColor?: string;
  /** Border stroke color */
  borderColor?: string;
  /** Hover border glow accent */
  activeBorderColor?: string;
  className?: string;
  onClick?: () => void;
}

export default function PixelCanvas({
  colors = ["#4776cb", "#a19fe5", "#6cc606"],
  gap = 6,
  speed = 38,
  noFocus = false,
  active = false,
  children,
  borderRadius = "16px",
  backgroundColor = "#0a0a0a",
  borderColor = "rgba(255, 255, 255, 0.12)",
  activeBorderColor = "rgba(161, 159, 229, 0.55)",
  className,
  onClick,
}: PixelCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<PixelParticle[]>([]);
  const modeRef = useRef<"appear" | "disappear">(active ? "appear" : "disappear");
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const sizeRef = useRef({ width: 0, height: 0 });
  const originRef = useRef<{ x: number; y: number } | null>(null);

  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const isEngaged = active || isHovered || (!noFocus && isFocused);
  const colorsKey = colors.join("|");
  const safeGap = clampPixelGap(gap);

  const startLoop = useRef<() => void>(() => {});

  useEffect(() => {
    modeRef.current = isEngaged ? "appear" : "disappear";
    startLoop.current();
  }, [isEngaged]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frameInterval = 1000 / 30;

    const rebuildGrid = (originX?: number, originY?: number) => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      sizeRef.current = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      particlesRef.current = createPixelParticles({
        width,
        height,
        gap: safeGap,
        colors,
        speed,
        reducedMotion,
        originX: originX ?? width * 0.5,
        originY: originY ?? height * 0.5,
      });

      // Seed visible glow immediately if rendered already active
      if (modeRef.current === "appear") {
        for (let pre = 0; pre < 18; pre++) {
          stepPixelParticles(particlesRef.current, "appear", speed, reducedMotion);
        }
      }
    };

    const drawFrame = (now: number) => {
      rafRef.current = null;
      if (now - lastFrameRef.current < frameInterval) {
        rafRef.current = requestAnimationFrame(drawFrame);
        return;
      }
      lastFrameRef.current = now - ((now - lastFrameRef.current) % frameInterval);

      const { width, height } = sizeRef.current;
      ctx.clearRect(0, 0, width, height);

      const allIdle = stepPixelParticles(
        particlesRef.current,
        modeRef.current,
        speed,
        reducedMotion
      );

      const parts = particlesRef.current;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (p.size <= 0.01) continue;
        const offset = p.maxSize * 0.5 - p.size * 0.5;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x + offset, p.y + offset, p.size, p.size);
      }

      if (!allIdle) {
        rafRef.current = requestAnimationFrame(drawFrame);
      }
    };

    startLoop.current = () => {
      if (rafRef.current === null) {
        lastFrameRef.current = performance.now();
        rafRef.current = requestAnimationFrame(drawFrame);
      }
    };

    rebuildGrid(originRef.current?.x, originRef.current?.y);
    if (modeRef.current === "appear") {
      startLoop.current();
    }

    const observer = new ResizeObserver(() => {
      rebuildGrid(originRef.current?.x, originRef.current?.y);
      startLoop.current();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [safeGap, speed, colorsKey]);

  const updateOriginFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const ox = e.clientX - rect.left;
    const oy = e.clientY - rect.top;
    originRef.current = { x: ox, y: oy };
    const parts = particlesRef.current;
    for (let i = 0; i < parts.length; i++) {
      parts[i].delayMs = getDistanceToOrigin(parts[i].x, parts[i].y, ox, oy) * 0.72;
    }
  };

  return (
    <div
      ref={containerRef}
      role={onClick ? "button" : undefined}
      tabIndex={noFocus ? undefined : 0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }}
      onPointerEnter={(e) => {
        updateOriginFromPointer(e);
        setIsHovered(true);
      }}
      onPointerLeave={() => {
        setIsHovered(false);
      }}
      onFocus={() => {
        if (!noFocus) setIsFocused(true);
      }}
      onBlur={() => {
        setIsFocused(false);
      }}
      style={{
        borderRadius,
        backgroundColor,
        border: `1px solid ${isEngaged ? activeBorderColor : borderColor}`,
      }}
      className={cn(
        "relative grid place-items-center overflow-hidden select-none transition-[border-color,transform] duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        onClick && "cursor-pointer",
        className
      )}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: isEngaged ? 0.55 : 0.16,
          background:
            "radial-gradient(circle at 50% 45%, rgba(161, 159, 229, 0.12), transparent 68%)",
        }}
      />
      <div className="relative z-10 flex w-full h-full items-center justify-center">
        {children}
      </div>
    </div>
  );
}
