import * as THREE from "three";
import type { StationBuilding } from "@/data/stations";

// Small low-poly buildings, one kind per type of stop. Each is modelled with
// its front door facing +Z and its base on y = 0. A plinth reaches below the
// ground so the building never floats on uneven terrain.

const cache = new Map<string, THREE.MeshStandardMaterial>();
function mat(color: string, emissive?: string) {
  const key = `${color}|${emissive ?? ""}`;
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.75,
      flatShading: true,
      ...(emissive ? { emissive, emissiveIntensity: 1.3 } : {}),
    });
    cache.set(key, m);
  }
  return m;
}

const WALL = "#f0dcb8";
const TIMBER = "#7a4a2e";
const DARK = "#3a3346";
const GLASS = "#ffd77a";
const GLOW = "#ffbf47";
const STONE = "#b9ab98";

function add(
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

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

/** A box sitting on y = base (instead of centred on it). */
function block(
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

/** A pitched roof with its ridge running along X. */
function gable(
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

function windowsRow(
  g: THREE.Object3D,
  count: number,
  width: number,
  y: number,
  z: number,
  size = 0.18,
) {
  const step = width / count;
  for (let i = 0; i < count; i++) {
    block(g, size, size * 1.2, 0.04, mat(GLASS, GLOW), -width / 2 + step * (i + 0.5), y, z);
  }
}

function plinth(g: THREE.Object3D, w: number, d: number) {
  block(g, w, 0.9, d, mat(STONE), 0, -0.8, 0);
}

function lamp(g: THREE.Object3D, x: number, z: number) {
  add(g, new THREE.CylinderGeometry(0.03, 0.04, 0.9, 6), mat(DARK), x, 0.45, z);
  add(g, box(0.12, 0.14, 0.12), mat("#fff1c2", GLOW), x, 0.95, z);
}

function station(color: string) {
  const g = new THREE.Group();
  plinth(g, 1.9, 1.3);
  block(g, 1.5, 0.95, 0.9, mat("#e9965a"), 0, 0.1, 0);
  block(g, 1.52, 0.12, 0.92, mat(TIMBER), 0, 0.1, 0);
  block(g, 0.3, 0.55, 0.04, mat(TIMBER), 0, 0.22, 0.46);
  windowsRow(g, 2, 1.1, 0.45, 0.46, 0.22);
  gable(g, 1.9, 0.5, 1.4, mat(color), 1.05);
  // Sign board over the platform.
  block(g, 0.9, 0.26, 0.06, mat("#f4e6c8"), 0, 1.6, 0.25);
  add(g, box(0.05, 0.5, 0.05), mat(DARK), -0.4, 1.45, 0.25);
  add(g, box(0.05, 0.5, 0.05), mat(DARK), 0.4, 1.45, 0.25);
  // Flag.
  add(g, new THREE.CylinderGeometry(0.02, 0.02, 0.7, 5), mat(DARK), 0.85, 1.7, -0.2);
  block(g, 0.26, 0.16, 0.02, mat("#f4e6c8"), 0.99, 1.88, -0.2);
  lamp(g, -0.95, 0.5);
  return g;
}

function cottage(color: string) {
  const g = new THREE.Group();
  plinth(g, 1.5, 1.3);
  block(g, 1.2, 0.85, 1, mat(WALL), 0, 0.1, 0);
  // Half-timbering.
  block(g, 0.08, 0.85, 0.04, mat(TIMBER), -0.3, 0.1, 0.51);
  block(g, 0.26, 0.46, 0.04, mat(TIMBER), 0.2, 0.1, 0.51);
  block(g, 0.22, 0.2, 0.04, mat(GLASS, GLOW), -0.28, 0.5, 0.52);
  gable(g, 1.45, 0.6, 1.3, mat(color), 0.95);
  block(g, 0.18, 0.5, 0.18, mat("#8b5a44"), 0.38, 1.2, -0.2);
  // Flower box.
  block(g, 0.34, 0.08, 0.1, mat(TIMBER), -0.28, 0.4, 0.56);
  block(g, 0.3, 0.06, 0.08, mat("#e46b8b"), -0.28, 0.48, 0.56);
  return g;
}

function school(color: string) {
  const g = new THREE.Group();
  plinth(g, 2, 1.3);
  block(g, 1.7, 1.2, 0.9, mat(color), 0, 0.1, 0);
  block(g, 1.74, 0.1, 0.94, mat(WALL), 0, 1.3, 0);
  windowsRow(g, 4, 1.5, 0.35, 0.46);
  windowsRow(g, 4, 1.5, 0.85, 0.46);
  // Clock tower.
  block(g, 0.5, 0.75, 0.5, mat(color), -0.55, 1.3, 0.1);
  add(g, new THREE.CylinderGeometry(0.17, 0.17, 0.04, 16), mat("#f8f0dc"), -0.55, 1.75, 0.37).rotation.x = Math.PI / 2;
  add(g, new THREE.ConeGeometry(0.42, 0.5, 4), mat(DARK), -0.55, 2.3, 0.1).rotation.y = Math.PI / 4;
  gable(g, 1.1, 0.35, 0.95, mat(DARK), 1.4, 0.3);
  return g;
}

function office(color: string) {
  const g = new THREE.Group();
  plinth(g, 1.4, 1.3);
  block(g, 1, 2.2, 0.9, mat(color), 0, 0.1, 0);
  for (let row = 0; row < 5; row++) {
    windowsRow(g, 3, 0.8, 0.35 + row * 0.38, 0.46, 0.17);
  }
  block(g, 1.06, 0.12, 0.96, mat(DARK), 0, 2.3, 0);
  block(g, 0.3, 0.25, 0.3, mat(STONE), 0.2, 2.42, -0.1);
  add(g, new THREE.CylinderGeometry(0.015, 0.015, 0.6, 4), mat(DARK), -0.3, 2.7, 0);
  // Entrance canopy.
  block(g, 0.5, 0.05, 0.3, mat(DARK), 0, 0.55, 0.6);
  return g;
}

function workshop(color: string) {
  const g = new THREE.Group();
  plinth(g, 1.7, 1.3);
  block(g, 1.4, 0.8, 1, mat(WALL), 0, 0.1, 0);
  // Roller door and a lit side window.
  block(g, 0.6, 0.55, 0.04, mat(color), -0.2, 0.1, 0.51);
  for (let i = 0; i < 4; i++) block(g, 0.6, 0.02, 0.05, mat(DARK), -0.2, 0.18 + i * 0.12, 0.52);
  block(g, 0.26, 0.22, 0.04, mat(GLASS, GLOW), 0.42, 0.45, 0.51);
  // Saw-tooth factory roof.
  for (let i = 0; i < 3; i++) {
    gable(g, 1.04, 0.35, 0.47, mat(color), 0.9, -0.47 + i * 0.47).rotation.y =
      Math.PI / 2;
  }
  // Satellite dish: a nod to things that talk to servers.
  const dish = add(g, new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.6), mat("#f2ece0"), 0.5, 1.4, -0.2);
  dish.rotation.x = -0.9;
  add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.3, 5), mat(DARK), 0.5, 1.2, -0.2);
  return g;
}

function observatory(color: string) {
  const g = new THREE.Group();
  plinth(g, 1.5, 1.5);
  add(g, new THREE.CylinderGeometry(0.62, 0.68, 0.9, 10), mat(WALL), 0, 0.55, 0);
  add(g, new THREE.SphereGeometry(0.62, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(color), 0, 1, 0);
  // Open slit and telescope.
  block(g, 0.2, 0.5, 0.5, mat(DARK), 0, 1.05, 0.3);
  const scope = add(g, new THREE.CylinderGeometry(0.07, 0.09, 0.7, 8), mat("#e0b04d"), 0, 1.45, 0.35);
  scope.rotation.x = 0.7;
  block(g, 0.22, 0.4, 0.04, mat(TIMBER), 0, 0.1, 0.66);
  windowsRow(g, 1, 0.2, 0.55, 0.62);
  return g;
}

function post(color: string) {
  const g = new THREE.Group();
  plinth(g, 1.5, 1.3);
  block(g, 1.2, 0.9, 0.9, mat(WALL), 0, 0.1, 0);
  block(g, 1.22, 0.18, 0.92, mat(color), 0, 0.82, 0);
  gable(g, 1.4, 0.45, 1.15, mat(DARK), 1);
  block(g, 0.3, 0.5, 0.04, mat(TIMBER), 0.25, 0.1, 0.46);
  block(g, 0.3, 0.22, 0.04, mat(GLASS, GLOW), -0.28, 0.4, 0.46);
  // Post box.
  add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.5, 10), mat(color), -0.75, 0.25, 0.4);
  add(g, new THREE.SphereGeometry(0.11, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), mat(color), -0.75, 0.5, 0.4);
  block(g, 0.12, 0.02, 0.02, mat(DARK), -0.75, 0.38, 0.51);
  return g;
}

const builders: Record<StationBuilding, (color: string) => THREE.Group> = {
  station,
  cottage,
  school,
  office,
  workshop,
  observatory,
  post,
};

export function createBuilding(kind: StationBuilding, color: string) {
  return builders[kind](color);
}

/** A raised platform beside the track, long side along local Z. */
export function createPlatform(length = 2.6) {
  const g = new THREE.Group();
  block(g, 0.7, 0.9, length, mat(STONE), 0, -0.72, 0);
  block(g, 0.74, 0.04, length + 0.04, mat("#efe4cc"), 0, 0.18, 0);
  // Yellow safety line along the track edge.
  block(g, 0.06, 0.01, length, mat("#e8b93c"), -0.3, 0.22, 0);
  return g;
}
