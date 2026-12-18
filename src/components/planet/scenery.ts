import * as THREE from "three";
import { mulberry32 } from "./noise";
import { PLANET_RADIUS, type Terrain } from "./terrain";

const Y = new THREE.Vector3(0, 1, 0);

function randomDir(rand: () => number, out = new THREE.Vector3()) {
  // Uniform on the sphere.
  const z = rand() * 2 - 1;
  const t = rand() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return out.set(r * Math.cos(t), z, r * Math.sin(t));
}

/** Pines and round trees on dry land, kept clear of the railway and stations. */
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

  const trunk = new THREE.MeshStandardMaterial({ color: "#7a4e33", flatShading: true });
  const leaves = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.85 });

  const trunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.05, 0.07, 0.34, 5).translate(0, 0.17, 0),
    trunk,
    spots.length,
  );
  const pineTops = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.26, 0.8, 6).translate(0, 0.65, 0),
    leaves,
    pines.length,
  );
  const roundTops = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.3, 0).translate(0, 0.5, 0),
    leaves,
    rounds.length,
  );

  const greens = ["#3f8a3c", "#4f9a3f", "#5fa845", "#2f7a3a", "#6db04a"].map(
    (c) => new THREE.Color(c),
  );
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

type Drifter = { obj: THREE.Object3D; axis: THREE.Vector3; speed: number; spin: number };

/** Low-poly clouds circling the planet and rocks drifting further out. */
export class Sky {
  readonly group = new THREE.Group();
  private readonly drifters: Drifter[] = [];

  constructor(seed = 33) {
    const rand = mulberry32(seed);

    const cloudMat = new THREE.MeshStandardMaterial({
      color: "#f6f0fa",
      flatShading: true,
      roughness: 1,
      transparent: true,
      opacity: 0.95,
    });
    const puff = new THREE.IcosahedronGeometry(1, 0);
    for (let c = 0; c < 14; c++) {
      const pivot = new THREE.Group();
      const cloud = new THREE.Group();
      const parts = 3 + Math.floor(rand() * 3);
      for (let i = 0; i < parts; i++) {
        const mesh = new THREE.Mesh(puff, cloudMat);
        const r = 0.35 + rand() * 0.35;
        mesh.scale.set(r * 1.2, r, r);
        mesh.position.set((i - parts / 2) * 0.45, rand() * 0.2, (rand() - 0.5) * 0.4);
        mesh.castShadow = true;
        cloud.add(mesh);
      }
      const dir = randomDir(rand);
      cloud.position.copy(dir).multiplyScalar(PLANET_RADIUS + 3 + rand() * 1.6);
      cloud.quaternion.setFromUnitVectors(Y, dir);
      pivot.add(cloud);
      this.group.add(pivot);
      this.drifters.push({
        obj: pivot,
        axis: randomDir(rand),
        speed: 0.015 + rand() * 0.02,
        spin: 0,
      });
    }

    const rockMat = new THREE.MeshStandardMaterial({
      color: "#c9bfd8",
      flatShading: true,
      roughness: 0.9,
    });
    for (let a = 0; a < 18; a++) {
      const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), rockMat);
      const size = 0.25 + rand() * 0.55;
      rock.scale.set(size * (0.8 + rand() * 0.5), size, size * (0.8 + rand() * 0.5));
      const dir = randomDir(rand);
      rock.position.copy(dir).multiplyScalar(18 + rand() * 14);
      rock.rotation.set(rand() * 6, rand() * 6, rand() * 6);
      this.group.add(rock);
      this.drifters.push({
        obj: rock,
        axis: randomDir(rand),
        speed: 0,
        spin: 0.05 + rand() * 0.15,
      });
    }
  }

  update(dt: number) {
    for (const d of this.drifters) {
      if (d.speed) d.obj.rotateOnAxis(d.axis, d.speed * dt);
      if (d.spin) d.obj.rotateOnAxis(d.axis, d.spin * dt);
    }
  }
}
