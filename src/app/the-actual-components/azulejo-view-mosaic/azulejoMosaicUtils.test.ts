import test from "node:test";
import assert from "node:assert/strict";
import {
  AZULEJO_MOTIFS,
  AZULEJO_PALETTES,
  DEFAULT_AZULEJO_ITEMS,
  buildAzulejoCssBackgroundSnippet,
  buildAzulejoTileSvgMarkup,
  createAzulejoPixelField,
  filterAndOrderTiles,
  generateAzulejoMotifShapes,
  nextTileRotation,
  normalizeTileRotation,
  resolveAzulejoPalette,
  sanitizeViewTransitionName,
  stepAzulejoPixelField,
  stepSelectedTileId,
} from "./azulejoMosaicUtils";

test("all 8 Mediterranean motifs emit valid geometric SVG shapes", () => {
  const palette = AZULEJO_PALETTES.aegean;
  for (const motif of AZULEJO_MOTIFS) {
    const shapes = generateAzulejoMotifShapes(motif, palette);
    assert.ok(shapes.length >= 5, `${motif} should have at least 5 shapes`);
    assert.equal(shapes[0].kind, "rect", `${motif} starts with base tile rect`);

    const svg = buildAzulejoTileSvgMarkup(motif, palette, 90, 128);
    assert.ok(svg.startsWith("<svg "));
    assert.ok(svg.includes('width="128" height="128"'));
    assert.ok(svg.includes('transform="rotate(90 50 50)"'));
    assert.ok(svg.endsWith("</svg>"));
  }
});

test("buildAzulejoCssBackgroundSnippet escapes SVG cleanly into CSS data URI", () => {
  const css = buildAzulejoCssBackgroundSnippet(
    "star",
    AZULEJO_PALETTES.terracotta,
    180,
    96
  );
  assert.ok(css.includes("background-image: url(\"data:image/svg+xml,"));
  assert.ok(css.includes("background-size: 96px 96px;"));
  assert.ok(css.includes(AZULEJO_PALETTES.terracotta.base));
});

test("tile rotation helpers wrap cleanly across 0, 90, 180, 270", () => {
  assert.equal(nextTileRotation(0), 90);
  assert.equal(nextTileRotation(90), 180);
  assert.equal(nextTileRotation(180), 270);
  assert.equal(nextTileRotation(270), 0);
  assert.equal(normalizeTileRotation(-90), 270);
  assert.equal(normalizeTileRotation(450), 90);
  assert.equal(normalizeTileRotation(Number.NaN), 0);
});

test("resolveAzulejoPalette returns named preset or fills custom shimmer colors", () => {
  assert.equal(resolveAzulejoPalette("obsidian").id, "obsidian");
  assert.equal(resolveAzulejoPalette().id, "aegean");

  const custom = resolveAzulejoPalette({
    id: "custom-coastal",
    label: "Custom Coastal",
    base: "#ffffff",
    primary: "#112233",
    secondary: "#224466",
    accent: "#ffaa00",
    grout: "#cccccc",
    shimmerColors: [],
  });
  assert.deepEqual(custom.shimmerColors, [
    "#ffffff",
    "#112233",
    "#224466",
    "#ffaa00",
  ]);
});

test("sanitizeViewTransitionName produces valid CSS identifiers without collisions", () => {
  assert.equal(sanitizeViewTransitionName("123 Tile!@#"), "vt-123-tile");
  assert.equal(
    sanitizeViewTransitionName("azulejo-r1-lisbon-petal"),
    "azulejo-r1-lisbon-petal"
  );
  assert.equal(sanitizeViewTransitionName("   "), "vt-tile");
});

test("filterAndOrderTiles and stepSelectedTileId behave deterministically", () => {
  const floral = filterAndOrderTiles(DEFAULT_AZULEJO_ITEMS, "Floral");
  assert.equal(floral.length, 2);
  assert.ok(floral.every((item) => item.category === "Floral"));

  const searched = filterAndOrderTiles(DEFAULT_AZULEJO_ITEMS, "all", "porto");
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, "porto-diamond");

  const firstId = DEFAULT_AZULEJO_ITEMS[0].id;
  const lastId = DEFAULT_AZULEJO_ITEMS[DEFAULT_AZULEJO_ITEMS.length - 1].id;
  assert.equal(stepSelectedTileId(DEFAULT_AZULEJO_ITEMS, firstId, -1), lastId);
  assert.equal(stepSelectedTileId(DEFAULT_AZULEJO_ITEMS, lastId, 1), firstId);
  assert.equal(stepSelectedTileId([], firstId, 1), null);
});

test("azulejo pixel shimmer blooms while active and settles to allIdle on disappear", () => {
  const particles = createAzulejoPixelField({
    width: 120,
    height: 120,
    gap: 12,
    speed: 45,
    colors: AZULEJO_PALETTES.aegean.shimmerColors,
    reducedMotion: false,
    originX: 60,
    originY: 60,
  });
  assert.ok(particles.length > 20);

  let anyActive = false;
  for (let i = 0; i < 40; i++) {
    stepAzulejoPixelField({
      particles,
      active: true,
      speed: 45,
      reducedMotion: false,
      pointerX: 40,
      pointerY: 40,
    });
  }
  anyActive = particles.some((p) => p.size > 0.1);
  assert.equal(anyActive, true);

  let settled = false;
  for (let i = 0; i < 80; i++) {
    settled = stepAzulejoPixelField({
      particles,
      active: false,
      speed: 45,
      reducedMotion: false,
    });
    if (settled) break;
  }
  assert.equal(settled, true);
  assert.ok(particles.every((p) => p.size === 0 && p.isIdle));
});
