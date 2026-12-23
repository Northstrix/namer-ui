"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ENPIXELMENT_CELL_FLOATS,
  ENPIXELMENT_CELL_TEX_WIDTH,
  ENPIXELMENT_DEFAULT_PALETTE,
  ENPIXELMENT_MAX_CELLS,
  ENPIXELMENT_RING,
  ENPIXELMENT_UNIFORM_FLOATS,
  HoloSpringTilt,
  MATRIX_PAGES_FRAG,
  MATRIX_PAGES_VERT,
  computeMatrixGridFit,
  computeMatrixSimRows,
  createMatrixFlipSim,
  hexToNormalizedRgba,
  stepHoloSpringTilt,
  writePaletteUniforms,
} from "./matrixPagesShader";
import {
  WONDERLAND_DEFAULT_PIXEL_COLORS,
  createWonderlandPixelField,
  stepWonderlandPixelField,
} from "./wonderlandPixelField";
import type { PixelParticle } from "../pixel-canvas/pixelCanvasUtils";
import { detectSoftwareWebGL } from "../mossy-3d-text/mossy3dGeometry";

export interface WonderlandCardProps {
  imageSrc: string;
  imageAlt?: string;
  /** Vertical character stack (string[]) or horizontal header/footer inscription (string). */
  inscription?: string | string[];
  componentWidth?: string;
  aspectRatio?: string;
  imageHeightPercentage?: number;
  fillParent?: boolean;
  /** Enpixelment Matrix Pages shader parameters */
  cols?: number;
  tileGap?: number;
  tileRadius?: number;
  flipDensity?: number;
  flipRate?: number;
  flipDuration?: number;
  flipHue?: number;
  flipRange?: number;
  flipShadow?: number;
  flipLift?: number;
  simSpeed?: number;
  hoverSpeedMultiplier?: number;
  seed?: number;
  /** Customizable tile color palette (defaults to the 20-color Enpixelment spectrum) */
  palette?: string[];
  /** Ryan Mulligan <pixel-canvas> radial shimmer matrix parameters */
  pixelGap?: number;
  pixelSpeed?: number;
  pixelColors?: string[];
  shimmerOnIdle?: boolean;
  /** Optional die-cut sticker rim, tilt & optical prism glare (glare off by default) */
  enableStickerBorder?: boolean;
  enableGlare?: boolean;
  maxTiltDeg?: number;
  holoIntensity?: number;
  /** Surface styling */
  backgroundColor?: string;
  matrixBackgroundColor?: string;
  idleTileColor?: string;
  borderColor?: string;
  hoverBorderColor?: string;
  borderRadius?: string;
  textColor?: string;
  fontSize?: number;
  /** Optional subtle resting darkening overlay over shader [0..0.75] (default: 0 = never darken shader) */
  shaderDimming?: number;
  onClick?: () => void;
  onHover?: () => void;
  onUnhover?: () => void;
  onRelease?: () => void;
}

const UNIFORM_OFFSET = {
  resolution: 0,
  cols: 4,
  gap: 5,
  radius: 6,
  flipHue: 7,
  flipRange: 8,
  flipShadow: 9,
  flipLift: 10,
  rows: 11,
  cellPx: 12,
  origin: 14,
  palette: 16,
  matrixBgColor: 96,
  idleTileColor: 100,
} as const;

function compileGlShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Unable to allocate WebGL2 shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || "Shader compilation error";
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

const WonderlandCard: React.FC<WonderlandCardProps> = ({
  imageSrc,
  imageAlt = "",
  inscription = ["啟蒙"],
  componentWidth = "340px",
  aspectRatio = "3/4",
  imageHeightPercentage = 76,
  fillParent = false,
  cols = 24,
  tileGap = 0.14,
  tileRadius = 0.18,
  flipDensity = 0.4,
  flipRate = 0.45,
  flipDuration = 0.76,
  flipHue = 0,
  flipRange = 1,
  flipShadow = 0.72,
  flipLift = 0.2,
  simSpeed = 1,
  hoverSpeedMultiplier = 1.7,
  seed = 1,
  palette,
  pixelGap = 6,
  pixelSpeed = 42,
  pixelColors,
  shimmerOnIdle = true,
  enableStickerBorder = false,
  enableGlare = false,
  maxTiltDeg = 13,
  holoIntensity = 0,
  backgroundColor = "#0a0a0a",
  matrixBackgroundColor = "#0b0b0b",
  idleTileColor = "#1d1d1d",
  borderColor = "rgba(255, 255, 255, 0.22)",
  hoverBorderColor = "rgba(255, 255, 255, 0.36)",
  borderRadius = "18px",
  textColor = "#f5f5f5",
  fontSize,
  shaderDimming = 0,
  onClick,
  onHover,
  onUnhover,
  onRelease,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const pixelCanvasRef = useRef<HTMLCanvasElement>(null);
  const prismOverlayRef = useRef<HTMLDivElement>(null);
  const glareOverlayRef = useRef<HTMLDivElement>(null);
  const stickerRimRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [cardWidthPx, setCardWidthPx] = useState(340);

  const effectivePalette =
    palette && palette.length > 0 ? palette : ENPIXELMENT_DEFAULT_PALETTE;
  const effectivePixelColors =
    pixelColors && pixelColors.length > 0
      ? pixelColors
      : palette && palette.length > 0
      ? palette
      : [...WONDERLAND_DEFAULT_PIXEL_COLORS];

  const pixelColorsKey = effectivePixelColors.join("|");

  const pointerPxRef = useRef<{ x: number; y: number } | null>(null);
  const interactionRef = useRef<{
    hovered: boolean;
    pressed: boolean;
    normX: number;
    normY: number;
    params: {
      cols: number;
      tileGap: number;
      tileRadius: number;
      flipDensity: number;
      flipRate: number;
      flipDuration: number;
      flipHue: number;
      flipRange: number;
      flipShadow: number;
      flipLift: number;
      simSpeed: number;
      hoverSpeedMultiplier: number;
      seed: number;
      palette: readonly string[];
      enableStickerBorder: boolean;
      enableGlare: boolean;
      maxTiltDeg: number;
      holoIntensity: number;
      matrixBackgroundColor: string;
      idleTileColor: string;
    };
  }>({
    hovered: false,
    pressed: false,
    normX: 0,
    normY: 0,
    params: {
      cols,
      tileGap,
      tileRadius,
      flipDensity,
      flipRate,
      flipDuration,
      flipHue,
      flipRange,
      flipShadow,
      flipLift,
      simSpeed,
      hoverSpeedMultiplier,
      seed,
      palette: effectivePalette,
      enableStickerBorder,
      enableGlare,
      maxTiltDeg,
      holoIntensity,
      matrixBackgroundColor,
      idleTileColor,
    },
  });

  interactionRef.current.hovered = hovered;
  interactionRef.current.pressed = pressed;
  interactionRef.current.params = {
    cols,
    tileGap,
    tileRadius,
    flipDensity,
    flipRate,
    flipDuration,
    flipHue,
    flipRange,
    flipShadow,
    flipLift,
    simSpeed,
    hoverSpeedMultiplier,
    seed,
    palette: effectivePalette,
    enableStickerBorder,
    enableGlare,
    maxTiltDeg,
    holoIntensity,
    matrixBackgroundColor,
    idleTileColor,
  };

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const updateWidth = () => {
      if (el.clientWidth > 0) setCardWidthPx(el.clientWidth);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Layer B: Ryan Mulligan <pixel-canvas> reactive radial-shimmer field
  useEffect(() => {
    const cardEl = cardRef.current;
    const canvas = pixelCanvasRef.current;
    if (!cardEl || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frameInterval = 1000 / 30;

    let particles: PixelParticle[] = [];
    let size = { width: 0, height: 0 };
    let rafId = 0;
    let lastFrame = performance.now();
    let disposed = false;
    let inView = true;

    const rebuildPixels = () => {
      const rect = cardEl.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      size = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      particles = createWonderlandPixelField({
        width,
        height,
        gap: pixelGap,
        speed: pixelSpeed,
        colors: effectivePixelColors,
        reducedMotion,
        originX: pointerPxRef.current?.x ?? width * 0.5,
        originY: pointerPxRef.current?.y ?? height * 0.48,
        seed: seed + 17,
      });

      // Seed initial center/ambient wave so resting view sparkles immediately
      const preSteps = shimmerOnIdle ? 24 : 0;
      for (let s = 0; s < preSteps; s++) {
        stepWonderlandPixelField({
          particles,
          hovered: false,
          shimmerOnIdle: true,
          speed: pixelSpeed,
          reducedMotion,
          width,
          height,
        });
      }
    };

    const drawPixels = (now: number) => {
      if (disposed) return;
      if (!inView) {
        rafId = window.setTimeout(
          () => requestAnimationFrame(drawPixels),
          140
        ) as unknown as number;
        return;
      }

      if (now - lastFrame >= frameInterval) {
        lastFrame = now - ((now - lastFrame) % frameInterval);
        const isHov = interactionRef.current.hovered;
        const ptr = pointerPxRef.current;

        stepWonderlandPixelField({
          particles,
          hovered: isHov,
          shimmerOnIdle,
          speed: pixelSpeed,
          reducedMotion,
          pointerX: ptr?.x,
          pointerY: ptr?.y,
          width: size.width,
          height: size.height,
        });

        ctx.clearRect(0, 0, size.width, size.height);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (p.size <= 0.05) continue;
          const offset = p.maxSize * 0.5 - p.size * 0.5;
          ctx.globalAlpha = isHov ? 0.92 : 0.62;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x + offset, p.y + offset, p.size, p.size);
        }
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(drawPixels);
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(cardEl);

    const ro = new ResizeObserver(rebuildPixels);
    ro.observe(cardEl);

    rebuildPixels();
    rafId = requestAnimationFrame(drawPixels);

    return () => {
      disposed = true;
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, [pixelGap, pixelSpeed, pixelColorsKey, shimmerOnIdle, seed]);

  // Combined WebGL2 Enpixelment Matrix Pages + Holospot Sticker Tilt & Holographic Prism Overlay
  useEffect(() => {
    const host = canvasHostRef.current;
    const cardEl = cardRef.current;
    if (!host || !cardEl) return;

    const canvas = document.createElement("canvas");
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    host.appendChild(canvas);

    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!gl) {
      return () => {
        if (canvas.parentElement === host) host.removeChild(canvas);
      };
    }

    const isSoftwareGl = detectSoftwareWebGL(gl);
    let program: WebGLProgram | null = null;
    let ubo: WebGLBuffer | null = null;
    let texture: WebGLTexture | null = null;
    let vao: WebGLVertexArrayObject | null = null;

    try {
      const vs = compileGlShader(gl, gl.VERTEX_SHADER, MATRIX_PAGES_VERT);
      const fs = compileGlShader(gl, gl.FRAGMENT_SHADER, MATRIX_PAGES_FRAG);
      program = gl.createProgram();
      if (!program) throw new Error("Unable to allocate WebGL2 program");
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || "Program link error");
      }

      gl.useProgram(program);

      const uniforms = new Float32Array(ENPIXELMENT_UNIFORM_FLOATS);
      writePaletteUniforms(
        interactionRef.current.params.palette,
        uniforms,
        UNIFORM_OFFSET.palette
      );
      ubo = gl.createBuffer();
      gl.bindBuffer(gl.UNIFORM_BUFFER, ubo);
      gl.bufferData(gl.UNIFORM_BUFFER, uniforms.byteLength, gl.DYNAMIC_DRAW);
      gl.uniformBlockBinding(
        program,
        gl.getUniformBlockIndex(program, "Uniforms_block_0Fragment"),
        0
      );
      gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubo);

      const cellData = new Float32Array(
        Math.ceil(
          (ENPIXELMENT_MAX_CELLS * ENPIXELMENT_CELL_FLOATS) /
            (ENPIXELMENT_CELL_TEX_WIDTH * 4)
        ) *
          ENPIXELMENT_CELL_TEX_WIDTH *
          4
      );
      const texRows = cellData.length / (ENPIXELMENT_CELL_TEX_WIDTH * 4);
      texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texStorage2D(
        gl.TEXTURE_2D,
        1,
        gl.RGBA32F,
        ENPIXELMENT_CELL_TEX_WIDTH,
        texRows
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.uniform1i(
        gl.getUniformLocation(program, "_group_0_binding_1_fs"),
        0
      );

      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);

      let simKey = "";
      let simCols = 0;
      let sim: ReturnType<typeof createMatrixFlipSim> | null = null;
      let springState: HoloSpringTilt = {
        rx: 0,
        ry: 0,
        vx: 0,
        vy: 0,
        pointerU: 0.5,
        pointerV: 0.5,
        holoAngle: 115,
        glareStrength: 0,
      };
      let smoothLift = 0;

      let inView = true;
      const io = new IntersectionObserver(
        (entries) => {
          inView = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.05 }
      );
      io.observe(cardEl);

      const prefersReducedMotion =
        window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ??
        false;

      let disposed = false;
      let rafId = 0;
      let paceTimeout: number | undefined;
      let lastMs = performance.now();

      const maxSide = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;

      const scheduleNext = (fn: (t: number) => void) => {
        if (isSoftwareGl) {
          try {
            const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
            if (fence) {
              gl.flush();
              gl.deleteSync(fence);
            }
          } catch {
            // ignore
          }
          paceTimeout = window.setTimeout(() => {
            if (!disposed) rafId = window.requestAnimationFrame(fn);
          }, 60);
        } else {
          rafId = window.requestAnimationFrame(fn);
        }
      };

      const renderFrame = (nowMs: number) => {
        if (disposed) return;
        if (!inView) {
          paceTimeout = window.setTimeout(() => {
            if (!disposed) rafId = window.requestAnimationFrame(renderFrame);
          }, 120);
          return;
        }

        const dt = Math.min(0.05, Math.max(0.004, (nowMs - lastMs) / 1000));
        lastMs = nowMs;

        const {
          hovered: isHov,
          pressed: isAct,
          normX,
          normY,
          params,
        } = interactionRef.current;

        // 1. Holospot tactile sticky peel-lift + damped spring tilt
        springState = stepHoloSpringTilt(
          springState,
          normX,
          normY,
          isHov,
          isAct ? params.maxTiltDeg * 1.15 : params.maxTiltDeg,
          dt
        );

        const targetLift = isAct ? -0.5 : isHov ? -5.5 : 0;
        smoothLift += (targetLift - smoothLift) * Math.min(1, dt * 14);
        const scaleCss = isAct ? 0.986 : isHov ? 1.028 : 1;

        cardEl.style.transform = `perspective(960px) translate3d(0, ${smoothLift.toFixed(
          2
        )}px, 0) rotateX(${springState.rx.toFixed(
          2
        )}deg) rotateY(${springState.ry.toFixed(
          2
        )}deg) scale3d(${scaleCss}, ${scaleCss}, 1)`;

        // 2. Optional holographic glare & prism foil layer (disabled by default)
        const px = (springState.pointerU * 100).toFixed(1);
        const py = (springState.pointerV * 100).toFixed(1);
        const angle = springState.holoAngle.toFixed(1);
        const glareActive = params.enableGlare && params.holoIntensity > 0;

        const prismEl = prismOverlayRef.current;
        if (prismEl) {
          if (glareActive) {
            const holoOpacity = (
              params.holoIntensity *
              (0.2 + springState.glareStrength * 0.58)
            ).toFixed(3);
            prismEl.style.opacity = holoOpacity;
            prismEl.style.backgroundPosition = `${px}% ${py}%`;
            prismEl.style.backgroundImage = `
              linear-gradient(${angle}deg,
                transparent 12%,
                rgba(135, 64, 242, 0.36) 28%,
                rgba(65, 242, 222, 0.42) 42%,
                rgba(242, 234, 65, 0.34) 55%,
                rgba(242, 64, 121, 0.38) 68%,
                transparent 84%)
            `;
          } else {
            prismEl.style.opacity = "0";
          }
        }

        const glareEl = glareOverlayRef.current;
        if (glareEl) {
          if (glareActive) {
            glareEl.style.opacity = (0.16 + springState.glareStrength * 0.62).toFixed(
              3
            );
            glareEl.style.backgroundImage = `
              radial-gradient(circle 60% at ${px}% ${py}%, rgba(255, 255, 255, 0.32), rgba(161, 159, 229, 0.14) 36%, transparent 72%)
            `;
          } else {
            glareEl.style.opacity = "0";
          }
        }

        const rimEl = stickerRimRef.current;
        if (rimEl && params.enableStickerBorder) {
          const rimAngle = (springState.holoAngle + 25).toFixed(1);
          rimEl.style.backgroundImage = `linear-gradient(${rimAngle}deg, rgba(255,255,255,0.42) 0%, rgba(180,210,255,0.22) 48%, rgba(255,255,255,0.42) 100%)`;
        }

        // 3. Step Enpixelment Matrix Pages simulation
        const nextKey = `${params.seed}|${params.cols}`;
        if (nextKey !== simKey || !sim) {
          simCols =
            Math.max(8, Math.min(64, Math.round(params.cols))) +
            2 * ENPIXELMENT_RING;
          sim = createMatrixFlipSim(
            simCols,
            computeMatrixSimRows(simCols),
            params.seed,
            params.flipDensity
          );
          simKey = nextKey;
        }

        const speedMult = isHov ? params.hoverSpeedMultiplier : 1;
        const stepDt = prefersReducedMotion
          ? 0
          : dt * params.simSpeed * speedMult;
        if (stepDt > 0) {
          sim.step(stepDt, {
            density: params.flipDensity,
            rate: isAct ? params.flipRate * 2.1 : params.flipRate,
            duration: params.flipDuration,
            recolor: isHov ? 0.85 : 0.6,
          });
        }

        const dpr = isSoftwareGl
          ? 1
          : Math.min(window.devicePixelRatio || 1, 2);
        const cssW = Math.max(1, canvas.clientWidth);
        const cssH = Math.max(1, canvas.clientHeight);
        const k = Math.min(1, maxSide / Math.max(1, cssW * dpr, cssH * dpr));
        const pxW = Math.max(1, Math.round(cssW * dpr * k));
        const pxH = Math.max(1, Math.round(cssH * dpr * k));
        if (canvas.width !== pxW || canvas.height !== pxH) {
          canvas.width = pxW;
          canvas.height = pxH;
        }

        const fit = computeMatrixGridFit(pxW, pxH, params.cols);
        uniforms[UNIFORM_OFFSET.resolution] = pxW;
        uniforms[UNIFORM_OFFSET.resolution + 1] = pxH;
        uniforms[UNIFORM_OFFSET.cols] = params.cols;
        uniforms[UNIFORM_OFFSET.gap] = params.tileGap;
        uniforms[UNIFORM_OFFSET.radius] = params.tileRadius;
        uniforms[UNIFORM_OFFSET.flipHue] = isAct
          ? (params.flipHue + 0.15) % 1
          : params.flipHue;
        uniforms[UNIFORM_OFFSET.flipRange] = params.flipRange;
        uniforms[UNIFORM_OFFSET.flipShadow] = params.flipShadow;
        uniforms[UNIFORM_OFFSET.flipLift] = params.flipLift;
        uniforms[UNIFORM_OFFSET.rows] = fit.rows;
        uniforms[UNIFORM_OFFSET.cellPx] = fit.cell;
        uniforms[UNIFORM_OFFSET.origin] = fit.ox;
        uniforms[UNIFORM_OFFSET.origin + 1] = fit.oy;
        writePaletteUniforms(
          params.palette,
          uniforms,
          UNIFORM_OFFSET.palette
        );
        const [bgR, bgG, bgB, bgA] = hexToNormalizedRgba(
          params.matrixBackgroundColor
        );
        uniforms[UNIFORM_OFFSET.matrixBgColor] = bgR;
        uniforms[UNIFORM_OFFSET.matrixBgColor + 1] = bgG;
        uniforms[UNIFORM_OFFSET.matrixBgColor + 2] = bgB;
        uniforms[UNIFORM_OFFSET.matrixBgColor + 3] = bgA;

        const [idleR, idleG, idleB, idleA] = hexToNormalizedRgba(
          params.idleTileColor
        );
        uniforms[UNIFORM_OFFSET.idleTileColor] = idleR;
        uniforms[UNIFORM_OFFSET.idleTileColor + 1] = idleG;
        uniforms[UNIFORM_OFFSET.idleTileColor + 2] = idleB;
        uniforms[UNIFORM_OFFSET.idleTileColor + 3] = idleA;

        const wanted = Math.min(
          (fit.rows + 2 * ENPIXELMENT_RING) * simCols,
          ENPIXELMENT_MAX_CELLS
        );
        const have = Math.min(
          computeMatrixSimRows(simCols) * simCols,
          wanted
        );
        sim.write(cellData);
        cellData.fill(
          0,
          have * ENPIXELMENT_CELL_FLOATS,
          wanted * ENPIXELMENT_CELL_FLOATS
        );

        gl.viewport(0, 0, pxW, pxH);
        gl.bufferSubData(gl.UNIFORM_BUFFER, 0, uniforms);
        const activeRows = Math.max(
          1,
          Math.ceil(
            (wanted * ENPIXELMENT_CELL_FLOATS) /
              (ENPIXELMENT_CELL_TEX_WIDTH * 4)
          )
        );
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          0,
          ENPIXELMENT_CELL_TEX_WIDTH,
          activeRows,
          gl.RGBA,
          gl.FLOAT,
          cellData,
          0
        );
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        scheduleNext(renderFrame);
      };

      rafId = window.requestAnimationFrame(renderFrame);

      return () => {
        disposed = true;
        if (rafId) window.cancelAnimationFrame(rafId);
        if (paceTimeout !== undefined) window.clearTimeout(paceTimeout);
        io.disconnect();
        if (texture) gl.deleteTexture(texture);
        if (ubo) gl.deleteBuffer(ubo);
        if (vao) gl.deleteVertexArray(vao);
        if (program) gl.deleteProgram(program);
        const ext = gl.getExtension("WEBGL_lose_context");
        if (ext) ext.loseContext();
        if (canvas.parentElement === host) host.removeChild(canvas);
      };
    } catch {
      return () => {
        if (canvas.parentElement === host) host.removeChild(canvas);
      };
    }
  }, []);

  const computedFontSize =
    fontSize ?? Math.max(15, Math.min(28, Math.round(cardWidthPx * 0.056)));
  const isVertical = Array.isArray(inscription);
  const verticalLines = isVertical ? inscription : [];
  const horizontalText = !isVertical ? inscription : "";

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    pointerPxRef.current = { x: lx, y: ly };
    const nx = (lx / rect.width) * 2 - 1;
    const ny = (ly / rect.height) * 2 - 1;
    interactionRef.current.normX = Math.max(-1, Math.min(1, nx));
    interactionRef.current.normY = Math.max(-1, Math.min(1, ny));
  };

  const clampedDimming = Math.max(0, Math.min(0.75, shaderDimming));
  const glareEnabled = enableGlare && holoIntensity > 0;

  return (
    <div
      ref={cardRef}
      data-testid="wonderland-card-root"
      onPointerMove={handlePointerMove}
      onMouseEnter={() => {
        setHovered(true);
        onHover?.();
      }}
      onMouseLeave={() => {
        setHovered(false);
        setPressed(false);
        pointerPxRef.current = null;
        interactionRef.current.normX = 0;
        interactionRef.current.normY = 0;
        onUnhover?.();
      }}
      onMouseDown={() => {
        setPressed(true);
        onClick?.();
      }}
      onMouseUp={() => {
        setPressed(false);
        onRelease?.();
      }}
      className="relative select-none cursor-pointer transition-[box-shadow] duration-300"
      style={{
        width: "100%",
        height: fillParent ? "100%" : "auto",
        maxWidth: fillParent ? "100%" : componentWidth,
        aspectRatio: fillParent ? "auto" : aspectRatio,
        borderRadius,
        backgroundColor: "transparent",
        outline: "1px solid transparent",
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
        boxShadow: hovered
          ? "0 28px 64px -14px rgba(0, 0, 0, 0.85), 0 10px 28px -10px rgba(255, 255, 255, 0.08)"
          : "0 16px 38px -14px rgba(0, 0, 0, 0.78)",
        transformStyle: "flat",
        willChange: "transform",
      }}
    >
      {/* Single Anti-Aliased Clipped Card Surface */}
      <div
        className="relative h-full w-full overflow-hidden"
        style={{
          borderRadius,
          backgroundColor,
          isolation: "isolate",
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
        }}
      >
        {/* Layer 1: Enpixelment Matrix Pages WebGL2 Shader */}
        <div
          ref={canvasHostRef}
          className="pointer-events-none absolute inset-0 z-0"
        />

        {/* Layer 2: Ryan Mulligan <pixel-canvas> Radial Shimmer Particle Matrix */}
        <canvas
          ref={pixelCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
        />

        {/* Layer 2b: Optional Luminous Radial Center Halo (only when glare is enabled) */}
        {glareEnabled && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[2] transition-opacity duration-300"
            style={{
              opacity: hovered ? 0.68 : 0.28,
              background:
                "radial-gradient(circle at 50% 48%, rgba(161, 159, 229, 0.2) 0%, rgba(71, 118, 203, 0.12) 36%, transparent 72%)",
            }}
          />
        )}

        {/* Layer 3: Optional Shading Overlay (off by default — 0 darkening) */}
        {clampedDimming > 0 && (
          <div
            className="pointer-events-none absolute inset-0 z-[2]"
            style={{
              background: `radial-gradient(circle at 50% 48%, rgba(5,5,5,${(
                clampedDimming * 0.25
              ).toFixed(3)}) 0%, rgba(5,5,5,${clampedDimming.toFixed(
                3
              )}) 100%)`,
            }}
          />
        )}

        {/* Layer 4: Opt-in Iridescent Hologram Sweep */}
        {glareEnabled && (
          <div
            ref={prismOverlayRef}
            className="pointer-events-none absolute inset-0 z-[3] mix-blend-color-dodge transition-opacity duration-300"
            style={{
              backgroundSize: "200% 200%",
              opacity: 0,
            }}
          />
        )}

        {/* Layer 5: Opt-in Specular Overlay Glare */}
        {glareEnabled && (
          <div
            ref={glareOverlayRef}
            className="pointer-events-none absolute inset-0 z-[5] mix-blend-overlay transition-opacity duration-300"
            style={{ opacity: 0 }}
          />
        )}

        {/* Layer 6: Floating Artwork */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 z-[4] flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
          style={{
            height: `${imageHeightPercentage}%`,
            aspectRatio: "1 / 1",
            transform: `translate(-50%, -50%) scale(${hovered ? 1.03 : 1})`,
            transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <img
            src={imageSrc}
            alt={imageAlt}
            draggable={false}
            className="h-full w-full object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.68)]"
          />
        </div>

        {/* Layer 7: Symmetrical Corner Inscriptions */}
        {isVertical ? (
          <>
            <div
              className="pointer-events-none absolute left-4 top-4 z-[6] flex flex-col font-serif tracking-[0.22em]"
              style={{
                color: textColor,
                fontSize: `${computedFontSize}px`,
                fontWeight: 700,
                textShadow: "0 2px 14px rgba(0,0,0,0.78)",
              }}
            >
              {verticalLines.map((line, i) => (
                <span key={`top-${i}`}>{line}</span>
              ))}
            </div>
            <div
              className="pointer-events-none absolute bottom-4 right-4 z-[6] flex rotate-180 flex-col font-serif tracking-[0.22em]"
              style={{
                color: textColor,
                fontSize: `${computedFontSize}px`,
                fontWeight: 700,
                textShadow: "0 2px 14px rgba(0,0,0,0.78)",
              }}
            >
              {verticalLines.map((line, i) => (
                <span key={`bot-${i}`}>{line}</span>
              ))}
            </div>
          </>
        ) : (
          <>
            <div
              className="pointer-events-none absolute inset-x-0 top-4 z-[6] text-center font-serif tracking-[0.2em]"
              style={{
                color: textColor,
                fontSize: `${computedFontSize}px`,
                fontWeight: 700,
                textShadow: "0 2px 14px rgba(0,0,0,0.78)",
              }}
            >
              {horizontalText}
            </div>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-4 z-[6] rotate-180 text-center font-serif tracking-[0.2em]"
              style={{
                color: textColor,
                fontSize: `${computedFontSize}px`,
                fontWeight: 700,
                textShadow: "0 2px 14px rgba(0,0,0,0.78)",
              }}
            >
              {horizontalText}
            </div>
          </>
        )}
        {/* Layer 8: Crisp Inset Hairline Border (prevents 3D tilt aliasing & corner bleed) */}
        {enableStickerBorder && (
          <div
            ref={stickerRimRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[7]"
            style={{
              borderRadius,
              padding: "1px",
              opacity: hovered ? 0.72 : 0.36,
              WebkitMask:
                "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
              WebkitMaskComposite: "xor",
              maskComposite: "exclude",
              transition: "opacity 260ms ease",
            }}
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[8] transition-[box-shadow] duration-300"
          style={{
            borderRadius,
            boxShadow: `inset 0 0 0 1px ${hovered ? hoverBorderColor : borderColor}`,
          }}
        />
      </div>
    </div>
  );
};

export default WonderlandCard;