import * as THREE from "three";
import { canvasTexture, glow, glowSprite, mesh, rbox, seeded, std } from "../kit";
import type { EventFactory, Hotspot } from "../types";
import { melody } from "./shared";

const COLOURS: [name: string, hex: string][] = [["Red", "#ff4a3a"], ["Gold", "#ffc24a"], ["Green", "#3fd07a"], ["Blue", "#4aa3ff"], ["Pink", "#ff7ab0"], ["Capiz white", "#fff0d6"]];


const christmas: EventFactory = ({ world, small }) => {
  const group = new THREE.Group(), rnd = seeded(25);
  const parol = new THREE.Group(); parol.position.set(small ? 1.75 : 2.35, small ? 3.45 : 3.72, -3.35); group.add(parol);
  const shell = canvasTexture(256, 256, (c) => { // capiz: milky squares in thin brass lines
    c.fillStyle = "#fff"; c.fillRect(0, 0, 256, 256); for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { const g = c.createRadialGradient(x * 64 + 32, y * 64 + 32, 3, x * 64 + 32, y * 64 + 32, 46); g.addColorStop(0, "#fff"); g.addColorStop(1, `rgb(${150 + rnd() * 50},${146 + rnd() * 50},${140 + rnd() * 40})`); c.fillStyle = g; c.fillRect(x * 64, y * 64, 64, 64); c.strokeStyle = "rgba(90,62,24,.85)"; c.lineWidth = 3; c.strokeRect(x * 64, y * 64, 64, 64); } });
  shell.wrapS = shell.wrapT = THREE.RepeatWrapping;
  const brass = std("#b8894a", 0.3, 0.95), panels: { mat: THREE.MeshBasicMaterial; part: 0 | 1 | 2; a: number }[] = [];
  const facet = (pts: THREE.Vector3[], part: 0 | 1 | 2, a: number) => {
    const g = new THREE.BufferGeometry(), v: number[] = [], uv: number[] = []; for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0]!, pts[i]!, pts[i + 1]!]) { v.push(p.x, p.y, p.z); uv.push(p.x * 1.7, p.y * 1.7); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const mat = new THREE.MeshBasicMaterial({ map: shell, side: THREE.DoubleSide }); panels.push({ mat, part, a }); parol.add(new THREE.Mesh(g, mat));
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]!, d = q.clone().sub(p), r = mesh(new THREE.CylinderGeometry(0.011, 0.011, d.length(), 6), brass, [0, 0, 0], false); r.position.copy(p).addScaledVector(d, 0.5); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); parol.add(r); });
  };
  const P = (r: number, a: number, z = 0) => new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r, z), step = (Math.PI * 2) / 5, half = step / 2;
  for (let i = 0; i < 5; i++) {
    const a = i * step; for (const s of [-1, 1]) { facet([P(0.46, a, 0.24), P(1.16, a), P(0.48, a + s * half, 0.03)], 0, a + s * 0.2); facet([P(0, 0, 0.4), P(0.46, a, 0.24), P(0.48, a + s * half, 0.03)], 1, a + s * 0.3); }
  }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, b = a + (Math.PI * 2) / 20; facet([P(1.2, a, 0), P(1.36, a, -0.02), P(1.36, b, -0.02), P(1.2, b, 0)], 2, a); }
  for (const x of [-0.62, 0.62]) { // two paper tails
    const t = new THREE.Group(); t.position.set(x, -1.24, 0); for (let i = 0; i < 9; i++) { const s = mesh(new THREE.BoxGeometry(0.022, 0.62 + (i % 2) * 0.1, 0.004), std(i % 2 ? "#e8d5ae" : "#c8402f", 0.8, 0, { emissive: i % 2 ? "#7a6235" : "#6a140c", emissiveIntensity: 0.7 }), [(i - 4) * 0.033, -0.34, 0], false); t.add(s); } t.add(mesh(new THREE.SphereGeometry(0.075, 16, 12), brass)); parol.add(t); t.userData.tail = true;
  }
  parol.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.2, 5), brass, [0, 1.95, 0], false));
  const halo = glowSprite("#ffb060", 5.2, 0.3); halo.position.z = -0.1; parol.add(halo);
  parol.scale.setScalar(small ? 0.7 : 0.8);

  // String lights along the back of the desk, down the side and around the keyboard mat.
  const line = new THREE.CatmullRomCurve3([[-5.2, 0.05, -3.2], [-3.4, 0.05, -2.6], [-1.1, 0.05, -2.6], [0.8, 0.05, -2.9], [3.2, 0.05, -2.5], [4.75, 0.05, -1.9], [4.55, 0.05, 0.4], [4.85, 0.05, 1.9], [3.9, 0.05, 2.95], [1.4, 0.05, 2.85], [-0.9, 0.05, 2.95], [-1.4, 0.05, 2.1]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
  group.add(mesh(new THREE.TubeGeometry(line, 150, 0.013, 5), std("#1d2a1f", 0.8)));
  const N = small ? 46 : 84, tip = new THREE.SphereGeometry(0.036, 10, 8); tip.scale(1, 1.5, 1);
  const bulbs = new THREE.InstancedMesh(tip, new THREE.MeshBasicMaterial(), N), m = new THREE.Matrix4(), c = new THREE.Color(); bulbs.frustumCulled = false;
  for (let i = 0; i < N; i++) { const p = line.getPointAt(i / (N - 1)); bulbs.setMatrixAt(i, m.makeRotationZ((i % 2 ? 1 : -1) * 0.9).setPosition(p.x, p.y + 0.035, p.z + (i % 2 ? 0.05 : -0.05))); bulbs.setColorAt(i, c.set("#fff")); }
  group.add(bulbs);

  // Snow only exists inside the globe. The little house sits under a palm.
  const globe = new THREE.Group(); globe.position.set(-0.5, 0, -0.05); globe.scale.setScalar(0.64); group.add(globe);
  const wood = std("#5a3420", 0.5), snow = std("#f3f1ec", 0.9);
  globe.add(mesh(new THREE.LatheGeometry([[0, 0], [0.62, 0], [0.64, 0.06], [0.54, 0.22], [0.5, 0.26], [0, 0.26]].map(([x, y]) => new THREE.Vector2(x, y)), 48), wood), mesh(new THREE.TorusGeometry(0.5, 0.025, 10, 48).rotateX(Math.PI / 2), brass, [0, 0.27, 0]));
  const hill = new THREE.SphereGeometry(0.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2); hill.scale(1, 0.26, 1); globe.add(mesh(hill, snow, [0, 0.3, 0]));
  globe.add(mesh(rbox(0.3, 0.2, 0.24, 0.012), std("#b8764a", 0.8), [-0.08, 0.52, 0.02]), mesh(new THREE.ConeGeometry(0.27, 0.17, 4).rotateY(Math.PI / 4), snow, [-0.08, 0.7, 0.02]), mesh(new THREE.BoxGeometry(0.06, 0.08, 0.01), glow("#ffbf66", 2.2), [-0.14, 0.52, 0.143], false), mesh(new THREE.BoxGeometry(0.06, 0.08, 0.01), glow("#ffbf66", 2.2), [-0.02, 0.52, 0.143], false));
  globe.add(mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.46, 8), wood, [0.23, 0.63, 0.02])); for (let i = 0; i < 7; i++) { const l = mesh(new THREE.SphereGeometry(0.14, 10, 6), std("#3d6b45", 0.7), [0.23, 0.86, 0.02]); l.scale.set(1, 0.08, 0.24); l.rotation.set(0, (i / 7) * Math.PI * 2, -0.42); l.translateX(0.1); globe.add(l); }
  const glass = mesh(new THREE.SphereGeometry(0.58, 48, 32), new THREE.MeshPhysicalMaterial({ color: "#dfe9f2", transparent: true, opacity: 0.16, roughness: 0.04, clearcoat: 1, depthWrite: false }), [0, 0.76, 0], false); globe.add(glass);
  const F = 90, flakes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.009, 6, 5), new THREE.MeshBasicMaterial({ color: "#ffffff" }), F), fp = Array.from({ length: F }, () => ({ a: rnd() * 6.28, r: Math.sqrt(rnd()) * 0.46, y: rnd() })); flakes.frustumCulled = false; globe.add(flakes); let shake = 0;

  const carrier = new THREE.Group(), paper = std("#c23a2a", 0.5, 0, { emissive: "#c23a2a", emissiveIntensity: 0.5 }), ribbon = glow("#ffc95c", 1.7);
  carrier.add(mesh(rbox(0.46, 0.4, 0.46, 0.03), paper, [0, 0, 0], false), mesh(rbox(0.08, 0.41, 0.47, 0.01), ribbon, [0, 0, 0], false), mesh(rbox(0.47, 0.41, 0.08, 0.01), ribbon, [0, 0, 0], false)); for (const s of [-1, 1]) { const l = mesh(new THREE.TorusGeometry(0.075, 0.02, 8, 18), ribbon, [s * 0.07, 0.25, 0], false); l.rotation.z = s * 0.7; carrier.add(l); }
  group.userData.carrier = carrier;

  const code = "0120"; // points, inner star, ring, light pattern
  const cols = [0, 1, 2].map(() => new THREE.Color()), read = () => cols.forEach((k, i) => k.set(COLOURS[Number(code[i])]![1])); read();
  const hotspots: Hotspot[] = [
    { id: "globe", label: "Shake the snow globe", zone: "desk", at: () => globe.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.7, 0)), visible: () => true, press: () => { shake = 1; } },
  ];

  return {
    group, hotspots,
    update({ t, dt }) {
      const pattern = Number(code[3]);
      for (const p of panels) {
        // Slow by design: the fastest pattern changes less than twice a second.
        const k = pattern === 0 ? 0.92 + 0.08 * Math.sin(t * 1.1) : pattern === 1 ? 0.42 + 0.58 * Math.pow(0.5 + 0.5 * Math.cos(p.a + p.part * 0.9 - t * 2.4), 2) : 0.55 + 0.45 * Math.sin(t * 2.6 + p.a * 7 + p.part * 2);
        p.mat.color.copy(cols[p.part]!).multiplyScalar((p.part === 1 ? 1.75 : 1.35) * k);
      }
      c.copy(cols[0]!).lerp(cols[1]!, 0.5); (halo.material as THREE.SpriteMaterial).color.copy(c); world.accent.color.copy(c); world.accent.position.copy(parol.position); world.accent.position.z += 0.75; world.accent.intensity = 20 + (pattern ? 4 * Math.sin(t * 2.2) : 0);
      parol.rotation.set(0, Math.sin(t * 0.4) * 0.16 - 0.1, Math.sin(t * 0.62) * 0.022); parol.children.forEach((o) => { if (o.userData.tail) o.rotation.z = Math.sin(t * 0.9 + o.position.x) * 0.05; });
      for (let i = 0; i < N; i++) bulbs.setColorAt(i, c.copy(i % 3 ? cols[1]! : cols[i % 2]!).multiplyScalar(0.7 + 1.1 * (0.5 + 0.5 * Math.sin(t * 1.5 + i * 0.9)))); bulbs.instanceColor!.needsUpdate = true;
      shake = Math.max(0, shake - dt * 0.55); globe.rotation.z = Math.sin(t * 26) * 0.06 * Math.max(0, shake - 0.6);
      fp.forEach((f, i) => { f.y -= dt * (0.05 + (i % 5) * 0.012); f.y += shake * dt * 2.2 * ((i % 7) / 7); if (f.y < 0.12) f.y = 0.98; if (f.y > 1) f.y = 0.3; f.a += dt * (0.12 + shake * 3); const h = (f.y - 0.5) * 1.04, r = f.r * Math.sqrt(Math.max(0.02, 1 - Math.pow(h / 0.55, 2))); flakes.setMatrixAt(i, m.makeTranslation(Math.cos(f.a) * r, 0.76 + h, Math.sin(f.a) * r)); }); flakes.instanceMatrix.needsUpdate = true;
    },
    act() { shake = 1; },
    sound: (ac) => melody(ac, [[0, 523], [1, 659], [2, 784], [3, 1047], [4.5, 988], [5, 784], [6, 880], [7, 698], [8, 784], [10, 659], [11, 587], [12, 523], [13, 659], [14, 587]], 0.42, 16, "sine", 0.05),
    dispose() { /* everything lives in the group, which the core frees */ },
  };
};
export default christmas;
