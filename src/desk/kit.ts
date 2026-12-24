import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/* One unit is 10 cm, so a 32 cm keyboard is 3.2 units wide. */

export const damp = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt));
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
/** 0 before a, 1 after b, eased between. */
export const ramp = (n: number, a: number, b: number) => { const x = clamp01((n - a) / (b - a)); return x * x * (3 - 2 * x); };

/** The same "random" numbers on every visit, so the desk never rearranges itself. */
export function seeded(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export const std = (color: THREE.ColorRepresentation, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

/** A material that gives off light. Values above 1 are what the bloom pass picks up. */
export const glow = (color: THREE.ColorRepresentation, power = 1.6) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });

export const rbox = (w: number, h: number, d: number, r = 0.03, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, r);

export function roundRect(w: number, d: number, r: number) {
  const s = new THREE.Shape(), x = w / 2, y = d / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** A flat slab with rounded corners and a machined edge. Bottom at y 0. Parts only a few pixels wide use tiny, which has a tenth of the triangles. */
export function slab(w: number, h: number, d: number, r: number, bevel = 0.012, holes: THREE.Path[] = [], tiny = false) {
  const shape = roundRect(w - bevel * 2, d - bevel * 2, Math.max(0.01, r - bevel));
  shape.holes.push(...holes);
  const g = new THREE.ExtrudeGeometry(shape, { depth: h - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: tiny ? 1 : 3, curveSegments: tiny ? 3 : 10 });
  g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0);
  return g;
}

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], at: [number, number, number] = [0, 0, 0], cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...at); m.castShadow = cast; m.receiveShadow = true;
  return m;
}

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, colour = true) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext("2d")!;
  draw(c);
  const tex = new THREE.CanvasTexture(canvas);
  if (colour) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export const cable = (points: [number, number, number][], radius: number, mat: THREE.Material) =>
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), points.length * 10, radius, 7), mat);

/** Frees everything a group holds on the graphics card. */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    for (const mat of [m.material ?? []].flat()) {
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
      mat.dispose();
    }
    if (o instanceof THREE.InstancedMesh) o.dispose();
    if ((o as THREE.Light).isLight) (o as THREE.PointLight).dispose?.();
  });
  root.removeFromParent();
}

/** Soft round glow, used where a bloom pass would cost too much. */
let halo: THREE.Texture | null = null;
export function glowSprite(color: THREE.ColorRepresentation, size: number, opacity = 0.5) {
  halo ??= canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.38)"); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}
