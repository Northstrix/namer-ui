/**
 * Pure TypeScript 3D physics, collider extraction, and localized hover/moss field math
 * for Mossy3DText (inspired by mrdoob/codevember-2026 Days 4 & 5).
 */

export interface BoxCollider3D {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface RopeConfig {
  strands: number;
  nodesPerStrand: number;
  spacing: number;
  radius: number;
  gravity: number;
  damping: number;
  substeps: number;
  widthSpan: number;
  inletY: number;
  floorY: number;
}

export interface RopeState {
  strands: number;
  nodesPerStrand: number;
  spacing: number;
  radius: number;
  positions: Float32Array;
  previous: Float32Array;
  invMass: Float32Array;
  anchors: Float32Array;
}

export interface HoverField {
  cols: number;
  rows: number;
  values: Float32Array;
}

export interface RGBTuple {
  r: number;
  g: number;
  b: number;
}

export const DEFAULT_APP_GRADIENT: [string, string, string] = [
  "#4776cb",
  "#a19fe5",
  "#6cc606",
];

/**
 * Default 7-color spun wool thread palette for Mossy3DText draped ropes.
 */
export const DEFAULT_ROPE_COLORS: string[] = [
  "#00a2fa",
  "#FA00A2",
  "#D500FA",
  "#FA5800",
  "#7700FA",
  "#FA0025",
  "#A2FA00",
];

/**
 * Exact botanical moss hex palette from Codevember 2026 Day 5 (botany.js,
 * materials.js, floor-moss.js, sporophytes.js).
 */
export const MOSS_PALETTE = {
  olive: "#4e690b",
  green: "#688e12",
  fresh: "#a8bb32",
  brown: "#45371b",
  substrateDark: "#121a06",
  substrateCore: "#243009",
  substrateLight: "#3e4b0d",
  carpetDark: "#1e2e08",
  carpetLight: "#405516",
  floorOlive: "#405b14",
  floorFresh: "#7b932b",
  sporophyteSeta: "#63351d",
  sporophyteCapsule: "#98722b",
} as const;

export function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return v < min ? min : v > max ? max : v;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function hash3(ix: number, iy: number, iz: number): number {
  let h =
    Math.imul(ix, 374761393) ^
    Math.imul(iy, 668265263) ^
    Math.imul(iz, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function mossValueNoise3D(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const c000 = hash3(ix, iy, iz);
  const c100 = hash3(ix + 1, iy, iz);
  const c010 = hash3(ix, iy + 1, iz);
  const c110 = hash3(ix + 1, iy + 1, iz);
  const c001 = hash3(ix, iy, iz + 1);
  const c101 = hash3(ix + 1, iy, iz + 1);
  const c011 = hash3(ix, iy + 1, iz + 1);
  const c111 = hash3(ix + 1, iy + 1, iz + 1);

  const x00 = c000 + (c100 - c000) * ux;
  const x10 = c010 + (c110 - c010) * ux;
  const x01 = c001 + (c101 - c001) * ux;
  const x11 = c011 + (c111 - c011) * ux;

  const y0 = x00 + (x10 - x00) * uy;
  const y1 = x01 + (x11 - x01) * uy;
  return y0 + (y1 - y0) * uz;
}

/**
 * Evaluates 3D moss colony density & cushion pillow height (adapted from floorColonyAt
 * in floor-moss.js) so moss forms cohesive pillows with natural bare stone channels.
 */
export function evalMossColonyField(
  x: number,
  y: number,
  z: number
): { coverage: number; pillowHeight: number } {
  const fbm =
    mossValueNoise3D(x * 1.45 + 7.1, y * 1.45 + 2.3, z * 1.45 - 1.7) * 0.58 +
    mossValueNoise3D(x * 2.9 + 1.9, y * 2.9 - 3.1, z * 2.9 + 4.4) * 0.28 +
    mossValueNoise3D(x * 5.8 - 4.2, y * 5.8 + 5.7, z * 5.8 + 1.2) * 0.14;
  const detail =
    (mossValueNoise3D(x * 4.2, y * 4.2 + 13.0, z * 4.2) - 0.5) * 0.12;
  const coverage = smoothstep(0.34, 0.58, fbm + detail);
  const pillows = mossValueNoise3D(x * 3.8 + 41, y * 3.8 + 7, z * 3.8);
  const pillowHeight =
    coverage * (0.35 + pillows * 0.55 + mossValueNoise3D(x * 8.5, y * 8.5, z * 8.5) * 0.1);
  return { coverage, pillowHeight };
}

export function hexToRgbNormalized(hex: string): RGBTuple {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0.4, g: 0.5, b: 0.8 };
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

/**
 * Evaluates a 3-stop gradient along diagonal u*0.72 + (1-v)*0.28 matching CSS 135deg.
 */
export function sampleThreeStopGradient(
  stops: [RGBTuple, RGBTuple, RGBTuple],
  u: number,
  v: number
): RGBTuple {
  const t = clamp(u * 0.72 + (1 - v) * 0.28, 0, 1);
  if (t <= 0.5) {
    const k = t * 2;
    return {
      r: stops[0].r + (stops[1].r - stops[0].r) * k,
      g: stops[0].g + (stops[1].g - stops[0].g) * k,
      b: stops[0].b + (stops[1].b - stops[0].b) * k,
    };
  }
  const k = (t - 0.5) * 2;
  return {
    r: stops[1].r + (stops[2].r - stops[1].r) * k,
    g: stops[1].g + (stops[2].g - stops[1].g) * k,
    b: stops[1].b + (stops[2].b - stops[1].b) * k,
  };
}

/**
 * Deterministic PRNG (Mulberry32) so moss & rope scatter is repeatable across renders.
 */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Extracts merged 3D AABB collider boxes from a 2D binary/alpha glyph raster.
 * Coalesces horizontal runs into minimal boxes for fast PBD rope collision.
 */
export function extractTextCollidersFromMask(
  mask: Uint8Array,
  cols: number,
  rows: number,
  worldWidth: number,
  worldHeight: number,
  worldDepth: number,
  bevelPadXY = 0
): BoxCollider3D[] {
  const boxes: BoxCollider3D[] = [];
  const halfW = worldWidth * 0.5;
  const halfH = worldHeight * 0.5;
  const halfD = worldDepth * 0.5;

  // Fine horizontal band coalescing for crisp collider fit along curved glyph bevels
  const stepY = Math.max(1, Math.floor(rows / 72));
  for (let y = 0; y < rows; y += stepY) {
    const yEnd = Math.min(rows, y + stepY);
    let runStart = -1;
    for (let x = 0; x <= cols; x++) {
      let solid = false;
      if (x < cols) {
        for (let sy = y; sy < yEnd; sy++) {
          if (mask[sy * cols + x] > 110) {
            solid = true;
            break;
          }
        }
      }
      if (solid && runStart === -1) {
        runStart = x;
      } else if (!solid && runStart !== -1) {
        const minX = (runStart / cols) * worldWidth - halfW - bevelPadXY;
        const maxX = (x / cols) * worldWidth - halfW + bevelPadXY;
        // Canvas row 0 is top (+halfH), row `rows` is bottom (-halfH)
        const maxY = halfH - (y / rows) * worldHeight + bevelPadXY;
        const minY = halfH - (yEnd / rows) * worldHeight - bevelPadXY;
        boxes.push({
          minX,
          maxX,
          minY,
          maxY,
          minZ: -halfD,
          maxZ: halfD,
        });
        runStart = -1;
      }
    }
  }
  return boxes;
}

/**
 * Default deterministic Hebrew "נמר" collider silhouette when running headless / in unit tests.
 */
export function createFallbackNamerColliders(
  worldWidth = 5.6,
  worldHeight = 2.0,
  worldDepth = 0.72
): BoxCollider3D[] {
  const halfD = worldDepth * 0.5 + 0.03;
  // Right-to-left: נ (right), מ (center), ר (left)
  return [
    // ר (left glyph)
    { minX: -2.4, maxX: -0.95, minY: 0.42, maxY: 0.92, minZ: -halfD, maxZ: halfD },
    { minX: -1.45, maxX: -0.95, minY: -0.92, maxY: 0.92, minZ: -halfD, maxZ: halfD },
    // מ (center glyph)
    { minX: -0.58, maxX: 0.68, minY: 0.38, maxY: 0.92, minZ: -halfD, maxZ: halfD },
    { minX: -0.58, maxX: -0.1, minY: -0.92, maxY: 0.92, minZ: -halfD, maxZ: halfD },
    { minX: 0.2, maxX: 0.68, minY: -0.92, maxY: 0.92, minZ: -halfD, maxZ: halfD },
    { minX: -0.58, maxX: 0.35, minY: -0.92, maxY: -0.45, minZ: -halfD, maxZ: halfD },
    // נ (right glyph)
    { minX: 1.15, maxX: 2.3, minY: 0.4, maxY: 0.92, minZ: -halfD, maxZ: halfD },
    { minX: 1.78, maxX: 2.3, minY: -0.92, maxY: 0.92, minZ: -halfD, maxZ: halfD },
    { minX: 1.05, maxX: 2.3, minY: -0.92, maxY: -0.44, minZ: -halfD, maxZ: halfD },
  ].map((b) => ({
    ...b,
    minX: (b.minX / 5.6) * worldWidth,
    maxX: (b.maxX / 5.6) * worldWidth,
    minY: (b.minY / 2.0) * worldHeight,
    maxY: (b.maxY / 2.0) * worldHeight,
  }));
}

/**
 * Resolves PBD collision of a single sphere-node against an axis-aligned 3D collider box.
 */
export function resolvePointAgainstBox(
  positions: Float32Array,
  idx3: number,
  radius: number,
  box: BoxCollider3D
): boolean {
  const px = positions[idx3];
  const py = positions[idx3 + 1];
  const pz = positions[idx3 + 2];

  const cx = clamp(px, box.minX, box.maxX);
  const cy = clamp(py, box.minY, box.maxY);
  const cz = clamp(pz, box.minZ, box.maxZ);

  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;
  const distSq = dx * dx + dy * dy + dz * dz;

  if (distSq >= radius * radius) return false;

  if (distSq > 1e-10) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    positions[idx3] += (dx / dist) * push;
    positions[idx3 + 1] += (dy / dist) * push;
    positions[idx3 + 2] += (dz / dist) * push;
    return true;
  }

  // Deep penetration inside box: push out toward nearest face (prefer top +Y so ropes drape on letter crowns)
  const toTop = box.maxY + radius - py;
  const toBottom = py - (box.minY - radius);
  const toFront = box.maxZ + radius - pz;
  const toBack = pz - (box.minZ - radius);
  const toRight = box.maxX + radius - px;
  const toLeft = px - (box.minX - radius);

  const minPush = Math.min(toTop, toBottom, toFront, toBack, toRight, toLeft);
  if (minPush === toTop) positions[idx3 + 1] = box.maxY + radius;
  else if (minPush === toFront) positions[idx3 + 2] = box.maxZ + radius;
  else if (minPush === toBack) positions[idx3 + 2] = box.minZ - radius;
  else if (minPush === toRight) positions[idx3] = box.maxX + radius;
  else if (minPush === toLeft) positions[idx3] = box.minX - radius;
  else positions[idx3 + 1] = box.minY - radius;
  return true;
}

/**
 * Initializes multi-strand falling PBD ropes positioned above the 3D text span.
 */
export function createRopeSystem(config: Partial<RopeConfig> = {}): RopeState {
  const strands = Math.max(2, Math.min(12, config.strands ?? 7));
  const nodesPerStrand = Math.max(10, config.nodesPerStrand ?? 26);
  const spacing = config.spacing ?? 0.145;
  const radius = config.radius ?? 0.048;
  const widthSpan = config.widthSpan ?? 4.9;
  const inletY = config.inletY ?? 2.35;

  const total = strands * nodesPerStrand;
  const positions = new Float32Array(total * 3);
  const previous = new Float32Array(total * 3);
  const invMass = new Float32Array(total);
  const anchors = new Float32Array(strands * 3);

  const rand = createSeededRandom(4042026);

  for (let s = 0; s < strands; s++) {
    const frac = strands === 1 ? 0.5 : s / (strands - 1);
    const ax = (frac - 0.5) * widthSpan + (rand() - 0.5) * 0.14;
    const ay = inletY + (rand() - 0.5) * 0.2;
    // Stagger front/back Z around letters + gentle circular inlet orbit
    const az = ((s % 3) - 1) * 0.2 + (rand() - 0.5) * 0.08;

    anchors[s * 3] = ax;
    anchors[s * 3 + 1] = ay;
    anchors[s * 3 + 2] = az;

    const curlDirection = s % 2 === 0 ? 1 : -1;
    const coilRadius = 0.085 + rand() * 0.055;

    for (let n = 0; n < nodesPerStrand; n++) {
      const idx = s * nodesPerStrand + n;
      const i3 = idx * 3;
      // Spiral coiled rest distribution (reminiscent of mrdoob Day 4 wool spooling from inlet)
      const coilTheta = n * 0.72 * curlDirection + s * 1.4;
      const envelope = Math.min(1, n / 4);
      const x = ax + Math.cos(coilTheta) * coilRadius * envelope;
      const y = ay - n * (spacing * 0.36);
      const z = az + Math.sin(coilTheta) * coilRadius * 1.15 * envelope;
      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;
      previous[i3] = x;
      previous[i3 + 1] = y;
      previous[i3 + 2] = z;
      invMass[idx] = n === 0 ? 0 : 1;
    }
  }

  return {
    strands,
    nodesPerStrand,
    spacing,
    radius,
    positions,
    previous,
    invMass,
    anchors,
  };
}

/**
 * Steps PBD rope simulation with stretch + bend constraints, wind/pointer impulse,
 * 3D text box collision, and floor contact.
 */
export function stepRopeSimulation(
  state: RopeState,
  colliders: readonly BoxCollider3D[],
  dt: number,
  options: {
    gravity?: number;
    damping?: number;
    substeps?: number;
    floorY?: number;
    pointerWorldX?: number;
    pointerWorldY?: number;
    pointerActive?: boolean;
    timeSec?: number;
  } = {}
): { contactCount: number } {
  const safeDt = clamp(dt, 0.001, 0.033);
  const gravity = options.gravity ?? -9.8;
  const damping = options.damping ?? 0.985;
  const substeps = options.substeps ?? 7;
  const floorY = options.floorY ?? -1.24;
  const pointerActive = Boolean(options.pointerActive);
  const px = options.pointerWorldX ?? 0;
  const py = options.pointerWorldY ?? 0;
  const timeSec = options.timeSec ?? 0;

  const { strands, nodesPerStrand, spacing, radius, positions, previous, invMass, anchors } = state;
  const total = strands * nodesPerStrand;

  // Verlet integration
  for (let i = 0; i < total; i++) {
    if (invMass[i] === 0) continue;
    const i3 = i * 3;
    const x = positions[i3];
    const y = positions[i3 + 1];
    const z = positions[i3 + 2];

    let vx = (x - previous[i3]) * damping;
    let vy = (y - previous[i3 + 1]) * damping;
    let vz = (z - previous[i3 + 2]) * damping;

    // Gentle wandering inlet motion + ambient studio twist curl (mrdoob Day 4 feel)
    const s = Math.floor(i / nodesPerStrand);
    const localNode = i % nodesPerStrand;
    const wanderPhase = timeSec * 0.85 + s * 1.25;
    const curlDir = s % 2 === 0 ? 1 : -1;
    const breeze =
      Math.sin(wanderPhase + y * 0.75) * 0.52 +
      Math.cos(localNode * 0.6 + timeSec * 0.9 * curlDir) * 0.34;
    const zSwirl = Math.sin(localNode * 0.55 + wanderPhase * curlDir) * 0.36;
    vx += breeze * safeDt * safeDt;
    vy += gravity * safeDt * safeDt;
    vz += zSwirl * safeDt * safeDt;

    // Interactive pointer repulsion/brush wave when cursor moves near ropes
    if (pointerActive) {
      const dx = x - px;
      const dy = y - py;
      const distSq = dx * dx + dy * dy;
      if (distSq < 1.35 && distSq > 1e-5) {
        const dist = Math.sqrt(distSq);
        const push = (1 - dist / 1.16) * 0.016;
        vx += (dx / dist) * push;
        vy += (dy / dist) * push * 0.45;
        vz += 0.008 * (1 - dist / 1.16);
      }
    }

    previous[i3] = x;
    previous[i3 + 1] = y;
    previous[i3 + 2] = z;

    positions[i3] = x + vx;
    positions[i3 + 1] = y + vy;
    positions[i3 + 2] = z + vz;
  }

  let contactCount = 0;

  // Constraint + obstacle projection substeps
  for (let step = 0; step < substeps; step++) {
    for (let s = 0; s < strands; s++) {
      const base = s * nodesPerStrand;
      // Gently wander top anchor orbit per mrdoob Day 4 rope inlet
      const orbitAngle = timeSec * 0.25 + s * 1.3;
      positions[base * 3] = anchors[s * 3] + Math.sin(orbitAngle) * 0.09;
      positions[base * 3 + 1] = anchors[s * 3 + 1];
      positions[base * 3 + 2] = anchors[s * 3 + 2] + Math.cos(orbitAngle) * 0.09;

      // 1-hop stretch constraint
      for (let n = 0; n < nodesPerStrand - 1; n++) {
        const a = base + n;
        const b = a + 1;
        const wa = invMass[a];
        const wb = invMass[b];
        const wSum = wa + wb;
        if (wSum === 0) continue;

        const ia = a * 3;
        const ib = b * 3;
        const dx = positions[ib] - positions[ia];
        const dy = positions[ib + 1] - positions[ia + 1];
        const dz = positions[ib + 2] - positions[ia + 2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const diff = (dist - spacing) / (dist * wSum);

        positions[ia] += dx * diff * wa;
        positions[ia + 1] += dy * diff * wa;
        positions[ia + 2] += dz * diff * wa;
        positions[ib] -= dx * diff * wb;
        positions[ib + 1] -= dy * diff * wb;
        positions[ib + 2] -= dz * diff * wb;
      }

      // 2-hop bend stiffness (calibrates wool softness & natural curl over letter bevels)
      const bendStrength = 0.048;
      for (let n = 0; n < nodesPerStrand - 2; n++) {
        const a = base + n;
        const b = a + 2;
        const wa = invMass[a];
        const wb = invMass[b];
        const wSum = wa + wb;
        if (wSum === 0) continue;

        const ia = a * 3;
        const ib = b * 3;
        const dx = positions[ib] - positions[ia];
        const dy = positions[ib + 1] - positions[ia + 1];
        const dz = positions[ib + 2] - positions[ia + 2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const target = spacing * 1.88;
        if (dist < target) {
          const diff = ((dist - target) / (dist * wSum)) * bendStrength;
          positions[ia] += dx * diff * wa;
          positions[ia + 1] += dy * diff * wa;
          positions[ia + 2] += dz * diff * wa;
          positions[ib] -= dx * diff * wb;
          positions[ib + 1] -= dy * diff * wb;
          positions[ib + 2] -= dz * diff * wb;
        }
      }
    }

    // 3D text colliders & floor clamp: exact 3-ply outer envelope (plyOrbit 0.45r + plyRadius 0.55r) * 1.05 + 0.003
    const outerRadius = radius * 1.05 + 0.003;
    const lastSubstep = step === substeps - 1;
    const segmentTs = [0.18, 0.34, 0.5, 0.66, 0.82];

    const projectSegmentsAndNodes = (recordStats: boolean) => {
      for (let s = 0; s < strands; s++) {
        const base = s * nodesPerStrand;
        for (let n = 0; n < nodesPerStrand - 1; n++) {
          const idxA = base + n;
          const idxB = idxA + 1;
          const wa = invMass[idxA];
          const wb = invMass[idxB];
          if (wa === 0 && wb === 0) continue;

          const ia = idxA * 3;
          const ib = idxB * 3;
          for (let sampleIdx = 0; sampleIdx < segmentTs.length; sampleIdx++) {
            const tSeg = segmentTs[sampleIdx];
            const sx = positions[ia] + (positions[ib] - positions[ia]) * tSeg;
            const sy = positions[ia + 1] + (positions[ib + 1] - positions[ia + 1]) * tSeg;
            const sz = positions[ia + 2] + (positions[ib + 2] - positions[ia + 2]) * tSeg;

            for (let c = 0; c < colliders.length; c++) {
              const box = colliders[c];
              if (
                sx + outerRadius < box.minX ||
                sx - outerRadius > box.maxX ||
                sy + outerRadius < box.minY ||
                sy - outerRadius > box.maxY ||
                sz + outerRadius < box.minZ ||
                sz - outerRadius > box.maxZ
              ) {
                continue;
              }
              const cx = clamp(sx, box.minX, box.maxX);
              const cy = clamp(sy, box.minY, box.maxY);
              const cz = clamp(sz, box.minZ, box.maxZ);
              const dx = sx - cx;
              const dy = sy - cy;
              const dz = sz - cz;
              const distSq = dx * dx + dy * dy + dz * dz;
              if (distSq >= outerRadius * outerRadius) continue;

              let pushX = 0;
              let pushY = 0;
              let pushZ = 0;
              if (distSq > 1e-10) {
                const dist = Math.sqrt(distSq);
                const push = outerRadius - dist;
                pushX = (dx / dist) * push;
                pushY = (dy / dist) * push;
                pushZ = (dz / dist) * push;
              } else {
                const toTop = box.maxY + outerRadius - sy;
                const toBottom = sy - (box.minY - outerRadius);
                const toFront = box.maxZ + outerRadius - sz;
                const toBack = sz - (box.minZ - outerRadius);
                const toRight = box.maxX + outerRadius - sx;
                const toLeft = sx - (box.minX - outerRadius);
                const minPush = Math.min(toTop, toBottom, toFront, toBack, toRight, toLeft);
                if (minPush === toTop) pushY = toTop;
                else if (minPush === toFront) pushZ = toFront;
                else if (minPush === toBack) pushZ = -toBack;
                else if (minPush === toRight) pushX = toRight;
                else if (minPush === toLeft) pushX = -toLeft;
                else pushY = -toBottom;
              }

              const wA = wa * (1 - tSeg);
              const wB = wb * tSeg;
              const wTot = wA + wB;
              if (wTot > 0) {
                const fA = wA / wTot;
                const fB = wB / wTot;
                positions[ia] += pushX * fA;
                positions[ia + 1] += pushY * fA;
                positions[ia + 2] += pushZ * fA;
                positions[ib] += pushX * fB;
                positions[ib + 1] += pushY * fB;
                positions[ib + 2] += pushZ * fB;
              }
            }
          }
        }
      }

      for (let i = 0; i < total; i++) {
        if (invMass[i] === 0) continue;
        const i3 = i * 3;

        for (let c = 0; c < colliders.length; c++) {
          const box = colliders[c];
          if (
            positions[i3] + outerRadius < box.minX ||
            positions[i3] - outerRadius > box.maxX ||
            positions[i3 + 1] + outerRadius < box.minY ||
            positions[i3 + 1] - outerRadius > box.maxY ||
            positions[i3 + 2] + outerRadius < box.minZ ||
            positions[i3 + 2] - outerRadius > box.maxZ
          ) {
            continue;
          }
          if (resolvePointAgainstBox(positions, i3, outerRadius, box) && recordStats) {
            contactCount++;
            previous[i3] = previous[i3] + (positions[i3] - previous[i3]) * 0.25;
            previous[i3 + 2] = previous[i3 + 2] + (positions[i3 + 2] - previous[i3 + 2]) * 0.25;
          }
        }

        if (positions[i3 + 1] < floorY + outerRadius) {
          positions[i3 + 1] = floorY + outerRadius;
          if (recordStats) {
            previous[i3] = previous[i3] + (positions[i3] - previous[i3]) * 0.35;
            previous[i3 + 2] = previous[i3 + 2] + (positions[i3 + 2] - previous[i3 + 2]) * 0.35;
          }
        }
      }
    };

    projectSegmentsAndNodes(lastSubstep);
  }

  // Final post-substep pass at exact 3-ply outer envelope so yarn kisses letters without clipping
  const finalOuterRadius = radius * 1.05 + 0.003;
  const finalSegmentTs = [0.2, 0.4, 0.6, 0.8];
  for (let pass = 0; pass < 2; pass++) {
    for (let s = 0; s < strands; s++) {
      const base = s * nodesPerStrand;
      for (let n = 0; n < nodesPerStrand - 1; n++) {
        const idxA = base + n;
        const idxB = idxA + 1;
        const wa = invMass[idxA];
        const wb = invMass[idxB];
        if (wa === 0 && wb === 0) continue;
        const ia = idxA * 3;
        const ib = idxB * 3;
        for (let tIdx = 0; tIdx < finalSegmentTs.length; tIdx++) {
          const tSeg = finalSegmentTs[tIdx];
          const sx = positions[ia] + (positions[ib] - positions[ia]) * tSeg;
          const sy = positions[ia + 1] + (positions[ib + 1] - positions[ia + 1]) * tSeg;
          const sz = positions[ia + 2] + (positions[ib + 2] - positions[ia + 2]) * tSeg;
          for (let c = 0; c < colliders.length; c++) {
            const box = colliders[c];
            if (
              sx + finalOuterRadius < box.minX ||
              sx - finalOuterRadius > box.maxX ||
              sy + finalOuterRadius < box.minY ||
              sy - finalOuterRadius > box.maxY ||
              sz + finalOuterRadius < box.minZ ||
              sz - finalOuterRadius > box.maxZ
            ) {
              continue;
            }
            const cx = clamp(sx, box.minX, box.maxX);
            const cy = clamp(sy, box.minY, box.maxY);
            const cz = clamp(sz, box.minZ, box.maxZ);
            const dx = sx - cx;
            const dy = sy - cy;
            const dz = sz - cz;
            const distSq = dx * dx + dy * dy + dz * dz;
            if (distSq >= finalOuterRadius * finalOuterRadius) continue;
            const dist = distSq > 1e-10 ? Math.sqrt(distSq) : 0;
            let pushX = 0;
            let pushY = 0;
            let pushZ = 0;
            if (dist > 0) {
              const push = finalOuterRadius - dist;
              pushX = (dx / dist) * push;
              pushY = (dy / dist) * push;
              pushZ = (dz / dist) * push;
            } else {
              pushY = box.maxY + finalOuterRadius - sy;
            }
            const wA = wa * (1 - tSeg);
            const wB = wb * tSeg;
            const wTot = wA + wB;
            if (wTot > 0) {
              const fA = wA / wTot;
              const fB = wB / wTot;
              positions[ia] += pushX * fA;
              positions[ia + 1] += pushY * fA;
              positions[ia + 2] += pushZ * fA;
              positions[ib] += pushX * fB;
              positions[ib + 1] += pushY * fB;
              positions[ib + 2] += pushZ * fB;
            }
          }
        }
      }
    }

    for (let i = 0; i < total; i++) {
      if (invMass[i] === 0) continue;
      const i3 = i * 3;
      for (let c = 0; c < colliders.length; c++) {
        const box = colliders[c];
        if (
          positions[i3] + finalOuterRadius < box.minX ||
          positions[i3] - finalOuterRadius > box.maxX ||
          positions[i3 + 1] + finalOuterRadius < box.minY ||
          positions[i3 + 1] - finalOuterRadius > box.maxY ||
          positions[i3 + 2] + finalOuterRadius < box.minZ ||
          positions[i3 + 2] - finalOuterRadius > box.maxZ
        ) {
          continue;
        }
        resolvePointAgainstBox(positions, i3, finalOuterRadius, box);
      }
      if (positions[i3 + 1] < floorY + finalOuterRadius) {
        positions[i3 + 1] = floorY + finalOuterRadius;
      }
    }
  }

  return { contactCount };
}

/**
 * Spatial hover & botanical moss growth field over normalized UV [0..1] x [0..1].
 * Neutral (0) everywhere by default; blooms locally where the footer/text is hovered.
 */
export function createHoverField(cols = 32, rows = 12): HoverField {
  return {
    cols,
    rows,
    values: new Float32Array(cols * rows),
  };
}

export function stepHoverField(
  field: HoverField,
  isHovered: boolean,
  hoverU: number,
  hoverV: number,
  dt: number,
  brushIntensity = 1
): { meanActivation: number; peakActivation: number } {
  const safeDt = clamp(dt, 0.001, 0.05);
  const { cols, rows, values } = field;
  const cu = hoverU;
  const cv = hoverV;
  const intensity = clamp(brushIntensity, 0, 1);

  // Fast, responsive bloom under cursor + natural living trail decay when sweeping away
  const growStep = clamp(8.5 * safeDt, 0, 1);
  const decayHovered = 1.55 * safeDt;
  const decayRest = 2.1 * safeDt;

  let sum = 0;
  let peak = 0;

  for (let y = 0; y < rows; y++) {
    const v = (y + 0.5) / rows;
    for (let x = 0; x < cols; x++) {
      const u = (x + 0.5) / cols;
      const idx = y * cols + x;
      let val = values[idx];

      if (isHovered && intensity > 0) {
        // Aspect-balanced radial brush (~1 letter radius around raycasted cursor hit)
        const du = (u - cu) * 3.85;
        const dv = (v - cv) * 1.45;
        const distSq = du * du + dv * dv;
        const localBrush = intensity * Math.exp(-distSq * 1.35);
        const target = localBrush < 0.01 ? 0 : localBrush;

        if (val < target) {
          val = Math.min(target, val + (target - val) * growStep);
        } else {
          val = Math.max(target, val - decayHovered);
        }
      } else {
        val = Math.max(0, val - decayRest);
      }

      values[idx] = val;
      sum += val;
      if (val > peak) peak = val;
    }
  }

  return {
    meanActivation: sum / (cols * rows),
    peakActivation: peak,
  };
}

export function sampleHoverField(field: HoverField, u: number, v: number): number {
  const fx = clamp(u, 0, 0.9999) * (field.cols - 1);
  const fy = clamp(v, 0, 0.9999) * (field.rows - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(field.cols - 1, x0 + 1);
  const y1 = Math.min(field.rows - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;

  const v00 = field.values[y0 * field.cols + x0];
  const v10 = field.values[y0 * field.cols + x1];
  const v01 = field.values[y1 * field.cols + x0];
  const v11 = field.values[y1 * field.cols + x1];

  const top = v00 + (v10 - v00) * tx;
  const bot = v01 + (v11 - v01) * tx;
  return top + (bot - top) * ty;
}
