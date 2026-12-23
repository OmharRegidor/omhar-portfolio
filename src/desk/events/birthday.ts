import * as THREE from "three";
import { canvasTexture, glow, glowSprite, mesh, rbox, seeded, slab, std } from "../kit";
import type { EventFactory, Hotspot } from "../types";
import { melody } from "./shared";

const CANDLES = 7;
const GIFTS: [name: string, href: string, x: number, z: number, s: number, paper: string, bow: string][] = [
  ["Agad, my own startup", "https://applyfirst.tail1fc6ab.ts.net/", -0.95, -0.75, 0.72, "#b8452f", "#ffd9a0"],
  ["Noxa Loyalty", "https://www.noxaloyalty.com/", 4.95, 1.0, 0.8, "#e0a33b", "#7d2f22"],
  ["Noesis, my trading journal", "https://noesis-journal.vercel.app", 5.35, 0.45, 0.62, "#d9cbb4", "#b8452f"],
];

const birthday: EventFactory = ({ world, say, small }) => {
  const group = new THREE.Group(), rnd = seeded(11);
  const cake = new THREE.Group(); cake.position.set(-0.82, 0, 2.05); cake.scale.setScalar(0.76); group.add(cake);
  const cream = std("#f1e2cb", 0.62), choc = std("#4a2618", 0.5), plate = std("#d8cdbd", 0.25, 0.1);
  cake.add(mesh(new THREE.CylinderGeometry(0.86, 0.7, 0.05, 56), plate, [0, 0.03, 0]), mesh(new THREE.CylinderGeometry(0.62, 0.63, 0.52, 56), choc, [0, 0.31, 0]), mesh(slab(1.27, 0.09, 1.27, 0.63, 0.035), cream, [0, 0.55, 0]));
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, h = 0.07 + rnd() * 0.2; cake.add(mesh(new THREE.CapsuleGeometry(0.052, h, 5, 10), cream, [Math.cos(a) * 0.61, 0.57 - h / 2, Math.sin(a) * 0.61])); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; cake.add(mesh(new THREE.SphereGeometry(0.062, 16, 12), std("#c73a2b", 0.25), [Math.cos(a) * 0.51, 0.68, Math.sin(a) * 0.51])); }
  const flames: THREE.Group[] = [], out: number[] = [], smoke: THREE.Sprite[] = [];
  for (let i = 0; i < CANDLES; i++) {
    const a = (i / CANDLES) * Math.PI * 2 + 0.3, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3, f = new THREE.Group();
    cake.add(mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.36, 14), std(i % 2 ? "#e8b84f" : "#d86a4a", 0.45), [x, 0.81, z]));
    const tip = new THREE.SphereGeometry(0.036, 14, 12); tip.scale(1, 1.9, 1); f.add(mesh(tip, glow("#ffc56b", 2.6), [0, 0.05, 0], false), glowSprite("#ff9a3c", 0.5, 0.5)); f.position.set(x, 1.02, z);
    const s = glowSprite("#b9aea2", 0.2, 0); s.position.set(x, 1.05, z); smoke.push(s); cake.add(f, s); flames.push(f); out.push(0);
  }

  // Balloons hang from their strings and swing, pulled up instead of down.
  const balloons = ([[-3.7, 3.6, -1.6, "#c8503a"], [-4.5, 3.0, -0.7, "#e9b04a"], [4.6, 3.7, -2.4, "#d8755a"], [5.6, 3.2, -1.8, "#efd9b4"], [-3.1, 4.3, -2.6, "#e9b04a"]] as const).slice(0, small ? 3 : 5).map(([x, y, z, c], i) => {
    const root = new THREE.Group(); root.position.set(x, 0, z);
    const geo = new THREE.SphereGeometry(0.52, 36, 28), p = geo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) { const v = p.getY(k); if (v < 0) { const s = 1 - Math.pow(-v / 0.52, 2.4) * 0.34; p.setX(k, p.getX(k) * s); p.setZ(k, p.getZ(k) * s); } p.setY(k, v * 1.18); }
    geo.computeVertexNormals();
    root.add(mesh(geo, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.2, emissive: c, emissiveIntensity: 0.06 }), [0, y, 0]), mesh(new THREE.ConeGeometry(0.055, 0.08, 12), std(c, 0.4), [0, y - 0.63, 0]), mesh(new THREE.CylinderGeometry(0.006, 0.006, y - 0.66, 5), std("#cfc3b2", 0.8), [0, (y - 0.66) / 2, 0], false), mesh(rbox(0.2, 0.12, 0.2, 0.03), std("#6d4a34", 0.7), [0, 0.06, 0]));
    group.add(root); return { root, vx: 0, vz: 0, ax: 0, az: 0, i };
  });

  const gifts = GIFTS.map(([name, href, x, z, s, paper, bow]) => {
    const g = new THREE.Group(); g.position.set(x, 0.02, z); g.rotation.y = x * 1.7;
    const pm = std(paper, 0.55), bm = std(bow, 0.35), lid = new THREE.Group(); lid.position.y = s * 0.74;
    g.add(mesh(rbox(s, s * 0.76, s, 0.025), pm, [0, s * 0.38, 0]), mesh(rbox(s * 0.16, s * 0.765, s * 1.012, 0.01), bm, [0, s * 0.38, 0]), mesh(rbox(s * 1.012, s * 0.765, s * 0.16, 0.01), bm, [0, s * 0.38, 0]));
    lid.add(mesh(rbox(s * 1.08, s * 0.18, s * 1.08, 0.025), pm, [0, s * 0.09, 0]), mesh(rbox(s * 0.17, s * 0.19, s * 1.09, 0.01), bm, [0, s * 0.09, 0]), mesh(rbox(s * 1.09, s * 0.19, s * 0.17, 0.01), bm, [0, s * 0.09, 0]));
    for (const r of [-1, 1]) { const loop = mesh(new THREE.TorusGeometry(s * 0.14, s * 0.042, 10, 24), bm, [r * s * 0.14, s * 0.27, 0]); loop.rotation.z = r * 0.7; loop.scale.set(1.2, 0.8, 1); lid.add(loop); }
    const card = canvasTexture(512, 256, (c) => { c.fillStyle = "#f2ede4"; c.beginPath(); c.roundRect(4, 4, 504, 248, 24); c.fill(); c.fillStyle = "#1b0f00"; c.textAlign = "center"; c.font = "600 42px Archivo, Arial"; const [a = "", b = ""] = name.split(", "); c.fillText(a, 256, b ? 116 : 142); c.font = "400 34px 'Atkinson Hyperlegible Next', Arial"; c.fillText(b, 256, 176); });
    const note = mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshBasicMaterial({ map: card, transparent: true, side: THREE.DoubleSide }), [0, s * 0.5, 0], false); note.rotation.y = -g.rotation.y; note.scale.setScalar(0.01);
    g.add(lid, note); group.add(g); return { g, lid, note, name, href, s, open: 0, goal: 0 };
  });

  const N = small ? 90 : 200, confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.075, 0.045), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), N);
  confetti.frustumCulled = false; confetti.count = 0;
  const bits = Array.from({ length: N }, (_, i) => { confetti.setColorAt(i, new THREE.Color(["#ffb23e", "#ff6d4d", "#f2ede4", "#e8d06a"][i % 4])); return { p: new THREE.Vector3(), v: new THREE.Vector3(), r: rnd() * 6 }; });
  group.add(confetti);
  let party = -1; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);

  const left = () => out.filter((o) => !o).length;
  const blow = (count = 1) => {
    if (party >= 0) return;
    for (let i = 0; i < CANDLES && count > 0; i++) if (!out[i]) { out[i] = 0.001; count--; }
    if (!left()) { party = 0; say("All out. Thank you."); }
  };
  const relight = () => { out.fill(0); party = -1; confetti.count = 0; world.dim = 1; };
  const act = () => { if (party > 3 || !left()) relight(); else { let i = 0; const go = () => { blow(); if (++i < CANDLES && left()) setTimeout(go, 130); }; go(); } };

  const hotspots: Hotspot[] = [
    { id: "cake", label: "Blow out the candles", zone: "desk", at: () => cake.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.75, 0)), visible: () => left() > 0, press: () => blow() },
    ...gifts.map((g, i): Hotspot => ({ id: `gift-${i}`, label: `Open the gift, ${g.name}`, zone: "desk", at: () => g.g.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, g.s * 0.6, 0)), visible: () => true, press: () => { if (g.goal) window.open(g.href, "_blank", "noopener"); else { g.goal = 1; say(`${g.name}. Press again to open the site.`); } } })),
  ];

  return {
    group, hotspots, act,
    update({ t, dt }) {
      let light = 0;
      flames.forEach((f, i) => { const o = out[i]!; if (o) out[i] = o + dt; const k = o ? Math.max(0, 1 - o * 5) : 1; light += k; f.visible = k > 0; f.scale.set(k, k * (0.92 + 0.12 * Math.sin(t * 7 + i * 2)), k); f.rotation.z = Math.sin(t * 2.3 + i) * 0.08 + (o ? 0.8 : 0); const s = smoke[i]!; s.material.opacity = o ? Math.max(0, 0.16 - o * 0.1) : 0; s.position.y = 1.05 + o * 0.5; s.scale.setScalar(0.16 + o * 0.3); });
      world.accent.color.set("#ff9f4f"); world.accent.position.set(-0.82, 1.06, 2.05); world.accent.intensity = 0.7 * light * (0.94 + 0.06 * Math.sin(t * 6));
      if (party >= 0) {
        const was = party; party += dt;
        world.dim = party < 0.9 ? 1 - party * 0.82 : Math.min(1, 0.26 + Math.max(0, party - 1) * 0.9);
        if (was < 0.95 && party >= 0.95) { world.keyboard.wave = 0; confetti.count = N; bits.forEach((b) => { b.p.set(1.45 + (rnd() - 0.5) * 2.9, 0.4, 1.55 + (rnd() - 0.5) * 1.1); b.v.set((rnd() - 0.5) * 3.4, 4 + rnd() * 4.6, (rnd() - 0.5) * 3); }); }
        if (confetti.count) { bits.forEach((b, i) => { if (b.p.y > 0.05 || b.v.y > 0) { b.v.y -= 6.2 * dt; b.v.multiplyScalar(1 - 1.35 * dt); b.p.addScaledVector(b.v, dt); b.p.x += Math.sin(t * 3 + b.r) * 0.3 * dt; b.r += dt * 5; if (b.p.y < 0.05) { b.p.y = 0.045; b.v.set(0, 0, 0); } } q.setFromEuler(e.set(b.p.y > 0.05 ? b.r : Math.PI / 2, b.r * 0.6, 0)); confetti.setMatrixAt(i, m.compose(b.p, q, one)); }); confetti.instanceMatrix.needsUpdate = true; confetti.instanceColor!.needsUpdate = true; }
      }
      const push = party > 0.95 && party < 1.2 ? 3 : 0;
      balloons.forEach((b) => { const wind = Math.sin(t * 0.6 + b.i * 1.7) * 0.05; b.vx += (-2.1 * b.ax - 0.55 * b.vx + wind + push * (b.i % 2 ? 0.4 : -0.4)) * dt; b.vz += (-2.1 * b.az - 0.55 * b.vz + wind * 0.6) * dt; b.ax += b.vx * dt; b.az += b.vz * dt; b.root.rotation.set(b.az, 0, b.ax); });
      gifts.forEach((g) => { g.open += (g.goal - g.open) * Math.min(1, dt * 6); g.lid.rotation.z = -g.open * 1.15; g.lid.position.set(g.open * g.s * 0.62, g.s * 0.74 + g.open * 0.16, 0); g.note.scale.setScalar(0.01 + g.open); g.note.position.y = g.s * 0.5 + g.open * 0.85; });
    },
    sound: (ac) => melody(ac, [[0, 392], [1, 494], [2, 587], [3, 494], [4, 440], [5, 523], [6, 659], [8, 587], [9, 494], [10, 523], [11, 440], [12, 392]], 0.3, 16, "triangle"),
    dispose() { world.dim = 1; world.keyboard.wave = -1; },
  };
};
export default birthday;
