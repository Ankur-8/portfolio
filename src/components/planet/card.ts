import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { paperMaterial } from "./paper";

// Colours and simple shapes shared by everything built out of card.

const cache = new Map<string, THREE.MeshStandardMaterial>();
/** Plain card in one colour, shared by everything that uses it. */
export function mat(color: string) {
  let m = cache.get(color);
  if (!m) {
    m = paperMaterial({ color });
    cache.set(color, m);
  }
  return m;
}

export const WALL = "#f5e8cf";
export const TIMBER = "#8c5e3f";
export const DARK = "#4b4f5e";
/** Daylit windows: pale sky-blue card instead of lit glass. */
export const GLASS = "#b9d5e0";
export const STONE = "#d2c6ae";
export const WHITE = "#fbf8f0";
export const CONCRETE = "#cbc6b9";
export const BRICK = "#b06a4c";
export const LEAF = "#749d58";
export const RED = "#cf4436";

export function add(
  g: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}

export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

/** A box sitting on y = base (instead of centred on it). */
export function block(
  g: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  m: THREE.Material,
  x = 0,
  base = 0,
  z = 0,
) {
  return add(g, box(w, h, d), m, x, base + h / 2, z);
}

/** A rod between two points. */
export function strut(
  g: THREE.Object3D,
  from: [number, number, number],
  to: [number, number, number],
  r: number,
  m: THREE.Material,
) {
  const a = new THREE.Vector3(...from);
  const along = new THREE.Vector3(...to).sub(a);
  const mesh = add(g, new THREE.CylinderGeometry(r, r, along.length(), 5), m);
  mesh.position.copy(a).addScaledVector(along, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize());
  return mesh;
}

/** A pitched roof with its ridge running along X. */
export function gable(
  g: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  m: THREE.Material,
  base: number,
  x = 0,
  z = 0,
) {
  const shape = new THREE.Shape();
  shape.moveTo(-d / 2, 0);
  shape.lineTo(d / 2, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: w,
    bevelEnabled: false,
  });
  geometry.translate(0, 0, -w / 2);
  geometry.rotateY(Math.PI / 2);
  return add(g, geometry, m, x, base, z);
}

export function windowsRow(
  g: THREE.Object3D,
  count: number,
  width: number,
  y: number,
  z: number,
  size = 0.18,
) {
  const step = width / count;
  for (let i = 0; i < count; i++) {
    block(g, size, size * 1.2, 0.04, mat(GLASS), -width / 2 + step * (i + 0.5), y, z);
  }
}

/** A stone footing reaching below ground, so nothing floats on uneven land. */
export function plinth(g: THREE.Object3D, w: number, d: number) {
  block(g, w, 0.9, d, mat(STONE), 0, -0.8, 0);
}

export function lamp(g: THREE.Object3D, x: number, z: number) {
  add(g, new THREE.CylinderGeometry(0.03, 0.04, 0.9, 6), mat(DARK), x, 0.45, z);
  add(g, box(0.12, 0.14, 0.12), mat("#fff4cf"), x, 0.95, z);
}

/** A clipped shrub or small round tree top. */
export function shrub(g: THREE.Object3D, r: number, color: string, x: number, y: number, z: number) {
  return add(g, new THREE.IcosahedronGeometry(r, 1), mat(color), x, y, z);
}

/** A small round tree on a trunk standing on y = base. */
export function tree(g: THREE.Object3D, r: number, color: string, x: number, base: number, z: number) {
  add(g, new THREE.CylinderGeometry(0.025, 0.035, 0.4, 6), mat(TIMBER), x, base + 0.2, z);
  shrub(g, r, color, x, base + 0.34 + r * 0.7, z);
}

/** Rows of windows on a wall facing +Z, centred on x and starting at y = base. */
export function windowGrid(
  g: THREE.Object3D,
  cols: number,
  rows: number,
  width: number,
  height: number,
  m: THREE.Material,
  { x = 0, base = 0, z = 0, fill = 0.62 } = {},
) {
  const w = width / cols;
  const h = height / rows;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      block(g, w * fill, h * fill, 0.03, m, x + (c - (cols - 1) / 2) * w, base + (r + (1 - fill) / 2) * h, z);
    }
  }
}

/** Build the same thing on all four sides of a square block, each facing out. */
export function fourSides(
  g: THREE.Object3D,
  distance: number,
  centre: [number, number, number],
  build: (face: THREE.Group) => void,
) {
  for (let i = 0; i < 4; i++) {
    const turn = (i * Math.PI) / 2;
    const face = new THREE.Group();
    build(face);
    face.position.set(
      centre[0] + Math.sin(turn) * distance,
      centre[1],
      centre[2] + Math.cos(turn) * distance,
    );
    face.rotation.y = turn;
    g.add(face);
  }
}

/** A clock face toward +Z, showing ten past ten as clocks in shop windows do. */
export function clockFace(g: THREE.Object3D, r: number, color: string) {
  add(g, new THREE.CylinderGeometry(r, r, 0.02, 20), mat(color)).rotation.x = Math.PI / 2;
  for (let hour = 0; hour < 12; hour++) {
    const a = (hour / 12) * Math.PI * 2;
    const tick = add(g, box(r * 0.07, r * 0.2, 0.01), mat(DARK), Math.sin(a) * r * 0.83, Math.cos(a) * r * 0.83, 0.012);
    tick.rotation.z = -a;
  }
  for (const [length, width, turn] of [[0.49, 0.125, 1.03], [0.69, 0.09, -1.03]]) {
    const hand = add(g, box(r * width, r * length, 0.01), mat(DARK), 0, 0, 0.016);
    hand.rotation.z = turn;
    hand.position.x = -Math.sin(turn) * r * length * 0.42;
    hand.position.y = Math.cos(turn) * r * length * 0.42;
  }
}

/**
 * Join all the pieces of a finished model that share a material, so a detailed
 * building costs a handful of draw calls instead of hundreds.
 */
export function assemble(model: THREE.Group) {
  model.updateMatrixWorld(true);
  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const result = new THREE.Group();
  const others: THREE.Object3D[] = [];
  model.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const source = obj.geometry as THREE.BufferGeometry;
      const piece = source.index ? source.toNonIndexed() : source.clone();
      piece.deleteAttribute("uv");
      piece.applyMatrix4(obj.matrixWorld);
      const material = obj.material as THREE.Material;
      const pieces = byMaterial.get(material);
      if (pieces) pieces.push(piece);
      else byMaterial.set(material, [piece]);
    } else if (obj instanceof THREE.Line) {
      others.push(obj);
    }
  });
  for (const [material, pieces] of byMaterial) add(result, mergeGeometries(pieces), material);
  for (const obj of others) {
    obj.matrixWorld.decompose(obj.position, obj.quaternion, obj.scale);
    result.add(obj);
  }
  return result;
}
