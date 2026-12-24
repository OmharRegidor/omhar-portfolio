import * as THREE from "three";
import { cable, canvasTexture, glow, glowSprite, mesh, rbox, slab, std } from "../kit";
import { laptopScreen, phoneScreen } from "../screens";

/* Each function returns a group standing on y 0. To use a real model instead, put its GLB address in MODELS in world.ts. */

const anodised = () => new THREE.MeshPhysicalMaterial({ color: "#232224", roughness: 0.36, metalness: 0.92, clearcoat: 0.18, clearcoatRoughness: 0.5 });

export function laptop() {
  const g = new THREE.Group(), body = anodised(), screen = laptopScreen();
  g.add(mesh(slab(3.12, 0.1, 2.2, 0.13, 0.022), body, [0, 0.02, 0]));
  const well = mesh(slab(2.74, 0.004, 1.06, 0.05, 0.001), std("#0c0c0d", 0.8), [0, 0.119, -0.36], false);
  const keys = new THREE.InstancedMesh(slab(0.164, 0.014, 0.156, 0.024, 0.005, [], true), std("#17171a", 0.66), 14 * 5 + 1);
  const m = new THREE.Matrix4(); let i = 0;
  for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) keys.setMatrixAt(i++, m.makeTranslation((k - 6.5) * 0.19, 0.122, -0.77 + r * 0.183));
  keys.setMatrixAt(i, m.makeScale(6.3, 1, 1).setPosition(0, 0.122, 0.142));
  keys.receiveShadow = true;
  const pad = mesh(slab(1.3, 0.003, 0.8, 0.05, 0.001), std("#29282b", 0.28, 0.7), [0, 0.119, 0.64], false);
  const feet = [-1.3, 1.3].map((x) => mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 20), std("#0a0a0a", 0.9), [x, 0.01, 0.85], false));
  const lid = new THREE.Group(); lid.position.set(0, 0.125, -1.08);
  const shell = mesh(slab(3.12, 0.045, 2.14, 0.13, 0.016), body, [0, 0, 1.07]);
  const bezel = mesh(slab(3.06, 0.004, 2.08, 0.11, 0.001), std("#050505", 0.22, 0.1), [0, -0.005, 1.07], false);
  const glass = mesh(new THREE.PlaneGeometry(2.94, 1.86), screen.material, [0, -0.0072, 1.04], false); glass.rotation.set(Math.PI / 2, 0, 0);
  (screen.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide;
  lid.add(shell, bezel, glass);
  g.add(well, keys, pad, ...feet, lid);
  return { group: g, lid, glass, screen };
}

export function oldLaptop() {
  const g = new THREE.Group(), shell = std("#1a1a1b", 0.78, 0.05);
  g.add(mesh(slab(3.38, 0.12, 2.32, 0.06, 0.016), shell, [0, 0.03, 0]));
  g.add(mesh(slab(3.0, 0.004, 1.02, 0.04, 0.001), std("#0d0d0e", 0.9), [0, 0.15, -0.3], false));
  const keys = new THREE.InstancedMesh(slab(0.176, 0.026, 0.164, 0.03, 0.008, [], true), std("#232325", 0.62), 78), m = new THREE.Matrix4();
  for (let i = 0; i < 78; i++) keys.setMatrixAt(i, m.makeTranslation(((i % 15) - 7) * 0.197, 0.152, -0.7 + Math.floor(i / 15) * 0.192));
  keys.castShadow = true; keys.count = 75; g.add(keys);
  const nub = mesh(new THREE.SphereGeometry(0.046, 20, 14), std("#ff3b28", 0.72, 0, { emissive: "#ff3b28", emissiveIntensity: 0.5 }), [-0.1, 0.19, -0.22]); nub.scale.y = 0.72; g.add(nub);
  g.add(mesh(slab(1.02, 0.01, 0.56, 0.03, 0.003), std("#202022", 0.5), [-0.1, 0.149, 0.72], false));
  for (const x of [-0.42, -0.1, 0.22]) g.add(mesh(slab(0.3, 0.02, 0.1, 0.02, 0.005), std("#2a2a2c", 0.6), [x, 0.149, 0.34], false));
  const lid = new THREE.Group(); lid.position.set(0, 0.15, -1.13); lid.rotation.x = -1.95;
  lid.add(mesh(slab(3.38, 0.07, 2.28, 0.06, 0.014), shell, [0, 0, 1.14]), mesh(new THREE.BoxGeometry(3.06, 0.004, 1.76), std("#08090a", 0.16, 0.3), [0, -0.004, 1.2], false));
  g.add(lid);
  return { group: g, lid };
}

export function phone() {
  const g = new THREE.Group(), screen = phoneScreen(), tilt = new THREE.Group();
  const body = mesh(slab(0.78, 0.075, 1.6, 0.12, 0.018), std("#1c1b1c", 0.3, 0.8), [0, 0, 0]);
  const glass = mesh(new THREE.PlaneGeometry(0.72, 1.5), screen.material, [0, 0.077, 0], false); glass.rotation.x = -Math.PI / 2;
  screen.material.transparent = true;
  tilt.add(body, glass); tilt.rotation.x = 1.12; tilt.position.set(0, 0.86, 0);
  const metal = std("#3a3735", 0.38, 0.85);
  const back = mesh(slab(0.56, 0.05, 1.2, 0.08, 0.012), metal, [0, 0.62, -0.13]); back.rotation.x = 1.12;
  g.add(tilt, back, mesh(slab(0.72, 0.05, 0.86, 0.12, 0.014), metal, [0, 0, 0.02]), mesh(rbox(0.56, 0.07, 0.12, 0.025), metal, [0, 0.1, 0.36]));
  return { group: g, tilt, screen, glass };
}

export function mouse() {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(0.5, 40, 28), p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), sq = (v: number) => Math.sign(v) * Math.pow(Math.abs(v) * 2, 0.78) / 2;
    p.setXYZ(i, sq(x) * 0.62 * (1 - 0.12 * Math.cos(z * 5)), Math.max(0, y + 0.02) * 0.74 * (1 - z * 0.34), sq(z) * 1.12);
  }
  geo.computeVertexNormals();
  g.add(mesh(geo, std("#1d1c1c", 0.5, 0.1), [0, 0.01, 0]));
  const seam = mesh(new THREE.BoxGeometry(0.008, 0.16, 0.44), std("#050505", 1), [0, 0.27, -0.28], false); seam.rotation.x = -0.32;
  const wheel = mesh(new THREE.TorusGeometry(0.056, 0.026, 12, 24), std("#4d4844", 0.7), [0, 0.325, -0.26]); wheel.rotation.y = Math.PI / 2;
  g.add(seam, wheel, mesh(rbox(0.05, 0.03, 0.08, 0.012), std("#ff5b45", 0.5), [0, 0.37, -0.1], false));
  return { group: g };
}

export function mug() {
  const pts = [[0, 0], [0.33, 0], [0.37, 0.03], [0.385, 0.12], [0.39, 0.86], [0.38, 0.9], [0.355, 0.89], [0.345, 0.84], [0.335, 0.12], [0.3, 0.07], [0, 0.07]].map(([x, y]) => new THREE.Vector2(x, y));
  const ware = new THREE.MeshPhysicalMaterial({ color: "#d9d0c1", roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const g = new THREE.Group(), coffee = mesh(new THREE.CircleGeometry(0.338, 40), std("#1d0f08", 0.12), [0, 0.72, 0], false); coffee.rotation.x = -Math.PI / 2;
  const handle = mesh(new THREE.TorusGeometry(0.22, 0.05, 14, 32, Math.PI * 1.08), ware, [0.37, 0.46, 0]); handle.rotation.z = -Math.PI * 0.54;
  g.add(mesh(new THREE.LatheGeometry(pts, 56), ware), handle, coffee);
  return { group: g };
}

export function lamp() {
  const g = new THREE.Group(), black = std("#171616", 0.42, 0.55), brass = std("#b08a52", 0.3, 0.95), up = new THREE.Vector3(0, 1, 0);
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) => {
    const d = b.clone().sub(a), m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 14), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(up, d.normalize()); return m;
  };
  const A = new THREE.Vector3(0, 0.12, 0), B = new THREE.Vector3(-0.62, 2.3, 0), C = new THREE.Vector3(1.15, 3.62, 0.5);
  g.add(mesh(new THREE.LatheGeometry([[0, 0], [0.62, 0], [0.64, 0.03], [0.6, 0.08], [0.12, 0.13], [0, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 48), black));
  for (const o of [-0.05, 0.05]) { const v = new THREE.Vector3(0, 0, o); g.add(rod(A.clone().add(v), B.clone().add(v), 0.022, black), rod(B.clone().add(v), C.clone().add(v), 0.022, black)); }
  for (const p of [A, B, C]) { const j = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 24), brass); j.rotation.x = Math.PI / 2; j.position.copy(p); g.add(j); }
  const head = new THREE.Group(); head.position.copy(C); head.rotation.set(0.32, 0, 0.36);
  const shade = new THREE.LatheGeometry([[0.1, 0.12], [0.16, 0.1], [0.2, -0.05], [0.46, -0.5], [0.48, -0.52], [0.455, -0.5], [0.18, -0.06], [0.1, 0.04]].map(([x, y]) => new THREE.Vector2(x, y)), 56);
  const inside = std("#e8d3b4", 0.7, 0, { side: THREE.DoubleSide, emissive: "#ffb56b", emissiveIntensity: 0.5 });
  const bulb = mesh(new THREE.SphereGeometry(0.13, 24, 18), glow("#ffd9a8", 2.4), [0, -0.27, 0], false);
  const cone = mesh(new THREE.CylinderGeometry(0.19, 0.45, 0.44, 48, 1, true), inside, [0, -0.275, 0], false);
  const halo = glowSprite("#ffb36b", 2.1, 0.3); halo.position.set(0, -0.45, 0);
  const s = mesh(shade, std("#1b1a1a", 0.4, 0.5, { side: THREE.DoubleSide })); s.castShadow = false;
  head.add(s, cone, bulb, halo); g.add(head);
  return { group: g, head, bulb: bulb.material as THREE.MeshBasicMaterial, inside, halo: halo.material };
}

export function cables() {
  const black = std("#141313", 0.62), g = new THREE.Group();
  g.add(cable([[3.35, 0.1, 0.98], [3.42, 0.03, 0.3], [3.15, 0.03, -0.7], [3.7, 0.03, -1.9], [3.3, 0.03, -3.2]], 0.022, black));
  g.add(cable([[1.0, 0.1, 0.86], [0.9, 0.03, 0.72], [-0.5, 0.03, 0.62], [-0.8, 0.03, -0.6], [-0.35, 0.03, -2.0], [0.6, 0.03, -3.2]], 0.026, std("#3b3633", 0.8)));
  g.add(cable([[-0.36, 0.09, -1.2], [-0.62, 0.03, -1.25], [-0.9, 0.03, -2.1], [-1.4, 0.03, -3.3]], 0.024, black));
  return g;
}

export function deskTop() {
  const wood = canvasTexture(1024, 1024, (c) => {
    c.fillStyle = "#4b3223"; c.fillRect(0, 0, 1024, 1024);
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 620; i++) {
      const y = rnd() * 1024, a = 3 + rnd() * 16, w = 0.5 + rnd() * 2.2;
      c.strokeStyle = rnd() > 0.45 ? `rgba(24,13,8,${0.08 + rnd() * 0.24})` : `rgba(150,102,66,${0.04 + rnd() * 0.12})`; c.lineWidth = w;
      c.beginPath(); for (let x = 0; x <= 1024; x += 32) c.lineTo(x, y + Math.sin(x / 210 + y / 90) * a + Math.sin(x / 60 + y) * 1.2); c.stroke();
    }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(1 / 9, 1 / 4.5); // extruded shapes use world units
  const g = new THREE.Group();
  const top = mesh(slab(18, 0.34, 8, 0.16, 0.05), std("#ffffff", 0.5, 0, { map: wood }), [0, -0.34, 0]); top.castShadow = false;
  const felt = canvasTexture(256, 256, (c) => { let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); c.fillStyle = "#2a2725"; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { c.fillStyle = r() > 0.5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.12)"; c.fillRect(r() * 256, r() * 256, 1.5, 1.5); } });
  felt.wrapS = felt.wrapT = THREE.RepeatWrapping; felt.repeat.set(1, 1);
  g.add(top, mesh(slab(5.9, 0.024, 2.2, 0.14, 0.008), std("#ffffff", 0.98, 0, { map: felt }), [1.7, 0, 1.62], false));
  return g;
}

/** The window. Sky, ridge line, stars and sun are drawn by one small shader. */
export function windowWall() {
  const g = new THREE.Group();
  const uniforms = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, ridge: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0.5, 0.5, 0) }, sunColor: { value: new THREE.Color() }, stars: { value: 0 }, t: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 4.2), new THREE.ShaderMaterial({
    uniforms, vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 v; uniform vec3 top,low,ridge,sun,sunColor; uniform float stars,t;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float hill(float x,float s,float a){ return a*(.5+.5*sin(x*s+1.3))+a*.35*sin(x*s*2.7)+a*.12*sin(x*s*9.); }
      void main(){
        vec3 c=mix(low,top,smoothstep(.12,.95,v.y));
        float d=distance(v*vec2(1.29,1.),sun.xy*vec2(1.29,1.));
        c+=sunColor*(smoothstep(.052,.046,d)*sun.z+exp(-d*5.5)*.42*sun.z);
        vec2 g=floor(v*vec2(90.,70.)); float r=h(g);
        c+=stars*step(.986,r)*smoothstep(.3,.6,v.y)*(.5+.4*sin(t*.7+r*90.))*smoothstep(.45,.0,length(fract(v*vec2(90.,70.))-.5));
        float far=.2+hill(v.x,5.,.09); c=mix(c,mix(ridge,low,.42),smoothstep(far+.006,far,v.y));
        float near=.1+hill(v.x+.4,3.1,.08); c=mix(c,ridge,smoothstep(near+.005,near,v.y));
        vec2 k=floor(v*vec2(70.,60.)); c+=stars*vec3(1.,.68,.34)*step(.93,h(k+3.))*step(v.y,near-.012)*smoothstep(.4,.05,length(fract(v*vec2(70.,60.))-.5))*.8;
        gl_FragColor=vec4(c,1.); #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace("gl_FragColor=vec4(c,1.); #include", "gl_FragColor=vec4(c,1.);\n#include"),
  }));
  sky.position.set(0, 0, -0.25); g.add(sky);
  const frame = std("#262220", 0.6, 0.1), bar = (w: number, h: number, x: number, y: number, d = 0.2) => g.add(mesh(rbox(w, h, d, 0.025), frame, [x, y, 0]));
  bar(5.5, 0.17, 0, 2.05); bar(5.5, 0.17, 0, -2.05); bar(0.17, 4.2, -2.68, 0); bar(0.17, 4.2, 2.68, 0); bar(0.09, 4.1, 0, 0, 0.14); bar(5.3, 0.08, 0, 0.62, 0.12); bar(5.9, 0.14, 0, -2.18, 0.5);
  // The wall is four panels around the opening, so light and shadow behave.
  const wall = std("#5d554d", 0.96), W = 26, H = 13;
  const panel = (w: number, h: number, x: number, y: number) => { const p = mesh(new THREE.PlaneGeometry(w, h), wall, [x, y, 0.02], false); g.add(p); };
  panel(W / 2, H, -2.7 - W / 4, 0); panel(W / 2, H, 2.7 + W / 4, 0); panel(5.5, H / 2 - 2, 0, 2.05 + (H / 2 - 2) / 2); panel(5.5, H / 2 - 2, 0, -2.05 - (H / 2 - 2) / 2);
  return { group: g, uniforms };
}
