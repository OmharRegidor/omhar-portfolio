/*! Interaction sounds by Cuelume, MIT License, Copyright (c) 2026 Daniel Belyi */
import { play, setTheme, setVolume, unlock, type PlayOptions, type SoundName } from "cuelume";

/* One switch for every sound on the site. On from the first click, unless the visitor turned it off on this device. */
const KEY = "desk-sound", DETENT = 170;
/** Browsers keep every site silent until the visitor's first click or key press. Set this to false to start with the sound off. */
const ON_BY_DEFAULT = true;
const read = () => { try { const v = localStorage.getItem(KEY); return v ? v === "on" : ON_BY_DEFAULT; } catch { return ON_BY_DEFAULT; } };
let on = read();
setTheme("mech"); setVolume(0.7);

export const soundOn = () => on;
export function cue(name: SoundName, options?: PlayOptions) { if (on && !document.hidden) play(name, options); }

const switches = () => document.querySelectorAll<HTMLButtonElement>("[data-sound]");
function show() { switches().forEach((b) => { b.toggleAttribute("data-on", on); b.querySelector("span")!.textContent = on ? "Sound on" : "Sound off"; }); }
function flip() {
  if (on) cue("toggle", { direction: "back" });
  on = !on; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* private window: the choice lasts for this page */ }
  if (on) void unlock().then(() => cue("toggle", { direction: "forward" }));
  show(); dispatchEvent(new Event("desk-sound"));
}
switches().forEach((b) => b.addEventListener("click", flip)); show();
addEventListener("pointerdown", () => { if (on) void unlock(); }, { once: true });

/* every click, by what it does */
document.addEventListener("click", (e) => {
  const t = (e.target as Element).closest<HTMLElement>("a[href], button, summary, input[type=checkbox], input[type=radio]"); if (!t || t.hasAttribute("data-sound")) return;
  if (t.matches("summary")) { cue((t.parentElement as HTMLDetailsElement).open ? "close" : "open", { emphasis: "subtle" }); return; }
  if (t.closest(".spots")) { cue("tap", { theme: "bubble" }); return; }
  if (t.hasAttribute("aria-pressed") || t.closest("#layers")) { cue("select"); return; }
  if (t.hasAttribute("aria-expanded")) { cue(t.getAttribute("aria-expanded") === "true" ? "close" : "open"); return; }
  if (t.matches("a") && (t as HTMLAnchorElement).target !== "_blank") { cue("navigate"); return; }
  cue("tap");
}, true);

/* sliders, menus and typing */
let slid = 0;
document.addEventListener("input", (e) => { const t = e.target as HTMLInputElement; if (t.type !== "range" || performance.now() - slid < 60) return; slid = performance.now(); cue("select", { emphasis: "subtle" }); }, true);
document.addEventListener("change", (e) => { if ((e.target as Element).matches("select")) cue("select"); }, true);
document.addEventListener("keydown", (e) => { const t = e.target as HTMLInputElement; if (e.ctrlKey || e.metaKey || e.altKey || !t.matches("textarea, input:not([type=range], [type=password], [type=checkbox], [type=radio])")) return; if (/^(Key|Digit|Space|Backspace|Comma|Period|Slash|Minus)/.test(e.code)) cue("type"); }, true);

/* scrolling: a very soft notch, like a mouse wheel, and a breath of air when a new section arrives */
let last = scrollY, ticked = 0;
addEventListener("scroll", () => {
  const moved = scrollY - last; if (Math.abs(moved) < DETENT) return; last = scrollY;
  const now = performance.now(); if (now - ticked < 95) return; ticked = now;
  cue("select", { volume: 0.16, emphasis: "subtle", direction: moved > 0 ? "forward" : "back" });
}, { passive: true });
let place: Element | null = null, lastY = scrollY;
const seen = new IntersectionObserver((list) => list.forEach((n) => { if (!n.isIntersecting || n.target === place) return; const first = !place, back = scrollY < lastY; place = n.target; lastY = scrollY; if (!first) cue("navigate", { volume: 0.4, emphasis: "subtle", direction: back ? "back" : "forward" }); }), { rootMargin: "-49% 0px -49% 0px" });
document.querySelectorAll("header[id], section[id]").forEach((s) => seen.observe(s));
