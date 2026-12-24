import { buttonFor, CLEAR, sessionAt, START } from "./session";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { EventConfig } from "./events/config";
import { manilaHour } from "./events/dates";
import { clamp01, damp, disposeTree, glow, glowSprite, mesh, ramp, slab } from "./kit";
import { Machine } from "./machine";
import { CALM, FAST, Pace, sharpness } from "./pace";
import { buildStory, CUTS, GALLERY_X, MARKS, zoneAt, type Zone } from "./story";
import type { EventSet, Hotspot } from "./types";
import { World } from "./world";

gsap.registerPlugin(ScrollTrigger);
/** The hour in Batangas, or ?hour=18.5 to preview another time of day. */
const hourNow = () => { const h = new URLSearchParams(location.search).get("hour"); return h !== null && Number(h) >= 0 && Number(h) < 24 ? Number(h) : manilaHour(new Date()); };

interface Guest { set: EventSet; config: EventConfig; age: number; leaving: boolean; scales: number[] }

export interface StageHooks { say: (text: string) => void; onEvent: (set: EventSet | null, config: EventConfig) => void; onTime: (t: number, zone: Zone) => void; onFail: () => void }

export class Stage {
  readonly world: World;
  private renderer: THREE.WebGLRenderer; private camera = new THREE.PerspectiveCamera(34, 1, 0.05, 120);
  private composer: EffectComposer | null = null; private bloom: UnrealBloomPass | null = null;
  private machine: Machine; private gallery = new THREE.Group(); private courier = new THREE.Group(); private courierMat = glow("#ff5b45", 2.2); private courierHalo = glowSprite("#ff5b45", 1.1, 0.6);
  private story: ReturnType<typeof buildStory>;
  private guests: Guest[] = []; private wanted = 0;
  private marks: { y: number; t: number }[] = []; private goal = 0; private time = 0;
  private pointer = new THREE.Vector2(); private look = new THREE.Vector2();
  private last = performance.now(); private elapsed = 0; private typedAt = -1; private coding = START; private frame = 0; private slow = 0; private samples: number[] = []; private onScreen = true; private tier: number;
  private spots = new Map<string, { b: HTMLButtonElement; h: Hotspot }>(); private zone: Zone = "desk"; private v = new THREE.Vector3(); private veil = -1; private minute = -1;
  private tall: boolean; private w = 1; private h = 1; private dead = false;
  private menu = false; private peek: number | null = null; private hop: number | null = null; private dip = 0; private back = 0;
  private pace = new Pace(); private rate = FAST; private awake = 0; private settled = 0; private lit = "";
  fps = 0; /** Pictures drawn so far. */ drawn = 0;
  /** Used when taking stills: puts the subject in the middle instead of beside the text. */
  centre = false;

  constructor(private canvas: HTMLCanvasElement, private layer: HTMLElement, private hooks: StageHooks) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap; this.renderer.shadowMap.autoUpdate = false;
    this.tall = innerWidth / innerHeight < 0.95;
    const small = innerWidth < 820, gl = this.renderer.getContext(), info = gl.getExtension("WEBGL_debug_renderer_info"), gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    const force = new URLSearchParams(location.search).get("quality");
    this.tier = force ? Number(force) : small || /HD Graphics|UHD Graphics|SwiftShader|Mali-[GT][0-7]|Adreno \(TM\) [3-5]/i.test(gpu) ? 1 : 2;
    this.world = new World(this.renderer, small);
    this.machine = new Machine(this.world); this.buildGallery();
    this.courier.add(mesh(slab(0.13, 0.13, 0.13, 0.03, 0.02), this.courierMat, [0, -0.065, 0], false), this.courierHalo);
    this.world.scene.add(this.machine.group, this.gallery, this.courier);
    this.story = buildStory(this.tall);
    this.resize(); this.measure();
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: () => this.aim(), onRefresh: () => { this.measure(); this.aim(); } });
    addEventListener("resize", this.onResize); addEventListener("pointermove", this.onPointer, { passive: true });
    document.addEventListener("keydown", this.onKey); document.addEventListener("keyup", this.onKey);
    for (const kind of ["pointerdown", "keydown"]) document.addEventListener(kind, () => this.wake(4000), { passive: true });
    const io = new IntersectionObserver((es) => { es.forEach((e) => (e.target as HTMLElement).toggleAttribute("data-near", e.isIntersecting)); this.onScreen = !!document.querySelector("[data-scene][data-near]"); this.last = performance.now(); });
    document.querySelectorAll("[data-scene]").forEach((s) => io.observe(s));
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.stop(); hooks.onFail(); });
    this.aim(); this.time = this.goal;
  }

  /** The site menu. While it is open the room stays on screen, and the camera looks at the place a link leads to. */
  visit(open: boolean, t: number | null) {
    this.wake(1500);
    const from = this.hop ?? this.time; this.menu = open;
    if (!open) { this.peek = null; this.aim(); } else this.peek = t ?? (this.onScreen ? null : 16);
    const to = this.peek ?? this.goal; this.hop = zoneAt(to) === zoneAt(from) && Math.abs(to - from) < 1.6 ? null : to;
  }

  start(config: EventConfig) { this.world.setEvent(config, hourNow(), true); void this.setEvent(config, true); this.renderer.setAnimationLoop((now) => this.turn(now)); setTimeout(() => this.warm(), 800); }
  stop() { this.dead = true; this.renderer.setAnimationLoop(null); }

  /** Full speed for this many milliseconds. */
  private wake(ms: number) { this.awake = Math.max(this.awake, performance.now() + ms); }

  /** Decides whether this refresh of the screen needs a new picture. */
  private turn(now: number) {
    if (document.hidden || (!this.onScreen && !this.menu)) return;
    const moving = this.hop !== null || this.dip > 0 || Math.abs((this.peek ?? this.goal) - this.time) > 0.002 || performance.now() < this.awake, rate = moving ? FAST : CALM;
    if (rate !== this.rate) { this.rate = rate; this.samples = []; }
    if (!this.pace.due(now, rate)) return;
    this.settled = moving || !this.calm() ? 0 : this.settled + 1;
    // Nothing here moves by itself, so after three seconds the last picture simply stays.
    if (this.settled > CALM * 3) { this.last = performance.now(); return; }
    this.tick();
  }
  /** True in the places where nothing moves unless the visitor does something. */
  private calm() { return this.zone === "gallery" || (this.zone === "keys" && this.world.keyboard.wave < 0 && !this.guests.some((g) => g.leaving || g.set.hotspots?.some((h) => h.zone === "keys"))); }

  /** Only the lights that reach a place are switched on there. A light at zero still costs as much as a bright one. */
  private light(zone: Zone) {
    const w = this.world, desk = zone === "desk"; if (zone === this.lit) return; this.lit = zone;
    for (const l of [w.key, w.day, w.bounce, w.screenLight]) l.visible = desk;
    w.studio.visible = w.studioRim.visible = !desk; w.accent.visible = desk || zone === "keys"; w.keyboard.closeUp(zone === "keys");
  }
  /** Builds the materials of the other places early, so the first visit does not stutter. */
  private warm() {
    if (this.dead) return; const { scene, keyboard } = this.world, was = this.lit as Zone, target = this.renderer.getRenderTarget();
    // Materials are built differently for the glow pass, so it has to be in place while they are prepared.
    this.renderer.setRenderTarget(this.composer?.renderTarget1 ?? null);
    for (const [zone, part] of [["machine", this.machine.group], ["gallery", this.gallery], ["keys", keyboard.group]] as const) {
      if (zone === this.zone) continue; const seen = part.visible, home = part.parent!; this.light(zone); part.visible = true; home.remove(part);
      void this.renderer.compileAsync(part, this.camera, scene); home.add(part); part.visible = seen;
    }
    this.light(was); this.renderer.setRenderTarget(target);
  }

  /* events */
  async setEvent(config: EventConfig, first = false) {
    const turn = ++this.wanted, hour = hourNow(); this.wake(4000);
    this.guests.forEach((g) => { if (!g.leaving) { g.leaving = true; g.age = 0; } });
    this.clearSpots(); this.machine.setCarrier(null); this.world.dim = this.world.flicker = 1;
    this.world.setEvent(config, hour, first); this.world.keyboard.accent.set(config.palette.signal);
    if (!config.load) { this.hooks.onEvent(null, config); return; }
    const mod = await config.load(); if (turn !== this.wanted || this.dead) return;
    const set = mod.default({ world: this.world, config, say: this.hooks.say, small: innerWidth < 820 }), scales = set.group.children.map((c) => c.scale.x);
    // Build the new materials off to the side, so the change itself never stutters.
    if (!first) {
      const made = set.group.userData.carrier as THREE.Object3D | undefined;
      await Promise.all([set.group, made].map((o) => o && this.renderer.compileAsync(o, this.camera, this.world.scene)));
      if (turn !== this.wanted || this.dead) { set.dispose?.(); if (made) disposeTree(made); disposeTree(set.group); return; }
      set.group.children.forEach((c) => c.scale.setScalar(0.0001));
    } this.world.rest.add(set.group);
    this.guests.push({ set, config, age: first ? 9 : 0, leaving: false, scales });
    this.machine.setCarrier((set.group.userData.carrier as THREE.Object3D | undefined) ?? null);
    this.addSpots(set.hotspots ?? []); this.hooks.onEvent(set, config);
  }

  private moveGuests(dt: number, t: number, real: number) {
    this.world.accent.intensity = 0;
    for (const g of [...this.guests]) {
      g.age += real; const n = g.set.group.children.length;
      g.set.group.children.forEach((c, i) => {
        const wait = (i / n) * (g.leaving ? 0.25 : 0.75), k = clamp01((g.age - wait) / (g.leaving ? 0.45 : 0.8));
        const s = g.leaving ? 1 - k * k : k >= 1 ? 1 : 1 + 1.9 * Math.pow(k - 1, 3) + 0.9 * Math.pow(k - 1, 2);
        if (g.age < 2.4 || g.leaving) c.scale.setScalar(Math.max(0.0001, s * g.scales[i]!));
      });
      g.set.update?.({ dt, t, reduced: false });
      if (g.leaving && g.age > 0.75) { g.set.dispose?.(); const c = g.set.group.userData.carrier as THREE.Object3D | undefined; if (c) disposeTree(c); disposeTree(g.set.group); this.guests.splice(this.guests.indexOf(g), 1); }
    }
  }

  /* buttons over the 3D props */
  private addSpots(list: Hotspot[]) {
    for (const h of list) { const b = document.createElement("button"); b.type = "button"; b.className = "spot"; b.setAttribute("aria-label", h.label); b.title = h.label; b.innerHTML = "<i></i>"; b.addEventListener("click", h.press); b.hidden = true; this.layer.append(b); this.spots.set(h.id, { b, h }); }
  }
  private clearSpots() { this.spots.forEach(({ b }) => b.remove()); this.spots.clear(); }
  private text: DOMRect[] = [];
  /** Dots never sit on top of words or buttons. */
  private placeSpots() {
    if (this.frame % 10 === 0) { const e = document.querySelector(this.time < 1 ? "#top .copy" : "#stack .copy"); if (e) this.text = [...e.children].map((n) => n.getBoundingClientRect()).filter((n) => n.width > 2 && n.height > 2); }
    const deskOpen = this.time < 0.3;
    this.spots.forEach(({ b, h }) => {
      let show = h.zone === this.zone && h.visible() && (h.zone !== "desk" || deskOpen);
      if (show) { this.v.copy(h.at()).project(this.camera); show = this.v.z < 1 && Math.abs(this.v.x) < 0.96 && Math.abs(this.v.y) < 0.9; }
      const x = ((this.v.x + 1) / 2) * this.w, y = ((1 - this.v.y) / 2) * this.h;
      if (show && this.text.some((r) => y > r.top - 22 && y < r.bottom + 22 && x < r.left + Math.min(r.width, this.tall ? this.w : this.w * 0.42) + 10)) show = false;
      if (b.hidden === show) b.hidden = !show;
      if (show) b.style.transform = `translate(${x}px,${y}px)`;
    });
  }

  /* the five lead projects, as screens in the room */
  private buildGallery() {
    const frame = new THREE.MeshPhysicalMaterial({ color: "#1c1b1c", roughness: 0.34, metalness: 0.88, clearcoat: 0.2 });
    document.querySelectorAll<HTMLElement>("#featured [data-shot]").forEach((el, i) => {
      const g = new THREE.Group(), x = GALLERY_X(i), k = i % 2 ? -1 : 1; g.position.set(x, 0.1, 0); g.rotation.y = (this.tall ? -0.12 : -0.2) * k;
      const body = mesh(slab(5.1, 0.16, 3.32, 0.12, 0.025), frame); body.rotation.x = Math.PI / 2;
      const mat = new THREE.MeshBasicMaterial({ color: "#1a1817" }), pic = mesh(new THREE.PlaneGeometry(4.86, 3.04), mat, [0, 0, 0.165], false);
      const refl = new THREE.Mesh(new THREE.PlaneGeometry(4.86, 3.04), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: null } }, vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "uniform sampler2D map; varying vec2 v; void main(){ vec4 c=texture2D(map,vec2(v.x,1.-v.y)); gl_FragColor=vec4(c.rgb*.5,pow(v.y,3.)*.34); }" }));
      refl.position.set(0, -3.46, 0.1); refl.visible = false; g.add(body, pic, refl, mesh(slab(1.5, 0.05, 0.9, 0.1, 0.012), frame, [0, -1.84, 0]), mesh(slab(0.4, 0.3, 0.12, 0.03, 0.01), frame, [0, -1.84, -0.1]));
      el.dataset.at = String(i); g.userData = { src: el.dataset.shot, mat, refl, loaded: false }; this.gallery.add(g);
    });
  }
  private loadShots() {
    this.gallery.children.forEach((g, i) => { const u = g.userData as { src: string; mat: THREE.MeshBasicMaterial; refl: THREE.Mesh; loaded: boolean }; if (u.loaded || this.time < 6 || this.time < i + 6.4) return; u.loaded = true;
      new THREE.TextureLoader().load(u.src, (tex) => { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; u.mat.map = tex; u.mat.color.setScalar(0.94); u.mat.needsUpdate = true; ((u.refl.material as THREE.ShaderMaterial).uniforms.map as { value: unknown }).value = tex; u.refl.visible = true; this.wake(500); }); });
  }

  /* scroll */
  private measure() {
    const vh = this.h; this.marks = [];
    for (const [sel, edge, t] of MARKS) { const e = document.querySelector<HTMLElement>(sel); if (!e) continue; const r = e.getBoundingClientRect(), top = r.top + scrollY; this.marks.push({ y: edge === "top" ? top : top + Math.max(1, r.height - vh), t }); }
  }
  private aim() {
    const y = scrollY, m = this.marks; let t = m[m.length - 1]?.t ?? 0;
    for (let i = 1; i < m.length; i++) if (y < m[i]!.y) { const a = m[i - 1]!, b = m[i]!; t = a.t + (b.t - a.t) * clamp01((y - a.y) / Math.max(1, b.y - a.y)); break; }
    this.goal = t;
  }
  private onResize = () => { const tall = innerWidth / innerHeight < 0.95; this.resize(); if (tall !== this.tall) { this.tall = tall; this.story = buildStory(tall); } this.measure(); this.aim(); };
  private resize() {
    const box = this.canvas.parentElement!; this.w = box.clientWidth; this.h = box.clientHeight;
    const dpr = sharpness(devicePixelRatio, this.w, this.h, this.tier === 2 ? 1.5 : this.tier < 0 ? 1 : this.w < 820 ? 1.5 : 1.25); this.wake(500);
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(this.w, this.h, false); this.renderer.shadowMap.enabled = this.tier > 0; this.camera.aspect = this.w / this.h;
    if (this.tier === 2) {
      this.composer?.dispose(); const rt = new THREE.WebGLRenderTarget(this.w * dpr, this.h * dpr, { type: THREE.HalfFloatType, samples: 4 }); this.composer = new EffectComposer(this.renderer, rt);
      this.bloom = new UnrealBloomPass(new THREE.Vector2(this.w / 2, this.h / 2), 0.3, 0.55, 1.0); this.composer.addPass(new RenderPass(this.world.scene, this.camera)); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass()); this.composer.setPixelRatio(1); this.composer.setSize(this.w * dpr, this.h * dpr);
    } else { this.composer?.dispose(); this.composer = null; }
  }
  private onPointer = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; this.wake(900); this.pointer.set((e.clientX / this.w) * 2 - 1, (e.clientY / this.h) * 2 - 1); };
  /* a visitor who types also writes the code on the laptop, a few characters per press */
  private onKey = (e: KeyboardEvent) => { const el = e.target as HTMLElement; if (el.closest("input, textarea, select, [contenteditable]") || e.repeat) return; if (e.type === "keydown") { this.world.keyboard.press(e.code); this.coding += 0.16; } else this.world.keyboard.release(e.code); };
  tap(code: string) { this.world.keyboard.press(code); setTimeout(() => this.world.keyboard.release(code), 110); }

  /* one frame */
  private tick() {
    const now = performance.now(), raw = (now - this.last) / 1000, dt = Math.min(raw, 0.05), S = this.story.state;
    this.last = now; this.elapsed += dt; const t = this.elapsed; this.watch(raw);
    const goal = this.peek ?? this.goal;
    // A visit to another part of the room dips to dark, then glides in the last bit of the way.
    if (this.hop !== null) { this.dip = Math.min(1, this.dip + dt / 0.13); if (this.dip === 1) { this.time = this.peek === null ? this.hop : Math.max(0, this.hop - 0.3); this.hop = null; } }
    else { this.dip = Math.max(0, this.dip - dt / 0.3); this.time = Math.abs(goal - this.time) > 1.6 ? goal : damp(this.time, goal, this.menu ? 3.2 : 7, dt); }
    this.back = damp(this.back, this.menu ? 1 : 0, 5, dt);
    this.story.timeline.time(this.time);
    const zone = zoneAt(this.time), w = this.world; this.zone = zone;
    const studio = zone !== "desk"; w.studioMix = studio ? 1 : 0;
    w.desk.visible = zone === "desk" || zone === "keys"; w.rest.visible = zone === "desk"; this.machine.group.visible = zone === "machine"; this.gallery.visible = zone === "gallery";
    const arrived = zone !== this.lit; this.light(zone);
    const minute = Math.floor(Date.now() / 30000); if (minute !== this.minute) { this.minute = minute; w.setHour(hourNow()); }
    w.update(dt, t);
    w.keyboard.apart = S.apart; w.keyboard.update(dt); this.moveGuests(dt, t, Math.min(raw, 0.3));
    const v = w.phone.screen; v.view = this.time > 15.5 ? "contact" : S.order > 0.5 ? "order" : "idle";
    const sig = "#" + w.signal.getHexString(), s = { time: new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date()), signal: sig, ink: "#140604", event: "" };
    if (this.frame % 12 === 0) v.render(s);
    this.coding += dt;
    if (zone === "desk" && t - this.typedAt > 0.16) {
      const session = this.time > 1.5 && this.time < 2.5 ? CLEAR : sessionAt(this.coding), button = buttonFor(session.next); this.typedAt = t;
      w.laptop.screen.render({ ...s, session: { ...session, next: "" } }); if (button && this.time < 1) this.tap(button);
    }
    w.phone.glass.scale.setScalar(1 + 0.02 * ramp(S.order, 0, 0.5) * (1 - ramp(S.order, 0.5, 1)));
    this.fly(S.glide, zone);
    Object.assign(this.machine, { open: S.open, at: S.at, done: S.done }); if (zone === "machine") this.machine.update(dt, t); this.loadShots();
    this.shoot(dt, zone); this.placeSpots(); if (!this.menu && this.hop === null) this.hooks.onTime(this.time, zone);
    const veil = CUTS.slice(1, -1).reduce((n, [b]) => Math.max(n, 1 - ramp(Math.abs(this.time - b), 0.03, 0.3)), this.dip); if (Math.abs(veil - this.veil) > 0.004) { this.veil = veil; this.canvas.style.opacity = String(1 - veil); }
    // Only the desk lamp casts shadows, so away from the desk there are none to draw.
    this.renderer.shadowMap.needsUpdate = this.tier > 0 && zone === "desk" && (arrived || this.frame % 3 === 0); this.frame++; this.drawn++;
    if (this.composer) { this.bloom!.strength = w.bloom; this.composer.render(dt); } else this.renderer.render(w.scene, this.camera);
  }

  /** The small block of light that leaves the phone and enters the laptop. */
  private fly(k: number, zone: Zone) {
    const on = zone === "desk" && k > 0.001 && this.time < 2.5; this.courier.visible = on; if (!on) return;
    const e = k, a = 1 - e; this.courier.position.set(a * a * -1.35 + 2 * a * e * -0.4 + e * e * 1.36, a * a * 1.0 + 2 * a * e * 3.0 + e * e * 1.1, a * a * 1.3 + 2 * a * e * 1.2 + e * e * -2.1);
    this.courier.rotation.set(k * 5, k * 7, 0); this.courier.scale.setScalar(0.6 + 0.4 * ramp(k, 0, 0.2)); this.courierMat.color.copy(this.world.signal).multiplyScalar(2.2); this.courierHalo.material.color.copy(this.world.signal);
  }

  private shoot(dt: number, zone: Zone) {
    const S = this.story.state, c = this.camera; this.look.x = damp(this.look.x, this.pointer.x, 3, dt); this.look.y = damp(this.look.y, this.pointer.y, 3, dt);
    const free = zone === "desk" && this.time > 1.8 && this.time < 2.5 ? 0 : 1;
    c.position.set(S.x + this.look.x * 0.28 * free, S.y - this.look.y * 0.16 * free, S.z); c.lookAt(S.tx, S.ty, S.tz); c.fov = S.fov + 2.5 * this.back;
    const room = this.centre && this.time > 0.5 ? 0 : 1; c.setViewOffset(this.w, this.h, -S.sx * this.w * room, S.sy * this.h * room, this.w, this.h); c.updateProjectionMatrix();
  }

  /** Drops the glow, then the moving shadows, if frames stay low. Sharpness goes last and stops at 1, so the desk never looks blurry. It never goes back up, so it cannot flicker. */
  private watch(raw: number) {
    if (raw > 0.4 || this.frame < 40) return; this.samples.push(raw); if (this.samples.length < 70) return;
    const mean = this.samples.reduce((a, b) => a + b, 0) / this.samples.length; this.fps = Math.round(1 / mean); this.samples = [];
    if (this.fps < (this.rate / FAST) * (this.tier < 1 ? 26 : innerWidth < 820 ? 34 : 46)) this.slow++; else this.slow = 0;
    if (this.slow >= 2 && this.tier > -1 && !new URLSearchParams(location.search).has("quality")) { this.tier--; this.slow = 0; this.resize(); }
  }
  get memory() { return { ...this.renderer.info.memory, tier: this.tier, fps: this.fps, time: this.time, props: this.guests.length }; }
}
