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

/** A tall, narrow red cedar with drooping branches. */
function cedarShape() {
  const right: [number, number][] = [
    [0.2, 0.14],
    [0.11, 0.4],
    [0.19, 0.38],
    [0.09, 0.68],
    [0.15, 0.66],
    [0.06, 0.96],
    [0.1, 0.94],
    [0, 1.36],
  ];
  const left = right
    .slice(0, -1)
    .reverse()
    .map(([x, y]): [number, number] => [-x, y]);
  return shapeFrom([...right, ...left]);
}

/** A wide cherry crown with a scalloped edge of blossom. */
function blossomShape() {
  const points: [number, number][] = [];
  const puffs = 8;
  for (let i = 0; i < puffs * 4; i++) {
    const a = (i / (puffs * 4)) * Math.PI * 2;
    const r = 1 + 0.12 * Math.abs(Math.sin((a * puffs) / 2));
    points.push([Math.cos(a) * 0.36 * r, 0.56 + Math.sin(a) * 0.25 * r]);
  }
  return shapeFrom(points);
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

type Spot = { dir: THREE.Vector3; shape: "fir" | "cedar" | "round" | "cherry" };

const tones = (...colors: string[]) => colors.map((c) => new THREE.Color(c));
const EVERGREENS = tones("#558560", "#5f9064", "#4d7b58", "#6d9865", "#588a6b", "#7ea267");
const LEAF_COLORS: Record<Spot["shape"], THREE.Color[]> = {
  fir: EVERGREENS,
  cedar: EVERGREENS,
  // Mostly green, with the odd maple turned red or gold.
  round: tones("#7fa862", "#8fb36c", "#6f9a55", "#a3bd73", "#8fb36c", "#7fa862", "#c9583f", "#d1a04e"),
  cherry: tones("#f3bccb", "#efa9bd", "#f8d3dc", "#f3bccb"),
};

/**
 * Card cut-out trees: evergreen forest up the mountains and scattered over the
 * lowland, kept clear of the road and stops, and cherries where asked for.
 */
export function createTrees(
  terrain: Terrain,
  keepClear: (dir: THREE.Vector3) => boolean,
  cherries: THREE.Vector3[],
  seed = 21,
): THREE.Group {
  const rand = mulberry32(seed);
  const spots: Spot[] = cherries.map((dir) => ({ dir, shape: "cherry" }));
  const dir = new THREE.Vector3();
  for (let tries = 0; tries < 9000 && spots.length < 820; tries++) {
    randomDir(rand, dir);
    const h = terrain.sample(dir);
    if (h < 0.06 || h > 0.8 || keepClear(dir)) continue;
    // Thicker forest higher up, scattered trees in the lowland.
    if (h < 0.17 && rand() > 0.5) continue;
    const evergreen = rand() < (h > 0.2 ? 0.94 : 0.6);
    const shape = evergreen ? (rand() < 0.45 ? "cedar" : "fir") : "round";
    spots.push({ dir: dir.clone(), shape });
  }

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

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const meshes = [trunks];
  const outlines = { fir: pineShape, cedar: cedarShape, round: roundShape, cherry: blossomShape };
  let t = 0;
  for (const shape of ["fir", "cedar", "round", "cherry"] as const) {
    const own = spots.filter((spot) => spot.shape === shape);
    const colors = LEAF_COLORS[shape];
    const tops = new THREE.InstancedMesh(crossed(outlines[shape]()), leaves, own.length);
    own.forEach((spot, i) => {
      q.setFromUnitVectors(Y, spot.dir);
      spin.setFromAxisAngle(Y, rand() * Math.PI * 2);
      q.multiply(spin);
      s.setScalar(shape === "cherry" ? 0.95 + rand() * 0.25 : 0.75 + rand() * 0.6);
      // Sink slightly so trees on slopes don't hover.
      p.copy(spot.dir).multiplyScalar(terrain.radiusAt(spot.dir) - 0.04);
      m.compose(p, q, s);
      trunks.setMatrixAt(t++, m);
      tops.setMatrixAt(i, m);
      tops.setColorAt(i, colors[Math.floor(rand() * colors.length)]);
    });
    meshes.push(tops);
  }

  const group = new THREE.Group();
  for (const mesh of meshes) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.add(createPetals(terrain, cherries, rand));
  return group;
}

/** Fallen blossom: pink scraps of paper on the grass under each cherry tree. */
function createPetals(terrain: Terrain, cherries: THREE.Vector3[], rand: () => number) {
  const perTree = 9;
  const petals = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.012, 5),
    paperMaterial({ color: "#f6c9d5" }),
    cherries.length * perTree,
  );
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const dir = new THREE.Vector3();
  const size = new THREE.Vector3();
  cherries.forEach((tree, i) => {
    for (let k = 0; k < perTree; k++) {
      randomDir(rand, dir).multiplyScalar(0.05).add(tree).normalize();
      q.setFromUnitVectors(Y, dir);
      size.setScalar(0.7 + rand() * 0.7);
      m.compose(dir.clone().multiplyScalar(terrain.radiusAt(dir) + 0.012), q, size);
      petals.setMatrixAt(i * perTree + k, m);
    }
  });
  petals.receiveShadow = true;
  return petals;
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

const FAIR_CLOUD = new THREE.Color("#fffcf4");
const RAIN_CLOUD = new THREE.Color("#a9b3bd");
const cloudPos = new THREE.Vector3();
const pivotTurn = new THREE.Quaternion();

/** Paper cut-out clouds drifting round the planet, always turned toward the viewer. */
export class Sky {
  readonly group = new THREE.Group();
  private readonly clouds: Cloud[] = [];
  private readonly material: THREE.MeshStandardMaterial;

  constructor(seed = 33) {
    const rand = mulberry32(seed);
    // Clouds turn to face the viewer, which is often away from the sun, so a
    // little self-light keeps them white instead of grey.
    this.material = paperMaterial({
      color: FAIR_CLOUD,
      emissive: "#fffaf0",
      emissiveIntensity: 0.55,
    });

    for (let c = 0; c < 14; c++) {
      const pivot = new THREE.Group();
      const geometry = card(cloudShape(rand), 0.07);
      const cloud = new THREE.Mesh(geometry, this.material);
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

  /** Darken the clouds for rain: 0 is fair weather, 1 is overcast. */
  overcast(amount: number) {
    this.material.color.copy(FAIR_CLOUD).lerp(RAIN_CLOUD, amount);
    this.material.emissiveIntensity = 0.55 - 0.4 * amount;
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
