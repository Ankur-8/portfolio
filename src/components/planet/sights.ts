import * as THREE from "three";
import type { SightId } from "@/data/sights";
import { mat, WHITE } from "./card";
import { floatplane, goose, nineOClockGun, orca, seaBus, wake } from "./models";
import { onRing, type Road } from "./road";
import type { Stop } from "./stops";
import type { Terrain } from "./terrain";

// The Vancouver sights that live on the planet. Each goes about its business
// and does something when tapped.

/** The ferry's two terminals, on the near side of the lake by the bridge. */
const FERRY_FROM = onRing(-0.2, 0.25);
const FERRY_TO = onRing(-0.21, -0.3);
const FERRY_SECONDS = 24;
const DOCK_SECONDS = 4;

/** The orca circles further out: longitude and latitude of the middle, and reach. */
const ORCA = { lon: -0.39, lat: -0.04, lonReach: 0.08, latReach: 0.29, seconds: 34 };
/** Seconds between one breath and the next. */
const ORCA_BREATH = 5;
const BREACH_SECONDS = 1.9;

const PLANE = { lat: -0.3, radius: 14, seconds: 48 };
const ROLL_SECONDS = 1.5;

const FLAP_SECONDS = 1.6;
/** Where each goose stands, in metres along the road and out from its middle. */
const FLOCK: [number, number][] = [[-0.2, 1.5], [0.35, 1.85], [0.8, 1.45], [1.35, 1.75], [0.1, 2.15], [1.0, 2.2]];

const GUN_SECONDS = 2.4;

/** How long ago something was tapped, as 0..1 through its reaction, or null when idle. */
class Reaction {
  private t = Infinity;
  constructor(private readonly seconds: number) {}
  start() {
    // A second tap waits until the first has played out.
    if (this.t >= this.seconds) this.t = 0;
  }
  step(dt: number) {
    this.t += dt;
    return this.t < this.seconds ? this.t / this.seconds : null;
  }
}

/** White paper puffs that swell, drift and shrink away. */
class Puffs {
  readonly mesh: THREE.InstancedMesh;
  private next = 0;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly s = new THREE.Vector3();
  private readonly puffs = Array.from({ length: 36 }, () => ({
    life: 0,
    size: 1,
    at: new THREE.Vector3(),
    drift: new THREE.Vector3(),
  }));

  constructor() {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 1), mat(WHITE), this.puffs.length);
    this.mesh.frustumCulled = false;
    this.update(0);
  }

  burst(at: THREE.Vector3, toward: THREE.Vector3, count: number, size: number, spread = 0.35) {
    for (let i = 0; i < count; i++) {
      const p = this.puffs[this.next];
      this.next = (this.next + 1) % this.puffs.length;
      p.life = 1;
      p.size = size * (0.6 + Math.random() * 0.7);
      p.at.copy(at);
      p.drift
        .randomDirection()
        .multiplyScalar(spread)
        .addScaledVector(toward, 0.3 + Math.random());
    }
  }

  update(dt: number) {
    this.puffs.forEach((p, i) => {
      p.life = Math.max(0, p.life - dt * 0.55);
      p.at.addScaledVector(p.drift, dt * p.life);
      this.s.setScalar(p.size * Math.min(1, p.life * 2.5) * (1.6 - p.life));
      this.m.compose(p.at, this.q, this.s);
      this.mesh.setMatrixAt(i, this.m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

const vancouverClock = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Vancouver",
  hourCycle: "h23",
  hour: "2-digit",
  minute: "2-digit",
});

export class Sights {
  readonly group = new THREE.Group();
  /** Roomy invisible balls round each sight, so small moving things are easy to tap. */
  readonly targets: THREE.Object3D[] = [];
  /** Called when the gun goes off by itself at nine. */
  onNine?: () => void;

  private readonly puffs = new Puffs();
  private readonly ferry = seaBus();
  private readonly foam = wake();
  private readonly orca = orca();
  private readonly plane = floatplane();
  /** Carries the plane round the planet, while the plane itself banks and rolls. */
  private readonly flying = new THREE.Group();
  private readonly geese: (ReturnType<typeof goose> & { stand: THREE.Group; phase: number })[] = [];
  private readonly gun = nineOClockGun();

  private readonly toot = new Reaction(1);
  private readonly breach = new Reaction(BREACH_SECONDS);
  private readonly roll = new Reaction(ROLL_SECONDS);
  private readonly flap = new Reaction(FLAP_SECONDS);
  private readonly shot = new Reaction(GUN_SECONDS);

  private time = 0;
  private clockCheck = 0;
  private firedTonight = false;
  private readonly m = new THREE.Matrix4();
  private readonly up = new THREE.Vector3();
  private readonly ahead = new THREE.Vector3();
  private readonly side = new THREE.Vector3();
  private readonly spot = new THREE.Vector3();

  constructor(
    road: Road,
    /** The stops the geese and the gun are beside. */
    { lawn: lawnStop, shore: shoreStop }: { lawn: Stop; shore: Stop },
    private readonly terrain: Terrain,
    private readonly still: boolean,
  ) {
    this.ferry.add(this.foam);
    this.adopt("seabus", this.ferry, 0.8);
    this.adopt("orca", this.orca, 0.8);
    this.plane.plane.rotation.order = "YXZ";
    this.flying.add(this.plane.plane);
    this.adopt("floatplane", this.flying, 1);

    // Geese graze on the lawn across the road from the university.
    const lawn = road.frameAt(lawnStop.viewU);
    const flock = new THREE.Group();
    FLOCK.forEach(([along, out], i) => {
      const bird = goose();
      const stand = new THREE.Group();
      stand.add(bird.model);
      this.spot.copy(lawn.position).addScaledVector(lawn.forward, along).addScaledVector(lawn.side, -out).normalize();
      const facing = this.side.copy(lawn.forward).applyAxisAngle(lawn.up, i * 2.1 + 0.6).clone();
      this.put(stand, this.spot, facing, terrain.radiusAt(this.spot));
      stand.scale.setScalar(0.85);
      flock.add(stand);
      this.geese.push({ ...bird, stand, phase: i * 1.7 });
    });
    this.adopt("geese", flock, 0);
    for (const { stand } of this.geese) this.addTarget("geese", stand, 0.42, 0.25);

    // The gun looks over the water from the shore at Gastown.
    const shore = road.frameAt(shoreStop.viewU);
    this.spot.copy(shore.position).addScaledVector(shore.forward, 1.5).addScaledVector(shore.side, -1.62).normalize();
    this.put(this.gun, this.spot, shore.side.clone().multiplyScalar(-0.6).sub(shore.forward), terrain.radiusAt(this.spot));
    this.adopt("gun", this.gun, 0.55, 0.2);

    this.group.add(this.puffs.mesh);
    this.update(0);
  }

  private adopt(id: SightId, obj: THREE.Object3D, reach: number, lift = 0) {
    this.group.add(obj);
    if (reach > 0) this.addTarget(id, obj, reach, lift);
  }

  private addTarget(id: SightId, parent: THREE.Object3D, reach: number, lift: number) {
    const ball = new THREE.Mesh(
      new THREE.IcosahedronGeometry(reach, 1),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    ball.position.y = lift;
    ball.userData.sight = id;
    parent.add(ball);
    this.targets.push(ball);
  }

  /** Put obj at a unit direction, upright, its +Z toward facing. */
  private put(obj: THREE.Object3D, dir: THREE.Vector3, facing: THREE.Vector3, radius: number) {
    this.up.copy(dir).normalize();
    this.ahead.copy(facing).addScaledVector(this.up, -facing.dot(this.up)).normalize();
    this.side.crossVectors(this.up, this.ahead);
    this.m.makeBasis(this.side, this.up, this.ahead);
    obj.quaternion.setFromRotationMatrix(this.m);
    obj.position.copy(this.up).multiplyScalar(radius);
  }

  /** Set off a sight's reaction. */
  poke(id: SightId) {
    const up = this.up;
    if (id === "seabus") {
      this.toot.start();
      up.copy(this.ferry.position).normalize();
      this.puffs.burst(this.spot.copy(this.ferry.position).addScaledVector(up, 0.65), up, 6, 0.9);
    } else if (id === "orca") this.breach.start();
    else if (id === "floatplane") this.roll.start();
    else if (id === "geese") this.flap.start();
    else this.fire();
  }

  private fire() {
    this.shot.start();
    const toward = new THREE.Vector3(0, 0.12, 1).applyQuaternion(this.gun.quaternion);
    this.spot.set(0, 0.36, 0.5).applyQuaternion(this.gun.quaternion).add(this.gun.position);
    this.puffs.burst(this.spot, toward, 18, 1.9, 0.45);
  }

  update(dt: number) {
    if (!this.still) this.time += dt;
    this.moveFerry(dt);
    this.moveOrca(dt);
    this.movePlane(dt);
    this.moveGeese(dt);

    const recoil = this.shot.step(dt);
    // The barrel and its stand jump back as one, then settle.
    this.gun.scale.z = recoil !== null && !this.still ? 1 - 0.14 * Math.exp(-recoil * 9) : 1;

    this.puffs.update(dt);
    this.watchClock(dt);
  }

  private moveFerry(dt: number) {
    const leg = FERRY_SECONDS + DOCK_SECONDS;
    const t = (this.time + FERRY_SECONDS * 0.35) % (leg * 2);
    const back = t > leg;
    const p = THREE.MathUtils.smootherstep(t % leg, 0, FERRY_SECONDS);
    const along = back ? 1 - p : p;
    this.spot.copy(FERRY_FROM).lerp(FERRY_TO, along).normalize();
    const facing = this.ahead.copy(FERRY_TO).sub(FERRY_FROM).clone();
    const honk = this.toot.step(dt);
    const bob = Math.sin(this.time * 1.7) * 0.012 + (honk !== null ? Math.sin(honk * Math.PI * 4) * 0.04 * (1 - honk) : 0);
    this.put(this.ferry, this.spot, facing, this.terrain.radiusAt(this.spot) - 0.02 + bob);
    // Foam follows whichever end is the stern, and fades at the terminals.
    const speed = Math.sin(Math.min(1, (t % leg) / FERRY_SECONDS) * Math.PI);
    this.foam.scale.set(1, 1, (back ? -1 : 1) * Math.max(0.01, speed));
    this.foam.visible = speed > 0.15 && !this.still;
  }

  private moveOrca(dt: number) {
    const place = (time: number, out: THREE.Vector3) => {
      const a = (time / ORCA.seconds) * Math.PI * 2;
      return out.copy(onRing(ORCA.lon + Math.cos(a) * ORCA.lonReach, ORCA.lat + Math.sin(a) * ORCA.latReach));
    };
    place(this.time, this.spot);
    const facing = place(this.time + 0.2, this.side).clone().sub(this.spot);
    const water = this.terrain.radiusAt(this.spot);
    const jump = this.breach.step(dt);
    let height: number;
    let pitch: number;
    if (jump !== null && !this.still) {
      // Clear out of the water and back in, nose first.
      height = Math.sin(jump * Math.PI) * 1.25 - 0.25;
      pitch = -Math.cos(jump * Math.PI) * 1.05;
      if (jump < 0.1 || (jump > 0.85 && jump < 0.95)) {
        this.puffs.burst(this.up.copy(this.spot).multiplyScalar(water), this.ahead.copy(this.spot), 1, 0.7, 0.7);
      }
    } else {
      // Roll up for a breath, then slip under again.
      const a = this.still ? Math.PI / 2 : ((this.time % ORCA_BREATH) / ORCA_BREATH) * Math.PI * 2;
      height = Math.sin(a) * 0.26 - 0.16;
      pitch = -Math.cos(a) * 0.35;
    }
    this.put(this.orca, this.spot, facing, water + height);
    this.orca.rotateX(pitch);
  }

  private movePlane(dt: number) {
    const lon = (this.time / PLANE.seconds) * Math.PI * 2 + 0.6;
    this.spot.copy(onRing(lon, PLANE.lat));
    const facing = onRing(lon + 0.05, PLANE.lat).sub(this.spot);
    this.put(this.flying, this.spot, facing, PLANE.radius + Math.sin(this.time * 0.7) * 0.12);
    const roll = this.roll.step(dt);
    const turn = roll !== null && !this.still ? THREE.MathUtils.smootherstep(roll, 0, 1) * Math.PI * 2 : 0;
    this.plane.plane.rotation.z = turn + Math.sin(this.time * 0.9) * 0.08;
    this.plane.propeller.rotation.z = this.time * 22;
  }

  private moveGeese(dt: number) {
    const t = this.flap.step(dt);
    for (const g of this.geese) {
      let lift = 0;
      let beat = 1.35;
      let nod = 0;
      if (t !== null && !this.still) {
        // Everybody up, each a moment after the last.
        const own = THREE.MathUtils.clamp(t * 1.35 - (g.phase % 1) * 0.35, 0, 1);
        lift = Math.sin(own * Math.PI) * 0.55;
        if (own > 0 && own < 1) beat = Math.sin(own * 42) * 0.8;
      } else if (Math.sin(this.time * 0.6 + g.phase * 2.3) > 0.35) {
        // Head down to graze.
        nod = 0.42 + Math.sin(this.time * 5 + g.phase) * 0.06;
      }
      g.model.position.y = lift;
      g.model.rotation.x += (nod - g.model.rotation.x) * Math.min(1, dt * 6);
      g.wings[0].rotation.z = beat;
      g.wings[1].rotation.z = -beat;
    }
  }

  /** Fire at nine o'clock at night in Vancouver, like the real one. */
  private watchClock(dt: number) {
    this.clockCheck -= dt;
    if (this.clockCheck > 0) return;
    this.clockCheck = 1;
    const nine = vancouverClock.format(new Date()) === "21:00";
    if (nine && !this.firedTonight) {
      this.fire();
      this.onNine?.();
    }
    this.firedTonight = nine;
  }
}
