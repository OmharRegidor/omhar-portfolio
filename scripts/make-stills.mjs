/** Photographs every event for the stills and share images. Run `pnpm stills` while the site is running,
    or `pnpm stills halloween` for one event. SITE sets another address. SHARE=1 takes only the share images. */
import { chromium } from "@playwright/test";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";

const require = createRequire(import.meta.url), sharp = createRequire(require.resolve("next"))("sharp");
const site = process.env.SITE ?? "http://localhost:3000", out = "public/atelier/desk/stills", only = process.argv.slice(2);
const events = only.length ? only : ["normal", "birthday", "halloween", "christmas", "newyear"];
const scenes = { hero: 0, message: 1.3, system: 4.3, stack: 14.2, contact: 17.1 };
mkdirSync(out, { recursive: true });
const go = (page, t) => page.evaluate((time) => { const m = window.desk.marks; let y = m.at(-1).y; for (let i = 1; i < m.length; i++) if (time <= m[i].t) { const a = m[i - 1], b = m[i]; y = a.y + ((b.y - a.y) * (time - a.t)) / (b.t - a.t); break; } window.scrollTo({ top: y, behavior: "instant" }); }, t);
const browser = await chromium.launch({ channel: "chromium" });
for (const event of events) for (const [suffix, width, height] of [["", 1440, 900], ["-tall", 390, 844], ["-social", 1200, 630]].filter(([s]) => !process.env.SHARE || s === "-social")) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: suffix === "-tall" ? 2 : 1 });
  await page.goto(`${site}/?event=${event}&quality=1&hour=16.6`); await page.waitForSelector("html.ready", { timeout: 90000 });
  if (suffix === "-social") {
    await page.addStyleTag({ content: ".nav,.top .btn,.mm-btn,.sound,.season-bar,.spots,.ao-launch,.hero .row{display:none!important} .hero h1{font-size:76px} .hero .copy{max-width:560px}" });
    await page.waitForTimeout(1800); await page.screenshot({ path: `${out}/${event}-social.jpg`, type: "jpeg", quality: 84 });
  } else {
    await page.addStyleTag({ content: "body>*:not(.scene){visibility:hidden!important} body>*:not(.scene) *{visibility:hidden!important}" });
    await page.evaluate(() => { window.desk.centre = true; });
    for (const [name, time] of Object.entries(scenes)) { await go(page, time); await page.waitForTimeout(1500); await sharp(await page.screenshot()).webp({ quality: 74 }).toFile(`${out}/${event}-${name}${suffix}.webp`); }
  }
  await page.close();
}
await browser.close();
