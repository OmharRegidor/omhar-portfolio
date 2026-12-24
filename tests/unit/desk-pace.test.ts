import { describe, expect, it } from "vitest";
import { CALM, FAST, Pace, sharpness } from "../../src/desk/pace";

/** How many pictures are drawn in ten seconds on a screen that refreshes this often. */
const drawn = (screen: number, rate: number) => { const p = new Pace(); let n = 0; for (let i = 0; i < screen * 10; i++) if (p.due((i * 1000) / screen, rate)) n++; return n / 10; };

describe("frame pace", () => {
  it.each([60, 75, 120, 144, 240])("stays at the chosen rate on a %i Hz screen", (screen) => {
    expect(drawn(screen, FAST)).toBeGreaterThan(FAST * 0.95); expect(drawn(screen, FAST)).toBeLessThanOrEqual(FAST + 1);
    expect(drawn(screen, CALM)).toBeGreaterThan(CALM * 0.95); expect(drawn(screen, CALM)).toBeLessThanOrEqual(CALM + 1);
  });
  it("draws every frame when the device is slower than the rate", () => expect(drawn(20, FAST)).toBe(20));
  it("does not rush to catch up after a pause", () => {
    const p = new Pace(); p.due(0, CALM); expect(p.due(60_000, CALM)).toBe(true); expect(p.due(60_008, CALM)).toBe(false); expect(p.due(60_016, CALM)).toBe(false);
  });
});

describe("sharpness", () => {
  it("draws a Retina laptop at 1.5", () => expect(sharpness(2, 1512, 860, 1.5)).toBe(1.5));
  it("draws fewer extra pixels on a big screen, and never fewer than 1 per point", () => {
    expect(sharpness(2, 2560, 1440, 1.5)).toBeLessThan(1.2); expect(sharpness(2, 2560, 1440, 1.5)).toBeGreaterThanOrEqual(1); expect(sharpness(2, 3840, 2160, 1.5)).toBe(1);
  });
  it("leaves an ordinary screen alone", () => expect(sharpness(1, 1920, 1080, 1.5)).toBe(1));
});
