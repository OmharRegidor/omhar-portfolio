import * as THREE from "three";
import { canvasTexture, glow, glowSprite, mesh, std } from "../kit";
import type { EventFactory, Hotspot } from "../types";

/** The carved face, drawn once and used as holes in the skin: round surprised eyes and a wide, uneven smile. */
const face = () => canvasTexture(1024, 512, (c) => {
  c.fillStyle = "#fff"; c.fillRect(0, 0, 1024, 512); c.fillStyle = "#000"; c.translate(-512, -34);
  const eye = (x: number, y: number, r: number, tilt: number) => { c.save(); c.translate(x, y); c.rotate(tilt); c.beginPath(); c.moveTo(-r, r * 0.5); c.quadraticCurveTo(-r * 0.7, -r, r * 0.1, -r); c.quadraticCurveTo(r, -r * 0.8, r, r * 0.5); c.quadraticCurveTo(0, r * 0.82, -r, r * 0.5); c.fill(); c.restore(); };
  eye(690, 222, 31, -0.12); eye(846, 218, 36, 0.14);
  c.beginPath(); c.moveTo(768, 252); c.lineTo(784, 280); c.lineTo(752, 279); c.fill();
  c.beginPath(); c.moveTo(652, 300); c.quadraticCurveTo(768, 352, 890, 292); c.quadraticCurveTo(872, 372, 768, 384); c.quadraticCurveTo(674, 374, 652, 300); c.fill();
  c.fillStyle = "#fff"; c.fillRect(716, 312, 28, 30); c.fillRect(812, 306, 26, 31); c.fillRect(764, 356, 30, 34);
}, false);

const halloween: EventFactory = ({ world, say, small }) => {
  const group = new THREE.Group();
  const pumpkin = new THREE.Group(); pumpkin.position.set(-0.8, 0, 2.05); pumpkin.scale.setScalar(0.8); group.add(pumpkin);
  const bend = (r: number) => { const g = new THREE.SphereGeometry(r, 110, 64), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), rib = 1 - 0.075 * Math.pow(Math.abs(Math.cos(a * 5)), 6), dent = 1 - 0.3 * Math.exp(-(x * x + z * z) / (r * r * 0.07)); p.setXYZ(i, x * rib, y * 0.8 * dent, z * rib); } g.computeVertexNormals(); return g; };
  const holes = face(), skin = std("#d96a1c", 0.52, 0, { alphaMap: holes, alphaTest: 0.5, side: THREE.FrontSide }), flesh = std("#ffb347", 0.8, 0, { emissive: "#ff8a1f", emissiveIntensity: 1.5, side: THREE.BackSide });
  const shell = mesh(bend(0.78), skin, [0, 0.6, 0]), inner = mesh(bend(0.7), flesh, [0, 0.6, 0], false); pumpkin.rotation.set(-0.16, 0.12, 0);
  const stalkPath = new THREE.CatmullRomCurve3([[0, 1.0, 0], [0.02, 1.2, 0], [0.12, 1.34, 0.03], [0.24, 1.38, 0.05]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
  const spill = glowSprite("#ff8a2e", 2.3, 0.26); spill.position.set(0.2, 0.55, 0.9);
  pumpkin.add(shell, inner, mesh(new THREE.TubeGeometry(stalkPath, 18, 0.075, 9), std("#5c5a2c", 0.85)), spill);

  // Fog: two flat sheets of moving noise just above the wood.
  const uniforms = { t: { value: 0 }, k: { value: 1 } };
  const fogMat = new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: `varying vec2 v; uniform float t,k; float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){ vec2 p=v*vec2(9.,4.5); float a=n(p+vec2(t*.12,t*.03))*.6+n(p*2.1-vec2(t*.09,0.))*.4; float e=smoothstep(0.,.22,v.x)*smoothstep(1.,.78,v.x)*smoothstep(0.,.25,v.y)*smoothstep(1.,.7,v.y); gl_FragColor=vec4(.56,.66,.8,smoothstep(.36,.86,a)*.3*e*k); }` });
  for (const y of small ? [0.16] : [0.12, 0.34]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(17, 7.6), fogMat); f.rotation.x = -Math.PI / 2; f.position.y = y; f.renderOrder = 5; group.add(f); }
  const moon = glowSprite("#dfe8ff", 1.5, 0.35); moon.position.set(3.75, 5.0, -4.2); group.add(moon);

  // The ghost: a soft sheet of light that also carries the order through the machine.
  const makeGhost = () => {
    const g = new THREE.Group(), prof: THREE.Vector2[] = []; for (let i = 0; i <= 18; i++) { const u = i / 18; prof.push(new THREE.Vector2(0.04 + 0.27 * Math.pow(Math.sin(Math.min(1, u * 1.55) * Math.PI * 0.5), 0.8) + 0.05 * u * u, 0.34 - u * 0.72)); }
    const mat = new THREE.ShaderMaterial({ uniforms: { t: uniforms.t }, transparent: true, side: THREE.DoubleSide, depthWrite: false, vertexShader: "uniform float t; varying vec3 n; varying float y; void main(){ vec3 p=position; y=uv.y; float a=atan(p.z,p.x); p.xz*=1.+.1*smoothstep(.55,1.,uv.y)*sin(a*6.+t*2.4); p.y+=.05*smoothstep(.6,1.,uv.y)*sin(a*6.+t*2.4); n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }", fragmentShader: "varying vec3 n; varying float y; void main(){ float f=1.-abs(n.z); gl_FragColor=vec4(mix(vec3(.8,1.,.93),vec3(.5,1.05,.86),f)*(.74+f*.5),(.62+f*.34)*smoothstep(1.04,.72,y)); }" });
    g.add(mesh(new THREE.LatheGeometry(prof, 48), mat, [0, 0, 0], false)); const ink = std("#12211d", 0.9);
    for (const x of [-0.09, 0.09]) { const e = mesh(new THREE.SphereGeometry(0.034, 14, 12), ink, [x, 0.13, 0.225], false); e.scale.set(1, 1.35, 0.6); g.add(e); } const mouth = mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 16, Math.PI), ink, [0, 0.055, 0.255], false); mouth.rotation.z = Math.PI; g.add(mouth, glowSprite("#8ff0cf", 1.5, 0.34));
    return g;
  };
  const ghost = makeGhost(); group.add(ghost);
  const carrier = makeGhost(); carrier.scale.setScalar(1.25); group.userData.carrier = carrier;

  // Three small spiders on the circuit board, found when the keyboard comes apart.
  const board = world.keyboard.layers[3]!, body = std("#0c0c0d", 0.35, 0.2), found = [false, false, false]; let show = -1;
  const bugs = [[-1.12, 0.22, 0.4], [0.62, -0.3, 2.2], [1.3, 0.4, 4.1]].map(([x, z, r]) => {
    const s = new THREE.Group(); s.position.set(x!, 0.15, z!); s.rotation.y = r!; const b = mesh(new THREE.SphereGeometry(0.052, 18, 14), body, [0, 0.02, 0.03]); b.scale.set(1, 0.8, 1.2);
    s.add(b, mesh(new THREE.SphereGeometry(0.03, 14, 12), body, [0, 0.016, -0.045])); for (const e of [-0.013, 0.013]) s.add(mesh(new THREE.SphereGeometry(0.008, 8, 8), glow("#ff9a3c", 2), [e, 0.028, -0.07], false));
    for (let i = 0; i < 8; i++) { const side = i < 4 ? -1 : 1, a = ((i % 4) - 1.5) * 0.44, up = new THREE.Vector3(side * 0.075, 0.07, a * 0.13), end = new THREE.Vector3(side * 0.14, -0.045, a * 0.28); s.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.02, a * 0.05), up, end]), 8, 0.0065, 5), body)); }
    s.scale.setScalar(1.35); board.add(s); return s;
  });
  const hotspots: Hotspot[] = bugs.map((b, i) => ({ id: `bug-${i}`, label: "Catch this bug", zone: "keys", at: () => b.getWorldPosition(new THREE.Vector3()), visible: () => !found[i] && world.keyboard.apart > 0.55, press: () => {
    found[i] = true; const n = found.filter(Boolean).length; say(n === 3 ? "All 3 bugs fixed. That is most of the job." : `${n} of 3 bugs caught`);
    if (n === 3) show = 0;
  } }));

  return {
    group, hotspots,
    update({ t, dt }) {
      uniforms.t.value = t;
      // One soft dip every eight seconds or so. Never a flash.
      const c = t % 8.3; world.flicker = c > 7.2 && c < 8 ? 1 - 0.32 * Math.sin(((c - 7.2) / 0.8) * Math.PI) : 1;
      world.accent.color.set("#ff8f2e"); world.accent.position.set(-0.68, 0.2, 3.4); world.accent.intensity = 2.6 + 0.7 * Math.sin(t * 3.1) + 0.4 * Math.sin(t * 5.3);
      ghost.position.set(1.25 + Math.sin(t * 0.32) * 1.7, 2.35 + Math.sin(t * 0.9) * 0.14, -0.35 + Math.cos(t * 0.32) * 0.5); ghost.rotation.y = Math.cos(t * 0.32) * 0.5;
      carrier.rotation.y = Math.sin(t * 0.8) * 0.4;
      bugs.forEach((b, i) => { const s = found[i] ? Math.max(0, b.scale.x - dt * 5) : 1.35; b.scale.setScalar(Math.max(0.0001, s)); b.visible = s > 0; b.position.y = 0.15 + Math.max(0, Math.sin(t * 5 + i * 2)) * 0.008; });
      if (show >= 0) { show += dt; world.keyboard.wave = world.keyboard.wave < 0 && show < 2.4 ? 0 : world.keyboard.wave; if (show > 5) show = -1; }
    },
    sound(ac) { // wind: filtered noise that rises and falls
      const len = ac.sampleRate * 4, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), depth = ac.createGain(); s.buffer = buf; s.loop = true; f.type = "bandpass"; f.frequency.value = 420; f.Q.value = 2.4; lfo.frequency.value = 0.11; depth.gain.value = 190; lfo.connect(depth).connect(f.frequency); g.gain.value = 0.05; s.connect(f).connect(g).connect(ac.destination); s.start(); lfo.start();
      return () => { g.gain.linearRampToValueAtTime(0, ac.currentTime + 0.3); s.stop(ac.currentTime + 0.4); lfo.stop(ac.currentTime + 0.4); };
    },
    dispose() { world.flicker = 1; world.keyboard.wave = -1; bugs.forEach((b) => b.removeFromParent()); },
  };
};
export default halloween;
