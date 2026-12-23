/**
 * Clean-room WebGL2 Matrix Pages flip simulation (from sankimaster/enpixelment-open)
 * paired with physical pointer spring tilt & holographic prism sheen math (learned from dmitrykurash/holospot).
 */

export const ENPIXELMENT_CELL_FLOATS = 8;
export const ENPIXELMENT_MAX_COLS = 96;
export const ENPIXELMENT_SIM_ASPECT = 2;
export const ENPIXELMENT_RING = 1;
export const ENPIXELMENT_MAX_CELLS =
  (ENPIXELMENT_MAX_COLS + 2 * ENPIXELMENT_RING) *
  (ENPIXELMENT_MAX_COLS + 2 * ENPIXELMENT_RING) *
  ENPIXELMENT_SIM_ASPECT;
export const ENPIXELMENT_CELL_TEX_WIDTH = 1024;
export const ENPIXELMENT_PALETTE_SIZE = 20;
export const ENPIXELMENT_UNIFORM_FLOATS = 24 + ENPIXELMENT_PALETTE_SIZE * 4;

/**
 * Exact 20-color default palette for Enpixelment Matrix Pages.
 */
export const ENPIXELMENT_DEFAULT_PALETTE: readonly string[] = [
  "#8740F2",
  "#493FF3",
  "#CE40F4",
  "#F24079",
  "#A6F43E",
  "#3FF358",
  "#41F2DE",
  "#40A4F3",
  "#F2EA41",
  "#F48B3D",
  "#BC40F2",
  "#7F3FF3",
  "#F440E4",
  "#F24044",
  "#6FF43E",
  "#3FF38E",
  "#41D1F2",
  "#406EF3",
  "#C5F241",
  "#F4C23D",
];

export function hexToNormalizedRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [0.53, 0.25, 0.95, 1];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255, 1];
}

export function writePaletteUniforms(
  palette: readonly string[] | undefined,
  target: Float32Array,
  floatOffset = 16
): void {
  const source = palette && palette.length > 0 ? palette : ENPIXELMENT_DEFAULT_PALETTE;
  for (let i = 0; i < ENPIXELMENT_PALETTE_SIZE; i++) {
    const hex = source[i % source.length];
    const [r, g, b, a] = hexToNormalizedRgba(hex);
    const idx = floatOffset + i * 4;
    target[idx] = r;
    target[idx + 1] = g;
    target[idx + 2] = b;
    target[idx + 3] = a;
  }
}

const DIRS: readonly [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export interface MatrixPagesSimParams {
  cols: number;
  density: number;
  rate: number;
  duration: number;
  recolor: number;
  seed: number;
}

export interface MatrixPagesMove {
  from: number;
  to: number;
  dx: number;
  dy: number;
  t: number;
  toIdx: number;
}

export interface HoloSpringTilt {
  rx: number;
  ry: number;
  vx: number;
  vy: number;
  pointerU: number;
  pointerV: number;
  holoAngle: number;
  glareStrength: number;
}

export function hashSeedKey(...parts: number[]): number {
  let h = 2166136261 >>> 0;
  for (const p of parts) {
    h ^= p >>> 0;
    h = Math.imul(h, 16777619) >>> 0;
    h ^= h >>> 13;
  }
  return h >>> 0;
}

export function makeMatrixRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function computeMatrixGridFit(
  width: number,
  height: number,
  cols: number
): { rows: number; cell: number; ox: number; oy: number } {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const safeCols = Math.max(4, Math.min(ENPIXELMENT_MAX_COLS, Math.round(cols)));
  const rows = Math.max(1, Math.round((safeCols * safeH) / safeW));
  const cell = Math.min(safeW / safeCols, safeH / rows);
  return {
    rows,
    cell,
    ox: (safeW - safeCols * cell) / 2,
    oy: (safeH - rows * cell) / 2,
  };
}

export function computeMatrixSimRows(cols: number): number {
  return Math.min(
    Math.ceil(cols * ENPIXELMENT_SIM_ASPECT),
    Math.floor(ENPIXELMENT_MAX_CELLS / cols)
  );
}

export function createMatrixFlipSim(
  cols: number,
  rows: number,
  seed: number,
  initialDensity = 0.35
) {
  const rng = makeMatrixRng(hashSeedKey(seed, cols, 1));
  const n = cols * rows;
  const occ = new Uint8Array(n);
  const idx = new Float32Array(n);
  const moves: MatrixPagesMove[] = [];
  let pieces = 0;

  function fill(density: number, tries: number) {
    const target = Math.round(n * Math.max(0.05, Math.min(0.88, density)));
    for (let t = 0; t < tries && pieces !== target; t++) {
      const i = (rng() * n) | 0;
      if (pieces < target && occ[i] === 0) {
        occ[i] = 1;
        idx[i] = rng();
        pieces++;
      } else if (pieces > target && occ[i] === 1) {
        occ[i] = 0;
        pieces--;
      }
    }
  }

  fill(initialDensity, n * 10);

  return {
    cols,
    rows,
    cells: n,
    getActiveMovesCount: () => moves.length,
    getOccupiedCount: () => pieces,
    step(dt: number, params: { density: number; rate: number; duration: number; recolor: number }) {
      const dur = Math.max(params.duration, 0.05);
      for (let m = moves.length - 1; m >= 0; m--) {
        const mv = moves[m];
        mv.t += dt / dur;
        if (mv.t >= 1) {
          occ[mv.from] = 0;
          occ[mv.to] = 1;
          idx[mv.to] = mv.toIdx;
          moves.splice(m, 1);
        }
      }

      fill(params.density, 80);
      const pStart = 1 - Math.exp(-Math.max(0, params.rate) * dt);
      if (pStart <= 0) return;

      for (let i = 0; i < n; i++) {
        if (occ[i] !== 1 || rng() >= pStart) continue;
        const d = DIRS[(rng() * 4) | 0];
        const x = (i % cols) + d[0];
        const y = ((i / cols) | 0) + d[1];
        if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
        const j = y * cols + x;
        if (occ[j] !== 0) continue;
        occ[i] = 2;
        occ[j] = 2;
        moves.push({
          from: i,
          to: j,
          dx: d[0],
          dy: d[1],
          t: 0,
          toIdx: rng() < params.recolor ? rng() : idx[i],
        });
      }
    },
    write(out: Float32Array) {
      out.fill(0, 0, n * ENPIXELMENT_CELL_FLOATS);
      for (let i = 0; i < n; i++) {
        if (occ[i] === 1) {
          out[i * ENPIXELMENT_CELL_FLOATS] = 1;
          out[i * ENPIXELMENT_CELL_FLOATS + 1] = idx[i];
        }
      }
      for (const mv of moves) {
        const a = mv.from * ENPIXELMENT_CELL_FLOATS;
        out[a] = 2;
        out[a + 1] = idx[mv.from];
        out[a + 2] = mv.toIdx;
        out[a + 3] = mv.t;
        out[a + 4] = mv.dx;
        out[a + 5] = mv.dy;
        out[mv.to * ENPIXELMENT_CELL_FLOATS] = 3;
      }
    },
  };
}

/**
 * Critically damped physical tilt spring + prism diffraction shift (holospot-inspired).
 */
export function stepHoloSpringTilt(
  current: HoloSpringTilt,
  targetNormX: number,
  targetNormY: number,
  isHovered: boolean,
  maxTiltDeg: number,
  dt: number
): HoloSpringTilt {
  const safeDt = Math.max(0.001, Math.min(0.05, dt));
  const targetRx = isHovered ? -targetNormY * maxTiltDeg : 0;
  const targetRy = isHovered ? targetNormX * maxTiltDeg : 0;

  const stiffness = 175;
  const damping = 18;

  const ax = stiffness * (targetRx - current.rx) - damping * current.vx;
  const ay = stiffness * (targetRy - current.ry) - damping * current.vy;

  const vx = current.vx + ax * safeDt;
  const vy = current.vy + ay * safeDt;
  const rx = current.rx + vx * safeDt;
  const ry = current.ry + vy * safeDt;

  const targetU = isHovered ? 0.5 + targetNormX * 0.5 : 0.5;
  const targetV = isHovered ? 0.5 + targetNormY * 0.5 : 0.5;
  const blend = Math.min(1, safeDt * 12);

  const pointerU = current.pointerU + (targetU - current.pointerU) * blend;
  const pointerV = current.pointerV + (targetV - current.pointerV) * blend;
  const holoAngle = 115 + ry * 4.5 - rx * 3.5;
  const glareTarget = isHovered ? Math.min(1, 0.35 + Math.hypot(rx, ry) / Math.max(1, maxTiltDeg)) : 0;
  const glareStrength = current.glareStrength + (glareTarget - current.glareStrength) * blend;

  return { rx, ry, vx, vy, pointerU, pointerV, holoAngle, glareStrength };
}

/**
 * Verbatim GLSL ES 3.00 shaders derived from sankimaster/enpixelment-open (matrix-pages).
 */
export const MATRIX_PAGES_VERT = `#version 300 es
precision highp float;
precision highp int;

void main() {
    uint vi = uint(gl_VertexID);
    vec2 p[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
    gl_Position = vec4(p[vi], 0.0, 1.0);
    gl_Position.yz = vec2(-gl_Position.y, gl_Position.z * 2.0 - gl_Position.w);
}`;

export const MATRIX_PAGES_FRAG = `#version 300 es
precision highp float;
precision highp int;

struct Uniforms {
    vec2 resolution;
    float unused_1_;
    float unused_2_;
    float cols;
    float gap;
    float radius;
    float flipHue;
    float flipRange;
    float flipShadow;
    float flipLift;
    float rows;
    float cellPx;
    float _pad_52_;
    vec2 origin;
    vec4 palette[20];
    vec4 matrixBgColor;
    vec4 idleTileColor;
};

struct Ctx {
    vec2 g;
    vec2 cell;
    vec2 local;
    vec2 grid;
    float aa;
    vec3 bg;
};

const float PI = 3.1415927;
layout(std140) uniform Uniforms_block_0Fragment { Uniforms _group_0_binding_0_fs; };
uniform highp sampler2D _group_0_binding_1_fs;
layout(location = 0) out vec4 _fs2p_location0;

float sd_rounded_box(vec2 p_1, vec2 b, float r) {
    float rc = min(r, min(b.x, b.y));
    vec2 q = ((abs(p_1) - b) + vec2(rc));
    return ((length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0)) - rc);
}

vec3 pal(float t) {
    int idx = int(floor(fract(t) * 20.0));
    idx = clamp(idx, 0, 19);
    return _group_0_binding_0_fs.palette[idx].rgb;
}

float cover(float d, float aa) {
    return (1.0 - smoothstep(-(aa), aa, d));
}

float in_grid(Ctx c_1) {
    bool local = all(greaterThanEqual(c_1.cell, vec2(0.0))) && all(lessThan(c_1.cell, c_1.grid));
    return (local ? 1.0 : 0.0);
}

float tile(Ctx c_2, float scale) {
    float h = max(((0.5 - (_group_0_binding_0_fs.gap * 0.5)) * scale), 0.001);
    float d = sd_rounded_box(c_2.local, vec2(h), _group_0_binding_0_fs.radius);
    return cover(d, c_2.aa) * in_grid(c_2);
}

int cell_slot(vec2 cell) {
    if (cell.x < -1.0 || cell.y < -1.0 || cell.x > _group_0_binding_0_fs.cols || cell.y > _group_0_binding_0_fs.rows) {
        return -1;
    }
    return ((((int(cell.y) + 1) * (int(_group_0_binding_0_fs.cols) + 2)) + int(cell.x)) + 1);
}

vec4 cell_texel(uint i) {
    uvec2 dims = uvec2(textureSize(_group_0_binding_1_fs, 0).xy);
    if (i >= (dims.x * dims.y)) {
        return vec4(0.0);
    }
    return texelFetch(_group_0_binding_1_fs, ivec2(uvec2((i % dims.x), (i / dims.x))), 0);
}

vec4 cell_a(vec2 cell_1) {
    int slot = cell_slot(cell_1);
    if (slot < 0) return vec4(0.0);
    return cell_texel(uint(slot) * 2u);
}

vec4 cell_b(vec2 cell_2) {
    int slot = cell_slot(cell_2);
    if (slot < 0) return vec4(0.0);
    return cell_texel((uint(slot) * 2u) + 1u);
}

vec3 algo_flip(Ctx c_3) {
    float _e3 = _group_0_binding_0_fs.gap;
    float lp = ((1.0 - _e3) * 0.9);
    float grad = (1.06 - (0.12 * (c_3.local.y + 0.5)));
    float baseTile = tile(c_3, 1.0);
    vec3 col = mix(c_3.bg, _group_0_binding_0_fs.idleTileColor.rgb, baseTile);

    vec4 ca = cell_a(c_3.cell);
    if (ca.x > 0.5 && ca.x < 1.5) {
        vec3 pCol = pal(_group_0_binding_0_fs.flipHue + ca.y * _group_0_binding_0_fs.flipRange);
        col = mix(col, pCol * grad, tile(c_3, 0.9));
    }

    for (int dy = -1; dy <= 1; dy++) {
        for (int dx = -1; dx <= 1; dx++) {
            vec2 sc = c_3.cell + vec2(float(dx), float(dy));
            vec4 ma = cell_a(sc);
            if (ma.x < 1.5 || ma.x > 2.5) continue;

            vec4 mb = cell_b(sc);
            vec2 dir = mb.xy;
            vec2 perp = vec2(-dir.y, dir.x);
            vec2 rel = c_3.g - (sc + vec2(0.5));
            float e = smoothstep(0.0, 1.0, ma.w);
            float th = PI * e;
            float ct = cos(th);
            float st = sin(th);
            float hinge = mix(lp * 0.5, 1.0 - lp * 0.5, e);
            float mid = hinge - (0.5 * lp) * ct;
            float sz = 1.0 + _group_0_binding_0_fs.flipLift * st;
            float hl = max((0.5 * lp) * abs(ct) * sz, 0.0005);
            float hw = (0.5 * lp) * sz;

            vec2 rs = rel - vec2(0.1, 0.14) * st;
            float sdShadow = sd_rounded_box(
                vec2(dot(rs, dir) - mid, dot(rs, perp)),
                vec2(hl + 0.2 * st, hw),
                _group_0_binding_0_fs.radius
            );
            float blur = 0.02 + 0.1 * st;
            col *= 1.0 - (0.6 * _group_0_binding_0_fs.flipShadow * st * (1.0 - smoothstep(-blur, blur, sdShadow)));

            float sdPage = sd_rounded_box(
                vec2(dot(rel, dir) - mid, dot(rel, perp)),
                vec2(hl, hw),
                _group_0_binding_0_fs.radius
            );
            float face = ct < 0.0 ? ma.z : ma.y;
            float shade = grad * mix(0.72, 1.0, abs(ct));
            vec3 fCol = pal(_group_0_binding_0_fs.flipHue + face * _group_0_binding_0_fs.flipRange);
            col = mix(col, fCol * shade, cover(sdPage, c_3.aa));
        }
    }
    return col;
}

void main() {
    vec4 pos = gl_FragCoord;
    float resY = _group_0_binding_0_fs.resolution.y;
    vec2 origin = _group_0_binding_0_fs.origin;
    float cellPx = _group_0_binding_0_fs.cellPx;
    vec2 g = (vec2(pos.x, resY - pos.y) - origin) / vec2(cellPx);
    vec2 grid = vec2(_group_0_binding_0_fs.cols, _group_0_binding_0_fs.rows);
    Ctx c_4 = Ctx(g, floor(g), fract(g) - vec2(0.5), grid, 1.0 / cellPx, _group_0_binding_0_fs.matrixBgColor.rgb);
    vec3 res = algo_flip(c_4);
    _fs2p_location0 = vec4(clamp(res, vec3(0.0), vec3(1.0)), 1.0);
}`;
