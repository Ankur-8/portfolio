import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mulberry32 } from "./noise";
import { paperMaterial } from "./paper";
import { PLANET_RADIUS, type Terrain } from "./terrain";

const Y = new THREE.Vector3(0, 1, 0);
/** Thickness of the card the cut-outs are made from. */
const CARD = 0.03;

function randomDir(rand: () => number, out = new THREE.Vector3()) {
  // Uniform on the sphere.
  const z = rand() * 2 - 1;
  const t = rand() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return out.set(r * Math.cos(t), z, r * Math.sin(t));
}

function card(shape: THREE.Shape, depth = CARD) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

/** Two copies of a flat cut-out slotted together at right angles, like a card stand-up. */
function crossed(shape: THREE.Shape) {
  const a = card(shape);
  const b = a.clone().rotateY(Math.PI / 2);
  const merged = mergeGeometries([a, b])!;
  a.dispose();
  b.dispose();
  return merged;
}

function shapeFrom(points: [number, number][]) {
  return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
}

/** A three-tier fir, cut from one sheet. */
function pineShape() {
  const right: [number, number][] = [
    [0.3, 0.18],
    [0.12, 0.42],
    [0.24, 0.42],
    [0.08, 0.66],
    [0.17, 0.66],
    [0, 0.98],
  ];
  const left = right
    .slice(0, -1)
    .reverse()
    .map(([x, y]): [number, number] => [-x, y]);
  return shapeFrom([...right, ...left]);
}

/** A round lollipop tree top. */
function roundShape() {
  const points: [number, number][] = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    points.push([Math.cos(a) * 0.3, 0.52 + Math.sin(a) * 0.3]);
  }
  return shapeFrom(points);
}

/** Card cut-out trees on dry land, kept clear of the road and stops. */
export function createTrees(
  terrain: Terrain,
  keepClear: (dir: THREE.Vector3) => boolean,
  seed = 21,
): THREE.Group {
  const rand = mulberry32(seed);
  const spots: { dir: THREE.Vector3; pine: boolean }[] = [];
  const dir = new THREE.Vector3();
  for (let tries = 0; tries < 6000 && spots.length < 520; tries++) {
    randomDir(rand, dir);
    const h = terrain.sample(dir);
    if (h < 0.06 || h > 0.44 || keepClear(dir)) continue;
    // Thicker forest higher up, scattered trees in the lowland.
    if (h < 0.17 && rand() > 0.45) continue;
    spots.push({ dir: dir.clone(), pine: h > 0.2 ? rand() < 0.8 : rand() < 0.35 });
  }

  const pines = spots.filter((s) => s.pine);
  const rounds = spots.filter((s) => !s.pine);

  const trunk = paperMaterial({ color: "#8f6143" });
  const leaves = paperMaterial();

  const trunks = new THREE.InstancedMesh(
    crossed(
      shapeFrom([
        [-0.035, 0],
        [0.035, 0],
        [0.035, 0.32],
        [-0.035, 0.32],
      ]),
    ),
    trunk,
    spots.length,
  );
  const pineTops = new THREE.InstancedMesh(crossed(pineShape()), leaves, pines.length);
  const roundTops = new THREE.InstancedMesh(crossed(roundShape()), leaves, rounds.length);

  // Mostly greens, with the odd mustard or rust tree for some autumn colour.
  const greens = [
    "#6f9a55",
    "#7fa862",
    "#5f8d4e",
    "#8fb36c",
    "#6f9a55",
    "#7fa862",
    "#a3bd73",
    "#d1a04e",
    "#c47a4a",
  ].map((c) => new THREE.Color(c));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();

  const place = (spot: (typeof spots)[number], i: number) => {
    q.setFromUnitVectors(Y, spot.dir);
    spin.setFromAxisAngle(Y, rand() * Math.PI * 2);
    q.multiply(spin);
    const scale = 0.75 + rand() * 0.6;
    s.setScalar(scale);
    // Sink slightly so trees on slopes don't hover.
    p.copy(spot.dir).multiplyScalar(terrain.radiusAt(spot.dir) - 0.04);
    m.compose(p, q, s);
    trunks.setMatrixAt(i, m);
    return m;
  };

  let t = 0;
  pines.forEach((spot, i) => {
    pineTops.setMatrixAt(i, place(spot, t++));
    pineTops.setColorAt(i, greens[Math.floor(rand() * greens.length)]);
  });
  rounds.forEach((spot, i) => {
    roundTops.setMatrixAt(i, place(spot, t++));
    roundTops.setColorAt(i, greens[Math.floor(rand() * greens.length)]);
  });

  const group = new THREE.Group();
  for (const mesh of [trunks, pineTops, roundTops]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

/** A flat-bottomed cloud outline: the top edge of a few overlapping circles. */
function cloudShape(rand: () => number) {
  const count = 3 + Math.floor(rand() * 2);
  const bumps = Array.from({ length: count }, (_, i) => ({
    x: -0.6 + (1.2 * i) / (count - 1) + (rand() - 0.5) * 0.15,
    y: 0.1 + rand() * 0.15,
    r: 0.28 + rand() * 0.2,
  }));
  const width = 0.95;
  const top = (x: number) => {
    let y = 0;
    for (const b of bumps) {
      const dx = x - b.x;
      if (Math.abs(dx) < b.r) y = Math.max(y, b.y + Math.sqrt(b.r * b.r - dx * dx));
    }
    return y;
  };
  const points: [number, number][] = [[-width, 0]];
  points.push([width, 0]);
  for (let i = 0; i <= 28; i++) {
    const x = width - (2 * width * i) / 28;
    points.push([x, top(x)]);
  }
  return shapeFrom(points);
}

type Cloud = {
  pivot: THREE.Object3D;
  card: THREE.Object3D;
  size: number;
  axis: THREE.Vector3;
  speed: number;
};

const cloudPos = new THREE.Vector3();
const pivotTurn = new THREE.Quaternion();

/** Paper cut-out clouds drifting round the planet, always turned toward the viewer. */
export class Sky {
  readonly group = new THREE.Group();
  private readonly clouds: Cloud[] = [];

  constructor(seed = 33) {
    const rand = mulberry32(seed);
    // Clouds turn to face the viewer, which is often away from the sun, so a
    // little self-light keeps them white instead of grey.
    const material = paperMaterial({
      color: "#fffcf4",
      emissive: "#fffaf0",
      emissiveIntensity: 0.55,
    });

    for (let c = 0; c < 14; c++) {
      const pivot = new THREE.Group();
      const geometry = card(cloudShape(rand), 0.07);
      const cloud = new THREE.Mesh(geometry, material);
      const size = 0.8 + rand() * 0.6;
      cloud.scale.setScalar(size);
      const dir = randomDir(rand);
      cloud.position.copy(dir).multiplyScalar(PLANET_RADIUS + 3 + rand() * 1.6);
      pivot.add(cloud);
      this.group.add(pivot);
      this.clouds.push({
        pivot,
        card: cloud,
        size,
        axis: randomDir(rand),
        speed: 0.015 + rand() * 0.02,
      });
    }
  }

  update(dt: number) {
    for (const c of this.clouds) c.pivot.rotateOnAxis(c.axis, c.speed * dt);
  }

  /**
   * Turn every cloud's face to the camera, like a stage flat, and shrink away
   * any nearer than the clear distance so they never hide the view.
   */
  face(camera: THREE.Camera, clear: number) {
    for (const c of this.clouds) {
      c.card.getWorldPosition(cloudPos);
      const near = THREE.MathUtils.smoothstep(cloudPos.distanceTo(camera.position), clear * 0.85, clear * 1.05);
      c.card.scale.setScalar(Math.max(c.size * near, 1e-3));
      c.card.visible = near > 0.01;
      // Turn exactly as the camera is turned, so every cloud lies flat to the
      // screen with its flat base level, wherever it is in view.
      c.pivot.getWorldQuaternion(pivotTurn).invert();
      c.card.quaternion.copy(pivotTurn).multiply(camera.quaternion);
    }
  }
}
