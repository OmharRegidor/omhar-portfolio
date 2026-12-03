import { test, expect, devices, type Page } from "@playwright/test";

// Goal checks for the motion hero (public/atelier/hero-motion.css and hero-motion.js) and the diagonal site menu
// (public/atelier/site-menu.js). Every test pins the clock, so nothing here depends on today's date.
const NORMAL_DAY = new Date("2026-09-15T12:00:00+08:00");
const HALLOWEEN_DAY = new Date("2026-10-29T12:00:00+08:00");

const { userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"];
const PHONE = { userAgent, deviceScaleFactor, isMobile, hasTouch, viewport: { width: 390, height: 844 } };
const DESKTOP = { viewport: { width: 1440, height: 900 } };

let errors: string[] = [];
let requested: string[] = [];
test.beforeEach(async ({ page }) => {
  errors = [];
  requested = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => requested.push(new URL(r.url()).pathname));
  await page.clock.setFixedTime(NORMAL_DAY);
});
test.afterEach(() => {
  expect(errors, "console errors").toHaveLength(0);
});

const open = async (page: Page, url: string) => {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
};
const hero = (page: Page) => page.locator("header.hero");
const shownWord = (page: Page) => page.locator(".hx-roll b.on").textContent();
const transformOf = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => getComputedStyle(el).transform);
const onTop = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return Boolean(hit && (hit === el || el.contains(hit)));
  });

for (const [label, device] of [
  ["390 (Pixel 7)", PHONE],
  ["1440", DESKTOP],
] as const) {
  test.describe(`at ${label}`, () => {
    test.use(device);
    const desktop = device.viewport.width > 860;

    test("M1 The hero is a short headline with a rolling grey word, and no 3D", async ({ page }) => {
      await open(page, "/");
      const h1 = page.locator("header.hero h1");
      await expect(h1).toBeVisible();
      await expect(h1).toContainText("I build what");
      await expect(h1).toContainText("runs your");
      await expect(page.locator(".hx-roll b.on")).toHaveCount(1);
      await expect(page.locator(".hx-roll b:not([aria-hidden])")).toHaveCount(1);
      const first = await shownWord(page);
      await expect.poll(() => shownWord(page), { timeout: 8000 }).not.toBe(first);
      await expect(page.locator(".hx-roll b:not([aria-hidden])")).toHaveCount(1);
      await expect(page.locator("header.hero .ctas a.book")).toBeVisible();
      expect(requested.filter((p) => /three|hero-particles/.test(p)), "no 3D files").toEqual([]);
      await expect(page.locator("canvas.hero-canvas")).toHaveCount(0);
    });

    test("M2 The photo sits on the right (full width on a phone) and each new photo wipes in over the last", async ({ page }) => {
      test.setTimeout(60_000);
      await open(page, "/");
      const media = await page.locator(".hero-media").boundingBox();
      const box = await hero(page).boundingBox();
      const share = (media?.width ?? 0) / (box?.width ?? 1);
      if (desktop) expect(share).toBeLessThan(0.7);
      else expect(share).toBeGreaterThan(0.99);
      const s0 = await hero(page).getAttribute("data-slide");
      await expect.poll(() => hero(page).getAttribute("data-slide"), { timeout: 15_000 }).not.toBe(s0);
      await expect(page.locator(".hero-media .ph.show")).toHaveCount(1);
      await expect(page.locator(".hero-media .ph.was")).toHaveCount(1);
      const anim = await page.locator(".hero-media .ph.show").evaluate((el) => getComputedStyle(el).animationName);
      expect(anim).toContain("hx-wipe");
    });

    test("M3 The facts run along the bottom of the hero", async ({ page }) => {
      await open(page, "/");
      const tick = page.locator(".hx-tick");
      await expect(tick).toBeVisible();
      await expect(tick.locator("li:not([aria-hidden])")).toHaveCount(5);
      await expect(tick).toContainText("11 live web projects");
      const x = () => page.locator(".hx-track").evaluate((el) => el.getBoundingClientRect().left);
      const a = await x();
      await expect.poll(x, { timeout: 5000 }).not.toBe(a);
    });

    test("M4 The header shows only the name and the menu button on all 3 pages", async ({ page }) => {
      for (const path of ["/", "/gear", "/automations"]) {
        await open(page, path);
        await expect(page.locator(".top a.logo")).toBeVisible();
        await expect(page.locator(".mm-btn")).toBeVisible();
        expect(await onTop(page, ".mm-btn"), `${path}: menu button is not covered`).toBe(true);
        await expect(page.locator(".top .nav a, .top .top-links a").first()).toBeHidden();
        await expect(page.locator(".top a.book")).toBeHidden();
      }
    });

    test("M5 The menu slides in diagonally while the page slides out, and back", async ({ page }) => {
      await open(page, "/");
      await page.evaluate(() => scrollTo(0, 1200));
      const before = await page.evaluate(() => Math.round(scrollY));
      await page.locator(".mm-btn").click();
      await expect(page.locator("html")).toHaveClass(/mm-open/);
      const panel = page.locator(".mm-panel");
      await expect(panel).toBeVisible();
      await expect(panel.locator(".mm-list a")).toHaveCount(6);
      await expect.poll(() => transformOf(page, "main")).not.toBe("none");
      await expect(page.locator(".mm-list a").first()).toBeFocused({ timeout: 3000 });
      await page.keyboard.press("Escape");
      await expect(page.locator("html")).not.toHaveClass(/mm-open/);
      await expect(page.locator("html")).not.toHaveClass(/mm-on/, { timeout: 3000 });
      await expect.poll(() => transformOf(page, "main")).toBe("none");
      expect(await page.evaluate(() => Math.round(scrollY))).toBe(before);
    });

    test("M6 A menu link lands on its section", async ({ page }) => {
      await open(page, "/");
      await page.locator(".mm-btn").click();
      await page.locator(".mm-list a", { hasText: "Contact" }).click();
      await expect(page.locator("html")).not.toHaveClass(/mm-on/, { timeout: 3000 });
      await expect(page).toHaveURL(/#contact$/);
      await expect(page.locator("#contact")).toBeInViewport({ timeout: 5000 });
    });

    test("M7 The chat still opens on all 3 pages", async ({ page }) => {
      for (const path of ["/", "/gear", "/automations"]) {
        await open(page, `${path}?theme=christmas`);
        const launch = page.locator(".ao-launch");
        await expect(launch).toHaveClass(/\bon\b/, { timeout: 8000 });
        await launch.click();
        const chat = page.locator(".ao-panel");
        await expect(chat).toHaveClass(/\bon\b/);
        await expect(chat).toBeVisible();
        await page.getByRole("button", { name: "Close chat" }).click();
        await expect(chat).toBeHidden({ timeout: 10_000 });
      }
    });

    test("M8 On Halloween the costume photo comes first", async ({ page }) => {
      await page.clock.setFixedTime(HALLOWEEN_DAY);
      await open(page, "/");
      await expect(hero(page)).toHaveAttribute("data-costume", "halloween");
      await expect(hero(page)).toHaveAttribute("data-slide", "costume");
      await expect(page.locator(".ph-costume")).toHaveClass(/\bshow\b/);
    });

    test("M9 The projects deck still steps through the cards", async ({ page }) => {
      test.setTimeout(90_000);
      await open(page, "/");
      const meta = page.locator(".dk-cap .m");
      const deckAt = (k: number) =>
        page.evaluate((k) => {
          const dk = document.getElementById("deck");
          if (!dk) return;
          const n = dk.querySelectorAll(".dk-card").length;
          const top = dk.getBoundingClientRect().top + scrollY;
          scrollTo({ top: top + ((dk.offsetHeight - innerHeight) * k) / (n - 1), behavior: "instant" });
        }, k);
      for (const k of [0, 1, 5]) {
        await expect
          .poll(async () => (await deckAt(k), meta.textContent()), { timeout: 20_000, intervals: [500, 1000, 2000] })
          .toMatch(new RegExp(`^0${k + 1} / 14`));
      }
      await expect(page.locator(".dk-cap .h")).toHaveText("Noxa Loyalty");
    });

    test("M10 Under reduced motion nothing slides and the menu still works", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, "/");
      const first = await shownWord(page);
      await page.waitForTimeout(3000);
      expect(await shownWord(page)).toBe(first);
      await page.locator(".mm-btn").click();
      await expect(page.locator(".mm-panel")).toBeVisible();
      expect(await transformOf(page, "main")).toBe("none");
      await page.locator(".mm-btn").click();
      await expect(page.locator("html")).not.toHaveClass(/mm-open/);
      if (!desktop) await expect(page.locator(".mm-btn")).toBeVisible();
    });
  });
}
