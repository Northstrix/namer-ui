"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import {
  DEFAULT_APP_GRADIENT,
  DEFAULT_ROPE_COLORS,
  clamp,
  createHoverField,
  createRopeSystem,
  hexToRgbNormalized,
  sampleHoverField,
  sampleThreeStopGradient,
  stepHoverField,
  stepRopeSimulation,
} from "./mossy3dPhysics";
import {
  YARN_PLY_SIDES,
  buildExtrudedTextMesh,
  buildWrappingRetroGridGeometry,
  createBotanicalMossTuftGeometry,
  createMossCushionGeometry,
  createSporophyteGeometry,
  createStrandTubeGeometry,
  createYarnSurfaceTexture,
  detectSoftwareWebGL,
  sampleMossSitesOnGeometry,
  updateStrandTubeGeometry,
} from "./mossy3dGeometry";

export interface Mossy3DTextProps {
  /** Text extruded into a real 3D object (default: "נמר") */
  text?: string;
  /** Three-stop app gradient revealed across hovered regions */
  gradientColors?: [string, string, string];
  /** Default unhovered neutral metallic stone color */
  neutralColor?: string;
  /** Neutral wrapping retro grid color at rest */
  gridNeutralColor?: string;
  /** Extrusion depth in Three.js world units */
  depth?: number;
  /** Bevel edge thickness */
  bevelThickness?: number;
  /** Number of falling PBD ropes draping over the 3D text */
  ropeCount?: number;
  /** Toggle spun yarn threads falling and draping over the 3D letters */
  ropesEnabled?: boolean;
  /** Per-thread hex color palette cycled across strands */
  ropeColors?: string[];
  /** Optional muted base wool color before pointer hover wakes ropeColors (default: none — threads render colored immediately) */
  neutralRopeColor?: string;
  /** Density of Day-5 botanical moss shoots */
  mossDensity?: number;
  /** Toggle moss sprouting on hover */
  mossEnabled?: boolean;
  /** Show wrapping retro grid cyclorama */
  showRetroGrid?: boolean;
  /** Canvas container height (CSS value) */
  height?: string;
  /** Optional external pointer normalized target [-1..1] + hover state (e.g., from full Footer) */
  externalPointerRef?: React.MutableRefObject<{
    x: number;
    y: number;
    active: boolean;
  }>;
  /** Optional external hover boolean (when true anywhere in parent container, reveals color & moss) */
  isContainerHovered?: boolean;
  /** Incrementing trigger to re-drop ropes from above */
  dropTrigger?: number;
  className?: string;
}

const RADIAL_SEGMENTS = YARN_PLY_SIDES;

export default function Mossy3DText({
  text = "נמר",
  gradientColors = DEFAULT_APP_GRADIENT,
  neutralColor = "#737373",
  gridNeutralColor = "#484848",
  depth = 0.72,
  bevelThickness = 0.088,
  ropeCount = 7,
  ropesEnabled = true,
  ropeColors = DEFAULT_ROPE_COLORS,
  neutralRopeColor: neutralRopeColorHex,
  mossDensity = 380,
  mossEnabled = true,
  showRetroGrid = true,
  height = "clamp(260px, 34vw, 390px)",
  externalPointerRef,
  isContainerHovered,
  dropTrigger = 0,
  className = "",
}: Mossy3DTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const localPointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  // Live prop refs so animations read updates cleanly without rebuilding WebGL context unnecessarily
  const propsRef = useRef({
    mossEnabled,
    ropesEnabled,
    showRetroGrid,
    isContainerHovered,
  });
  propsRef.current = {
    mossEnabled,
    ropesEnabled,
    showRetroGrid,
    isContainerHovered,
  };

  const ropeColorsKey = (ropeColors ?? DEFAULT_ROPE_COLORS).join("|");

  const ropeResetRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (dropTrigger > 0) {
      ropeResetRef.current?.();
    }
  }, [dropTrigger]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(260, container.clientWidth || 640);
    const heightPx = Math.max(200, container.clientHeight || 320);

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
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(width, heightPx, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    // Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / heightPx, 0.1, 45);
    camera.position.set(0, 0.42, 6.25);
    camera.lookAt(0, -0.05, 0);
    camera.updateMatrixWorld();

    // Pure equal-channel neutral studio lighting so unhovered 3D depth & bevels read boldly
    const ambient = new THREE.AmbientLight("#c4c4c4", 0.68);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight("#f7f7f7", 1.9);
    keyLight.position.set(3.4, 4.8, 5.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#a8a8a8", 1.1);
    rimLight.position.set(-4.2, 2.2, -3.5);
    scene.add(rimLight);

    const underFill = new THREE.DirectionalLight("#848484", 0.45);
    underFill.position.set(0, -3.5, 2.5);
    scene.add(underFill);

    // Root stage group tilts gently with pointer
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // 1. Extruded 3D Text Mesh + exact colliders
    const { geometry: textGeo, colliders, bounds } = buildExtrudedTextMesh(text, {
      targetWidth: 5.35,
      depth,
      bevelThickness,
    });

    const gradStops: [
      ReturnType<typeof hexToRgbNormalized>,
      ReturnType<typeof hexToRgbNormalized>,
      ReturnType<typeof hexToRgbNormalized>,
    ] = [
      hexToRgbNormalized(gradientColors[0]),
      hexToRgbNormalized(gradientColors[1]),
      hexToRgbNormalized(gradientColors[2]),
    ];

    // Spatial hover activation texture (40x16 RGBA) updated smoothly every frame
    const hoverField = createHoverField(40, 16);
    const fieldBytes = new Uint8Array(hoverField.cols * hoverField.rows * 4);
    const hoverFieldTex = new THREE.DataTexture(
      fieldBytes,
      hoverField.cols,
      hoverField.rows,
      THREE.RGBAFormat
    );
    hoverFieldTex.magFilter = THREE.LinearFilter;
    hoverFieldTex.minFilter = THREE.LinearFilter;
    hoverFieldTex.needsUpdate = true;

    const textShaderUniforms = {
      uHoverFieldTex: { value: hoverFieldTex },
      uBounds: {
        value: new THREE.Vector4(
          bounds.minX,
          bounds.minY,
          bounds.width,
          bounds.height
        ),
      },
      uGrad0: { value: new THREE.Color(gradientColors[0]) },
      uGrad1: { value: new THREE.Color(gradientColors[1]) },
      uGrad2: { value: new THREE.Color(gradientColors[2]) },
      uTime: { value: 0 },
    };

    const textMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(neutralColor),
      roughness: 0.38,
      metalness: 0.42,
    });

    textMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uHoverFieldTex = textShaderUniforms.uHoverFieldTex;
      shader.uniforms.uBounds = textShaderUniforms.uBounds;
      shader.uniforms.uGrad0 = textShaderUniforms.uGrad0;
      shader.uniforms.uGrad1 = textShaderUniforms.uGrad1;
      shader.uniforms.uGrad2 = textShaderUniforms.uGrad2;
      shader.uniforms.uTime = textShaderUniforms.uTime;

      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
           varying vec3 vObjPos;
           varying vec3 vObjNorm;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           vObjPos = position;
           vObjNorm = normal;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           uniform sampler2D uHoverFieldTex;
           uniform vec4 uBounds;
           uniform vec3 uGrad0;
           uniform vec3 uGrad1;
           uniform vec3 uGrad2;
           uniform float uTime;
           varying vec3 vObjPos;
           varying vec3 vObjNorm;

           vec3 sampleNamerGradient(float u, float v) {
             float t = clamp(u * 0.72 + (1.0 - v) * 0.28, 0.0, 1.0);
             if (t <= 0.5) {
               return mix(uGrad0, uGrad1, t * 2.0);
             }
             return mix(uGrad1, uGrad2, (t - 0.5) * 2.0);
           }

           float organicNoise(vec3 p) {
             return sin(p.x * 7.5 + uTime * 0.7) * cos(p.y * 8.2 - uTime * 0.5) * 0.5 + 0.5;
           }`
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
           float gu = clamp((vObjPos.x - uBounds.x) / max(uBounds.z, 0.001), 0.0, 1.0);
           float gv = clamp((vObjPos.y - uBounds.y) / max(uBounds.w, 0.001), 0.0, 1.0);
           float fieldAct = texture2D(uHoverFieldTex, vec2(gu, gv)).r;
           float orgMask = smoothstep(0.03, 0.78, fieldAct + (organicNoise(vObjPos) - 0.5) * 0.14 * fieldAct);
           vec3 gradTint = sampleNamerGradient(gu, gv);
           diffuseColor.rgb = mix(diffuseColor.rgb, gradTint * 1.42, orgMask);`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
           float eGu = clamp((vObjPos.x - uBounds.x) / max(uBounds.z, 0.001), 0.0, 1.0);
           float eGv = clamp((vObjPos.y - uBounds.y) / max(uBounds.w, 0.001), 0.0, 1.0);
           float eAct = texture2D(uHoverFieldTex, vec2(eGu, eGv)).r;
           float eMask = smoothstep(0.03, 0.78, eAct);
           vec3 eTint = sampleNamerGradient(eGu, eGv);
           float rim = pow(clamp(1.0 - abs(vObjNorm.z), 0.0, 1.0), 1.45);
           totalEmissiveRadiance += eTint * eMask * (0.28 + rim * 0.34);`
        );
    };

    const textMesh = new THREE.Mesh(textGeo, textMaterial);
    stageGroup.add(textMesh);

    // 2. Wrapping Retro Grid Cyclorama (Neutral steel-obsidian -> gradient aura on hover)
    const retroGridGeo = buildWrappingRetroGridGeometry({
      width: 10.6,
      depth: 6.2,
      floorY: -1.26,
      cols: isSoftwareGl ? 24 : 34,
      rows: isSoftwareGl ? 16 : 22,
    });
    const gridUniforms = {
      uNeutral: { value: new THREE.Color(gridNeutralColor) },
      uGrad0: { value: new THREE.Color(gradientColors[0]) },
      uGrad1: { value: new THREE.Color(gradientColors[1]) },
      uGrad2: { value: new THREE.Color(gradientColors[2]) },
      uHoverUV: { value: new THREE.Vector2(0.5, 0.5) },
      uHoverAmp: { value: 0 },
      uTime: { value: 0 },
    };
    const retroGridMat = new THREE.ShaderMaterial({
      uniforms: gridUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vPos;
        void main() {
          vUv = uv;
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uNeutral;
        uniform vec3 uGrad0;
        uniform vec3 uGrad1;
        uniform vec3 uGrad2;
        uniform vec2 uHoverUV;
        uniform float uHoverAmp;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vPos;

        vec3 gridGrad(float u, float v) {
          float t = clamp(u * 0.72 + (1.0 - v) * 0.28, 0.0, 1.0);
          return t <= 0.5 ? mix(uGrad0, uGrad1, t * 2.0) : mix(uGrad1, uGrad2, (t - 0.5) * 2.0);
        }

        void main() {
          float d = distance(vec2(vUv.x, 1.0 - vUv.y), uHoverUV);
          float pulse = exp(-(d * d) / 0.2) * uHoverAmp;
          float wave = 0.5 + 0.5 * sin(d * 18.0 - uTime * 3.0);
          vec3 gCol = gridGrad(vUv.x, vUv.y);
          vec3 col = mix(uNeutral, gCol * (1.2 + 0.28 * wave), clamp(pulse * 1.25 + uHoverAmp * 0.22, 0.0, 1.0));
          float edgeX = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
          float edgeZ = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
          float alpha = clamp(0.72 + pulse * 0.28, 0.0, 1.0) * edgeX * edgeZ;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const retroGridMesh = new THREE.LineSegments(retroGridGeo, retroGridMat);
    retroGridMesh.visible = showRetroGrid;
    stageGroup.add(retroGridMesh);

    // 3. Codevember Day-5 Botanical Woodland Moss Colony (Cushions + 3 Shoot Variants + Sporophytes)
    const mossCount = isSoftwareGl ? Math.min(240, mossDensity) : mossDensity;
    const colony = sampleMossSitesOnGeometry(textGeo, bounds, mossCount);
    const totalBotanicalInstances =
      colony.cushions.length +
      colony.shoots.reduce((acc, s) => acc + s.length, 0) +
      colony.sporophytes.length;

    const mossUniforms = {
      uTime: { value: 0 },
      uKeyDirView: {
        value: keyLight.position
          .clone()
          .normalize()
          .transformDirection(camera.matrixWorldInverse),
      },
    };

    // 3a. Velvet Moss Cushion Substrate Domes (#121a06 / #243009 / #3e4b0d / #1e2e08 / #405516)
    const cushionGeo = createMossCushionGeometry(5103);
    const cushionMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
    });
    cushionMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
           attribute vec3 aPlant;
           varying vec3 vPlant;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           vPlant = aPlant;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           varying vec3 vPlant;`
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
           diffuseColor.rgb *= mix(0.45, 0.98, vPlant.z);`
        );
    };

    const cushionMesh = new THREE.InstancedMesh(
      cushionGeo,
      cushionMat,
      Math.max(1, colony.cushions.length)
    );
    cushionMesh.visible = mossEnabled && colony.cushions.length > 0;
    const mossTint = new THREE.Color();
    colony.cushions.forEach((site, i) => {
      mossTint.setRGB(site.shade * 0.96, site.shade, site.shade * 0.88);
      cushionMesh.setColorAt(i, mossTint);
    });
    if (cushionMesh.instanceColor) cushionMesh.instanceColor.needsUpdate = true;
    stageGroup.add(cushionMesh);

    // 3b. Three Variants of Botanical Shoot Tufts (#4e690b / #688e12 / #a8bb32 / #45371b)
    const shootGeos = [0, 1, 2].map((v) =>
      createBotanicalMossTuftGeometry(5059 + v * 73, 6)
    );
    const shootMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.FrontSide,
    });
    shootMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = mossUniforms.uTime;
      shader.uniforms.uKeyDirView = mossUniforms.uKeyDirView;

      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
           attribute vec3 aPlant;
           uniform float uTime;
           varying vec3 vPlant;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           vPlant = aPlant;
           float mFlex = pow(clamp(position.y / 0.08, 0.0, 1.0), 2.0) * 0.0055 * vPlant.y;
           #ifdef USE_INSTANCING
             float mPhase = instanceMatrix[3].x * 2.1 + instanceMatrix[3].z * 3.7;
           #else
             float mPhase = position.x * 3.1;
           #endif
           transformed.x += sin(uTime * 1.4 + mPhase) * mFlex;
           transformed.z += cos(uTime * 1.05 + mPhase * 0.73) * mFlex * 0.7;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           uniform vec3 uKeyDirView;
           varying vec3 vPlant;`
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
           diffuseColor.rgb *= mix(0.42, 1.06, vPlant.z);`
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
           float leafBackCos = max(0.0, dot(-geometryNormal, uKeyDirView));
           float leafFrac = 0.28 * vPlant.y;
           vec3 leafTrans = pow(max(diffuseColor.rgb, vec3(0.012)), vec3(0.65));
           reflectedLight.directDiffuse += leafTrans * leafBackCos * leafFrac * 1.15;`
        );
    };

    const shootMeshes = colony.shoots.map((sites, v) => {
      const mesh = new THREE.InstancedMesh(
        shootGeos[v],
        shootMat,
        Math.max(1, sites.length)
      );
      mesh.visible = mossEnabled && sites.length > 0;
      sites.forEach((site, i) => {
        mossTint.setRGB(site.shade * 0.95, site.shade, site.shade * 0.85);
        mesh.setColorAt(i, mossTint);
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      stageGroup.add(mesh);
      return mesh;
    });

    // 3c. Sparse Mature Sporophytes (#63351d seta + #98722b capsule)
    const sporophyteGeo = createSporophyteGeometry(5201);
    const sporophyteMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.63,
      metalness: 0.04,
    });
    const sporophyteMesh = new THREE.InstancedMesh(
      sporophyteGeo,
      sporophyteMat,
      Math.max(1, colony.sporophytes.length)
    );
    sporophyteMesh.visible = mossEnabled && colony.sporophytes.length > 0;
    colony.sporophytes.forEach((_site, i) => {
      mossTint.setRGB(1.0, 1.0, 1.0);
      sporophyteMesh.setColorAt(i, mossTint);
    });
    if (sporophyteMesh.instanceColor) {
      sporophyteMesh.instanceColor.needsUpdate = true;
    }
    stageGroup.add(sporophyteMesh);

    // Pre-allocated transforms for 0 GC per frame
    const tempDummy = new THREE.Object3D();
    const tempQuat = new THREE.Quaternion();
    const swayEuler = new THREE.Euler();

    // 4. Codevember Day-4 Falling PBD Ropes Colliding with 3D "נמר" Mesh
    const effectiveRopes = Math.max(2, Math.min(10, ropeCount));
    const nodesPerStrand = 26;
    let ropeState = createRopeSystem({
      strands: effectiveRopes,
      nodesPerStrand,
      widthSpan: Math.max(2.6, bounds.width * 0.86),
      inletY: bounds.minY + bounds.height + 1.38,
      floorY: -1.24,
    });

    // Pre-settle initial frames so curled yarn drapes gracefully onto "נמר" on load
    for (let k = 0; k < 22; k++) {
      stepRopeSimulation(ropeState, colliders, 1 / 42, { timeSec: k * 0.024 });
    }

    ropeResetRef.current = () => {
      ropeState = createRopeSystem({
        strands: effectiveRopes,
        nodesPerStrand,
        widthSpan: Math.max(2.6, bounds.width * 0.86),
        inletY: bounds.minY + bounds.height + 1.38,
        floorY: -1.24,
      });
    };

    const yarnSurfaceTexture = createYarnSurfaceTexture(404);
    yarnSurfaceTexture.repeat.set(14, 1);

    const strandGeos: THREE.BufferGeometry[] = [];
    const strandMats: THREE.MeshPhysicalMaterial[] = [];
    const strandMeshes: THREE.Mesh[] = [];
    const strandBaseColors: THREE.Color[] = [];
    const effectiveRopePalette =
      ropeColors && ropeColors.length > 0 ? ropeColors : DEFAULT_ROPE_COLORS;
    const hasNeutralBase =
      typeof neutralRopeColorHex === "string" && neutralRopeColorHex.trim().length > 0;
    const neutralRopeColor = hasNeutralBase
      ? new THREE.Color(neutralRopeColorHex)
      : null;
    const sheenWarmTarget = new THREE.Color("#fff4df");
    const activeRopeColor = new THREE.Color();

    for (let s = 0; s < effectiveRopes; s++) {
      const geo = createStrandTubeGeometry(nodesPerStrand, RADIAL_SEGMENTS);
      const assignedHex = effectiveRopePalette[s % effectiveRopePalette.length];
      const baseRopeColor = assignedHex
        ? new THREE.Color(assignedHex)
        : (() => {
            const u = effectiveRopes === 1 ? 0.5 : s / (effectiveRopes - 1);
            const gradRgb = sampleThreeStopGradient(gradStops, u, 0.5);
            return new THREE.Color(gradRgb.r, gradRgb.g, gradRgb.b);
          })();
      strandBaseColors.push(baseRopeColor);

      const initialColor = neutralRopeColor
        ? neutralRopeColor.clone()
        : baseRopeColor.clone();

      const mat = new THREE.MeshPhysicalMaterial({
        color: initialColor,
        roughness: 0.6,
        metalness: 0,
        sheen: 1,
        sheenRoughness: 0.8,
        sheenColor: initialColor.clone().lerp(sheenWarmTarget, 0.5),
        specularIntensity: 0.55,
        bumpMap: yarnSurfaceTexture,
        bumpScale: 0.028,
        roughnessMap: yarnSurfaceTexture,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = propsRef.current.ropesEnabled;
      stageGroup.add(mesh);
      strandGeos.push(geo);
      strandMats.push(mat);
      strandMeshes.push(mesh);
    }

    // Track intersection so off-screen Three.js pauses cleanly without starving scroll
    let isInViewport = true;
    const io = new IntersectionObserver(
      (entries) => {
        isInViewport = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    // ResizeObserver for crisp responsive camera/canvas
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      camera.aspect = rect.width / rect.height;
      // Pull camera back gently on narrow portrait viewports so entire "נמר" + ropes fit inside viewport
      const portraitBoost = camera.aspect < 1.35 ? (1.35 - camera.aspect) * 3.1 : 0;
      camera.position.z = 6.15 + portraitBoost;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
    });
    ro.observe(container);

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

    // Pre-allocated raycaster & scratch math for exact 3D cursor tracking (0 per-frame GC)
    const raycaster = new THREE.Raycaster();
    const rayNdc = new THREE.Vector2();
    const rayPlaneNormal = new THREE.Vector3();
    const rayPlaneOrigin = new THREE.Vector3();
    const rayTextPlane = new THREE.Plane();
    const rayHitWorld = new THREE.Vector3();
    const rayHitLocal = new THREE.Vector3();
    const invStageMatrix = new THREE.Matrix4();

    let disposed = false;
    let rafId = 0;
    let paceTimeout: number | undefined;
    let lastTime = performance.now();
    let lastAttrUpdate = 0;
    let smoothHoverAmp = 0;
    let smoothRotX = 0.08;
    let smoothRotY = -0.14;
    let hoverU = 0.5;
    let hoverV = 0.5;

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
        }, 55);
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

      const dt = prefersReducedMotion
        ? 0.016
        : clamp((now - lastTime) / 1000, 0.004, 0.033);
      lastTime = now;
      const elapsedSec = now * 0.001;

      const extPtr = externalPointerRef?.current;
      const locPtr = localPointerRef.current;
      const hovered =
        Boolean(propsRef.current.isContainerHovered) ||
        Boolean(extPtr?.active) ||
        locPtr.active;

      const activePtr = locPtr.active
        ? locPtr
        : extPtr?.active
          ? extPtr
          : { x: 0, y: 0, active: false };

      // Smooth 3D sculpture stage tilt following pointer
      const targetRotX = hovered
        ? activePtr.y * 0.24 + 0.06
        : 0.08 + Math.sin(elapsedSec * 0.55) * 0.04;
      const targetRotY = hovered
        ? activePtr.x * 0.34
        : -0.14 + Math.cos(elapsedSec * 0.45) * 0.07;
      smoothRotX += (targetRotX - smoothRotX) * clamp(dt * 6.5, 0, 1);
      smoothRotY += (targetRotY - smoothRotY) * clamp(dt * 6.5, 0, 1);
      stageGroup.rotation.set(smoothRotX, smoothRotY, 0);
      stageGroup.updateMatrixWorld();
      camera.updateMatrixWorld();

      // Project pointer ray onto actual 3D text mesh (or local z=0 text plane)
      let pointerWorldX = 0;
      let pointerWorldY = 0;
      let brushIntensity = 0;

      if (hovered) {
        if (locPtr.active) {
          rayNdc.set(locPtr.x, -locPtr.y);
          brushIntensity = 1.0;
        } else if (extPtr?.active) {
          // Outer footer hover tracks horizontally across the matching letter
          rayNdc.set(extPtr.x, 0);
          brushIntensity = 0.68;
        } else {
          rayNdc.set(0, 0);
          brushIntensity = 0.55;
        }

        raycaster.setFromCamera(rayNdc, camera);
        const meshHits = locPtr.active
          ? raycaster.intersectObject(textMesh, false)
          : [];
        invStageMatrix.copy(stageGroup.matrixWorld).invert();

        let gotHit = false;
        if (meshHits.length > 0) {
          rayHitLocal.copy(meshHits[0].point).applyMatrix4(invStageMatrix);
          gotHit = true;
        } else {
          rayPlaneNormal
            .set(0, 0, 1)
            .transformDirection(stageGroup.matrixWorld)
            .normalize();
          rayPlaneOrigin.set(0, 0, 0).applyMatrix4(stageGroup.matrixWorld);
          rayTextPlane.setFromNormalAndCoplanarPoint(
            rayPlaneNormal,
            rayPlaneOrigin
          );
          if (raycaster.ray.intersectPlane(rayTextPlane, rayHitWorld)) {
            rayHitLocal.copy(rayHitWorld).applyMatrix4(invStageMatrix);
            gotHit = true;
          }
        }

        if (gotHit) {
          hoverU = (rayHitLocal.x - bounds.minX) / Math.max(0.001, bounds.width);
          hoverV = (rayHitLocal.y - bounds.minY) / Math.max(0.001, bounds.height);
          pointerWorldX = rayHitLocal.x;
          pointerWorldY = rayHitLocal.y;
        }
      }

      // Step Day-5 localized gradient & moss hover field
      const fieldStats = stepHoverField(
        hoverField,
        hovered,
        hoverU,
        hoverV,
        dt,
        brushIntensity
      );
      smoothHoverAmp +=
        ((hovered ? brushIntensity : 0) - smoothHoverAmp) * clamp(dt * 4.5, 0, 1);

      if (now - lastAttrUpdate > 100) {
        lastAttrUpdate = now;
        container.dataset.hovered = hovered ? "true" : "false";
        container.dataset.hoverU = hoverU.toFixed(3);
        container.dataset.hoverV = hoverV.toFixed(3);
        container.dataset.mossPeak = fieldStats.peakActivation.toFixed(3);
        container.dataset.mossEnabled = propsRef.current.mossEnabled ? "true" : "false";
        container.dataset.ropesEnabled = propsRef.current.ropesEnabled ? "true" : "false";
      }

      // Update RGBA texture for 3D text shader
      for (let i = 0; i < hoverField.values.length; i++) {
        const byteVal = Math.round(clamp(hoverField.values[i], 0, 1) * 255);
        const o = i * 4;
        fieldBytes[o] = byteVal;
        fieldBytes[o + 1] = byteVal;
        fieldBytes[o + 2] = byteVal;
        fieldBytes[o + 3] = 255;
      }
      hoverFieldTex.needsUpdate = true;

      textShaderUniforms.uTime.value = elapsedSec;
      gridUniforms.uTime.value = elapsedSec;
      const gridHoverU = clamp(0.5 + pointerWorldX / 10.6, 0, 1);
      const gridHoverV = clamp(0.5 + (hoverV - 0.5) * 0.45, 0, 1);
      gridUniforms.uHoverUV.value.set(gridHoverU, 1 - gridHoverV);
      gridUniforms.uHoverAmp.value = Math.max(
        smoothHoverAmp * 0.65,
        fieldStats.peakActivation
      );
      retroGridMesh.visible = propsRef.current.showRetroGrid;

      // Update Day-5 botanical moss uniforms (wind sway + view-space sunlight direction)
      mossUniforms.uTime.value = elapsedSec;
      mossUniforms.uKeyDirView.value
        .copy(keyLight.position)
        .normalize()
        .transformDirection(camera.matrixWorldInverse);

      // Update Day-5 cushions, 3 shoot tuft variants, and mature sporophytes per region
      const showMoss = propsRef.current.mossEnabled && totalBotanicalInstances > 0;
      cushionMesh.visible = showMoss && colony.cushions.length > 0;
      shootMeshes.forEach((mesh, v) => {
        mesh.visible = showMoss && colony.shoots[v].length > 0;
      });
      sporophyteMesh.visible = showMoss && colony.sporophytes.length > 0;

      if (showMoss) {
        // 1) Cushion domes expand first so shoots root into real substrate
        for (let i = 0; i < colony.cushions.length; i++) {
          const site = colony.cushions[i];
          const act = sampleHoverField(hoverField, site.u, site.v);
          const growth = act <= 0.025 ? 0.0001 : clamp((act - 0.025) / 0.72, 0, 1);
          const scale = site.baseScale * growth;

          tempDummy.position.copy(site.position);
          tempDummy.quaternion.copy(site.quaternion);
          tempDummy.scale.setScalar(scale);
          tempDummy.updateMatrix();
          cushionMesh.setMatrixAt(i, tempDummy.matrix);
        }
        cushionMesh.instanceMatrix.needsUpdate = true;

        // 2) Botanical shoot tufts across 3 variants
        for (let v = 0; v < shootMeshes.length; v++) {
          const sites = colony.shoots[v];
          const mesh = shootMeshes[v];
          for (let i = 0; i < sites.length; i++) {
            const site = sites[i];
            const act = sampleHoverField(hoverField, site.u, site.v);
            const growth =
              act <= 0.04 ? 0.0001 : clamp((act - 0.04) / 0.8, 0, 1);
            const scale = site.baseScale * growth;

            tempDummy.position.copy(site.position);
            swayEuler.set(
              Math.sin(elapsedSec * 1.45 + site.phase) * 0.045 * growth,
              0,
              Math.cos(elapsedSec * 1.15 + site.phase) * 0.045 * growth
            );
            tempQuat.setFromEuler(swayEuler);
            tempDummy.quaternion.copy(site.quaternion).multiply(tempQuat);
            tempDummy.scale.setScalar(scale);
            tempDummy.updateMatrix();
            mesh.setMatrixAt(i, tempDummy.matrix);
          }
          mesh.instanceMatrix.needsUpdate = true;
        }

        // 3) Mature sporophytes rise smoothly from established peaks
        for (let i = 0; i < colony.sporophytes.length; i++) {
          const site = colony.sporophytes[i];
          const act = sampleHoverField(hoverField, site.u, site.v);
          const growth = act <= 0.25 ? 0.0001 : clamp((act - 0.25) / 0.65, 0, 1);
          const scale = site.baseScale * growth;

          tempDummy.position.copy(site.position);
          swayEuler.set(
            Math.sin(elapsedSec * 1.2 + site.phase) * 0.06 * growth,
            0,
            Math.cos(elapsedSec * 0.95 + site.phase) * 0.06 * growth
          );
          tempQuat.setFromEuler(swayEuler);
          tempDummy.quaternion.copy(site.quaternion).multiply(tempQuat);
          tempDummy.scale.setScalar(scale);
          tempDummy.updateMatrix();
          sporophyteMesh.setMatrixAt(i, tempDummy.matrix);
        }
        sporophyteMesh.instanceMatrix.needsUpdate = true;
      }

      // Step Day-4 falling 3-ply PBD wool threads colliding with 3D letters
      const showRopes = propsRef.current.ropesEnabled;
      for (let s = 0; s < strandMeshes.length; s++) {
        strandMeshes[s].visible = showRopes;
      }

      if (showRopes) {
        stepRopeSimulation(ropeState, colliders, dt, {
          floorY: -1.24,
          pointerWorldX,
          pointerWorldY,
          pointerActive: hovered,
          timeSec: elapsedSec,
        });

        for (let s = 0; s < effectiveRopes; s++) {
          updateStrandTubeGeometry(
            strandGeos[s],
            ropeState.positions,
            s,
            nodesPerStrand,
            ropeState.radius,
            RADIAL_SEGMENTS
          );
          const strandU = clamp(
            (ropeState.anchors[s * 3] - bounds.minX) / Math.max(0.001, bounds.width),
            0,
            1
          );
          const strandAct = sampleHoverField(hoverField, strandU, 0.58);
          if (neutralRopeColor) {
            activeRopeColor
              .copy(neutralRopeColor)
              .lerp(strandBaseColors[s], clamp(strandAct * 1.1, 0, 1));
          } else {
            activeRopeColor.copy(strandBaseColors[s]);
          }
          strandMats[s].color.copy(activeRopeColor);
          strandMats[s].sheenColor
            .copy(activeRopeColor)
            .lerp(sheenWarmTarget, 0.45 + strandAct * 0.25);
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
      io.disconnect();
      ro.disconnect();
      textGeo.dispose();
      textMaterial.dispose();
      hoverFieldTex.dispose();
      retroGridGeo.dispose();
      retroGridMat.dispose();
      cushionGeo.dispose();
      cushionMat.dispose();
      cushionMesh.dispose();
      shootGeos.forEach((g) => g.dispose());
      shootMat.dispose();
      shootMeshes.forEach((m) => m.dispose());
      sporophyteGeo.dispose();
      sporophyteMat.dispose();
      sporophyteMesh.dispose();
      yarnSurfaceTexture.dispose();
      strandGeos.forEach((g) => g.dispose());
      strandMats.forEach((m) => m.dispose());
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [
    text,
    depth,
    bevelThickness,
    ropeCount,
    mossDensity,
    neutralColor,
    gridNeutralColor,
    neutralRopeColorHex,
    ropeColorsKey,
    gradientColors[0],
    gradientColors[1],
    gradientColors[2],
    externalPointerRef,
  ]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    localPointerRef.current = { x: nx, y: ny, active: true };
  };

  const handlePointerLeave = () => {
    localPointerRef.current = { x: 0, y: 0, active: false };
  };

  return (
    <div
      ref={containerRef}
      data-testid="mossy-3d-text-stage"
      data-moss-enabled={mossEnabled ? "true" : "false"}
      data-ropes-enabled={ropesEnabled ? "true" : "false"}
      onPointerEnter={handlePointerMove}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      role="img"
      aria-label={text}
      className={`relative w-full overflow-hidden select-none ${className}`}
      style={{ height, touchAction: "pan-y" }}
    />
  );
}
