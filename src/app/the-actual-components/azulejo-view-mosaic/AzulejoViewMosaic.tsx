
"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Grid2x2,
  LayoutGrid,
  Palette,
  RotateCw,
  Search,
  Shuffle,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import {
  AZULEJO_PALETTES,
  AzulejoMotif,
  AzulejoPalette,
  AzulejoPaletteId,
  AzulejoTileItem,
  DEFAULT_AZULEJO_ITEMS,
  MosaicLayoutMode,
  TileRotation,
  buildAzulejoCssBackgroundSnippet,
  buildAzulejoTileSvgMarkup,
  createAzulejoPixelField,
  filterAndOrderTiles,
  generateAzulejoMotifShapes,
  nextTileRotation,
  normalizeTileRotation,
  resolveAzulejoPalette,
  sanitizeViewTransitionName,
  stepAzulejoPixelField,
  stepSelectedTileId,
  swapAzulejoPrimarySecondary,
} from "./azulejoMosaicUtils";
import type { PixelParticle } from "../pixel-canvas/pixelCanvasUtils";

export type {
  AzulejoMotif,
  AzulejoPalette,
  AzulejoPaletteId,
  AzulejoTileItem,
  MosaicLayoutMode,
  TileRotation,
};

export interface AzulejoViewMosaicLabels {
  allCategories?: string;
  gridMode?: string;
  spotlightMode?: string;
  remixTiles?: string;
  rotateTile?: string;
  copySvg?: string;
  copyCss?: string;
  copied?: string;
  closeInspector?: string;
  previousTile?: string;
  nextTile?: string;
  wallPreview?: string;
  singlePreview?: string;
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  resetFilters?: string;
  inspectTilePrefix?: string;
}

export interface AzulejoViewMosaicProps {
  items?: AzulejoTileItem[];
  palette?: AzulejoPaletteId | AzulejoPalette;
  layoutMode?: MosaicLayoutMode;
  defaultLayoutMode?: MosaicLayoutMode;
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  columns?: 1 | 2 | 3 | 4;
  tileRadius?: string;
  groutGap?: number;
  showPixelShimmer?: boolean;
  pixelGap?: number;
  pixelSpeed?: number;
  pixelColors?: string[];
  /** Optional <pixel-canvas> enhancements (all off/default by default) */
  pixelOrigin?: "pointer" | "center";
  pixelTriggerOnFocus?: boolean;
  enableCardAura?: boolean;
  /** Optional 6-pointed tile rotation & alternating dark/light blue wall swap */
  hexstarRotatePerTile?: boolean;
  alternateWallColors?: boolean;
  enableViewTransitions?: boolean;
  showToolbar?: boolean;
  showTileMeta?: boolean;
  allowTileRotation?: boolean;
  allowSvgExport?: boolean;
  isRTL?: boolean;
  className?: string;
  labels?: AzulejoViewMosaicLabels;
  onSelectItem?: (item: AzulejoTileItem | null) => void;
  onLayoutModeChange?: (mode: MosaicLayoutMode) => void;
  onRotateTile?: (id: string, nextRotation: TileRotation) => void;
  onPaletteChange?: (paletteId: AzulejoPaletteId) => void;
}

const DEFAULT_LABELS: Required<AzulejoViewMosaicLabels> = {
  allCategories: "All",
  gridMode: "Mosaic",
  spotlightMode: "Spotlight",
  remixTiles: "Remix",
  rotateTile: "Rotate 90°",
  copySvg: "Copy SVG",
  copyCss: "Copy CSS",
  copied: "Copied",
  closeInspector: "Back to Mosaic",
  previousTile: "Previous tile",
  nextTile: "Next tile",
  wallPreview: "2×2 Wall",
  singlePreview: "Single Tile",
  searchPlaceholder: "Filter motifs or regions…",
  emptyTitle: "No tiles match this filter",
  emptyDescription:
    "Clear your search or select another motif category to restore the mosaic.",
  resetFilters: "Reset filters",
  inspectTilePrefix: "Inspect",
};

interface ViewTransitionHandle {
  finished?: Promise<void>;
  skipTransition?: () => void;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => ViewTransitionHandle;
};

export interface PixelShimmerCanvasProps {
  active: boolean;
  colors: string[];
  gap: number;
  speed: number;
  pointerPos: { x: number; y: number } | null;
  originMode?: "pointer" | "center";
  seed: number;
}

export const PixelShimmerCanvas: React.FC<PixelShimmerCanvasProps> = ({
  active,
  colors,
  gap,
  speed,
  pointerPos,
  originMode = "pointer",
  seed,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const pointerRef = useRef(pointerPos);
  const originModeRef = useRef(originMode);
  const particlesRef = useRef<PixelParticle[]>([]);
  const sizeRef = useRef({ width: 0, height: 0 });
  const startLoopRef = useRef<(() => void) | null>(null);

  activeRef.current = active;
  pointerRef.current = pointerPos;
  originModeRef.current = originMode;

  const colorsKey = colors.join("|");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let running = false;
    let disposed = false;
    let inView = true;
    let lastTick = performance.now();
    const frameInterval = 1000 / 30;

    const rebuild = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      sizeRef.current = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const useCenter = originModeRef.current === "center";
      particlesRef.current = createAzulejoPixelField({
        width,
        height,
        gap,
        speed,
        colors,
        reducedMotion,
        originX: useCenter
          ? width * 0.5
          : pointerRef.current?.x ?? width * 0.5,
        originY: useCenter
          ? height * 0.5
          : pointerRef.current?.y ?? height * 0.5,
        seed,
      });

      if (!activeRef.current) {
        ctx.clearRect(0, 0, width, height);
      }
    };

    const draw = (now: number) => {
      if (disposed) return;
      if (!inView && !activeRef.current) {
        running = false;
        return;
      }

      if (now - lastTick >= frameInterval) {
        lastTick = now - ((now - lastTick) % frameInterval);
        const { width, height } = sizeRef.current;
        const particles = particlesRef.current;
        const ptr =
          originModeRef.current === "center"
            ? { x: width * 0.5, y: height * 0.5 }
            : pointerRef.current;

        const allIdle = stepAzulejoPixelField({
          particles,
          active: activeRef.current,
          speed,
          reducedMotion,
          pointerX: ptr?.x,
          pointerY: ptr?.y,
        });

        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (p.size <= 0.05) continue;
          const offset = p.maxSize * 0.5 - p.size * 0.5;
          ctx.globalAlpha = activeRef.current ? 0.85 : 0.65;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x + offset, p.y + offset, p.size, p.size);
        }
        ctx.globalAlpha = 1;

        if (allIdle && !activeRef.current) {
          running = false;
          return;
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    const ensureRunning = () => {
      if (disposed || running) return;
      if (reducedMotion && !activeRef.current) return;
      running = true;
      lastTick = performance.now();
      rafId = requestAnimationFrame(draw);
    };

    startLoopRef.current = ensureRunning;

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView && activeRef.current) {
          ensureRunning();
        }
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const ro = new ResizeObserver(rebuild);
    ro.observe(canvas);

    rebuild();
    if (activeRef.current) {
      ensureRunning();
    }

    return () => {
      disposed = true;
      startLoopRef.current = null;
      io.disconnect();
      ro.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [colorsKey, gap, speed, seed]);

  useEffect(() => {
    if (active) {
      startLoopRef.current?.();
    }
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
};

export interface AzulejoTileArtProps {
  motif: AzulejoMotif;
  palette: AzulejoPalette;
  rotation: TileRotation;
  wallMode?: boolean;
  hexstarRotatePerTile?: boolean;
  alternateWallColors?: boolean;
}

const SingleTileSvg: React.FC<{
  motif: AzulejoMotif;
  palette: AzulejoPalette;
  rotation: number;
}> = ({ motif, palette, rotation }) => {
  const shapes = useMemo(
    () => generateAzulejoMotifShapes(motif, palette),
    [motif, palette]
  );

  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="block h-full w-full select-none"
      style={{
        transform: `rotate(${rotation}deg)`,
        transition: "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {shapes.map((shape, index) => {
        if (shape.kind === "rect") {
          return (
            <rect
              key={index}
              x={shape.x}
              y={shape.y}
              width={shape.width}
              height={shape.height}
              rx={shape.rx}
              fill={shape.fill}
              stroke={shape.stroke}
              strokeWidth={shape.strokeWidth}
              opacity={shape.opacity}
            />
          );
        }
        if (shape.kind === "circle") {
          return (
            <circle
              key={index}
              cx={shape.cx}
              cy={shape.cy}
              r={shape.r}
              fill={shape.fill}
              stroke={shape.stroke}
              strokeWidth={shape.strokeWidth}
              opacity={shape.opacity}
            />
          );
        }
        if (shape.kind === "polygon") {
          return (
            <polygon
              key={index}
              points={shape.points}
              fill={shape.fill}
              stroke={shape.stroke}
              strokeWidth={shape.strokeWidth}
              opacity={shape.opacity}
            />
          );
        }
        return (
          <path
            key={index}
            d={shape.d}
            fill={shape.fill}
            stroke={shape.stroke}
            strokeWidth={shape.strokeWidth}
            strokeLinecap={shape.strokeLinecap}
            opacity={shape.opacity}
          />
        );
      })}
    </svg>
  );
};

export const AzulejoTileArt: React.FC<AzulejoTileArtProps> = ({
  motif,
  palette,
  rotation,
  wallMode = false,
  hexstarRotatePerTile = false,
  alternateWallColors = false,
}) => {
  const swappedPalette = useMemo(
    () => swapAzulejoPrimarySecondary(palette),
    [palette]
  );

  if (wallMode) {
    // 2x2 wall preview (for hexstar, keeps fixed orientation unless hexstarRotatePerTile is enabled)
    const quadrantAngles =
      motif === "hexstar" && !hexstarRotatePerTile
        ? [rotation, rotation, rotation, rotation]
        : [
            rotation,
            (rotation + 90) % 360,
            (rotation + 270) % 360,
            (rotation + 180) % 360,
          ];
    return (
      <div
        className="grid h-full w-full grid-cols-2 grid-rows-2"
        style={{
          gap: "2px",
          backgroundColor: palette.grout,
        }}
      >
        {quadrantAngles.map((ang, idx) => {
          const row = Math.floor(idx / 2);
          const col = idx % 2;
          const useSwapped = alternateWallColors && (row + col) % 2 === 1;
          return (
            <div key={idx} className="relative h-full w-full overflow-hidden">
              <SingleTileSvg
                motif={motif}
                palette={useSwapped ? swappedPalette : palette}
                rotation={ang}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  boxShadow:
                    "inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 2px rgba(10,36,88,0.12)",
                }}
              />
            </div>
          );
        })}
      </div>
    );
  }

  return <SingleTileSvg motif={motif} palette={palette} rotation={rotation} />;
};

const AzulejoViewMosaic: React.FC<AzulejoViewMosaicProps> = ({
  items = DEFAULT_AZULEJO_ITEMS,
  palette: paletteProp = "lisboa",
  layoutMode: controlledLayoutMode,
  defaultLayoutMode = "grid",
  selectedId: controlledSelectedId,
  defaultSelectedId = null,
  columns,
  tileRadius = "10px",
  groutGap = 12,
  showPixelShimmer = true,
  pixelGap = 6,
  pixelSpeed = 42,
  pixelColors,
  pixelOrigin = "pointer",
  pixelTriggerOnFocus = false,
  enableCardAura = false,
  hexstarRotatePerTile = false,
  alternateWallColors = false,
  enableViewTransitions = true,
  showToolbar = true,
  showTileMeta = true,
  allowTileRotation = true,
  allowSvgExport = true,
  isRTL = false,
  className = "",
  labels,
  onSelectItem,
  onLayoutModeChange,
  onRotateTile,
  onPaletteChange,
}) => {
  const reactInstanceId = useId();
  const mergedLabels = useMemo(
    () => ({ ...DEFAULT_LABELS, ...labels }),
    [labels]
  );

  const [internalPaletteId, setInternalPaletteId] = useState<
    AzulejoPaletteId | AzulejoPalette
  >(paletteProp);

  useEffect(() => {
    setInternalPaletteId(paletteProp);
  }, [paletteProp]);

  const activePalette = useMemo(
    () => resolveAzulejoPalette(internalPaletteId),
    [internalPaletteId]
  );

  const swappedPalette = useMemo(
    () => swapAzulejoPrimarySecondary(activePalette),
    [activePalette]
  );

  const effectiveShimmerColors = useMemo(
    () =>
      pixelColors && pixelColors.length > 0
        ? pixelColors
        : activePalette.shimmerColors,
    [pixelColors, activePalette.shimmerColors]
  );

  const [internalLayout, setInternalLayout] =
    useState<MosaicLayoutMode>(defaultLayoutMode);
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    defaultSelectedId
  );

  const layoutMode =
    controlledLayoutMode !== undefined ? controlledLayoutMode : internalLayout;
  const selectedId =
    controlledSelectedId !== undefined
      ? controlledSelectedId
      : internalSelectedId;

  const [rotations, setRotations] = useState<Record<string, TileRotation>>(() => {
    const initial: Record<string, TileRotation> = {};
    for (const item of items) {
      initial[item.id] = normalizeTileRotation(item.rotation ?? 0);
    }
    return initial;
  });

  useEffect(() => {
    setRotations((prev) => {
      const next = { ...prev };
      for (const item of items) {
        if (next[item.id] === undefined) {
          next[item.id] = normalizeTileRotation(item.rotation ?? 0);
        }
      }
      return next;
    });
  }, [items]);

  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [wallPreview, setWallPreview] = useState<boolean>(false);
  const [copiedKind, setCopiedKind] = useState<"svg" | "css" | null>(null);
  const [hoveredTileId, setHoveredTileId] = useState<string | null>(null);
  const [focusedTileId, setFocusedTileId] = useState<string | null>(null);
  const [pointerMap, setPointerMap] = useState<
    Record<string, { x: number; y: number } | null>
  >({});

  const activeTransitionRef = useRef<ViewTransitionHandle | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    for (const item of items) {
      if (item.category) seen.add(item.category);
    }
    return ["All", ...Array.from(seen)];
  }, [items]);

  const filteredItems = useMemo(
    () => filterAndOrderTiles(items, activeCategory, searchQuery),
    [items, activeCategory, searchQuery]
  );

  const selectedItem = useMemo(() => {
    if (!selectedId) return filteredItems[0] ?? items[0] ?? null;
    return (
      items.find((item) => item.id === selectedId) ??
      filteredItems[0] ??
      items[0] ??
      null
    );
  }, [selectedId, filteredItems, items]);

  const runViewTransition = useCallback(
    (commitState: () => void) => {
      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const doc =
        typeof document !== "undefined"
          ? (document as DocumentWithViewTransition)
          : null;

      if (
        !enableViewTransitions ||
        reducedMotion ||
        !doc ||
        typeof doc.startViewTransition !== "function"
      ) {
        commitState();
        return;
      }

      try {
        activeTransitionRef.current?.skipTransition?.();
        const transition = doc.startViewTransition(() => {
          flushSync(() => {
            commitState();
          });
        });
        activeTransitionRef.current = transition;
        transition.finished?.finally(() => {
          if (activeTransitionRef.current === transition) {
            activeTransitionRef.current = null;
          }
        });
      } catch {
        commitState();
      }
    },
    [enableViewTransitions]
  );

  const updateSelectionAndMode = useCallback(
    (nextId: string | null, nextMode: MosaicLayoutMode) => {
      runViewTransition(() => {
        if (controlledSelectedId === undefined) {
          setInternalSelectedId(nextId);
        }
        if (controlledLayoutMode === undefined) {
          setInternalLayout(nextMode);
        }
        const matched = nextId
          ? items.find((item) => item.id === nextId) ?? null
          : null;
        onSelectItem?.(matched);
        onLayoutModeChange?.(nextMode);
      });
    },
    [
      runViewTransition,
      controlledSelectedId,
      controlledLayoutMode,
      items,
      onSelectItem,
      onLayoutModeChange,
    ]
  );

  const handleSelectTile = useCallback(
    (item: AzulejoTileItem) => {
      setCopiedKind(null);
      updateSelectionAndMode(item.id, "spotlight");
    },
    [updateSelectionAndMode]
  );

  const handleCloseSpotlight = useCallback(() => {
    setCopiedKind(null);
    updateSelectionAndMode(null, "grid");
  }, [updateSelectionAndMode]);

  const handleStepTile = useCallback(
    (direction: 1 | -1) => {
      const pool = filteredItems.length > 0 ? filteredItems : items;
      const nextId = stepSelectedTileId(pool, selectedItem?.id ?? null, direction);
      if (nextId) {
        setCopiedKind(null);
        updateSelectionAndMode(nextId, "spotlight");
      }
    },
    [filteredItems, items, selectedItem?.id, updateSelectionAndMode]
  );

  const handleRotateTile = useCallback(
    (id: string) => {
      setRotations((prev) => {
        const nextRot = nextTileRotation(prev[id] ?? 0);
        onRotateTile?.(id, nextRot);
        return { ...prev, [id]: nextRot };
      });
    },
    [onRotateTile]
  );

  const handleRemixTiles = useCallback(() => {
    runViewTransition(() => {
      setRotations((prev) => {
        const next: Record<string, TileRotation> = { ...prev };
        filteredItems.forEach((item, idx) => {
          if (item.motif === "hexstar" && !hexstarRotatePerTile) {
            return;
          }
          const current = next[item.id] ?? 0;
          const stepOffset = idx % 2 === 0 ? 90 : 180;
          next[item.id] = normalizeTileRotation(current + stepOffset);
        });
        return next;
      });
    });
  }, [filteredItems, hexstarRotatePerTile, runViewTransition]);

  const handlePaletteSelect = useCallback(
    (paletteId: AzulejoPaletteId) => {
      runViewTransition(() => {
        setInternalPaletteId(paletteId);
        onPaletteChange?.(paletteId);
      });
    },
    [onPaletteChange, runViewTransition]
  );

  const handleCategoryChange = useCallback(
    (cat: string) => {
      runViewTransition(() => {
        setActiveCategory(cat);
      });
    },
    [runViewTransition]
  );

  const handleCopy = useCallback(
    async (kind: "svg" | "css") => {
      if (!selectedItem) return;
      const rot = rotations[selectedItem.id] ?? 0;
      const payload =
        kind === "svg"
          ? buildAzulejoTileSvgMarkup(selectedItem.motif, activePalette, rot, 160)
          : buildAzulejoCssBackgroundSnippet(
              selectedItem.motif,
              activePalette,
              rot,
              120
            );

      try {
        if (navigator?.clipboard?.writeText) {
          await navigator.clipboard.writeText(payload);
        }
      } catch {
        // Clipboard permission unavailable in sandboxed context; keep feedback predictable
      }

      setCopiedKind(kind);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKind(null);
      }, 2000);
    },
    [selectedItem, rotations, activePalette]
  );

  useEffect(() => {
    if (layoutMode !== "spotlight") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        handleCloseSpotlight();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleStepTile(isRTL ? -1 : 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleStepTile(isRTL ? 1 : -1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [layoutMode, handleCloseSpotlight, handleStepTile, isRTL]);

  const getTileVtName = useCallback(
    (id: string) =>
      enableViewTransitions
        ? sanitizeViewTransitionName(`azulejo-${reactInstanceId}-${id}`)
        : undefined,
    [enableViewTransitions, reactInstanceId]
  );

  const gridColsClass =
    columns === 1
      ? "grid-cols-1"
      : columns === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : columns === 3
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";

  const handleTilePointerMove = (
    id: string,
    e: React.PointerEvent<HTMLElement>
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPointerMap((prev) => ({
      ...prev,
      [id]: { x: e.clientX - rect.left, y: e.clientY - rect.top },
    }));
  };

  const isTileActive = (id: string) =>
    hoveredTileId === id || (pixelTriggerOnFocus && focusedTileId === id);

  return (
    <section
      data-testid="azulejo-view-mosaic-root"
      dir={isRTL ? "rtl" : "ltr"}
      className={`w-full rounded-xl border border-[#242424] bg-[#0a0a0a] p-4 sm:p-5 text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] ${className}`}
    >
      <style>{`
        ::view-transition-old(*),
        ::view-transition-new(*) {
          animation-duration: 320ms;
          animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
        }
        @media (prefers-reduced-motion: reduce) {
          ::view-transition-group(*),
          ::view-transition-old(*),
          ::view-transition-new(*) {
            animation: none !important;
          }
        }
      `}</style>

      {/* Modern Toolbar */}
      {showToolbar && (
        <div className="mb-5 flex flex-col gap-3 border-b border-[#1c1c1c] pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Category segmented pills */}
            <div
              role="group"
              aria-label="Motif categories"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#222222] bg-[#111111] p-1"
            >
              {categories.map((cat) => {
                const isActive = activeCategory === cat;
                const displayLabel =
                  cat === "All" ? mergedLabels.allCategories : cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleCategoryChange(cat)}
                    className={`min-h-[30px] rounded-md px-2.5 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] ${
                      isActive
                        ? "bg-[#00a2fa] font-bold text-white shadow-sm"
                        : "font-medium text-white/65 hover:bg-[#1b1b1b] hover:text-white"
                    }`}
                  >
                    {displayLabel}
                  </button>
                );
              })}
            </div>

            {/* Layout mode + Remix */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Layout view"
                className="inline-flex rounded-lg border border-[#222222] bg-[#111111] p-1"
              >
                <button
                  type="button"
                  aria-pressed={layoutMode === "grid"}
                  onClick={() => updateSelectionAndMode(null, "grid")}
                  className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] ${
                    layoutMode === "grid"
                      ? "bg-[#202020] font-semibold text-white"
                      : "font-medium text-white/60 hover:text-white"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{mergedLabels.gridMode}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={layoutMode === "spotlight"}
                  onClick={() =>
                    updateSelectionAndMode(
                      selectedItem?.id ?? filteredItems[0]?.id ?? null,
                      "spotlight"
                    )
                  }
                  className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] ${
                    layoutMode === "spotlight"
                      ? "bg-[#202020] font-semibold text-white"
                      : "font-medium text-white/60 hover:text-white"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{mergedLabels.spotlightMode}</span>
                </button>
              </div>

              {allowTileRotation && (
                <button
                  type="button"
                  onClick={handleRemixTiles}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#242424] bg-[#141414] px-3 py-1.5 text-xs font-medium text-white/90 transition-colors hover:border-[#343434] hover:bg-[#1e1e1e] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
                >
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{mergedLabels.remixTiles}</span>
                </button>
              )}
            </div>
          </div>

          {/* Second toolbar row: Palette swatches + Search */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div
              role="group"
              aria-label="Ceramic glaze palettes"
              className="flex flex-wrap items-center gap-1.5"
            >
              <span className="inline-flex items-center pe-1 text-xs text-white/45">
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              {(Object.keys(AZULEJO_PALETTES) as AzulejoPaletteId[]).map(
                (pid) => {
                  const pal = AZULEJO_PALETTES[pid];
                  const isCurrent = activePalette.id === pal.id;
                  return (
                    <button
                      key={pid}
                      type="button"
                      aria-pressed={isCurrent}
                      aria-label={pal.label}
                      onClick={() => handlePaletteSelect(pid)}
                      className={`inline-flex min-h-[32px] items-center gap-2 rounded-lg border px-2.5 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] ${
                        isCurrent
                          ? "border-[#383838] bg-[#1c1c1c] font-semibold text-white"
                          : "border-[#222222] bg-[#111111] font-medium text-white/65 hover:border-[#323232] hover:bg-[#181818] hover:text-white"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-3 w-3 overflow-hidden rounded-full border border-white/20"
                      >
                        <span
                          className="h-full w-1/2"
                          style={{ backgroundColor: pal.primary }}
                        />
                        <span
                          className="h-full w-1/2"
                          style={{ backgroundColor: pal.accent }}
                        />
                      </span>
                      <span>{pal.label}</span>
                    </button>
                  );
                }
              )}
            </div>

            <div className="relative min-w-[200px] flex-1 sm:max-w-[250px]">
              <Search
                aria-hidden="true"
                className={`pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/45 ${
                  isRTL ? "right-3" : "left-3"
                }`}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) =>
                  runViewTransition(() => setSearchQuery(e.target.value))
                }
                aria-label={mergedLabels.searchPlaceholder}
                placeholder={mergedLabels.searchPlaceholder}
                className={`h-[34px] w-full rounded-lg border border-[#242424] bg-[#111111] text-xs text-foreground placeholder:text-white/45 transition-colors focus:border-[#383838] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] ${
                  isRTL ? "pr-8 pl-3" : "pl-8 pr-3"
                }`}
              />
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {filteredItems.length === 0 ? (
        <div
          data-testid="azulejo-empty-state"
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[#262626] bg-[#0e0e0e] px-6 py-14 text-center"
        >
          <p className="text-sm font-semibold text-foreground">
            {mergedLabels.emptyTitle}
          </p>
          <p className="max-w-md text-xs text-white/60">
            {mergedLabels.emptyDescription}
          </p>
          <button
            type="button"
            onClick={() =>
              runViewTransition(() => {
                setActiveCategory("All");
                setSearchQuery("");
              })
            }
            className="mt-1 min-h-[36px] rounded-lg border border-[#2c2c2c] bg-[#181818] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:border-[#3e3e3e] hover:bg-[#222222] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
          >
            {mergedLabels.resetFilters}
          </button>
        </div>
      ) : layoutMode === "spotlight" && selectedItem ? (
        /* Spotlight Inspector View */
        <div data-testid="azulejo-spotlight-view" className="space-y-4">
          <div className="grid grid-cols-1 gap-6 rounded-xl border border-[#222222] bg-[#0e0e0e] p-4 sm:p-5 lg:grid-cols-[minmax(0,320px)_1fr]">
            {/* Expanded morphing tile plate */}
            <div className="flex flex-col gap-3">
              <div
                onPointerMove={(e) => handleTilePointerMove(selectedItem.id, e)}
                onMouseEnter={() => setHoveredTileId(selectedItem.id)}
                onMouseLeave={() => setHoveredTileId(null)}
                className="relative aspect-square w-full overflow-hidden border transition-colors duration-500"
                style={{
                  borderRadius: tileRadius,
                  borderColor:
                    enableCardAura && hoveredTileId === selectedItem.id
                      ? activePalette.accent
                      : activePalette.grout,
                  backgroundColor: activePalette.base,
                  viewTransitionName: getTileVtName(selectedItem.id),
                  boxShadow:
                    "0 18px 38px -16px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.45)",
                }}
              >
                <AzulejoTileArt
                  motif={selectedItem.motif}
                  palette={activePalette}
                  rotation={rotations[selectedItem.id] ?? 0}
                  wallMode={wallPreview}
                  hexstarRotatePerTile={hexstarRotatePerTile}
                  alternateWallColors={alternateWallColors}
                />
                {showPixelShimmer && (
                  <PixelShimmerCanvas
                    active={hoveredTileId === selectedItem.id}
                    colors={effectiveShimmerColors}
                    gap={pixelGap}
                    speed={pixelSpeed}
                    originMode={pixelOrigin}
                    pointerPos={pointerMap[selectedItem.id] ?? null}
                    seed={101}
                  />
                )}
                {enableCardAura && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                    style={{
                      opacity: hoveredTileId === selectedItem.id ? 0.25 : 0,
                      background: `radial-gradient(circle, ${activePalette.accent}, transparent 68%)`,
                    }}
                  />
                )}
                {/* Crisp kiln-fired porcelain sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 36%, transparent 60%, rgba(10,36,88,0.1) 100%)",
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
                  }}
                />
              </div>

              {/* Single vs 2x2 Wall preview toggle */}
              <div className="flex items-center justify-between gap-2">
                <div
                  role="group"
                  aria-label="Preview tiling mode"
                  className="inline-flex rounded-lg border border-[#222222] bg-[#141414] p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={!wallPreview}
                    onClick={() => setWallPreview(false)}
                    className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition-colors ${
                      !wallPreview
                        ? "bg-[#222222] font-semibold text-white"
                        : "font-medium text-white/60 hover:text-white"
                    }`}
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{mergedLabels.singlePreview}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={wallPreview}
                    onClick={() => setWallPreview(true)}
                    className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition-colors ${
                      wallPreview
                        ? "bg-[#222222] font-semibold text-white"
                        : "font-medium text-white/60 hover:text-white"
                    }`}
                  >
                    <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{mergedLabels.wallPreview}</span>
                  </button>
                </div>

                <span className="font-mono text-xs tabular-nums text-white/55">
                  {rotations[selectedItem.id] ?? 0}°
                </span>
              </div>
            </div>

            {/* Metadata & Actions */}
            <div className="flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-white/60">
                      <span className="rounded-md border border-[#2a2a2a] bg-[#161616] px-2 py-0.5 text-[11px] font-medium text-white/90">
                        {selectedItem.category}
                      </span>
                      {selectedItem.origin && <span>{selectedItem.origin}</span>}
                      {selectedItem.glazeFinish && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{selectedItem.glazeFinish}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                      {selectedItem.title}
                    </h3>
                    {selectedItem.subtitle && (
                      <p className="text-sm text-white/65">
                        {selectedItem.subtitle}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleCloseSpotlight}
                    aria-label={mergedLabels.closeInspector}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#262626] bg-[#141414] px-3 py-1.5 text-xs font-medium text-white/90 transition-colors hover:border-[#363636] hover:bg-[#1e1e1e] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{mergedLabels.closeInspector}</span>
                  </button>
                </div>

                {selectedItem.description && (
                  <p className="max-w-2xl text-sm leading-relaxed text-white/80">
                    {selectedItem.description}
                  </p>
                )}

                {selectedItem.tags && selectedItem.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedItem.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-[#222222] bg-[#141414] px-2 py-0.5 font-mono text-[11px] text-white/60"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Action bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1e1e1e] pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  {allowTileRotation && (
                    <button
                      type="button"
                      onClick={() => handleRotateTile(selectedItem.id)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#262626] bg-[#141414] px-3 py-1.5 text-xs font-medium text-white/90 transition-colors hover:border-[#363636] hover:bg-[#1e1e1e] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
                    >
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{mergedLabels.rotateTile}</span>
                    </button>
                  )}

                  {allowSvgExport && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCopy("svg")}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#262626] bg-[#141414] px-3 py-1.5 text-xs font-medium text-white/90 transition-colors hover:border-[#363636] hover:bg-[#1e1e1e] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
                      >
                        {copiedKind === "svg" ? (
                          <Check className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {copiedKind === "svg"
                            ? mergedLabels.copied
                            : mergedLabels.copySvg}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopy("css")}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#262626] bg-[#141414] px-3 py-1.5 text-xs font-medium text-white/90 transition-colors hover:border-[#363636] hover:bg-[#1e1e1e] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
                      >
                        {copiedKind === "css" ? (
                          <Check className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {copiedKind === "css"
                            ? mergedLabels.copied
                            : mergedLabels.copyCss}
                        </span>
                      </button>
                    </>
                  )}
                </div>

                {/* Prev / Next Navigation */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={mergedLabels.previousTile}
                    onClick={() => handleStepTile(-1)}
                    className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-lg border border-[#262626] bg-[#141414] text-white/90 transition-colors hover:border-[#363636] hover:bg-[#1e1e1e] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
                  >
                    {isRTL ? (
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={mergedLabels.nextTile}
                    onClick={() => handleStepTile(1)}
                    className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-lg border border-[#262626] bg-[#141414] text-white/90 transition-colors hover:border-[#363636] hover:bg-[#1e1e1e] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
                  >
                    {isRTL ? (
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Thumbnail strip for quick View Transition switching */}
          <div
            role="list"
            aria-label="Tile strip"
            className="grid grid-cols-5 gap-2.5 sm:grid-cols-7"
          >
            {filteredItems.map((item) => {
              const isSelected = item.id === selectedItem.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`${mergedLabels.inspectTilePrefix} ${item.title}`}
                  aria-current={isSelected ? "true" : undefined}
                  onClick={() => handleSelectTile(item)}
                  className={`group relative aspect-square overflow-hidden rounded-lg border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] ${
                    isSelected
                      ? "border-[#00a2fa] ring-2 ring-[#00a2fa]/35"
                      : "border-[#242424] opacity-75 hover:opacity-100"
                  }`}
                  style={{
                    backgroundColor: activePalette.base,
                    viewTransitionName: isSelected
                      ? undefined
                      : getTileVtName(item.id),
                  }}
                >
                  <AzulejoTileArt
                    motif={item.motif}
                    palette={activePalette}
                    rotation={rotations[item.id] ?? 0}
                  />
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Mosaic Grid View */
        <div
          data-testid="azulejo-grid-view"
          className={`grid ${gridColsClass}`}
          style={{ gap: `${Math.max(4, groutGap)}px` }}
        >
          {filteredItems.map((item, idx) => {
            const tileRotation = rotations[item.id] ?? 0;
            const active = isTileActive(item.id);
            const tilePalette =
              alternateWallColors && idx % 2 === 1
                ? swappedPalette
                : activePalette;

            return (
              <article
                key={item.id}
                onPointerMove={(e) => handleTilePointerMove(item.id, e)}
                onMouseEnter={() => setHoveredTileId(item.id)}
                onMouseLeave={() => setHoveredTileId(null)}
                className="group relative flex flex-col overflow-hidden border bg-[#101010] transition-[border-color] duration-500"
                style={{
                  borderRadius: tileRadius,
                  borderColor:
                    enableCardAura && active
                      ? tilePalette.accent
                      : "#222222",
                }}
              >
                {/* Primary click target (native button, never nested) */}
                <button
                  type="button"
                  onClick={() => handleSelectTile(item)}
                  onFocus={() => setFocusedTileId(item.id)}
                  onBlur={() =>
                    setFocusedTileId((prev) => (prev === item.id ? null : prev))
                  }
                  aria-label={`${mergedLabels.inspectTilePrefix} ${item.title}`}
                  className="flex flex-1 flex-col text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[hsl(var(--ring))]"
                >
                  <div
                    className={`relative aspect-square w-full overflow-hidden ${
                      showTileMeta ? "border-b" : ""
                    }`}
                    style={{
                      backgroundColor: tilePalette.base,
                      borderColor: tilePalette.grout,
                      viewTransitionName: getTileVtName(item.id),
                    }}
                  >
                    <div
                      className="h-full w-full transition-transform duration-300 ease-out"
                      style={{
                        transform:
                          enableCardAura && active ? "scale(1.05)" : "scale(1)",
                      }}
                    >
                      <AzulejoTileArt
                        motif={item.motif}
                        palette={tilePalette}
                        rotation={tileRotation}
                      />
                    </div>

                    {showPixelShimmer && (
                      <PixelShimmerCanvas
                        active={active}
                        colors={effectiveShimmerColors}
                        gap={pixelGap}
                        speed={pixelSpeed}
                        originMode={pixelOrigin}
                        pointerPos={pointerMap[item.id] ?? null}
                        seed={17 + idx * 11}
                      />
                    )}

                    {/* Optional <pixel-canvas> corner vignette & radial spotlight aura */}
                    {enableCardAura && (
                      <>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 transition-opacity duration-700"
                          style={{
                            opacity: active ? 0 : 0.45,
                            background:
                              "radial-gradient(circle at bottom left, transparent 52%, rgba(9, 9, 11, 0.42))",
                          }}
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 transition-opacity duration-700"
                          style={{
                            opacity: active ? 0.3 : 0,
                            background: `radial-gradient(circle, ${tilePalette.accent}, transparent 65%)`,
                          }}
                        />
                      </>
                    )}

                    {/* Clean porcelain tin-glaze sheen */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                      style={{
                        opacity: active ? 0.95 : 0.72,
                        background:
                          "linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 36%, transparent 60%, rgba(10,36,88,0.1) 100%)",
                        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
                      }}
                    />
                  </div>

                  {showTileMeta && (
                    <div className="flex flex-col gap-1 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/50">
                          {item.category}
                        </span>
                        <span className="font-mono text-[10px] tabular-nums text-white/45">
                          {tileRotation}°
                        </span>
                      </div>
                      <h3 className="line-clamp-1 text-sm font-semibold text-white">
                        {item.title}
                      </h3>
                      {item.subtitle && (
                        <p className="line-clamp-1 text-xs text-white/55">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  )}
                </button>

                {/* Sibling quick-rotate button */}
                {allowTileRotation && (
                  <button
                    type="button"
                    aria-label={`${mergedLabels.rotateTile} — ${item.title}`}
                    onClick={() => handleRotateTile(item.id)}
                    className={`absolute top-2.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-black/60 text-white backdrop-blur-md transition-all hover:bg-black/85 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] sm:opacity-0 sm:group-hover:opacity-100 before:absolute before:-inset-1.5 before:content-[''] ${
                      isRTL ? "left-2.5" : "right-2.5"
                    }`}
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default AzulejoViewMosaic;