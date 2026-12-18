import * as THREE from "three";
import { add, assemble, block, box, CONCRETE, DARK, GLASS, mat, RED, STONE, strut, TIMBER, WHITE } from "./card";

// Card models of the things that move about the planet. Each faces +Z.

const BLACK = "#2f333f";
const BLUE = "#0079c1";
const YELLOW = "#edb83d";

/** A squashed ball: the basic shape for animals. */
function blob(
  g: THREE.Object3D,
  size: [number, number, number],
  color: string,
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = add(g, new THREE.IcosahedronGeometry(1, 2), mat(color), x, y, z);
  mesh.scale.set(...size);
  return mesh;
}

/** A flat fin or wing cut from card, its outline in the YZ plane. */
function fin(g: THREE.Object3D, outline: [number, number][], color: string, thickness = 0.03) {
  const shape = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geometry.translate(0, 0, -thickness / 2);
  geometry.rotateY(-Math.PI / 2);
  return add(g, geometry, mat(color));
}

/** The SeaBus: a twin-hulled ferry with a wheelhouse at each end, so it never turns round. */
export function seaBus() {
  const g = new THREE.Group();
  for (const x of [-0.22, 0.22]) {
    block(g, 0.17, 0.26, 1.36, mat(WHITE), x, -0.15, 0);
    for (const end of [-1, 1]) {
      const bow = add(g, new THREE.ConeGeometry(0.12, 0.2, 4), mat(WHITE), x, -0.02, end * 0.76);
      bow.rotation.set((end * Math.PI) / 2, Math.PI / 4, 0);
    }
  }
  block(g, 0.64, 0.06, 1.4, mat(BLUE), 0, 0.1, 0);
  block(g, 0.6, 0.24, 1.24, mat(WHITE), 0, 0.16, 0);
  block(g, 0.615, 0.035, 1.255, mat(YELLOW), 0, 0.18, 0);
  for (let i = 0; i < 7; i++) block(g, 0.62, 0.1, 0.12, mat(DARK), 0, 0.25, -0.48 + i * 0.16);
  for (const end of [-1, 1]) {
    block(g, 0.4, 0.1, 0.02, mat(DARK), 0, 0.25, end * 0.625);
    block(g, 0.34, 0.13, 0.2, mat(WHITE), 0, 0.43, end * 0.4);
    block(g, 0.35, 0.07, 0.16, mat(GLASS), 0, 0.47, end * 0.43);
  }
  block(g, 0.64, 0.03, 1.28, mat(BLUE), 0, 0.4, 0);
  add(g, new THREE.CylinderGeometry(0.04, 0.05, 0.16, 8), mat(RED), 0, 0.5, 0);
  return assemble(g);
}

/** Two lines of foam trailing behind a boat, toward -Z. */
export function wake() {
  const g = new THREE.Group();
  for (const x of [-0.22, 0.22]) {
    for (let i = 0; i < 4; i++) {
      block(g, 0.15 - i * 0.025, 0.02, 0.14, mat(WHITE), x * (1 + i * 0.16), 0.05, -0.9 - i * 0.2);
    }
  }
  return assemble(g);
}

export function orca() {
  const g = new THREE.Group();
  blob(g, [0.19, 0.19, 0.68], BLACK);
  blob(g, [0.15, 0.13, 0.52], WHITE, 0, -0.075, 0.1);
  for (const x of [-1, 1]) {
    blob(g, [0.03, 0.045, 0.1], WHITE, x * 0.135, 0.06, 0.38);
    blob(g, [0.05, 0.07, 0.14], "#9aa0a8", x * 0.1, 0.12, -0.2);
    const flipper = blob(g, [0.15, 0.02, 0.09], BLACK, x * 0.25, -0.08, 0.2);
    flipper.rotation.z = -x * 0.5;
    const fluke = blob(g, [0.16, 0.02, 0.08], BLACK, x * 0.13, 0.0, -0.74);
    fluke.rotation.y = -x * 0.5;
  }
  fin(g, [[0.12, 0.14], [-0.16, 0.14], [-0.14, 0.5]], BLACK, 0.035);
  return assemble(g);
}

/** A yellow and white bush plane on floats, and its propeller. */
export function floatplane() {
  const body = new THREE.Group();
  const white = mat(WHITE);
  const yellow = mat(YELLOW);
  blob(body, [0.14, 0.15, 0.62], WHITE, 0, 0, 0.05);
  block(body, 0.24, 0.13, 0.34, mat(GLASS), 0, 0.06, 0.2);
  block(body, 0.262, 0.05, 0.8, yellow, 0, -0.03, 0);
  add(body, new THREE.CylinderGeometry(0.12, 0.14, 0.16, 10), yellow, 0, 0, 0.6).rotation.x = Math.PI / 2;
  // One long wing across the top, and the tail.
  block(body, 1.9, 0.035, 0.3, yellow, 0, 0.18, 0.14);
  for (const x of [-0.85, 0.85]) block(body, 0.2, 0.037, 0.302, white, x, 0.18, 0.14);
  block(body, 0.62, 0.025, 0.16, yellow, 0, 0.04, -0.56);
  fin(body, [[-0.42, 0.04], [-0.66, 0.04], [-0.68, 0.34], [-0.56, 0.34]], YELLOW);
  for (const x of [-0.24, 0.24]) {
    const float = blob(body, [0.075, 0.07, 0.56], WHITE, x, -0.36, 0.12);
    float.castShadow = true;
    for (const z of [-0.08, 0.32]) strut(body, [x * 0.4, -0.08, z], [x, -0.32, z], 0.014, mat(DARK));
    strut(body, [x * 0.5, -0.04, 0.14], [x * 2.2, 0.19, 0.14], 0.013, mat(DARK));
  }
  const plane = assemble(body);
  const propeller = new THREE.Group();
  add(propeller, box(0.5, 0.05, 0.015), mat(DARK));
  add(propeller, new THREE.IcosahedronGeometry(0.05, 1), mat(RED));
  propeller.position.set(0, 0, 0.7);
  plane.add(propeller);
  return { plane, propeller };
}

/** A Canada goose standing on the ground, with its wings free to flap. */
export function goose() {
  const body = new THREE.Group();
  blob(body, [0.1, 0.095, 0.18], "#94795a", 0, 0.2, 0);
  blob(body, [0.08, 0.08, 0.1], "#e4d7bd", 0, 0.185, 0.1);
  blob(body, [0.05, 0.035, 0.08], BLACK, 0, 0.22, -0.18);
  strut(body, [0, 0.24, 0.12], [0, 0.43, 0.18], 0.032, mat(BLACK));
  blob(body, [0.045, 0.045, 0.065], BLACK, 0, 0.45, 0.2);
  // The white chin strap.
  blob(body, [0.048, 0.025, 0.03], WHITE, 0, 0.435, 0.185);
  block(body, 0.03, 0.02, 0.06, mat(BLACK), 0, 0.435, 0.27);
  for (const x of [-0.04, 0.04]) {
    strut(body, [x, 0.13, 0.01], [x, 0.01, 0.01], 0.01, mat(BLACK));
    block(body, 0.05, 0.012, 0.07, mat(BLACK), x, 0, 0.03);
  }
  const model = assemble(body);
  const wings = [-1, 1].map((side) => {
    const wing = new THREE.Group();
    const feathers = blob(wing, [0.14, 0.016, 0.1], "#7d6449", side * 0.12, 0, -0.02);
    feathers.castShadow = true;
    wing.position.set(side * 0.07, 0.24, 0);
    model.add(wing);
    return wing;
  });
  return { model, wings };
}

/** The Nine O'Clock Gun on its granite stand, its muzzle toward +Z. */
export function nineOClockGun() {
  const g = new THREE.Group();
  block(g, 0.78, 0.5, 0.86, mat(STONE), 0, -0.42, 0);
  block(g, 0.66, 0.05, 0.74, mat(CONCRETE), 0, 0.08, 0);
  // A low red railing on three sides.
  for (const x of [-0.34, 0.34]) block(g, 0.03, 0.12, 0.7, mat(RED), x, 0.12, -0.03);
  block(g, 0.7, 0.12, 0.03, mat(RED), 0, 0.12, -0.38);
  // Timber carriage and black barrel.
  for (const x of [-0.1, 0.1]) {
    block(g, 0.05, 0.13, 0.44, mat(TIMBER), x, 0.13, -0.04);
    for (const z of [-0.18, 0.12]) {
      add(g, new THREE.CylinderGeometry(0.06, 0.06, 0.04, 10), mat(DARK), x * 1.5, 0.17, z).rotation.z = Math.PI / 2;
    }
  }
  const barrel = new THREE.Group();
  const iron = mat(BLACK);
  const tube = (front: number, back: number, length: number, z: number) => {
    add(barrel, new THREE.CylinderGeometry(front, back, length, 12), iron, 0, 0, z).rotation.x = Math.PI / 2;
  };
  tube(0.062, 0.088, 0.62, 0.06);
  tube(0.08, 0.08, 0.05, 0.36);
  tube(0.1, 0.1, 0.05, -0.2);
  add(barrel, new THREE.IcosahedronGeometry(0.045, 1), iron, 0, 0, -0.29);
  barrel.position.set(0, 0.31, 0);
  barrel.rotation.x = -0.12;
  g.add(barrel);
  return assemble(g);
}
