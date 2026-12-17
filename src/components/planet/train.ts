import * as THREE from "three";
import { Railway, type Frame } from "./track";

// Every part is modelled with +Z as forward, +Y as up and the origin on the
// rails, so a car is placed by copying a track frame into its matrix.

const mat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.7, flatShading: true, ...extra });

const M = {
  red: mat("#d24a3b"),
  cream: mat("#f2e2c0"),
  teal: mat("#2e8f8c"),
  roof: mat("#3a3346"),
  iron: mat("#2b2733", { metalness: 0.4, roughness: 0.5 }),
  brass: mat("#e0b04d", { metalness: 0.6, roughness: 0.3 }),
  wood: mat("#9a6339"),
  crate: mat("#c98b4f"),
  window: mat("#ffd77a", { emissive: "#ffc44d", emissiveIntensity: 1.4 }),
  lamp: mat("#fff3c4", { emissive: "#ffe08a", emissiveIntensity: 3 }),
};

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

function cylinder(r: number, len: number, m: THREE.Material, axis: "x" | "y" | "z", sides = 10) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, sides), m);
  if (axis === "x") mesh.rotation.z = Math.PI / 2;
  if (axis === "z") mesh.rotation.x = Math.PI / 2;
  mesh.castShadow = true;
  return mesh;
}

function wheels(group: THREE.Group, zs: number[], r = 0.11) {
  for (const z of zs) {
    for (const x of [0.23, -0.23]) {
      const w = cylinder(r, 0.06, M.iron, "x", 12);
      w.position.set(x, r, z);
      group.add(w);
    }
  }
}

function locomotive() {
  const g = new THREE.Group();
  g.add(box(0.6, 0.1, 1.45, M.iron, 0, 0.2, 0));
  const boiler = cylinder(0.23, 0.9, M.red, "z", 12);
  boiler.position.set(0, 0.47, 0.22);
  g.add(boiler);
  const band = cylinder(0.24, 0.05, M.brass, "z", 12);
  band.position.set(0, 0.47, 0.4);
  g.add(band);
  const nose = cylinder(0.2, 0.06, M.iron, "z", 12);
  nose.position.set(0, 0.47, 0.69);
  g.add(nose);
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.3, 8), M.iron);
  chimney.position.set(0, 0.8, 0.5);
  chimney.castShadow = true;
  g.add(chimney);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), M.brass);
  dome.position.set(0, 0.7, 0.15);
  g.add(dome);
  // Cab.
  g.add(box(0.58, 0.5, 0.5, M.teal, 0, 0.5, -0.45));
  g.add(box(0.66, 0.06, 0.62, M.roof, 0, 0.78, -0.45));
  g.add(box(0.6, 0.16, 0.2, M.window, 0, 0.58, -0.42));
  // Headlamp and cow-catcher.
  const lamp = box(0.1, 0.1, 0.06, M.lamp, 0, 0.62, 0.72);
  g.add(lamp);
  const catcher = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 4), M.iron);
  catcher.rotation.set(Math.PI / 2, Math.PI / 4, 0);
  catcher.scale.set(1, 1, 0.5);
  catcher.position.set(0, 0.17, 0.78);
  g.add(catcher);
  wheels(g, [0.45, 0.1, -0.4], 0.13);

  // Light thrown ahead onto the track.
  const light = new THREE.PointLight("#ffd27a", 4, 4, 1.6);
  light.position.set(0, 0.6, 1.1);
  g.add(light);
  return g;
}

function carriage() {
  const g = new THREE.Group();
  g.add(box(0.56, 0.1, 1.15, M.iron, 0, 0.2, 0));
  g.add(box(0.56, 0.44, 1.1, M.teal, 0, 0.47, 0));
  g.add(box(0.58, 0.08, 1.12, M.cream, 0, 0.3, 0));
  g.add(box(0.64, 0.07, 1.2, M.roof, 0, 0.73, 0));
  for (const z of [-0.32, 0, 0.32]) {
    g.add(box(0.585, 0.14, 0.2, M.window, 0, 0.53, z));
  }
  wheels(g, [0.35, -0.35]);
  return g;
}

function wagon() {
  const g = new THREE.Group();
  g.add(box(0.56, 0.1, 1.0, M.iron, 0, 0.2, 0));
  g.add(box(0.56, 0.22, 0.96, M.wood, 0, 0.36, 0));
  g.add(box(0.24, 0.22, 0.24, M.crate, 0.1, 0.58, 0.22));
  g.add(box(0.2, 0.18, 0.2, M.crate, -0.12, 0.56, -0.18));
  g.add(box(0.16, 0.14, 0.16, M.crate, 0.12, 0.54, -0.25));
  wheels(g, [0.3, -0.3]);
  return g;
}

const SMOKE_COUNT = 18;
/** Cars are modelled small and scaled up to suit the planet. */
const SCALE = 1.4;

/** A steam engine with a carriage and a goods wagon, plus its smoke. */
export class Train {
  readonly group = new THREE.Group();
  /** Where the engine is on the loop, 0..1. */
  u = 0;

  private readonly cars: { mesh: THREE.Group; offset: number }[];
  private readonly frame: Frame;
  private readonly m = new THREE.Matrix4();
  private readonly smoke: THREE.InstancedMesh;
  private readonly puffs: { life: number; pos: THREE.Vector3; vel: THREE.Vector3 }[];
  private nextPuff = 0;
  private puffTimer = 0;

  constructor(private readonly railway: Railway) {
    // Spacing between car centres, in metres along the track.
    const engine = locomotive();
    const coach = carriage();
    const goods = wagon();
    this.cars = [
      { mesh: engine, offset: 0 },
      { mesh: coach, offset: -1.38 * SCALE },
      { mesh: goods, offset: -2.55 * SCALE },
    ];
    for (const car of this.cars) {
      car.mesh.matrixAutoUpdate = false;
      car.mesh.scale.setScalar(SCALE);
      this.group.add(car.mesh);
    }
    this.frame = railway.frameAt(0);

    this.smoke = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({
        color: "#f4eee6",
        flatShading: true,
        transparent: true,
        opacity: 0.85,
        roughness: 1,
      }),
      SMOKE_COUNT,
    );
    this.smoke.frustumCulled = false;
    this.puffs = Array.from({ length: SMOKE_COUNT }, () => ({
      life: 0,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
    }));
    this.group.add(this.smoke);
    this.place();
  }

  /** Where the engine is and which way it faces. */
  get engineFrame(): Frame {
    return this.railway.frameAt(this.u, undefined, 0.06);
  }

  place() {
    for (const car of this.cars) {
      const u = this.u + car.offset / this.railway.length;
      const f = this.railway.frameAt(u, this.frame, 0.06);
      this.m
        .makeBasis(f.side, f.up, f.forward)
        .scale(car.mesh.scale)
        .setPosition(f.position);
      car.mesh.matrix.copy(this.m);
      car.mesh.matrixWorldNeedsUpdate = true;
    }
  }

  /** Move the engine to u and update smoke; speed is in u per second. */
  update(dt: number, speed: number) {
    this.place();

    this.puffTimer -= dt;
    if (this.puffTimer <= 0) {
      this.puffTimer = Math.abs(speed) > 1e-4 ? 0.16 : 0.5;
      const f = this.railway.frameAt(this.u, this.frame, 0.06);
      const p = this.puffs[this.nextPuff];
      this.nextPuff = (this.nextPuff + 1) % SMOKE_COUNT;
      p.life = 1;
      p.pos
        .copy(f.position)
        .addScaledVector(f.up, 0.95 * SCALE)
        .addScaledVector(f.forward, 0.5 * SCALE);
      p.vel.copy(f.up).multiplyScalar(0.55).addScaledVector(f.forward, -0.25);
    }

    const s = new THREE.Vector3();
    const q = new THREE.Quaternion();
    for (let i = 0; i < SMOKE_COUNT; i++) {
      const p = this.puffs[i];
      p.life = Math.max(0, p.life - dt * 0.55);
      p.pos.addScaledVector(p.vel, dt);
      const size = p.life > 0 ? (1 - p.life) * 1.6 + 0.5 : 0;
      s.setScalar(size * Math.min(1, p.life * 3));
      this.m.compose(p.pos, q, s);
      this.smoke.setMatrixAt(i, this.m);
    }
    this.smoke.instanceMatrix.needsUpdate = true;
  }
}
