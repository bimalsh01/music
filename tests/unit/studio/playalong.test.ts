import { describe, expect, it } from "vitest";
import { ctxOfSong, loopForChange, summarize, type Mark } from "@/lib/studio/playalong";
import { chordOf } from "./songs";

describe("song time to context time", () => {
  it("follows speed changes and loop jumps", () => {
    const anchors = [
      { ctx: 10, song: 0, rate: 1 },
      { ctx: 20, song: 10, rate: 0.5 },
      { ctx: 30, song: 4, rate: 0 }, // count-in before loop
      { ctx: 32, song: 4, rate: 0.5 },
    ];
    expect(ctxOfSong(anchors, 5, 15)).toBeCloseTo(15);
    expect(ctxOfSong(anchors, 12, 24)).toBeCloseTo(24);
    expect(ctxOfSong(anchors, 6, 36)).toBeCloseTo(36);
  });
});

describe("score", () => {
  it("counts verdicts and finds the weakest change", () => {
    const G = chordOf("G");
    const C = chordOf("C");
    const D = chordOf("D");
    const m = (from: number, shape: number, verdict: Mark["verdict"], index: number): Mark => ({ index, songTime: 0, shape, from, verdict, heard: null, offset: 0 });
    const marks = [m(G, C, "right", 1), m(C, D, "wrong", 2), m(D, G, "late", 3), m(G, C, "right", 5), m(C, D, "missed", 6), m(D, G, "right", 7)];
    const s = summarize(marks);
    expect(s).toMatchObject({ total: 6, right: 3, wrong: 1, late: 1, missed: 1, score: 58 });
    expect(s.weakest[0]).toMatchObject({ from: C, to: D, misses: 2 });
    expect(loopForChange([{ start: 0, end: 2, chord: G, confidence: 1 }, { start: 2, end: 4, chord: C, confidence: 1 }], 1)).toEqual({ start: 0, end: 4 });
  });
});
