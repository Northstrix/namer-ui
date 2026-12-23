/**
 * Pure TypeScript Torus Knot Frenet-frame geometry & stud distribution math
 * for StuddedTorusKnot (inspired by Scott R McGann's Studded Torus Knot).
 */

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface TorusKnotFrame {
  point: Vec3Tuple;
  tangent: Vec3Tuple;
  normal: Vec3Tuple;
  binormal: Vec3Tuple;
}

export interface StudInstanceData {
  position: Vec3Tuple;
  normal: Vec3Tuple;
  collarPosition: Vec3Tuple;
  ringIndex: number;
  radialIndex: number;
}

export interface TorusKnotSpec {
  p: number;
  q: number;
  radius: number;
  tube: number;
  studRows: number;
  studPerRing: number;
  studHeight: number;
  studRadius: number;
}

export function clampNum(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return v < min ? min : v > max ? max : v;
}

export function normalizeVec3(v: Vec3Tuple): Vec3Tuple {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-8) return { x: 0, y: 1, z: 0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function crossVec3(a: Vec3Tuple, b: Vec3Tuple): Vec3Tuple {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function dotVec3(a: Vec3Tuple, b: Vec3Tuple): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/**
 * Matches Three.js TorusKnotGeometry curve equation so studs align flush with the tube mesh.
 */
export function evaluateTorusKnotPoint(
  u: number,
  p: number,
  q: number,
  radius: number
): Vec3Tuple {
  const cu = Math.cos(u);
  const su = Math.sin(u);
  const quOverP = (q / p) * u;
  const cs = Math.cos(quOverP);

  return {
    x: radius * (2 + cs) * 0.5 * cu,
    y: radius * (2 + cs) * 0.5 * su,
    z: radius * Math.sin(quOverP) * 0.5,
  };
}

/**
 * Computes orthonormal Frenet-style frame (tangent, normal, binormal) on the (p, q) torus knot curve.
 */
export function computeTorusKnotFrame(
  u: number,
  p: number,
  q: number,
  radius: number
): TorusKnotFrame {
  const eps = 1e-3;
  const p0 = evaluateTorusKnotPoint(u - eps, p, q, radius);
  const pCenter = evaluateTorusKnotPoint(u, p, q, radius);
  const p1 = evaluateTorusKnotPoint(u + eps, p, q, radius);

  const tangent = normalizeVec3({
    x: p1.x - p0.x,
    y: p1.y - p0.y,
    z: p1.z - p0.z,
  });

  // Secondary reference vector pointing roughly away from curve origin (matching Three.js TubeGeometry fallback)
  let normalCand = normalizeVec3({
    x: pCenter.x + p1.x - p0.x * 0.0,
    y: pCenter.y,
    z: pCenter.z,
  });

  // Project normal perpendicular to tangent
  const d = dotVec3(normalCand, tangent);
  normalCand = normalizeVec3({
    x: normalCand.x - tangent.x * d,
    y: normalCand.y - tangent.y * d,
    z: normalCand.z - tangent.z * d,
  });

  if (Math.hypot(normalCand.x, normalCand.y, normalCand.z) < 1e-4) {
    const ref = Math.abs(tangent.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
    normalCand = normalizeVec3(crossVec3(tangent, ref));
  }

  const binormal = normalizeVec3(crossVec3(tangent, normalCand));
  const normal = normalizeVec3(crossVec3(binormal, tangent));

  return { point: pCenter, tangent, normal, binormal };
}

export function clampTorusKnotSpec(input: Partial<TorusKnotSpec>): TorusKnotSpec {
  return {
    p: Math.round(clampNum(input.p ?? 2, 1, 9)),
    q: Math.round(clampNum(input.q ?? 3, 1, 13)),
    radius: clampNum(input.radius ?? 1.0, 0.4, 2.2),
    tube: clampNum(input.tube ?? 0.34, 0.12, 0.72),
    studRows: Math.round(clampNum(input.studRows ?? 44, 12, 96)),
    studPerRing: Math.round(clampNum(input.studPerRing ?? 6, 3, 12)),
    studHeight: clampNum(input.studHeight ?? 0.24, 0.06, 0.65),
    studRadius: clampNum(input.studRadius ?? 0.11, 0.04, 0.32),
  };
}

/**
 * Generates evenly distributed staggered stud & collar ring transforms along the knot surface.
 */
export function generateStudTransforms(
  rawSpec: Partial<TorusKnotSpec>
): StudInstanceData[] {
  const spec = clampTorusKnotSpec(rawSpec);
  const instances: StudInstanceData[] = [];
  const fullCycle = Math.PI * 2 * spec.p;

  for (let i = 0; i < spec.studRows; i++) {
    const u = (i / spec.studRows) * fullCycle;
    const frame = computeTorusKnotFrame(u, spec.p, spec.q, spec.radius);
    const staggerOffset = (i % 2) * (Math.PI / spec.studPerRing);

    for (let j = 0; j < spec.studPerRing; j++) {
      const phi = (j / spec.studPerRing) * Math.PI * 2 + staggerOffset;
      const cosPhi = Math.cos(phi);
      const sinPhi = Math.sin(phi);

      const radialDir: Vec3Tuple = normalizeVec3({
        x: frame.normal.x * cosPhi + frame.binormal.x * sinPhi,
        y: frame.normal.y * cosPhi + frame.binormal.y * sinPhi,
        z: frame.normal.z * cosPhi + frame.binormal.z * sinPhi,
      });

      // Embed base slightly inside tube surface (-0.015) so studs seat seamlessly without floating gaps
      const collarDist = spec.tube * 0.985;
      const studDist = spec.tube + spec.studHeight * 0.44;

      instances.push({
        position: {
          x: frame.point.x + radialDir.x * studDist,
          y: frame.point.y + radialDir.y * studDist,
          z: frame.point.z + radialDir.z * studDist,
        },
        collarPosition: {
          x: frame.point.x + radialDir.x * collarDist,
          y: frame.point.y + radialDir.y * collarDist,
          z: frame.point.z + radialDir.z * collarDist,
        },
        normal: radialDir,
        ringIndex: i,
        radialIndex: j,
      });
    }
  }

  return instances;
}

export interface StarPointSpec {
  x: number;
  y: number;
  z: number;
  size: number;
  phase: number;
  brightness: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clampStarCount(count: number): number {
  if (!Number.isFinite(count)) return 240;
  return Math.round(clampNum(count, 0, 1200));
}

/**
 * Generates deterministic 3D celestial star coordinates orbiting outside the torus knot silhouette.
 */
export function generateStarField(
  count = 240,
  minRadius = 2.35,
  maxRadius = 4.65,
  seed = 1337
): StarPointSpec[] {
  const safeCount = clampStarCount(count);
  const safeMin = clampNum(minRadius, 1.5, 10);
  const safeMax = clampNum(maxRadius, safeMin + 0.25, 18);
  const rand = mulberry32(seed);
  const stars: StarPointSpec[] = [];

  for (let i = 0; i < safeCount; i++) {
    const u = rand();
    const v = rand();
    const w = rand();

    const cosTheta = 2 * u - 1;
    const sinTheta = Math.sqrt(Math.max(0, 1 - cosTheta * cosTheta));
    const phi = v * Math.PI * 2;
    const r = safeMin + Math.cbrt(w) * (safeMax - safeMin);

    stars.push({
      x: r * sinTheta * Math.cos(phi),
      y: r * sinTheta * Math.sin(phi),
      z: r * cosTheta,
      size: 0.75 + rand() * 1.45,
      phase: rand() * Math.PI * 2,
      brightness: 0.52 + rand() * 0.48,
    });
  }

  return stars;
}

