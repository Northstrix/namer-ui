"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  computeFanItemPose,
  shortestSignedOffset,
  wrapCircularPhase,
} from "./kineticFanUtils";
import { cn } from "@/lib/utils";

export interface KineticFanItem {
  id: string;
  eyebrow?: string;
  label: string;
  detail?: string;
}

export interface KineticFanLoopProps {
  items: KineticFanItem[];
  /** Angular spread in degrees between adjacent cards along the vertical cylindrical arc */
  fanSpreadDeg?: number;
  /** Virtual cylinder radius in CSS pixels */
  radiusPx?: number;
  /** Auto-advance loop toggle */
  autoPlay?: boolean;
  /** Milliseconds between auto-advance steps */
  intervalMs?: number;
  /** Accent highlight applied strictly to the active centered item */
  accentColor?: string;
  /** Surface background color (equal-channel neutral black default) */
  backgroundColor?: string;
  /** Focused center card fill */
  activeCardBackgroundColor?: string;
  /** Unfocused fanned card fill */
  cardBackgroundColor?: string;
  /** Unfocused card border color */
  cardBorderColor?: string;
  /** Focused label text color */
  activeCardTextColor?: string;
  /** Unfocused label text color */
  inactiveCardTextColor?: string;
  /** Right-side detail / meta text color */
  detailTextColor?: string;
  /** Inactive eyebrow label color */
  eyebrowColor?: string;
  /** Outer stage border color */
  borderColor?: string;
  /** Center horizon guide band border/fill tint */
  horizonBorderColor?: string;
  /** Stepper button fill */
  stepperBackgroundColor?: string;
  /** Stepper icon/text color */
  stepperTextColor?: string;
  /** Enable mouse-wheel & drag scrubbing */
  interactive?: boolean;
  /** Mirror directional copy layout */
  isRTL?: boolean;
  /** Outer height of the fan stage */
  height?: string;
  /** Corner radius */
  borderRadius?: string;
  onActiveChange?: (index: number, item: KineticFanItem) => void;
  onItemSelect?: (index: number, item: KineticFanItem) => void;
  className?: string;
}

export default function KineticFanLoop({
  items,
  fanSpreadDeg = 16,
  radiusPx = 220,
  autoPlay = true,
  intervalMs = 2400,
  accentColor = "#39bdff",
  backgroundColor = "#0a0a0a",
  activeCardBackgroundColor = "#171717",
  cardBackgroundColor = "#101010",
  cardBorderColor = "rgba(255, 255, 255, 0.1)",
  activeCardTextColor = "#ffffff",
  inactiveCardTextColor = "#a1a1aa",
  detailTextColor = "#a1a1aa",
  eyebrowColor = "#888888",
  borderColor,
  horizonBorderColor = "rgba(255, 255, 255, 0.07)",
  stepperBackgroundColor,
  stepperTextColor,
  interactive = true,
  isRTL = false,
  height = "340px",
  borderRadius = "16px",
  onActiveChange,
  onItemSelect,
  className,
}: KineticFanLoopProps) {
  const count = items.length;
  const [targetIndex, setTargetIndex] = useState(0);
  const [phase, setPhase] = useState(0);
  const [hovered, setHovered] = useState(false);

  const dragStartYRef = useRef<number | null>(null);
  const phaseRef = useRef(0);
  const targetRef = useRef(0);
  const lastReportedRef = useRef(-1);

  targetRef.current = targetIndex;

  const stepBy = useCallback(
    (delta: number) => {
      if (count <= 0) return;
      setTargetIndex((prev) => prev + delta);
    },
    [count]
  );

  // Notify listener when rounded active item settles cleanly
  useEffect(() => {
    if (count <= 0) return;
    const wrapped = Math.round(wrapCircularPhase(targetIndex, count)) % count;
    if (wrapped !== lastReportedRef.current) {
      lastReportedRef.current = wrapped;
      onActiveChange?.(wrapped, items[wrapped]);
    }
  }, [targetIndex, count, items, onActiveChange]);

  // Auto-advance timer (pauses gracefully on hover or reduced-motion)
  useEffect(() => {
    if (!autoPlay || hovered || count <= 1) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) return;

    const timer = window.setInterval(() => {
      setTargetIndex((prev) => prev + 1);
    }, Math.max(800, intervalMs));
    return () => window.clearInterval(timer);
  }, [autoPlay, hovered, count, intervalMs]);

  // Smooth spring animation toward target index
  useEffect(() => {
    if (count <= 0) return;
    let rafId = 0;
    let lastMs = performance.now();

    const animate = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      const diff = targetRef.current - phaseRef.current;
      if (Math.abs(diff) > 0.0012) {
        phaseRef.current += diff * Math.min(1, dt * 8.5);
        setPhase(phaseRef.current);
      } else if (phaseRef.current !== targetRef.current) {
        phaseRef.current = targetRef.current;
        setPhase(phaseRef.current);
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(rafId);
  }, [count]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!interactive || count <= 1) return;
    if (Math.abs(e.deltaY) < 6) return;
    e.preventDefault();
    stepBy(e.deltaY > 0 ? 1 : -1);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || count <= 1) return;
    dragStartYRef.current = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || dragStartYRef.current === null) return;
    const dy = e.clientY - dragStartYRef.current;
    if (Math.abs(dy) >= 28) {
      stepBy(dy < 0 ? 1 : -1);
      dragStartYRef.current = e.clientY;
    }
  };

  const activeWrapped =
    count > 0 ? Math.round(wrapCircularPhase(phase, count)) % count : 0;

  return (
    <div
      data-testid="kinetic-fan-loop"
      dir={isRTL ? "rtl" : "ltr"}
      tabIndex={0}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={() => {
        dragStartYRef.current = null;
      }}
      onPointerCancel={() => {
        dragStartYRef.current = null;
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        dragStartYRef.current = null;
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          stepBy(1);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          stepBy(-1);
        }
      }}
      style={{ height, borderRadius, backgroundColor, borderColor }}
      className={cn(
        "relative w-full overflow-hidden border select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        !borderColor && "border-border",
        className
      )}
    >
      {/* Center focal hairline horizon band (pure neutral gray) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-[78px] -translate-y-1/2 border-y"
        style={{
          borderColor: horizonBorderColor,
        }}
      />

      {/* Top/bottom atmospheric fade masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-16"
        style={{
          background: `linear-gradient(to bottom, ${backgroundColor}, transparent)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16"
        style={{
          background: `linear-gradient(to top, ${backgroundColor}, transparent)`,
        }}
      />

      {/* 3D Vertical Fan Stage */}
      <div
        className="relative flex h-full w-full items-center justify-center px-10"
        style={{ perspective: "980px", transformStyle: "preserve-3d" }}
      >
        {items.map((item, idx) => {
          const offset = shortestSignedOffset(idx, phase, count);
          const pose = computeFanItemPose(offset, {
            fanSpreadDeg,
            radiusPx,
            visibleRange: 3.4,
          });
          if (!pose.isVisible) return null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTargetIndex((prev) => prev + Math.round(offset));
                onItemSelect?.(idx, item);
              }}
              style={{
                position: "absolute",
                width: "min(86%, 480px)",
                transform: `translate3d(0, ${pose.translateY.toFixed(
                  1
                )}px, ${pose.translateZ.toFixed(
                  1
                )}px) rotateX(${pose.angleDeg.toFixed(
                  2
                )}deg) scale(${pose.scale.toFixed(3)})`,
                opacity: pose.opacity,
                zIndex: pose.zIndex,
                borderColor: pose.isActive ? accentColor : cardBorderColor,
                backgroundColor: pose.isActive
                  ? activeCardBackgroundColor
                  : cardBackgroundColor,
              }}
              className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-start transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="min-w-0 flex-1">
                {item.eyebrow && (
                  <div
                    className="font-mono text-[10px] font-semibold uppercase tracking-widest"
                    style={{
                      color: pose.isActive ? accentColor : eyebrowColor,
                    }}
                  >
                    {item.eyebrow}
                  </div>
                )}
                <div
                  className="truncate text-base sm:text-lg font-semibold tracking-tight"
                  style={{
                    color: pose.isActive
                      ? activeCardTextColor
                      : inactiveCardTextColor,
                  }}
                >
                  {item.label}
                </div>
              </div>

              {item.detail && (
                <span
                  className="shrink-0 font-mono text-xs"
                  style={{ color: detailTextColor }}
                >
                  {item.detail}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Stepper Controls + Counter */}
      {count > 1 && (
        <div
          className={cn(
            "absolute top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-1.5",
            isRTL ? "left-3" : "right-3"
          )}
        >
          <button
            type="button"
            aria-label="Previous item"
            onClick={() => stepBy(-1)}
            style={{
              backgroundColor: stepperBackgroundColor,
              borderColor,
              color: stepperTextColor,
            }}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface-base text-muted-foreground transition-colors hover:border-white/30 hover:text-foreground"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
          <span
            className="font-mono text-[10px]"
            style={{ color: stepperTextColor ?? "#a1a1aa" }}
          >
            {activeWrapped + 1}/{count}
          </span>
          <button
            type="button"
            aria-label="Next item"
            onClick={() => stepBy(1)}
            style={{
              backgroundColor: stepperBackgroundColor,
              borderColor,
              color: stepperTextColor,
            }}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface-base text-muted-foreground transition-colors hover:border-white/30 hover:text-foreground"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
