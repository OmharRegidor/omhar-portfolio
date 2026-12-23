import * as THREE from "three";
import { canvasTexture, glow, glowSprite, mesh, seeded, std } from "../kit";
import type { EventFactory, Hotspot } from "../types";
import { melody } from "./shared";

const SLOTS = 9, SPARKS = 180, COLOURS = ["#ffd36a", "#7fb8ff", "#ff7d6b", "#fff1d0", "#8ee6b8"];
/** Never more than two bursts a second, well under the limit for flashing. */
const GAP = 0.5;

const newyear: EventFactory = ({ world, say, small }) => {
  const group = new THREE.Group(), rnd = seeded(31);

  // Fireworks sit behind the wall, so the window frame crops them like the real thing.
  const pos = new Float32Array(SLOTS * SPARKS * 3), col = new Float32Array(SLOTS * SPARKS * 3), geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const dot = canvasTexture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "#fff"); g.addColorStop(0.35, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const sky = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.17, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sky.frustumCulled = false; group.add(sky);
  const dirs = Array.from({ length: SPARKS }, () => new THREE.Vector2(1, 0).rotateAround(new THREE.Vector2(), rnd() * Math.PI * 2).multiplyScalar(0.35 + 0.65 * Math.sqrt(rnd())));
  const shells = Array.from({ length: SLOTS }, () => ({ age: 99, x: 0, y: 0, r: 1, c: new THREE.Color(), ring: false }));
  let turn = 0, auto = 0, queue = 0, wait = 0;
  const launch = () => { const s = shells[turn++ % SLOTS]!; s.age = 0; s.x = (small ? 2.1 : 2.5) + (rnd() - 0.5) * (small ? 1.8 : 3.4); s.y = 3.75 + rnd() * 0.95; s.r = 0.85 + rnd() * 0.5; s.c.set(COLOURS[turn % COLOURS.length]!); s.ring = turn % 3 === 0; };

  // Twelve round fruits for a lucky year, one for each month.
  const bowl = new THREE.Group(); bowl.position.set(-0.8, 0, 2.05); bowl.scale.setScalar(small ? 0.82 : 0.9); group.add(bowl);
  const wood = std("#6b3f24", 0.5);
  bowl.add(mesh(new THREE.LatheGeometry([[0, 0], [0.34, 0], [0.36, 0.05], [0.6, 0.2], [0.72, 0.38], [0.69, 0.39], [0.56, 0.23], [0.3, 0.1], [0, 0.09]].map(([x, y]) => new THREE.Vector2(x, y)), 56), wood));
  const leaf = std("#4c6b34", 0.7), stalk = std("#4a3a22", 0.8);
  const fruit = (x: number, y: number, z: number, r: number, colour: string, rough = 0.45) => { const g = new THREE.Group(), ball = new THREE.SphereGeometry(r, 28, 22); g.position.set(x, y, z); g.rotation.set(rnd() * 0.7 - 0.35, rnd() * 3, rnd() * 0.7 - 0.35); g.add(mesh(ball, std(colour, rough)), mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.06, 6), stalk, [0, r + 0.015, 0])); const l = mesh(new THREE.SphereGeometry(0.05, 10, 6), leaf, [0.045, r + 0.02, 0]); l.scale.set(1, 0.12, 0.5); g.add(l); bowl.add(g); };
  const kinds: [string, number][] = [["#e8872c", 0.18], ["#b8322a", 0.17], ["#e0b23c", 0.175], ["#7fa343", 0.17], ["#d9702a", 0.18], ["#8f2436", 0.16], ["#e8872c", 0.175]];
  kinds.forEach(([c, r], i) => { const a = (i / 7) * Math.PI * 2; fruit(Math.cos(a) * 0.44, 0.41, Math.sin(a) * 0.44, r, c); });
  ([["#c4d08a", 0.23, 0, 0.44, 0], ["#e8872c", 0.17, 0.2, 0.66, 0.1], ["#b8322a", 0.165, -0.17, 0.66, 0.14], ["#e0b23c", 0.165, 0.02, 0.67, -0.2], ["#7fa343", 0.15, 0.01, 0.87, 0.01]] as const).forEach(([c, r, x, y, z]) => fruit(x, y, z, r, c));

  // A torotot, the paper horn everyone blows at midnight.
  const paper = canvasTexture(256, 256, (c) => { c.fillStyle = "#e9dcc0"; c.fillRect(0, 0, 256, 256); ["#d8452f", "#2f6fb8", "#e8b03a"].forEach((k, i) => { c.fillStyle = k; for (let s = -2; s < 6; s++) { c.beginPath(); const x = s * 96 + i * 32; c.moveTo(x, 0); c.lineTo(x + 18, 0); c.lineTo(x + 114, 256); c.lineTo(x + 96, 256); c.fill(); } }); });
  const horn = new THREE.Group(); horn.position.set(4.75, 0.2, 1.2); horn.rotation.set(Math.PI / 2, 0.1, 0.7);
  horn.add(mesh(new THREE.CylinderGeometry(0.23, 0.035, 1.25, 40, 1, true), std("#ffffff", 0.6, 0, { map: paper, side: THREE.DoubleSide })), mesh(new THREE.TorusGeometry(0.23, 0.02, 8, 40).rotateX(Math.PI / 2), std("#e8b03a", 0.4), [0, 0.625, 0]), mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 16), std("#d8452f", 0.4), [0, -0.7, 0])); group.add(horn);

  // The order travels through the machine as a lit sparkler.
  const carrier = new THREE.Group(), gold = glow("#ffd36a", 2.4), rays: THREE.Mesh[] = [];
  carrier.add(mesh(new THREE.SphereGeometry(0.1, 20, 16), gold, [0, 0, 0], false), glowSprite("#ffc95c", 1.7, 0.5));
  for (let i = 0; i < 22; i++) { const ray = mesh(new THREE.CylinderGeometry(0.004, 0.009, 0.34, 5).translate(0, 0.24, 0), gold, [0, 0, 0], false); ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize()); rays.push(ray); carrier.add(ray); }
  group.userData.carrier = carrier;

  const one = () => { if (queue < 12) queue++; }, show = () => { queue = 12; say("Twelve fireworks, one for each month."); };
  const hotspots: Hotspot[] = [{ id: "sky", label: "Light a firework", zone: "desk", at: () => new THREE.Vector3(small ? 2.2 : 2.9, 4.1, -4), visible: () => true, press: one }];

  return {
    group, hotspots, act: show,
    update({ t, dt }) {
      wait -= dt; auto -= dt;
      if (queue && wait <= 0) { queue--; wait = GAP; auto = 1.4; launch(); } else if (!queue && auto <= 0 && wait <= 0) { wait = GAP; auto = 0.7 + rnd() * 0.7; launch(); }
      let light = 0;
      shells.forEach((s, k) => {
        s.age += dt; const open = 1 - Math.exp(-s.age * 2.6), life = Math.min(1, s.age / 0.18) * Math.max(0, 1 - s.age / 2.5); light += life * life;
        for (let i = 0; i < SPARKS; i++) {
          const o = (k * SPARKS + i) * 3, d = dirs[i]!, lag = (i % 3) * 0.09, q = (s.ring ? 1 / d.length() : 1) * (1 - lag * (1 - open * 0.4)), fade = 1 - lag * 3.2, tw = 0.75 + 0.25 * Math.sin(t * 5 + i * 1.7), b = life * (0.5 + 0.5 * life) * 3.2 * tw * fade;
          pos[o] = s.x + d.x * q * s.r * open; pos[o + 1] = s.y + d.y * q * s.r * open - 0.12 * s.age * s.age; pos[o + 2] = -4.26;
          col[o] = s.c.r * b; col[o + 1] = s.c.g * b; col[o + 2] = s.c.b * b;
        }
      });
      geo.attributes.position!.needsUpdate = geo.attributes.color!.needsUpdate = true;
      world.accent.color.set("#ffd9a0"); world.accent.position.set(2.5, 4.2, -2.6); world.accent.intensity = 3 + 7 * Math.min(1.4, light);
      rays.forEach((r, i) => r.scale.setScalar(0.7 + 0.35 * Math.sin(t * 6 + i * 2.1))); carrier.rotation.y = t * 0.6;
    },
    sound: (ac) => melody(ac, [[0, 392], [1, 523], [1.5, 523], [2, 659], [3, 784], [4, 698], [5, 587], [6, 659], [7, 523], [8, 440], [9, 587], [10, 698], [11, 659], [12, 587], [13, 523]], 0.34, 16, "triangle"),
    dispose() { /* everything lives in the group, which the core frees */ },
  };
};
export default newyear;
