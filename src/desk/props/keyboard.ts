import * as THREE from "three";
import { canvasTexture, glow, mesh, slab, std } from "../kit";

const U = 0.19;
type Key = [code: string, legend: string, width?: number];
const row = (codes: string, legends: string): Key[] => { const l = legends.split(" "); return codes.split(" ").map((c, i) => [c, l[i] ?? ""]); };
const letters = (s: string): Key[] => [...s].map((c) => [`Key${c}`, c]);

/* The 80 keys of a 75% board, with a knob at the top right. */
const ROWS: Key[][] = [
  [["Escape", "esc"], ...row("F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12", "F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12")],
  [...row("Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal", "~ 1 2 3 4 5 6 7 8 9 0 - ="), ["Backspace", "back", 2], ["Delete", "del"]],
  [["Tab", "tab", 1.5], ...letters("QWERTYUIOP"), ["BracketLeft", "["], ["BracketRight", "]"], ["Backslash", "\\", 1.5], ["PageUp", "pgup"]],
  [["CapsLock", "caps", 1.75], ...letters("ASDFGHJKL"), ["Semicolon", ";"], ["Quote", "'"], ["Enter", "enter", 2.25], ["PageDown", "pgdn"]],
  [["ShiftLeft", "shift", 2.25], ...letters("ZXCVBNM"), ["Comma", ","], ["Period", "."], ["Slash", "/"], ["ShiftRight", "shift", 1.75], ["ArrowUp", "↑"], ["End", "end"]],
  [["ControlLeft", "ctrl", 1.25], ["MetaLeft", "win", 1.25], ["AltLeft", "alt", 1.25], ["Space", "", 6.25], ["AltRight", "fn", 1.5], ["ControlRight", "ctrl", 1.5], ["ArrowLeft", "←"], ["ArrowDown", "↓"], ["ArrowRight", "→"]],
];

function capGeometry(w: number) {
  // A keycap narrows towards the top and dips in the middle.
  const g = slab(w * U - 0.014, 0.1, U - 0.014, 0.024, 0.01);
  const p = g.attributes.position as THREE.BufferAttribute, half = (w * U) / 2;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 0.1, inset = 0.024 * y;
    p.setX(i, p.getX(i) - Math.sign(p.getX(i)) * inset * Math.min(1, Math.abs(p.getX(i)) / (half * 0.6)));
    p.setZ(i, p.getZ(i) * (1 - 0.2 * y) - 0.006 * y);
  }
  g.computeVertexNormals();
  return g;
}

export const LAYERS = ["keycaps", "switches", "plate", "board", "gasket", "case"] as const;

export class Keyboard {
  readonly group = new THREE.Group();
  readonly layers: THREE.Group[] = LAYERS.map(() => new THREE.Group());
  readonly keys: { code: string; x: number; z: number; w: number }[] = [];
  /** 0 together, 1 fully apart. */
  apart = 0;
  /** Which layer is picked out, or -1. */
  focus = -1;
  /** Seconds since the birthday wave began, or -1. */
  wave = -1;
  accent = new THREE.Color("#FF5B45");
  private down = new Map<string, number>();
  private caps = new Map<number, { mesh: THREE.InstancedMesh; ids: number[] }>();
  private stems: THREE.InstancedMesh;
  private house: THREE.InstancedMesh;
  /** The housing and the stem, each plain and in full detail. */
  private shapes = [true, false].map((tiny) => [slab(0.142, 0.1, 0.142, 0.02, 0.012, [], tiny), slab(0.066, 0.07, 0.066, 0.012, 0.008, [], tiny)] as const);
  private legends: THREE.InstancedMesh;
  private legendMat: THREE.MeshStandardMaterial;
  private traces: THREE.MeshStandardMaterial;
  private capMat = std("#1b1a1a", 0.62, 0.05);
  private lift = LAYERS.map(() => 0);
  private glowNow = LAYERS.map(() => 0);
  private m = new THREE.Matrix4();
  private dirty = true;

  constructor(small: boolean) {
    this.group.add(...this.layers);
    ROWS.forEach((r, ri) => {
      let x = 0;
      for (const [code, , w = 1] of r) {
        const gap = ri === 0 ? (code === "Escape" ? 0 : 0.24 + Math.floor((Number(code.slice(1)) - 1) / 4) * 0.24) : 0;
        this.keys.push({ code, x: (x + w / 2 + gap - 8) * U, z: (ri - 2.5 + (ri === 0 ? -0.18 : 0)) * U, w });
        x += w;
      }
    });
    const [capsG, switchG, plateG, boardG, gasketG, caseG] = this.layers as [THREE.Group, THREE.Group, THREE.Group, THREE.Group, THREE.Group, THREE.Group];

    const byWidth = new Map<number, number[]>();
    this.keys.forEach((k, i) => byWidth.set(k.w, [...(byWidth.get(k.w) ?? []), i]));
    for (const [w, ids] of byWidth) {
      const im = new THREE.InstancedMesh(capGeometry(w), this.capMat, ids.length);
      im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
      ids.forEach((id, i) => im.setColorAt(i, new THREE.Color(this.keys[id]!.code === "Escape" ? "#ff5b45" : w > 1 ? "#8c8782" : "#ffffff")));
      this.caps.set(w, { mesh: im, ids }); capsG.add(im);
    }

    // All 80 legends share one picture. Each key shows its own square of it.
    const all = ROWS.flat();
    const atlas = canvasTexture(1024, 1024, (c) => {
      c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
      all.forEach(([, text], i) => { c.font = `600 ${text.length > 2 ? 34 : 56}px Archivo, Arial, sans-serif`; c.fillText(text, (i % 10) * 102.4 + 51, Math.floor(i / 10) * 102.4 + 51); });
    });
    this.legendMat = std("#e9e3d8", 0.7, 0, { map: atlas, transparent: true, depthWrite: false, emissive: "#e9e3d8", emissiveMap: atlas, emissiveIntensity: 0.12, polygonOffset: true, polygonOffsetFactor: -2 });
    this.legendMat.onBeforeCompile = (s) => {
      s.vertexShader = "attribute vec2 cell;\n" + s.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = uv * .1 + cell;\nvEmissiveMapUv = vMapUv;");
    };
    const lg = new THREE.PlaneGeometry(0.115, 0.115); lg.rotateX(-Math.PI / 2);
    lg.setAttribute("cell", new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap((_, i) => [(i % 10) * 0.1, 0.9 - Math.floor(i / 10) * 0.1])), 2));
    this.legends = new THREE.InstancedMesh(lg, this.legendMat, all.length); this.legends.frustumCulled = false; capsG.add(this.legends);

    // Switches: a housing and a coloured stem.
    const house = new THREE.InstancedMesh(this.shapes[0]![0], std("#26211f", 0.35, 0.1, { transparent: false }), 80);
    this.stems = new THREE.InstancedMesh(this.shapes[0]![1], std("#d8cfc0", 0.4), 80);
    this.keys.forEach((k, i) => { house.setMatrixAt(i, this.m.makeTranslation(k.x, 0.13, k.z)); });
    house.castShadow = !small; house.frustumCulled = this.stems.frustumCulled = false;
    switchG.add(house, this.stems); this.house = house;

    const holes = this.keys.map((k) => { const p = new THREE.Path(), h = 0.066, z = -k.z; p.moveTo(k.x - h, z - h); p.lineTo(k.x - h, z + h); p.lineTo(k.x + h, z + h); p.lineTo(k.x + h, z - h); p.closePath(); return p; });
    plateG.add(mesh(slab(3.1, 0.02, 1.22, 0.05, 0.004, holes), std("#a59f97", 0.34, 0.9), [0, 0.13, 0], !small));

    const traces = canvasTexture(1024, 420, (c) => {
      c.fillStyle = "#0b1512"; c.fillRect(0, 0, 1024, 420);
      const px = (x: number) => (x / 3.1 + 0.5) * 1024, pz = (z: number) => (z / 1.22 + 0.5) * 420;
      c.lineWidth = 2; c.strokeStyle = "#3f8a6d";
      this.keys.forEach((k, i) => { // each key runs to the chip, the way a real matrix does
        const x = px(k.x), y = pz(k.z), cx = 560 + (i % 16) * 5 - 40, cy = 192 + Math.floor(i / 16) * 6;
        c.globalAlpha = 0.55; c.beginPath(); c.moveTo(x, y); const e = Math.min(Math.abs(cx - x), Math.abs(cy - y)); c.lineTo(x + Math.sign(cx - x) * e, y + Math.sign(cy - y) * e); c.lineTo(cx, cy); c.stroke();
      });
      c.globalAlpha = 1; c.fillStyle = "#d9b26a";
      this.keys.forEach((k) => { for (const [dx, dz] of [[-11, -8], [9, -13]] as const) { c.beginPath(); c.arc(px(k.x) + dx, pz(k.z) + dz, 4, 0, 7); c.fill(); } });
      c.font = "500 15px 'IBM Plex Mono', monospace"; c.fillStyle = "#c9d8cf"; c.fillText("80 KEYS  75%", 30, 402); c.fillText("USB-C", 930, 20);
    });
    this.traces = std("#ffffff", 0.45, 0.2, { map: traces, emissive: "#ffffff", emissiveMap: traces, emissiveIntensity: 0.1 });
    const edge = std("#0c1a15", 0.6);
    const pcb = mesh(new THREE.BoxGeometry(3.1, 0.022, 1.22), [edge, edge, this.traces, edge, edge, edge], [0, 0.09, 0], !small);
    boardG.add(pcb, mesh(slab(0.2, 0.03, 0.2, 0.012, 0.006), std("#101010", 0.35, 0.2), [0.14, 0.1, 0]));
    for (let i = 0; i < 9; i++) boardG.add(mesh(new THREE.BoxGeometry(0.05, 0.022, 0.028), std(i % 3 ? "#c8b48a" : "#2a2a2a", 0.4, 0.5), [-1.4 + i * 0.35, 0.11, -0.56], false));

    const inner = new THREE.Path(); inner.moveTo(-1.44, -0.5); inner.lineTo(-1.44, 0.5); inner.lineTo(1.44, 0.5); inner.lineTo(1.44, -0.5); inner.closePath();
    gasketG.add(mesh(slab(3.14, 0.035, 1.26, 0.06, 0.01, [inner]), std("#4a4541", 0.96), [0, 0.05, 0], !small));

    caseG.add(mesh(slab(3.28, 0.05, 1.44, 0.1, 0.016), std("#161515", 0.42, 0.55), [0, 0, 0]));
    const wall = new THREE.Path(); const wx = 1.565, wz = 0.655; wall.moveTo(-wx, -wz); wall.lineTo(-wx, wz); wall.lineTo(wx, wz); wall.lineTo(wx, -wz); wall.closePath();
    caseG.add(mesh(slab(3.28, 0.15, 1.44, 0.1, 0.018, [wall]), std("#1b1a1a", 0.4, 0.6), [0, 0.05, 0]));
    const knob = mesh(new THREE.CylinderGeometry(0.09, 0.098, 0.13, 36), std("#8d8780", 0.28, 0.95), [1.42, 0.29, -0.51]);
    const ring = mesh(new THREE.TorusGeometry(0.092, 0.006, 8, 36), glow("#ff5b45", 1.2), [1.42, 0.232, -0.51], false); ring.rotation.x = Math.PI / 2;
    capsG.add(knob, ring);
    this.write(0);
  }

  /** The switches are only seen up close when the keyboard is apart. On the desk the keycaps hide them. */
  closeUp(on: boolean) { const [house, stem] = this.shapes[on ? 1 : 0]!; this.house.geometry = house; this.stems.geometry = stem; }

  press(code: string) { this.down.set(code, 1); this.dirty = true; }
  release(code: string) { if (this.down.has(code)) this.down.set(code, 0.99); }
  private depth = new Map<string, number>();

  update(dt: number) {
    this.layers.forEach((g, i) => {
      const order = LAYERS.length - 1 - i;
      const y = this.apart * order * 0.42;
      if (Math.abs(y - this.lift[i]!) > 1e-4) { this.lift[i] = y; g.position.y = y; }
      const target = this.focus === i ? 1 : 0;
      this.glowNow[i] = this.glowNow[i]! + (target - this.glowNow[i]!) * Math.min(1, dt * 9);
      g.position.z = this.glowNow[i]! * 0.16 * this.apart;
    });
    this.traces.emissiveIntensity = 0.1 + this.apart * 0.5 + this.glowNow[3]! * 0.8;
    this.legendMat.emissiveIntensity = 0.12 + this.glowNow[0]! * 0.9;
    for (const [code, want] of this.down) {
      const now = this.depth.get(code) ?? 0, to = want === 1 ? 1 : 0;
      const next = now + (to - now) * Math.min(1, dt * (to ? 34 : 18));
      if (to === 0 && next < 0.01) { this.down.delete(code); this.depth.delete(code); } else this.depth.set(code, next);
      this.dirty = true;
    }
    if (this.wave >= 0) { this.wave += dt; this.dirty = true; if (this.wave > 3.2) this.wave = -1; }
    if (this.dirty) { this.write(dt); this.dirty = this.down.size > 0 || this.wave >= 0; }
  }

  private height(i: number) {
    const k = this.keys[i]!;
    let y = 0.2 - (this.depth.get(k.code) ?? 0) * 0.05;
    if (this.wave >= 0) { const d = this.wave - Math.hypot(k.x, k.z) * 0.42; if (d > 0 && d < 1.3) y += Math.sin((d / 1.3) * Math.PI) * 0.55 * (1 - d / 2); }
    return y;
  }

  private write(_dt: number) {
    for (const { mesh: im, ids } of this.caps.values()) {
      ids.forEach((id, i) => { const k = this.keys[id]!; im.setMatrixAt(i, this.m.makeTranslation(k.x, this.height(id), k.z)); });
      im.instanceMatrix.needsUpdate = true;
    }
    this.keys.forEach((k, i) => {
      const y = this.height(i);
      this.legends.setMatrixAt(i, this.m.makeTranslation(k.x, y + 0.102, k.z - 0.004));
      this.stems.setMatrixAt(i, this.m.makeTranslation(k.x, Math.min(0.2, 0.2 - (this.depth.get(k.code) ?? 0) * 0.05), k.z));
    });
    this.legends.instanceMatrix.needsUpdate = this.stems.instanceMatrix.needsUpdate = true;
  }
}
