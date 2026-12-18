import * as THREE from "three";
import type { StationBuilding } from "@/data/stations";
import { barberCentre, clockTower, koernerLibrary, studentNest } from "./campus";
import { add, assemble, block, DARK, GLASS, mat, STONE, TIMBER } from "./card";
import {
  bcPlace,
  canadaPlace,
  centralLibrary,
  harbourCentre,
  scienceWorld,
  steamClock,
  vancouverSpecial,
} from "./landmarks";

// What stands at each stop: its landmark, the bus shelter and the sign.

const builders: Record<StationBuilding, (color: string) => THREE.Group> = {
  canadaPlace,
  vancouverSpecial,
  clockTower,
  harbourCentre,
  koernerLibrary,
  centralLibrary,
  studentNest,
  bcPlace,
  barberCentre,
  scienceWorld,
  steamClock,
};

/** A landmark facing +Z with its base on y = 0; color accents some of them. */
export function createBuilding(kind: StationBuilding, color: string) {
  return assemble(builders[kind](color));
}

/** The blue of Metro Vancouver's transit signs. */
const TRANSIT_BLUE = "#0079c1";
const PAPER = "#fbf6ea";

/**
 * A bus stop sign after Vancouver's transit marker: a blue box on a pole with
 * a bold white T on both faces, its front toward local +Z.
 */
export function createStopFlag() {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.028, 0.034, 1.5, 6), mat(DARK), 0, 0.25, 0);
  block(g, 0.5, 0.5, 0.12, mat(TRANSIT_BLUE), 0, 0.92, 0);
  for (const z of [0.065, -0.065]) {
    block(g, 0.28, 0.085, 0.02, mat("#ffffff"), 0, 1.245, z);
    block(g, 0.095, 0.24, 0.02, mat("#ffffff"), 0, 1.01, z);
  }
  // Timetable case at reading height.
  block(g, 0.15, 0.22, 0.04, mat(PAPER), 0, 0.45, 0.03);
  return assemble(g);
}

/** Overall width of the shelter, across its slab and roof. */
export const SHELTER_WIDTH = 1.5;

/**
 * A bus shelter, open toward local +Z: glass back and end, a bench, a roof in
 * the stop's colour and a timetable panel.
 */
export function createShelter(color: string) {
  const g = new THREE.Group();
  const w = SHELTER_WIDTH - 0.2;
  const d = 0.5;
  // Kerbed slab, deep enough to meet uneven ground.
  block(g, w + 0.2, 0.66, d + 0.16, mat(STONE), 0, -0.6, 0);
  for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) {
    for (const z of [-d / 2 + 0.04, d / 2 - 0.04]) {
      block(g, 0.04, 0.92, 0.04, mat(DARK), x, 0.06, z);
    }
  }
  // Glass back in two panes, and one glass end.
  for (const x of [-0.3, 0.3]) block(g, 0.54, 0.6, 0.02, mat(GLASS), x, 0.26, -d / 2 + 0.04);
  block(g, 0.03, 0.72, 0.03, mat(DARK), 0, 0.2, -d / 2 + 0.04);
  block(g, 0.02, 0.6, d - 0.12, mat(GLASS), w / 2 - 0.04, 0.26, 0);
  // Bench.
  block(g, 0.7, 0.04, 0.18, mat(TIMBER), 0.16, 0.28, -0.08);
  for (const x of [-0.12, 0.44]) block(g, 0.04, 0.22, 0.14, mat(DARK), x, 0.06, -0.08);
  // Timetable, on the back wall beside the bench.
  block(g, 0.24, 0.36, 0.03, mat(PAPER), -0.42, 0.4, -d / 2 + 0.07);
  block(g, 0.24, 0.07, 0.035, mat(color), -0.42, 0.7, -d / 2 + 0.07);
  for (let i = 0; i < 3; i++) block(g, 0.16, 0.015, 0.035, mat(DARK), -0.42, 0.46 + i * 0.07, -d / 2 + 0.07);
  // Roof: a coloured slab over a cream fascia, tipped back to shed the rain.
  const roof = new THREE.Group();
  block(roof, w + 0.16, 0.05, d + 0.22, mat(PAPER), 0, 0, 0);
  block(roof, w + 0.22, 0.05, d + 0.28, mat(color), 0, 0.05, 0);
  roof.position.set(0, 0.97, 0.02);
  roof.rotation.x = -0.07;
  g.add(roof);
  return assemble(g);
}
