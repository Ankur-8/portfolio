import * as THREE from "three";
import { paperMaterial } from "./paper";
import { PLANET_RADIUS, ROAD_BED, LAND_AMP } from "./terrain";

/** Radius of the roadbed: the flattened ground the road lies on. */
export const BED_RADIUS = PLANET_RADIUS + ROAD_BED * LAND_AMP;
/** Half the width of the tarmac; the bus drives in the left-hand lane. */
export const ROAD_HALF_WIDTH = 0.75;
const SHOULDER_HALF_WIDTH = 0.95;
const MEANDERS = 4;
/** How far north and south each swing reaches, in radians. */
const MEANDER_LAT = 0.7;
/** How much each bend doubles back along the ring. */
const MEANDER_LON = 0.2;

/** The road circles the planet on a ring tipped away from the equator. */
const RING_TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0.3, 0.18));

/** Unit direction at a longitude and latitude, in radians, on the road's tilted ring. */
export function onRing(lon: number, lat: number) {
  return new THREE.Vector3(
    Math.cos(lon) * Math.cos(lat),
    Math.sin(lat),
    Math.sin(lon) * Math.cos(lat),
  ).applyQuaternion(RING_TILT);
}

export type Frame = {
  position: THREE.Vector3;
  /** Away from the planet's centre. */
  up: THREE.Vector3;
  /** Direction of travel. */
  forward: THREE.Vector3;
  /** To the left, looking forward. */
  side: THREE.Vector3;
};

const ahead = new THREE.Vector3();
const behind = new THREE.Vector3();

/**
 * A closed road loop that wanders around the planet. Positions along it
 * are given as u in [0, 1), measured by distance travelled.
 */
export class Road {
  readonly length: number;
  private readonly curve: THREE.CatmullRomCurve3;
  private readonly samples: THREE.Vector3[];

  constructor() {
    const points: THREE.Vector3[] = [];
    const n = 200;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      // A tilted ring that meanders like a river: four big swings north and
      // south, with the longitude doubling back a little at each bend. This
      // makes the line about twice as long as a plain ring while keeping the
      // tightest bend gentle enough for the bus (radius ~3.9).
      const lat = MEANDER_LAT * Math.sin(MEANDERS * t);
      const lon = t - MEANDER_LON * Math.sin(2 * MEANDERS * t);
      points.push(onRing(lon, lat).multiplyScalar(BED_RADIUS));
    }
    this.curve = new THREE.CatmullRomCurve3(points, true, "centripetal");
    this.curve.arcLengthDivisions = 4000;
    this.length = this.curve.getLength();
    this.samples = this.curve
      .getSpacedPoints(Math.round(this.length * 10))
      .map((p) => p.clone().normalize());
  }

  /** 0..1: how close a unit direction is to the line, for flattening land. */
  flattenAt = (dir: THREE.Vector3) => {
    let best = -1;
    for (const s of this.samples) {
      const d = s.dot(dir);
      if (d > best) best = d;
    }
    const angle = Math.acos(Math.min(1, best));
    return 1 - THREE.MathUtils.smoothstep(angle, 0.1, 0.18);
  };

  /** Where u is on the loop and which way the road runs there. */
  frameAt(u: number, out?: Frame, lift = 0): Frame {
    const f = out ?? {
      position: new THREE.Vector3(),
      up: new THREE.Vector3(),
      forward: new THREE.Vector3(),
      side: new THREE.Vector3(),
    };
    const w = ((u % 1) + 1) % 1;
    this.curve.getPointAt(w, f.up);
    f.up.normalize();
    f.position.copy(f.up).multiplyScalar(BED_RADIUS + lift);
    this.curve.getTangentAt(w, f.forward);
    // Keep forward flat against the ground.
    f.forward.addScaledVector(f.up, -f.forward.dot(f.up)).normalize();
    f.side.crossVectors(f.up, f.forward).normalize();
    return f;
  }

  /**
   * Like frameAt, but forward is the average direction over the next and
   * last few metres, so a camera can follow it without swinging round every
   * bend.
   */
  smoothFrameAt(u: number, span: number, out?: Frame): Frame {
    const f = this.frameAt(u, out);
    const du = span / this.length;
    this.curve.getPointAt((((u + du) % 1) + 1) % 1, ahead);
    this.curve.getPointAt((((u - du) % 1) + 1) % 1, behind);
    f.forward.copy(ahead).sub(behind);
    f.forward.addScaledVector(f.up, -f.forward.dot(f.up)).normalize();
    f.side.crossVectors(f.up, f.forward).normalize();
    return f;
  }

  /** Signed shortest step from a to b along the loop, in u units. */
  static delta(a: number, b: number) {
    let d = (b - a) % 1;
    if (d > 0.5) d -= 1;
    if (d < -0.5) d += 1;
    return d;
  }

  /** A flat strip along the whole loop between two sideways offsets. */
  private strip(from: number, to: number, lift: number, color: string) {
    const segs = Math.round(this.length * 12);
    const frame = this.frameAt(0);
    const positions = new Float32Array((segs + 1) * 2 * 3);
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      this.frameAt(i / segs, frame, lift);
      a.copy(frame.position).addScaledVector(frame.side, from);
      b.copy(frame.position).addScaledVector(frame.side, to);
      positions.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
    }
    const index: number[] = [];
    for (let i = 0; i < segs; i++) {
      const k = i * 2;
      index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geometry,
      paperMaterial({
        color,
        flatShading: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    mesh.receiveShadow = true;
    return mesh;
  }

  /**
   * The road as layers of card: a sandy verge, the grey tarmac on top, cream
   * edge lines and a dashed mustard centre line.
   */
  buildMesh(): THREE.Group {
    const group = new THREE.Group();
    group.add(this.strip(SHOULDER_HALF_WIDTH, -SHOULDER_HALF_WIDTH, 0.012, "#dccba4"));
    group.add(this.strip(ROAD_HALF_WIDTH, -ROAD_HALF_WIDTH, 0.026, "#6b6f7c"));
    const edge = ROAD_HALF_WIDTH - 0.1;
    group.add(this.strip(edge, edge - 0.06, 0.036, "#f3ead6"));
    group.add(this.strip(-edge, -edge + 0.06, 0.036, "#f3ead6"));

    // Centre dashes.
    const count = Math.round(this.length / 0.8);
    const dashes = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.07, 0.012, 0.38),
      paperMaterial({ color: "#e2b453" }),
      count,
    );
    const frame = this.frameAt(0);
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      this.frameAt(i / count, frame, 0.034);
      m.makeBasis(frame.side, frame.up, frame.forward).setPosition(frame.position);
      dashes.setMatrixAt(i, m);
    }
    dashes.receiveShadow = true;
    group.add(dashes);

    return group;
  }
}
