import * as THREE from "three";
import {
  BoxCollider3D,
  MOSS_PALETTE,
  createSeededRandom,
  evalMossColonyField,
  extractTextCollidersFromMask,
  createFallbackNamerColliders,
  mossValueNoise3D,
  smoothstep,
} from "./mossy3dPhysics";
import {
  NAMER_GLYPH_VECTORS,
  NAMER_SVG_HEIGHT,
  NAMER_SVG_WIDTH,
} from "../../../components/namerMarkVectors";

export interface BuiltTextMeshData {
  geometry: THREE.BufferGeometry;
  colliders: BoxCollider3D[];
  bounds: { minX: number; minY: number; width: number; height: number; depth: number };
}

export interface MossInstanceMeta {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  baseScale: number;
  u: number;
  v: number;
  phase: number;
  shade: number;
}

export interface MossColonySites {
  cushions: MossInstanceMeta[];
  shoots: MossInstanceMeta[][];
  sporophytes: MossInstanceMeta[];
}

/**
 * Detects software WebGL rasterizers (SwiftShader/llvmpipe) to safely reduce render cost
 * without altering visible scene geometry, lights, or content.
 */
export function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "");
    return /SwiftShader|llvmpipe|softpipe|Software|Microsoft Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

/**
 * Checks whether a 2D closed polygon is counter-clockwise (positive signed area).
 */
function signedArea(pts: Array<{ x: number; y: number }>): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area * 0.5;
}

function pointInPoly(px: number, py: number, poly: Array<{ x: number; y: number }>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x,
      yi = poly[i].y;
    const xj = poly[j].x,
      yj = poly[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Extracts closed, hole-aware 2D contours from an integer binary alpha mask
 * using directed pixel-boundary tracing (guaranteed simple loops without crossings).
 */
function traceMaskContours(
  mask: Uint8Array,
  width: number,
  height: number
): Array<Array<{ x: number; y: number }>> {
  const isSolid = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < width && y < height && mask[y * width + x] > 120;

  // Directed boundary half-edges along pixel grid intersections (0..width) x (0..height)
  const edges = new Map<string, Array<{ sx: number; sy: number; ex: number; ey: number }>>();
  const addEdge = (sx: number, sy: number, ex: number, ey: number) => {
    const key = `${sx},${sy}`;
    let list = edges.get(key);
    if (!list) {
      list = [];
      edges.set(key, list);
    }
    list.push({ sx, sy, ex, ey });
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!isSolid(x, y)) continue;
      // Keep outer loops CCW in canvas space (Y down -> flipped later in 3D)
      if (!isSolid(x, y - 1)) addEdge(x, y, x + 1, y); // top edge -> right
      if (!isSolid(x + 1, y)) addEdge(x + 1, y, x + 1, y + 1); // right edge -> down
      if (!isSolid(x, y + 1)) addEdge(x + 1, y + 1, x, y + 1); // bottom edge -> left
      if (!isSolid(x - 1, y)) addEdge(x, y + 1, x, y); // left edge -> up
    }
  }

  const loops: Array<Array<{ x: number; y: number }>> = [];
  for (const [, list] of edges) {
    while (list.length > 0) {
      const start = list.pop()!;
      const poly: Array<{ x: number; y: number }> = [{ x: start.sx, y: start.sy }];
      let cx = start.ex;
      let cy = start.ey;
      let prevDx = start.ex - start.sx;
      let prevDy = start.ey - start.sy;
      let guard = 0;

      while ((cx !== start.sx || cy !== start.sy) && guard < 20000) {
        guard++;
        const nextList = edges.get(`${cx},${cy}`);
        if (!nextList || nextList.length === 0) break;

        // If 2 edges meet at a saddle diagonal vertex, prefer turning right/staying tight around solid pixels
        let bestIdx = 0;
        if (nextList.length > 1) {
          let bestCross = -Infinity;
          for (let k = 0; k < nextList.length; k++) {
            const cand = nextList[k];
            const ndx = cand.ex - cand.sx;
            const ndy = cand.ey - cand.sy;
            const cross = prevDx * ndy - prevDy * ndx;
            if (cross > bestCross) {
              bestCross = cross;
              bestIdx = k;
            }
          }
        }

        const next = nextList.splice(bestIdx, 1)[0];
        poly.push({ x: next.sx, y: next.sy });
        prevDx = next.ex - next.sx;
        prevDy = next.ey - next.sy;
        cx = next.ex;
        cy = next.ey;
      }

      if (poly.length >= 6) {
        // Remove collinear midpoint vertices
        const simplified: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < poly.length; i++) {
          const prev = poly[(i - 1 + poly.length) % poly.length];
          const curr = poly[i];
          const next = poly[(i + 1) % poly.length];
          const cross =
            (curr.x - prev.x) * (next.y - curr.y) -
            (curr.y - prev.y) * (next.x - curr.x);
          if (Math.abs(cross) > 1e-6) {
            simplified.push(curr);
          }
        }
        if (simplified.length >= 4) {
          loops.push(simplified);
        }
      }
    }
  }

  // Smooth corner staircases lightly using Chaikin averaging
  return loops.map((poly) => {
    let cur = poly;
    for (let pass = 0; pass < 2; pass++) {
      const next: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < cur.length; i++) {
        const p0 = cur[i];
        const p1 = cur[(i + 1) % cur.length];
        next.push({
          x: p0.x * 0.72 + p1.x * 0.28,
          y: p0.y * 0.72 + p1.y * 0.28,
        });
        next.push({
          x: p0.x * 0.28 + p1.x * 0.72,
          y: p0.y * 0.28 + p1.y * 0.72,
        });
      }
      cur = next;
    }
    return cur;
  });
}

const _vectorNamerCache = new Map<
  string,
  { shapes: THREE.Shape[]; colliders: BoxCollider3D[] }
>();

/**
 * Builds crisp, silky-smooth Three.js Shapes directly from exact vector Bézier contours for "נמר".
 */
function buildVectorNamerShapesAndColliders(
  targetWidth: number,
  depth: number,
  bevelThickness: number
): { shapes: THREE.Shape[]; colliders: BoxCollider3D[] } {
  const cacheKey = `${targetWidth.toFixed(3)}|${depth.toFixed(3)}|${bevelThickness.toFixed(3)}`;
  const cached = _vectorNamerCache.get(cacheKey);
  if (cached) return cached;

  const aspect = NAMER_SVG_HEIGHT / NAMER_SVG_WIDTH;
  const worldWidth = targetWidth;
  const worldHeight = worldWidth * aspect;
  const scaleX = worldWidth / NAMER_SVG_WIDTH;
  const scaleY = worldHeight / NAMER_SVG_HEIGHT;

  const toWorldX = (svgX: number) => (svgX - NAMER_SVG_WIDTH * 0.5) * scaleX;
  const toWorldY = (svgY: number) => (NAMER_SVG_HEIGHT * 0.5 - svgY) * scaleY;

  const shapes: THREE.Shape[] = [];
  const sampledPolys: Array<Array<{ x: number; y: number }>> = [];

  for (const glyph of NAMER_GLYPH_VECTORS) {
    const shape = new THREE.Shape();
    for (const seg of glyph.segments) {
      switch (seg.cmd) {
        case "M":
          shape.moveTo(toWorldX(seg.x), toWorldY(seg.y));
          break;
        case "L":
          shape.lineTo(toWorldX(seg.x), toWorldY(seg.y));
          break;
        case "Q":
          shape.quadraticCurveTo(
            toWorldX(seg.cx),
            toWorldY(seg.cy),
            toWorldX(seg.x),
            toWorldY(seg.y)
          );
          break;
        case "C":
          shape.bezierCurveTo(
            toWorldX(seg.c1x),
            toWorldY(seg.c1y),
            toWorldX(seg.c2x),
            toWorldY(seg.c2y),
            toWorldX(seg.x),
            toWorldY(seg.y)
          );
          break;
        case "Z":
          shape.closePath();
          break;
      }
    }

    // Check winding direction so ExtrudeGeometry faces outward cleanly (outer shape CCW)
    const rawPts = shape.getSpacedPoints(72);
    const pts = rawPts.map((p) => ({ x: p.x, y: p.y }));
    if (signedArea(pts) < 0) {
      // Rebuild reversed if CW
      const reversed = [...pts].reverse();
      const fixedShape = new THREE.Shape(reversed.map((p) => new THREE.Vector2(p.x, p.y)));
      shapes.push(fixedShape);
      sampledPolys.push(reversed);
    } else {
      shapes.push(shape);
      sampledPolys.push(pts);
    }
  }

  // Precompute tight 2D bounding boxes per glyph so rasterization skips 80%+ empty cells
  const polyBounds = sampledPolys.map((poly) => {
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (let k = 0; k < poly.length; k++) {
      const pt = poly[k];
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
    return { minX, maxX, minY, maxY };
  });

  // Rasterize smooth vector shapes into mask to extract exact PBD collider boxes
  const maskW = 192;
  const maskH = 72;
  const mask = new Uint8Array(maskW * maskH);
  for (let row = 0; row < maskH; row++) {
    const wy = worldHeight * 0.5 - ((row + 0.5) / maskH) * worldHeight;
    for (let col = 0; col < maskW; col++) {
      const wx = ((col + 0.5) / maskW) * worldWidth - worldWidth * 0.5;
      for (let s = 0; s < sampledPolys.length; s++) {
        const pb = polyBounds[s];
        if (wx < pb.minX || wx > pb.maxX || wy < pb.minY || wy > pb.maxY) continue;
        if (pointInPoly(wx, wy, sampledPolys[s])) {
          mask[row * maskW + col] = 255;
          break;
        }
      }
    }
  }

  // Exact ExtrudeGeometry boundary: XY expands by bevelSize (bevelThickness * 0.5) plus 0.5-texel quantization bound
  const halfTexel = Math.max(worldWidth / maskW, worldHeight / maskH) * 0.5;
  const colliders = extractTextCollidersFromMask(
    mask,
    maskW,
    maskH,
    worldWidth,
    worldHeight,
    depth + bevelThickness * 2,
    bevelThickness * 0.5 + halfTexel
  );

  const built = { shapes, colliders };
  _vectorNamerCache.set(cacheKey, built);
  return built;
}

/**
 * Generates real beveled 3D ExtrudeGeometry + matching AABB collision boxes.
 * Uses exact smooth Bézier vector outlines for "נמר", with automatic Unicode fallback for custom text.
 */
export function buildExtrudedTextMesh(
  text: string,
  options: {
    targetWidth?: number;
    depth?: number;
    bevelThickness?: number;
  } = {}
): BuiltTextMeshData {
  const depth = options.depth ?? 0.68;
  const bevelThickness = options.bevelThickness ?? 0.085;
  const targetWidth = options.targetWidth ?? 5.4;

  // High-precision vector Bézier geometry for the canonical "נמר" monogram
  if (text.trim() === "נמר") {
    const { shapes, colliders } = buildVectorNamerShapesAndColliders(
      targetWidth,
      depth,
      bevelThickness
    );
    const geometry = new THREE.ExtrudeGeometry(shapes, {
      depth,
      bevelEnabled: true,
      bevelThickness,
      bevelSize: bevelThickness * 0.5,
      bevelOffset: 0,
      bevelSegments: 2,
      curveSegments: 9,
    });
    geometry.translate(0, 0, -depth * 0.5);
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    const bb = geometry.boundingBox!;
    return {
      geometry,
      colliders:
        colliders.length > 0
          ? colliders
          : createFallbackNamerColliders(targetWidth, 1.9, depth),
      bounds: {
        minX: bb.min.x,
        minY: bb.min.y,
        width: Math.max(0.1, bb.max.x - bb.min.x),
        height: Math.max(0.1, bb.max.y - bb.min.y),
        depth: Math.max(0.1, bb.max.z - bb.min.z),
      },
    };
  }

  const isHebrew = /[\u0590-\u05FF\u0600-\u06FF]/.test(text);

  if (typeof document === "undefined") {
    const colliders = createFallbackNamerColliders(targetWidth, 1.9, depth);
    const fallbackGeo = new THREE.BoxGeometry(targetWidth, 1.8, depth);
    return {
      geometry: fallbackGeo,
      colliders,
      bounds: {
        minX: -targetWidth / 2,
        minY: -0.9,
        width: targetWidth,
        height: 1.8,
        depth,
      },
    };
  }

  const canvasW = 360;
  const canvasH = 144;
  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    const colliders = createFallbackNamerColliders(targetWidth, 1.9, depth);
    return {
      geometry: new THREE.BoxGeometry(targetWidth, 1.8, depth),
      colliders,
      bounds: {
        minX: -targetWidth / 2,
        minY: -0.9,
        width: targetWidth,
        height: 1.8,
        depth,
      },
    };
  }

  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  (ctx as CanvasRenderingContext2D & { direction?: string }).direction = isHebrew
    ? "rtl"
    : "ltr";

  // Adapt font size automatically so long custom strings still fit crisply
  let fontPx = 94;
  ctx.font = `900 ${fontPx}px "Heebo", "Alef", "Inter", Arial, sans-serif`;
  let measured = ctx.measureText(text).width;
  while (measured > canvasW - 36 && fontPx > 28) {
    fontPx -= 4;
    ctx.font = `900 ${fontPx}px "Heebo", "Alef", "Inter", Arial, sans-serif`;
    measured = ctx.measureText(text).width;
  }
  ctx.fillText(text, canvasW * 0.5, canvasH * 0.52);

  const img = ctx.getImageData(0, 0, canvasW, canvasH).data;
  let minPx = canvasW,
    maxPx = 0,
    minPy = canvasH,
    maxPy = 0;
  const mask = new Uint8Array(canvasW * canvasH);

  for (let y = 0; y < canvasH; y++) {
    for (let x = 0; x < canvasW; x++) {
      const a = img[(y * canvasW + x) * 4 + 3];
      mask[y * canvasW + x] = a;
      if (a > 120) {
        if (x < minPx) minPx = x;
        if (x > maxPx) maxPx = x;
        if (y < minPy) minPy = y;
        if (y > maxPy) maxPy = y;
      }
    }
  }

  if (maxPx <= minPx || maxPy <= minPy) {
    const colliders = createFallbackNamerColliders(targetWidth, 1.9, depth);
    return {
      geometry: new THREE.BoxGeometry(targetWidth, 1.8, depth),
      colliders,
      bounds: {
        minX: -targetWidth / 2,
        minY: -0.9,
        width: targetWidth,
        height: 1.8,
        depth,
      },
    };
  }

  // Tight cropped mask for proportional scaling
  const cropPad = 2;
  const cMinX = Math.max(0, minPx - cropPad);
  const cMaxX = Math.min(canvasW - 1, maxPx + cropPad);
  const cMinY = Math.max(0, minPy - cropPad);
  const cMaxY = Math.min(canvasH - 1, maxPy + cropPad);
  const cropW = cMaxX - cMinX + 1;
  const cropH = cMaxY - cMinY + 1;
  const cropMask = new Uint8Array(cropW * cropH);
  for (let y = 0; y < cropH; y++) {
    for (let x = 0; x < cropW; x++) {
      cropMask[y * cropW + x] = mask[(cMinY + y) * canvasW + (cMinX + x)];
    }
  }

  const worldWidth = targetWidth;
  const worldHeight = Math.max(1.25, Math.min(2.45, (cropH / cropW) * worldWidth));
  const scaleX = worldWidth / cropW;
  const scaleY = worldHeight / cropH;

  const toWorld = (pt: { x: number; y: number }) =>
    new THREE.Vector2(
      (pt.x - cropW * 0.5) * scaleX,
      (cropH * 0.5 - pt.y) * scaleY
    );

  const colliders = extractTextCollidersFromMask(
    cropMask,
    cropW,
    cropH,
    worldWidth,
    worldHeight,
    depth + bevelThickness * 2,
    bevelThickness * 0.56
  );

  try {
    const loops = traceMaskContours(cropMask, cropW, cropH);
    const worldLoops = loops.map((loop) => loop.map(toWorld));

    // Classify outer shapes vs holes via nesting depth
    const parents = worldLoops.map((loop, idx) => {
      const sample = loop[0];
      let parentIdx = -1;
      let parentAbsArea = Infinity;
      const myArea = Math.abs(signedArea(loop));
      for (let j = 0; j < worldLoops.length; j++) {
        if (j === idx) continue;
        const otherArea = Math.abs(signedArea(worldLoops[j]));
        if (otherArea > myArea + 1e-4 && pointInPoly(sample.x, sample.y, worldLoops[j])) {
          if (otherArea < parentAbsArea) {
            parentAbsArea = otherArea;
            parentIdx = j;
          }
        }
      }
      return parentIdx;
    });

    const depths = worldLoops.map((_, idx) => {
      let d = 0;
      let p = parents[idx];
      while (p !== -1 && d < 8) {
        d++;
        p = parents[p];
      }
      return d;
    });

    const shapes: THREE.Shape[] = [];
    const shapeByLoopIdx = new Map<number, THREE.Shape>();

    worldLoops.forEach((pts, idx) => {
      if (depths[idx] % 2 === 0) {
        // Outer contour -> ensure CCW
        const ordered = signedArea(pts) < 0 ? [...pts].reverse() : pts;
        const shape = new THREE.Shape(ordered);
        shapes.push(shape);
        shapeByLoopIdx.set(idx, shape);
      }
    });

    worldLoops.forEach((pts, idx) => {
      if (depths[idx] % 2 === 1) {
        const parentShape = shapeByLoopIdx.get(parents[idx]);
        if (parentShape) {
          // Hole contour -> ensure CW
          const ordered = signedArea(pts) > 0 ? [...pts].reverse() : pts;
          parentShape.holes.push(new THREE.Path(ordered));
        }
      }
    });

    if (shapes.length > 0) {
      const geometry = new THREE.ExtrudeGeometry(shapes, {
        depth,
        bevelEnabled: true,
        bevelThickness,
        bevelSize: bevelThickness * 0.56,
        bevelOffset: 0,
        bevelSegments: 3,
        curveSegments: 4,
      });
      // Center along Z so collision bounds (-depth/2 .. +depth/2) align symmetrically
      geometry.translate(0, 0, -depth * 0.5);
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      const bb = geometry.boundingBox!;
      return {
        geometry,
        colliders,
        bounds: {
          minX: bb.min.x,
          minY: bb.min.y,
          width: Math.max(0.1, bb.max.x - bb.min.x),
          height: Math.max(0.1, bb.max.y - bb.min.y),
          depth: Math.max(0.1, bb.max.z - bb.min.z),
        },
      };
    }
  } catch {
    // Fall through cleanly to voxel block extrusion if arbitrary Unicode contour hits edge case
  }

  // Watertight beveled voxel fallback if contour extraction ever hits degenerate glyph
  const geo = new THREE.BoxGeometry(worldWidth * 0.85, worldHeight * 0.85, depth);
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  return {
    geometry: geo,
    colliders,
    bounds: {
      minX: bb.min.x,
      minY: bb.min.y,
      width: bb.max.x - bb.min.x,
      height: bb.max.y - bb.min.y,
      depth: bb.max.z - bb.min.z,
    },
  };
}

/**
 * Merges indexed triangle BufferGeometries sharing `position`, `normal`, `color`, `aPlant`.
 */
function mergeBotanicalGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const plants: number[] = [];
  const indices: number[] = [];

  for (const geo of geos) {
    const posAttr = geo.attributes.position;
    const normAttr = geo.attributes.normal;
    const colAttr = geo.attributes.color;
    const plantAttr = geo.attributes.aPlant;
    const offset = positions.length / 3;

    for (let i = 0; i < posAttr.count; i++) {
      positions.push(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
      if (normAttr) {
        normals.push(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i));
      } else {
        normals.push(0, 1, 0);
      }
      if (colAttr) {
        colors.push(colAttr.getX(i), colAttr.getY(i), colAttr.getZ(i));
      } else {
        colors.push(0.4, 0.55, 0.08);
      }
      if (plantAttr) {
        plants.push(plantAttr.getX(i), plantAttr.getY(i), plantAttr.getZ(i));
      } else {
        plants.push(0.5, 0.2, 0.8);
      }
    }

    const idxAttr = geo.index;
    if (idxAttr) {
      for (let i = 0; i < idxAttr.count; i++) {
        indices.push(offset + idxAttr.getX(i));
      }
    } else {
      for (let i = 0; i < posAttr.count; i++) {
        indices.push(offset + i);
      }
    }
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  merged.setAttribute("aPlant", new THREE.Float32BufferAttribute(plants, 3));
  merged.setIndex(indices);
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Velvety moss cushion substrate bed (adapted from Codevember 2026 Day 5 materials.js
 * & floor-moss.js) colored strictly with #121a06 / #243009 / #3e4b0d / #1e2e08 / #405516.
 */
export function createMossCushionGeometry(seed = 5103): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.066, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors: number[] = [];
  const plant: number[] = [];

  const subDark = new THREE.Color(MOSS_PALETTE.substrateDark);
  const subCore = new THREE.Color(MOSS_PALETTE.substrateCore);
  const subLight = new THREE.Color(MOSS_PALETTE.substrateLight);
  const carpetDark = new THREE.Color(MOSS_PALETTE.carpetDark);
  const carpetLight = new THREE.Color(MOSS_PALETTE.carpetLight);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const n = mossValueNoise3D(x * 26 + seed * 0.13, y * 26 + 3.7, z * 26 - 2.1);
    const grain = mossValueNoise3D(x * 64 + 1.9, y * 64 + 5.1, z * 64);

    // Squash into a soft, low, irregular moss bed pillow
    const radialScale = 0.84 + n * 0.36;
    x *= radialScale;
    z *= radialScale;
    y = y * (0.21 + n * 0.13) - 0.005;
    pos.setXYZ(i, x, y, z);

    const crestT = smoothstep(0.0, 0.022, Math.max(0, y + 0.005));
    if (crestT < 0.45) {
      tmp.copy(subDark).lerp(subCore, crestT / 0.45);
    } else {
      tmp.copy(subCore).lerp(subLight, (crestT - 0.45) / 0.55);
    }
    tmp.lerp(grain > 0.5 ? carpetLight : carpetDark, 0.32 * grain);

    colors.push(tmp.r, tmp.g, tmp.b);
    // Low tissue so cushions do not glow backlit, darkened slightly at skirt edges for depth
    plant.push(crestT, 0.0, 0.48 + crestT * 0.34);
  }

  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute("aPlant", new THREE.Float32BufferAttribute(plant, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Botanical moss shoot tuft geometry faithfully ported from mrdoob/codevember-2026 Day 5
 * (botany.js createTuftGeometry): tapered brown-to-green 5-sided stems + spiraled
 * closed keeled lanceolate leaves with exact #4e690b, #688e12, #a8bb32, #45371b colors.
 */
export function createBotanicalMossTuftGeometry(
  seed = 5059,
  shootCount = 6
): THREE.BufferGeometry {
  const random = createSeededRandom(seed);
  const positions: number[] = [];
  const colors: number[] = [];
  const plant: number[] = [];
  const indices: number[] = [];

  const olive = new THREE.Color(MOSS_PALETTE.olive);
  const green = new THREE.Color(MOSS_PALETTE.green);
  const fresh = new THREE.Color(MOSS_PALETTE.fresh);
  const brown = new THREE.Color(MOSS_PALETTE.brown);
  const floorOlive = new THREE.Color(MOSS_PALETTE.floorOlive);
  const floorFresh = new THREE.Color(MOSS_PALETTE.floorFresh);

  const vertex = (
    x: number,
    y: number,
    z: number,
    color: THREE.Color,
    age: number,
    tissue: number,
    ao: number
  ) => {
    const index = positions.length / 3;
    positions.push(x, y, z);
    colors.push(color.r, color.g, color.b);
    plant.push(age, tissue, ao);
    return index;
  };

  for (let shoot = 0; shoot < shootCount; shoot++) {
    const angle = shoot * 2.399963 + random() * 0.5;
    const radius =
      shoot === 0 ? 0 : 0.032 * Math.sqrt(shoot / Math.max(1, shootCount - 1));
    const sx0 = Math.cos(angle) * radius;
    const sz0 = Math.sin(angle) * radius;
    const height = 0.052 + random() * 0.032;
    const bendX = (random() - 0.5) * 0.024;
    const bendZ = (random() - 0.5) * 0.024;

    const pigment = olive
      .clone()
      .lerp(green, random())
      .lerp(floorOlive, random() * 0.25);

    const stemAt = (t: number) =>
      new THREE.Vector3(
        sx0 + bendX * t * t,
        height * t,
        sz0 + bendZ * t * t
      );

    // Tapered brown rhizoid/stem, turning green at its growing tip
    const offset = positions.length / 3;
    const sides = 5;
    const rings = 4;
    for (let j = 0; j <= rings; j++) {
      const t = j / rings;
      const p = stemAt(t);
      const r = 0.0012 * (1 - t * 0.77);
      const col = brown.clone().lerp(pigment, t);
      for (let k = 0; k < sides; k++) {
        const a = (k * Math.PI * 2) / sides;
        vertex(
          p.x + Math.cos(a) * r,
          p.y,
          p.z + Math.sin(a) * r,
          col,
          t,
          0,
          0.32 + t * 0.63
        );
      }
    }
    for (let j = 0; j < rings; j++) {
      for (let k = 0; k < sides; k++) {
        const a = offset + j * sides + k;
        const b = offset + j * sides + ((k + 1) % sides);
        indices.push(a, a + sides, b, b, a + sides, b + sides);
      }
    }
    const bottom = vertex(sx0, 0, sz0, brown, 0, 0, 0.3);
    const tipVec = stemAt(1);
    const top = vertex(tipVec.x, tipVec.y, tipVec.z, pigment, 1, 0, 0.95);
    for (let k = 0; k < sides; k++) {
      const next = (k + 1) % sides;
      indices.push(bottom, offset + k, offset + next);
      indices.push(
        top,
        offset + rings * sides + next,
        offset + rings * sides + k
      );
    }

    // Spiral phyllotaxis with closed diamond-section keeled lanceolate leaves
    const leafCount = 13 + Math.floor(random() * 4);
    for (let leaf = 0; leaf < leafCount; leaf++) {
      const t = 0.13 + (0.86 * leaf) / (leafCount - 1);
      const azimuth = leaf * 2.399963 + angle + random() * 0.28;
      const length =
        (0.021 + random() * 0.012) * (0.65 + Math.sin(t * Math.PI) * 0.35);
      const width = length * (0.125 + random() * 0.048);
      const rising = 0.17 + t * 0.64;
      const p = stemAt(t);
      const outward = new THREE.Vector3(Math.cos(azimuth), 0, Math.sin(azimuth));
      const across = new THREE.Vector3(-Math.sin(azimuth), 0, Math.cos(azimuth));

      const freshTarget = random() > 0.35 ? fresh : floorFresh;
      const leafBaseColor = pigment
        .clone()
        .lerp(freshTarget, smoothstep(0.42, 1, t) * (0.34 + random() * 0.26));
      if (t < 0.3) {
        leafBaseColor.lerp(brown, (1 - t / 0.3) * 0.55);
      }

      const start = positions.length / 3;
      const segments = 3;
      const bladePoint = (u: number, v: number, side: number) => {
        const profile = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.66)), 1.35);
        const extension = length * u * Math.sqrt(1 - rising * rising);
        const lift =
          length * (u * rising + 0.2 * Math.sin(Math.PI * u) - 0.14 * u * u);
        const keel = (1 - Math.abs(v)) * width * profile * 0.34;
        const thickness = side * 0.00018 * profile;
        const point = p
          .clone()
          .addScaledVector(outward, extension)
          .addScaledVector(across, v * width * profile);
        point.y += lift + keel + thickness;
        const leafColor = leafBaseColor
          .clone()
          .multiplyScalar(v === 0 ? 1.06 : 0.94);
        return vertex(
          point.x,
          point.y,
          point.z,
          leafColor,
          t,
          1,
          0.32 + smoothstep(0, 0.85, t) * 0.68
        );
      };

      const base = bladePoint(0, 0, 0);
      for (let j = 1; j < segments; j++) {
        const u = j / segments;
        bladePoint(u, -1, 0);
        bladePoint(u, 0, 1);
        bladePoint(u, 1, 0);
        bladePoint(u, 0, -1);
      }
      const tip = bladePoint(1, 0, 0);
      const first = start + 1;
      const last = first + (segments - 2) * 4;
      for (let k = 0; k < 4; k++) {
        const next = (k + 1) % 4;
        indices.push(base, first + next, first + k, tip, last + k, last + next);
        for (let j = 0; j < segments - 2; j++) {
          const a = first + j * 4 + k;
          const b = first + j * 4 + next;
          const c = a + 4;
          const d = b + 4;
          indices.push(a, b, c, b, d, c);
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("aPlant", new THREE.Float32BufferAttribute(plant, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  if (geometry.boundingSphere) {
    geometry.boundingSphere.radius += 0.014;
  }
  return geometry;
}

/**
 * Sparse mature moss sporophyte: curved reddish seta (#63351d) and inclined spore
 * capsule (#98722b), ported directly from Codevember 2026 Day 5 (sporophytes.js).
 */
export function createSporophyteGeometry(seed = 5201): THREE.BufferGeometry {
  const random = createSeededRandom(seed);
  const height = 0.14 + random() * 0.08;
  const bend = 0.02 + random() * 0.028;
  const curve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, height * 0.5, 0),
    new THREE.Vector3(bend * 0.15, height, 0),
    new THREE.Vector3(bend, height, 0)
  );
  const stem = new THREE.TubeGeometry(curve, 10, 0.0014, 5, false);
  const capsule = new THREE.SphereGeometry(1, 9, 7);
  capsule.scale(0.0068, 0.0155, 0.0068);
  capsule.rotateZ(-0.95);
  capsule.translate(bend + 0.009, height + 0.005, 0);

  const colorize = (geo: THREE.BufferGeometry, hex: string, tissueVal: number) => {
    const color = new THREE.Color(hex);
    const count = geo.attributes.position.count;
    const cols = new Float32Array(count * 3);
    const pl = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      color.toArray(cols, i * 3);
      pl[i * 3] = 1.0;
      pl[i * 3 + 1] = tissueVal;
      pl[i * 3 + 2] = 0.92;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    geo.setAttribute("aPlant", new THREE.BufferAttribute(pl, 3));
  };

  colorize(stem, MOSS_PALETTE.sporophyteSeta, 0.0);
  colorize(capsule, MOSS_PALETTE.sporophyteCapsule, 0.25);

  const merged = mergeBotanicalGeometries([stem, capsule]);
  stem.dispose();
  capsule.dispose();
  merged.computeVertexNormals();
  return merged;
}

/**
 * Samples coherent colony cushions, multi-variant botanical shoot tufts, and sparse
 * peak sporophytes directly across upper crowns, shoulders, and top/front bevels.
 */
export function sampleMossSitesOnGeometry(
  geometry: THREE.BufferGeometry,
  bounds: BuiltTextMeshData["bounds"],
  maxShoots = 380
): MossColonySites {
  const cushions: MossInstanceMeta[] = [];
  const shoots: MossInstanceMeta[][] = [[], [], []];
  const sporophytes: MossInstanceMeta[] = [];

  const posAttr = geometry.attributes.position;
  if (!posAttr) return { cushions, shoots, sporophytes };

  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = nonIndexed.attributes.position;
  const triCount = Math.floor(p.count / 3);

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  const candidates: Array<{
    pos: THREE.Vector3;
    n: THREE.Vector3;
    weight: number;
    coverage: number;
    pillowHeight: number;
  }> = [];

  for (let t = 0; t < triCount; t++) {
    const i3 = t * 3;
    a.fromBufferAttribute(p, i3);
    b.fromBufferAttribute(p, i3 + 1);
    c.fromBufferAttribute(p, i3 + 2);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    normal.crossVectors(ab, ac);
    const area = normal.length() * 0.5;
    if (area < 1e-6) continue;
    normal.normalize();

    // Natural moss settles on upper surfaces, shoulders, and curved bevel edges
    if (
      normal.y < 0.08 &&
      !(normal.z > 0.35 && normal.y > -0.04 && a.y > bounds.minY + bounds.height * 0.24)
    ) {
      continue;
    }

    const center = new THREE.Vector3().addVectors(a, b).add(c).multiplyScalar(1 / 3);
    const colony = evalMossColonyField(center.x, center.y, center.z);
    // Keep bare rock channels visible around distinct colonies
    if (colony.coverage < 0.11) continue;

    candidates.push({
      pos: center,
      n: normal.clone(),
      weight: area * (0.45 + colony.coverage * 2.1) * (normal.y > 0.25 ? 2.6 : 0.95),
      coverage: colony.coverage,
      pillowHeight: colony.pillowHeight,
    });
  }

  if (candidates.length === 0) {
    if (geometry.index && nonIndexed !== geometry) nonIndexed.dispose();
    return { cushions, shoots, sporophytes };
  }

  const rand = createSeededRandom(5052026);
  const spin = new THREE.Quaternion();
  const tiltAxis = new THREE.Vector3();
  const tiltQuat = new THREE.Quaternion();
  const tangent1 = new THREE.Vector3();
  const tangent2 = new THREE.Vector3();
  const worldRight = new THREE.Vector3(1, 0, 0);
  const worldFwd = new THREE.Vector3(0, 0, 1);

  const pickCandidate = (totalWeight: number) => {
    let pick = rand() * totalWeight;
    let chosen = candidates[candidates.length - 1];
    for (let j = 0; j < candidates.length; j++) {
      pick -= candidates[j].weight;
      if (pick <= 0) {
        chosen = candidates[j];
        break;
      }
    }
    return chosen;
  };

  const totalWeight = candidates.reduce((acc, item) => acc + item.weight, 0);

  const topShelfCandidates = candidates.filter((cItem) => cItem.n.y >= 0.22);
  const cushionPool = topShelfCandidates.length > 0 ? topShelfCandidates : candidates;
  const cushionPoolWeight = cushionPool.reduce((acc, item) => acc + item.weight, 0);

  // 1. Place low velvet-green pillow beds exclusively on upper crowns, shelves, and bevels
  const cushionTarget = Math.max(16, Math.round(maxShoots * 0.15));
  for (let i = 0; i < cushionTarget; i++) {
    let pick = rand() * cushionPoolWeight;
    let chosen = cushionPool[cushionPool.length - 1];
    for (let j = 0; j < cushionPool.length; j++) {
      pick -= cushionPool[j].weight;
      if (pick <= 0) {
        chosen = cushionPool[j];
        break;
      }
    }
    if (chosen.coverage < 0.24 && i % 3 !== 0) continue;

    const q = new THREE.Quaternion().setFromUnitVectors(up, chosen.n);
    spin.setFromAxisAngle(up, rand() * Math.PI * 2);
    q.multiply(spin);

    const pos = chosen.pos.clone().addScaledVector(chosen.n, -0.010);
    const u = Math.max(0, Math.min(1, (pos.x - bounds.minX) / bounds.width));
    const v = Math.max(0, Math.min(1, (pos.y - bounds.minY) / bounds.height));

    cushions.push({
      position: pos,
      quaternion: q,
      baseScale: 0.72 + chosen.coverage * 0.55 + rand() * 0.24,
      u,
      v,
      phase: rand() * Math.PI * 2,
      shade: 0.85 + rand() * 0.15,
    });
  }

  // 2. Blanket cushions & crevices densely with multi-variant botanical shoot tufts
  const highPeaks: typeof candidates = [];
  for (let i = 0; i < maxShoots; i++) {
    let basePos: THREE.Vector3;
    let baseNormal: THREE.Vector3;
    let cov: number;

    if (cushions.length > 0 && rand() < 0.82) {
      const cHub = cushions[Math.floor(rand() * cushions.length)];
      const nLocal = new THREE.Vector3(0, 1, 0).applyQuaternion(cHub.quaternion).normalize();
      const refAxis = Math.abs(nLocal.x) < 0.8 ? worldRight : worldFwd;
      tangent1.crossVectors(nLocal, refAxis).normalize();
      tangent2.crossVectors(nLocal, tangent1).normalize();
      const offsetR = (0.008 + rand() * 0.040) * cHub.baseScale;
      const offsetAng = rand() * Math.PI * 2;
      basePos = cHub.position
        .clone()
        .addScaledVector(tangent1, Math.cos(offsetAng) * offsetR)
        .addScaledVector(tangent2, Math.sin(offsetAng) * offsetR)
        .addScaledVector(nLocal, 0.009 * cHub.baseScale);
      baseNormal = nLocal;
      cov = Math.min(1, 0.5 + rand() * 0.5);
    } else {
      const chosen = pickCandidate(totalWeight);
      basePos = chosen.pos.clone().addScaledVector(chosen.n, -0.005);
      baseNormal = chosen.n;
      cov = chosen.coverage;
      if (cov > 0.52 && baseNormal.y > 0.35) {
        highPeaks.push(chosen);
      }
    }

    const q = new THREE.Quaternion().setFromUnitVectors(up, baseNormal);
    spin.setFromAxisAngle(up, rand() * Math.PI * 2);
    q.multiply(spin);
    // Gentle organic radial fan on cushion domes
    tiltAxis.set(rand() - 0.5, 0, rand() - 0.5).normalize();
    tiltQuat.setFromAxisAngle(tiltAxis, (rand() - 0.5) * 0.28);
    q.multiply(tiltQuat);

    const u = Math.max(0, Math.min(1, (basePos.x - bounds.minX) / bounds.width));
    const v = Math.max(0, Math.min(1, (basePos.y - bounds.minY) / bounds.height));
    const shade = 0.78 + rand() * 0.24;

    shoots[i % shoots.length].push({
      position: basePos,
      quaternion: q,
      baseScale: 1.15 + cov * 0.45 + rand() * 0.48,
      u,
      v,
      phase: rand() * Math.PI * 2,
      shade,
    });
  }

  // 3. Sparse mature sporophyte capsules rising from mature tall cushions
  const sporoTarget = Math.min(24, Math.max(8, Math.round(maxShoots * 0.055)));
  const peakPool =
    highPeaks.length > 0
      ? highPeaks
      : candidates.filter((cItem) => cItem.n.y > 0.38);
  if (peakPool.length > 0) {
    for (let i = 0; i < sporoTarget; i++) {
      const peak = peakPool[Math.floor(rand() * peakPool.length)];
      // Orient mostly skyward with gentle normal lean like real woodland moss stalks
      const stemDir = up.clone().lerp(peak.n, 0.32).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(up, stemDir);
      spin.setFromAxisAngle(up, rand() * Math.PI * 2);
      q.multiply(spin);
      const pos = peak.pos.clone().addScaledVector(peak.n, 0.012);
      const u = Math.max(0, Math.min(1, (pos.x - bounds.minX) / bounds.width));
      const v = Math.max(0, Math.min(1, (pos.y - bounds.minY) / bounds.height));
      sporophytes.push({
        position: pos,
        quaternion: q,
        baseScale: 0.92 + rand() * 0.42,
        u,
        v,
        phase: rand() * Math.PI * 2,
        shade: 1.0,
      });
    }
  }

  if (geometry.index && nonIndexed !== geometry) {
    nonIndexed.dispose();
  }

  return { cushions, shoots, sporophytes };
}

/**
 * Builds a curved wrapping retro perspective cyber-grid cyclorama
 * cradling the bottom floor, curving smoothly up behind, and wrapping at the flanks.
 */
export function buildWrappingRetroGridGeometry(options: {
  width?: number;
  depth?: number;
  floorY?: number;
  cols?: number;
  rows?: number;
} = {}): THREE.BufferGeometry {
  const width = options.width ?? 10.6;
  const depth = options.depth ?? 6.2;
  const floorY = options.floorY ?? -1.26;
  const cols = options.cols ?? 34;
  const rows = options.rows ?? 22;

  const gridVertex = (ix: number, iz: number): [number, number, number] => {
    const u = ix / cols; // 0..1 left-to-right
    const v = iz / rows; // 0..1 front-to-back

    const x = (u - 0.5) * width;
    const zFront = 2.45;
    const zBack = zFront - depth;
    const zBase = zFront + v * (zBack - zFront);

    // Side cradle curvature: wraps gently upward at outer X wings around the 3D text
    const normX = Math.abs(u - 0.5) * 2;
    const sideLift = Math.pow(Math.max(0, (normX - 0.46) / 0.54), 2.1) * 2.25;

    // Rear cyclorama curve: sweeps smoothly upward behind the 3D object
    const backT = Math.max(0, (v - 0.44) / 0.56);
    const backLift = Math.pow(backT, 1.85) * 3.45;
    const zCurve = zBase + Math.pow(backT, 2.2) * 0.75;

    const y = floorY + sideLift + backLift;
    return [x, y, zCurve];
  };

  const positions: number[] = [];
  const uvs: number[] = [];

  // Longitudinal grid ribs
  for (let ix = 0; ix <= cols; ix++) {
    for (let iz = 0; iz < rows; iz++) {
      const p0 = gridVertex(ix, iz);
      const p1 = gridVertex(ix, iz + 1);
      positions.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
      uvs.push(ix / cols, iz / rows, ix / cols, (iz + 1) / rows);
    }
  }

  // Transverse grid ribs
  for (let iz = 0; iz <= rows; iz++) {
    for (let ix = 0; ix < cols; ix++) {
      const p0 = gridVertex(ix, iz);
      const p1 = gridVertex(ix + 1, iz);
      positions.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
      uvs.push(ix / cols, iz / rows, (ix + 1) / cols, iz / rows);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

const _yarnPixelCache = new Map<number, Uint8Array>();

/**
 * Procedural 256x128 multi-scale spun yarn fiber height, mottling, & roughness texture
 * ported from mrdoob/codevember-2026 Day 4 (yarn-surface.js) with pixel caching.
 */
export function createYarnSurfaceTexture(seed = 0): THREE.DataTexture {
  const width = 256;
  const height = 128;
  let cachedData = _yarnPixelCache.get(seed);

  if (!cachedData) {
    const data = new Uint8Array(width * height * 4);
    const tau = Math.PI * 2;
    const phase = seed * 1.618;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const v = y / height;
        const crimp =
          0.6 * Math.sin(tau * (u * 3 + v * 2) + phase) +
          0.25 * Math.sin(tau * (u * 7 - v * 3));
        const bundle = Math.cos(tau * (v * 7 + u) + crimp * 1.2);
        const wool =
          Math.sin(tau * (u * 5 + v * 11) + phase) *
          Math.sin(tau * (u * 3 - v * 7));
        const fiber = Math.cos(tau * v * 43 + crimp);
        const filament = Math.cos(
          tau * (v * 79 + u * 2) + 0.4 * Math.sin(tau * u * 5)
        );
        const grain =
          Math.sin(tau * (u * 71 + v * 97) + phase) *
          Math.sin(tau * (u * 53 - v * 67));
        const mottling =
          0.5 +
          0.25 * Math.sin(tau * (u * 5 + v * 3) + phase) +
          0.12 * Math.sin(tau * (u * 17 - v * 11));
        const h =
          0.5 +
          bundle * 0.23 +
          wool * 0.09 +
          fiber * 0.09 +
          filament * 0.04 +
          grain * 0.025;
        const i = (y * width + x) * 4;
        data[i] = clampByte(h);
        data[i + 1] = clampByte(mottling * 0.7 + h * 0.3);
        data[i + 2] = clampByte(0.5 + grain * 0.25 + fiber * 0.15);
        data[i + 3] = 255;
      }
    }
    _yarnPixelCache.set(seed, data);
    cachedData = data;
  }

  const tex = new THREE.DataTexture(
    new Uint8Array(cachedData),
    width,
    height,
    THREE.RGBAFormat
  );
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n * 255)));
}

export const YARN_SUBDIVISIONS = 3;
export const YARN_PLY_COUNT = 3;
export const YARN_PLY_SIDES = 8;
export const YARN_LEAD_SAMPLES = 18;
export const YARN_LEAD_SPACING = 0.14;
export const YARN_TWIST_RATE = (Math.PI * 2) / 0.34;

export function getYarnSampleCount(nodesPerStrand: number): number {
  return (
    YARN_LEAD_SAMPLES +
    Math.max(2, (nodesPerStrand - 1) * YARN_SUBDIVISIONS + 1)
  );
}

/**
 * Allocates reusable 3-ply twisted yarn geometry with continuous upper lead samples
 * and duplicated flat circular end-caps per ply (adapted from mrdoob/codevember-2026 Day 4 yarn.js).
 */
export function createStrandTubeGeometry(
  nodesPerStrand: number,
  radialSegments = YARN_PLY_SIDES
): THREE.BufferGeometry {
  const samples = getYarnSampleCount(nodesPerStrand);
  const tubeVerticesPerPly = samples * radialSegments;
  // Duplicate tip center + ring per ply so the flat cut normal stays crisp
  const capVerticesPerPly = 1 + radialSegments;
  const totalTubeVertices = YARN_PLY_COUNT * tubeVerticesPerPly;
  const vertexCount = totalTubeVertices + YARN_PLY_COUNT * capVerticesPerPly;

  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  for (let ply = 0; ply < YARN_PLY_COUNT; ply++) {
    const plyOffset = ply * tubeVerticesPerPly;
    for (let s = 0; s < samples; s++) {
      const arcU =
        s < YARN_LEAD_SAMPLES
          ? (s - YARN_LEAD_SAMPLES) * YARN_LEAD_SPACING
          : ((s - YARN_LEAD_SAMPLES) * 0.145) / YARN_SUBDIVISIONS;
      for (let r = 0; r < radialSegments; r++) {
        const vIdx = plyOffset + s * radialSegments + r;
        uvs[vIdx * 2] = arcU * 2.0;
        uvs[vIdx * 2 + 1] = r / radialSegments + ply * 0.23;
      }
    }
    for (let s = 0; s < samples - 1; s++) {
      for (let r = 0; r < radialSegments; r++) {
        const nextR = (r + 1) % radialSegments;
        const a = plyOffset + s * radialSegments + r;
        const b = plyOffset + s * radialSegments + nextR;
        const c = plyOffset + (s + 1) * radialSegments + r;
        const d = plyOffset + (s + 1) * radialSegments + nextR;
        indices.push(a, c, b, b, c, d);
      }
    }

    // Flat circular tip cap vertices & triangle fan for clean sheared wool end
    const capOffset = totalTubeVertices + ply * capVerticesPerPly;
    uvs[capOffset * 2] = 0.5;
    uvs[capOffset * 2 + 1] = 0.5;
    for (let r = 0; r < radialSegments; r++) {
      const ang = (r / radialSegments) * Math.PI * 2;
      const ringV = capOffset + 1 + r;
      uvs[ringV * 2] = 0.5 + Math.cos(ang) * 0.5;
      uvs[ringV * 2 + 1] = 0.5 + Math.sin(ang) * 0.5;

      const nextRingV = capOffset + 1 + ((r + 1) % radialSegments);
      indices.push(capOffset, nextRingV, ringV);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function catmull1D(a: number, b: number, c: number, d: number, t: number): number {
  return (
    b +
    0.5 *
      t *
      (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  );
}

function catmullTan1D(a: number, b: number, c: number, d: number, t: number): number {
  return (
    0.5 * (c - a) +
    t * (2 * a - 5 * b + 4 * c - d) +
    1.5 * t * t * (3 * (b - c) + d - a)
  );
}

const _pCurr = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _normal = new THREE.Vector3();
const _binormal = new THREE.Vector3();

/**
 * Updates 3-ply twisted yarn vertices, sheared tip end-caps, and parallel-transport normals in-place
 * with offscreen upper lead continuity (mrdoob/codevember-2026 Day 4 Tangle).
 */
export function updateStrandTubeGeometry(
  geometry: THREE.BufferGeometry,
  ropePositions: Float32Array,
  strandIndex: number,
  nodesPerStrand: number,
  radius: number,
  radialSegments = YARN_PLY_SIDES
): void {
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;
  const normAttr = geometry.attributes.normal as THREE.BufferAttribute;
  const posArr = posAttr.array as Float32Array;
  const normArr = normAttr.array as Float32Array;
  const base = strandIndex * nodesPerStrand;
  const bodySamples = Math.max(2, (nodesPerStrand - 1) * YARN_SUBDIVISIONS + 1);
  const samples = YARN_LEAD_SAMPLES + bodySamples;
  const tubeVerticesPerPly = samples * radialSegments;
  const totalTubeVertices = YARN_PLY_COUNT * tubeVerticesPerPly;
  const capVerticesPerPly = 1 + radialSegments;

  // Parallel-transport initial frame anchor (prevents torsion seams along bends)
  let fnx = 1;
  let fny = 0;
  let fnz = 0;

  // Balanced 3-ply proportions adapted from Day 4 PLY_ORBIT / PLY_RADIUS ratios
  const plyOrbit = radius * 0.45;
  const plyRadius = radius * 0.55;
  const twistDirection = strandIndex % 2 === 0 ? 1 : -1;

  for (let s = 0; s < samples; s++) {
    let arcDist: number;
    if (s < YARN_LEAD_SAMPLES) {
      const leadIdx = YARN_LEAD_SAMPLES - s;
      const topX = ropePositions[base * 3];
      const topY = ropePositions[base * 3 + 1];
      const topZ = ropePositions[base * 3 + 2];
      _pCurr.set(topX, topY + leadIdx * YARN_LEAD_SPACING, topZ);
      _tangent.set(0, -1, 0);
      arcDist = -leadIdx * YARN_LEAD_SPACING;
    } else {
      const bodyIdx = s - YARN_LEAD_SAMPLES;
      const f = (bodyIdx / Math.max(1, bodySamples - 1)) * (nodesPerStrand - 1);
      const j = Math.min(nodesPerStrand - 1, Math.floor(f));
      const t = f - j;

      const iA = (base + Math.max(0, j - 1)) * 3;
      const iB = (base + j) * 3;
      const iC = (base + Math.min(nodesPerStrand - 1, j + 1)) * 3;
      const iD = (base + Math.min(nodesPerStrand - 1, j + 2)) * 3;

      _pCurr.set(
        catmull1D(ropePositions[iA], ropePositions[iB], ropePositions[iC], ropePositions[iD], t),
        catmull1D(ropePositions[iA + 1], ropePositions[iB + 1], ropePositions[iC + 1], ropePositions[iD + 1], t),
        catmull1D(ropePositions[iA + 2], ropePositions[iB + 2], ropePositions[iC + 2], ropePositions[iD + 2], t)
      );

      _tangent.set(
        catmullTan1D(ropePositions[iA], ropePositions[iB], ropePositions[iC], ropePositions[iD], t),
        catmullTan1D(ropePositions[iA + 1], ropePositions[iB + 1], ropePositions[iC + 1], ropePositions[iD + 1], t),
        catmullTan1D(ropePositions[iA + 2], ropePositions[iB + 2], ropePositions[iC + 2], ropePositions[iD + 2], t)
      );

      if (_tangent.lengthSq() < 1e-8) {
        _tangent.set(0, -1, 0);
      } else {
        _tangent.normalize();
      }
      arcDist = (bodyIdx * 0.145) / YARN_SUBDIVISIONS;
    }

    // Parallel transport frame update
    const dot = fnx * _tangent.x + fny * _tangent.y + fnz * _tangent.z;
    fnx -= dot * _tangent.x;
    fny -= dot * _tangent.y;
    fnz -= dot * _tangent.z;
    let len = Math.hypot(fnx, fny, fnz);
    if (len < 1e-4) {
      fnx = -_tangent.y;
      fny = _tangent.x;
      fnz = 0;
      len = Math.hypot(fnx, fny, fnz) || 1;
    }
    fnx /= len;
    fny /= len;
    fnz /= len;

    _normal.set(fnx, fny, fnz);
    _binormal.crossVectors(_tangent, _normal).normalize();

    // Organic wool diameter & gentle crimp variation directly along spine center
    const radiusVariation =
      1 +
      0.032 * Math.sin(arcDist * 15) +
      0.018 * Math.sin(arcDist * 37.2 + strandIndex);
    const tipPinch = s === samples - 1 ? 0.94 : 1.0;

    for (let ply = 0; ply < YARN_PLY_COUNT; ply++) {
      const plyPhase =
        arcDist * YARN_TWIST_RATE * twistDirection +
        (ply * Math.PI * 2) / YARN_PLY_COUNT +
        Math.sin(arcDist * 1.7) * 0.22 +
        Math.sin(arcDist * 8.0) * 0.05;
      const cosPhase = Math.cos(plyPhase);
      const sinPhase = Math.sin(plyPhase);
      const ox = cosPhase * plyOrbit * radiusVariation;
      const oy = sinPhase * plyOrbit * radiusVariation;
      const plyCenterX = _pCurr.x + _normal.x * ox + _binormal.x * oy;
      const plyCenterY = _pCurr.y + _normal.y * ox + _binormal.y * oy;
      const plyCenterZ = _pCurr.z + _normal.z * ox + _binormal.z * oy;

      const plyOffset = ply * tubeVerticesPerPly;
      const rScaled = plyRadius * radiusVariation * tipPinch;

      for (let r = 0; r < radialSegments; r++) {
        const angle = (r / radialSegments) * Math.PI * 2;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const nx = _normal.x * cos + _binormal.x * sin;
        const ny = _normal.y * cos + _binormal.y * sin;
        const nz = _normal.z * cos + _binormal.z * sin;

        const outIdx = (plyOffset + s * radialSegments + r) * 3;
        posArr[outIdx] = plyCenterX + nx * rScaled;
        posArr[outIdx + 1] = plyCenterY + ny * rScaled;
        posArr[outIdx + 2] = plyCenterZ + nz * rScaled;
        normArr[outIdx] = nx;
        normArr[outIdx + 1] = ny;
        normArr[outIdx + 2] = nz;
      }

      // Synchronize flat tip cutFace cap vertices at the final sample
      if (s === samples - 1) {
        const capOffset = totalTubeVertices + ply * capVerticesPerPly;
        const capCenterIdx = capOffset * 3;
        posArr[capCenterIdx] = plyCenterX;
        posArr[capCenterIdx + 1] = plyCenterY;
        posArr[capCenterIdx + 2] = plyCenterZ;
        normArr[capCenterIdx] = _tangent.x;
        normArr[capCenterIdx + 1] = _tangent.y;
        normArr[capCenterIdx + 2] = _tangent.z;

        for (let r = 0; r < radialSegments; r++) {
          const angle = (r / radialSegments) * Math.PI * 2;
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          const nx = _normal.x * cos + _binormal.x * sin;
          const ny = _normal.y * cos + _binormal.y * sin;
          const nz = _normal.z * cos + _binormal.z * sin;
          const capRingIdx = (capOffset + 1 + r) * 3;
          posArr[capRingIdx] = plyCenterX + nx * rScaled;
          posArr[capRingIdx + 1] = plyCenterY + ny * rScaled;
          posArr[capRingIdx + 2] = plyCenterZ + nz * rScaled;
          normArr[capRingIdx] = _tangent.x;
          normArr[capRingIdx + 1] = _tangent.y;
          normArr[capRingIdx + 2] = _tangent.z;
        }
      }
    }
  }

  posAttr.needsUpdate = true;
  normAttr.needsUpdate = true;
}
