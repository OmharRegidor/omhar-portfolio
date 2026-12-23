import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { colour, LOOP, SCENES, sessionAt, START } from "../../src/desk/session";

describe("the code and terminal on the laptop", () => {
  it("shows only code that is really in the project, at the right line", () => {
    for (const { file, from, code } of SCENES) {
      const real = readFileSync(file, "utf8").split(/\r?\n/).slice(from - 1, from - 1 + code.length), indent = real[0]!.length - real[0]!.trimStart().length;
      expect(real.map((l) => l.slice(indent))).toEqual(code);
    }
  });
  it("always fits the screen and repeats", () => {
    for (let t = 0; t < LOOP; t += 0.1) {
      const v = sessionAt(t); expect(v.code.length).toBeLessThanOrEqual(10); expect(v.shell.length).toBeLessThanOrEqual(5);
      for (const text of [...v.code, ...v.shell.map(([, s]) => s)]) expect(text.length).toBeLessThanOrEqual(73);
    }
    expect(sessionAt(LOOP + 6)).toEqual(sessionAt(6));
  });
  it("plays every scene through to its last answer, and opens on the first attack", () => {
    const seen = new Set<string>(); for (let t = 0; t < LOOP; t += 0.1) sessionAt(t).shell.forEach(([, text]) => seen.add(text));
    for (const { shell } of SCENES) for (const { cmd, out } of shell) { expect(seen).toContain(cmd); expect(seen).toContain(out.at(-1)); }
    expect(sessionAt(START).code).toEqual(SCENES[0]!.code);
  });
  it("colours code without losing a character", () => {
    for (const { code } of SCENES) for (const line of code) expect(colour(line).map(([, text]) => text).join("")).toBe(line);
  });
});
