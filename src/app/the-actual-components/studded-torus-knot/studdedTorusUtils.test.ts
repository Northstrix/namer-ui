import test from "node:test";
import assert from "node:assert/strict";
import {
  clampStarCount,
  clampTorusKnotSpec,
  computeTorusKnotFrame,
  dotVec3,
  evaluateTorusKnotPoint,
  generateStarField,
  generateStudTransforms,
} from "./studdedTorusUtils";

test("evaluateTorusKnotPoint closes seamlessly after a full 2*PI*p cycle", () => {
  const p = 2;
  const q = 3;
  const r = 1.1;
  const a = evaluateTorusKnotPoint(0, p, q, r);
  const b = evaluateTorusKnotPoint(Math.PI * 2 * p, p, q, r);
  assert.ok(Math.abs(a.x - b.x) < 1e-6);
  assert.ok(Math.abs(a.y - b.y) < 1e-6);
  assert.ok(Math.abs(a.z - b.z) < 1e-6);
});

test("computeTorusKnotFrame yields mutually orthonormal basis vectors", () => {
  const frame = computeTorusKnotFrame(1.23, 3, 4, 1.0);
  const tLen = Math.hypot(frame.tangent.x, frame.tangent.y, frame.tangent.z);
  const nLen = Math.hypot(frame.normal.x, frame.normal.y, frame.normal.z);
  const bLen = Math.hypot(frame.binormal.x, frame.binormal.y, frame.binormal.z);

  assert.ok(Math.abs(tLen - 1) < 1e-5);
  assert.ok(Math.abs(nLen - 1) < 1e-5);
  assert.ok(Math.abs(bLen - 1) < 1e-5);
  assert.ok(Math.abs(dotVec3(frame.tangent, frame.normal)) < 1e-4);
  assert.ok(Math.abs(dotVec3(frame.normal, frame.binormal)) < 1e-4);
});

test("generateStudTransforms builds exact staggered ring count with valid outward normals", () => {
  const spec = clampTorusKnotSpec({ p: 2, q: 3, studRows: 24, studPerRing: 6, tube: 0.34, studHeight: 0.22 });
  const studs = generateStudTransforms(spec);
  assert.equal(studs.length, 24 * 6);

  for (const s of studs) {
    const nLen = Math.hypot(s.normal.x, s.normal.y, s.normal.z);
    assert.ok(Math.abs(nLen - 1) < 1e-4);
    assert.ok(Number.isFinite(s.position.x));
    assert.ok(Number.isFinite(s.collarPosition.y));
  }
});

test("generateStarField creates deterministic twinkling star coordinates outside knot silhouette", () => {
  assert.equal(clampStarCount(2000), 1200);
  assert.equal(clampStarCount(-5), 0);

  const a = generateStarField(120, 2.35, 4.65, 1337);
  const b = generateStarField(120, 2.35, 4.65, 1337);
  assert.equal(a.length, 120);
  assert.deepEqual(a, b);

  for (const star of a) {
    const dist = Math.hypot(star.x, star.y, star.z);
    assert.ok(dist >= 2.34 && dist <= 4.66, `star radius out of bounds: ${dist}`);
    assert.ok(star.size > 0);
    assert.ok(star.brightness > 0 && star.brightness <= 1);
  }
});

