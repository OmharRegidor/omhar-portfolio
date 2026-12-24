import { test, expect, type Page } from "@playwright/test";

const eventOf = (page: Page) => page.evaluate(() => document.documentElement.dataset.event);
const ready = (page: Page) => expect(page.locator("html")).toHaveClass(/ready/, { timeout: 40_000 });

for (const timezoneId of ["Asia/Manila", "America/Los_Angeles"]) {
  test.describe(`with the visitor's device set to ${timezoneId}`, () => {
    test.use({ timezoneId, contextOptions: { reducedMotion: "reduce" } });
    test("each event starts and ends on the right day in Batangas", async ({ page }) => {
      const days: [string, string][] = [["2026-10-23T23:59", "normal"], ["2026-10-24T00:01", "halloween"], ["2026-11-01T23:59", "halloween"], ["2026-11-02T00:01", "normal"], ["2026-11-08T23:59", "normal"], ["2026-11-09T00:01", "birthday"], ["2026-11-13T23:59", "birthday"], ["2026-11-14T00:01", "normal"], ["2026-11-30T23:59", "normal"], ["2026-12-01T00:01", "christmas"], ["2026-12-29T23:59", "christmas"], ["2026-12-30T00:01", "newyear"], ["2026-12-31T23:59", "newyear"], ["2027-01-01T00:01", "newyear"], ["2027-01-02T23:59", "newyear"], ["2027-01-03T00:01", "christmas"], ["2027-01-06T23:59", "christmas"], ["2027-01-07T00:01", "normal"]];
      for (const [at, id] of days) {
        await page.clock.setFixedTime(new Date(`${at}:00+08:00`)); await page.goto("/", { waitUntil: "domcontentloaded" });
        expect(await eventOf(page), at).toBe(id);
      }
    });
  });
}

test("every event has its own link, icon and share image", async ({ page, request }) => {
  for (const id of ["normal", "birthday", "halloween", "christmas", "newyear"]) {
    const html = await (await request.get(`/?event=${id}`)).text(), image = /property="og:image" content="https:\/\/[^/]+([^"]+)"/.exec(html)![1]!;
    expect(image).toContain(id); expect((await request.get(image)).status()).toBe(200); expect((await request.get(`/atelier/desk/icons/${id}.svg`)).status()).toBe(200);
    expect(html).toContain('rel="canonical" href="https://omharregidor.vercel.app/"');
  }
  await page.goto("/?event=halloween&still");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", /halloween/);
});

test("an open page changes season when the date does, with no button for visitors", async ({ page }) => {
  test.setTimeout(120_000);
  await page.clock.setFixedTime(new Date("2026-09-15T12:00:00+08:00")); await page.goto("/"); await ready(page);
  await page.evaluate(() => { (window as unknown as { kept: boolean }).kept = true; });
  for (const [day, id] of [["2026-10-24", "halloween"], ["2026-11-11", "birthday"], ["2026-12-01", "christmas"], ["2026-12-30", "newyear"], ["2027-01-07", "normal"]]) {
    await page.clock.setFixedTime(new Date(`${day}T00:01:00+08:00`)); await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); expect(await eventOf(page)).toBe(id);
  }
  await expect.poll(() => page.evaluate(() => (window as unknown as { desk: { memory: { props: number } } }).desk.memory.props), { timeout: 30_000 }).toBe(0);
  expect(await page.evaluate(() => (window as unknown as { kept: boolean }).kept)).toBe(true);
  await expect(page.locator("[data-pick], #seasons, .swatch")).toHaveCount(0);
});

test("blowing out the candles works from the keyboard", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/?event=birthday&quality=0"); await ready(page);
  await page.getByRole("button", { name: "Blow out the candles" }).first().focus(); await page.keyboard.press("Enter");
  await expect(page.locator("#say")).toHaveText("All out. Thank you.", { timeout: 30_000 });
});

test("the desk is only drawn while it is in view and something moves", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/?event=normal&quality=0"); await ready(page);
  const drawn = () => page.evaluate(() => (window as unknown as { desk: { drawn: number } }).desk.drawn);
  const during = async (ms: number) => { const from = await drawn(); await page.waitForTimeout(ms); return (await drawn()) - from; };
  await expect.poll(() => during(500), { timeout: 30_000 }).toBeGreaterThan(0);
  await page.evaluate(() => document.querySelector("#automations")!.scrollIntoView({ behavior: "instant" }));
  await expect.poll(() => during(1000), { timeout: 20_000 }).toBe(0);
  await page.evaluate(() => { const s = document.querySelector("#featured")!, r = s.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * 0.5, behavior: "instant" }); });
  await expect.poll(() => during(500), { timeout: 20_000 }).toBeGreaterThan(0);
  await expect.poll(() => during(1000), { timeout: 40_000 }).toBe(0);
  await page.mouse.move(300, 300); await expect.poll(() => during(300), { timeout: 10_000 }).toBeGreaterThan(0);
});

test("sound starts with the first click, and turning it off is remembered on the other pages", async ({ page }) => {
  await page.addInitScript(() => { const w = window as unknown as { made: number }, start = AudioScheduledSourceNode.prototype.start; w.made = 0; for (const C of [AudioScheduledSourceNode, AudioBufferSourceNode]) { const old = C.prototype.start ?? start; C.prototype.start = function (this: AudioScheduledSourceNode, ...a: number[]) { w.made++; return (old as (...n: number[]) => void).apply(this, a); }; } });
  const made = () => page.evaluate(() => (window as unknown as { made: number }).made);
  await page.goto("/?still"); const button = page.locator("[data-sound]");
  await expect(button).toHaveText("Sound on"); expect(await made()).toBe(0);
  await page.getByRole("button", { name: "Daily Sales Pulse" }).click(); await expect.poll(made).toBeGreaterThan(0);
  let before = await made(); await page.waitForTimeout(400); await page.getByRole("button", { name: "SOP Assistant" }).click(); await expect.poll(made).toBeGreaterThan(before);
  await page.waitForTimeout(400); before = await made(); await page.mouse.wheel(0, 900); await expect.poll(made).toBeGreaterThan(before);
  await button.click(); await expect(button).toHaveText("Sound off"); await page.waitForTimeout(600); before = await made();
  await page.getByRole("button", { name: "CS Live Inbox" }).click(); await page.waitForTimeout(400); expect(await made()).toBe(before);
  for (const url of ["/gear", "/automations"]) { await page.goto(url); await expect(page.locator("[data-sound]")).toHaveText("Sound off"); }
});

test.describe("without WebGL", () => {
  test("stills and the whole page take over", async ({ page }) => {
    const errors: string[] = []; page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.addInitScript(() => { Object.defineProperty(window, "WebGL2RenderingContext", { value: undefined }); });
    await page.goto("/?event=christmas"); await expect(page.locator("html")).toHaveClass(/still/);
    expect(await page.locator('picture[data-still="hero"] img').evaluate((i: HTMLImageElement) => i.currentSrc)).toContain("christmas-hero");
    for (const name of ["Noesis", "Tidewell", "Flower Shop Store and POS"]) await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Run it" }).click(); await expect(page.locator("#run-result")).toContainText("Draft waiting in Gmail", { timeout: 15_000 });
    expect(errors).toEqual([]);
  });
});

test("reduced motion never downloads the 3D code", async ({ page }) => {
  const asked: string[] = []; page.on("request", (r) => asked.push(r.url())); await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/"); await page.waitForLoadState("networkidle"); expect(asked.filter((u) => /\/stage-/.test(u))).toEqual([]);
});

test("nothing scrolls sideways, and testimonials wait to be asked", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [360, 390, 768, 1440]) { await page.setViewportSize({ width, height: 844 }); await page.goto("/"); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), String(width)).toBeLessThanOrEqual(0); }
  await expect(page.locator("#q-count")).toHaveText("1 of 5"); await page.waitForTimeout(5000); await expect(page.locator("#q-count")).toHaveText("1 of 5");
  await page.getByRole("button", { name: "Next" }).click(); await expect(page.locator("#q-count")).toHaveText("2 of 5");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test("the three Halloween bugs can be tapped", async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto("/?event=halloween&quality=0");
    await expect(page.locator("html")).toHaveClass(/ready/, { timeout: 40_000 });
    const bugs = page.locator(".spots button:visible"), left = page.locator(".spots button");
    await expect(left).toHaveCount(3);
    await page.evaluate(() => { const s = document.querySelector("#stack")!, r = s.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * 0.5, behavior: "instant" }); });
    for (let caught = 0; caught < 3; caught++) {
      await expect(bugs).toHaveCount(3 - caught, { timeout: 15_000 });
      await bugs.first().tap();
    }
    await expect(bugs).toHaveCount(0);
  });
});
