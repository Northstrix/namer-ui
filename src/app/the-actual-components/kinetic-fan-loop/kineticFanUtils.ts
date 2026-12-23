/**
 * Pure TypeScript 3D cylindrical vertical fan math & circular phase interpolation
 * for KineticFanLoop (inspired by JP's "Vertical Fan | Text Loop Timeline Animation"
 * and Rachel Smith's "It depends").
 */

export interface FanPoseOptions {
  fanSpreadDeg?: number;
  radiusPx?: number;
  visibleRange?: number;
}

export interface FanItemPose {
  offset: number;
  angleDeg: number;
  translateY: number;
  translateZ: number;
  scale: number;
  opacity: number;
  zIndex: number;
  isActive: boolean;
  isVisible: boolean;
}

export function wrapCircularPhase(phase: number, count: number): number {
  if (count <= 0 || !Number.isFinite(phase)) return 0;
  return ((phase % count) + count) % count;
}

export function shortestSignedOffset(
  itemIndex: number,
  focusPhase: number,
  count: number
): number {
  if (count <= 0) return 0;
  const wrappedFocus = wrapCircularPhase(focusPhase, count);
  let diff = itemIndex - wrappedFocus;
  const half = count / 2;
  while (diff > half) diff -= count;
  while (diff < -half) diff += count;
  return diff;
}

export function computeFanItemPose(
  offset: number,
  options: FanPoseOptions = {}
): FanItemPose {
  const fanSpreadDeg = options.fanSpreadDeg ?? 16;
  const radiusPx = options.radiusPx ?? 240;
  const visibleRange = options.visibleRange ?? 3.6;

  const absOffset = Math.abs(offset);
  const clampedAngleDeg = Math.max(-72, Math.min(72, offset * fanSpreadDeg));
  const rad = (clampedAngleDeg * Math.PI) / 180;

  const translateY = Math.sin(rad) * radiusPx;
  const translateZ = (Math.cos(rad) - 1) * radiusPx * 0.92;
  const scale = Math.max(0.68, 1 - absOffset * 0.085);
  const isVisible = absOffset <= visibleRange;

  const opacity = !isVisible
    ? 0
    : Math.max(0, Math.min(1, 1 - Math.pow(absOffset / visibleRange, 1.35)));

  const zIndex = Math.round(100 - absOffset * 18);
  const isActive = absOffset < 0.45;

  return {
    offset,
    angleDeg: -clampedAngleDeg,
    translateY,
    translateZ,
    scale,
    opacity,
    zIndex,
    isActive,
    isVisible,
  };
}
