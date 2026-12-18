import * as THREE from "three";
import {
  add,
  block,
  box,
  BRICK,
  clockFace,
  CONCRETE,
  DARK,
  fourSides,
  GLASS,
  LEAF,
  mat,
  plinth,
  RED,
  shrub,
  STONE,
  strut,
  TIMBER,
  tree,
  WHITE,
  windowGrid,
} from "./card";
import { mulberry32 } from "./noise";
import { paperMaterial } from "./paper";

// Vancouver landmarks as card models. Each faces +Z with its base on y = 0;
// the bus shelter stands against its -X side. The university's are in
// campus.ts.

/** Right half of a maple leaf one unit tall, from its tip down to the stem. */
const LEAF_EDGE = [
  [0, 0.62], [0.12, 0.4], [0.24, 0.46], [0.18, 0.12], [0.35, 0.28],
  [0.39, 0.19], [0.55, 0.22], [0.49, 0.05], [0.57, 0], [0.29, -0.2],
  [0.32, -0.29], [0.035, -0.25], [0.035, -0.5],
];

/** A little Canadian flag on a pole, maple leaf and all. */
function flag(g: THREE.Object3D, x: number, y: number, z: number) {
  const h = 0.2;
  const top = y + 0.36;
  add(g, new THREE.CylinderGeometry(0.01, 0.012, 0.58, 5), mat(DARK), x, y + 0.29, z);
  block(g, h / 2, h, 0.014, mat(RED), x + h * 0.25, top, z);
  block(g, h, h, 0.012, mat(WHITE), x + h, top, z);
  block(g, h / 2, h, 0.014, mat(RED), x + h * 1.75, top, z);
  const points = [...LEAF_EDGE, ...LEAF_EDGE.slice(1).reverse().map(([px, py]) => [-px, py])];
  const leaf = new THREE.Shape(points.map(([px, py]) => new THREE.Vector2(px * h * 0.78, py * h * 0.78)));
  add(g, new THREE.ExtrudeGeometry(leaf, { depth: 0.022, bevelEnabled: false }), mat(RED), x + h, top + h * 0.48, z - 0.011);
}

/**
 * A row of fabric peaks: each rises to a point between low valleys, with the
 * ridge sagging between its front and back masts and the fabric brought down
 * to the deck at both ends.
 */
function sails(count: number, pitch: number, height: number, depth: number) {
  const perSail = 12;
  const rows = 8;
  const valley = 0.1;
  const cols = count * perSail;
  const positions: number[] = [];
  const index: number[] = [];
  for (let r = -1; r <= rows + 1; r++) {
    const s = THREE.MathUtils.clamp(r / rows, 0, 1);
    const onDeck = r < 0 || r > rows;
    const ridge = 0.68 + 0.32 * (2 * s - 1) ** 2;
    for (let c = 0; c <= cols; c++) {
      // Distance from the nearest mast: 0 at the peak, 1 in the valley.
      const t = Math.abs(((c / perSail) % 1) * 2 - 1);
      const rise = (1 - t) ** 1.55 * ridge;
      positions.push(
        (c / perSail - count / 2) * pitch,
        onDeck ? 0 : valley + (height - valley) * rise,
        depth / 2 - s * depth,
      );
    }
  }
  const stride = cols + 1;
  for (let r = 0; r < rows + 2; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * stride + c;
      index.push(i, i + 1, i + stride, i + 1, i + stride + 1, i + stride);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Canada Place: five white sails on a pier, with the hotel behind them. */
export function canadaPlace() {
  const g = new THREE.Group();
  plinth(g, 2.3, 1.4);
  // The pier: pale panels over dark loading bays.
  block(g, 2.24, 0.38, 1.3, mat(WHITE), 0, 0.1, 0);
  for (let i = 0; i < 6; i++) {
    block(g, 0.2, 0.2, 0.03, mat(DARK), -0.92 + i * 0.27, 0.1, 0.65);
  }
  block(g, 2.28, 0.04, 1.34, mat(STONE), 0, 0.48, 0);

  const pitch = 0.35;
  const height = 1.15;
  const depth = 0.9;
  const centre = -0.23;
  const deck = 0.52;
  const fabric = paperMaterial({ color: WHITE, side: THREE.DoubleSide });
  add(g, sails(5, pitch, height, depth), fabric, centre, deck, -0.08);
  for (let i = 0; i < 5; i++) {
    const x = centre + (i - 2) * pitch;
    for (const z of [depth / 2 - 0.06, -depth / 2 - 0.1]) {
      add(g, new THREE.CylinderGeometry(0.014, 0.02, height + 0.08, 6), mat(CONCRETE), x, deck + height / 2 + 0.04, z);
      block(g, 0.026, 0.05, 0.026, mat(RED), x, deck + height + 0.07, z);
    }
    // Brick planters along the promenade.
    block(g, 0.2, 0.07, 0.1, mat(BRICK), x, deck, 0.58);
    shrub(g, 0.055, LEAF, x, deck + 0.1, 0.58);
  }

  // The hotel, at the far end so it never hides the sails: bands of glass between pale floors, with a rounded corner.
  const hx = 0.89;
  for (let i = 0; i < 6; i++) {
    const y = 0.52 + i * 0.24;
    block(g, 0.44, 0.1, 0.82, mat(WHITE), hx, y, -0.12);
    add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.1, 12), mat(WHITE), hx, y + 0.05, 0.29);
    if (i === 5) break;
    block(g, 0.4, 0.14, 0.78, mat("#8fb4c6"), hx, y + 0.1, -0.12);
    add(g, new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12), mat("#8fb4c6"), hx, y + 0.17, 0.29);
  }
  flag(g, -1.08, deck, 0.6);
  flag(g, 0.66, deck, 0.6);
  return g;
}

/** A Vancouver Special: the boxy two-storey house found all over the city. */
export function vancouverSpecial(color: string) {
  const g = new THREE.Group();
  const stucco = mat(WHITE);
  const z = -0.12;
  const w = 1.36;
  plinth(g, 1.8, 1.3);
  block(g, 1.74, 0.04, 1.24, mat("#aac57c"), 0, 0.1, 0);
  // Brick below, white stucco above.
  block(g, w, 0.5, 0.94, mat(BRICK), 0, 0.12, z);
  block(g, w, 0.56, 0.94, stucco, 0, 0.62, z);
  // Front door, and a wide window to the basement suite.
  block(g, 0.2, 0.38, 0.03, mat(color), -0.42, 0.14, z + 0.48);
  block(g, 0.08, 0.38, 0.03, mat(GLASS), -0.27, 0.14, z + 0.48);
  block(g, 0.5, 0.24, 0.03, stucco, 0.28, 0.24, z + 0.475);
  windowGrid(g, 3, 1, 0.48, 0.22, mat(GLASS), { x: 0.28, base: 0.25, z: z + 0.49, fill: 0.88 });
  // Upstairs: sliding doors onto the full-width balcony.
  block(g, 0.5, 0.38, 0.03, mat(GLASS), 0.28, 0.68, z + 0.48);
  for (const x of [0.03, 0.28, 0.53]) block(g, 0.02, 0.38, 0.04, mat(TIMBER), x, 0.68, z + 0.48);
  block(g, 0.4, 0.22, 0.03, mat(GLASS), -0.34, 0.8, z + 0.48);
  block(g, w, 0.05, 0.24, stucco, 0, 0.6, z + 0.58);
  block(g, w, 0.025, 0.025, mat(DARK), 0, 0.84, z + 0.69);
  for (let i = 0; i <= 16; i++) block(g, 0.012, 0.2, 0.012, mat(DARK), -w / 2 + 0.01 + i * ((w - 0.02) / 16), 0.65, z + 0.69);
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) block(g, 0.05, 0.5, 0.05, stucco, x, 0.12, z + 0.67);
  // The low-pitched roof, its gable to the street.
  const rise = 0.2;
  const gableEnd = new THREE.Shape([
    new THREE.Vector2(-w / 2, 0),
    new THREE.Vector2(w / 2, 0),
    new THREE.Vector2(0, rise),
  ]);
  add(g, new THREE.ExtrudeGeometry(gableEnd, { depth: 0.94, bevelEnabled: false }), stucco, 0, 1.18, z - 0.47);
  const slope = Math.atan2(rise, w / 2);
  const half = (w / 2 + 0.12) / Math.cos(slope);
  for (const side of [-1, 1]) {
    const slab = add(g, box(half, 0.05, 1.3), mat("#6b5f5a"), (side * (w / 2 + 0.12)) / 2, 1.2 + rise - ((w / 2 + 0.12) * Math.tan(slope)) / 2, z + 0.1);
    slab.rotation.z = -side * slope;
  }
  block(g, 0.14, 0.26, 0.16, mat(BRICK), -0.4, 1.24, z - 0.2);
  // Every one of these seems to have a pair of lions at the gate.
  block(g, 1.74, 0.09, 0.04, mat(BRICK), 0, 0.12, 0.6);
  for (const x of [-0.6, -0.24]) {
    block(g, 0.09, 0.18, 0.09, mat(BRICK), x, 0.12, 0.6);
    block(g, 0.05, 0.07, 0.08, stucco, x, 0.3, 0.6);
    shrub(g, 0.035, WHITE, x, 0.39, 0.62);
  }
  tree(g, 0.17, "#eeb6c3", 0.72, 0.12, 0.42);
  return g;
}

/** Harbour Centre: a gridded office block with the round lookout on top. */
export function harbourCentre() {
  const g = new THREE.Group();
  const beige = mat("#cdbfa8");
  const pale = mat("#e9e2d3");
  const dark = mat("#4f5a68");
  const z = -0.1;
  plinth(g, 1.6, 1.3);
  block(g, 1.5, 0.34, 1.16, pale, 0, 0.1, 0);
  windowGrid(g, 7, 1, 1.42, 0.26, mat(GLASS), { base: 0.12, z: 0.58, fill: 0.8 });
  const side = 0.92;
  block(g, side, 1.42, side, beige, 0, 0.44, z);
  fourSides(g, side / 2, [0, 0.48, z], (face) => windowGrid(face, 6, 9, side - 0.06, 1.34, dark, { fill: 0.64 }));
  block(g, 0.5, 0.1, 0.5, beige, 0, 1.86, z);
  // The lookout: a stem flaring into stacked rings round a band of glass.
  const ring = (top: number, bottom: number, h: number, y: number, m: THREE.Material) =>
    add(g, new THREE.CylinderGeometry(top, bottom, h, 24), m, 0, y + h / 2, z);
  ring(0.2, 0.17, 0.1, 1.94, pale);
  ring(0.44, 0.2, 0.13, 2.04, pale);
  ring(0.47, 0.45, 0.06, 2.17, dark);
  ring(0.53, 0.5, 0.05, 2.23, pale);
  ring(0.48, 0.48, 0.06, 2.28, dark);
  ring(0.46, 0.51, 0.05, 2.34, pale);
  ring(0.24, 0.34, 0.07, 2.39, pale);
  // Broadcast mast in red and white.
  for (let i = 0; i < 5; i++) ring(0.018, 0.022, 0.09, 2.46 + i * 0.09, mat(i % 2 ? RED : WHITE));
  return g;
}

/** A flat oval band, for floors and cornices that follow a curved wall. */
function ovalBand(rx: number, rz: number, thickness: number, height: number) {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, rx, rz, 0, Math.PI * 2);
  const hole = new THREE.Path();
  hole.absellipse(0, 0, rx - thickness, rz - thickness, 0, Math.PI * 2);
  shape.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 40 });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/** The Central Library: a colosseum of open arcades wrapped round a block of books. */
export function centralLibrary() {
  const g = new THREE.Group();
  const clay = mat("#cf9670");
  const shade = mat("#9c6448");
  const z = -0.14;
  const rx = 1.06;
  const rz = 0.74;
  const tiers = 5;
  const tier = 0.27;
  plinth(g, 2.2, 1.3);
  // The library itself, standing a little taller than the wall round it.
  block(g, 1.2, 1.5, 0.74, clay, 0, 0.1, z);
  windowGrid(g, 9, 6, 1.14, 1.44, mat("#7f98a3"), { base: 0.14, z: z + 0.37, fill: 0.66 });
  block(g, 1.26, 0.05, 0.8, shade, 0, 1.6, z);
  // Behind the lower arcades is a solid curved wall; the top one is open to the sky.
  const wall = new THREE.CylinderGeometry(1, 1, tier * (tiers - 1), 40, 1, false);
  wall.scale(rx - 0.09, 1, rz - 0.09);
  add(g, wall, shade, 0, 0.1 + (tier * (tiers - 1)) / 2, z);
  const piers = 30;
  for (let t = 0; t < tiers; t++) {
    const y = 0.1 + t * tier;
    for (let i = 0; i < piers; i++) {
      const a = (i / piers) * Math.PI * 2;
      const x = Math.sin(a) * (rx - 0.05);
      const pz = Math.cos(a) * (rz - 0.05);
      const pier = block(g, 0.075, tier, 0.09, clay, x, y, z + pz);
      pier.rotation.y = Math.atan2(x / rx ** 2, pz / rz ** 2);
    }
    add(g, ovalBand(rx, rz, 0.1, 0.06), clay, 0, y + tier - 0.05, z);
  }
  add(g, ovalBand(rx + 0.03, rz + 0.03, 0.14, 0.05), clay, 0, 0.1 + tiers * tier, z);
  // The way in.
  block(g, 0.36, 0.3, 0.1, mat(DARK), 0, 0.1, z + rz - 0.03);
  block(g, 0.44, 0.05, 0.16, clay, 0, 0.4, z + rz - 0.01);
  return g;
}

/** BC Place: a white bowl under a crown of leaning masts and cables. */
export function bcPlace(color: string) {
  const g = new THREE.Group();
  const white = mat(WHITE);
  const z = -0.2;
  const rx = 0.98;
  const rz = 0.76;
  plinth(g, 2.1, 1.3);
  const oval = (top: number, bottom: number, h: number, y: number, m: THREE.Material) => {
    const geometry = new THREE.CylinderGeometry(top, bottom, h, 36);
    geometry.scale(rx, 1, rz);
    return add(g, geometry, m, 0, y + h / 2, z);
  };
  oval(0.92, 0.92, 0.26, 0.1, mat("#8fb4c6"));
  oval(1, 0.94, 0.08, 0.36, white);
  oval(0.99, 0.99, 0.1, 0.44, mat(color));
  oval(1.04, 1, 0.12, 0.54, white);
  // The fabric roof, with the folded centre panel hanging over the pitch.
  oval(0.3, 0.98, 0.13, 0.66, mat("#eef1ee"));
  oval(0.2, 0.26, 0.07, 0.79, mat(CONCRETE));
  const masts = 22;
  for (let i = 0; i < masts; i++) {
    const a = ((i + 0.5) / masts) * Math.PI * 2;
    const at = (r: number, y: number): [number, number, number] => [Math.sin(a) * rx * r, y, z + Math.cos(a) * rz * r];
    strut(g, at(0.97, 0.62), at(1.1, 1.22), 0.017, white);
    strut(g, at(1.1, 1.22), at(0.28, 0.84), 0.006, mat(CONCRETE));
    strut(g, at(1.1, 1.22), at(1.03, 0.62), 0.006, mat(CONCRETE));
    // Columns round the concourse.
    const post = block(g, 0.035, 0.26, 0.035, white, Math.sin(a) * rx * 0.95, 0.1, z + Math.cos(a) * rz * 0.95);
    post.rotation.y = a;
  }
  block(g, 0.4, 0.2, 0.08, mat(DARK), 0, 0.1, z + rz * 0.94);
  block(g, 0.5, 0.04, 0.16, white, 0, 0.3, z + rz * 0.96);
  return g;
}

/** Gastown's Steam Clock, puffing away on its brick corner. */
export function steamClock(color: string) {
  const g = new THREE.Group();
  const bronze = mat("#5a4a3d");
  const brass = mat("#c79a4b");
  plinth(g, 1.9, 1.3);
  block(g, 1.84, 0.05, 1.24, mat("#b98066"), 0, 0.1, 0);

  // A red-brick warehouse behind, with a stone cornice and arched windows.
  const bz = -0.36;
  block(g, 1.6, 1.16, 0.5, mat("#b5573f"), 0, 0.14, bz);
  block(g, 1.7, 0.07, 0.6, mat(STONE), 0, 1.3, bz);
  block(g, 1.64, 0.05, 0.54, mat(STONE), 0, 0.56, bz);
  for (let i = 0; i < 5; i++) {
    const x = -0.62 + i * 0.31;
    block(g, 0.17, 0.36, 0.03, mat(GLASS), x, 0.74, bz + 0.25);
    add(g, new THREE.CylinderGeometry(0.085, 0.085, 0.03, 12), mat(GLASS), x, 1.1, bz + 0.25).rotation.x = Math.PI / 2;
    block(g, 0.22, 0.28, 0.03, mat(i === 1 ? TIMBER : GLASS), x, 0.2, bz + 0.25);
  }

  // The clock: stepped base, glazed case, and a head with a dial on each side.
  const z = 0.24;
  block(g, 0.48, 0.1, 0.48, bronze, 0, 0.14, z);
  block(g, 0.4, 0.22, 0.4, bronze, 0, 0.24, z);
  fourSides(g, 0.205, [0, 0.35, z], (face) => {
    block(face, 0.22, 0.12, 0.02, brass, 0, -0.06, 0);
  });
  block(g, 0.22, 0.66, 0.22, mat("#cfe0e2"), 0, 0.46, z);
  block(g, 0.05, 0.6, 0.05, brass, 0, 0.46, z + 0.1);
  for (const x of [-0.13, 0.13]) {
    for (const dz of [-0.13, 0.13]) block(g, 0.05, 0.68, 0.05, bronze, x, 0.46, z + dz);
  }
  block(g, 0.4, 0.06, 0.4, bronze, 0, 1.12, z);
  block(g, 0.44, 0.44, 0.44, bronze, 0, 1.18, z);
  fourSides(g, 0.225, [0, 1.4, z], (face) => {
    block(face, 0.37, 0.37, 0.012, brass, 0, -0.185, 0);
    const dial = new THREE.Group();
    dial.position.z = 0.012;
    clockFace(dial, 0.165, "#fbf1cf");
    face.add(dial);
  });
  block(g, 0.52, 0.05, 0.52, bronze, 0, 1.62, z);
  const cap = add(g, new THREE.ConeGeometry(0.34, 0.2, 4), bronze, 0, 1.77, z);
  cap.rotation.y = Math.PI / 4;
  for (const x of [-0.22, 0.22]) {
    for (const dz of [-0.22, 0.22]) add(g, new THREE.CylinderGeometry(0.018, 0.026, 0.22, 6), bronze, x, 1.77, z + dz);
  }
  add(g, new THREE.CylinderGeometry(0.035, 0.05, 0.26, 8), bronze, 0, 1.94, z);
  // Steam.
  for (const [x, y, r] of [[0, 2.14, 0.07], [0.07, 2.25, 0.1], [0.0, 2.38, 0.12], [0.13, 2.47, 0.09]]) {
    shrub(g, r, WHITE, x, y, z);
  }

  // Gastown's globe street lamps, and a post box for the post.
  for (const x of [-0.62, 0.62]) {
    add(g, new THREE.CylinderGeometry(0.02, 0.035, 0.8, 6), mat(DARK), x, 0.54, 0.4);
    strut(g, [x - 0.12, 0.88, 0.4], [x + 0.12, 0.88, 0.4], 0.012, mat(DARK));
    for (const [dx, y] of [[-0.12, 0.94], [0.12, 0.94], [0, 1.02]]) shrub(g, 0.055, "#fff4cf", x + dx, y, 0.4);
  }
  block(g, 0.18, 0.3, 0.16, mat(color), 0.38, 0.15, 0.46);
  add(g, new THREE.CylinderGeometry(0.08, 0.08, 0.18, 12, 1, false), mat(color), 0.38, 0.45, 0.46).rotation.z = Math.PI / 2;
  block(g, 0.12, 0.02, 0.02, mat(WHITE), 0.38, 0.38, 0.545);
  return g;
}

/** Science World: a silver geodesic ball on a red and glass drum. */
export function scienceWorld() {
  const g = new THREE.Group();
  const z = -0.2;
  plinth(g, 1.9, 1.5);
  // The drum: white deck, glass wall and a red entrance wing.
  add(g, new THREE.CylinderGeometry(0.92, 0.92, 0.1, 20), mat(WHITE), 0, 0.15, z);
  add(g, new THREE.CylinderGeometry(0.84, 0.84, 0.34, 20), mat("#a9cfc8"), 0, 0.37, z);
  for (let i = 0; i < 20; i++) {
    const a = ((i + 0.5) / 20) * Math.PI * 2;
    const post = block(g, 0.03, 0.34, 0.03, mat(WHITE), Math.sin(a) * 0.84, 0.2, z + Math.cos(a) * 0.84);
    post.rotation.y = a;
  }
  add(g, new THREE.CylinderGeometry(0.9, 0.9, 0.08, 20), mat(WHITE), 0, 0.58, z);
  block(g, 0.62, 0.44, 0.4, mat(RED), 0.5, 0.1, 0.42);
  block(g, 0.66, 0.05, 0.44, mat(WHITE), 0.5, 0.54, 0.42);
  block(g, 0.24, 0.28, 0.03, mat(GLASS), 0.5, 0.1, 0.62);
  add(g, new THREE.CylinderGeometry(0.46, 0.6, 0.12, 16), mat(RED), 0, 0.66, z);

  // The ball: mirrored triangles, each catching the light a little differently.
  const radius = 0.78;
  const ball = new THREE.IcosahedronGeometry(radius, 3);
  const rand = mulberry32(86);
  const colors: number[] = [];
  const dark = new THREE.Color("#8fa3b3");
  const pale = new THREE.Color("#e9eff1");
  const color = new THREE.Color();
  for (let i = 0; i < ball.getAttribute("position").count; i += 3) {
    color.lerpColors(dark, pale, rand());
    for (let k = 0; k < 3; k++) colors.push(color.r, color.g, color.b);
  }
  ball.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const y = 1.36;
  add(g, ball, paperMaterial({ vertexColors: true }), 0, y, z);
  // White struts standing just off the panels.
  const struts = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(radius * 1.012, 3), 1),
    new THREE.LineBasicMaterial({ color: WHITE }),
  );
  struts.position.set(0, y, z);
  // Lines are picked from a metre away, which would steal clicks nearby.
  struts.raycast = () => {};
  g.add(struts);
  return g;
}
