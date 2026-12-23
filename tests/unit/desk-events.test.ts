import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { EVENTS } from "../../src/desk/events/config";
import { activeEvent, manilaHour } from "../../src/desk/events/dates";

const noon = (day: string) => new Date(`${day}T12:00:00+08:00`);
const on = (day: string) => activeEvent(noon(day)).id;

describe("event dates", () => {
  it.each([
    ["2026-11-08", "normal"], ["2026-11-09", "birthday"], ["2026-11-11", "birthday"], ["2026-11-13", "birthday"], ["2026-11-14", "normal"],
    ["2026-10-23", "normal"], ["2026-10-24", "halloween"], ["2026-11-01", "halloween"], ["2026-11-02", "normal"],
    ["2026-11-30", "normal"], ["2026-12-01", "christmas"], ["2026-12-29", "christmas"], ["2026-12-30", "newyear"], ["2026-12-31", "newyear"], ["2027-01-01", "newyear"], ["2027-01-02", "newyear"], ["2027-01-03", "christmas"], ["2027-01-06", "christmas"], ["2027-01-07", "normal"],
  ])("%s is %s", (day, id) => expect(on(day)).toBe(id));

  it("changes at midnight in Batangas, whatever the visitor's own date is", () => {
    expect(activeEvent(new Date("2026-10-23T15:59:59Z")).id).toBe("normal");
    expect(activeEvent(new Date("2026-10-23T16:00:00Z")).id).toBe("halloween");
    expect(activeEvent(new Date("2027-01-06T15:59:59Z")).id).toBe("christmas");
    expect(activeEvent(new Date("2027-01-06T16:00:00Z")).id).toBe("normal");
  });

  it("lets the higher priority win when two events overlap", () => {
    const all = EVENTS.map((e) => ({ ...e, dates: e.dates && { from: [1, 1] as const, to: [12, 31] as const } }));
    expect(activeEvent(noon("2026-06-01"), all as unknown as typeof EVENTS).id).toBe("birthday");
  });

  it("reads the hour in Batangas", () => expect(manilaHour(new Date("2026-05-01T22:30:00Z"))).toBe(6.5));
  it("never shows an age or a birth year", () => expect(JSON.stringify(EVENTS)).not.toMatch(/years old|born|\b(19|20)\d\d\b|\b\d\dth\b/i));
});

describe("the small script in each page's head", () => {
  const page = (file: string) => /<!-- events:start --><script>([\s\S]*?)<\/script>/.exec(readFileSync(path.join(process.cwd(), "public/atelier", file), "utf8"))![1]!;
  const run = (code: string, date: Date, search = "") => {
    const root = { dataset: {} as Record<string, string>, style: { setProperty() {} }, classList: { add() {} } };
    class Clock extends Date { constructor() { super(date.getTime()); } }
    new Function("document", "location", "Date", "matchMedia", "window", code)({ documentElement: root, querySelector: () => ({}) }, { search }, Clock, () => ({ matches: false }), { WebGL2RenderingContext: 1 });
    return root.dataset.event;
  };

  it.each(["index.html", "gear.html", "automations.html"])("%s agrees with the config on every day of the year", (file) => {
    const code = page(file);
    for (let i = 0; i < 366; i++) { const d = new Date(Date.UTC(2027, 0, 1 + i, 4)); expect(run(code, d), d.toISOString()).toBe(activeEvent(d).id); }
  });

  it("follows the link, and ignores an unknown event", () => {
    const code = page("index.html"), day = noon("2026-06-01");
    expect(run(code, day, "?event=halloween")).toBe("halloween"); expect(run(code, day, "?theme=birthday")).toBe("birthday"); expect(run(code, day, "?event=<b>")).toBe("normal");
  });
});
