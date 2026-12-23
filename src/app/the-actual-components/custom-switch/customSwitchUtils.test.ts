import assert from "node:assert/strict";
import test from "node:test";
import {
  computeCustomSwitchWordFit,
  computeSwitchWordBaseSize,
} from "./customSwitchUtils";

test("computeSwitchWordBaseSize balances base size across short and long label pairs", () => {
  assert.equal(computeSwitchWordBaseSize("ON", "OFF", 28), 10);
  assert.equal(computeSwitchWordBaseSize("ON", "NO", 28), 11);
  assert.equal(computeSwitchWordBaseSize("LIVE", "IDLE", 28), 9);
  assert.ok(computeSwitchWordBaseSize("ON", "OFF", 36) > 10);
});

test("computeCustomSwitchWordFit centers SVG coordinates and shrinks oversized words safely", () => {
  const onFit = computeCustomSwitchWordFit("ON", undefined, 2, 35, 28, 27);
  const offFit = computeCustomSwitchWordFit("OFF", undefined, 2, 35, 28, 27);
  const longFit = computeCustomSwitchWordFit("ACTIVATED", undefined, 2, 35, 28, 27);

  assert.equal(onFit.fontSize, 11);
  assert.equal(offFit.fontSize, 10);
  assert.ok(longFit.fontSize < offFit.fontSize);
  assert.ok(longFit.fontSize >= 6.5);
  assert.ok(onFit.y > 14 && onFit.y < 20);
  assert.ok(onFit.x > 4 && onFit.x < 18);
});

test("computeCustomSwitchWordFit disables Latin letter-spacing for Hebrew RTL glyphs", () => {
  const heOn = computeCustomSwitchWordFit("כן", undefined, 1, 35, 28, 27);
  const heOff = computeCustomSwitchWordFit("לא", undefined, 1, 35, 28, 27);
  assert.equal(heOn.letterSpacing, 0);
  assert.equal(heOff.letterSpacing, 0);
  assert.equal(heOn.fontSize, 11);
});
