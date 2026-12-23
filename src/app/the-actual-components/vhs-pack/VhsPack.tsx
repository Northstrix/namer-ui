"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import {
  VHS_EFFECT_DEFINITIONS,
  type VhsEffectKey,
  type VhsEnabledMap,
  type VhsValuesMap,
  computeChessboardLayout,
  computeImageFitScale,
  createDefaultEnabledEffects,
  createDefaultVhsValues,
  detectSoftwareWebGL,
  getUniformName,
  hexToRgbArray,
  sortActiveEffectDefinitions,
} from "./vhsPackUtils";
import {
  VHS_BASE_STAGE_FRAGMENT,
  VHS_PASSTHROUGH_FRAGMENT,
  VHS_VERTEX_SHADER,
  buildVhsFragmentShader,
} from "./vhsPackShaders";
import { cn } from "@/lib/utils";

export interface VhsPackHandle {
  capturePng: () => string | null;
}

export interface VhsPackProps {
  /** Image source URL, local asset path, or data/blob URL */
  src?: string;
  /** Accessible description of the rendered stage */
  alt?: string;
  /** How the image fits inside the WebGL frame */
  fit?: "cover" | "contain";
  /** Map enabling or disabling any of the 12 post-processing passes */
  enabledEffects?: Partial<VhsEnabledMap>;
  /** Per-effect uniform overrides */
  values?: Partial<Record<VhsEffectKey, Record<string, number | string>>>;
  /** Freeze the shader clock at `manualTime` */
  frozen?: boolean;
  /** Manual shader clock timestamp in seconds when `frozen` is true */
  manualTime?: number;
  /** Render the calibrated pixel chessboard instead of the image texture */
  useCalibrationFallback?: boolean;
  /** Respect OS reduced-motion preference by holding animation static */
  pauseWhenReducedMotion?: boolean;
  /** CSS aspect ratio (e.g., "16 / 10" or "auto" to fill parent container) */
  aspectRatio?: string;
  /** Outer corner radius */
  borderRadius?: string;
  /** Custom outer border color */
  borderColor?: string;
  /** Surface fallback background color */
  backgroundColor?: string;
  /** Drag-and-drop image handler when wired to a host studio */
  onDropImageFile?: (file: File) => void;
  /** Callback invoked if WebGL context initialization fails */
  onUnsupported?: () => void;
  /** Callback invoked once after the first WebGL frame or fallback renders */
  onReady?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

const DEFAULT_ENABLED = createDefaultEnabledEffects();
const DEFAULT_VALUES = createDefaultVhsValues();

const VhsPack = forwardRef<VhsPackHandle, VhsPackProps>(function VhsPack(
  {
    src = "/assets/aistudio/landscape.jpg",
    alt = "VHS Pack analog broadcast post-processing stage",
    fit = "cover",
    enabledEffects,
    values,
    frozen = false,
    manualTime = 2.4,
    useCalibrationFallback = false,
    pauseWhenReducedMotion = true,
    aspectRatio = "16 / 10",
    borderRadius = "14px",
    borderColor,
    backgroundColor = "#070707",
    onDropImageFile,
    onUnsupported,
    onReady,
    className,
    style,
  },
  ref
) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [webglUnsupported, setWebglUnsupported] = useState(false);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const mergedEnabled = useMemo<VhsEnabledMap>(() => {
    const out = { ...DEFAULT_ENABLED };
    if (enabledEffects) {
      for (const def of VHS_EFFECT_DEFINITIONS) {
        if (enabledEffects[def.key] !== undefined) {
          out[def.key] = Boolean(enabledEffects[def.key]);
        }
      }
    }
    return out;
  }, [enabledEffects]);

  const mergedValues = useMemo<VhsValuesMap>(() => {
    const out = {} as VhsValuesMap;
    for (const def of VHS_EFFECT_DEFINITIONS) {
      out[def.key] = {
        ...DEFAULT_VALUES[def.key],
        ...(values?.[def.key] ?? {}),
      };
    }
    return out;
  }, [values]);

  useImperativeHandle(
    ref,
    () => ({
      capturePng: () => {
        const canvas = canvasRef.current;
        if (!canvas) return null;
        try {
          return canvas.toDataURL("image/png");
        } catch {
          return null;
        }
      },
    }),
    []
  );

  useEffect(() => {
    if (!src || useCalibrationFallback) {
      setLoadedImage(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    if (!src.startsWith("data:") && !src.startsWith("blob:") && !src.startsWith("/")) {
      img.crossOrigin = "anonymous";
    }
    img.decoding = "async";
    img.onload = () => {
      if (!cancelled) {
        setLoadedImage(img);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setLoadedImage(null);
      }
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src, useCalibrationFallback]);

  const liveRef = useRef({
    loadedImage,
    fit,
    mergedEnabled,
    mergedValues,
    frozen,
    manualTime,
    useCalibrationFallback,
    pauseWhenReducedMotion,
    renderEpoch: 0,
  });

  liveRef.current = {
    loadedImage,
    fit,
    mergedEnabled,
    mergedValues,
    frozen,
    manualTime,
    useCalibrationFallback,
    pauseWhenReducedMotion,
    renderEpoch: liveRef.current.renderEpoch + 1,
  };

  const renderNowRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    renderNowRef.current?.();
  }, [loadedImage, fit, mergedEnabled, mergedValues, frozen, manualTime, useCalibrationFallback]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: true,
        premultipliedAlpha: false,
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglUnsupported(true);
      onUnsupported?.();
      onReadyRef.current?.();
      return;
    }

    const glContext = renderer.getContext();
    const isSoftwareGl = detectSoftwareWebGL(glContext);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geometry = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geometry);
    scene.add(mesh);

    const flatOpts = {
      transparent: true,
      blending: THREE.NoBlending,
      depthTest: false,
      depthWrite: false,
    };

    const nobodyTex = new THREE.DataTexture(
      new Uint8Array([0, 0, 0, 0]),
      1,
      1,
      THREE.RGBAFormat
    );
    nobodyTex.needsUpdate = true;

    const toVec3 = (hex: string) => {
      const [r, g, b] = hexToRgbArray(hex);
      return new THREE.Vector3(r, g, b);
    };

    const baseMat = new THREE.ShaderMaterial({
      ...flatOpts,
      vertexShader: VHS_VERTEX_SHADER,
      fragmentShader: VHS_BASE_STAGE_FRAGMENT,
      uniforms: {
        uTex: { value: nobodyTex },
        uHasImg: { value: 0 },
        uScale: { value: new THREE.Vector2(1, 1) },
        uRes: { value: new THREE.Vector2(1, 1) },
        uSq: { value: 1 },
        uPat: { value: 1 },
        uDark: { value: toVec3("#262626") },
        uLight: { value: toVec3("#d9d9d9") },
      },
    });

    const passMat = new THREE.ShaderMaterial({
      ...flatOpts,
      vertexShader: VHS_VERTEX_SHADER,
      fragmentShader: VHS_PASSTHROUGH_FRAGMENT,
      uniforms: {
        tSrc: { value: null },
      },
    });

    const mats = {} as Partial<Record<VhsEffectKey, THREE.ShaderMaterial>>;
    const getOrCreateEffectMat = (
      def: (typeof VHS_EFFECT_DEFINITIONS)[number]
    ): THREE.ShaderMaterial => {
      const existing = mats[def.key];
      if (existing) return existing;

      const uniforms: Record<string, THREE.IUniform> = {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(1, 1) },
        iChannel0: { value: null },
        uShapeMask: { value: null },
        uCanvasBgColor: { value: new THREE.Vector3(0, 0, 0) },
        [`u${def.prefix}WholeCanvas`]: { value: 1 },
      };

      for (const ctrl of def.controls) {
        const uName = getUniformName(def.prefix, ctrl.k);
        if (ctrl.t === "color") {
          const [r, g, b] = hexToRgbArray(String(ctrl.d));
          uniforms[uName] = { value: new THREE.Vector3(r, g, b) };
        } else {
          uniforms[uName] = { value: Number(ctrl.d) };
        }
      }

      const mat = new THREE.ShaderMaterial({
        ...flatOpts,
        vertexShader: VHS_VERTEX_SHADER,
        fragmentShader: buildVhsFragmentShader(def.key),
        uniforms,
      });
      mats[def.key] = mat;
      return mat;
    };

    const rtOpts: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      generateMipmaps: false,
    };

    let rtA: THREE.WebGLRenderTarget | null = null;
    let rtB: THREE.WebGLRenderTarget | null = null;
    let tex: THREE.Texture | null = null;
    let texFor: HTMLImageElement | null = null;
    let curW = 0;
    let curH = 0;
    let areaW = 0;
    let areaH = 0;
    let chessLay = computeChessboardLayout(320, 200);
    let dead = false;
    let inView = true;
    let rafId = 0;
    let timerId = 0;
    let lastRenderedEpoch = -1;
    let lastSizeSig = "";
    let hasSignaledReady = false;
    const startTimeMs = performance.now();

    const reducedMotion =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

    const drawFrame = (forceStatic = false) => {
      if (dead) return;
      const cfg = liveRef.current;
      const aw = stage.clientWidth;
      const ah = stage.clientHeight;
      if (aw < 2 || ah < 2) return;

      const dpr = isSoftwareGl
        ? Math.min(1, 680 / Math.max(aw, 1))
        : Math.min(window.devicePixelRatio || 1, 2);
      if (aw !== areaW || ah !== areaH) {
        areaW = aw;
        areaH = ah;
        chessLay = computeChessboardLayout(aw, ah);
      }

      const showImage = Boolean(cfg.loadedImage && !cfg.useCalibrationFallback);
      const sqDev = Math.max(1, Math.floor(chessLay.s * dpr + 1e-6));
      const w = showImage
        ? Math.max(1, Math.floor(aw * dpr))
        : Math.max(1, chessLay.cols * sqDev);
      const h = Math.max(1, Math.floor(ah * dpr));

      const sizeSig = `${w}x${h}:${showImage ? "img" : "cal"}`;
      const sizeChanged = sizeSig !== lastSizeSig;
      if (sizeChanged) {
        lastSizeSig = sizeSig;
        curW = w;
        curH = h;
        const cssW = showImage ? `${aw}px` : `${w / dpr}px`;
        const leftOffset = showImage
          ? "0px"
          : `${Math.max(0, Math.floor(((aw - w / dpr) * dpr) / 2) / dpr)}px`;
        canvas.style.width = cssW;
        canvas.style.height = "100%";
        canvas.style.left = leftOffset;

        renderer.setSize(w, h, false);
        rtA?.dispose();
        rtB?.dispose();
        rtA = new THREE.WebGLRenderTarget(w, h, rtOpts);
        rtB = new THREE.WebGLRenderTarget(w, h, rtOpts);
      }

      const staticHold =
        cfg.frozen || (cfg.pauseWhenReducedMotion && reducedMotion);
      if (
        !forceStatic &&
        staticHold &&
        !sizeChanged &&
        lastRenderedEpoch === cfg.renderEpoch
      ) {
        return;
      }
      lastRenderedEpoch = cfg.renderEpoch;

      const img = showImage ? cfg.loadedImage : null;
      if (img && texFor !== img) {
        tex?.dispose();
        tex = new THREE.Texture(img);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        texFor = img;
      }
      if (!img) {
        texFor = null;
      }

      const bu = baseMat.uniforms;
      bu.uHasImg.value = img ? 1 : 0;
      bu.uTex.value = img ? tex : nobodyTex;
      if (img) {
        const [sx, sy] = computeImageFitScale(
          curW,
          curH,
          img.naturalWidth || img.width || 1,
          img.naturalHeight || img.height || 1,
          cfg.fit
        );
        bu.uScale.value.set(sx, sy);
      } else {
        bu.uScale.value.set(1, 1);
      }
      bu.uRes.value.set(curW, curH);
      bu.uSq.value = sqDev;
      bu.uPat.value = 1;

      if (!rtA || !rtB) return;

      mesh.material = baseMat;
      renderer.setRenderTarget(rtA);
      renderer.clear();
      renderer.render(scene, cam);

      const activeCards = sortActiveEffectDefinitions(cfg.mergedEnabled);
      if (activeCards.length === 0) {
        passMat.uniforms.tSrc.value = rtA.texture;
        mesh.material = passMat;
        renderer.setRenderTarget(null);
        renderer.clear();
        renderer.render(scene, cam);
        if (!hasSignaledReady) {
          hasSignaledReady = true;
          onReadyRef.current?.();
        }
        return;
      }

      const curTime = staticHold
        ? cfg.manualTime
        : (performance.now() - startTimeMs) / 1000;

      let readRt = rtA;
      let writeRt = rtB;

      for (let i = 0; i < activeCards.length; i++) {
        const def = activeCards[i];
        const mat = getOrCreateEffectMat(def);
        const u = mat.uniforms;
        u.uTime.value = curTime;
        u.uResolution.value.set(curW, curH);
        u.iChannel0.value = readRt.texture;
        u.uShapeMask.value = readRt.texture;
        u.uCanvasBgColor.value.set(0, 0, 0);

        const cardVals = cfg.mergedValues[def.key] || {};
        for (const ctrl of def.controls) {
          const uniform = u[getUniformName(def.prefix, ctrl.k)];
          if (!uniform) continue;
          const rawVal = cardVals[ctrl.k] !== undefined ? cardVals[ctrl.k] : ctrl.d;
          if (ctrl.t === "color") {
            const [r, g, b] = hexToRgbArray(String(rawVal));
            (uniform.value as THREE.Vector3).set(r, g, b);
          } else {
            uniform.value = Number(rawVal);
          }
        }

        mesh.material = mat;
        const isLast = i === activeCards.length - 1;
        renderer.setRenderTarget(isLast ? null : writeRt);
        renderer.clear();
        renderer.render(scene, cam);

        if (!isLast) {
          const tmp = readRt;
          readRt = writeRt;
          writeRt = tmp;
        }
      }

      if (!hasSignaledReady) {
        hasSignaledReady = true;
        onReadyRef.current?.();
      }
    };

    const scheduleNext = () => {
      if (dead) return;
      const cfg = liveRef.current;
      const staticHold =
        cfg.frozen || (cfg.pauseWhenReducedMotion && reducedMotion);
      if (!inView || staticHold) return;

      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          if (dead) return;
          drawFrame();
          scheduleNext();
        }, 240);
      } else {
        rafId = window.requestAnimationFrame(() => {
          if (dead) return;
          drawFrame();
          scheduleNext();
        });
      }
    };

    renderNowRef.current = () => {
      drawFrame(true);
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      scheduleNext();
    };

    const ro = new ResizeObserver(() => {
      drawFrame(true);
    });
    ro.observe(stage);

    const io = new IntersectionObserver(
      (entries) => {
        const nextVisible = entries[0]?.isIntersecting ?? true;
        if (nextVisible !== inView) {
          inView = nextVisible;
          if (inView) {
            drawFrame(true);
            window.cancelAnimationFrame(rafId);
            window.clearTimeout(timerId);
            scheduleNext();
          } else {
            window.cancelAnimationFrame(rafId);
            window.clearTimeout(timerId);
          }
        }
      },
      { threshold: 0.02 }
    );
    io.observe(stage);

    drawFrame(true);
    scheduleNext();

    return () => {
      dead = true;
      renderNowRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
      io.disconnect();
      rtA?.dispose();
      rtB?.dispose();
      tex?.dispose();
      nobodyTex.dispose();
      geometry.dispose();
      baseMat.dispose();
      passMat.dispose();
      Object.values(mats).forEach((m) => m?.dispose());
      renderer.dispose();
    };
  }, [onUnsupported]);

  const activePassCount = useMemo(
    () => sortActiveEffectDefinitions(mergedEnabled).length,
    [mergedEnabled]
  );

  return (
    <div
      ref={stageRef}
      data-testid="vhs-pack-stage"
      data-active-passes={activePassCount}
      data-frozen={frozen ? "true" : "false"}
      role="img"
      aria-label={alt}
      onDragOver={(e) => {
        if (!onDropImageFile) return;
        e.preventDefault();
      }}
      onDrop={(e) => {
        if (!onDropImageFile) return;
        e.preventDefault();
        const file = e.dataTransfer?.files?.[0];
        if (file && file.type.startsWith("image/")) {
          onDropImageFile(file);
        }
      }}
      style={{
        aspectRatio: aspectRatio === "auto" ? undefined : aspectRatio,
        borderRadius,
        backgroundColor,
        borderColor,
        ...style,
      }}
      className={cn(
        "relative w-full overflow-hidden border border-white/15 bg-[#070707] select-none",
        className
      )}
    >
      {webglUnsupported ? (
        <img
          src={src}
          alt={alt}
          className={cn(
            "block h-full w-full",
            fit === "contain" ? "object-contain" : "object-cover"
          )}
        />
      ) : (
        <canvas
          ref={canvasRef}
          data-testid="vhs-pack-canvas"
          className="absolute inset-y-0 block h-full"
        />
      )}
    </div>
  );
});

export default VhsPack;
