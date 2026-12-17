import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { stations } from "@/data/stations";
import { createTrees, Sky } from "./scenery";
import { createAtmosphere, createStars } from "./sky";
import { buildStops, layoutStops, stationFlatten, type Stop } from "./stops";
import { createTerrain } from "./terrain";
import { Railway } from "./track";
import { Train } from "./train";

export type SceneOptions = {
  reducedMotion: boolean;
};

const SUN_DIR = new THREE.Vector3(-0.6, 0.7, 0.55).normalize();

/**
 * Owns the WebGL renderer, camera and everything on the planet. React only
 * creates it, forwards size changes and disposes it.
 */
export class PlanetScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1000);
  readonly controls: OrbitControls;
  /** Everything that sits on the planet and turns with it. */
  readonly world = new THREE.Group();

  readonly railway = new Railway();
  readonly train: Train;
  readonly stops: Stop[];

  private readonly timer = new THREE.Timer();
  private readonly stars: THREE.Points;
  private readonly sky: Sky;
  private readonly reducedMotion: boolean;
  private frame = 0;

  constructor(canvas: HTMLCanvasElement, { reducedMotion }: SceneOptions) {
    this.reducedMotion = reducedMotion;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.camera.position.set(0, 6, 36);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minDistance = 18;
    this.controls.maxDistance = 55;
    this.controls.autoRotate = !reducedMotion;
    this.controls.autoRotateSpeed = 0.35;

    this.addLights();

    const layout = layoutStops(this.railway, stations.length);
    const nearStation = stationFlatten(layout.map((l) => l.padDir));
    const flatten = (dir: THREE.Vector3) =>
      Math.max(this.railway.flattenAt(dir), nearStation(dir));

    const terrain = createTerrain({ flatten });
    this.world.add(terrain.mesh);
    this.world.add(this.railway.buildMesh());

    this.stops = buildStops(this.railway, stations, layout);
    for (const stop of this.stops) this.world.add(stop.group);

    this.world.add(createTrees(terrain, (dir) => flatten(dir) > 0.01));
    this.sky = new Sky();
    this.world.add(this.sky.group);

    this.train = new Train(this.railway);
    this.train.u = this.stops[0].u;
    this.world.add(this.train.group);
    this.scene.add(this.world);

    this.scene.add(createAtmosphere(SUN_DIR));
    this.stars = createStars();
    this.scene.add(this.stars);

    this.timer.connect(document);
  }

  private addLights() {
    this.scene.add(new THREE.HemisphereLight("#ffe1bf", "#3b2552", 1.35));

    const sun = new THREE.DirectionalLight("#ffe6c4", 2.4);
    sun.position.copy(SUN_DIR).multiplyScalar(40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = sun.shadow.camera;
    s.left = s.bottom = -14;
    s.right = s.top = 14;
    s.near = 10;
    s.far = 80;
    sun.shadow.bias = -0.0008;
    this.scene.add(sun);

    // A pink back light so the dark side keeps a glowing edge.
    const rim = new THREE.DirectionalLight("#ff7fb0", 1.1);
    rim.position.set(30, -6, -30);
    this.scene.add(rim);
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / height;
    // Pull back on narrow screens so the whole planet stays in view.
    this.camera.fov = width < height ? 52 : 38;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  start() {
    const loop = (time: number) => {
      this.frame = requestAnimationFrame(loop);
      this.timer.update(time);
      this.tick(this.timer.getDelta());
    };
    this.frame = requestAnimationFrame(loop);
  }

  private tick(dt: number) {
    if (!this.reducedMotion) {
      this.stars.rotation.y += dt * 0.004;
      this.sky.update(dt);
    }
    // Idle: the train potters round the loop on its own.
    const speed = this.reducedMotion ? 0 : 0.012;
    this.train.u = (this.train.u + dt * speed) % 1;
    this.train.update(dt, speed);
    this.controls.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.timer.dispose();
    this.controls.dispose();
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const material = mesh.material as THREE.Material | THREE.Material[];
      if (Array.isArray(material)) material.forEach((m) => m.dispose());
      else material?.dispose();
    });
    this.renderer.dispose();
  }
}
