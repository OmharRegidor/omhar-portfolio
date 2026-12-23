import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PAGES = ["/", "/gear", "/automations"];
const serious = async (page: Page, part: string) =>
  (await new AxeBuilder({ page }).include(part).withTags(["wcag2a", "wcag2aa"]).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical");

test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: "reduce" }); });

for (const url of PAGES) {
  test(`${url}: the open chat and the open menu can be read`, async ({ page }) => {
    await page.goto(`${url}?event=normal`);
    await page.locator(".ao-launch").click();
    await page.locator(".ao-chips button").first().click();
    await expect(page.locator(".ao-bot")).toHaveCount(2);
    // axe skips some see-through backgrounds, so the panel's own colours are checked as well.
    const [back, text] = await page.locator(".ao-panel").evaluate((n) => { const c = getComputedStyle(n); return [c.backgroundColor, c.color]; });
    expect(back).toBe("rgb(23, 22, 21)"); expect(text).toBe("rgb(242, 237, 228)");
    expect(await serious(page, ".ao-panel")).toEqual([]);
    await page.keyboard.press("Escape"); await expect(page.locator(".ao-panel")).toBeHidden();

    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.locator(".mm-list a").first()).toBeFocused();
    expect(await serious(page, ".mm-panel")).toEqual([]);
    await page.keyboard.press("Escape"); await expect(page.locator(".mm-panel")).toBeHidden();
    await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  });

  test(`${url}: sound floats lower left, level with the chat button`, async ({ page }) => {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 844 }); await page.goto(`${url}?event=normal`);
      await expect(page.locator(".ao-launch")).toHaveClass(/on/);
      const s = (await page.locator("[data-sound]").boundingBox())!, c = (await page.locator(".ao-launch").boundingBox())!;
      expect(s.x).toBeLessThan(40); expect(s.x + s.width).toBeLessThan(c.x); expect(Math.abs(s.y - c.y)).toBeLessThan(2); expect(s.width).toBe(c.width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}

test("the menu keeps the room in view, looks at the link's place and lands there", async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "no-preference" }); await page.goto("/?quality=0");
  await expect(page.locator("html")).toHaveClass(/ready/, { timeout: 40_000 });
  const time = () => page.evaluate(() => (window as unknown as { desk: { memory: { time: number } } }).desk.memory.time);
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.locator(".scene")).not.toHaveClass(/mm-away/);
  await page.locator(".mm-list a", { hasText: "Stack" }).hover();
  await expect.poll(time, { timeout: 20_000 }).toBeGreaterThan(13.5);
  await page.locator(".mm-list a", { hasText: "Stack" }).click();
  await expect(page.locator(".mm-panel")).toBeHidden();
  await expect.poll(() => page.locator("#stack").evaluate((n) => Math.abs(Math.round(n.getBoundingClientRect().top)))).toBeLessThan(3);
});
