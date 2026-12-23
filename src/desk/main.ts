import { Canvas } from "./canvas";
import { EVENTS, type EventConfig } from "./events/config";
import { activeEvent, byId } from "./events/dates";
import { cue, soundOn } from "./sound";
import type { Stage } from "./stage";
import type { EventSet } from "./types";

/* The page around the 3D scene. Everything here works without it. */
const $ = <T extends HTMLElement>(s: string, from: ParentNode = document) => from.querySelector<T>(s);
const $$ = <T extends HTMLElement>(s: string, from: ParentNode = document) => [...from.querySelectorAll<T>(s)];
const root = document.documentElement, still = () => root.classList.contains("still"), reduced = matchMedia("(prefers-reduced-motion: reduce)");
const live = $("#say")!, say = (t: string) => { live.textContent = ""; requestAnimationFrame(() => { live.textContent = t; }); };
let stage: Stage | null = null, set: EventSet | null = null, config: EventConfig = byId(root.dataset.event) ?? activeEvent(new Date());

/* events */
const setStill = (e: EventConfig) => $$<HTMLPictureElement>("picture[data-still]").forEach((p) => {
  const scene = p.dataset.still!, base = `/atelier/desk/stills/${e.id}-${scene}`, img = $<HTMLImageElement>("img", p)!, src = $<HTMLSourceElement>("source", p)!;
  if (img.getAttribute("src") === `${base}.webp`) return; src.srcset = `${base}-tall.webp`; img.src = `${base}.webp`;
});
function paint(e: EventConfig) {
  config = e; root.dataset.event = e.id;
  const st = root.style; st.setProperty("--signal", e.palette.signal); st.setProperty("--signal-ink", e.palette.signalInk); st.setProperty("--glow", e.palette.glow); st.setProperty("--base", e.palette.base);
  $<HTMLLinkElement>('link[rel="icon"]')!.href = e.favicon; $<HTMLMetaElement>('meta[name="theme-color"]')!.content = e.palette.base;
  $$("[data-carrier]").forEach((n) => { n.textContent = e.carrierName; });
  setStill(e); buttons();
}
function buttons() {
  const e = config, act = $<HTMLButtonElement>("#act")!, on = !!e.action && !still(); act.hidden = !on; act.textContent = e.action?.label ?? "";
  const wa = $<HTMLAnchorElement>("#ev-wa")!; wa.hidden = !e.whatsapp; if (e.whatsapp) { wa.textContent = e.whatsapp.label; wa.href = `https://wa.me/639506009518?text=${encodeURIComponent(e.whatsapp.text)}`; }
}
const go = (sel: string) => { document.querySelector(sel)?.scrollIntoView({ behavior: "instant", block: "start" }); };
/** Seasons follow the date in Batangas, also on a page that stays open past midnight. An ?event= link stays as it is. */
function follow() {
  const q = new URLSearchParams(location.search); if (q.has("event") || q.has("theme")) return;
  const e = activeEvent(new Date()); if (e.id === config.id) return;
  set = null; tune(); paint(e); void stage?.setEvent(e);
}
setInterval(follow, 60_000); document.addEventListener("visibilitychange", () => { if (!document.hidden) follow(); });
$("#act")!.addEventListener("click", () => { if (config.action?.goto) go(config.action.goto); else set?.act?.(); });

/* the season's own tune, under the clicks, only while the sound is on */
let audio: AudioContext | null = null, stopTune: (() => void) | null = null;
function tune() { stopTune?.(); stopTune = null; if (!soundOn() || !set?.sound) return; audio ??= new AudioContext(); void audio.resume(); stopTune = set.sound(audio); }
addEventListener("desk-sound", tune); addEventListener("pointerdown", () => { if (audio && soundOn()) void audio.resume(); });
document.addEventListener("keydown", (e) => { if (stage && !e.repeat && !(e.target as Element).closest("input, textarea, select, button, a, summary")) cue("type"); });
document.addEventListener("visibilitychange", () => { if (audio) void (document.hidden ? audio.suspend() : audio.resume()); });

/* captions that follow the scroll */
const steps = $$("#system [data-step]"), shots = $$("#featured [data-shot]");
let stepNow = -2, shotNow = -1, layerNow = -1, picked = false;
const mark = (list: HTMLElement[], n: number) => list.forEach((s, i) => s.toggleAttribute("data-on", i === n));
function onTime(t: number) {
  const s = t < 3.12 ? 0 : t < 6.42 ? 1 + Math.min(4, Math.floor((t - 3.12) / 0.68)) : 6; if (s !== stepNow) { if (stepNow > -2 && s > 0) cue(s === 6 && stepNow === 5 ? "success" : "select", { volume: 0.7, direction: s > stepNow ? "forward" : "back" }); stepNow = s; mark(steps, Math.max(0, s)); $("#system")!.dataset.now = String(s); }
  const w = Math.min(shots.length - 1, Math.max(0, Math.round(t - 8.05))); if (w !== shotNow) { if (shotNow > -1) cue("navigate", { volume: 0.5, emphasis: "subtle", direction: w > shotNow ? "forward" : "back" }); shotNow = w; mark(shots, w); }
  if (!picked && t > 13.4 && t < 15.4) layer(Math.min(5, Math.max(0, Math.floor((t - 13.85) / 0.14))));
  root.classList.toggle("past-hero", t > 0.7);
}

/* stack */
const tabs = $$<HTMLButtonElement>("#layers button"), panes = $$("#layers [data-tools]");
function layer(n: number) { if (n === layerNow) return; if (layerNow > -1 && !picked) cue("select", { volume: 0.7 }); layerNow = n; tabs.forEach((b, i) => { b.setAttribute("aria-expanded", String(i === n)); panes[i]!.toggleAttribute("data-on", i === n); }); if (stage) stage.world.keyboard.focus = n; }
tabs.forEach((b, i) => b.addEventListener("click", () => { picked = true; layer(i); })); layer(0);

/* automations */
const flowTabs = $$<HTMLButtonElement>("[data-flow-tab]"), flowPanes = $$("[data-flow]"), run = $<HTMLButtonElement>("#run")!, result = $("#run-result")!; let flow = 0;
const canvas = new Canvas(document.querySelector<SVGSVGElement>("#canvas")!);
const flowSteps = () => $$("li", flowPanes[flow]!);
function step(i: number, total: number) { flowSteps().forEach((li, k) => { li.toggleAttribute("data-done", k <= i); li.toggleAttribute("data-on", k === i); }); if (i === total - 1) { result.textContent = flowPanes[flow]!.dataset.result ?? ""; result.hidden = false; run.textContent = "Run it again"; run.disabled = false; } }
function pickFlow(n: number) { flow = n; flowTabs.forEach((b, i) => b.setAttribute("aria-pressed", String(i === n))); flowPanes.forEach((p, i) => { p.hidden = i !== n; }); flowSteps().forEach((li) => { li.removeAttribute("data-on"); li.removeAttribute("data-done"); }); result.hidden = true; run.textContent = "Run it"; run.disabled = false; canvas.show(n); }
flowTabs.forEach((b, i) => b.addEventListener("click", () => pickFlow(i)));
run.addEventListener("click", () => { pickFlow(flow); run.disabled = true; run.textContent = "Running"; cue("loading"); void canvas.start(); });
canvas.onStep = (i, total) => { cue(i === total - 1 ? "success" : "select", { volume: 0.8 }); step(i, total); };

/* testimonials change only when asked */
const quotes = $$("[data-quote]"), count = $("#q-count")!; let q = 0;
const quote = (n: number) => { q = (n + quotes.length) % quotes.length; quotes.forEach((f, i) => { f.hidden = i !== q; }); count.textContent = `${q + 1} of ${quotes.length}`; };
$("#q-prev")!.addEventListener("click", () => quote(q - 1)); $("#q-next")!.addEventListener("click", () => quote(q + 1)); quote(0);

/* demo clips: a project with a clip gets a silent video, played only on request */
$$("[data-clip]").forEach((slot) => { const src = slot.dataset.clip; if (!src) return; const v = document.createElement("video"); v.src = src; v.muted = v.playsInline = v.controls = v.loop = true; v.preload = "none"; v.poster = slot.dataset.poster ?? ""; slot.append(v); });

/* the clock in Batangas */
const clock = $("#foot-clock") as HTMLTimeElement | null, fmt = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const tick = () => { if (clock) { const d = new Date(); clock.textContent = `${fmt.format(d)} PHT`; clock.dateTime = d.toISOString(); } }; tick(); setTimeout(() => { tick(); setInterval(tick, 60000); }, 60000 - (Date.now() % 60000));

/* pointing at a menu link turns the camera to that part of the room */
const PLACES: Record<string, number> = { "#work": 8.2, "#automations": 4.75, "#stack": 13.95, "/gear": 0.2, "#contact": 17.2 };
addEventListener("desk-menu", (e) => {
  const { open, place } = (e as CustomEvent<{ open: boolean; place: string | null }>).detail;
  if (place) cue("select", { volume: 0.45, emphasis: "subtle" });
  stage?.visit(open, place ? PLACES[place] ?? 0 : null);
});

/* 3D, after the text */
function giveUp() { stage?.stop(); stage = null; root.classList.remove("live", "ready"); root.classList.add("still"); buttons(); }
async function begin() {
  if (still()) return;
  try {
    const { Stage } = await import("./stage"); await document.fonts.ready;
    stage = new Stage($("#scene") as HTMLCanvasElement, $("#spots")!, { say, onTime, onFail: giveUp, onEvent: (s) => { set = s; tune(); } });
    stage.world.keyboard.focus = layerNow;
    const t0 = performance.now(); stage.start(config); if (location.hash.length > 1 && t0) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("ready")));
    Object.assign(window, { desk: stage });
  } catch (e) { console.warn("The 3D desk could not start, showing stills.", e); giveUp(); }
}
paint(config);
reduced.addEventListener("change", () => { if (reduced.matches) giveUp(); });
if (document.readyState === "complete") void begin(); else addEventListener("load", () => { if ("requestIdleCallback" in window) requestIdleCallback(() => void begin(), { timeout: 600 }); else setTimeout(() => void begin(), 60); });
export { EVENTS };
