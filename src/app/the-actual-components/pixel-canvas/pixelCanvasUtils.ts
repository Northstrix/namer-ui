export interface PixelParticle {
  x: number;
  y: number;
  color: string;
  delayMs: number;
  counterMs: number;
  counterStep: number;
  size: number;
  sizeStep: number;
  minSize: number;
  maxSize: number;
  maxSizeTarget: number;
  isIdle: boolean;
  isReverse: boolean;
  isShimmer: boolean;
}

export function clampPixelGap(gap: number): number {
  if (!Number.isFinite(gap)) return 6;
  return Math.max(4, Math.min(48, Math.round(gap)));
}

export function normalizePixelSpeed(speed: number, reducedMotion: boolean): number {
  if (reducedMotion) return 0;
  if (!Number.isFinite(speed)) return 0.035;
  const clamped = Math.max(0, Math.min(100, speed));
  return clamped * 0.001;
}

function deterministicHash(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix + 17, 374761393) + Math.imul(iy + 31, 668265263) + Math.imul(seed + 1, 2147483647);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function getDistanceToOrigin(
  x: number,
  y: number,
  originX: number,
  originY: number
): number {
  const dx = x - originX;
  const dy = y - originY;
  return Math.sqrt(dx * dx + dy * dy);
}

export function createPixelParticles(options: {
  width: number;
  height: number;
  gap: number;
  colors: string[];
  speed: number;
  reducedMotion: boolean;
  originX?: number;
  originY?: number;
  seed?: number;
}): PixelParticle[] {
  const {
    width,
    height,
    gap: rawGap,
    colors,
    speed,
    reducedMotion,
    seed = 7,
  } = options;
  if (width <= 0 || height <= 0) return [];

  const gap = clampPixelGap(rawGap);
  const safeColors =
    colors.length > 0 ? colors : ["#4776cb", "#a19fe5", "#6cc606"];
  const spd = normalizePixelSpeed(speed, reducedMotion);
  const originX = options.originX ?? width * 0.5;
  const originY = options.originY ?? height * 0.5;
  const minSize = 0.5;
  const maxSize = 2.0;

  const particles: PixelParticle[] = [];
  for (let x = 0; x < width; x += gap) {
    for (let y = 0; y < height; y += gap) {
      const ix = Math.floor(x / gap);
      const iy = Math.floor(y / gap);
      const r1 = deterministicHash(ix, iy, seed);
      const r2 = deterministicHash(ix + 11, iy + 23, seed + 3);
      const r3 = deterministicHash(ix + 41, iy + 59, seed + 9);

      const color = safeColors[Math.floor(r1 * safeColors.length) % safeColors.length];
      const delay = reducedMotion ? 0 : getDistanceToOrigin(x, y, originX, originY);

      particles.push({
        x,
        y,
        color,
        delayMs: delay,
        counterMs: 0,
        counterStep: r2 * 4 + (width + height) * 0.01,
        size: 0,
        sizeStep: r3 * 0.4 + 0.1,
        minSize,
        maxSize,
        maxSizeTarget: Math.max(minSize, r1 * (maxSize - minSize) + minSize),
        isIdle: false,
        isReverse: false,
        isShimmer: false,
      });
    }
  }

  // Embed calibrated speed into initial steps via closure-free multiplier when stepping
  void spd;
  return particles;
}

export function stepPixelParticles(
  particles: PixelParticle[],
  mode: "appear" | "disappear",
  speed: number,
  reducedMotion: boolean
): boolean {
  const spd = normalizePixelSpeed(speed, reducedMotion);
  let allIdle = true;

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];

    if (mode === "appear") {
      p.isIdle = false;
      if (p.counterMs <= p.delayMs) {
        p.counterMs += p.counterStep;
      } else if (p.size >= p.maxSizeTarget || p.isShimmer) {
        p.isShimmer = true;
        if (p.size >= p.maxSizeTarget) {
          p.isReverse = true;
        } else if (p.size <= p.minSize) {
          p.isReverse = false;
        }
        p.size += p.isReverse ? -spd : spd;
      } else {
        p.size += p.sizeStep;
      }
      allIdle = false;
    } else {
      p.isShimmer = false;
      p.counterMs = 0;
      if (p.size <= 0) {
        p.size = 0;
        p.isIdle = true;
      } else {
        p.size -= 0.1;
        if (p.size < 0) p.size = 0;
      }
      if (!p.isIdle) {
        allIdle = false;
      }
    }
  }

  return allIdle;
}
