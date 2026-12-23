import {
  PixelParticle,
  clampPixelGap,
  createPixelParticles,
  getDistanceToOrigin,
  stepPixelParticles,
} from "../pixel-canvas/pixelCanvasUtils";

export interface WonderlandPixelFieldConfig {
  width: number;
  height: number;
  gap: number;
  speed: number;
  colors: string[];
  reducedMotion: boolean;
  originX?: number;
  originY?: number;
  seed?: number;
}

export const WONDERLAND_DEFAULT_PIXEL_COLORS: readonly string[] = [
  "#f8fafc",
  "#4776cb",
  "#a19fe5",
  "#6cc606",
  "#39bdff",
  "#f240e4",
];

/**
 * Builds an upgraded Ryan Mulligan <pixel-canvas> particle lattice tailored for
 * the Wonderland Card: pre-seeded ambient shimmer pixels + radial wave delays.
 */
export function createWonderlandPixelField(
  config: WonderlandPixelFieldConfig
): PixelParticle[] {
  const safeGap = clampPixelGap(config.gap);
  const particles = createPixelParticles({
    width: config.width,
    height: config.height,
    gap: safeGap,
    colors:
      config.colors.length > 0
        ? config.colors
        : [...WONDERLAND_DEFAULT_PIXEL_COLORS],
    speed: config.speed,
    reducedMotion: config.reducedMotion,
    originX: config.originX,
    originY: config.originY,
    seed: config.seed ?? 19,
  });

  // Allow larger crisp blooms on hover while staying finer at rest
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.minSize = 0.65;
    p.maxSize = 3.1;
    p.maxSizeTarget =
      p.minSize +
      ((p.maxSizeTarget - 0.5) / 1.5) * (p.maxSize - p.minSize);
  }

  return particles;
}

/**
 * Updates radial wave delays from the live pointer coordinates and advances
 * the shimmer state. Returns true when every pixel has settled idle.
 */
export function stepWonderlandPixelField(options: {
  particles: PixelParticle[];
  hovered: boolean;
  shimmerOnIdle: boolean;
  speed: number;
  reducedMotion: boolean;
  pointerX?: number;
  pointerY?: number;
  width: number;
  height: number;
}): boolean {
  const {
    particles,
    hovered,
    shimmerOnIdle,
    speed,
    reducedMotion,
    pointerX,
    pointerY,
    width,
    height,
  } = options;

  const activeMode: "appear" | "disappear" =
    hovered || shimmerOnIdle ? "appear" : "disappear";

  if (hovered && pointerX !== undefined && pointerY !== undefined) {
    const maxRadius = Math.max(80, Math.hypot(width, height) * 0.42);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const dist = getDistanceToOrigin(p.x, p.y, pointerX, pointerY);
      p.delayMs = reducedMotion ? 0 : dist * 0.52;
      const proximity = Math.max(0, 1 - dist / maxRadius);
      // Pixels near the pointer bloom noticeably fuller
      const baseMax = 1.85;
      p.maxSizeTarget = Math.min(3.3, baseMax + proximity * 1.45);
    }
  }

  return stepPixelParticles(
    particles,
    activeMode,
    hovered ? Math.min(100, speed * 1.35) : speed * 0.72,
    reducedMotion
  );
}
