export const CAT_SCENE_W = 1280;
export const CAT_SCENE_H = 540;
export const CAT_FLOOR_Y = 428;
export const CAT_VISUAL_LEFT_X = 140;
export const CAT_VISUAL_RIGHT_X = 1020;

export const HERO_CAT_DELAY_MS = 2700;
export const FOOTER_CAT_DELAY_MS = 3200;
export const FOOTER_MIN_VISIBLE_TOP_PX = 80;

export function hasFooterTopEnteredViewport(
  rect: { top: number; bottom: number; height: number },
  viewportHeight: number,
  minEnteredPx = FOOTER_MIN_VISIBLE_TOP_PX
): boolean {
  if (rect.height <= 0 || viewportHeight <= 0) return false;
  const visibleHeight =
    Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0);
  const requiredVisible = Math.min(minEnteredPx, rect.height);
  const topEnteredBy = viewportHeight - rect.top;
  return visibleHeight >= requiredVisible && topEnteredBy >= requiredVisible;
}

export interface AnchorBox {
  top: number;
  left: number;
  right: number;
  width: number;
  height?: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface CatOverlayPlacement {
  scale: number;
  cssW: number;
  cssH: number;
  leftPx: number;
  topPx: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Computes fixed viewport placement & responsive scale so that:
 * - FLOOR_Y rests directly on `anchor.top`
 * - In LTR (`mirrored = false`), the visual scene aligns to `anchor.right` (logical end)
 * - In RTL (`mirrored = true`), the mirrored layer aligns to `anchor.left` (logical end)
 * - On hero, scale depends only on viewport size and preview height (independent of scroll position)
 */
export function computeCatOverlayPlacement(params: {
  anchor: AnchorBox;
  viewport: ViewportSize;
  placement: "hero" | "footer";
  mirrored: boolean;
  topMarginPx?: number;
  sideMarginPx?: number;
}): CatOverlayPlacement {
  const {
    anchor,
    viewport,
    placement,
    mirrored,
    topMarginPx,
    sideMarginPx = 8,
  } = params;

  const effectiveTopMargin = topMarginPx ?? 8;
  const visualSpanW = CAT_VISUAL_RIGHT_X - CAT_VISUAL_LEFT_X; // 880
  const maxWidthAllowed =
    placement === "hero"
      ? Math.min(anchor.width * 0.96, viewport.width - sideMarginPx * 2)
      : Math.min(anchor.width * 0.88, viewport.width - sideMarginPx * 2);

  const preferredScale =
    placement === "hero"
      ? Math.min(0.48, maxWidthAllowed / visualSpanW)
      : Math.min(0.72, maxWidthAllowed / visualSpanW, viewport.width / CAT_SCENE_W);

  const headroomTop =
    placement === "hero" && typeof anchor.height === "number"
      ? (viewport.height - anchor.height) * 0.5
      : anchor.top;

  const availableTop = Math.max(48, headroomTop - effectiveTopMargin);
  const maxScaleByHeight = availableTop / CAT_FLOOR_Y;

  const minScale = placement === "hero" ? 0.15 : 0.24;
  const scale = clamp(Math.min(preferredScale, maxScaleByHeight), minScale, 1.08);

  const cssW = CAT_SCENE_W * scale;
  const cssH = CAT_SCENE_H * scale;
  const topPx = anchor.top - CAT_FLOOR_Y * scale;

  let leftPx: number;
  if (!mirrored) {
    // Visual scene occupies [leftPx + 140*scale, leftPx + 1020*scale]
    const desiredLeft = anchor.right - CAT_VISUAL_RIGHT_X * scale;
    const minLeft = sideMarginPx - CAT_VISUAL_LEFT_X * scale;
    const maxLeft = viewport.width - sideMarginPx - CAT_VISUAL_RIGHT_X * scale;
    leftPx = minLeft <= maxLeft ? clamp(desiredLeft, minLeft, maxLeft) : desiredLeft;
  } else {
    // Horizontally flipped container maps local X to (W - X)*scale from container left edge.
    // Visual scene occupies [leftPx + (W - 1020)*scale, leftPx + (W - 140)*scale]
    const mirroredLeftEdgeOffset = (CAT_SCENE_W - CAT_VISUAL_RIGHT_X) * scale;
    const mirroredRightEdgeOffset = (CAT_SCENE_W - CAT_VISUAL_LEFT_X) * scale;
    const desiredLeft = anchor.left - mirroredLeftEdgeOffset;
    const minLeft = sideMarginPx - mirroredLeftEdgeOffset;
    const maxLeft = viewport.width - sideMarginPx - mirroredRightEdgeOffset;
    leftPx = minLeft <= maxLeft ? clamp(desiredLeft, minLeft, maxLeft) : desiredLeft;
  }

  return { scale, cssW, cssH, leftPx, topPx };
}
