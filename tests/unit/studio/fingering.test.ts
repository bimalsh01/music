import { describe, expect, it } from "vitest";
import { fingeringFor } from "@/lib/studio/fingering";
import { makeChord } from "@/lib/studio/theory";

const fingers = (root: number, minor = false) =>
  fingeringFor(makeChord(root, minor))!.dots.map((d) => `${d.string}:${d.fret}:${d.finger}`).join(" ");

describe("fingeringFor", () => {
  it("gives no shape for 'no chord'", () => {
    expect(fingeringFor(-1)).toBeNull();
  });
  it("uses the usual open-chord fingers", () => {
    expect(fingers(0)).toBe("4:1:1 2:2:2 1:3:3"); // C
    expect(fingers(7)).toBe("1:2:1 0:3:2 5:3:3"); // G
    expect(fingers(2)).toBe("3:2:1 5:2:2 4:3:3"); // D
    expect(fingers(9, true)).toBe("4:1:1 2:2:2 3:2:3"); // Am
    expect(fingers(4, true)).toBe("1:2:1 2:2:2"); // Em
  });
  it("puts finger 1 on the barre and the rest on 2-4", () => {
    const f = fingeringFor(makeChord(5, false))!; // F
    expect(f.barre).toEqual({ fret: 1, from: 0, to: 5 });
    expect(f.dots.map((d) => d.finger)).toEqual([2, 3, 4]);
  });
  it("marks open and muted strings", () => {
    expect(fingeringFor(makeChord(0, false))!.frets).toEqual([null, 3, 2, 0, 1, 0]);
  });
});
