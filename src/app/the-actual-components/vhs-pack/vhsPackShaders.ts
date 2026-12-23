import type { VhsEffectKey } from "./vhsPackUtils";

export const VHS_VERTEX_SHADER = `varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const VHS_BASE_STAGE_FRAGMENT = `precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uHasImg;
uniform vec2 uScale;
uniform vec2 uRes;
uniform float uSq;
uniform float uPat;
uniform vec3 uDark;
uniform vec3 uLight;

void main() {
  vec2 fc = floor(gl_FragCoord.xy);
  float yTop = uRes.y - 1.0 - fc.y;
  float odd = mod(floor((fc.x + 0.5) / uSq) + floor((yTop + 0.5) / uSq), 2.0);
  vec3 base = mix(vec3(0.0), mix(uDark, uLight, odd), uPat);
  vec2 p = (vUv - 0.5) * uScale + 0.5;
  vec4 c = texture2D(uTex, p);
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  gl_FragColor = vec4(mix(base, c.rgb, c.a * inside * uHasImg), 1.0);
}`;

export const VHS_PASSTHROUGH_FRAGMENT = `precision highp float;
varying vec2 vUv;
uniform sampler2D tSrc;
void main() {
  gl_FragColor = vec4(texture2D(tSrc, vUv).rgb, 1.0);
}`;

export const VHS_GLSL_PREAMBLE = `precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform vec2 uResolution;
uniform sampler2D iChannel0;
uniform sampler2D uShapeMask;
uniform vec3 uCanvasBgColor;

// Dave Hoskins "Hash without Sine" (MIT)
float h11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float h21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec2 h22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

// Rec.709 luminance & duotone matrix
float luma709(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

vec3 duotone709(vec3 c, vec3 shadowCol, vec3 highlightCol) {
  float y = clamp(luma709(c), 0.0, 1.0);
  return mix(shadowCol, highlightCol, y);
}

vec3 contrastMatrix5(vec3 c, float amt) {
  float k = clamp(amt, 0.2, 4.0);
  return clamp(c * k + 0.5 * (1.0 - k), 0.0, 1.0);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
    mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm2(vec2 p) {
  return vnoise(p) * 0.65 + vnoise(p * 2.13 + vec2(17.3, 9.2)) * 0.35;
}

float fbm3(vec2 p) {
  return vnoise(p) * 0.54 + vnoise(p * 2.07 + vec2(11.7, 5.3)) * 0.30 + vnoise(p * 4.21 + vec2(3.1, 19.8)) * 0.16;
}

vec2 turbDisplacement(vec2 uv, vec2 freq, float phase) {
  vec2 fMod = freq * vec2(1.0 + 0.22 * sin(phase), 1.0 + 0.22 * cos(phase * 0.85));
  vec2 sp = uv * fMod;
  float dx = fbm3(sp + vec2(0.0, phase * 0.18)) - 0.5;
  float dy = fbm3(sp + vec2(19.4, 7.1 - phase * 0.14)) - 0.5;
  return vec2(dx, dy);
}

vec3 hueShift(vec3 col, float angle) {
  float k = 0.57735;
  float cosA = cos(angle);
  float sinA = sin(angle);
  return col * cosA + cross(vec3(k), col) * sinA + vec3(k) * dot(vec3(k), col) * (1.0 - cosA);
}

vec4 safeTex(vec2 uv) {
  vec2 clamped = clamp(uv, vec2(0.001), vec2(0.999));
  vec4 tex = texture2D(iChannel0, clamped);
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  tex.rgb *= inside;
  return tex;
}

vec2 applyCurvature(vec2 uv, float curv, out float lensMask, vec2 res) {
  if (curv <= 0.0005) {
    lensMask = 1.0;
    return uv;
  }
  vec2 cc = uv - 0.5;
  float r2 = dot(cc, cc);
  vec2 p = 0.5 + cc * (1.0 + curv * r2 * 2.2) / (1.0 + curv * 0.55);
  vec2 feather = max(vec2(1.5) / res, vec2(0.0015));
  lensMask = smoothstep(0.0, feather.x, p.x)
           * smoothstep(0.0, feather.x, 1.0 - p.x)
           * smoothstep(0.0, feather.y, p.y)
           * smoothstep(0.0, feather.y, 1.0 - p.y);
  return p;
}

// 4x4 Ordered Bayer threshold (WebGL 1 safe)
float bayer4(vec2 p) {
  vec2 q = floor(mod(p, 4.0));
  float fine = mod(q.x, 2.0) + mod(q.y, 2.0) * 2.0;
  float coarse = floor(q.x * 0.5) + floor(q.y * 0.5) * 2.0;
  float fW = fine < 0.5 ? 0.0 : (fine < 1.5 ? 2.0 : (fine < 2.5 ? 3.0 : 1.0));
  float cW = coarse < 0.5 ? 0.0 : (coarse < 1.5 ? 2.0 : (coarse < 2.5 ? 3.0 : 1.0));
  return (fW * 4.0 + cW + 0.5) / 16.0;
}

// 7-stop radiant spectrum wheel (vhs-productions Colourizer)
vec3 colourizerWheel(float ph) {
  float x = fract(ph) * 7.0;
  float i = floor(x);
  float f = x - i;
  vec3 c0 = vec3(0.05, 0.22, 1.0);
  vec3 c1 = vec3(0.0, 0.86, 1.0);
  vec3 c2 = vec3(0.12, 1.0, 0.3);
  vec3 c3 = vec3(1.0, 0.94, 0.12);
  vec3 c4 = vec3(1.0, 0.44, 0.06);
  vec3 c5 = vec3(1.0, 0.12, 0.78);
  vec3 c6 = vec3(0.46, 0.12, 1.0);
  if (i < 0.5) return mix(c0, c1, f);
  if (i < 1.5) return mix(c1, c2, f);
  if (i < 2.5) return mix(c2, c3, f);
  if (i < 3.5) return mix(c3, c4, f);
  if (i < 4.5) return mix(c4, c5, f);
  if (i < 5.5) return mix(c5, c6, f);
  return mix(c6, c0, f);
}

// Thermal camera ramp (vhs-productions CRT)
vec3 thermalRamp(float v) {
  v = floor(clamp(v, 0.0, 1.0) * 14.0 + 0.5) / 14.0;
  vec3 c = vec3(0.02, 0.02, 0.04);
  c = mix(c, vec3(0.03, 0.07, 0.47), smoothstep(0.0, 0.14, v));
  c = mix(c, vec3(0.09, 0.22, 1.0), smoothstep(0.14, 0.32, v));
  c = mix(c, vec3(0.13, 0.78, 0.95), smoothstep(0.32, 0.5, v));
  c = mix(c, vec3(0.96, 0.98, 1.0), smoothstep(0.5, 0.6, v));
  c = mix(c, vec3(1.0, 0.89, 0.3), smoothstep(0.6, 0.7, v));
  c = mix(c, vec3(1.0, 0.54, 0.1), smoothstep(0.7, 0.84, v));
  c = mix(c, vec3(0.95, 0.16, 0.1), smoothstep(0.84, 1.0, v));
  return c;
}

// Hexagon Lattice (byt3_m3chanic MIT)
vec4 hexCubicCell(vec2 uv) {
  vec2 s = vec2(1.0, 1.7320508);
  vec2 a = mod(uv, s) - 0.5 * s;
  vec2 b = mod(uv - 0.5 * s, s) - 0.5 * s;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  vec2 id = uv - gv;
  return vec4(gv.x, gv.y, id.x, id.y);
}

float digit5(float n, vec2 p) {
  if (p.x < 0.0 || p.x >= 3.0 || p.y < 0.0 || p.y >= 5.0) return 0.0;
  int x = int(floor(p.x));
  int y = int(floor(p.y));
  int d = int(mod(floor(n + 0.5), 10.0));
  if (d == 0) return (x == 0 || x == 2 || y == 0 || y == 4) ? 1.0 : 0.0;
  if (d == 1) return (x == 1 || (y == 4 && x == 0) || y == 0) ? 1.0 : 0.0;
  if (d == 2) return (y == 0 || y == 2 || y == 4 || (y == 3 && x == 2) || (y == 1 && x == 0)) ? 1.0 : 0.0;
  if (d == 3) return (y == 0 || y == 2 || y == 4 || x == 2) ? 1.0 : 0.0;
  if (d == 4) return (x == 2 || y == 2 || (x == 0 && y >= 2)) ? 1.0 : 0.0;
  if (d == 5) return (y == 0 || y == 2 || y == 4 || (y == 3 && x == 0) || (y == 1 && x == 2)) ? 1.0 : 0.0;
  if (d == 6) return (y == 0 || y == 2 || y == 4 || x == 0 || (y == 1 && x == 2)) ? 1.0 : 0.0;
  if (d == 7) return (y == 4 || x == 2) ? 1.0 : 0.0;
  if (d == 8) return (x == 0 || x == 2 || y == 0 || y == 2 || y == 4) ? 1.0 : 0.0;
  return (y == 0 || y == 2 || y == 4 || x == 2 || (y == 3 && x == 0)) ? 1.0 : 0.0;
}

float letterPlay(int ch, vec2 p) {
  if (p.x < 0.0 || p.x >= 3.0 || p.y < 0.0 || p.y >= 5.0) return 0.0;
  int x = int(floor(p.x));
  int y = int(floor(p.y));
  if (ch == 0) return (x == 0 || y == 4 || y == 2 || (x == 2 && y >= 2)) ? 1.0 : 0.0;
  if (ch == 1) return (x == 0 || y == 0) ? 1.0 : 0.0;
  if (ch == 2) return (x == 0 || x == 2 || y == 4 || y == 2) ? 1.0 : 0.0;
  if (ch == 3) return ((y >= 3 && (x == 0 || x == 2)) || (y <= 2 && x == 1)) ? 1.0 : 0.0;
  if (ch == 4) return (x == 0 || (x == 1 && y >= 1 && y <= 3) || (x == 2 && y == 2)) ? 1.0 : 0.0;
  if (ch == 5) return (x == 1 && (y == 1 || y == 3)) ? 1.0 : 0.0;
  return 0.0;
}

vec3 drawOsd(vec3 col, vec2 rawUv, vec2 res, float osdAmt, vec3 osdTint) {
  if (osdAmt <= 0.01) return col;
  vec2 osdPx = vec2(rawUv.x * res.x, (1.0 - rawUv.y) * res.y);
  float pxScale = max(2.0, floor(min(res.x, res.y) / 140.0));
  vec2 origin = vec2(res.x * 0.045, res.y * 0.055);
  float ink = 0.0;
  vec2 local = (osdPx - origin) / pxScale;
  local.y = 4.0 - local.y;
  for (int k = 0; k < 5; k++) {
    float fk = float(k);
    float xOff = k == 4 ? fk * 4.5 + 1.5 : fk * 4.0;
    ink = max(ink, letterPlay(k, local - vec2(xOff, 0.0)));
  }
  float sec = mod(floor(uTime), 60.0);
  float minV = mod(floor(uTime / 60.0), 100.0);
  vec2 tcOrigin = vec2(res.x * 0.955 - 20.0 * pxScale, res.y * 0.92 - 5.0 * pxScale);
  vec2 tcLocal = (osdPx - tcOrigin) / pxScale;
  tcLocal.y = 4.0 - tcLocal.y;
  ink = max(ink, digit5(floor(minV / 10.0), tcLocal - vec2(0.0, 0.0)));
  ink = max(ink, digit5(mod(minV, 10.0), tcLocal - vec2(4.0, 0.0)));
  ink = max(ink, letterPlay(5, tcLocal - vec2(7.5, 0.0)));
  ink = max(ink, digit5(floor(sec / 10.0), tcLocal - vec2(11.0, 0.0)));
  ink = max(ink, digit5(mod(sec, 10.0), tcLocal - vec2(15.0, 0.0)));
  float blink = step(0.25, fract(uTime * 0.8));
  return mix(col, clamp(osdTint, 0.0, 1.0), ink * osdAmt * (0.7 + 0.3 * blink));
}

vec4 kvComposite(vec4 baseSample, vec3 col, vec2 rawUv, float wholeCanvas) {
  float maskA = wholeCanvas > 0.5 ? 1.0 : texture2D(uShapeMask, rawUv).a;
  float bgDiff = step(0.005, length(baseSample.rgb - uCanvasBgColor));
  float alpha = max(maskA, wholeCanvas > 0.5 ? 1.0 : bgDiff);
  vec3 finalRgb = mix(uCanvasBgColor, clamp(col, 0.0, 1.0), alpha);
  return vec4(finalRgb, 1.0);
}
`;

export const VHS_SHADER_BODIES: Record<VhsEffectKey, string> = {
  vhsMagneticTape: `uniform float uVtWholeCanvas;
uniform float uVtTapeWear;
uniform float uVtChromaLag;
uniform float uVtWhiteBend;
uniform float uVtCombBleed;
uniform float uVtFrameStep;
uniform float uVtColorMix;
uniform vec3 uVtTapeTint;
uniform vec3 uVtOxideCast;

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 rawUv = vUv;
  float stepDur = max(uVtFrameStep, 0.001);
  float tEff = uVtFrameStep > 0.001 ? floor(uTime / stepDur) * stepDur : uTime;
  float tapeSeed = floor(tEff * 18.0) * 0.37;
  float yTop = 1.0 - rawUv.y;
  float line = floor(yTop * clamp(res.y * 0.55, 160.0, 520.0));

  vec2 p = rawUv;
  if (uVtTapeWear > 0.001) {
    float tb = h21(vec2(line, tapeSeed * 1.7)) - 0.5;
    vec2 turb = turbDisplacement(rawUv, vec2(6.5, 22.0), tEff * 2.1);
    p.x += uVtTapeWear * (tb * 0.0025 + 0.0032 * sin(yTop * 23.0 + tapeSeed) + 0.0018 * sin(yTop * 61.0 - tapeSeed * 1.3) + turb.x * 0.006);
    p.y += uVtTapeWear * turb.y * 0.0025;
  }

  vec4 baseSample = safeTex(p);

  vec3 acc = vec3(0.0);
  vec3 wsum = vec3(0.0);
  float softW = max(0.38 + uVtTapeWear * 1.25, 0.38);
  float cs = uVtChromaLag / softW;
  vec2 caC = rawUv - 0.5;
  float caR = uVtTapeWear * 0.004 * dot(caC, caC);
  for (int i = -3; i <= 3; i++) {
    float fi = float(i);
    vec2 sp = p + vec2(fi * softW / res.x, 0.0);
    float cr = safeTex(sp + caC * caR).r;
    float cg = safeTex(sp).g;
    float cb = safeTex(sp - caC * caR).b;
    vec3 w = exp(-0.5 * vec3((fi + cs) * (fi + cs), fi * fi, (fi - cs) * (fi - cs)) / 1.45);
    acc += vec3(cr, cg, cb) * w;
    wsum += w;
  }
  vec3 col = acc / max(wsum, vec3(0.0001));

  if (uVtWhiteBend > 0.001) {
    float wpx = (3.5 + uVtChromaLag) / res.x;
    vec3 cw = (safeTex(p - vec2(wpx * 2.5, 0.0)).rgb + safeTex(p + vec2(wpx * 2.5, 0.0)).rgb) * 0.5;
    float y0 = luma(col);
    float bd = max(y0 - 0.55, 0.0);
    float emph = clamp(y0 - luma(cw), -0.35, 0.48);
    col = mix(col, max(col + vec3(emph * 0.38 - bd * bd * 0.25), 0.0), uVtWhiteBend);
  }

  if (uVtCombBleed > 0.001) {
    float wpx = (4.0 + uVtChromaLag * 0.8) / res.x;
    vec3 cl = safeTex(p - vec2(wpx * 1.5, 0.0)).rgb;
    vec3 cr = safeTex(p + vec2(wpx * 1.5, 0.0)).rgb;
    float y0 = luma(col);
    vec3 chroma = vec3(cl.r, col.g, cr.b) - vec3(luma(vec3(cl.r, col.g, cr.b)));
    float fc = sin(yTop * 37.0 + tapeSeed * 0.7 + sin(p.x * 2.3 + tapeSeed)) * sin(yTop * 5.0 - tapeSeed * 0.3);
    vec3 combed = vec3(y0) + chroma * (1.1 + 0.55 * uVtCombBleed) + 0.036 * fc * vec3(1.0, -0.4, -0.9);
    float hw = 0.07 * sin(tapeSeed * 0.53 + yTop * 3.0);
    combed = mix(combed, combed.gbr, max(hw, 0.0));
    combed = mix(combed, combed.brg, max(-hw, 0.0));
    col = mix(col, max(combed, 0.0), uVtCombBleed * (0.4 + 0.6 * uVtTapeWear));
  }

  if (uVtColorMix > 0.001) {
    vec3 duotoneCol = duotone709(col, uVtOxideCast, uVtTapeTint);
    vec3 tinted = mix(col * mix(vec3(1.0), uVtTapeTint, 0.5) + uVtOxideCast * (1.0 - clamp(luma709(col), 0.0, 1.0)) * 0.25, duotoneCol, 0.65);
    col = mix(col, clamp(tinted, 0.0, 1.0), uVtColorMix);
  }

  gl_FragColor = kvComposite(baseSample, col, rawUv, uVtWholeCanvas);
}`,

  vhsTrackingSync: `uniform float uTrWholeCanvas;
uniform float uTrTracking;
uniform float uTrHeadShear;
uniform float uTrJitter;
uniform float uTrFlutter;
uniform vec3 uTrSnowTint;

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 rawUv = vUv;
  float tEff = uTime;
  float tapeSeed = floor(tEff * 18.0) * 0.37;
  float yTop = 1.0 - rawUv.y;
  float line = floor(yTop * clamp(res.y * 0.55, 160.0, 520.0));

  vec2 p = rawUv;
  float nLine = h21(vec2(line, tEff * 24.0)) - 0.5;
  p.x += (uTrJitter * 5.2 * nLine + uTrFlutter * 8.5 * sin(yTop * 9.5 + tEff * 2.5)) / res.x;

  float headSwitch = smoothstep(0.954, 0.972, yTop);
  if (uTrHeadShear > 0.001) {
    p.x += uTrHeadShear * 0.072 * exp(-yTop * 12.0) * (0.65 + 0.35 * sin(tapeSeed * 2.1));
    p.x += uTrHeadShear * 0.078 * headSwitch * (0.55 + 0.45 * h11(tapeSeed * 3.3));
  }

  float tearBand = 0.0;
  for (int i = 0; i < 3; i++) {
    float c = h11(floor(tEff * 12.0) * 1.31 + float(i) * 7.7);
    float w = 0.02 + 0.075 * h11(floor(tEff * 8.0) * 0.77 + float(i) * 3.1);
    tearBand += smoothstep(w, 0.0, abs(yTop - c)) * (h11(floor(tEff * 12.0) + float(i) * 5.3) - 0.35);
  }
  p.x += uTrTracking * tearBand * 0.16 + uTrTracking * nLine * 0.012;

  float tBand = 0.0;
  if (uTrTracking > 0.01) {
    float by = fract(0.82 - tEff * 0.14);
    float bh = 0.022 + 0.1 * uTrTracking;
    tBand = smoothstep(bh, bh * 0.32, abs(yTop - by));
    p.x += tBand * uTrTracking * (0.055 * (h21(vec2(line, tapeSeed)) - 0.5) + 0.055 * sin((yTop - by) / bh * 3.0));
  }

  if (uTrFlutter > 0.001) {
    float burstCyc = fract(tEff * 0.55);
    float burstEnv = smoothstep(0.52, 0.68, burstCyc) * (1.0 - smoothstep(0.84, 0.98, burstCyc));
    float slBand = floor(yTop * 15.0);
    if (h21(vec2(slBand, floor(tEff * 14.0))) < uTrFlutter * 0.28 * (0.2 + burstEnv)) {
      p.x += (h21(vec2(slBand, tapeSeed)) - 0.5) * 0.12 * uTrFlutter;
    }
  }

  vec4 baseSample = safeTex(p);
  vec3 col = baseSample.rgb;

  if (uTrTracking > 0.01 || uTrHeadShear > 0.01) {
    col += uTrSnowTint * (uTrTracking * abs(tearBand) * (h21(vec2(floor(rawUv.x * 90.0), line + tEff)) - 0.3) * 0.36);
    col += uTrSnowTint * (uTrTracking * tBand * (h21(vec2(floor(rawUv.x * 110.0), line + tapeSeed)) - 0.35) * 0.32);
    col += uTrSnowTint * (headSwitch * uTrHeadShear * (h21(vec2(rawUv.x * 120.0, tapeSeed)) - 0.4) * 0.35);
  }

  gl_FragColor = kvComposite(baseSample, col, rawUv, uTrWholeCanvas);
}`,

  vhsFmDropouts: `uniform float uDpWholeCanvas;
uniform float uDpFmClicks;
uniform float uDpDropouts;
uniform float uDpRfSnow;
uniform float uDpGhostEcho;
uniform vec3 uDpSparkTint;

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 rawUv = vUv;
  float tapeSeed = floor(uTime * 18.0) * 0.37;
  float yTop = 1.0 - rawUv.y;
  float line = floor(yTop * clamp(res.y * 0.55, 160.0, 520.0));

  vec4 baseSample = safeTex(rawUv);
  vec3 col = baseSample.rgb;

  if (uDpGhostEcho > 0.001) {
    vec3 ghost1 = safeTex(rawUv - vec2(0.022, 0.0)).rgb;
    vec3 ghost2 = safeTex(rawUv - vec2(0.044, 0.002)).rgb;
    col += uDpGhostEcho * (0.28 * ghost1 - 0.08 * ghost2);
  }

  if (uDpDropouts > 0.001) {
    float dropLine = step(0.994 - 0.014 * uDpDropouts, h21(vec2(line, tapeSeed * 5.1)));
    float dropAt = h21(vec2(line, tapeSeed * 9.7)) * 0.85;
    float len = 0.08 + 0.22 * h21(vec2(line, tapeSeed * 3.3));
    float docMask = dropLine * smoothstep(0.0, 0.008, rawUv.x - dropAt) * smoothstep(len, 0.012, rawUv.x - dropAt);
    vec3 prevLine = safeTex(rawUv + vec2(0.0, 2.0 / res.y)).rgb;
    float dNoise = h21(vec2(floor(rawUv.x * res.x * 0.5), line + tapeSeed));
    col = mix(col, mix(prevLine, uDpSparkTint * (0.86 + 0.14 * dNoise), 0.55), docMask * uDpDropouts);
  }

  if (uDpFmClicks > 0.001) {
    float cellX = floor(rawUv.x * res.x / 12.0);
    float clickRand = h21(vec2(cellX, line + tapeSeed * 7.0));
    if (clickRand > 1.0 - 0.024 * uDpFmClicks) {
      float comet = smoothstep(0.0, 0.018, fract(rawUv.x * res.x / 12.0));
      float signC = h21(vec2(cellX + 3.0, line + tapeSeed * 9.0)) > 0.35 ? 1.0 : -0.7;
      col += uDpSparkTint * signC * (1.0 - comet) * 0.72 * uDpFmClicks;
    }
  }

  if (uDpRfSnow > 0.001) {
    float sn = h21(floor(rawUv * res * vec2(0.5, 1.0)) + floor(uTime * 24.0) * 13.7);
    col += uDpSparkTint * uDpRfSnow * (sn - 0.42) * 0.62;
  }

  gl_FragColor = kvComposite(baseSample, col, rawUv, uDpWholeCanvas);
}`,

  crtScanlines: `uniform float uCsWholeCanvas;
uniform float uCsScanDepth;
uniform float uCsScanDensity;
uniform float uCsConvergence;
uniform float uCsHumBar;
uniform float uCsDegauss;
uniform vec3 uCsBeamTint;

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 rawUv = vUv;
  vec2 p = rawUv;

  if (uCsDegauss > 0.001) {
    vec2 c0 = p - 0.5;
    p += uCsDegauss * 0.028 * vec2(sin(c0.y * 9.0 + uTime * 2.4), cos(c0.x * 7.0 + uTime * 1.95)) * (0.35 + length(c0));
  }

  vec4 baseSample = safeTex(p);
  vec3 col = baseSample.rgb;

  if (uCsConvergence > 0.001) {
    vec2 cc = p - 0.5;
    float r2 = dot(cc, cc);
    vec3 acc = vec3(0.0);
    vec3 wsum = vec3(0.0);
    float caAmt = uCsConvergence * 0.024;
    for (int i = 0; i < 5; i++) {
      float tt = float(i) / 4.0;
      float sc = 1.0 + caAmt * (tt - 0.5) * (0.3 + 2.8 * r2);
      vec2 gunSlip = vec2((tt - 0.5) * uCsConvergence * 4.5 / res.x, 0.0);
      vec3 w = max(vec3(1.0 - abs(tt) * 2.0, 1.0 - abs(tt - 0.5) * 2.4, 1.0 - abs(tt - 1.0) * 2.0), vec3(0.0));
      acc += safeTex(0.5 + cc * sc + gunSlip).rgb * w;
      wsum += w;
    }
    col = acc / max(wsum, vec3(0.001));
  }

  float yTop = 1.0 - p.y;
  if (uCsScanDepth > 0.001) {
    float slPos = fract(yTop * uCsScanDensity) - 0.5;
    float bw = mix(0.24, 0.44, clamp(luma(col), 0.0, 1.0));
    float beam = exp(-0.5 * (slPos * slPos) / (bw * bw));
    col *= mix(1.0, 0.45 + 0.72 * beam, uCsScanDepth);
  }

  if (uCsHumBar > 0.001) {
    float ph = fract(yTop * 0.85 - uTime * 0.14);
    float bar = smoothstep(0.0, 0.08, ph) * smoothstep(0.42, 0.08, ph);
    col *= 1.0 + uCsHumBar * 0.36 * (bar - 0.22);
    col *= 1.0 + 0.025 * uCsHumBar * sin(uTime * 19.0);
  }

  col *= mix(vec3(1.0), clamp(uCsBeamTint * 1.08, 0.15, 1.25), 0.32);

  gl_FragColor = kvComposite(baseSample, col, rawUv, uCsWholeCanvas);
}`,

  crtPhosphorMask: `uniform float uCpWholeCanvas;
uniform float uCpMaskType;
uniform float uCpMaskMix;
uniform float uCpTriads;
uniform float uCpBeamBloom;
uniform vec3 uCpMonoTint;

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 rawUv = vUv;
  vec4 baseSample = safeTex(rawUv);
  vec3 col = baseSample.rgb;

  if (uCpBeamBloom > 0.001) {
    float off = (2.5 + 3.0 * uCpBeamBloom) / res.y;
    vec3 halo = (
      safeTex(rawUv + vec2(off, 0.0)).rgb +
      safeTex(rawUv - vec2(off, 0.0)).rgb +
      safeTex(rawUv + vec2(0.0, off)).rgb +
      safeTex(rawUv - vec2(0.0, off)).rgb
    ) * 0.25;
    vec3 haloTint = mix(vec3(1.0), uCpMonoTint, 0.35);
    col += (max(halo - 0.3, vec3(0.0)) * uCpBeamBloom * 0.95 + halo * uCpBeamBloom * 0.22) * haloTint;
  }

  int mt = int(floor(uCpMaskType + 0.5));
  float aspect = res.x / res.y;
  vec2 triUv = vec2(rawUv.x, rawUv.y / aspect) * uCpTriads;
  if (mt == 3) {
    float l = luma(col);
    float grainP = 1.0 + 0.16 * (h21(floor(triUv * 2.0)) - 0.5);
    vec3 mono = uCpMonoTint * l * grainP + vec3(0.45, 0.5, 0.45) * l * l * 0.35;
    col = mix(col, mono, uCpMaskMix);
  } else {
    float stripe = fract(triUv.x * 3.0);
    float ci = floor(triUv.x * 3.0);
    float ch = mod(ci, 3.0);
    float triIdx = floor(ci / 3.0);
    float rowOff = mt == 1 ? 0.5 * mod(triIdx, 2.0) : (mt == 2 ? 0.5 * mod(triIdx, 2.0) : 0.0);
    float rowF = fract(triUv.y * 1.45 + rowOff);
    vec3 sel = vec3(ch < 0.5 ? 1.0 : 0.0, (ch >= 0.5 && ch < 1.5) ? 1.0 : 0.0, ch >= 1.5 ? 1.0 : 0.0);
    float hGate = smoothstep(0.04, 0.22, stripe) * smoothstep(0.96, 0.78, stripe);
    float vGate = mt == 0 ? 1.0 : (smoothstep(0.06, 0.26, rowF) * smoothstep(0.94, 0.74, rowF));
    if (mt == 2) {
      vec4 hc = hexCubicCell(triUv * 1.5);
      float dotCell = smoothstep(0.54, 0.24, length(hc.xy));
      vGate = mix(vGate, dotCell, 0.72);
    }
    vec3 triad = col * sel * (0.45 + 1.65 * hGate * vGate);
    vec3 cells = mix(col, max(triad, col * 0.22), 0.72);
    col = mix(col, cells, uCpMaskMix);
  }

  float peak = max(col.r, max(col.g, col.b));
  col = mix(col, vec3(peak), smoothstep(0.85, 1.05, peak) * 0.18);

  gl_FragColor = kvComposite(baseSample, col, rawUv, uCpWholeCanvas);
}`,

  crtTubeOptics: `uniform float uCgWholeCanvas;
uniform float uCgCurvature;
uniform float uCgVignette;
uniform float uCgGlassGlare;
uniform float uCgShutter;
uniform float uCgPower;
uniform vec3 uCgGlareTint;

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 rawUv = vUv;
  float lensMask = 1.0;
  vec2 p = applyCurvature(rawUv, uCgCurvature, lensMask, res);

  float powerLit = 1.0;
  if (uCgPower > 0.005) {
    vec2 openScale = vec2(max(1.0 - pow(uCgPower, 1.8) * 0.96, 0.003), max(1.0 - smoothstep(0.0, 0.72, uCgPower) * 0.992, 0.002));
    vec2 q = (p - 0.5) / openScale + 0.5;
    powerLit = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
    p = clamp(q, 0.0, 1.0);
  }

  vec4 baseSample = safeTex(p);
  vec3 col = baseSample.rgb;

  if (uCgShutter > 0.001) {
    float beamAt = fract(uTime * 0.65);
    float behind = fract(beamAt - (1.0 - p.y));
    col *= mix(1.0, exp(-behind * 4.5) * 2.1 + 0.2, uCgShutter);
  }

  if (uCgGlassGlare > 0.001) {
    float gSpot = exp(-dot(rawUv - vec2(0.28, 0.78), rawUv - vec2(0.28, 0.78)) * 7.5);
    col += uCgGlareTint * gSpot * 0.22 * uCgGlassGlare;
  }

  if (uCgPower > 0.005) {
    float coreSpot = exp(-dot(rawUv - 0.5, rawUv - 0.5) * 42.0) * smoothstep(0.75, 1.0, uCgPower);
    col = col * powerLit + mix(vec3(1.0), uCgGlareTint, 0.45) * (coreSpot * 1.4);
  }

  if (uCgVignette > 0.001) {
    vec2 cq = (rawUv - 0.5) * 1.414;
    col *= max(1.0 - dot(cq, cq) * uCgVignette * 0.65, 0.0);
  }

  col *= lensMask;
  gl_FragColor = kvComposite(baseSample, col, rawUv, uCgWholeCanvas);
}`,

  ruttEtraScan: `uniform float uSdWholeCanvas;
uniform float uSdDeflect;
uniform float uSdLines;
uniform float uSdOvershoot;
uniform float uSdOscWave;
uniform float uSdJitter;
uniform vec3 uSdTint;

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 rawUv = vUv;
  float colTick = floor(uTime * 14.0);
  float colJitter = (h21(vec2(floor(rawUv.x * 48.0), colTick)) - 0.5) * uSdJitter * 0.025;
  vec2 sp = rawUv + vec2(colJitter, 0.0);
  vec4 baseSample = safeTex(sp);

  float nLines = max(uSdLines, 16.0);
  float osc = uSdOscWave * 0.03 * sin(sp.x * 38.0 + uTime * 3.4);
  float dyLine = 1.0 / nLines;
  float traceAcc = 0.0;
  vec3 beamCol = vec3(0.0);
  float pushScale = uSdDeflect * 0.095;
  float baseRow = floor((sp.y + osc) * nLines);

  for (int k = -3; k <= 3; k++) {
    float rowY = (baseRow + float(k) + 0.5) * dyLine;
    float rowUvY = clamp(rowY, 0.002, 0.998);
    vec3 cRow = safeTex(vec2(sp.x, rowUvY)).rgb;
    float lRow = luma(cRow);
    float lPrev = luma(safeTex(vec2(sp.x - 4.0 / res.x, rowUvY)).rgb);
    float ring = max(lRow - lPrev, 0.0) * uSdOvershoot * 1.8;
    float yDeflected = rowY + (lRow - 0.32) * pushScale + sin(sp.x * 16.0 + uTime * 2.0) * uSdOscWave * 0.015;
    float dist = abs(sp.y - yDeflected) * nLines;
    float width = 0.24 + 0.28 * lRow;
    float wLine = exp(-0.5 * (dist * dist) / (width * width));
    float zBright = (0.35 + 1.25 * lRow + ring) * wLine;
    traceAcc += zBright;
    beamCol += mix(cRow, uSdTint, 0.35) * zBright;
  }

  vec3 col = beamCol / max(1.0, traceAcc * 0.55) * (0.28 + 0.72 * clamp(traceAcc, 0.0, 1.4));
  col += uSdTint * max(traceAcc - 0.85, 0.0) * 0.3;

  gl_FragColor = kvComposite(baseSample, col, rawUv, uSdWholeCanvas);
}`,

  vidiconPickup: `uniform float uPtWholeCanvas;
uniform float uPtExposure;
uniform float uPtLagTrail;
uniform float uPtOutline;
uniform float uPtMatteMix;
uniform float uPtMatrixShift;
uniform float uPtBokeh;
uniform vec3 uPtMainColor;
uniform vec3 uPtGroundColor;

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 rawUv = vUv;
  vec4 baseSample = safeTex(rawUv);
  vec3 col = baseSample.rgb;

  if (uPtBokeh > 0.001) {
    vec3 bAcc = vec3(0.0);
    vec3 bW = vec3(0.0);
    float rad = uPtBokeh * 8.0 / res.y;
    for (int i = 0; i < 8; i++) {
      float ang = float(i) * 0.785398 + 0.2;
      vec2 off = vec2(cos(ang), sin(ang)) * rad;
      vec3 cTap = safeTex(rawUv + off).rgb;
      float lTap = luma(cTap);
      vec3 w3 = (1.0 + 0.55 * lTap) * mix(vec3(1.0), vec3(1.15, 0.9, 1.15), 0.35 * uPtBokeh);
      bAcc += cTap * w3;
      bW += w3;
    }
    col = mix(col, bAcc / max(bW, vec3(0.001)), 0.65 * uPtBokeh);
  }

  vec3 gained = col * uPtExposure;
  vec3 overKnee = max(gained - 0.85, vec3(0.0));
  vec3 kneeCol = min(gained, 0.85) + 0.15 * (1.0 - exp(-overKnee / 0.15));

  if (uPtLagTrail > 0.001) {
    vec3 lag = vec3(0.0);
    for (int k = 1; k <= 4; k++) {
      float fk = float(k);
      vec3 sTrail = safeTex(rawUv - vec2(fk * 0.007 * (0.4 + uPtLagTrail), 0.0)).rgb * uPtExposure;
      lag = max(lag, max(sTrail - 0.55, vec3(0.0)) * exp(-fk * 0.55));
    }
    kneeCol += lag * uPtLagTrail * 1.1;
  }
  col = kneeCol;

  float yCur = luma(col);
  float yLead = luma(safeTex(rawUv - vec2(4.0 / res.x, 0.0)).rgb * uPtExposure);
  float diffOutline = max(yCur - yLead - 0.03, 0.0) * uPtOutline * 2.8;
  col += vec3(diffOutline);

  if (uPtMatteMix > 0.001) {
    float sw = smoothstep(0.42, 0.58, yCur + diffOutline * 0.35);
    float darkW = max(1.0 - yCur / 0.85, 0.0);
    vec3 keyPaint = clamp(uPtMainColor * sw + uPtGroundColor * darkW * (1.0 - sw), 0.0, 1.0);
    col = mix(col, keyPaint, uPtMatteMix);
  }

  if (uPtMatrixShift > 0.001) {
    vec3 matCol = vec3(
      dot(col, vec3(0.94, 0.08, -0.02)),
      dot(col, vec3(-0.04, 0.96, 0.08)),
      dot(col, vec3(0.02, -0.05, 1.03))
    );
    col = mix(col, max(matCol, 0.0), uPtMatrixShift);
  }

  gl_FragColor = kvComposite(baseSample, col, rawUv, uPtWholeCanvas);
}`,

  colourizerFoil: `uniform float uCfWholeCanvas;
uniform float uCfMode;
uniform float uCfMix;
uniform float uCfPhase;
uniform float uCfFoilFlow;
uniform float uCfBands;
uniform vec3 uCfHighlightTint;
uniform vec3 uCfShadowTint;

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 rawUv = vUv;
  vec4 baseSample = safeTex(rawUv);
  vec3 src = baseSample.rgb;

  vec2 q = (rawUv - 0.5) * vec2(1.0, 0.75) * 3.5;
  float t = uTime * (0.14 + 0.32 * uCfFoilFlow);
  vec2 turb = turbDisplacement(rawUv, vec2(3.8, 5.2), uTime * (0.65 + 1.4 * uCfFoilFlow));
  vec2 w1 = vec2(fbm2(q + vec2(0.0, t)), fbm2(q + vec2(5.2, 1.3 - t * 0.7)));
  vec2 w2 = vec2(fbm2(q * 1.6 + 2.8 * w1 + vec2(1.7, 9.2) + t * 0.5), fbm2(q * 1.6 + 2.8 * w1 + vec2(8.3, 2.8) - t * 0.4));
  vec2 foilUv = rawUv + uCfFoilFlow * (0.032 * (w2 - 0.5) + 0.022 * turb);
  vec3 oilSrc = safeTex(foilUv).rgb;
  float lum = luma(oilSrc);
  float edge = luma(safeTex(foilUv + vec2(3.0 / res.x, 3.0 / res.y)).rgb) - luma(safeTex(foilUv - vec2(3.0 / res.x, 3.0 / res.y)).rgb);

  int mode = int(floor(uCfMode + 0.5));
  vec3 outCol = src;
  if (mode == 0) {
    float val = floor(clamp(lum + edge * 0.45, 0.0, 0.999) * 8.0 + 0.5) / 8.0;
    float ph = val * 1.15 + uCfPhase + (w2.x - 0.5) * 0.45 * uCfFoilFlow;
    vec3 gradedWheel = mix(colourizerWheel(ph), mix(uCfShadowTint, uCfHighlightTint, val), 0.28);
    outCol = mix(oilSrc, gradedWheel * (0.28 + 0.84 * lum), 0.78) + max(edge, 0.0) * 0.25;
  } else if (mode == 1) {
    float ph = w2.x * 2.2 + w1.y * 1.3 + uTime * 0.15 + uCfPhase;
    vec3 rain = mix(colourizerWheel(ph), uCfHighlightTint * 1.15, 0.22);
    outCol = mix(oilSrc * 1.06, oilSrc * (0.35 + 1.4 * rain), 0.5 + 0.45 * uCfFoilFlow);
  } else if (mode == 2) {
    outCol = mix(thermalRamp(lum * 1.08 + (w1.x - 0.5) * 0.08 * uCfFoilFlow), duotone709(oilSrc, uCfShadowTint, uCfHighlightTint), 0.24);
  } else if (mode == 3) {
    outCol = mix(oilSrc, colourizerWheel(lum + uCfPhase) * (0.35 + 0.75 * lum), 0.45);
  } else {
    vec3 contrasted = contrastMatrix5(oilSrc, 1.0 + uCfBands * 2.1);
    vec3 hueRotated = hueShift(contrasted, (uCfPhase - 0.5) * 6.28318);
    outCol = duotone709(hueRotated, uCfShadowTint, uCfHighlightTint);
  }

  vec3 col = mix(src, outCol, uCfMix);
  if (uCfBands > 0.001 && mode != 4) {
    float ts = floor(uTime * 10.0);
    float bn = 5.0 + floor(h11(ts * 1.3) * 6.0);
    float bi = floor((1.0 - rawUv.y) * bn);
    if (h21(vec2(bi, ts)) < uCfBands * (mode == 3 ? 0.65 : 0.42)) {
      float ch = floor(h21(vec2(bi + 9.0, ts)) * 4.0);
      vec3 lockK = ch < 0.5 ? uCfHighlightTint : (ch < 1.5 ? vec3(0.1, 1.0, 0.28) : (ch < 2.5 ? vec3(0.14, 0.25, 1.0) : vec3(1.0, 0.14, 0.85)));
      col = mix(col, mix(uCfShadowTint, lockK, smoothstep(0.05, 0.85, luma(col))) * 1.25, uCfMix);
    }
  }

  gl_FragColor = kvComposite(baseSample, col, rawUv, uCfWholeCanvas);
}`,

  isometricPrismDither: `uniform float uIpWholeCanvas;
uniform float uIpScale;
uniform float uIpRefract;
uniform float uIpTurbWarp;
uniform float uIpDitherMix;
uniform float uIpDuotoneMix;
uniform vec3 uIpPrismTint;
uniform vec3 uIpShadowTint;

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 rawUv = vUv;
  vec2 aspect = vec2(res.x / res.y, 1.0);
  vec4 baseSample = safeTex(rawUv);

  vec2 turbOff = vec2(0.0);
  if (uIpTurbWarp > 0.001) {
    turbOff = turbDisplacement(rawUv, vec2(5.4, 8.2), uTime * 1.85) * 0.036 * uIpTurbWarp;
  }

  float scale = max(uIpScale, 4.0);
  vec2 pUv = rawUv + turbOff;
  vec2 hxUv = (pUv - 0.5) * aspect * scale;
  vec4 hc = hexCubicCell(hxUv);
  vec2 fHex = hc.xy;
  vec2 centerUv = (hc.zw / (aspect * scale)) + 0.5;

  vec2 faceN = fHex.y > abs(fHex.x) * 0.57735
    ? vec2(0.0, 1.0)
    : (fHex.x > 0.0 ? vec2(0.866, -0.5) : vec2(-0.866, -0.5));
  float hexRadius = max(abs(fHex.x), abs(fHex.x) * 0.5 + abs(fHex.y) * 0.8660254);
  float innerRim = smoothstep(0.42, 0.50, hexRadius);
  float spineCrease = smoothstep(0.06, 0.0, min(abs(fHex.x), abs(abs(fHex.x) * 0.57735 - abs(fHex.y))));
  float cubeShade = fHex.y > abs(fHex.x) * 0.57735 ? 1.15 : (fHex.x > 0.0 ? 0.96 : 0.78);

  vec2 refractCenter = mix(pUv, centerUv + faceN * (0.022 * uIpRefract), clamp(uIpRefract * 0.85, 0.0, 0.94));
  vec2 prismDisp = faceN * (0.0065 * uIpRefract);
  vec3 prismCol = vec3(
    safeTex(refractCenter + prismDisp).r,
    safeTex(refractCenter).g,
    safeTex(refractCenter - prismDisp).b
  );
  vec3 col = prismCol * mix(1.0, cubeShade, 0.75 * uIpRefract);
  col += uIpPrismTint * (innerRim * 0.34 + spineCrease * 0.14) * uIpRefract;

  if (uIpDitherMix > 0.001) {
    vec2 bCell = floor(rawUv * res / 2.0);
    float th = bayer4(bCell) - 0.5;
    vec3 qCol = floor(clamp(col + th * 0.28, 0.0, 1.0) * 4.0 + 0.5) / 4.0;
    col = mix(col, qCol, uIpDitherMix);
  }

  if (uIpDuotoneMix > 0.001) {
    vec3 glazed = duotone709(contrastMatrix5(col, 1.18), uIpShadowTint, uIpPrismTint);
    col = mix(col, glazed, uIpDuotoneMix * 0.82);
  }

  gl_FragColor = kvComposite(baseSample, col, rawUv, uIpWholeCanvas);
}`,

  timeBaseBurstGlitch: `uniform float uGwWholeCanvas;
uniform float uGwIntensity;
uniform float uGwSpeed;
uniform float uGwMelt;
uniform float uGwPaintDrag;
uniform float uGwRingWave;
uniform float uGwRollHold;
uniform float uGwHueRot;
uniform vec3 uGwFringeTint;

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 rawUv = vUv;
  vec2 p = rawUv;
  float yTop = 1.0 - p.y;
  float line = floor(yTop * clamp(res.y * 0.55, 160.0, 520.0));

  float rollField = mod(line, 2.0) < 0.5 ? uGwRollHold : uGwRollHold * 1.09;
  float rolledY = yTop + uTime * rollField * 0.55;
  float rollBar = smoothstep(0.0, 0.014, abs(fract(rolledY) - 0.5) - 0.46) * step(0.005, abs(uGwRollHold));
  yTop = fract(rolledY);
  p.y = 1.0 - yTop;

  if (uGwRingWave > 0.001) {
    vec2 cc = p - 0.5;
    float d = length(cc * vec2(res.x / res.y, 1.0));
    float ringR = fract(uTime * 0.45 * uGwSpeed) * 0.85;
    float ringEnv = exp(-pow((d - ringR) / 0.08, 2.0));
    p += normalize(cc + vec2(0.0001)) * sin((d - ringR) * 32.0) * ringEnv * uGwRingWave * 0.045;
  }

  if (uGwPaintDrag > 0.001) {
    float colSeed = h11(floor(p.x * 64.0) * 1.7 + floor(uTime * 4.0));
    float dragMask = smoothstep(0.45, 0.95, colSeed);
    p.y = mix(p.y, clamp(p.y - uGwPaintDrag * 0.14 * colSeed, 0.02, 0.98), dragMask * uGwPaintDrag);
  }

  float gSplit = 0.0;
  float gPowerHue = 0.0;
  float tearEdge = 0.0;
  float amt = uGwIntensity;
  if (amt > 0.001) {
    float cyc = fract(uTime * 0.55 * uGwSpeed);
    float win = smoothstep(0.48, 0.65, cyc) * (1.0 - smoothstep(0.84, 0.98, cyc));
    float burst = mix(0.28, 1.0, win) * amt;

    float pgStep = floor(uTime * 22.0 * uGwSpeed);
    p += (h22(vec2(pgStep, 4.1)) - 0.5) * vec2(0.026, 0.014) * burst;
    for (int s = 0; s < 6; s++) {
      float fs = float(s);
      float topY = h21(vec2(pgStep * 0.7, fs * 3.1));
      float sliceH = 0.02 + 0.08 * h21(vec2(pgStep * 0.9, fs * 5.7));
      if (yTop >= topY && yTop <= topY + sliceH) {
        float dirX = h21(vec2(pgStep, fs * 9.3)) - 0.5;
        p.x += dirX * 0.24 * burst;
        gSplit += dirX * 0.045 * burst;
        tearEdge = max(tearEdge, abs(dirX) * burst);
        gPowerHue = max(gPowerHue, uGwHueRot * burst * (0.45 + 0.55 * h21(vec2(pgStep, fs + 2.0))));
      }
    }

    float gTick = floor(uTime * 10.0 * uGwSpeed);
    vec2 macroCell = floor(p * vec2(18.0, 12.0));
    if (h21(macroCell + gTick * 2.1) < amt * 0.25) {
      vec2 disp = h22(macroCell * 1.7 + gTick) - 0.5;
      p += disp * vec2(0.2, 0.12) * amt;
      gSplit += disp.x * 0.05 * amt;
      tearEdge = max(tearEdge, length(disp) * amt);
    }

    if (uGwMelt > 0.001) {
      float colId = floor(p.x * 38.0);
      if (h21(vec2(colId, gTick * 0.5)) < uGwMelt * 0.25) {
        float meltY = fract(h11(colId * 3.7 + gTick) * 0.7 + 0.12);
        if (yTop > meltY && yTop < meltY + 0.34 * uGwMelt) {
          p.y = mix(p.y, 1.0 - meltY, 0.88);
          gPowerHue = max(gPowerHue, uGwHueRot * 0.6);
        }
      }
    }
  }

  vec4 baseSample = safeTex(p);
  float split = gSplit + uGwIntensity * 0.004;
  vec3 col = vec3(
    safeTex(p + vec2(split, 0.0)).r,
    baseSample.g,
    safeTex(p - vec2(split, 0.0)).b
  );
  if (gPowerHue > 0.001) {
    col = hueShift(col, gPowerHue * 6.28318);
  }
  col += uGwFringeTint * tearEdge * 0.35;
  col *= 1.0 - rollBar;

  gl_FragColor = kvComposite(baseSample, col, rawUv, uGwWholeCanvas);
}`,

  camcorderOsdWall: `uniform float uCoWholeCanvas;
uniform float uCoTile;
uniform float uCoExposure;
uniform float uCoSaturation;
uniform float uCoGrain;
uniform float uCoBlackLift;
uniform float uCoOsd;
uniform vec3 uCoOsdTint;

void main() {
  vec2 res = max(uResolution, vec2(1.0));
  vec2 rawUv = vUv;
  vec2 q = rawUv;
  if (uCoTile > 1.5) {
    float nTile = floor(uCoTile + 0.5);
    q = fract(q * nTile);
  }
  vec4 baseSample = safeTex(q);
  vec3 col = baseSample.rgb * uCoExposure;
  float l = luma(col);
  col = max(mix(vec3(l), col, uCoSaturation), 0.0);
  if (uCoGrain > 0.001) {
    float g1 = h21(floor(rawUv * res) + uTime * 31.7) - 0.5;
    float g2 = h21(floor(rawUv * res * 0.5) + uTime * 17.3) - 0.5;
    col += (g1 * 0.65 + g2 * 0.45) * uCoGrain;
  }
  col = max(col, uCoBlackLift * mix(vec3(1.0), uCoOsdTint, 0.45));
  col = drawOsd(col, rawUv, res, uCoOsd, uCoOsdTint);

  gl_FragColor = kvComposite(baseSample, col, rawUv, uCoWholeCanvas);
}`,
};

export function buildVhsFragmentShader(key: VhsEffectKey): string {
  return `${VHS_GLSL_PREAMBLE}\n${VHS_SHADER_BODIES[key]}`;
}
