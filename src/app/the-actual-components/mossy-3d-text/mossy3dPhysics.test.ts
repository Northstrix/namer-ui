import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_ROPE_COLORS,
  MOSS_PALETTE,
  createFallbackNamerColliders,
  createHoverField,
  createRopeSystem,
  evalMossColonyField,
  extractTextCollidersFromMask,
  sampleHoverField,
  sampleThreeStopGradient,
  stepHoverField,
  stepRopeSimulation,
  hexToRgbNormalized,
} from "./mossy3dPhysics";

test("hover field starts neutral (0), blooms strictly at cursor, and follows cursor across glyphs", () => {
  const field = createHoverField(40, 16);
  assert.equal(sampleHoverField(field, 0.2, 0.5), 0);
  assert.equal(sampleHoverField(field, 0.8, 0.5), 0);

  for (let i = 0; i < 20; i++) {
    stepHoverField(field, true, 0.16, 0.5, 0.03);
  }
  const nearLeft = sampleHoverField(field, 0.16, 0.5);
  const farRight = sampleHoverField(field, 0.88, 0.5);
  assert.ok(nearLeft > 0.82, `expected nearLeft > 0.82, got ${nearLeft}`);
  assert.ok(farRight < 0.02, `expected farRight < 0.02 (bare stone away from cursor), got ${farRight}`);

  // Move cursor to right glyph and step ~1 second -> moss must follow cursor to right while left recedes
  for (let i = 0; i < 36; i++) {
    stepHoverField(field, true, 0.86, 0.5, 0.03);
  }
  const trackedRight = sampleHoverField(field, 0.86, 0.5);
  const fadedLeft = sampleHoverField(field, 0.16, 0.5);
  assert.ok(trackedRight > 0.85, `expected trackedRight > 0.85 after moving cursor, got ${trackedRight}`);
  assert.ok(fadedLeft < 0.05, `expected previous left glyph to fade back to neutral (<0.05), got ${fadedLeft}`);

  for (let i = 0; i < 45; i++) {
    stepHoverField(field, false, 0.86, 0.5, 0.03);
  }
  assert.ok(sampleHoverField(field, 0.86, 0.5) < 0.03, "expected field to relax back to neutral");
});

test("falling ropes collide with fallback 3D 'נמר' colliders rather than passing cleanly through", () => {
  const colliders = createFallbackNamerColliders();
  const ropes = createRopeSystem({ strands: 6, nodesPerStrand: 26 });
  let totalContacts = 0;

  for (let frame = 0; frame < 90; frame++) {
    const res = stepRopeSimulation(ropes, colliders, 1 / 60);
    totalContacts += res.contactCount;
  }

  assert.ok(totalContacts > 0, "expected ropes falling onto 'נמר' to register 3D surface contacts");
  for (let i = 0; i < ropes.positions.length; i++) {
    assert.ok(Number.isFinite(ropes.positions[i]), "rope positions must remain finite");
  }
});

test("extractTextCollidersFromMask coalesces horizontal runs cleanly", () => {
  const mask = new Uint8Array(20 * 10);
  for (let y = 1; y <= 3; y++) {
    for (let x = 2; x <= 7; x++) {
      mask[y * 20 + x] = 255;
    }
  }
  const boxes = extractTextCollidersFromMask(mask, 20, 10, 4, 2, 0.5);
  assert.ok(boxes.length >= 1);
  assert.ok(boxes[0].minX < boxes[0].maxX);
});

test("sampleThreeStopGradient interpolates across #4776cb, #a19fe5, #6cc606", () => {
  const stops: [
    ReturnType<typeof hexToRgbNormalized>,
    ReturnType<typeof hexToRgbNormalized>,
    ReturnType<typeof hexToRgbNormalized>,
  ] = [
    hexToRgbNormalized("#4776cb"),
    hexToRgbNormalized("#a19fe5"),
    hexToRgbNormalized("#6cc606"),
  ];
  const start = sampleThreeStopGradient(stops, 0, 1);
  const end = sampleThreeStopGradient(stops, 1, 0);
  assert.ok(start.b > start.r);
  assert.ok(end.g > end.b);
});

test("MOSS_PALETTE preserves exact botanical hexes from reference files", () => {
  assert.equal(MOSS_PALETTE.olive, "#4e690b");
  assert.equal(MOSS_PALETTE.green, "#688e12");
  assert.equal(MOSS_PALETTE.fresh, "#a8bb32");
  assert.equal(MOSS_PALETTE.brown, "#45371b");
  assert.equal(MOSS_PALETTE.substrateDark, "#121a06");
  assert.equal(MOSS_PALETTE.substrateCore, "#243009");
  assert.equal(MOSS_PALETTE.substrateLight, "#3e4b0d");
  assert.equal(MOSS_PALETTE.carpetDark, "#1e2e08");
  assert.equal(MOSS_PALETTE.carpetLight, "#405516");
  assert.equal(MOSS_PALETTE.floorOlive, "#405b14");
  assert.equal(MOSS_PALETTE.floorFresh, "#7b932b");
  assert.equal(MOSS_PALETTE.sporophyteSeta, "#63351d");
  assert.equal(MOSS_PALETTE.sporophyteCapsule, "#98722b");
});

test("evalMossColonyField produces bounded coverage with distinct colony pillows and rock channels", () => {
  let minCov = 1;
  let maxCov = 0;
  for (let ix = -20; ix <= 20; ix++) {
    for (let iz = -5; iz <= 5; iz++) {
      const { coverage, pillowHeight } = evalMossColonyField(ix * 0.14, 0.4, iz * 0.12);
      assert.ok(coverage >= 0 && coverage <= 1);
      assert.ok(pillowHeight >= 0 && pillowHeight <= 1);
      if (coverage < minCov) minCov = coverage;
      if (coverage > maxCov) maxCov = coverage;
    }
  }
  assert.ok(maxCov > 0.6, `expected lush colony peaks (>0.6), got ${maxCov}`);
  assert.ok(minCov < 0.25, `expected visible bare-stone channels (<0.25), got ${minCov}`);
});

import {
  YARN_LEAD_SAMPLES,
  YARN_PLY_COUNT,
  YARN_PLY_SIDES,
  buildExtrudedTextMesh,
  createStrandTubeGeometry,
  getYarnSampleCount,
  updateStrandTubeGeometry,
} from "./mossy3dGeometry";
import * as THREE from "three";

test("3-ply yarn tube geometry builds continuous offscreen upper lead and flat sheared tip end-caps", () => {
  const nodesPerStrand = 20;
  const ropes = createRopeSystem({ strands: 2, nodesPerStrand, inletY: 2.1 });
  const geo = createStrandTubeGeometry(nodesPerStrand, YARN_PLY_SIDES);

  const samples = getYarnSampleCount(nodesPerStrand);
  const expectedTubeVerts = YARN_PLY_COUNT * samples * YARN_PLY_SIDES;
  const expectedCapVerts = YARN_PLY_COUNT * (1 + YARN_PLY_SIDES);
  assert.equal(geo.attributes.position.count, expectedTubeVerts + expectedCapVerts);

  updateStrandTubeGeometry(geo, ropes.positions, 0, nodesPerStrand, ropes.radius, YARN_PLY_SIDES);
  const posAttr = geo.attributes.position;
  // First sample sits well above particle 0 due to YARN_LEAD_SAMPLES offscreen lead
  assert.ok(posAttr.getY(0) > ropes.positions[1] + 1.5);
  // Tip cap center vertex is finite and aligned near bottom tip node
  const capCenterIdx = expectedTubeVerts;
  assert.ok(Number.isFinite(posAttr.getX(capCenterIdx)));
  assert.ok(Number.isFinite(posAttr.getY(capCenterIdx)));
  assert.ok(YARN_LEAD_SAMPLES >= 12);
});

test("outer 3-ply yarn surface stays completely clear of ExtrudeGeometry mesh triangles on 'נמר'", () => {
  const { geometry, colliders, bounds } = buildExtrudedTextMesh("נמר");
  const ropes = createRopeSystem({
    strands: 7,
    nodesPerStrand: 26,
    widthSpan: Math.max(2.6, bounds.width * 0.86),
    inletY: bounds.minY + bounds.height + 1.38,
    floorY: -1.24,
  });

  // Settle for 120 frames + pointer sweep across text
  for (let frame = 0; frame < 120; frame++) {
    stepRopeSimulation(ropes, colliders, 1 / 60, {
      timeSec: frame * 0.016,
      pointerActive: frame > 60,
      pointerWorldX: Math.sin(frame * 0.1) * 1.8,
      pointerWorldY: 0.2,
    });
  }

  // Extract triangles from non-indexed ExtrudeGeometry
  const textPos = geometry.attributes.position;
  const tri = new THREE.Triangle();
  const pt = new THREE.Vector3();
  const closest = new THREE.Vector3();
  const tris: THREE.Triangle[] = [];
  for (let i = 0; i < textPos.count; i += 3) {
    tris.push(
      new THREE.Triangle(
        new THREE.Vector3().fromBufferAttribute(textPos, i),
        new THREE.Vector3().fromBufferAttribute(textPos, i + 1),
        new THREE.Vector3().fromBufferAttribute(textPos, i + 2)
      )
    );
  }

  const strandGeo = createStrandTubeGeometry(26, YARN_PLY_SIDES);
  let minVertToMeshDist = Infinity;
  let maxPenetratedBox = 0;

  for (let s = 0; s < ropes.strands; s++) {
    updateStrandTubeGeometry(strandGeo, ropes.positions, s, 26, ropes.radius, YARN_PLY_SIDES);
    const tubePos = strandGeo.attributes.position;
    for (let v = 0; v < tubePos.count; v++) {
      pt.fromBufferAttribute(tubePos, v);
      for (const box of colliders) {
        if (
          pt.x >= box.minX &&
          pt.x <= box.maxX &&
          pt.y >= box.minY &&
          pt.y <= box.maxY &&
          pt.z >= box.minZ &&
          pt.z <= box.maxZ
        ) {
          const pen = Math.min(
            pt.x - box.minX,
            box.maxX - pt.x,
            pt.y - box.minY,
            box.maxY - pt.y,
            pt.z - box.minZ,
            box.maxZ - pt.z
          );
          if (pen > maxPenetratedBox) maxPenetratedBox = pen;
        }
      }
      if (
        pt.x < bounds.minX - 0.15 ||
        pt.x > bounds.minX + bounds.width + 0.15 ||
        pt.y < bounds.minY - 0.15 ||
        pt.y > bounds.minY + bounds.height + 0.15 ||
        Math.abs(pt.z) > bounds.depth * 0.5 + 0.15
      ) {
        continue;
      }
      for (let t = 0; t < tris.length; t++) {
        tri.a.copy(tris[t].a);
        tri.b.copy(tris[t].b);
        tri.c.copy(tris[t].c);
        tri.closestPointToPoint(pt, closest);
        const d = pt.distanceTo(closest);
        if (d < minVertToMeshDist) minVertToMeshDist = d;
      }
    }
  }

  assert.equal(maxPenetratedBox, 0, `expected zero penetration into colliders, got ${maxPenetratedBox}`);
  assert.ok(
    minVertToMeshDist > 0.0005 && minVertToMeshDist < 0.016,
    `expected outer 3-ply yarn surface to make close tangential contact (0.0005..0.016), got ${minVertToMeshDist}`
  );
  geometry.dispose();
  strandGeo.dispose();
});

test("DEFAULT_ROPE_COLORS specifies exact 7 requested default thread colors", () => {
  assert.deepEqual(DEFAULT_ROPE_COLORS, [
    "#00a2fa",
    "#FA00A2",
    "#D500FA",
    "#FA5800",
    "#7700FA",
    "#FA0025",
    "#A2FA00",
  ]);
});


