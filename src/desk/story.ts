import gsap from "gsap";
import { GAP, MACHINE_AT } from "./machine";

/** Everything the scroll controls. One timeline moves these numbers, forwards and backwards. */
export interface Shot { x: number; y: number; z: number; tx: number; ty: number; tz: number; fov: number; sx: number; sy: number }
export interface State extends Shot { open: number; at: number; done: number; apart: number; order: number; glide: number }

export type Zone = "desk" | "machine" | "gallery" | "keys";
export const CUTS: [until: number, zone: Zone][] = [[2.5, "desk"], [7.5, "machine"], [12.5, "gallery"], [15.5, "keys"], [99, "desk"]];
export const zoneAt = (t: number): Zone => CUTS.find(([u]) => t < u)![1];
export const GALLERY_X = (i: number) => 60 + i * 9;

/** Where each part of the page sits on the timeline: selector, top or end of the block, time. */
export const MARKS: [string, "top" | "end", number][] = [
  ["#top", "top", 0], ["#message", "top", 1], ["#message", "end", 1.5], ["#system", "top", 2], ["#system", "end", 7], ["#featured", "top", 8], ["#featured", "end", 12],
  ["#stack", "top", 13.4], ["#stack", "end", 15], ["#contact", "top", 17], ["#contact", "end", 17.2],
];

const shot = (p: [number, number, number], q: [number, number, number], fov: number, sx = 0, sy = 0): Shot => ({ x: p[0], y: p[1], z: p[2], tx: q[0], ty: q[1], tz: q[2], fov, sx, sy });
const M = MACHINE_AT.y;
// The middle of the laptop screen, and the way it faces. The camera flies in along that line.
const SC = [1.36, 1.1, -2.15] as const, N = [-0.047, 0.32, 0.945] as const;
const along = (d: number): [number, number, number] => [SC[0] + N[0] * d, SC[1] + N[1] * d, SC[2] + N[2] * d];

export function buildStory(tall: boolean) {
  const s: State = { ...shot([0, 0, 0], [0, 0, 0], 34), open: 0, at: 0, done: 0, apart: 0, order: 0, glide: 0 };
  const tl = gsap.timeline({ paused: true, defaults: { ease: "sine.inOut" } });
  const hero = tall ? shot([-0.14, 4.4, 12.7], [0.36, 1.8, -0.6], 42, 0, 0.225) : shot([0.5, 3.3, 9.7], [1.35, 1.75, -0.8], 34, 0.185, 0.045);
  const layer = (i: number) => { const y = M + (2 - i) * GAP; return tall ? shot([4.6, y + 3.3, 9.6], [0, y + 0.1, 0], 40, 0, 0.17) : shot([4.3 + (i % 2) * 1.1, y + 2.25, 6.6 - (i % 2) * 0.7], [0, y + 0.12, 0], 36, 0.17, 0); };
  const keys: [number, Shot, string?][] = [
    [0, hero], [0.35, hero],
    [1, tall ? shot([-1.95, 1.75, 5.3], [-1.32, 0.92, 1.0], 38, 0, 0.14) : shot([-2.0, 1.7, 4.5], [-1.32, 0.94, 1.0], 34, 0.17, 0)],
    [1.5, tall ? shot([-1.85, 1.5, 4.5], [-1.34, 0.94, 1.0], 38, 0, 0.14) : shot([-1.9, 1.45, 3.9], [-1.34, 0.95, 1.0], 34, 0.17, 0)],
    [2.1, shot(along(tall ? 5.4 : 3.6), [...SC], 36, 0, 0)],
    [2.499, shot(along(0.05), along(-1), 36, 0, 0), "power2.in"],
    [2.5, shot([0, M + 6.75, 1.1], [0, M + 6.7, 0], 36, 0, 0), "none"],
    [3, tall ? shot([4.2, M + 9.4, 9.4], [0, M + 5.4, 0], 40, 0, 0.13) : shot([3.6, M + 8.4, 7.6], [0, M + 5.4, 0], 36, 0.17, 0), "power2.out"],
    ...[0, 1, 2, 3, 4].map((i): [number, Shot] => [3.35 + i * 0.68, layer(i)]),
    [6.7, tall ? shot([5.8, M + 3.6, 10.6], [0, M - 0.1, 0], 40, 0, 0.12) : shot([5.2, M + 3.1, 8.4], [0, M - 0.1, 0], 36, 0.17, 0)],
    [7.499, tall ? shot([6.4, M + 3.2, 10.8], [0, M, 0], 40, 0, 0.12) : shot([6, M + 2.7, 8.4], [0, M, 0], 36, 0.17, 0)],
    [7.5, room(0, -1.2), "none"], [8, room(0, 0)], [8.35, room(0, 0.1)], [8.75, room(1, 0)], [9.35, room(1, 0.1)], [9.75, room(2, 0)], [10.3, room(2, 0.1)], [10.7, room(3, 0)], [11.3, room(3, 0.1)], [11.7, room(4, 0)], [12.499, room(4, 0.2)],
    [12.5, bench(-0.8, 0), "none"], [13.4, bench(0, 0)], [13.95, bench(1, 1)], [14.6, bench(0.6, 1)], [15, bench(0, 0)], [15.499, bench(-0.3, 0)],
    [15.5, wide(1), "none"], [16, wide(0)], [16.3, wide(0)],
    [16.6, tall ? shot([-1.95, 2.9, 6.1], [-1.2, 1.05, 0.9], 38, 0, 0.15) : shot([-2.1, 2.9, 6.2], [-1.05, 1.1, 0.6], 34, 0.17, 0)],
    [17.2, tall ? shot([-1.95, 2.7, 5.2], [-1.3, 0.98, 1.0], 38, 0, 0.15) : shot([-2.15, 2.65, 4.9], [-1.24, 1.0, 0.9], 34, 0.18, 0)],
  ];
  function room(i: number, back: number): Shot { const x = GALLERY_X(i), k = i % 2 ? -1 : 1; return tall ? shot([x + k * 0.4, 0.5, 14.6 + back], [x, 0.1, 0], 38, 0, 0.255) : shot([x - 1.5 * k + back * 0.6, 0.35, 8.6 + back], [x, 0.05, 0], 36, 0.165, 0); }
  function bench(o: number, k: number): Shot { const y = 0.1 + k * 1.05; return tall ? shot([3.0 + o * 0.5, y + 3.0, 1.55 + 9.6 + k * 1.6], [1.45, y, 1.55], 38, 0, 0.245) : shot([3.4 + o * 0.7, y + 2.0 - k * 0.5, 1.55 + 5.2 + k * 1.2], [1.45, y, 1.55], 34, 0.17, 0); }
  function wide(o: number): Shot { return tall ? shot([-0.1, 4.4 + o, 12.6], [0.55, 1.9, -0.6], 40, 0, 0.255) : shot([2.6 + o, 3.9, 10.6], [1.0, 1.85, -0.8], 34, 0.195, 0.03); }

  Object.assign(s, keys[0]![1]);
  for (let i = 1; i < keys.length; i++) { const [t, to, ease] = keys[i]!, from = keys[i - 1]![0]; tl.to(s, { ...to, duration: Math.max(0.001, t - from), ease: ease ?? "sine.inOut" }, from); }
  tl.to(s, { order: 1, duration: 0.2 }, 0.55);
  tl.to(s, { glide: 1, duration: 0.75, ease: "power1.inOut" }, 1.5);
  tl.to(s, { open: 1, duration: 0.7, ease: "power2.inOut" }, 2.52);
  for (let i = 0; i < 5; i++) tl.to(s, { at: i + 1, duration: 0.58, ease: "none" }, 3.02 + i * 0.68);
  tl.to(s, { open: 0, duration: 0.5, ease: "power3.inOut" }, 6.42).to(s, { done: 1, duration: 0.3 }, 6.3);
  tl.to(s, { apart: 1, duration: 0.5, ease: "power2.inOut" }, 13.45).to(s, { apart: 0, duration: 0.32, ease: "power3.in" }, 14.68);
  return { state: s, timeline: tl };
}
