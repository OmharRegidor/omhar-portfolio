import * as THREE from "three";
import type { EventConfig } from "./events/config";
import { damp, disposeTree, glowSprite, mesh, std } from "./kit";
import { Keyboard } from "./props/keyboard";
import { cables, deskTop, lamp, laptop, mouse, mug, oldLaptop, phone, windowWall } from "./props/objects";

/** Put the address of a GLB file here and it replaces the model built in code. Same size, same spot. */
export const MODELS: Partial<Record<"laptop" | "oldLaptop" | "phone" | "mouse" | "mug" | "lamp", string>> = {};

interface Sky { h: number; top: string; low: string; ridge: string; sun: [number, number, number]; sunColor: string; stars: number; light: string; power: number; fill: number; lamp: number }
const SKY: Sky[] = [
  { h: 0, top: "#050914", low: "#16203a", ridge: "#04060b", sun: [0.7, 0.8, 0.5], sunColor: "#cfdcff", stars: 1, light: "#7f9bd8", power: 0.55, fill: 0.2, lamp: 1 },
  { h: 4.8, top: "#070c1c", low: "#28304d", ridge: "#05070d", sun: [0.4, 0.5, 0.2], sunColor: "#cfdcff", stars: 0.8, light: "#7f9bd8", power: 0.5, fill: 0.2, lamp: 1 },
  { h: 6.1, top: "#37517f", low: "#f2a27a", ridge: "#241d2a", sun: [0.3, 0.3, 1], sunColor: "#ffd2a0", stars: 0, light: "#ffb48a", power: 1.3, fill: 0.34, lamp: 0.75 },
  { h: 9, top: "#4d86bd", low: "#cfe0e4", ridge: "#34504d", sun: [0.35, 0.8, 0.8], sunColor: "#fff2d8", stars: 0, light: "#fff0d8", power: 2.1, fill: 0.55, lamp: 0.4 },
  { h: 13, top: "#3f82c4", low: "#c2dcea", ridge: "#3a5a4c", sun: [0.5, 1.2, 0.8], sunColor: "#ffffff", stars: 0, light: "#fff8ec", power: 2.3, fill: 0.62, lamp: 0.35 },
  { h: 16.4, top: "#4a78ac", low: "#f0d3a6", ridge: "#3a4338", sun: [0.62, 0.62, 1], sunColor: "#ffe2ae", stars: 0, light: "#ffd9a0", power: 2, fill: 0.5, lamp: 0.55 },
  { h: 17.6, top: "#3a4a7c", low: "#ff9a5e", ridge: "#241c28", sun: [0.68, 0.3, 1.1], sunColor: "#ffb070", stars: 0, light: "#ff9f62", power: 1.6, fill: 0.36, lamp: 0.85 },
  { h: 18.7, top: "#131a38", low: "#6d4a66", ridge: "#0c0c16", sun: [0.7, 0.1, 0.5], sunColor: "#ff9d86", stars: 0.45, light: "#8f8fd0", power: 0.8, fill: 0.25, lamp: 1 },
  { h: 20, top: "#060a17", low: "#1a2542", ridge: "#04060c", sun: [0.6, 0.7, 0.35], sunColor: "#cfdcff", stars: 1, light: "#7f9bd8", power: 0.55, fill: 0.2, lamp: 1 },
  { h: 24, top: "#050914", low: "#16203a", ridge: "#04060b", sun: [0.7, 0.8, 0.5], sunColor: "#cfdcff", stars: 1, light: "#7f9bd8", power: 0.55, fill: 0.2, lamp: 1 },
];

const A = new THREE.Color(), B = new THREE.Color();
const mix = (a: string, b: string, k: number) => A.set(a).lerp(B.set(b), k).clone();

export function skyAt(hour: number) {
  const i = Math.max(1, SKY.findIndex((s) => s.h >= hour)), a = SKY[i - 1]!, b = SKY[i]!, k = (hour - a.h) / (b.h - a.h || 1);
  const n = (x: number, y: number) => x + (y - x) * k;
  return {
    top: mix(a.top, b.top, k), low: mix(a.low, b.low, k), ridge: mix(a.ridge, b.ridge, k), sunColor: mix(a.sunColor, b.sunColor, k), light: mix(a.light, b.light, k),
    sun: new THREE.Vector3(n(a.sun[0], b.sun[0]), n(a.sun[1], b.sun[1]), n(a.sun[2], b.sun[2])),
    stars: n(a.stars, b.stars), power: n(a.power, b.power), fill: n(a.fill, b.fill), lamp: n(a.lamp, b.lamp),
  };
}

export class World {
  readonly scene = new THREE.Scene();
  readonly desk = new THREE.Group();
  /** Everything on the desk except the keyboard, so the keyboard can stand alone in the stack scene. */
  readonly rest = new THREE.Group();
  readonly keyboard: Keyboard;
  readonly laptop = laptop();
  readonly old = oldLaptop();
  readonly phone = phone();
  readonly lamp = lamp();
  readonly window = windowWall();
  readonly key = new THREE.SpotLight("#ffc48a", 60, 14, 0.82, 0.75, 1.5);
  readonly day = new THREE.DirectionalLight("#fff", 1);
  readonly hemi = new THREE.HemisphereLight("#cfd8e6", "#2a1d14", 0.3);
  readonly screenLight = new THREE.PointLight("#ffe9d2", 2, 5, 1.8);
  readonly studio = new THREE.DirectionalLight("#fff3e4", 0);
  readonly studioRim = new THREE.DirectionalLight("#9fb2d8", 0);
  /** The one light an event may use. It is always in the scene, because adding a light makes every material rebuild. */
  readonly accent = new THREE.PointLight("#fff", 0, 9, 1.6);
  /** Daylight that has bounced around the room and comes back from behind the camera. */
  readonly bounce = new THREE.DirectionalLight("#fff", 0);
  signal = new THREE.Color("#FF5B45");
  /** Set by events: 1 is normal, 0 is dark. */
  dim = 1;
  flicker = 1;
  bloom = 0.28;
  /** 0 on the desk, 1 in the studio scenes away from it. */
  studioMix = 0;
  private now = skyAt(20);
  private goal = skyAt(20);
  private config: EventConfig | null = null;
  private lampColour = new THREE.Color("#FFC48A");
  private lampPower = 1; private ambient = 1; private bloomGoal = 0.28;
  private signalGoal = new THREE.Color("#FF5B45");

  constructor(private renderer: THREE.WebGLRenderer, readonly small: boolean) {
    this.scene.background = new THREE.Color("#0D0D0D");
    this.keyboard = new Keyboard(small);
    const { rest, desk } = this;
    const place = (o: THREE.Object3D, x: number, y: number, z: number, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; rest.add(o); return o; };
    rest.add(deskTop());
    place(this.laptop.group, 1.25, 0, -0.75, -0.05);
    this.laptop.lid.rotation.x = -1.9;
    place(this.phone.group, -1.35, 0, 1.0, 0.3);
    place(mouse().group, 3.68, 0.02, 1.5, -0.08);
    this.window.group.position.set(2.5, 3.9, -4.1); rest.add(this.window.group);
    place(this.lamp.group, -2.45, 0, -1.9, 0);
    if (!small) { place(this.old.group, 6.1, 0, -0.75, -0.42); place(mug().group, 3.5, 0, -0.45, 0.6); } else place(mug().group, 3.4, 0, -0.5, 0.6);
    rest.add(cables());
    this.keyboard.group.position.set(1.45, 0.02, 1.55);
    desk.add(rest, this.keyboard.group);
    this.scene.add(desk);

    const h = new THREE.Vector3(); this.lamp.head.getWorldPosition(h);
    this.key.position.copy(h).add(new THREE.Vector3(0.05, -0.2, 0.1)); this.key.target.position.set(1.1, 0, 0.9);
    this.key.castShadow = true; this.key.shadow.mapSize.setScalar(small ? 1024 : 2048); this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02; this.key.shadow.radius = 5; this.key.shadow.camera.near = 0.6;
    this.day.position.set(6.4, 7.2, -6.2); this.day.target.position.set(0.6, 0, 1.4);
    this.screenLight.position.set(1.25, 1.0, 0.1);
    this.bounce.position.set(-3, 5, 9); this.studio.position.set(4, 7, 6); this.studioRim.position.set(-6, 3, -5);
    this.scene.add(this.key, this.key.target, this.day, this.day.target, this.hemi, this.accent, this.bounce, this.screenLight, this.studio, this.studioRim, this.studio.target, this.studioRim.target);
    this.makeReflections();
    this.swapModels();
  }

  /** A small room of light panels. It is only ever seen as reflections in the metal. */
  private makeReflections() {
    const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(this.renderer);
    s.background = new THREE.Color("#0a0908");
    const strip = (w: number, h: number, x: number, y: number, z: number, c: string, p: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(p), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    strip(6, 1.4, -5, 6, 1, "#ffd9b0", 7); strip(5, 4, 4, 4, -7, "#b8c8e6", 2.6); strip(9, 0.7, 0, 7, 5, "#fff1e0", 4); strip(1, 6, 8, 2, 3, "#ffe4c8", 1.8); strip(20, 20, 0, -6, 0, "#2a1a10", 0.7);
    this.scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose(); disposeTree(s);
  }

  private swapModels() {
    const spots = { laptop: this.laptop.group, oldLaptop: this.old.group, phone: this.phone.group, lamp: this.lamp.group } as Record<string, THREE.Group>;
    for (const [name, url] of Object.entries(MODELS)) {
      const spot = spots[name]; if (!spot || !url) continue;
      void import("three/examples/jsm/loaders/GLTFLoader.js").then(({ GLTFLoader }) => new GLTFLoader().loadAsync(url)).then((g) => { spot.children.forEach((c) => { c.visible = false; }); spot.add(g.scene); }).catch(() => undefined);
    }
  }

  setEvent(config: EventConfig, hour: number, instant = false) {
    this.config = config;
    this.goal = skyAt(config.light.hour ?? hour);
    this.signalGoal.set(config.palette.signal); this.lampColour.set(config.light.lamp);
    this.lampPower = config.light.lampPower; this.ambient = config.light.ambient; this.bloomGoal = config.light.bloom;
    if (instant) this.update(100, 0);
  }
  setHour(hour: number) { if (this.config && this.config.light.hour === undefined) this.goal = skyAt(hour); }

  update(dt: number, t: number) {
    const k = 1 - Math.exp(-2.6 * dt), n = this.now, g = this.goal, u = this.window.uniforms;
    for (const c of ["top", "low", "ridge", "sunColor", "light"] as const) n[c].lerp(g[c], k);
    n.sun.lerp(g.sun, k); for (const c of ["stars", "power", "fill", "lamp"] as const) n[c] = damp(n[c], g[c], 2.6, dt);
    this.signal.lerp(this.signalGoal, k); this.bloom = damp(this.bloom, this.bloomGoal, 2.6, dt);
    u.top.value.copy(n.top); u.low.value.copy(n.low); u.ridge.value.copy(n.ridge); u.sun.value.copy(n.sun); u.sunColor.value.copy(n.sunColor); u.stars.value = n.stars; u.t.value = t;
    const desk = 1 - this.studioMix, d = this.dim, lampNow = n.lamp * this.lampPower * this.flicker * d;
    this.key.color.lerp(this.lampColour, k); this.key.intensity = 74 * lampNow * desk;
    this.lamp.bulb.color.copy(this.lampColour).multiplyScalar(0.4 + 2.2 * lampNow); this.lamp.inside.emissiveIntensity = 0.65 * lampNow; this.lamp.halo.opacity = 0.3 * lampNow;
    this.day.color.copy(n.light); this.day.intensity = n.power * desk * (0.4 + 0.6 * d);
    this.hemi.intensity = n.fill * this.ambient * desk * (0.4 + 0.6 * d) + this.studioMix * 0.7;
    this.bounce.color.copy(n.light); this.bounce.intensity = n.fill * n.fill * 5 * this.ambient * desk * (0.3 + 0.7 * d);
    this.screenLight.intensity = 2.4 * desk;
    this.studio.intensity = 3.4 * this.studioMix; this.studioRim.intensity = 3.6 * this.studioMix;
    this.scene.environmentIntensity = (0.2 + n.fill * 0.55) * desk * (0.45 + 0.55 * d) + this.studioMix * 1.25;
  }

  /** A line of soft light in the signal colour, used by several props. */
  halo(size: number, opacity = 0.5) { return glowSprite(this.signal, size, opacity); }
  box(w: number, h: number, d: number, colour: string) { return mesh(new THREE.BoxGeometry(w, h, d), std(colour)); }
}
