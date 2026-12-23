export interface InkMetrics {
  l: number;
  r: number;
  up: number;
  down: number;
}

export interface WordFitResult {
  fontSize: number;
  letterSpacing: number;
  x: number;
  y: number;
}

/**
 * Computes conservative shared font size for a pair of switch state words ("ON" / "OFF", "כן" / "לא", "SÍ" / "NO").
 */
export function computeSwitchWordBaseSize(
  onText: string,
  offText: string,
  trackHeight = 28
): number {
  const maxChars = Math.max(
    [...String(onText || "ON")].length,
    [...String(offText || "OFF")].length
  );
  const rawBase = maxChars >= 4 ? 9 : maxChars === 3 ? 10 : 11;
  const heightScale = Math.max(0.85, trackHeight / 28);
  return Math.round(rawBase * heightScale * 4) / 4;
}

/**
 * Pure Kvish SVG ink-fit math (`KvTglWord`):
 * Measures actual canvas glyph bounding box or falls back to deterministic proportions,
 * keeping labels crisply centered inside the free track zone (`zoneW x zoneH`) at any DPR.
 */
export function computeCustomSwitchWordFit(
  word: string,
  metrics?: InkMetrics,
  dpr = 1,
  zoneW = 35,
  zoneH = 28,
  innerW = 27,
  baseSize?: number
): WordFitResult {
  const safeWord = String(word || "");
  const chars = [...safeWord];
  const n = Math.max(1, chars.length);
  const latin = /^[\u0000-\u024f\s]+$/.test(safeWord);
  const track = latin ? 0.05 : 0;

  const defaultBase = n >= 4 ? 9 : n === 3 ? 10 : 11;
  const targetBase = Math.max(6.5, Math.min(baseSize ?? defaultBase, 99));

  const m: InkMetrics = metrics ?? {
    l: 0,
    r: 62 * n,
    up: latin ? 72 : 80,
    down: latin ? 0 : 12,
  };

  let px = targetBase;
  const w0 = ((m.l + m.r) * px) / 100 + track * px * (n - 1);
  if (w0 > innerW) {
    px = Math.max(6.5, (px * innerW) / Math.max(1e-4, w0));
  }
  px = Math.floor(px * 4) / 4;

  const ls = track * px;
  const safeDpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  const x =
    Math.round(
      ((zoneW / 2 + (((m.l - m.r) * px) / 100 - ls * (n - 1)) / 2) * safeDpr)
    ) / safeDpr;
  const y =
    Math.round(((zoneH / 2 + ((m.up - m.down) * px) / 200) * safeDpr)) /
    safeDpr;

  return {
    fontSize: px,
    letterSpacing: ls,
    x,
    y,
  };
}
