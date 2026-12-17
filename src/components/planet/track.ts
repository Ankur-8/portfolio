import * as THREE from "three";
import { PLANET_RADIUS, TRACK_BED, LAND_AMP } from "./terrain";

/** Radius of the railbed: the flattened ground the track lies on. */
export const BED_RADIUS = PLANET_RADIUS + TRACK_BED * LAND_AMP;
const GAUGE = 0.32;

export type Frame = {
  position: THREE.Vector3;
  /** Away from the planet's centre. */
  up: THREE.Vector3;
  /** Direction of travel. */
  forward: THREE.Vector3;
  /** To the train's left, looking forward. */
  side: THREE.Vector3;
};

/**
 * A closed railway loop that wanders around the planet. Positions along it
 * are given as u in [0, 1), measured by distance travelled.
 */
export class Railway {
  readonly length: number;
  private readonly curve: THREE.CatmullRomCurve3;
  private readonly samples: THREE.Vector3[];

  constructor() {
    const tilt = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(0.42, 0.3, 0.18),
    );
    const points: THREE.Vector3[] = [];
    const n = 64;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      // A tilted ring with some north-south wiggle, so the line meanders.
      points.push(
        new THREE.Vector3(
          Math.cos(t),
          0.32 * Math.sin(2 * t) + 0.18 * Math.sin(3 * t + 0.6),
          Math.sin(t),
        )
          .normalize()
          .applyQuaternion(tilt)
          .multiplyScalar(BED_RADIUS),
      );
    }
    this.curve = new THREE.CatmullRomCurve3(points, true, "centripetal");
    this.curve.arcLengthDivisions = 2000;
    this.length = this.curve.getLength();
    this.samples = this.curve
      .getSpacedPoints(720)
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
    return 1 - THREE.MathUtils.smoothstep(angle, 0.06, 0.15);
  };

  /** Where u is on the loop and which way the track runs there. */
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

  /** Signed shortest step from a to b along the loop, in u units. */
  static delta(a: number, b: number) {
    let d = (b - a) % 1;
    if (d > 0.5) d -= 1;
    if (d < -0.5) d += 1;
    return d;
  }

  buildMesh(): THREE.Group {
    const group = new THREE.Group();
    const frame = this.frameAt(0);

    // Gravel bed.
    const segs = 900;
    const bed = new Float32Array((segs + 1) * 2 * 3);
    for (let i = 0; i <= segs; i++) {
      this.frameAt(i / segs, frame, 0.015);
      const a = frame.position.clone().addScaledVector(frame.side, 0.55);
      const b = frame.position.clone().addScaledVector(frame.side, -0.55);
      bed.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
    }
    const bedIndex: number[] = [];
    for (let i = 0; i < segs; i++) {
      const a = i * 2;
      bedIndex.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const bedGeometry = new THREE.BufferGeometry();
    bedGeometry.setAttribute("position", new THREE.BufferAttribute(bed, 3));
    bedGeometry.setIndex(bedIndex);
    bedGeometry.computeVertexNormals();
    const bedMesh = new THREE.Mesh(
      bedGeometry,
      new THREE.MeshStandardMaterial({
        color: "#b8a487",
        roughness: 1,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    bedMesh.receiveShadow = true;
    group.add(bedMesh);

    // Sleepers.
    const count = Math.round(this.length / 0.28);
    const sleepers = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.86, 0.06, 0.15),
      new THREE.MeshStandardMaterial({ color: "#8a5a3b", roughness: 0.9 }),
      count,
    );
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      this.frameAt(i / count, frame, 0.04);
      m.makeBasis(frame.side, frame.up, frame.forward).setPosition(
        frame.position,
      );
      sleepers.setMatrixAt(i, m);
    }
    sleepers.castShadow = true;
    sleepers.receiveShadow = true;
    group.add(sleepers);

    // Rails.
    const railMaterial = new THREE.MeshStandardMaterial({
      color: "#6c6577",
      metalness: 0.6,
      roughness: 0.35,
    });
    for (const offset of [GAUGE, -GAUGE]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 600; i++) {
        this.frameAt(i / 600, frame, 0.09);
        pts.push(frame.position.clone().addScaledVector(frame.side, offset));
      }
      const rail = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(pts, true),
          1200,
          0.04,
          5,
          true,
        ),
        railMaterial,
      );
      rail.castShadow = true;
      group.add(rail);
    }

    return group;
  }
}
