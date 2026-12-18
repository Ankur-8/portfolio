import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { createNoise3D, fbm, mulberry32 } from "./noise";
import type { Peak } from "./geography";
import { paperMaterial } from "./paper";

export const PLANET_RADIUS = 10;
export const LAND_AMP = 1.35;
const WATER_AMP = 0.25;
/** Height (in noise units) the land is pressed to under the road. */
export const ROAD_BED = 0.09;
/** Depth (in noise units) of the dug channel under the bridge. */
const INLET_BED = -0.9;

export type Terrain = {
  mesh: THREE.Mesh;
  /** Raw terrain value at a unit direction: below 0 is sea. */
  sample: (dir: THREE.Vector3) => number;
  /** Distance from the planet's centre to the ground at a unit direction. */
  radiusAt: (dir: THREE.Vector3) => number;
};

type Options = {
  seed?: number;
  detail?: number;
  /** 0..1 for each unit direction: how strongly to flatten ground there. */
  flatten?: (dir: THREE.Vector3) => number;
  /** 0..1 for each unit direction: how strongly to dig a water channel there. */
  dig?: (dir: THREE.Vector3) => number;
  /** Mountains to raise on top of the rolling land. */
  peaks?: Peak[];
};

// Muted card-stock colours rather than saturated ones, so the planet reads
// as a paper model.
const PALETTE = {
  deep: new THREE.Color("#5a8db0"),
  water: new THREE.Color("#79abc6"),
  shallow: new THREE.Color("#a6d0d2"),
  sand: new THREE.Color("#ecd9a9"),
  grass: new THREE.Color("#aac57c"),
  meadow: new THREE.Color("#95b868"),
  forest: new THREE.Color("#6a9660"),
  evergreen: new THREE.Color("#5a8562"),
  rock: new THREE.Color("#838b92"),
  snow: new THREE.Color("#ffffff"),
};

function colorFor(h: number, jitter: number, out: THREE.Color) {
  if (h < -0.22) out.copy(PALETTE.deep);
  else if (h < -0.07) out.copy(PALETTE.water);
  else if (h < 0) out.copy(PALETTE.shallow);
  else if (h < 0.05) out.copy(PALETTE.sand);
  else if (h < 0.17) out.copy(jitter > 0 ? PALETTE.grass : PALETTE.meadow);
  else if (h < 0.4) out.copy(PALETTE.forest);
  // Evergreens climb most of the way up; the tree and snow lines are ragged.
  else if (h < 0.95 + jitter * 0.14) out.copy(PALETTE.evergreen);
  else if (h < 1.3 + jitter * 0.12) out.copy(PALETTE.rock);
  else out.copy(PALETTE.snow);
  return out.offsetHSL(0, 0, jitter * 0.035);
}

export function createTerrain({
  seed = 7,
  detail = 38,
  flatten,
  dig,
  peaks = [],
}: Options = {}): Terrain {
  const noise = createNoise3D(mulberry32(seed));
  const detailNoise = createNoise3D(mulberry32(seed + 1));

  const raw = (dir: THREE.Vector3) => {
    const base = fbm(noise, dir.x * 1.25, dir.y * 1.25, dir.z * 1.25, 4) + 0.06;
    // Ridged noise lifts a few mountain ranges out of the land.
    const ridge = 1 - Math.abs(detailNoise(dir.x * 2.2, dir.y * 2.2, dir.z * 2.2));
    const lift = THREE.MathUtils.smoothstep(base, 0.14, 0.34);
    const land = base + Math.pow(ridge, 6) * 0.14 * lift;
    return Math.max(land, mountains(dir, land));
  };

  const mountains = (dir: THREE.Vector3, land: number) => {
    let top = -Infinity;
    for (const p of peaks) {
      const angle = dir.angleTo(p.dir);
      if (angle > p.reach * 1.3) continue;
      // Spurs and gullies: the foot reaches further in some directions, and
      // the slopes are creased more the further down they go.
      const crease = detailNoise(dir.x * 5, dir.y * 5, dir.z * 5);
      const t = angle / (p.reach * (1 + 0.3 * crease * Math.min(1, (angle / p.reach) * 3)));
      if (t >= 1) continue;
      const foot = Math.min(land, 0.12);
      top = Math.max(top, foot + (p.height / LAND_AMP - foot) * Math.pow(1 - t, 1.25));
    }
    return top;
  };

  const sample = (dir: THREE.Vector3) => {
    const h = raw(dir);
    const f = flatten?.(dir) ?? 0;
    const bed = h + (ROAD_BED - h) * f;
    return THREE.MathUtils.lerp(bed, INLET_BED, dig?.(dir) ?? 0);
  };

  const heightToRadius = (h: number) =>
    PLANET_RADIUS + (h > 0 ? h * LAND_AMP : h * WATER_AMP);

  const radiusAt = (dir: THREE.Vector3) => heightToRadius(sample(dir));

  // Displace each shared vertex once, then split faces apart so each one
  // gets its own flat colour.
  let geometry: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail);
  geometry.deleteAttribute("normal");
  geometry.deleteAttribute("uv");
  geometry = mergeVertices(geometry);

  const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
  const heights = new Float32Array(pos.count);
  const dir = new THREE.Vector3();
  // Move the nearest vertex onto each summit, so none is lost between points.
  for (const p of peaks) {
    let nearest = 0;
    let best = -1;
    for (let i = 0; i < pos.count; i++) {
      const d = dir.fromBufferAttribute(pos, i).normalize().dot(p.dir);
      if (d > best) [best, nearest] = [d, i];
    }
    pos.setXYZ(nearest, p.dir.x, p.dir.y, p.dir.z);
  }
  for (let i = 0; i < pos.count; i++) {
    dir.fromBufferAttribute(pos, i).normalize();
    const h = sample(dir);
    heights[i] = h;
    dir.multiplyScalar(heightToRadius(h));
    pos.setXYZ(i, dir.x, dir.y, dir.z);
  }

  const index = geometry.getIndex()!;
  const flat = geometry.toNonIndexed();
  geometry.dispose();

  const rand = mulberry32(seed + 2);
  const colors = new Float32Array(index.count * 3);
  const c = new THREE.Color();
  for (let f = 0; f < index.count; f += 3) {
    const h =
      (heights[index.getX(f)] +
        heights[index.getX(f + 1)] +
        heights[index.getX(f + 2)]) /
      3;
    colorFor(h, rand() * 2 - 1, c);
    for (let v = 0; v < 3; v++) {
      colors[(f + v) * 3] = c.r;
      colors[(f + v) * 3 + 1] = c.g;
      colors[(f + v) * 3 + 2] = c.b;
    }
  }
  flat.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  flat.computeVertexNormals();

  const mesh = new THREE.Mesh(
    flat,
    paperMaterial({ vertexColors: true }),
  );
  mesh.receiveShadow = true;

  return { mesh, sample, radiusAt };
}
