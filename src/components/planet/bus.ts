import * as THREE from "three";
import { paperMaterial } from "./paper";
import { Road, type Frame } from "./road";

// The bus is modelled with +Z as forward, +Y as up and the origin on the road
// under its middle, so it is placed by copying a road frame into its matrix.
// Looking forward, +X is its left. It drives on the left, so the door is there.

const mat = (color: string) => paperMaterial({ color });

const M = {
  body: mat("#c8553d"),
  cream: mat("#f5e8cc"),
  tyre: mat("#3d404c"),
  glass: mat("#b9d5e0"),
  trim: mat("#4b4f5e"),
  sign: mat("#e2b453"),
  case: mat("#d6a548"),
  strap: mat("#8c5e3f"),
  trunk: mat("#5f9c94"),
};

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

/** A cylinder lying along X (wheels, arches) or Z (lamps). */
function cylinder(
  r: number,
  len: number,
  m: THREE.Material,
  axis: "x" | "z",
  options: { sides?: number; half?: boolean } = {},
) {
  const { sides = 12, half = false } = options;
  const geometry = new THREE.CylinderGeometry(r, r, len, sides, 1, false, 0, half ? Math.PI : Math.PI * 2);
  const mesh = new THREE.Mesh(geometry, m);
  // Rotating about Z turns the cylinder's top half (theta 0..PI) upward.
  if (axis === "x") mesh.rotation.z = Math.PI / 2;
  else mesh.rotation.x = Math.PI / 2;
  mesh.castShadow = true;
  return mesh;
}

/** A slab of body running the length of the bus, with rounded top edges. */
function shell(w: number, bottom: number, top: number, length: number, r: number, m: THREE.Material) {
  const x = w / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-x, bottom);
  shape.lineTo(x, bottom);
  shape.lineTo(x, top - r);
  shape.quadraticCurveTo(x, top, x - r, top);
  shape.lineTo(-x + r, top);
  shape.quadraticCurveTo(-x, top, -x, top - r);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: false,
    curveSegments: 4,
  });
  geometry.translate(0, 0, -length / 2);
  const mesh = new THREE.Mesh(geometry, m);
  mesh.castShadow = true;
  return mesh;
}

const WHEEL_R = 0.11;
const WIDTH = 0.5;
const LENGTH = 1.5;
const FRONT = LENGTH / 2;
const AXLES = [0.28, -0.42];

/** A little vintage bus, two-tone, with luggage on the roof rack. */
function vintageBus() {
  const g = new THREE.Group();
  const left = WIDTH / 2;
  const right = -WIDTH / 2;

  // Terracotta below the windows, cream above, with a trim line between.
  g.add(shell(WIDTH, 0.1, 0.37, LENGTH, 0.01, M.body));
  g.add(shell(WIDTH - 0.02, 0.37, 0.7, LENGTH - 0.04, 0.1, M.cream));
  g.add(box(WIDTH + 0.02, 0.025, LENGTH + 0.02, M.cream, 0, 0.37, 0));
  g.add(box(WIDTH + 0.02, 0.03, LENGTH + 0.02, M.trim, 0, 0.11, 0));

  // Side windows: a full row on the right, and room for the door on the left.
  for (let i = 0; i < 6; i++) {
    const z = 0.56 - i * 0.224;
    g.add(box(0.02, 0.15, 0.17, M.glass, right + 0.008, 0.49, z));
    if (i > 0) g.add(box(0.02, 0.15, 0.17, M.glass, left - 0.008, 0.49, z));
  }

  // The folding door: two tall glazed leaves in a dark frame.
  g.add(box(0.02, 0.46, 0.22, M.trim, left + 0.004, 0.35, 0.56));
  for (const z of [0.51, 0.61]) g.add(box(0.02, 0.38, 0.075, M.glass, left + 0.012, 0.36, z));

  // Wheels with cream hubcaps, under arches in the body colour.
  for (const x of [left - 0.02, right + 0.02]) {
    for (const z of AXLES) {
      const arch = cylinder(0.15, 0.08, M.body, "x", { half: true });
      arch.position.set(x, WHEEL_R + 0.01, z);
      g.add(arch);
      const wheel = cylinder(WHEEL_R, 0.1, M.tyre, "x");
      wheel.position.set(x, WHEEL_R, z);
      g.add(wheel);
      const hub = cylinder(0.05, 0.12, M.cream, "x", { sides: 8 });
      hub.position.set(x, WHEEL_R, z);
      g.add(hub);
    }
  }

  // Front: split windscreen, destination board, grille, lamps and bumper.
  for (const x of [0.105, -0.105]) g.add(box(0.19, 0.17, 0.02, M.glass, x, 0.475, FRONT - 0.015));
  g.add(box(0.32, 0.085, 0.05, M.trim, 0, 0.625, FRONT - 0.02));
  g.add(box(0.27, 0.045, 0.02, M.sign, 0, 0.625, FRONT + 0.005));
  g.add(box(0.18, 0.12, 0.03, M.cream, 0, 0.25, FRONT));
  for (const y of [0.22, 0.25, 0.28]) g.add(box(0.15, 0.01, 0.02, M.trim, 0, y, FRONT + 0.01));
  for (const x of [0.17, -0.17]) {
    const lamp = cylinder(0.045, 0.04, M.cream, "z", { sides: 10 });
    lamp.position.set(x, 0.25, FRONT + 0.01);
    g.add(lamp);
  }
  g.add(box(WIDTH + 0.02, 0.05, 0.05, M.cream, 0, 0.13, FRONT + 0.02));

  // Back: one wide window, tail lamps and bumper.
  g.add(box(0.34, 0.15, 0.02, M.glass, 0, 0.49, -FRONT + 0.015));
  for (const x of [0.19, -0.19]) g.add(box(0.05, 0.05, 0.02, M.sign, x, 0.25, -FRONT - 0.005));
  g.add(box(WIDTH + 0.02, 0.05, 0.05, M.cream, 0, 0.13, -FRONT - 0.02));

  // Roof rack with a couple of cases strapped down.
  for (const x of [0.15, -0.15]) g.add(box(0.015, 0.03, 0.72, M.trim, x, 0.725, -0.2));
  for (const z of [0.14, -0.2, -0.54]) g.add(box(0.32, 0.015, 0.02, M.trim, 0, 0.715, z));
  g.add(box(0.22, 0.12, 0.28, M.case, 0.01, 0.785, -0.36));
  g.add(box(0.23, 0.13, 0.03, M.strap, 0.01, 0.785, -0.36));
  g.add(box(0.18, 0.09, 0.22, M.trunk, -0.02, 0.77, -0.04));

  return g;
}

const PUFF_COUNT = 14;
/** The bus is modelled small and scaled up to suit the planet. */
const SCALE = 1.45;
/** How far left of the centre line the bus drives. */
const LANE = 0.36;
/** Radians per second the bus turns when it has to head the other way. */
const TURN_RATE = 3.6;
/** Seconds a U-turn takes. */
export const TURN_SECONDS = Math.PI / TURN_RATE;

/**
 * The bus and its exhaust. It always faces the way it is going: when a trip
 * runs the other way round the loop, it swings round in a U-turn into the
 * other lane instead of reversing.
 */
export class Bus {
  readonly group = new THREE.Group();
  /** Where the bus is on the loop, 0..1. */
  u = 0;

  private readonly body: THREE.Group;
  private readonly frame: Frame;
  private readonly m = new THREE.Matrix4();
  private readonly forward = new THREE.Vector3();
  private readonly side = new THREE.Vector3();
  private readonly position = new THREE.Vector3();
  /** +1 while heading along the road's direction, -1 against it. */
  private direction = 1;
  /** Turn away from the road's own direction: 0 heads along it, PI against it. */
  private yaw = 0;
  private targetYaw = 0;
  private readonly exhaust: THREE.InstancedMesh;
  private readonly puffs: { life: number; pos: THREE.Vector3; vel: THREE.Vector3 }[];
  private nextPuff = 0;
  private puffTimer = 0;

  constructor(private readonly road: Road) {
    this.body = vintageBus();
    this.body.matrixAutoUpdate = false;
    this.body.scale.setScalar(SCALE);
    this.group.add(this.body);
    this.frame = road.frameAt(0);

    this.exhaust = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(0.08, 0),
      paperMaterial({ color: "#fffcf4", transparent: true, opacity: 0.85 }),
      PUFF_COUNT,
    );
    this.exhaust.frustumCulled = false;
    this.puffs = Array.from({ length: PUFF_COUNT }, () => ({
      life: 0,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
    }));
    this.group.add(this.exhaust);
    this.place();
  }

  /** Point the bus along (+1) or against (-1) the road's direction. */
  private steer(direction: number) {
    if (direction === this.direction) return;
    this.direction = direction;
    // Always a half turn to the right, as a U-turn from the left-hand lane would be.
    this.targetYaw -= Math.PI;
  }

  private place() {
    const f = this.road.frameAt(this.u, this.frame, 0.01);
    const cos = Math.cos(this.yaw);
    const sin = Math.sin(this.yaw);
    this.forward.copy(f.forward).multiplyScalar(cos).addScaledVector(f.side, sin);
    this.side.crossVectors(f.up, this.forward).normalize();
    // Keep to the left of whichever way the bus faces; mid-turn it crosses over.
    this.position.copy(f.position).addScaledVector(f.side, LANE * cos);
    this.m
      .makeBasis(this.side, f.up, this.forward)
      .scale(this.body.scale)
      .setPosition(this.position);
    this.body.matrix.copy(this.m);
    this.body.matrixWorldNeedsUpdate = true;
  }

  /**
   * Move the bus to u, turn it toward its travel and update the exhaust; speed
   * is in u per second. While pulling in it faces the route instead, so it
   * always ends up at the kerb beside the building.
   */
  update(dt: number, speed: number, pullingIn = false) {
    if (pullingIn) this.steer(1);
    else if (Math.abs(speed) > 1e-6) this.steer(Math.sign(speed));
    if (this.yaw > this.targetYaw) {
      this.yaw = Math.max(this.targetYaw, this.yaw - TURN_RATE * dt);
      if (this.yaw === this.targetYaw && this.yaw <= -Math.PI * 2) {
        this.yaw += Math.PI * 2;
        this.targetYaw += Math.PI * 2;
      }
    }
    this.place();

    this.puffTimer -= dt;
    const moving = Math.abs(speed) > 1e-4;
    if (this.puffTimer <= 0) {
      this.puffTimer = moving ? 0.12 : 0.6;
      const p = this.puffs[this.nextPuff];
      this.nextPuff = (this.nextPuff + 1) % PUFF_COUNT;
      p.life = 1;
      p.pos
        .copy(this.position)
        .addScaledVector(this.frame.up, 0.16 * SCALE)
        .addScaledVector(this.forward, -0.8 * SCALE)
        .addScaledVector(this.side, -0.12 * SCALE);
      p.vel.copy(this.frame.up).multiplyScalar(0.35).addScaledVector(this.forward, -0.3);
    }

    const s = new THREE.Vector3();
    const q = new THREE.Quaternion();
    for (let i = 0; i < PUFF_COUNT; i++) {
      const p = this.puffs[i];
      p.life = Math.max(0, p.life - dt * 0.9);
      p.pos.addScaledVector(p.vel, dt);
      const size = p.life > 0 ? (1 - p.life) * 1.4 + 0.5 : 0;
      s.setScalar(size * Math.min(1, p.life * 3));
      this.m.compose(p.pos, q, s);
      this.exhaust.setMatrixAt(i, this.m);
    }
    this.exhaust.instanceMatrix.needsUpdate = true;
  }
}
