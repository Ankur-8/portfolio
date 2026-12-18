import * as THREE from "three";
import { onRing, type Road } from "./road";
import { PLANET_RADIUS } from "./terrain";

// Where Vancouver's mountains and inlet go. Places are given as longitude and
// latitude in radians on the road's tilted ring: buildings stand on the
// south side of it and the ride camera looks that way, so peaks to the south
// and inside the bends rise behind the stops.

export type Peak = {
  dir: THREE.Vector3;
  /** Height of the summit above the sea, in metres. */
  height: number;
  /** How far the foot of the mountain reaches, in radians. */
  reach: number;
};

const peak = (lon: number, lat: number, height: number, reach: number): Peak => ({
  dir: onRing(lon, lat),
  height,
  reach,
});

export const PEAKS: Peak[] = [
  // The Lions, a pair of sharp summits behind Canada Place.
  peak(0.29, 0.05, 2.3, 0.25),
  peak(0.41, 0.2, 2.35, 0.25),
  // One inside each of the other bends that has room.
  peak(1.97, 0.07, 3.1, 0.33),
  peak(-2.66, 0.06, 2.2, 0.28),
  peak(-1.2, -0.02, 2.6, 0.27),
  // The North Shore: a range along the far side of the water.
  peak(1.95, -0.94, 3.0, 0.4),
  peak(2.32, -0.95, 2.5, 0.34),
  peak(3.0, -1.1, 2.3, 0.32),
  peak(-2.95, -1, 3.0, 0.36),
  peak(-2.58, -1.18, 2.7, 0.36),
  peak(-0.75, -1.16, 2.5, 0.34),
  peak(-0.35, -1.12, 3.1, 0.38),
  peak(0.1, -1.2, 2.7, 0.36),
];

/** Where the road crosses the inlet, between Science World and Gastown. */
export const BRIDGE_U = 0.8955;
/** Half the width of the water under the bridge, in metres. */
export const INLET_HALF_WIDTH = 1.75;

/** 0..1: how strongly to dig a channel between the lakes either side of the bridge. */
export function inletAt(road: Road) {
  const middle = road.frameAt(BRIDGE_U).up.clone();
  const course = [onRing(-0.42, -0.1), middle, onRing(-1.07, -0.36)];
  const along = new THREE.Vector3();
  const off = new THREE.Vector3();
  return (dir: THREE.Vector3) => {
    let nearest = Infinity;
    for (let i = 0; i < course.length - 1; i++) {
      along.copy(course[i + 1]).sub(course[i]);
      const t = THREE.MathUtils.clamp(off.copy(dir).sub(course[i]).dot(along) / along.lengthSq(), 0, 1);
      nearest = Math.min(nearest, off.copy(course[i]).addScaledVector(along, t).distanceTo(dir));
    }
    const half = INLET_HALF_WIDTH / PLANET_RADIUS;
    return 1 - THREE.MathUtils.smoothstep(nearest, half * 0.6, half * 1.1);
  };
}
