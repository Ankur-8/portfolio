import * as THREE from "three";
import type { Station } from "@/data/stations";
import {
  createBuilding,
  createShelter,
  createStopFlag,
  SHELTER_WIDTH,
} from "./buildings";
import { BED_RADIUS, Road } from "./road";

// Each stop is one place: the building, a shelter against its side, and the
// bus pulled in at the kerb with its door at the shelter. The bus comes from
// the shelter's end, so it never hides the building it is calling at.

/** How far from the road's centre line a stop's building stands. */
const BUILDING_OFFSET = 2.1;
const SHELTER_OFFSET = 1.4;
/** Space between the building's side wall and the shelter. */
const SHELTER_GAP = 0.08;
/** The flag has its own patch of kerb, between the shelter and the waiting bus. */
const FLAG_OFFSET = 1.2;
const FLAG_FROM_SHELTER = 1.3;
/** From the flag back to the middle of the waiting bus. */
const BUS_FROM_FLAG = 1.25;

export type Stop = {
  index: number;
  /** Where the bus waits along the loop, 0..1. */
  u: number;
  /** The middle of the stop along the loop, for the camera to frame. */
  viewU: number;
  /** Unit direction of the station's flattened plaza. */
  padDir: THREE.Vector3;
  /** Point above the building where its label floats. */
  anchor: THREE.Vector3;
  group: THREE.Group;
};

/** Spread the stops evenly round the loop in route order. */
export function layoutStops(road: Road, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const u = (i + 0.5) / count;
    const f = road.frameAt(u);
    const padDir = f.position
      .clone()
      .addScaledVector(f.side, BUILDING_OFFSET * 0.8)
      .addScaledVector(f.forward, -0.5)
      .normalize();
    return { u, padDir };
  });
}

/** 0..1: how strongly to flatten ground near any stop's plaza. */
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

/**
 * Where along the road to stand something so that it is clear of what comes
 * after it. Bends squeeze or stretch the verge, so this steps back from u
 * until the two are the given distance apart on the ground.
 */
function standBefore(
  road: Road,
  u: number,
  nextOffset: number,
  offset: number,
  distance: number,
) {
  const fn = road.frameAt(u);
  const next = fn.position.clone().addScaledVector(fn.side, nextOffset);
  const f = road.frameAt(u);
  const gap = new THREE.Vector3();
  let back = 0;
  do {
    back += 0.05;
    road.frameAt(u - back / road.length, f);
    gap.copy(next).sub(f.position).addScaledVector(f.side, -offset);
  } while (gap.dot(fn.forward) < distance && back < 5);
  return u - back / road.length;
}

export function buildStops(
  road: Road,
  stations: Station[],
  layout: ReturnType<typeof layoutStops>,
): Stop[] {
  return stations.map((station, index) => {
    const { u, padDir } = layout[index];
    const group = new THREE.Group();
    group.userData.stop = index;

    const building = createBuilding(station.building, station.color);
    // The model's -X side is the one the shelter stands against.
    const halfWidth = -new THREE.Box3().setFromObject(building).min.x;
    const fb = road.frameAt(u);
    const buildingPos = fb.position
      .clone()
      .addScaledVector(fb.side, BUILDING_OFFSET);
    // Face the road: the model's front (+Z) points back across it.
    standAt(building, buildingPos, fb.side.clone().negate(), 0.08);
    group.add(building);

    const viewU = standBefore(
      road,
      u,
      BUILDING_OFFSET,
      SHELTER_OFFSET,
      halfWidth + SHELTER_WIDTH / 2 + SHELTER_GAP,
    );
    const fs = road.frameAt(viewU);
    const shelter = createShelter(station.color);
    // Open toward the road.
    standAt(
      shelter,
      fs.position.clone().addScaledVector(fs.side, SHELTER_OFFSET),
      fs.side.clone().negate(),
    );
    group.add(shelter);

    const flagU = standBefore(
      road,
      viewU,
      SHELTER_OFFSET,
      FLAG_OFFSET,
      FLAG_FROM_SHELTER,
    );
    const ff = road.frameAt(flagU);
    const flag = createStopFlag();
    // Turned to face the bus as it pulls in.
    standAt(
      flag,
      ff.position.clone().addScaledVector(ff.side, FLAG_OFFSET),
      ff.forward.clone().multiplyScalar(-0.3).sub(ff.side),
    );
    group.add(flag);

    const up = buildingPos.clone().normalize();
    const anchor = up.clone().multiplyScalar(BED_RADIUS + 3.2);

    return {
      index,
      u: (flagU - BUS_FROM_FLAG / road.length + 1) % 1,
      viewU,
      padDir,
      anchor,
      group,
    };
  });
}

/** Metres of road kept free of cherry trees past a building, and behind a waiting bus. */
const AVENUE_AFTER = 1.9;
const AVENUE_BEFORE = 1.7;

/**
 * Where to plant cherry trees: along the kerb between stops, on the
 * buildings' side so they never come between the camera and the bus.
 */
export function cherryAvenues(road: Road, stops: Stop[], skipAfter: number) {
  const trees: THREE.Vector3[] = [];
  stops.forEach((stop, i) => {
    // Every other gap, and none on the bridge.
    if (i % 2 || i === skipAfter) return;
    const start = (i + 0.5) / stops.length + AVENUE_AFTER / road.length;
    const next = stops[(i + 1) % stops.length];
    const end = next.u + (next.u < start ? 1 : 0) - AVENUE_BEFORE / road.length;
    const metres = (end - start) * road.length;
    const count = Math.floor(metres / 0.95) + 1;
    for (let k = 0; k < count; k++) {
      const f = road.frameAt(start + (k * 0.95) / road.length);
      trees.push(f.position.clone().addScaledVector(f.side, 1.5).normalize());
    }
  });
  return trees;
}

/** How far in front of the road trees stay clear of a stop, in metres. */
const VIEW_DEPTH = 3.8;

/**
 * Tests whether something standing at a unit direction would hide a stop from
 * the camera, which looks across the road from the side opposite the buildings.
 */
export function inFrontOfStops(road: Road, stops: Stop[]) {
  const step = 0.6 / road.length;
  const frames = stops.flatMap((stop, i) => {
    const from = stop.u - 1.6 / road.length;
    const to = (i + 0.5) / stops.length + 1.4 / road.length;
    return Array.from({ length: Math.ceil((to - from) / step) }, (_, k) => road.frameAt(from + k * step));
  });
  const gap = new THREE.Vector3();
  return (dir: THREE.Vector3) =>
    frames.some((f) => {
      gap.copy(dir).multiplyScalar(BED_RADIUS).sub(f.position);
      const across = gap.dot(f.side);
      return across < 0 && across > -VIEW_DEPTH && Math.abs(gap.dot(f.forward)) < 0.5;
    });
}
