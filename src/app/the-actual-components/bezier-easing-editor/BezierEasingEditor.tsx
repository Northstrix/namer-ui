"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, Play, RotateCcw } from "lucide-react";
import {
  ControlPoints,
  EASING_PRESETS,
  MAX_OVERSHOOT_Y,
  MIN_OVERSHOOT_Y,
  clamp,
  clampControlPoints,
  evaluateCubicBezierAtX,
  findMatchingPresetId,
  formatCubicBezierCss,
  parseBezierString,
  roundCoord,
  sampleCurvePolyline,
} from "./bezierEasingUtils";
import { cn } from "@/lib/utils";

export interface BezierEasingEditorProps {
  /** Controlled cubic-bezier coordinates `[x1, y1, x2, y2]` */
  value?: ControlPoints;
  /** Default coordinates for uncontrolled usage */
  defaultValue?: ControlPoints;
  /** Invoked whenever any handle, preset, or CSS string updates points */
  onChange?: (points: ControlPoints, cssString: string) => void;
  /** Accent stroke color for primary curve and P1 handle */
  accentColor?: string;
  /** Secondary handle accent color (P2) */
  secondaryAccentColor?: string;
  /** Card shell neutral black surface */
  surfaceColor?: string;
  /** Border color around shell and nested inputs */
  borderColor?: string;
  /** Plot SVG container background */
  plotBackgroundColor?: string;
  /** Plot coordinate grid & bounds line color */
  gridColor?: string;
  /** Cubic-bezier curve stroke color */
  curveColor?: string;
  /** Resting control button & preset pill background */
  controlBackgroundColor?: string;
  /** Selected preset button background */
  activeControlBackgroundColor?: string;
  /** Primary text color inside editor */
  textColor?: string;
  /** Muted secondary label & coordinate text color */
  mutedTextColor?: string;
  /** Live shuttle track background color */
  shuttleTrackColor?: string;
  /** Editable CSS input background color */
  inputBackgroundColor?: string;
  /** Preview shuttle duration in ms */
  previewDurationMs?: number;
  /** Optional custom header label */
  title?: string;
  /** Copy CSS button label */
  copyLabel?: string;
  /** Replay preview button label */
  playLabel?: string;
  /** Mirror preset direction / text alignment for RTL locales */
  isRTL?: boolean;
  className?: string;
}

// SVG Coordinate Space constants with generous vertical headroom for overshoot/undershoot [-0.6..1.6]
const VB_W = 240;
const VB_H = 276;
const PAD_X = 28;
const PLOT_W = VB_W - PAD_X * 2; // 184
// Y in [0..1] occupies [78..182]; [-0.6..1.6] spans [15.6..244.4], safely inside [0..276] above footer readout
const PLOT_TOP = 78;
const PLOT_BOTTOM = 182;
const PLOT_H = PLOT_BOTTOM - PLOT_TOP; // 104

function toSvgX(nx: number): number {
  return PAD_X + nx * PLOT_W;
}

function toSvgY(ny: number): number {
  return PLOT_BOTTOM - ny * PLOT_H;
}

function fromSvgX(sx: number): number {
  return clamp((sx - PAD_X) / PLOT_W, 0, 1);
}

function fromSvgY(sy: number): number {
  return clamp((PLOT_BOTTOM - sy) / PLOT_H, MIN_OVERSHOOT_Y, MAX_OVERSHOOT_Y);
}

function PresetMiniGlyph({
  points,
  active,
  accentColor,
  guideColor = "#2c2c2c",
  mutedCurveColor = "#a3a3a3",
}: {
  points: ControlPoints;
  active: boolean;
  accentColor: string;
  guideColor?: string;
  mutedCurveColor?: string;
}) {
  const pts = sampleCurvePolyline(points, 14)
    .map((p) => {
      const sx = 4 + p.x * 24;
      const sy = 22 - clamp(p.y, -0.35, 1.35) * 14;
      return `${sx.toFixed(1)},${sy.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg width="26" height="24" viewBox="0 0 32 28" aria-hidden="true">
      <line x1="4" y1="22" x2="28" y2="22" stroke={guideColor} strokeWidth="1" />
      <line x1="4" y1="8" x2="28" y2="8" stroke={guideColor} strokeWidth="1" />
      <polyline
        fill="none"
        points={pts}
        stroke={active ? accentColor : mutedCurveColor}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function BezierEasingEditor({
  value,
  defaultValue = [0.22, 1, 0.36, 1],
  onChange,
  accentColor = "#4776cb",
  secondaryAccentColor = "#6cc606",
  surfaceColor = "#121212",
  borderColor = "#262626",
  plotBackgroundColor = "#050505",
  gridColor = "#1c1c1c",
  curveColor = "#f5f5f5",
  controlBackgroundColor = "#141414",
  activeControlBackgroundColor = "#1c1c1c",
  textColor = "#f0f0f0",
  mutedTextColor = "#8c8c8c",
  shuttleTrackColor = "#080808",
  inputBackgroundColor = "#080808",
  previewDurationMs = 1150,
  title = "TIMING CURVE",
  copyLabel = "Copy CSS",
  playLabel = "Play",
  isRTL = false,
  className,
}: BezierEasingEditorProps) {
  const inputId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const [internalPoints, setInternalPoints] = useState<ControlPoints>(
    clampControlPoints(defaultValue)
  );
  const points = value ? clampControlPoints(value) : internalPoints;
  const cssString = formatCubicBezierCss(points);

  const [cssInput, setCssInput] = useState(cssString);
  const [parseError, setParseError] = useState<string | null>(null);
  const [draggingHandle, setDraggingHandle] = useState<1 | 2 | null>(null);
  const [copied, setCopied] = useState(false);

  // Calibrated preview shuttle animation driven by true cubic-bezier solver
  const [shuttleProgress, setShuttleProgress] = useState(1);
  const [shuttleCycle, setShuttleCycle] = useState(1);

  useEffect(() => {
    setCssInput(formatCubicBezierCss(points));
    setParseError(null);
  }, [points[0], points[1], points[2], points[3]]);

  const commitPoints = (nextRaw: ControlPoints) => {
    const next = clampControlPoints(nextRaw);
    if (!value) setInternalPoints(next);
    onChange?.(next, formatCubicBezierCss(next));
  };

  // Run preview shuttle loop whenever cycle increments
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (prefersReduced) {
      setShuttleProgress(1);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const linearT = clamp((now - start) / Math.max(200, previewDurationMs), 0, 1);
      setShuttleProgress(linearT);
      if (linearT < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [shuttleCycle, previewDurationMs]);

  const convertClientToPoints = (
    clientX: number,
    clientY: number,
    handle: 1 | 2
  ): ControlPoints => {
    const svg = svgRef.current;
    if (!svg) return points;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return points;
    const sx = ((clientX - rect.left) / rect.width) * VB_W;
    const sy = ((clientY - rect.top) / rect.height) * VB_H;
    const nx = roundCoord(fromSvgX(sx), 2);
    const ny = roundCoord(fromSvgY(sy), 2);

    if (handle === 1) {
      return [nx, ny, points[2], points[3]];
    }
    return [points[0], points[1], nx, ny];
  };

  const handleSvgPointerDown = (
    e: React.PointerEvent<SVGCircleElement>,
    handle: 1 | 2
  ) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    setDraggingHandle(handle);
    commitPoints(convertClientToPoints(e.clientX, e.clientY, handle));
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingHandle) return;
    commitPoints(convertClientToPoints(e.clientX, e.clientY, draggingHandle));
  };

  const handleSvgPointerUp = () => {
    if (draggingHandle) {
      setDraggingHandle(null);
      setShuttleCycle((c) => c + 1);
    }
  };

  const handleHandleKeyDown = (
    e: React.KeyboardEvent<SVGCircleElement>,
    handle: 1 | 2
  ) => {
    const step = e.shiftKey ? 0.01 : 0.05;
    let dx = 0;
    let dy = 0;
    if (e.key === "ArrowLeft") dx = -step;
    else if (e.key === "ArrowRight") dx = step;
    else if (e.key === "ArrowUp") dy = step;
    else if (e.key === "ArrowDown") dy = -step;
    else return;

    e.preventDefault();
    const next: ControlPoints =
      handle === 1
        ? [points[0] + dx, points[1] + dy, points[2], points[3]]
        : [points[0], points[1], points[2] + dx, points[3] + dy];
    commitPoints(next);
  };

  const handleCssInputChange = (raw: string) => {
    setCssInput(raw);
    const parsed = parseBezierString(raw);
    if (parsed.ok) {
      setParseError(null);
      if (!value) setInternalPoints(parsed.points);
      onChange?.(parsed.points, formatCubicBezierCss(parsed.points));
    } else {
      setParseError(parsed.error);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cssString);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback ignored safely in restricted iframe
    }
  };

  const matchedPreset = findMatchingPresetId(points);
  const p0 = { x: toSvgX(0), y: toSvgY(0) };
  const p1 = { x: toSvgX(points[0]), y: toSvgY(points[1]) };
  const p2 = { x: toSvgX(points[2]), y: toSvgY(points[3]) };
  const p3 = { x: toSvgX(1), y: toSvgY(1) };
  const easedY = evaluateCubicBezierAtX(shuttleProgress, points);
  const dotX = toSvgX(shuttleProgress);
  const dotY = toSvgY(easedY);

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      data-testid="bezier-easing-editor"
      className={cn(
        "flex w-full flex-col gap-3.5 rounded-xl border p-4 shadow-[0_18px_40px_rgba(0,0,0,0.22)]",
        className
      )}
      style={{ backgroundColor: surfaceColor, borderColor }}
    >
      {/* Top Header */}
      <div
        className="flex items-center justify-between gap-2 border-b pb-2.5"
        style={{ borderColor }}
      >
        <span
          className="text-[11px] font-semibold uppercase tracking-[0.14em]"
          style={{ color: mutedTextColor }}
        >
          {title}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShuttleCycle((c) => c + 1)}
            aria-label={playLabel}
            className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors"
            style={{
              backgroundColor: controlBackgroundColor,
              borderColor,
              color: textColor,
            }}
          >
            <Play className="h-3 w-3 fill-current" />
            <span>{playLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              commitPoints([0.22, 1, 0.36, 1]);
              setShuttleCycle((c) => c + 1);
            }}
            aria-label="Reset curve"
            className="inline-flex items-center justify-center rounded-md border p-1.5 transition-colors"
            style={{
              backgroundColor: controlBackgroundColor,
              borderColor,
              color: mutedTextColor,
            }}
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Optical Coordinate Plot */}
      <div
        className="relative overflow-hidden rounded-lg border pb-5"
        style={{ backgroundColor: plotBackgroundColor, borderColor }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          className="block w-full touch-none select-none"
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerLeave={handleSvgPointerUp}
        >
          {/* Grid */}
          {[0.25, 0.5, 0.75].map((t) => (
            <React.Fragment key={t}>
              <line
                x1={toSvgX(t)}
                y1={PLOT_TOP - 46}
                x2={toSvgX(t)}
                y2={PLOT_BOTTOM + 46}
                stroke={gridColor}
                strokeWidth="1"
              />
              <line
                x1={PAD_X}
                y1={toSvgY(t)}
                x2={PAD_X + PLOT_W}
                y2={toSvgY(t)}
                stroke={gridColor}
                strokeWidth="1"
              />
            </React.Fragment>
          ))}

          {/* Unit bounding box [0..1] x [0..1] */}
          <rect
            x={PAD_X}
            y={PLOT_TOP}
            width={PLOT_W}
            height={PLOT_H}
            fill="none"
            stroke={borderColor}
            strokeWidth="1"
          />

          {/* Linear identity diagonal */}
          <line
            x1={p0.x}
            y1={p0.y}
            x2={p3.x}
            y2={p3.y}
            stroke={mutedTextColor}
            strokeOpacity="0.35"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />

          {/* Tangent handle levers */}
          <line
            x1={p0.x}
            y1={p0.y}
            x2={p1.x}
            y2={p1.y}
            stroke={accentColor}
            strokeOpacity="0.6"
            strokeWidth="1.4"
          />
          <line
            x1={p3.x}
            y1={p3.y}
            x2={p2.x}
            y2={p2.y}
            stroke={secondaryAccentColor}
            strokeOpacity="0.6"
            strokeWidth="1.4"
          />

          {/* True Cubic Bezier Curve */}
          <path
            d={`M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`}
            fill="none"
            stroke={curveColor}
            strokeWidth="2.6"
            strokeLinecap="round"
          />

          {/* Live solved motion tracer dot */}
          {shuttleProgress < 1 && (
            <circle
              cx={dotX}
              cy={dotY}
              r="3.8"
              fill="#a19fe5"
              stroke={plotBackgroundColor}
              strokeWidth="1.2"
            />
          )}

          {/* Origin & End anchors */}
          <circle cx={p0.x} cy={p0.y} r="3.4" fill={mutedTextColor} />
          <circle cx={p3.x} cy={p3.y} r="3.4" fill={mutedTextColor} />

          {/* Draggable Control Point P1 */}
          <circle
            cx={p1.x}
            cy={p1.y}
            r={draggingHandle === 1 ? "8" : "6.5"}
            fill={accentColor}
            stroke="#ffffff"
            strokeWidth="2"
            role="slider"
            tabIndex={0}
            aria-label={`Control point 1 (${points[0]}, ${points[1]})`}
            data-testid="bezier-handle-1"
            className="cursor-grab active:cursor-grabbing focus:outline-none"
            onPointerDown={(e) => handleSvgPointerDown(e, 1)}
            onKeyDown={(e) => handleHandleKeyDown(e, 1)}
          />

          {/* Draggable Control Point P2 */}
          <circle
            cx={p2.x}
            cy={p2.y}
            r={draggingHandle === 2 ? "8" : "6.5"}
            fill={secondaryAccentColor}
            stroke="#ffffff"
            strokeWidth="2"
            role="slider"
            tabIndex={0}
            aria-label={`Control point 2 (${points[2]}, ${points[3]})`}
            data-testid="bezier-handle-2"
            className="cursor-grab active:cursor-grabbing focus:outline-none"
            onPointerDown={(e) => handleSvgPointerDown(e, 2)}
            onKeyDown={(e) => handleHandleKeyDown(e, 2)}
          />
        </svg>

        {/* Subtle numeric coordinate overlay */}
        <div
          dir="ltr"
          className="pointer-events-none absolute bottom-1.5 inset-x-2.5 flex items-center justify-between font-mono text-[10px] tabular-nums"
          style={{ color: mutedTextColor }}
        >
          <span>P1 ({points[0].toFixed(2)}, {points[1].toFixed(2)})</span>
          <span>P2 ({points[2].toFixed(2)}, {points[3].toFixed(2)})</span>
        </div>
      </div>

      {/* Live Calibrated Shuttle Track */}
      <div
        dir="ltr"
        className="relative flex h-6 w-full items-center overflow-hidden rounded-md border px-3"
        style={{ backgroundColor: shuttleTrackColor, borderColor }}
      >
        <div className="relative h-[2px] w-full" style={{ backgroundColor: gridColor }}>
          <div
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-[3px] border border-white/80 shadow"
            style={{
              left: `${clamp(easedY * 100, 0, 100)}%`,
              backgroundColor: accentColor,
            }}
          />
        </div>
      </div>

      {/* Preset Library */}
      <div className="grid grid-cols-4 gap-1.5">
        {EASING_PRESETS.map((preset) => {
          const isActive = matchedPreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                commitPoints(preset.points);
                setShuttleCycle((c) => c + 1);
              }}
              aria-pressed={isActive}
              title={preset.label}
              className="flex flex-col items-center justify-center gap-0.5 rounded-md border px-1.5 py-1.5 text-[10px] font-medium transition-colors"
              style={{
                backgroundColor: isActive
                  ? activeControlBackgroundColor
                  : controlBackgroundColor,
                borderColor: isActive ? accentColor : borderColor,
                color: isActive ? textColor : mutedTextColor,
              }}
            >
              <PresetMiniGlyph
                points={preset.points}
                active={isActive}
                accentColor={accentColor}
                guideColor={gridColor}
                mutedCurveColor={mutedTextColor}
              />
              <span className="max-w-full truncate">{preset.label}</span>
            </button>
          );
        })}
      </div>

      {/* Editable Monospace CSS Input + Copy */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5">
          <input
            id={inputId}
            dir="ltr"
            type="text"
            aria-label="CSS cubic-bezier expression"
            value={cssInput}
            onChange={(e) => handleCssInputChange(e.target.value)}
            className="h-9 w-full rounded-md border px-2.5 font-mono text-xs tabular-nums focus:outline-none"
            style={{
              backgroundColor: inputBackgroundColor,
              borderColor: parseError ? "#ef4444" : borderColor,
              color: textColor,
            }}
          />
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copyLabel}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors"
            style={{
              backgroundColor: controlBackgroundColor,
              borderColor,
              color: textColor,
            }}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#6cc606]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? "OK" : copyLabel}</span>
          </button>
        </div>
        {parseError && (
          <p className="text-[11px] text-[#ef4444]">{parseError}</p>
        )}
      </div>
    </div>
  );
}
