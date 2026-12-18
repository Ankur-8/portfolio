import * as THREE from "three";
import { add, assemble, block, box, CONCRETE, mat, STONE, strut } from "./card";
import { BRIDGE_U } from "./geography";
import { type Road } from "./road";

// The Lions Gate Bridge: the road's own deck carried between two green
// towers, with the cables strung with lights. It follows the road's curve.

const PAINT = "#6c9f88";
/** Metres from the middle of the bridge to each tower, and to each end. */
const TOWER = 1.95;
const END = 3.3;
const TOWER_HEIGHT = 2.5;
/** Height of the cable above the deck at the middle of the bridge. */
const SAG_HEIGHT = 0.42;
/** Half the width of the deck. */
const EDGE = 1.02;

type Point = [number, number, number];

export function createBridge(road: Road) {
  const g = new THREE.Group();
  const paint = mat(PAINT);
  const frame = road.frameAt(BRIDGE_U);

  /** A point s metres along from the middle, x to the left and y above the deck. */
  const at = (s: number, x: number, y: number): Point => {
    road.frameAt(BRIDGE_U + s / road.length, frame);
    const p = frame.position.clone().addScaledVector(frame.side, x).addScaledVector(frame.up, y);
    return [p.x, p.y, p.z];
  };
  /** A group at s metres along, standing on the deck and facing down the road. */
  const standing = (s: number) => {
    road.frameAt(BRIDGE_U + s / road.length, frame);
    const part = new THREE.Group();
    const m = new THREE.Matrix4().makeBasis(frame.side, frame.up, frame.forward).setPosition(frame.position);
    m.decompose(part.position, part.quaternion, part.scale);
    g.add(part);
    return part;
  };

  // Deck: a girder under the road with a footpath and railing down each side.
  const step = 0.3;
  for (let s = -END + step / 2; s < END; s += step) {
    const part = standing(s);
    block(part, EDGE * 2, 0.17, step * 1.1, paint, 0, -0.17, 0);
    for (const side of [-1, 1]) {
      block(part, 0.2, 0.05, step * 1.1, mat(CONCRETE), side * 0.89, -0.005, 0);
      block(part, 0.025, 0.02, step * 1.1, paint, side * EDGE, 0.2, 0);
      for (const dz of [-0.1, 0.05]) block(part, 0.016, 0.2, 0.016, paint, side * EDGE, 0, dz);
    }
  }

  // Towers: tapering legs on concrete piers, braced above the traffic.
  for (const s of [-TOWER, TOWER]) {
    const part = standing(s);
    const lean = (y: number) => EDGE + 0.06 - 0.04 * y;
    for (const side of [-1, 1]) {
      block(part, 0.34, 0.6, 0.4, mat(CONCRETE), side * lean(0), -0.62, 0);
      const leg = add(part, box(0.15, TOWER_HEIGHT + 0.1, 0.2), paint, side * lean(TOWER_HEIGHT / 2), TOWER_HEIGHT / 2, 0);
      leg.rotation.z = side * 0.04;
      block(part, 0.19, 0.1, 0.24, paint, side * lean(TOWER_HEIGHT), TOWER_HEIGHT, 0);
    }
    for (const y of [1.5, 2.0, 2.42]) block(part, lean(y) * 2, 0.09, 0.12, paint, 0, y, 0);
    for (const [low, high] of [[1.58, 2.0], [2.08, 2.42]]) {
      for (const side of [-1, 1]) {
        strut(part, [side * lean(low), low, 0], [-side * lean(high), high, 0], 0.022, paint);
      }
    }
  }

  // Cables, hangers and the string of lights along them.
  const height = (s: number) => {
    const d = Math.abs(s);
    if (d <= TOWER) return SAG_HEIGHT + (TOWER_HEIGHT - SAG_HEIGHT) * (d / TOWER) ** 2;
    return THREE.MathUtils.mapLinear(d, TOWER, END, TOWER_HEIGHT, 0.1);
  };
  const perTower = 7;
  const stations = [-END];
  for (let i = -perTower; i <= perTower; i++) stations.push((i / perTower) * TOWER);
  stations.push(END);
  for (const x of [-EDGE, EDGE]) {
    // The cable leans in with the towers toward its top.
    const cable = (s: number) => at(s, x * (1 - 0.04 * (height(s) / TOWER_HEIGHT)), height(s) + 0.04);
    stations.forEach((s, i) => {
      if (i > 0) strut(g, cable(stations[i - 1]), cable(s), 0.026, paint);
      if (Math.abs(s) >= TOWER) return;
      strut(g, at(s, x, 0.1), cable(s), 0.009, paint);
      const light = new THREE.Vector3(...cable(s));
      add(g, new THREE.IcosahedronGeometry(0.035, 0), mat("#fff1c4"), light.x, light.y, light.z);
    });
    for (const s of [-2.85, -2.4, 2.4, 2.85]) strut(g, at(s, x, 0.1), cable(s), 0.009, paint);
  }

  // The stone lions that guard the way on.
  for (const side of [-1, 1]) {
    const lion = standing(-END - 0.1);
    const x = side * 1.2;
    const stone = mat(STONE);
    block(lion, 0.26, 0.77, 0.56, mat(CONCRETE), x, -0.6, 0);
    // Lying down, forepaws out and head up, watching the traffic come.
    block(lion, 0.15, 0.13, 0.4, stone, x, 0.17, 0.04);
    for (const dx of [-0.05, 0.05]) block(lion, 0.045, 0.05, 0.16, stone, x + dx, 0.17, -0.2);
    const mane = add(lion, new THREE.IcosahedronGeometry(0.115, 1), stone, x, 0.36, -0.1);
    mane.scale.z = 0.75;
    block(lion, 0.08, 0.08, 0.09, stone, x, 0.31, -0.2);
    for (const dx of [-0.07, 0.07]) block(lion, 0.035, 0.04, 0.03, stone, x + dx, 0.44, -0.11);
  }

  return assemble(g);
}
