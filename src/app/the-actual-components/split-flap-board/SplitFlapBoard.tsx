"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  BoardSchedule,
  StaggerMode,
  TileCell,
  buildTileCycleSchedule,
  normalizeBoardLines,
  sampleTileAtTime,
} from "./splitFlapUtils";
import { cn } from "@/lib/utils";

export interface SplitFlapBoardProps {
  /** Displayed lines (supports `{B}`, `{P}`, `{G}`, `{E}`, `{R}`, `{O}`, `{W}`, `{N}` tile tokens) */
  lines: string[];
  /** Number of physical flap rows (default: lines.length or 3) */
  rows?: number;
  /** Number of columns per row */
  cols?: number;
  /** Wave launch choreography across the matrix */
  staggerMode?: StaggerMode;
  /** Total stagger window across tiles in milliseconds */
  spreadMs?: number;
  /** Duration of a single drum flip in milliseconds */
  stepDurationMs?: number;
  /** Outer chassis neutral black fill */
  chassisColor?: string;
  /** Outer housing border color */
  borderColor?: string;
  /** Inner sunken matrix frame fill */
  frameColor?: string;
  /** Individual tile flap surface fill */
  tileColor?: string;
  /** Upper half flap rest fill */
  upperTileColor?: string;
  /** Lower half flap rest fill */
  lowerTileColor?: string;
  /** Moving hinged flap front face fill */
  flapFrontColor?: string;
  /** Moving hinged flap back face fill */
  flapBackColor?: string;
  /** Horizontal split seam line color */
  seamColor?: string;
  /** Side hinge pin notch color */
  hingeColor?: string;
  /** Primary glyph ink color */
  glyphColor?: string;
  /** Header text color */
  headerTextColor?: string;
  /** Header replay button background */
  buttonBackgroundColor?: string;
  /** Header replay button text color */
  buttonTextColor?: string;
  /** Optional header caption above matrix */
  headerLabel?: string;
  /** Replay button aria/visible label */
  replayLabel?: string;
  /** Show top hardware bezel strip with replay button */
  showHeader?: boolean;
  /** Enable click-on-board mechanical replay */
  interactive?: boolean;
  /** Mirror padding/column flow for RTL scripts (e.g., Hebrew) */
  isRTL?: boolean;
  /** Increment to trigger an external mechanical replay */
  replayTrigger?: number;
  /** Fired once all flaps finish settling on the latest lines */
  onSettled?: () => void;
  /** Optional multiplier applied to automatic tile-proportional glyph sizing */
  glyphScale?: number;
  className?: string;
}

function renderCellGlyph(cell: TileCell, glyphColor: string) {
  if (cell.kind === "color") {
    return (
      <span
        className="block h-[66%] w-[72%] rounded-[2px]"
        style={{ backgroundColor: cell.colorHex }}
        aria-hidden="true"
      />
    );
  }
  return (
    <span
      className="select-none font-mono font-bold leading-none tracking-tight"
      style={{ color: glyphColor }}
    >
      {cell.char}
    </span>
  );
}

export default function SplitFlapBoard({
  lines,
  rows: rowsProp,
  cols = 12,
  staggerMode = "wave",
  spreadMs = 340,
  stepDurationMs = 68,
  chassisColor = "#0a0a0a",
  borderColor = "#262626",
  frameColor = "#050505",
  tileColor = "#161616",
  upperTileColor = "#141414",
  lowerTileColor = "#191919",
  flapFrontColor = "#151515",
  flapBackColor = "#1a1a1a",
  seamColor = "#000000",
  hingeColor = "#2e2e2e",
  glyphColor = "#f5f5f5",
  headerTextColor = "#9e9e9e",
  buttonBackgroundColor = "#141414",
  buttonTextColor = "#d4d4d4",
  headerLabel = "SPLIT-FLAP MATRIX",
  replayLabel = "Replay",
  showHeader = true,
  interactive = true,
  isRTL = false,
  replayTrigger = 0,
  onSettled,
  glyphScale = 1,
  className,
}: SplitFlapBoardProps) {
  const rows = Math.max(1, rowsProp ?? Math.max(1, lines.length));
  const safeCols = Math.max(4, Math.min(22, cols));

  const matrixRef = useRef<HTMLDivElement>(null);
  const [matrixWidth, setMatrixWidth] = useState(0);

  const prevLinesRef = useRef<string[]>(
    Array.from({ length: rows }, () => "")
  );
  const [cycleSeed, setCycleSeed] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isSettled, setIsSettled] = useState(false);

  useEffect(() => {
    const el = matrixRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) setMatrixWidth(rect.width);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const schedule: BoardSchedule = useMemo(() => {
    const sch = buildTileCycleSchedule(prevLinesRef.current, lines, {
      rows,
      cols: safeCols,
      staggerMode,
      spreadMs,
      stepDurationMs,
      maxHops: 8,
      isRTL,
      seed: 2026 + cycleSeed * 37,
    });
    return sch;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines.join("\n"), rows, safeCols, staggerMode, spreadMs, stepDurationMs, isRTL, cycleSeed]);

  // Commit latest settled lines for the subsequent transition
  useEffect(() => {
    if (isSettled) {
      prevLinesRef.current = [...lines];
    }
  }, [isSettled, lines]);

  // Animation loop
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReducedMotion || schedule.totalDurationMs <= 0) {
      setElapsedMs(schedule.totalDurationMs);
      setIsSettled(true);
      onSettled?.();
      return;
    }

    setIsSettled(false);
    setElapsedMs(0);

    let rafId = 0;
    const startTime = performance.now();

    const frame = (now: number) => {
      const nextElapsed = now - startTime;
      if (nextElapsed >= schedule.totalDurationMs) {
        setElapsedMs(schedule.totalDurationMs);
        setIsSettled(true);
        onSettled?.();
        return;
      }
      setElapsedMs(nextElapsed);
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [schedule, onSettled]);

  useEffect(() => {
    if (replayTrigger > 0) {
      prevLinesRef.current = Array.from({ length: rows }, () => "");
      setCycleSeed((s) => s + 1);
    }
  }, [replayTrigger, rows]);

  const handleReplay = () => {
    if (!interactive) return;
    prevLinesRef.current = Array.from({ length: rows }, () => "");
    setCycleSeed((s) => s + 1);
  };

  // Fallback static normalized cells (always deterministic)
  const staticGrid = useMemo(
    () => normalizeBoardLines(lines, rows, safeCols, isRTL),
    [lines, rows, safeCols, isRTL]
  );

  // Compute responsive font size proportional to actual measured tile dimensions
  const fontSizeClamp =
    safeCols >= 16
      ? "clamp(0.95rem, 2.2vw, 2.25rem)"
      : safeCols >= 12
        ? "clamp(1rem, 2.1vw, 1.85rem)"
        : "clamp(1.15rem, 2.6vw, 2.1rem)";

  const safeGlyphScale = Math.max(0.5, Math.min(1.6, glyphScale));
  const gapPx = matrixWidth >= 640 ? 6 : 4;
  const paddingPx = matrixWidth >= 640 ? 20 : 16;
  const tileFontSize =
    matrixWidth > 0
      ? `${Math.max(
          10,
          Math.round(
            ((Math.max(64, matrixWidth - paddingPx) - gapPx * (safeCols - 1)) /
              safeCols) *
              0.62 *
              safeGlyphScale
          )
        )}px`
      : fontSizeClamp;

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      data-testid="split-flap-board"
      data-settled={isSettled ? "true" : "false"}
      className={cn(
        "relative w-full rounded-xl border p-3 sm:p-4 shadow-[0_18px_40px_rgba(0,0,0,0.28)]",
        interactive && "cursor-pointer",
        className
      )}
      style={{ backgroundColor: chassisColor, borderColor }}
      onClick={handleReplay}
    >
      {showHeader && (
        <div
          className="mb-3 flex items-center justify-between gap-3 border-b pb-2.5"
          style={{ borderColor }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-[2px]"
              style={{
                backgroundColor: isSettled ? "#6cc606" : "#a19fe5",
                transition: "background-color 0.25s ease",
              }}
              aria-hidden="true"
            />
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: headerTextColor }}
            >
              {headerLabel}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span
              className="hidden sm:inline font-mono text-[11px] tabular-nums"
              style={{ color: headerTextColor }}
            >
              {rows}×{safeCols} · {stepDurationMs}ms
            </span>
            {interactive && (
              <button
                type="button"
                onClick={handleReplay}
                aria-label={replayLabel}
                style={{
                  backgroundColor: buttonBackgroundColor,
                  borderColor,
                  color: buttonTextColor,
                }}
                className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{replayLabel}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Matrix Frame */}
      <div
        ref={matrixRef}
        className="grid gap-1 sm:gap-1.5 rounded-lg border p-2 sm:p-2.5"
        style={{
          backgroundColor: frameColor,
          borderColor,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div
            key={rIdx}
            className="grid gap-1 sm:gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${safeCols}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: safeCols }).map((__, cIdx) => {
              const tileIndex = rIdx * safeCols + cIdx;
              const tile = schedule.tiles[tileIndex];
              const sampled = tile
                ? sampleTileAtTime(tile, elapsedMs)
                : {
                    upperCell: staticGrid[rIdx][cIdx],
                    lowerCell: staticGrid[rIdx][cIdx],
                    flapFrontCell: staticGrid[rIdx][cIdx],
                    flapBackCell: staticGrid[rIdx][cIdx],
                    flipPhase: 1,
                    isFlipping: false,
                    isSettled: true,
                  };

              const deg = Math.min(180, Math.max(0, sampled.flipPhase * 180));
              const showBackHalf = deg > 90;

              return (
                <div
                  key={`${rIdx}-${cIdx}`}
                  className="relative aspect-[3/4] w-full overflow-hidden rounded-[4px] border shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                  style={{
                    backgroundColor: tileColor,
                    borderColor,
                    fontSize: tileFontSize,
                    perspective: "420px",
                  }}
                >
                  {/* Static upper half (shows destination glyph uncovered as leaf falls) */}
                  <div
                    className="absolute inset-x-0 top-0 h-1/2 overflow-hidden border-b"
                    style={{ backgroundColor: upperTileColor, borderColor: seamColor }}
                  >
                    <div className="flex h-[200%] w-full items-center justify-center">
                      {renderCellGlyph(sampled.upperCell, glyphColor)}
                    </div>
                  </div>

                  {/* Static lower half (shows departing glyph until leaf settles down) */}
                  <div
                    className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden border-t"
                    style={{ backgroundColor: lowerTileColor, borderColor: seamColor }}
                  >
                    <div className="flex h-[200%] -translate-y-1/2 w-full items-center justify-center">
                      {renderCellGlyph(sampled.lowerCell, glyphColor)}
                    </div>
                  </div>

                  {/* Active hinged falling flap */}
                  {sampled.isFlipping && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-1/2 origin-bottom overflow-hidden border-b"
                      style={{
                        backgroundColor: showBackHalf
                          ? flapBackColor
                          : flapFrontColor,
                        borderColor: seamColor,
                        transform: `rotateX(-${deg}deg)`,
                        backfaceVisibility: "hidden",
                        zIndex: 5,
                        boxShadow:
                          deg > 10 && deg < 170
                            ? "0 6px 14px rgba(0, 0, 0, 0.35)"
                            : undefined,
                      }}
                    >
                      {!showBackHalf ? (
                        <div className="flex h-[200%] w-full items-center justify-center">
                          {renderCellGlyph(sampled.flapFrontCell, glyphColor)}
                        </div>
                      ) : (
                        <div
                          className="flex h-[200%] -translate-y-1/2 w-full items-center justify-center"
                          style={{ transform: "translateY(-50%) rotateX(180deg)" }}
                        >
                          {renderCellGlyph(sampled.flapBackCell, glyphColor)}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Center physical split seam & side hinge notches */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-[1.5px] -translate-y-1/2"
                    style={{ backgroundColor: seamColor }}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-1/2 z-20 h-1 w-[2px] -translate-y-1/2"
                    style={{ backgroundColor: hingeColor }}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 top-1/2 z-20 h-1 w-[2px] -translate-y-1/2"
                    style={{ backgroundColor: hingeColor }}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
