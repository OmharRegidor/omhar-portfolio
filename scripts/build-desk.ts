/** Bundles src/desk for the static pages, writes the event dates and colours into each page's head so the right theme
    is known before the first paint, and makes one copy of the homepage per event with its own share image. */
import { build, transformSync } from "esbuild";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { EVENTS } from "../src/desk/events/config";

const at = (...p: string[]) => path.join(process.cwd(), "public", "atelier", ...p);
const events = EVENTS.map(({ id, dates, priority, palette, favicon }) => ({ id, from: dates?.from, to: dates?.to, priority, p: [palette.signal, palette.signalInk, palette.glow, palette.base], favicon }));

const boot = `(() => {
  const E = ${JSON.stringify(events)}, r = document.documentElement, q = new URLSearchParams(location.search);
  const f = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", month: "numeric", day: "numeric" }).formatToParts(new Date());
  const n = (t) => Number(f.find((p) => p.type === t).value), d = n("month") * 100 + n("day"), k = (x) => x[0] * 100 + x[1];
  const on = (e) => e.from && (k(e.from) <= k(e.to) ? d >= k(e.from) && d <= k(e.to) : d >= k(e.from) || d <= k(e.to));
  const asked = q.get("event") || q.get("theme"), e = E.find((x) => x.id === (asked === "none" ? "normal" : asked)) || E.filter(on).sort((a, b) => b.priority - a.priority)[0] || E[0];
  r.dataset.event = e.id; ["signal", "signal-ink", "glow", "base"].forEach((c, i) => r.style.setProperty("--" + c, e.p[i]));
  document.querySelector('link[rel="icon"]').href = e.favicon;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches || !window.WebGL2RenderingContext || q.has("still");
  r.classList.add(still ? "still" : "live");
})();`;
const small = transformSync(boot, { minify: true }).code.trim();
export const inject = (html: string) => html.replace(/(<!-- events:start -->)[\s\S]*?(<!-- events:end -->)/, (_, a: string, b: string) => `${a}<script>${small}</script>${b}`);

async function main() {
  rmSync(at("desk", "js"), { recursive: true, force: true });
  await build({ entryPoints: ["src/desk/main.ts", "src/desk/sound.ts"], outdir: at("desk", "js"), bundle: true, splitting: true, format: "esm", minify: true, target: "es2022", chunkNames: "[name]-[hash]", legalComments: "linked", logLevel: "warning" });
  for (const page of ["index.html", "gear.html", "automations.html"]) { const old = readFileSync(at(page), "utf8"), now = inject(old); if (now !== old) writeFileSync(at(page), now); }
  mkdirSync(at("events"), { recursive: true });
  const home = readFileSync(at("index.html"), "utf8"), site = "https://omharregidor.vercel.app";
  for (const e of EVENTS) writeFileSync(at("events", `${e.id}.html`), home
    .replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*/g, `$1${site}${e.socialImage}`)
    .replace(/(og:image:width" content=")\d+/, "$11200").replace(/(og:image:height" content=")\d+/, "$1630")
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${site}/?event=${e.id}`)
    .replace(/((?:og|twitter):title" content=")[^"]*/g, `$1Omhar Regidor, the ${e.label.toLowerCase()} desk`));
}
void main();
