export type StaggerMode = "wave" | "center-out" | "columns" | "random";

export type TileCell =
  | { kind: "char"; char: string }
  | { kind: "color"; char: " "; colorHex: string };

export interface TileSchedule {
  row: number;
  col: number;
  fromCell: TileCell;
  toCell: TileCell;
  steps: TileCell[];
  startDelayMs: number;
  durationMs: number;
}

export interface BoardSchedule {
  rows: number;
  cols: number;
  tiles: TileSchedule[];
  totalDurationMs: number;
}

export interface SampledTileState {
  upperCell: TileCell;
  lowerCell: TileCell;
  flapFrontCell: TileCell;
  flapBackCell: TileCell;
  /** Progress inside current step flip [0..1] */
  flipPhase: number;
  isFlipping: boolean;
  isSettled: boolean;
}

export const SPLIT_FLAP_DRUM =
  " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!?:+-*/@#%&()[]'אבגדהוזחטיכלמנסעפצקרשתךםןףץ";

export const TILE_COLOR_TOKENS: Record<string, string> = {
  B: "#4776cb",
  P: "#a19fe5",
  G: "#6cc606",
  E: "#22c55e",
  R: "#ef4444",
  O: "#f59e0b",
  W: "#f2f2f2",
  N: "#2b2b2b",
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeDrumChar(raw: string): string {
  if (!raw) return " ";
  const upper = raw.toUpperCase();
  if (SPLIT_FLAP_DRUM.includes(upper)) return upper;
  if (SPLIT_FLAP_DRUM.includes(raw)) return raw;
  return " ";
}

export function findDrumIndex(cell: TileCell): number {
  if (cell.kind === "color") return 0;
  const idx = SPLIT_FLAP_DRUM.indexOf(normalizeDrumChar(cell.char));
  return idx >= 0 ? idx : 0;
}

/**
 * Parses a single board line containing plain characters and optional `{B}` color tokens
 * into a fixed-length array of TileCells.
 */
export function parseRowTokens(
  line: string,
  cols: number,
  isRTL = false
): TileCell[] {
  const safeCols = Math.max(1, Math.floor(cols));
  const parsed: TileCell[] = [];
  let i = 0;

  while (i < line.length && parsed.length < safeCols) {
    if (line[i] === "{" && i + 2 < line.length && line[i + 2] === "}") {
      const code = line[i + 1].toUpperCase();
      if (TILE_COLOR_TOKENS[code]) {
        parsed.push({
          kind: "color",
          char: " ",
          colorHex: TILE_COLOR_TOKENS[code],
        });
        i += 3;
        continue;
      }
    }

    parsed.push({
      kind: "char",
      char: normalizeDrumChar(line[i]),
    });
    i += 1;
  }

  const missing = Math.max(0, safeCols - parsed.length);
  const blanks: TileCell[] = Array.from({ length: missing }, () => ({
    kind: "char" as const,
    char: " ",
  }));

  if (isRTL) {
    // Pad on left so text aligns flush-right in RTL display
    return [...blanks, ...parsed];
  }
  return [...parsed, ...blanks];
}

export function normalizeBoardLines(
  lines: string[],
  rows: number,
  cols: number,
  isRTL = false
): TileCell[][] {
  const safeRows = Math.max(1, Math.floor(rows));
  const safeCols = Math.max(1, Math.floor(cols));
  const grid: TileCell[][] = [];
  for (let r = 0; r < safeRows; r++) {
    const line = lines[r] ?? "";
    grid.push(parseRowTokens(line, safeCols, isRTL));
  }
  return grid;
}

export function cellsEqual(a: TileCell, b: TileCell): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === "color" && b.kind === "color") {
    return a.colorHex === b.colorHex;
  }
  return a.char === b.char;
}

/**
 * Computes deterministic launch delay per tile based on physical matrix coordinates.
 */
export function computeTileDelayMs(
  row: number,
  col: number,
  rows: number,
  cols: number,
  mode: StaggerMode,
  spreadMs: number,
  seed = 1337
): number {
  const safeSpread = Math.max(0, spreadMs);
  if (safeSpread === 0) return 0;

  if (mode === "columns") {
    const norm = cols <= 1 ? 0 : col / (cols - 1);
    return Math.round(norm * safeSpread);
  }

  if (mode === "center-out") {
    const cr = (rows - 1) / 2;
    const cc = (cols - 1) / 2;
    const maxDist = Math.max(1, Math.hypot(cr, cc));
    const dist = Math.hypot(row - cr, col - cc);
    return Math.round((dist / maxDist) * safeSpread);
  }

  if (mode === "random") {
    const prng = mulberry32(seed + row * 97 + col * 31);
    return Math.round(prng() * safeSpread);
  }

  // "wave": left-to-right diagonal cascade
  const maxSum = Math.max(1, rows - 1 + (cols - 1));
  return Math.round(((row + col) / maxSum) * safeSpread);
}

/**
 * Generates intermediate drum cells between `fromCell` and `toCell`.
 * Caps total drum hops at `maxHops` so transitions feel brisk and rhythmic
 * even when stepping across distant alphabets (Latin <-> Hebrew).
 */
export function buildCellSteps(
  fromCell: TileCell,
  toCell: TileCell,
  maxHops = 9
): TileCell[] {
  if (cellsEqual(fromCell, toCell)) {
    return [toCell];
  }

  if (toCell.kind === "color") {
    // Flip through 2 mechanical neutral chars into the target pigment block
    const mid: TileCell = { kind: "char", char: "/" };
    return [fromCell, mid, toCell];
  }

  const startIdx = findDrumIndex(fromCell);
  const endIdx = findDrumIndex(toCell);
  const drumLen = SPLIT_FLAP_DRUM.length;
  const rawForward = (endIdx - startIdx + drumLen) % drumLen || 1;
  const totalHops = Math.min(Math.max(2, maxHops), rawForward);

  const steps: TileCell[] = [fromCell];
  for (let h = 1; h < totalHops; h++) {
    const t = h / totalHops;
    const offset = Math.max(1, Math.round(t * rawForward));
    const glyph = SPLIT_FLAP_DRUM[(startIdx + offset) % drumLen];
    steps.push({ kind: "char", char: glyph });
  }
  steps.push(toCell);
  return steps;
}

export function buildTileCycleSchedule(
  fromLines: string[],
  toLines: string[],
  options: {
    rows: number;
    cols: number;
    staggerMode?: StaggerMode;
    spreadMs?: number;
    stepDurationMs?: number;
    maxHops?: number;
    isRTL?: boolean;
    seed?: number;
  }
): BoardSchedule {
  const {
    rows,
    cols,
    staggerMode = "wave",
    spreadMs = 380,
    stepDurationMs = 72,
    maxHops = 8,
    isRTL = false,
    seed = 2026,
  } = options;

  const fromGrid = normalizeBoardLines(fromLines, rows, cols, isRTL);
  const toGrid = normalizeBoardLines(toLines, rows, cols, isRTL);
  const tiles: TileSchedule[] = [];
  let maxFinish = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const fromCell = fromGrid[r][c];
      const toCell = toGrid[r][c];
      const steps = buildCellSteps(fromCell, toCell, maxHops);
      const startDelayMs = cellsEqual(fromCell, toCell)
        ? 0
        : computeTileDelayMs(r, c, rows, cols, staggerMode, spreadMs, seed);
      const hopCount = Math.max(0, steps.length - 1);
      // Slight deterministic variance per column inspired by Vestaboard timing spread
      const jitter = 0.92 + (((r * 13 + c * 7) % 5) * 0.04);
      const durationMs =
        hopCount === 0 ? 0 : Math.round(hopCount * stepDurationMs * jitter);

      maxFinish = Math.max(maxFinish, startDelayMs + durationMs);
      tiles.push({
        row: r,
        col: c,
        fromCell,
        toCell,
        steps,
        startDelayMs,
        durationMs,
      });
    }
  }

  return {
    rows,
    cols,
    tiles,
    totalDurationMs: maxFinish,
  };
}

/**
 * Evaluates a single tile's split-flap mechanical state at elapsed `tMs`.
 */
export function sampleTileAtTime(
  tile: TileSchedule,
  tMs: number
): SampledTileState {
  const hopCount = tile.steps.length - 1;
  if (hopCount <= 0 || tile.durationMs <= 0) {
    return {
      upperCell: tile.toCell,
      lowerCell: tile.toCell,
      flapFrontCell: tile.toCell,
      flapBackCell: tile.toCell,
      flipPhase: 0,
      isFlipping: false,
      isSettled: true,
    };
  }

  if (tMs <= tile.startDelayMs) {
    return {
      upperCell: tile.fromCell,
      lowerCell: tile.fromCell,
      flapFrontCell: tile.fromCell,
      flapBackCell: tile.fromCell,
      flipPhase: 0,
      isFlipping: false,
      isSettled: false,
    };
  }

  const elapsed = tMs - tile.startDelayMs;
  if (elapsed >= tile.durationMs) {
    return {
      upperCell: tile.toCell,
      lowerCell: tile.toCell,
      flapFrontCell: tile.toCell,
      flapBackCell: tile.toCell,
      flipPhase: 1,
      isFlipping: false,
      isSettled: true,
    };
  }

  const normalized = elapsed / tile.durationMs;
  const exactStep = normalized * hopCount;
  const stepIdx = Math.min(hopCount - 1, Math.floor(exactStep));
  const flipPhase = exactStep - stepIdx;

  const currentCell = tile.steps[stepIdx];
  const nextCell = tile.steps[stepIdx + 1];

  return {
    // Revealed behind the falling upper flap is `nextCell`
    upperCell: nextCell,
    // Static lower half keeps showing `currentCell` until flap settles onto it
    lowerCell: currentCell,
    flapFrontCell: currentCell,
    flapBackCell: nextCell,
    flipPhase,
    isFlipping: true,
    isSettled: false,
  };
}
