import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { SightId } from "@/data/sights";
import { stations, type StationBuilding } from "@/data/stations";
import { createBridge } from "./bridge";
import { inletAt, PEAKS } from "./geography";
import { Rain } from "./rain";
import { createTrees, Sky } from "./scenery";
import { Sights } from "./sights";
import { createAtmosphere } from "./sky";
import { buildStops, cherryAvenues, inFrontOfStops, layoutStops, stationFlatten, type Stop } from "./stops";
import { createTerrain, PLANET_RADIUS } from "./terrain";
import { Bus, TURN_SECONDS } from "./bus";
import { Road, type Frame } from "./road";

export type SceneOptions = {
  reducedMotion: boolean;
};

export type SceneMode = "orbit" | "ride";
/** Where the page's details panel covers the scene, so the camera can frame around it. */
export type PanelSide = "right" | "bottom";

type Trip = {
  from: number;
  delta: number;
  /** Seconds since the bus set off. */
  t: number;
  duration: number;
  /** Seconds spent speeding up, and again slowing down. */
  ramp: number;
  index: number;
};

const ORBIT_DISTANCE = 36;
/** Seconds to ride from one stop to the next. */
const HOP_SECONDS = 3.5;
/** No trip takes longer than this: far stops get a faster cruise instead. */
const MAX_TRIP_SECONDS = 8;
const MIN_TRIP_SECONDS = 1.5;
const MAX_RAMP_SECONDS = 1.6;
/** How fast the bus potters round on its own while the planet spins, in metres per second. */
const IDLE_SPEED = 0.85;
/** Metres either side of the bus the ride camera averages its heading over. */
const CAMERA_HEADING_SPAN = 4;
/** The middle of a whole stop, in metres along the road from its shelter. */
const STOP_CENTRE = -0.85;
/** How quickly the ride camera eases toward where it should be, per second. */
const CAMERA_RATE = 2.6;
/** Seconds ahead of the bus the camera aims, to make up for easing behind it. */
const CAMERA_LEAD = 0.3;

/**
 * Fraction of a trip covered after t of duration seconds: a smooth speed-up
 * over ramp seconds, a steady cruise, then a smooth slow-down. Short trips
 * are all speed-up and slow-down.
 */
function tripProgress(t: number, duration: number, ramp: number) {
  const area = duration - ramp;
  // Distance covered while speeding up for x seconds (speed rises as 1 - cos).
  const rampArea = (x: number) =>
    x / 2 - (ramp / (2 * Math.PI)) * Math.sin((Math.PI * x) / ramp);
  let covered: number;
  if (t <= ramp) covered = rampArea(t);
  else if (t < duration - ramp) covered = ramp / 2 + (t - ramp);
  else covered = area - rampArea(Math.max(0, duration - t));
  return Math.min(1, covered / area);
}

/** Seconds for the weather to change. */
const WEATHER_SECONDS = 1.6;
/** Sunshine and skylight, fair and in the rain. */
const SUN = { fair: 2.3, rain: 0.75 };
const SKYLIGHT = { fair: 1.7, rain: 1.55 };
/** Seconds the view trembles after the gun goes off. */
const SHAKE_SECONDS = 0.6;

const SUN_DIR = new THREE.Vector3(-0.6, 0.7, 0.55).normalize();

const stopOf = (building: StationBuilding) => stations.findIndex((s) => s.building === building);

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

  readonly road = new Road();
  readonly bus: Bus;
  readonly stops: Stop[];

  private readonly timer = new THREE.Timer();
  private readonly sky: Sky;
  private readonly sights: Sights;
  private readonly rain = new Rain();
  private readonly sun = new THREE.DirectionalLight("#fff4e0", SUN.fair);
  private readonly skylight = new THREE.HemisphereLight("#e6f3ff", "#dccaa5", SKYLIGHT.fair);
  private readonly haze = createAtmosphere(SUN_DIR);
  private raining = false;
  /** 0 is fair, 1 is raining; eases between them. */
  private wetness = 0;
  private shake = 0;
  /** The part of the planet that hides what is behind it from taps. */
  private readonly globe = new THREE.Sphere(new THREE.Vector3(), PLANET_RADIUS - 0.25);
  private readonly reducedMotion: boolean;
  private frame = 0;
  private labels: (HTMLElement | null)[] = [];
  private readonly raycaster = new THREE.Raycaster();
  private pointerDown: { x: number; y: number } | null = null;
  private readonly tmp = new THREE.Vector3();
  private readonly toCamera = new THREE.Vector3();

  private mode: SceneMode = "orbit";
  private panel: PanelSide = "right";
  private trip: Trip | null = null;
  private current = -1;
  /** The bus's speed along the road's direction, in metres per second. */
  private velocity = 0;
  /** Seconds left of the glide back out to orbit. */
  private returning = 0;
  private readonly look = new THREE.Vector3();
  private readonly goalPos = new THREE.Vector3();
  private readonly goalLook = new THREE.Vector3();
  private readonly goalUp = new THREE.Vector3();
  private readonly roadFrame: Frame;

  /** Called when someone clicks a stop's building. */
  onSelect?: (index: number) => void;
  /** Called when the bus pulls in at a stop. */
  onArrive?: (index: number) => void;
  /** Called when someone taps one of the sights, or the gun fires at nine. */
  onSight?: (id: SightId) => void;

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
    // Neutral keeps the paper colours true instead of washing them toward orange.
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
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

    const layout = layoutStops(this.road, stations.length);
    const nearStation = stationFlatten(layout.map((l) => l.padDir));
    const flatten = (dir: THREE.Vector3) =>
      Math.max(this.road.flattenAt(dir), nearStation(dir));

    const dig = inletAt(this.road);
    const terrain = createTerrain({ flatten, dig, peaks: PEAKS });
    this.world.add(terrain.mesh);
    this.world.add(this.road.buildMesh());
    this.world.add(createBridge(this.road));

    this.stops = buildStops(this.road, stations, layout);
    for (const stop of this.stops) this.world.add(stop.group);

    const hidesStop = inFrontOfStops(this.road, this.stops);
    // The bridge is just after Science World.
    const cherries = cherryAvenues(this.road, this.stops, stopOf("scienceWorld"));
    this.world.add(
      createTrees(
        terrain,
        (dir) => flatten(dir) > 0.01 || dig(dir) > 0 || hidesStop(dir),
        cherries,
      ),
    );
    this.sky = new Sky();
    this.world.add(this.sky.group);

    const places = { lawn: this.stops[stopOf("clockTower")], shore: this.stops[stopOf("steamClock")] };
    this.sights = new Sights(this.road, places, terrain, reducedMotion);
    this.sights.onNine = () => this.seeSight("gun");
    this.world.add(this.sights.group);
    this.world.add(this.rain.mesh);

    this.roadFrame = this.road.frameAt(0);
    this.bus = new Bus(this.road);
    this.bus.u = this.stops[0].u;
    this.world.add(this.bus.group);

    // Open on the side of the planet with Home, seen from a little above.
    this.camera.position
      .copy(this.stops[0].anchor)
      .normalize()
      .add(new THREE.Vector3(0, 0.35, 0))
      .normalize()
      .multiplyScalar(ORBIT_DISTANCE);
    this.scene.add(this.world);

    this.scene.add(this.haze);

    this.timer.connect(document);

    canvas.addEventListener("pointerdown", this.handlePointerDown);
    canvas.addEventListener("pointerup", this.handlePointerUp);
    canvas.addEventListener("pointermove", this.handlePointerMove);
  }

  setMode(mode: SceneMode) {
    if (mode === this.mode) return;
    this.mode = mode;
    if (mode === "ride") {
      this.controls.enabled = false;
      this.controls.autoRotate = false;
      this.look.copy(this.controls.target);
      this.returning = 0;
    } else {
      this.trip = null;
      this.current = -1;
      this.returning = this.reducedMotion ? 0.001 : 1.8;
    }
  }

  setPanelSide(panel: PanelSide) {
    this.panel = panel;
  }

  /**
   * Send the bus to a stop by the shorter way round. One stop takes
   * HOP_SECONDS; longer trips cruise faster so none takes more than
   * MAX_TRIP_SECONDS.
   */
  goTo(index: number) {
    const stop = this.stops[index];
    if (!stop) return;
    if (this.trip?.index === index) return;
    const delta = Road.delta(this.bus.u, stop.u);
    const distance = Math.abs(delta) * this.road.length;
    if (this.reducedMotion || distance < 0.05) {
      this.bus.u = stop.u;
      this.trip = null;
      this.arrive(index);
      return;
    }
    const hop = this.road.length / this.stops.length;
    const duration = THREE.MathUtils.clamp(
      (distance / hop) * HOP_SECONDS,
      MIN_TRIP_SECONDS,
      MAX_TRIP_SECONDS,
    );
    this.trip = {
      from: this.bus.u,
      delta,
      t: 0,
      duration,
      ramp: Math.min(MAX_RAMP_SECONDS, duration / 2),
      index,
    };
    this.current = -1;
  }

  private arrive(index: number) {
    this.current = index;
    this.onArrive?.(index);
  }

  /** HTML elements to pin above each station, in station order. */
  setLabels(labels: (HTMLElement | null)[]) {
    this.labels = labels;
  }

  /** The stop or sight under the pointer, unless the planet is in the way. */
  private under(e: PointerEvent): { stop: number } | { sight: SightId } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = this.raycaster.intersectObjects(
      [...this.sights.targets, ...this.stops.map((s) => s.group)],
      true,
    )[0];
    if (!hit) return null;
    const ground = this.raycaster.ray.intersectSphere(this.globe, this.tmp);
    if (ground && ground.distanceTo(this.camera.position) < hit.distance) return null;
    let obj: THREE.Object3D | null = hit.object;
    while (obj) {
      if (obj.userData.sight !== undefined) return { sight: obj.userData.sight as SightId };
      if (obj.userData.stop !== undefined) return { stop: obj.userData.stop as number };
      obj = obj.parent;
    }
    return null;
  }

  private seeSight(id: SightId) {
    if (id === "gun" && !this.reducedMotion) this.shake = 1;
    this.onSight?.(id);
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDown = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent) => {
    const start = this.pointerDown;
    this.pointerDown = null;
    // Only a tap counts, not the end of a drag.
    if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) return;
    const found = this.under(e);
    if (!found) return;
    if ("stop" in found) this.onSelect?.(found.stop);
    else {
      this.sights.poke(found.sight);
      this.seeSight(found.sight);
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || this.pointerDown) return;
    this.renderer.domElement.style.cursor = this.under(e) ? "pointer" : "";
  };

  private updateLabels() {
    const canvas = this.renderer.domElement;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    for (const stop of this.stops) {
      const el = this.labels[stop.index];
      if (!el) continue;
      // Fade labels out as their station turns away round the planet.
      this.toCamera.copy(this.camera.position).sub(stop.anchor).normalize();
      const facing = this.tmp.copy(stop.anchor).normalize().dot(this.toCamera);
      const alpha = THREE.MathUtils.smoothstep(facing, 0.05, 0.3);
      this.tmp.copy(stop.anchor).project(this.camera);
      const shown = this.tmp.z < 1 ? alpha : 0;
      const x = (this.tmp.x * 0.5 + 0.5) * w;
      const y = (-this.tmp.y * 0.5 + 0.5) * h;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      el.style.opacity = shown.toFixed(2);
      el.style.visibility = shown > 0.02 ? "visible" : "hidden";
    }
  }

  private addLights() {
    // Bright, even daylight: a pale blue sky above and warm card-coloured bounce below.
    this.scene.add(this.skylight);

    const sun = this.sun;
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

    // Soft skylight from the far side so the shaded half isn't dark.
    const fill = new THREE.DirectionalLight("#d6e7ff", 0.7);
    fill.position.copy(SUN_DIR).multiplyScalar(-40);
    this.scene.add(fill);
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
    if (!this.reducedMotion) this.sky.update(dt);
    this.moveBus(dt);
    if (this.mode === "ride") this.followBus(dt);
    else if (this.returning > 0) this.returnToOrbit(dt);
    else this.controls.update(dt);
    // Riding, no cloud may drift between the camera and the bus.
    const riding = this.mode === "ride";
    this.changeWeather(dt);
    this.sights.update(dt);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt / SHAKE_SECONDS);
      this.camera.position.addScaledVector(this.camera.up, Math.sin(this.shake * 40) * 0.05 * this.shake);
    }
    this.sky.face(this.camera, riding ? this.camera.position.distanceTo(this.roadFrame.position) : 8);
    this.renderer.render(this.scene, this.camera);
    this.updateLabels();
  }

  /** Start or stop the rain. */
  setRain(raining: boolean) {
    this.raining = raining;
  }

  private changeWeather(dt: number) {
    const goal = this.raining ? 1 : 0;
    if (this.wetness !== goal) {
      const step = this.reducedMotion ? 1 : dt / WEATHER_SECONDS;
      this.wetness = THREE.MathUtils.clamp(this.wetness + (goal ? step : -step), 0, 1);
      this.sun.intensity = THREE.MathUtils.lerp(SUN.fair, SUN.rain, this.wetness);
      this.skylight.intensity = THREE.MathUtils.lerp(SKYLIGHT.fair, SKYLIGHT.rain, this.wetness);
      this.sky.overcast(this.wetness);
      this.haze.material.uniforms.uClear.value = 1 - 0.85 * this.wetness;
    }
    this.rain.update(this.reducedMotion ? 0 : dt, this.wetness);
  }

  private moveBus(dt: number) {
    let speed = 0;
    let pullingIn = false;
    if (this.trip) {
      const trip = this.trip;
      trip.t = Math.min(trip.duration, trip.t + dt);
      const before = this.bus.u;
      const progress = tripProgress(trip.t, trip.duration, trip.ramp);
      this.bus.u = (trip.from + trip.delta * progress + 1) % 1;
      speed = Road.delta(before, this.bus.u) / Math.max(dt, 1e-3);
      // Coming back along the route, swing round just before the stop.
      pullingIn = trip.duration - trip.t < TURN_SECONDS + 0.1;
      if (trip.t >= trip.duration) {
        this.trip = null;
        this.arrive(trip.index);
      }
    } else if (this.mode === "orbit" && !this.reducedMotion) {
      // Idle: the bus potters round the loop on its own.
      speed = IDLE_SPEED / this.road.length;
      this.bus.u = (this.bus.u + dt * speed) % 1;
    }
    this.velocity = speed * this.road.length;
    this.bus.update(dt, speed, pullingIn);
  }

  /** Ease the camera toward its goal without cutting through the planet. */
  private glide(dt: number, rate: number) {
    const k = 1 - Math.exp(-dt * rate);
    const cam = this.camera.position;
    const r = THREE.MathUtils.lerp(cam.length(), this.goalPos.length(), k);
    const from = this.tmp.copy(cam).normalize();
    const to = this.toCamera.copy(this.goalPos).normalize();
    if (from.dot(to) < -0.95) {
      // Nearly opposite: step sideways first so the path goes round.
      to.add(new THREE.Vector3(0, 1, 0).cross(from).normalize());
    }
    from.lerp(to, k).normalize();
    cam.copy(from).multiplyScalar(Math.max(r, 12.5));
    this.look.lerp(this.goalLook, k);
    this.camera.up.lerp(this.goalUp, k).normalize();
    this.camera.lookAt(this.look);
  }

  private followBus(dt: number) {
    // Follow the line's general heading, not every twist of the meander.
    // Parked, frame the whole stop: building, shelter and bus.
    const stop = this.current >= 0 ? this.stops[this.current] : null;
    const f = this.road.smoothFrameAt(
      stop ? stop.viewU : this.bus.u,
      CAMERA_HEADING_SPAN,
      this.roadFrame,
    );
    const narrow = this.panel === "bottom";
    const height = narrow ? (stop ? 8.9 : 6.5) : stop ? 4.9 : 4.6;
    const away = narrow ? (stop ? 13.2 : 9.5) : stop ? 8.8 : 7.6;
    // Parked, the stop stretches from the bus behind to the building ahead.
    // Narrow screens favour the building, letting the back of the bus go first.
    const centre = stop ? STOP_CENTRE + (narrow ? 0.75 : 0) : 0;
    const lead = this.reducedMotion ? 0 : this.velocity * CAMERA_LEAD;
    this.goalPos
      .copy(f.position)
      .addScaledVector(f.up, height)
      .addScaledVector(f.side, -away)
      .addScaledVector(f.forward, stop ? centre + (narrow ? 0 : 1) : lead - 2.2);

    this.goalLook
      .copy(f.position)
      .addScaledVector(f.up, 0.8)
      .addScaledVector(f.forward, centre + lead);
    if (stop && !narrow) this.goalLook.addScaledVector(f.side, 0.8);
    // Shift the subject away from the panel: left of it, or above it.
    if (narrow) this.goalLook.addScaledVector(f.up, stop ? -4.1 : -2.2);
    else this.goalLook.addScaledVector(f.forward, stop ? 1.7 : 0.8);

    this.goalUp.copy(f.up);
    this.glide(dt, this.reducedMotion ? 60 : CAMERA_RATE);
  }

  private returnToOrbit(dt: number) {
    this.goalPos
      .copy(this.camera.position)
      .normalize()
      .multiplyScalar(ORBIT_DISTANCE);
    this.goalLook.set(0, 0, 0);
    this.goalUp.set(0, 1, 0);
    this.glide(dt, this.reducedMotion ? 60 : 2.4);
    this.returning -= dt;
    if (this.returning <= 0) {
      this.camera.up.set(0, 1, 0);
      this.controls.target.set(0, 0, 0);
      this.controls.enabled = true;
      this.controls.autoRotate = !this.reducedMotion;
      this.controls.update();
    }
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener("pointerdown", this.handlePointerDown);
    canvas.removeEventListener("pointerup", this.handlePointerUp);
    canvas.removeEventListener("pointermove", this.handlePointerMove);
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
