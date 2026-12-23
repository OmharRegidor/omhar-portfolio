import * as THREE from "three";
import { canvasTexture, clamp01, damp, glow, glowSprite, mesh, ramp, rbox, slab, std } from "./kit";
import type { World } from "./world";

export const MACHINE_AT = new THREE.Vector3(0, -60, 0);
export const GAP = 2.5;
const FLOOR = 0.62, SIZE = 3.3, HOLE = 0.36;

const hole = () => { const p = new THREE.Path(), h = HOLE; p.moveTo(-h, -h); p.lineTo(-h, h); p.lineTo(h, h); p.lineTo(h, -h); p.closePath(); return p; };

function gear(r: number, teeth: number) {
  const s = new THREE.Shape(), step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) for (const [k, rad] of [[0, r], [0.22, r * 1.17], [0.5, r * 1.17], [0.72, r]] as const) { const a = (i + k) * step, x = Math.cos(a) * rad, y = Math.sin(a) * rad; if (i + k === 0) s.moveTo(x, y); else s.lineTo(x, y); }
  s.closePath();
  const c = new THREE.Path(); c.absarc(0, 0, r * 0.3, 0, Math.PI * 2, true); s.holes.push(c);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, h = new THREE.Path(); h.absarc(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.15, 0, Math.PI * 2, true); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.11, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); return g;
}

/** The inside of the system: five physical layers and one small block of light that falls through them. */
export class Machine {
  readonly group = new THREE.Group();
  readonly layers: THREE.Group[] = [];
  readonly carrier = new THREE.Group();
  /** 0 closed into one box, 1 fully open. */
  open = 0;
  /** Where the block is: 0 above the API layer, 5 below the dashboard. */
  at = 0;
  done = 0;
  private rims: THREE.MeshBasicMaterial[] = [];
  private lit = [0, 0, 0, 0, 0];
  private cells: THREE.InstancedMesh; private cellSpots: [number, number, number][] = [];
  private platters: THREE.Group[] = []; private platterLight: THREE.MeshBasicMaterial;
  private gears: { mesh: THREE.Mesh; speed: number }[] = [];
  private ports: THREE.MeshBasicMaterial; private board: THREE.MeshBasicMaterial;
  private light = new THREE.PointLight("#fff", 0, 5, 1.6);
  private blockMat = glow("#ff5b45", 2.2); private halo: THREE.Sprite; private trail: THREE.Mesh;
  private block = new THREE.Group(); private c = new THREE.Color(); private m = new THREE.Matrix4();
  private boardTex: THREE.CanvasTexture; private boardKey = "";

  constructor(private world: World) {
    this.group.position.copy(MACHINE_AT);
    const metal = new THREE.MeshPhysicalMaterial({ color: "#2a292b", roughness: 0.34, metalness: 0.9, clearcoat: 0.2 }), dark = std("#141314", 0.5, 0.5), steel = std("#8f8a83", 0.3, 0.95);
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      g.add(mesh(slab(SIZE, 0.16, SIZE, 0.2, 0.03, [hole()]), metal), mesh(slab(SIZE - 0.36, 0.03, SIZE - 0.36, 0.12, 0.008, [hole()]), dark, [0, 0.155, 0]));
      const rim = glow("#2e2b28", 1); this.rims.push(rim);
      for (const [x, z, r] of [[0, HOLE, 0], [0, -HOLE, 0], [HOLE, 0, 1], [-HOLE, 0, 1]] as const) { const b = mesh(rbox(HOLE * 2 + 0.05, 0.03, 0.035, 0.012), rim, [x, 0.195, z], false); b.rotation.y = (r * Math.PI) / 2; g.add(b); }
      const edge = mesh(rbox(1.15, 0.03, 0.012, 0.005), rim, [0, 0.085, SIZE / 2 + 0.003], false); g.add(edge);
      for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.44, 20), steel, [x * 1.46, 0.36, z * 1.46]));
      this.layers.push(g); this.group.add(g);
    }
    const [api, ai, db, auto, dash] = this.layers as [THREE.Group, THREE.Group, THREE.Group, THREE.Group, THREE.Group];

    // API: rows of sockets, each one a door for an app.
    this.ports = glow("#3a3531", 1);
    for (let s = 0; s < 4; s++) for (let i = 0; i < 5; i++) {
      const p = new THREE.Group(); p.add(mesh(rbox(0.32, 0.22, 0.34, 0.03), steel, [0, 0.29, 0]), mesh(rbox(0.22, 0.11, 0.02, 0.008), std("#060606", 0.9), [0, 0.29, 0.168], false), mesh(rbox(0.05, 0.03, 0.012, 0.004), this.ports, [0.11, 0.372, 0.172], false));
      const a = (s * Math.PI) / 2; p.position.set(Math.sin(a) * 1.22 + Math.cos(a) * (i - 2) * 0.42, 0, Math.cos(a) * 1.22 - Math.sin(a) * (i - 2) * 0.42); p.rotation.y = a; if ((i > 0 && i < 4) || s % 2 === 0) api.add(p);
    }
    // AI: a field of small cells that light outward from the message.
    for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) if (Math.max(Math.abs(x), Math.abs(z)) > 2) this.cellSpots.push([x * 0.158, 0.12 + 0.12 * Math.abs(Math.sin(x * 12.9 + z * 78.2)), z * 0.158]);
    this.cells = new THREE.InstancedMesh(rbox(0.118, 1, 0.118, 0.02, 2), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4, metalness: 0.35 }), this.cellSpots.length);
    this.cellSpots.forEach(([x, h, z], i) => { this.cells.setMatrixAt(i, this.m.makeScale(1, h, 1).setPosition(x, 0.18 + h / 2, z)); this.cells.setColorAt(i, this.c.set("#3a3734")); });
    this.cells.castShadow = this.cells.receiveShadow = true; this.cells.frustumCulled = false; ai.add(this.cells);
    // Database: four stacks of platters.
    this.platterLight = glow("#3a3531", 1);
    for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) {
      const st = new THREE.Group(); st.position.set(x, 0.2, z);
      for (let k = 0; k < 3; k++) st.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.075, 48), k === 1 ? dark : steel, [0, 0.05 + k * 0.115, 0]), mesh(new THREE.CylinderGeometry(0.405, 0.405, 0.022, 48), this.platterLight, [0, 0.107 + k * 0.115, 0], false));
      st.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 24), dark, [0, 0.35, 0])); this.platters.push(st); db.add(st);
    }
    // Automation: meshed gears.
    const brass = std("#b48c50", 0.32, 0.95);
    for (const [x, z, r, t, sp, mat] of [[-0.98, -0.82, 0.5, 20, 1, brass], [-0.86, 0.5, 0.3, 12, -1.67, steel], [0.9, -0.98, 0.36, 14, 1.4, steel], [0.98, 0.1, 0.4, 16, -1.25, brass], [0.42, 1.05, 0.34, 14, 1.4, steel], [-0.42, 1.14, 0.26, 10, 2, brass]] as const) {
      const g = mesh(gear(r, t), mat, [x, 0.2, z]); this.gears.push({ mesh: g, speed: sp }); auto.add(g, mesh(new THREE.CylinderGeometry(r * 0.27, r * 0.27, 0.2, 20), dark, [x, 0.27, z]));
    }
    // Dashboard: the answer, readable at a glance.
    this.boardTex = canvasTexture(1024, 460, () => undefined); this.board = new THREE.MeshBasicMaterial({ map: this.boardTex });
    const stand = new THREE.Group(); stand.add(mesh(rbox(2.5, 1.16, 0.09, 0.04), dark)); const face = mesh(new THREE.PlaneGeometry(2.38, 1.06), this.board, [0, 0, 0.047], false); stand.add(face); stand.position.set(0, 0.66, -0.82); stand.rotation.x = -0.32; dash.add(stand);
    for (const x of [-1.05, 1.05]) dash.add(mesh(rbox(0.44, 0.12, 0.62, 0.03), steel, [x, 0.24, 0.6]));
    this.drawBoard(false);

    this.block.add(mesh(rbox(0.42, 0.42, 0.42, 0.07, 4), this.blockMat, [0, 0, 0], false));
    this.halo = glowSprite("#ff5b45", 2.4, 0.55);
    this.trail = mesh(new THREE.CylinderGeometry(0.03, 0.17, 2.2, 20, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: this.world.signal }, k: { value: 0 } }, vertexShader: "varying float y; void main(){ y=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying float y; uniform vec3 c; uniform float k; void main(){ gl_FragColor=vec4(c,pow(1.-y,2.2)*.5*k); }" }), [0, 1.2, 0], false);
    this.carrier.add(this.block, this.halo, this.trail, this.light); this.group.add(this.carrier);
  }

  /** Swaps the plain block for what an event sends through, or back. */
  setCarrier(model: THREE.Object3D | null) {
    this.block.visible = !model;
    this.carrier.children.filter((c) => c.userData.guest).forEach((c) => c.removeFromParent());
    if (model) { model.userData.guest = true; this.carrier.add(model); }
  }

  private drawBoard(on: boolean) {
    const key = on + this.world.signal.getHexString(); if (key === this.boardKey) return; this.boardKey = key;
    const c = (this.boardTex.image as HTMLCanvasElement).getContext("2d")!, sig = "#" + this.world.signal.getHexString();
    c.fillStyle = "#0b0a0a"; c.fillRect(0, 0, 1024, 460); c.fillStyle = "#B4ADA2"; c.font = "400 34px 'Atkinson Hyperlegible Next', Arial"; c.fillText("Sample order", 52, 78);
    c.fillStyle = "#F2EDE4"; c.font = "600 74px Archivo, Arial"; c.fillText(on ? "Order complete" : "Waiting", 52, 172);
    c.font = "400 36px 'Atkinson Hyperlegible Next', Arial"; c.fillStyle = "#B4ADA2"; c.fillText("2 boxes of ensaymada, Saturday 3 pm", 52, 232);
    for (let i = 0; i < 4; i++) { c.fillStyle = on ? sig : "#2b2826"; c.beginPath(); c.roundRect(52 + i * 236, 320, 212, 22, 11); c.fill(); }
    c.fillStyle = "#B4ADA2"; c.font = "400 28px 'Atkinson Hyperlegible Next', Arial"; ["Received", "Checked", "Saved", "Confirmed"].forEach((s, i) => c.fillText(s, 52 + i * 236, 390));
    this.boardTex.needsUpdate = true;
  }

  layerY(i: number) { return (2 - i) * (FLOOR + (GAP - FLOOR) * this.open); }
  carrierY() { const i = this.at, top = this.layerY(0) + 1.7, y = (n: number) => (n < 0 ? top : this.layerY(n) + 0.62); const a = Math.floor(i), k = ramp(i - a, 0.28, 0.9); return y(a - 1) + (y(Math.min(4, a)) - y(a - 1)) * k; }

  update(dt: number, t: number) {
    const sig = this.world.signal, base = this.c;
    this.layers.forEach((g, i) => {
      g.position.y = this.layerY(i);
      this.lit[i] = damp(this.lit[i]!, this.at > i + 0.72 ? 1 : 0, 7, dt);
      this.rims[i]!.color.copy(base.set("#3a3531")).lerp(sig, this.lit[i]!).multiplyScalar(1 + this.lit[i]! * 0.9);
    });
    this.ports.color.copy(this.rims[0]!.color); this.platterLight.color.copy(this.rims[2]!.color);
    const L = this.lit[1]!;
    if (L > 0.004 || this.cells.userData.on) {
      this.cells.userData.on = L > 0.004;
      this.cellSpots.forEach(([x, , z], i) => { const r = Math.hypot(x, z), w = clamp01(L * 2.6 - r * 0.9) * (0.35 + 0.65 * Math.max(0, Math.sin(r * 5 - t * 3.2 + i * 0.02))); this.cells.setColorAt(i, base.set("#3a3734").lerp(sig, w).multiplyScalar(1 + w * 2.4)); });
      this.cells.instanceColor!.needsUpdate = true;
    }
    this.platters.forEach((p, i) => { p.children.forEach((c, k) => { c.rotation.y += dt * this.lit[2]! * (k % 2 ? 1.4 : -1); }); p.position.y = 0.2 + Math.max(0, Math.sin(t * 2 + i)) * 0.05 * this.lit[2]!; });
    this.gears.forEach((g) => { g.mesh.rotation.y += dt * g.speed * (0.08 + this.lit[3]! * 1.1); });
    this.drawBoard(this.lit[4]! > 0.6);
    this.board.color.setScalar(0.55 + this.lit[4]! * 0.6);
    this.carrier.position.y = this.carrierY();
    const hide = 1 - ramp(this.done, 0.1, 0.6);
    this.carrier.scale.setScalar(Math.max(0.001, hide)); this.carrier.visible = hide > 0.01;
    this.block.rotation.set(t * 0.5, t * 0.7, 0);
    this.blockMat.color.copy(sig).multiplyScalar(2.1); (this.halo.material as THREE.SpriteMaterial).color.copy(sig);
    ((this.trail.material as THREE.ShaderMaterial).uniforms.k as { value: number }).value = this.open;
    this.light.color.copy(sig); this.light.intensity = 9 * hide;
  }
}
