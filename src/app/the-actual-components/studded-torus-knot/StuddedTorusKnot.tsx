"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  clampNum,
  clampStarCount,
  clampTorusKnotSpec,
  generateStarField,
  generateStudTransforms,
} from "./studdedTorusUtils";

export interface StuddedTorusKnotProps {
  /** Primary loop windings around axis of symmetry (default: 2) */
  p?: number;
  /** Secondary loop windings around interior hole (default: 3) */
  q?: number;
  /** Major radius of the torus knot (default: 1.0) */
  radius?: number;
  /** Tube cross-section radius (default: 0.34) */
  tube?: number;
  /** Tubular segment subdivision along knot length (default: 160) */
  tubularSegments?: number;
  /** Radial segment subdivision around tube cross-section (default: 24) */
  radialSegments?: number;
  /** Number of staggered stud rings distributed along the knot (default: 44) */
  studRows?: number;
  /** Number of radial studs per ring (default: 6) */
  studPerRing?: number;
  /** Height of each pyramidal stud spike (default: 0.24) */
  studHeight?: number;
  /** Base radius of each pyramidal stud spike (default: 0.11) */
  studRadius?: number;
  /** Metallic knot core color (default: "#1a1a1a") */
  knotColor?: string;
  /** Pyramidal stud & collar accent color (default: "#a19fe5") */
  studColor?: string;
  /** Canvas wrapper background fill color (default: "#080808") */
  backgroundColor?: string;
  /** Knot PBR metalness [0..1] (default: 0.88) */
  metalness?: number;
  /** Knot PBR roughness [0..1] — studs automatically step sharper for contrast (default: 0.42) */
  roughness?: number;
  /** Continuous automatic spin velocity in rad/sec (default: 0.38) */
  autoRotateSpeed?: number;
  /** Enables pointer drag orbital rotation with smooth inertia (default: true) */
  interactive?: boolean;
  /** Renders the primary metallic studded torus knot sculpture (default: true) */
  showKnot?: boolean;
  /** Renders the orbiting 3D twinkling starfield around the knot (default: true) */
  showStars?: boolean;
  /** Number of 3D stars orbiting the knot (default: 240) */
  starCount?: number;
  /** Color of the 3D twinkling stars (default: "#ffffff") */
  starColor?: string;
  /** Base size multiplier for the 3D stars (default: 1.0) */
  starSize?: number;
  /** Twinkle oscillation speed multiplier for stars (default: 1.4) */
  starTwinkleSpeed?: number;
  /** CSS height of the WebGL viewport container (default: "360px") */
  height?: string;
  className?: string;
}

const STAR_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aBrightness;
  uniform float uPixelRatio;
  uniform float uBaseSize;
  varying float vPhase;
  varying float vBrightness;

  void main() {
    vPhase = aPhase;
    vBrightness = aBrightness;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float distScale = 5.8 / max(1.2, -mvPosition.z);
    gl_PointSize = clamp(aSize * uPixelRatio * uBaseSize * 12.0 * distScale, 2.5, 46.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uTwinkleSpeed;
  uniform vec3 uStarColor;
  uniform float uCoreMix;
  varying float vPhase;
  varying float vBrightness;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv) * 2.0;
    if (dist > 1.0) discard;

    float core = exp(-dist * dist * 16.0);
    float spikeX = exp(-abs(uv.y) * 24.0) * exp(-abs(uv.x) * 4.2);
    float spikeY = exp(-abs(uv.x) * 24.0) * exp(-abs(uv.y) * 4.2);
    float flare = (spikeX + spikeY) * 0.85;

    float twinkle = 0.45 + 0.55 * sin(uTime * uTwinkleSpeed + vPhase);
    float edgeFade = smoothstep(1.0, 0.22, dist);
    float alpha = clamp((core + flare * twinkle) * vBrightness * edgeFade, 0.0, 1.0);
    vec3 col = mix(uStarColor, vec3(1.0), core * uCoreMix);
    gl_FragColor = vec4(col, alpha);
  }
`;

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "");
    return /SwiftShader|llvmpipe|Software Rasterizer|WARP/i.test(rendererStr);
  } catch {
    return false;
  }
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#c8c8c8";
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y++) {
      const shade = 178 + Math.round(((Math.sin(y * 1.9) + Math.cos(y * 5.3)) * 0.5 + 0.5) * 44);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 128, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  return tex;
}

export default function StuddedTorusKnot({
  p = 2,
  q = 3,
  radius = 1.0,
  tube = 0.34,
  tubularSegments = 160,
  radialSegments = 24,
  studRows = 44,
  studPerRing = 6,
  studHeight = 0.24,
  studRadius = 0.11,
  knotColor = "#1a1a1a",
  studColor = "#a19fe5",
  backgroundColor = "#080808",
  metalness = 0.88,
  roughness = 0.42,
  autoRotateSpeed = 0.38,
  interactive = true,
  showKnot = true,
  showStars = true,
  starCount = 240,
  starColor = "#ffffff",
  starSize = 1.0,
  starTwinkleSpeed = 1.4,
  height = "360px",
  className = "",
}: StuddedTorusKnotProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    velX: 0,
    velY: 0,
    rotX: 0.38,
    rotY: 0.45,
  });

  const liveSpeedRef = useRef(autoRotateSpeed);
  liveSpeedRef.current = autoRotateSpeed;
  const liveShowStarsRef = useRef(showStars);
  liveShowStarsRef.current = showStars;
  const liveShowKnotRef = useRef(showKnot);
  liveShowKnotRef.current = showKnot;
  const liveStarSizeRef = useRef(starSize);
  liveStarSizeRef.current = starSize;
  const liveTwinkleSpeedRef = useRef(starTwinkleSpeed);
  liveTwinkleSpeedRef.current = starTwinkleSpeed;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const spec = clampTorusKnotSpec({
      p,
      q,
      radius,
      tube,
      studRows,
      studPerRing,
      studHeight,
      studRadius,
    });

    const width = Math.max(200, container.clientWidth || 500);
    const heightPx = Math.max(200, container.clientHeight || 360);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const glCtx = renderer.getContext();
    const isSoftwareGl = detectSoftwareWebGL(glCtx);
    const pixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, heightPx, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);

    const scene = new THREE.Scene();

    // Procedural studio IBL environment so high-metalness finishes shimmer realistically
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    envScene.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / heightPx, 0.1, 40);
    const aspect0 = width / heightPx;
    const zoom0 = aspect0 < 1.1 ? (1.1 - aspect0) * 2.2 : 0;
    camera.position.set(0, 0.15, 6.25 + zoom0);
    camera.lookAt(0, 0, 0);

    // Three-point warm key / cool rim studio lighting
    const hemiLight = new THREE.HemisphereLight("#d8e6ff", "#1c1c1c", 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight("#fff7e8", 2.1);
    keyLight.position.set(4.5, 5.5, 5.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#7cb8ff", 1.25);
    rimLight.position.set(-4.8, -2.5, -3.8);
    scene.add(rimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Primary sculpted metallic TorusKnot core
    const brushedTex = createBrushedMetalTexture();
    const safeTubular = isSoftwareGl
      ? Math.min(112, tubularSegments)
      : Math.max(48, Math.min(240, tubularSegments));
    const safeRadial = isSoftwareGl
      ? Math.min(18, radialSegments)
      : Math.max(10, Math.min(36, radialSegments));

    const knotGeo = new THREE.TorusKnotGeometry(
      spec.radius,
      spec.tube,
      safeTubular,
      safeRadial,
      spec.p,
      spec.q
    );

    const safeMetalness = Math.max(0, Math.min(1, metalness));
    const safeRoughness = Math.max(0.05, Math.min(0.95, roughness));
    const knotMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(knotColor),
      metalness: safeMetalness,
      roughness: safeRoughness,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
      roughnessMap: brushedTex,
      bumpMap: brushedTex,
      bumpScale: 0.008,
      envMapIntensity: 1.2,
    });

    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    rootGroup.add(knotMesh);

    // 2. Faceted beveled base collar seats + 3. Pyramidal metallic studs (3-part composite hero)
    const studData = generateStudTransforms(spec);
    const studCount = Math.max(1, studData.length);

    const collarGeo = new THREE.CylinderGeometry(
      spec.studRadius * 0.94,
      spec.studRadius * 1.12,
      spec.studHeight * 0.18,
      6
    );
    const collarMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(knotColor).lerp(new THREE.Color("#ffffff"), 0.18),
      metalness: Math.min(1, safeMetalness + 0.06),
      roughness: Math.max(0.12, safeRoughness - 0.14),
    });
    const collarInst = new THREE.InstancedMesh(collarGeo, collarMat, studCount);

    const studGeo = new THREE.ConeGeometry(spec.studRadius, spec.studHeight, 4);
    const studMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(studColor),
      metalness: Math.min(1, safeMetalness + 0.08),
      roughness: Math.max(0.06, safeRoughness - 0.28),
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.45,
    });
    const studInst = new THREE.InstancedMesh(studGeo, studMat, studCount);

    const dummy = new THREE.Object3D();
    const upVec = new THREE.Vector3(0, 1, 0);
    const dirVec = new THREE.Vector3();
    const twistQuat = new THREE.Quaternion();
    const orientQuat = new THREE.Quaternion();

    studData.forEach((s, idx) => {
      dirVec.set(s.normal.x, s.normal.y, s.normal.z).normalize();
      orientQuat.setFromUnitVectors(upVec, dirVec);
      twistQuat.setFromAxisAngle(upVec, Math.PI * 0.25);

      // Collar washer
      dummy.position.set(
        s.collarPosition.x,
        s.collarPosition.y,
        s.collarPosition.z
      );
      dummy.quaternion.copy(orientQuat);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      collarInst.setMatrixAt(idx, dummy.matrix);

      // Faceted pyramidal stud aligned radially outward
      dummy.position.set(s.position.x, s.position.y, s.position.z);
      dummy.quaternion.copy(orientQuat).multiply(twistQuat);
      dummy.updateMatrix();
      studInst.setMatrixAt(idx, dummy.matrix);
    });
    collarInst.instanceMatrix.needsUpdate = true;
    studInst.instanceMatrix.needsUpdate = true;
    rootGroup.add(collarInst);
    rootGroup.add(studInst);

    // 4. Orbiting 3D twinkling stars with 4-point diffraction spikes (inspired by Scott R McGann)
    const safeStarCount = clampStarCount(starCount);
    const starSpecs = generateStarField(
      safeStarCount,
      spec.radius * 2.1 + spec.tube + spec.studHeight,
      spec.radius * 4.4 + 0.8
    );

    const starPositions = new Float32Array(starSpecs.length * 3);
    const starSizes = new Float32Array(starSpecs.length);
    const starPhases = new Float32Array(starSpecs.length);
    const starBrightness = new Float32Array(starSpecs.length);

    starSpecs.forEach((star, i) => {
      starPositions[i * 3] = star.x;
      starPositions[i * 3 + 1] = star.y;
      starPositions[i * 3 + 2] = star.z;
      starSizes[i] = star.size;
      starPhases[i] = star.phase;
      starBrightness[i] = star.brightness;
    });

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute("aSize", new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute("aPhase", new THREE.BufferAttribute(starPhases, 1));
    starGeo.setAttribute("aBrightness", new THREE.BufferAttribute(starBrightness, 1));

    const parsedStarColor = new THREE.Color(starColor);
    const starLuminance =
      0.2126 * parsedStarColor.r +
      0.7152 * parsedStarColor.g +
      0.0722 * parsedStarColor.b;

    const starMat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uBaseSize: { value: clampNum(starSize, 0.2, 3.0) },
        uTwinkleSpeed: { value: clampNum(starTwinkleSpeed, 0.0, 6.0) },
        uStarColor: { value: parsedStarColor },
        uCoreMix: { value: starLuminance > 0.55 ? 0.55 : 0.25 },
      },
    });

    const starsPoints = new THREE.Points(starGeo, starMat);
    starsPoints.visible = liveShowStarsRef.current && starSpecs.length > 0;
    scene.add(starsPoints);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let isInViewport = true;
    const io = new IntersectionObserver(
      (entries) => {
        isInViewport = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      camera.aspect = rect.width / rect.height;
      const zoomAdjust = camera.aspect < 1.1 ? (1.1 - camera.aspect) * 2.2 : 0;
      camera.position.z = 6.25 + zoomAdjust;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
    });
    ro.observe(container);

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

    let disposed = false;
    let rafId = 0;
    let paceTimeout: number | undefined;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (callback: () => void) => {
      if (isSoftwareGl) {
        try {
          const fence = (glCtx as WebGL2RenderingContext).fenceSync?.(
            (glCtx as WebGL2RenderingContext).SYNC_GPU_COMMANDS_COMPLETE,
            0
          );
          if (fence) {
            (glCtx as WebGL2RenderingContext).flush();
            (glCtx as WebGL2RenderingContext).deleteSync(fence);
          }
        } catch {
          // ignore
        }
        paceTimeout = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(callback);
        }, 50);
      } else {
        rafId = window.requestAnimationFrame(callback);
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      if (!isInViewport) {
        paceTimeout = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(tick);
        }, 120);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.002, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const drag = dragStateRef.current;
      if (!drag.dragging) {
        if (!prefersReducedMotion) {
          drag.rotY += liveSpeedRef.current * dt;
          drag.rotX += liveSpeedRef.current * 0.32 * dt;
        }
        drag.rotX += drag.velX;
        drag.rotY += drag.velY;
        drag.velX *= 0.92;
        drag.velY *= 0.92;
      }

      rootGroup.visible = liveShowKnotRef.current;
      rootGroup.rotation.set(drag.rotX, drag.rotY, 0);

      const activeStars = liveShowStarsRef.current && starSpecs.length > 0;
      starsPoints.visible = activeStars;
      if (activeStars) {
        starMat.uniforms.uTime.value = elapsed;
        starMat.uniforms.uBaseSize.value = clampNum(liveStarSizeRef.current, 0.2, 3.0);
        starMat.uniforms.uTwinkleSpeed.value = clampNum(liveTwinkleSpeedRef.current, 0.0, 6.0);
        if (!prefersReducedMotion) {
          starsPoints.rotation.y += dt * 0.045 + drag.velY * 0.25;
          starsPoints.rotation.x += dt * 0.014 + drag.velX * 0.25;
        }
      }

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (paceTimeout !== undefined) window.clearTimeout(paceTimeout);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      io.disconnect();
      ro.disconnect();
      knotGeo.dispose();
      knotMat.dispose();
      collarGeo.dispose();
      collarMat.dispose();
      collarInst.dispose();
      studGeo.dispose();
      studMat.dispose();
      studInst.dispose();
      starGeo.dispose();
      starMat.dispose();
      brushedTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [
    p,
    q,
    radius,
    tube,
    tubularSegments,
    radialSegments,
    studRows,
    studPerRing,
    studHeight,
    studRadius,
    knotColor,
    studColor,
    metalness,
    roughness,
    starCount,
    starColor,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current.dragging = true;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
    dragStateRef.current.velX = 0;
    dragStateRef.current.velY = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !dragStateRef.current.dragging) return;
    const dx = e.clientX - dragStateRef.current.lastX;
    const dy = e.clientY - dragStateRef.current.lastY;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
    dragStateRef.current.rotY += dx * 0.0085;
    dragStateRef.current.rotX += dy * 0.0085;
    dragStateRef.current.velY = dx * 0.004;
    dragStateRef.current.velX = dy * 0.004;
  };

  const handlePointerUp = () => {
    dragStateRef.current.dragging = false;
  };

  return (
    <div
      ref={mountRef}
      data-testid="studded-torus-knot-stage"
      data-stars-enabled={String(showStars)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role="img"
      aria-label={`Studded (${p}, ${q}) Torus Knot`}
      className={`relative w-full overflow-hidden select-none ${
        interactive ? "cursor-grab active:cursor-grabbing" : ""
      } ${className}`}
      style={{
        height,
        backgroundColor,
        touchAction: "pan-y",
      }}
    />
  );
}
