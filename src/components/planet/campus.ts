import * as THREE from "three";
import {
  add,
  block,
  clockFace,
  CONCRETE,
  DARK,
  fourSides,
  GLASS,
  lamp,
  LEAF,
  mat,
  plinth,
  shrub,
  STONE,
  TIMBER,
  tree,
  WHITE,
  windowGrid,
} from "./card";

// Landmarks on the University of British Columbia's campus, as card models.
// Each faces +Z with its base on y = 0; the bus shelter stands against its
// -X side.

/** UBC's Ladner Clock Tower, standing in its garden on Main Mall. */
export function clockTower() {
  const g = new THREE.Group();
  plinth(g, 1.8, 1.3);
  block(g, 1.7, 0.04, 1.2, mat("#aac57c"), 0, 0.1, 0);
  // Paved approach and steps.
  block(g, 0.5, 0.05, 1.2, mat("#e4d9c2"), 0, 0.1, 0.02);
  block(g, 0.8, 0.1, 0.8, mat(STONE), 0, 0.1, -0.1);
  block(g, 0.64, 0.08, 0.64, mat(STONE), 0, 0.2, -0.1);

  const z = -0.1;
  const concrete = mat(CONCRETE);
  // The shaft, with its tall strip of coloured glass.
  block(g, 0.42, 1.55, 0.42, concrete, 0, 0.28, z);
  block(g, 0.2, 0.34, 0.03, mat(DARK), 0, 0.28, z + 0.21);
  const panes = ["#6d8fb3", "#e2b453", "#8b7fae", "#5f9c94"];
  for (let i = 0; i < 8; i++) {
    block(g, 0.075, 0.11, 0.02, mat(panes[i % panes.length]), 0, 0.74 + i * 0.13, z + 0.21);
  }
  // Belfry: slim concrete fins round a dark core.
  block(g, 0.32, 0.4, 0.32, mat(DARK), 0, 1.83, z);
  for (let i = 0; i < 5; i++) {
    const at = -0.19 + i * 0.095;
    for (const side of [0.19, -0.19]) {
      block(g, 0.036, 0.4, 0.04, concrete, at, 1.83, z + side);
      block(g, 0.04, 0.4, 0.036, concrete, side, 1.83, z + at);
    }
  }
  // The clock: a solid cube with a face on every side.
  block(g, 0.48, 0.5, 0.48, concrete, 0, 2.23, z);
  block(g, 0.4, 0.04, 0.4, concrete, 0, 2.73, z);
  fourSides(g, 0.245, [0, 2.48, z], (face) => clockFace(face, 0.175, WHITE));

  // Garden: hedges, a red maple and a flowering cherry.
  for (const x of [-0.56, 0.56]) block(g, 0.5, 0.14, 0.12, mat(LEAF), x, 0.12, 0.48);
  tree(g, 0.26, "#9c4a4a", -0.58, 0.12, 0.05);
  tree(g, 0.22, "#eeb6c3", 0.55, 0.12, 0.05);
  shrub(g, 0.15, "#f4c9d3", 0.7, 0.7, 0.12);
  lamp(g, 0.34, 0.5);
  return g;
}

/** Koerner Library: a green glass box with a fan of glass over its entrance. */
export function koernerLibrary() {
  const g = new THREE.Group();
  const glass = mat("#7db3ae");
  const pale = mat("#a9cfc8");
  const frame = mat("#dfe5e0");
  const metal = mat("#8d979c");
  const z = -0.12;
  plinth(g, 2.2, 1.3);
  // Low stone base with a shadowed strip of windows and planting above it.
  block(g, 2.1, 0.22, 1, mat(STONE), 0, 0.1, z);
  block(g, 2.02, 0.08, 1.0, mat(DARK), 0, 0.32, z);
  block(g, 2.12, 0.05, 1.06, mat(LEAF), 0, 0.4, z);
  // Glass hall, ruled into panes.
  block(g, 2.0, 0.78, 0.9, glass, 0, 0.45, z);
  for (let i = 0; i <= 12; i++) block(g, 0.016, 0.78, 0.02, frame, -1 + i / 6, 0.45, z + 0.455);
  for (const y of [0.64, 0.84, 1.04]) block(g, 2.02, 0.014, 0.93, frame, 0, y, z);
  for (const side of [-1, 1]) {
    for (let i = 1; i < 5; i++) block(g, 0.02, 0.78, 0.016, frame, side * 1.0, 0.45, z - 0.45 + i * 0.18);
  }
  // A thin roof floating over a recessed top floor.
  block(g, 1.8, 0.1, 0.78, pale, 0, 1.23, z);
  block(g, 2.14, 0.04, 1.02, metal, 0, 1.33, z);
  // Entrance bay between two metal piers, under the arched fan.
  for (const x of [-0.31, 0.31]) block(g, 0.12, 1.0, 0.12, metal, x, 0.42, z + 0.46);
  block(g, 0.5, 1.0, 0.08, pale, 0, 0.42, z + 0.48);
  for (const x of [-0.12, 0, 0.12]) block(g, 0.014, 1.0, 0.02, frame, x, 0.42, z + 0.53);
  const fan = new THREE.CylinderGeometry(0.4, 0.4, 0.46, 16, 1, false, 0, Math.PI);
  // Lay the half cylinder along Z with its curve upward.
  fan.rotateY(Math.PI / 2);
  fan.rotateX(Math.PI / 2);
  add(g, fan, pale, 0, 1.37, z + 0.34);
  for (const dz of [0.09, 0.34, 0.585]) {
    const rib = add(g, new THREE.TorusGeometry(0.405, 0.014, 5, 18, Math.PI), frame, 0, 1.37, z + dz);
    rib.castShadow = false;
  }
  for (let i = 1; i < 6; i++) {
    const a = (i / 6) * Math.PI;
    block(g, 0.016, 0.4, 0.016, frame, Math.cos(a) * 0.2, 1.37 + Math.sin(a) * 0.2 - 0.2, z + 0.58).rotation.z = a - Math.PI / 2;
  }
  block(g, 0.44, 0.04, 0.2, mat(CONCRETE), 0, 0.34, z + 0.6);
  block(g, 0.36, 0.22, 0.04, mat(DARK), 0, 0.12, z + 0.5);
  for (const x of [-0.78, 0.8]) shrub(g, 0.15, LEAF, x, 0.22, 0.5);
  return g;
}

/** The AMS Nest: angular brown wings round a glass hall with a timber sawtooth roof. */
export function studentNest() {
  const g = new THREE.Group();
  const panel = mat("#978a80");
  const wood = mat("#c98b4f");
  const glass = mat(GLASS);
  const z = -0.14;
  plinth(g, 2.2, 1.3);
  block(g, 2.04, 0.36, 0.86, glass, 0, 0.1, z);
  for (let i = 0; i <= 10; i++) block(g, 0.03, 0.36, 0.03, mat(CONCRETE), -1 + i * 0.2, 0.1, z + 0.43);
  // The upper floors lean out over the glass ground floor.
  block(g, 0.82, 0.62, 1.04, panel, -0.68, 0.46, z + 0.03);
  block(g, 0.66, 0.5, 0.96, panel, 0.76, 0.46, z);
  windowGrid(g, 7, 2, 0.74, 0.56, mat(DARK), { x: -0.68, base: 0.48, z: z + 0.55, fill: 0.5 });
  windowGrid(g, 5, 2, 0.58, 0.44, mat(DARK), { x: 0.76, base: 0.48, z: z + 0.48, fill: 0.5 });
  block(g, 0.03, 0.18, 0.8, glass, -1.09, 0.78, z);
  block(g, 0.03, 0.18, 0.8, glass, -1.09, 0.53, z);
  // The hall between them, with timber fins.
  block(g, 0.76, 0.78, 0.9, glass, 0.08, 0.46, z);
  for (let i = 0; i < 8; i++) block(g, 0.03, 0.78, 0.05, wood, -0.24 + i * 0.092, 0.46, z + 0.46);
  const teeth = 7;
  const width = 1.14;
  const saw = new THREE.Shape();
  saw.moveTo(-width / 2, 0);
  for (let i = 0; i < teeth; i++) {
    const x = -width / 2 + (i * width) / teeth;
    saw.lineTo(x + width / teeth / 4, 0.16);
    saw.lineTo(x + width / teeth, 0.03);
  }
  saw.lineTo(width / 2, 0);
  saw.closePath();
  const roof = new THREE.ExtrudeGeometry(saw, { depth: 1.0, bevelEnabled: false });
  add(g, roof, wood, 0.0, 1.24, z - 0.48);
  // Steps and the grassy knoll outside.
  block(g, 0.5, 0.06, 0.22, mat(CONCRETE), 0.1, 0.1, 0.42);
  block(g, 0.4, 0.22, 0.03, mat(DARK), 0.08, 0.1, z + 0.45);
  const knoll = shrub(g, 0.3, "#aac57c", 0.74, 0.1, 0.42);
  knoll.scale.set(1.1, 0.4, 0.55);
  tree(g, 0.16, "#c9a24f", 0.82, 0.16, 0.42);
  return g;
}

/** Irving K. Barber Learning Centre: the old granite library between glass wings. */
export function barberCentre() {
  const g = new THREE.Group();
  const granite = mat("#cdc4b0");
  const trim = mat("#e6dfcd");
  const slate = mat("#5d7186");
  const z = -0.18;
  plinth(g, 2.2, 1.3);
  // Modern glass wings either side.
  for (const side of [-1, 1]) {
    block(g, 0.36, 0.92, 0.7, mat("#8fb4c6"), side * 0.9, 0.1, z - 0.06);
    for (let i = 0; i < 4; i++) block(g, 0.014, 0.92, 0.02, mat(WHITE), side * (0.76 + i * 0.1), 0.1, z + 0.3);
    for (const y of [0.4, 0.7]) block(g, 0.375, 0.014, 0.715, mat(WHITE), side * 0.9, y, z - 0.06);
    block(g, 0.4, 0.04, 0.74, mat(WHITE), side * 0.9, 1.02, z - 0.06);
  }
  // Granite shoulders with tall mullioned windows.
  for (const side of [-1, 1]) {
    block(g, 0.36, 0.95, 0.96, granite, side * 0.54, 0.1, z);
    block(g, 0.4, 0.05, 1.0, trim, side * 0.54, 1.05, z);
    for (const y of [0.24, 0.64]) {
      block(g, 0.22, 0.28, 0.03, trim, side * 0.54, y, z + 0.48);
      windowGrid(g, 3, 2, 0.2, 0.26, slate, { x: side * 0.54, base: y + 0.01, z: z + 0.49, fill: 0.78 });
    }
  }
  // The centre block rises to a stepped gable.
  block(g, 0.78, 1.2, 0.86, granite, 0, 0.1, z);
  block(g, 0.82, 0.05, 0.9, trim, 0, 1.3, z);
  block(g, 0.5, 0.1, 0.2, granite, 0, 1.35, z + 0.33);
  block(g, 0.28, 0.1, 0.2, granite, 0, 1.45, z + 0.33);
  block(g, 0.1, 0.08, 0.2, trim, 0, 1.55, z + 0.33);
  for (const x of [-0.36, 0.36]) block(g, 0.07, 0.16, 0.07, trim, x, 1.35, z + 0.39);
  // Great arched window, and two narrow ones beside it.
  for (const [x, w, h] of [[0, 0.24, 0.4], [-0.25, 0.1, 0.34], [0.25, 0.1, 0.34]]) {
    block(g, w, h, 0.03, slate, x, 0.72, z + 0.43);
    add(g, new THREE.CylinderGeometry(w / 2, w / 2, 0.03, 14), slate, x, 0.72 + h, z + 0.43).rotation.x = Math.PI / 2;
  }
  for (const x of [-0.04, 0.04]) block(g, 0.012, 0.46, 0.02, trim, x, 0.72, z + 0.45);
  // Porch: a stone arch round wooden doors, at the top of the steps.
  block(g, 0.4, 0.42, 0.12, trim, 0, 0.1, z + 0.46);
  block(g, 0.22, 0.24, 0.03, mat(TIMBER), 0, 0.14, z + 0.53);
  add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14), mat(TIMBER), 0, 0.38, z + 0.53).rotation.x = Math.PI / 2;
  block(g, 0.5, 0.05, 0.3, mat(CONCRETE), 0, 0.1, z + 0.64);
  // Clipped cypresses and autumn shrubs in front.
  for (const x of [-0.34, 0.34]) add(g, new THREE.ConeGeometry(0.06, 0.34, 7), mat(LEAF), x, 0.27, 0.48);
  for (const [x, color] of [[-0.62, LEAF], [-0.82, "#c9a24f"], [0.6, "#b5653f"], [0.82, LEAF]] as const) {
    shrub(g, 0.11, color, x, 0.17, 0.46);
  }
  return g;
}
