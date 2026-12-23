import { test } from "node:test";
import assert from "node:assert/strict";
import {
  VHS_EFFECT_DEFINITIONS,
  VHS_PRESETS,
  buildPresetState,
  clampControlNumber,
  computeChessboardLayout,
  computeImageFitScale,
  createDefaultEnabledEffects,
  getUniformName,
  hexToRgbArray,
  sortActiveEffectDefinitions,
} from "./vhsPackUtils";
import { buildVhsFragmentShader } from "./vhsPackShaders";

test("all 12 VHS Pack effects are defined with unique keys, prefixes, and shader bodies", () => {
  assert.equal(VHS_EFFECT_DEFINITIONS.length, 12);
  const keys = new Set(VHS_EFFECT_DEFINITIONS.map((d) => d.key));
  const prefixes = new Set(VHS_EFFECT_DEFINITIONS.map((d) => d.prefix));
  assert.equal(keys.size, 12);
  assert.equal(prefixes.size, 12);

  for (const def of VHS_EFFECT_DEFINITIONS) {
    const frag = buildVhsFragmentShader(def.key);
    assert.ok(frag.includes(`u${def.prefix}WholeCanvas`));
    assert.ok(frag.includes("void main()"));
    for (const ctrl of def.controls) {
      const uniformName = getUniformName(def.prefix, ctrl.k);
      assert.ok(
        frag.includes(uniformName),
        `Missing uniform ${uniformName} in shader ${def.key}`
      );
    }
  }
});

test("default enabled passes match classic broadcast tape pipeline order", () => {
  const defaults = createDefaultEnabledEffects();
  const active = sortActiveEffectDefinitions(defaults);
  assert.deepEqual(
    active.map((d) => d.key),
    ["vhsMagneticTape", "vhsTrackingSync", "crtScanlines"]
  );
});

test("pass order sorting places camcorder tile before tape, drops, glitch, scanlines, phosphor, optics", () => {
  const active = sortActiveEffectDefinitions({
    crtTubeOptics: true,
    camcorderOsdWall: true,
    vhsMagneticTape: true,
    crtPhosphorMask: true,
    timeBaseBurstGlitch: true,
    vhsFmDropouts: true,
    crtScanlines: true,
  });
  assert.deepEqual(
    active.map((d) => d.key),
    [
      "camcorderOsdWall",
      "vhsMagneticTape",
      "vhsFmDropouts",
      "timeBaseBurstGlitch",
      "crtScanlines",
      "crtPhosphorMask",
      "crtTubeOptics",
    ]
  );
});

test("hexToRgbArray handles 3-digit, 6-digit, and fallback hex strings", () => {
  assert.deepEqual(hexToRgbArray("#fff"), [1, 1, 1]);
  const [r, g, b] = hexToRgbArray("#39bdff");
  assert.ok(Math.abs(r - 0x39 / 255) < 1e-6);
  assert.ok(Math.abs(g - 0xbd / 255) < 1e-6);
  assert.ok(Math.abs(b - 1) < 1e-6);
  assert.deepEqual(hexToRgbArray("invalid"), [1, 1, 1]);
});

test("computeImageFitScale maintains accurate aspect ratios for cover and contain", () => {
  const [sxCover, syCover] = computeImageFitScale(1600, 1000, 1000, 1000, "cover");
  assert.equal(sxCover, 1);
  assert.ok(Math.abs(syCover - 1 / 1.6) < 1e-6);

  const [sxContain, syContain] = computeImageFitScale(1600, 1000, 1000, 1000, "contain");
  assert.ok(Math.abs(sxContain - 1.6) < 1e-6);
  assert.equal(syContain, 1);
});

test("presets cleanly apply enabled states and override control defaults", () => {
  assert.equal(VHS_PRESETS.length, 5);
  const rutt = buildPresetState("rutt-etra");
  assert.equal(rutt.enabled.ruttEtraScan, true);
  assert.equal(rutt.enabled.crtPhosphorMask, true);
  assert.equal(rutt.enabled.crtTubeOptics, true);
  assert.equal(rutt.enabled.vhsMagneticTape, false);
  assert.equal(rutt.values.ruttEtraScan.lines, 84);
  assert.equal(rutt.values.crtPhosphorMask.maskType, 3);
});

test("calibration chessboard layout keeps integer tiles with no horizontal overflow", () => {
  for (const [w, h] of [
    [640, 400],
    [390, 240],
    [1280, 720],
    [24, 24],
  ]) {
    const lay = computeChessboardLayout(w, h);
    assert.ok(lay.s >= 9);
    assert.ok(lay.cols >= 1);
    assert.equal(lay.width, lay.cols * lay.s);
    assert.ok(lay.width <= w);
    assert.equal(lay.r, w - lay.width);
  }
});

test("control clamping enforces slider bounds cleanly", () => {
  const ctrl = VHS_EFFECT_DEFINITIONS[0].controls[0];
  assert.equal(clampControlNumber(-5, ctrl), 0);
  assert.equal(clampControlNumber(5, ctrl), 1);
  assert.equal(clampControlNumber(NaN, ctrl), ctrl.d);
});
