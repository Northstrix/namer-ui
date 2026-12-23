export type PhosphorPattern = "triad" | "grid" | "none";

export interface GlitchSlice {
  topPct: number;
  bottomPct: number;
  offsetX: number;
  offsetY: number;
  hueRotateDeg: number;
}

export interface RgbOffsets {
  rx: number;
  ry: number;
  bx: number;
  by: number;
}

function lcgNext(state: number): number {
  return (Math.imul(state, 1664525) + 1013904223) >>> 0;
}

export function clampUnit(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

export function clampRange(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

export function generateGlitchSlices(
  seed: number,
  tick: number,
  sliceCount: number,
  intensity: number
): GlitchSlice[] {
  const safeCount = Math.max(1, Math.min(12, Math.round(sliceCount)));
  const safeIntensity = clampUnit(intensity);
  const slices: GlitchSlice[] = [];
  let s = ((seed + 13) * 2654435761 + tick * 2246822519) >>> 0;

  for (let i = 0; i < safeCount; i++) {
    s = lcgNext(s);
    const rTop = (s & 0xffff) / 65536;
    s = lcgNext(s);
    const rHeight = (s & 0xffff) / 65536;
    s = lcgNext(s);
    const rShift = (s & 0xffff) / 65536;
    s = lcgNext(s);
    const rVert = (s & 0xffff) / 65536;

    const topPct = Math.round(rTop * 84 * 10) / 10;
    const heightPct = Math.max(2.5, Math.min(100 - topPct, 3 + rHeight * 14));
    const bottomPct = Math.max(0, Math.round((100 - (topPct + heightPct)) * 10) / 10);

    const maxPx = 28 * safeIntensity;
    const offsetX = Math.round((rShift * 2 - 1) * maxPx * 10) / 10;
    const offsetY = Math.round((rVert * 2 - 1) * maxPx * 0.16 * 10) / 10;
    const hueRotateDeg = Math.round((rShift - 0.5) * 44 * safeIntensity);

    slices.push({
      topPct,
      bottomPct,
      offsetX,
      offsetY,
      hueRotateDeg,
    });
  }

  return slices;
}

export function computeRgbOffsets(
  tick: number,
  intensity: number,
  active: boolean,
  spreadMultiplier = 1
): RgbOffsets {
  const base = clampUnit(intensity);
  const spread = clampRange(spreadMultiplier, 0, 2.5);
  if (!active) {
    // Subtle resting CRT chromatic fringe
    return {
      rx: Math.round(1.2 * base * spread * 10) / 10,
      ry: 0,
      bx: Math.round(-1.2 * base * spread * 10) / 10,
      by: 0,
    };
  }
  const amp = 8 * base * spread;
  const waveA = Math.sin(tick * 1.9);
  const waveB = Math.cos(tick * 2.7);
  return {
    rx: Math.round(waveA * amp * 10) / 10,
    ry: Math.round(waveB * amp * 0.25 * 10) / 10,
    bx: Math.round(-waveA * amp * 10) / 10,
    by: Math.round(-waveB * amp * 0.25 * 10) / 10,
  };
}

export function buildCrtScanlineGradient(
  scanlineOpacity: number,
  linePitchPx = 3
): string {
  const alpha = clampUnit(scanlineOpacity);
  const pitch = Math.max(2, Math.min(8, Math.round(linePitchPx)));
  return `repeating-linear-gradient(to bottom, rgba(0, 0, 0, ${alpha.toFixed(
    3
  )}) 0px, rgba(0, 0, 0, ${alpha.toFixed(3)}) 1px, transparent 1px, transparent ${pitch}px)`;
}

export function buildPhosphorOverlayPattern(
  pattern: PhosphorPattern,
  scanlineGradient: string
): string {
  if (pattern === "none") return scanlineGradient;
  if (pattern === "grid") {
    return `${scanlineGradient}, repeating-linear-gradient(90deg, rgba(255,255,255,0.045) 0px, rgba(255,255,255,0.045) 1px, transparent 1px, transparent 4px)`;
  }
  // Exact default "triad" phosphor aperture grille
  return `${scanlineGradient}, repeating-linear-gradient(90deg, rgba(255,48,80,0.05) 0px, rgba(70,220,120,0.05) 1px, rgba(71,118,203,0.06) 2px, transparent 3px)`;
}

export function isIntervalBurstActive(
  elapsedMs: number,
  intervalMs: number
): boolean {
  const safeInterval = Math.max(600, intervalMs);
  const phase = ((elapsedMs % safeInterval) + safeInterval) % safeInterval;
  const burstWindow = Math.max(320, Math.round(safeInterval * 0.36));
  return phase < burstWindow;
}
