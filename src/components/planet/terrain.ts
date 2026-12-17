import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { createNoise3D, fbm, mulberry32 } from "./noise";

export const PLANET_RADIUS = 10;
export const LAND_AMP = 1.35;
const WATER_AMP = 0.25;
/** Height (in noise units) the land is pressed to under the railway. */
export const TRACK_BED = 0.09;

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
};

const PALETTE = {
  deep: new THREE.Color("#2b6496"),
  water: new THREE.Color("#3a93b5"),
  shallow: new THREE.Color("#63c2c0"),
  sand: new THREE.Color("#ecc98d"),
  grass: new THREE.Color("#86c44f"),
  meadow: new THREE.Color("#6cae3f"),
  forest: new THREE.Color("#4c8c39"),
  rock: new THREE.Color("#6f7552"),
  snow: new THREE.Color("#f1ebe1"),
};

function colorFor(h: number, jitter: number, out: THREE.Color) {
  if (h < -0.22) out.copy(PALETTE.deep);
  else if (h < -0.07) out.copy(PALETTE.water);
  else if (h < 0) out.copy(PALETTE.shallow);
  else if (h < 0.05) out.copy(PALETTE.sand);
  else if (h < 0.17) out.copy(jitter > 0 ? PALETTE.grass : PALETTE.meadow);
  else if (h < 0.4) out.copy(PALETTE.forest);
  else if (h < 0.58) out.copy(PALETTE.rock);
  else out.copy(PALETTE.snow);
  return out.offsetHSL(0, 0, jitter * 0.035);
}

export function createTerrain({
  seed = 7,
  detail = 30,
  flatten,
}: Options = {}): Terrain {
  const noise = createNoise3D(mulberry32(seed));
  const detailNoise = createNoise3D(mulberry32(seed + 1));

  const raw = (dir: THREE.Vector3) => {
    const base = fbm(noise, dir.x * 1.25, dir.y * 1.25, dir.z * 1.25, 4) + 0.06;
    // Ridged noise lifts a few mountain ranges out of the land.
    const ridge = 1 - Math.abs(detailNoise(dir.x * 2.2, dir.y * 2.2, dir.z * 2.2));
    const lift = THREE.MathUtils.smoothstep(base, 0.14, 0.34);
    return base + Math.pow(ridge, 6) * 0.14 * lift;
  };

  const sample = (dir: THREE.Vector3) => {
    const h = raw(dir);
    if (!flatten) return h;
    const f = flatten(dir);
    return f > 0 ? h + (TRACK_BED - h) * f : h;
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
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      roughness: 0.92,
      metalness: 0,
    }),
  );
  mesh.receiveShadow = true;

  return { mesh, sample, radiusAt };
}
