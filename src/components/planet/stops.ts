import * as THREE from "three";
import type { Station } from "@/data/stations";
import { createBuilding, createPlatform } from "./buildings";
import { BED_RADIUS, Railway } from "./track";

/** How far from the track centre line a station's building stands. */
const BUILDING_OFFSET = 1.9;
const PLATFORM_OFFSET = 0.85;

export type Stop = {
  index: number;
  /** Position of the stop along the loop, 0..1. */
  u: number;
  /** Unit direction of the station's flattened plaza. */
  padDir: THREE.Vector3;
  /** Point above the building where its label floats. */
  anchor: THREE.Vector3;
  /** Point the camera looks at when the train is here. */
  focus: THREE.Vector3;
  group: THREE.Group;
};

/** Spread the stops evenly round the loop, starting a little past u = 0. */
export function layoutStops(railway: Railway, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const u = (i + 0.5) / count;
    const f = railway.frameAt(u);
    const padDir = f.position
      .clone()
      .addScaledVector(f.side, BUILDING_OFFSET * 0.8)
      .normalize();
    return { u, padDir };
  });
}

/** 0..1: how strongly to flatten ground near any station plaza. */
export function stationFlatten(pads: THREE.Vector3[]) {
  return (dir: THREE.Vector3) => {
    let best = -1;
    for (const p of pads) best = Math.max(best, p.dot(dir));
    const angle = Math.acos(Math.min(1, best));
    return 1 - THREE.MathUtils.smoothstep(angle, 0.17, 0.27);
  };
}

const m = new THREE.Matrix4();
const fwd = new THREE.Vector3();
const side = new THREE.Vector3();

/** Stand obj on the bed at unit direction dir, its local +Z toward faceDir. */
function standAt(
  obj: THREE.Object3D,
  dir: THREE.Vector3,
  faceDir: THREE.Vector3,
  lift = 0,
) {
  const up = dir.clone().normalize();
  fwd.copy(faceDir).addScaledVector(up, -faceDir.dot(up)).normalize();
  side.crossVectors(up, fwd).normalize();
  m.makeBasis(side, up, fwd).setPosition(
    up.clone().multiplyScalar(BED_RADIUS + lift),
  );
  obj.matrix.copy(m);
  obj.matrix.decompose(obj.position, obj.quaternion, obj.scale);
}

export function buildStops(
  railway: Railway,
  stations: Station[],
  layout: ReturnType<typeof layoutStops>,
): Stop[] {
  return stations.map((station, index) => {
    const { u, padDir } = layout[index];
    const f = railway.frameAt(u);
    const group = new THREE.Group();
    group.userData.stop = index;

    const platformDir = f.position
      .clone()
      .addScaledVector(f.side, PLATFORM_OFFSET)
      .normalize();
    const platform = createPlatform();
    standAt(platform, platformDir, f.forward);
    group.add(platform);

    const buildingPos = f.position
      .clone()
      .addScaledVector(f.side, BUILDING_OFFSET);
    const building = createBuilding(station.building, station.color);
    // Face the track: the model's front (+Z) points back across the rails.
    standAt(building, buildingPos, f.side.clone().negate(), 0.08);
    group.add(building);

    const up = buildingPos.clone().normalize();
    const anchor = up.clone().multiplyScalar(BED_RADIUS + 3.2);
    const focus = f.position
      .clone()
      .addScaledVector(f.side, 1.3)
      .addScaledVector(up, 0.8);

    return { index, u, padDir, anchor, focus, group };
  });
}
