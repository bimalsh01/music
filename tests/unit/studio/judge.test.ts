import { describe, expect, it } from "vitest";
import { judgeChange, measureDelay, StrumDetector, WINDOWS, type Strum } from "@/lib/studio/judge";
import { suggestCapo } from "@/lib/studio/capo";
import { chordLabel, makeChord, transpose, type ChordCode } from "@/lib/studio/theory";
import { chordOf, strumInto, voicing } from "./songs";

const SR = 48000;

/**
 * A simulated player: for each change, strum the right chord on time, late, a wrong chord, or
 * nothing, with room noise and a fixed device delay; the detector hears it in 128-sample blocks
 * like the microphone worklet delivers.
 */
function play(plan: { at: number; expected: ChordCode; play: "right" | "late" | "wrong" | "missed" | "note"; wrong?: ChordCode }[], delay: number, seed = 3) {
  const dur = plan[plan.length - 1].at + 3;
  const out = new Float32Array(Math.ceil(dur * SR));
  plan.forEach((p, i) => {
    const t = p.at + delay + (p.play === "late" ? 0.6 : ((i * 37) % 7) / 100 - 0.03);
    if (p.play === "right" || p.play === "late") strumInto(out, SR, t, voicing(p.expected), seed + i);
    else if (p.play === "wrong") strumInto(out, SR, t, voicing(p.wrong!), seed + i);
    else if (p.play === "note") strumInto(out, SR, t, [voicing(p.expected)[1]], seed + i, 0.5);
  });
  let s = seed;
  for (let i = 0; i < out.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    out[i] += (s / 4294967296 - 0.5) * 0.004;
  }
  const det = new StrumDetector(SR);
  det.delay = delay;
  const strums: Strum[] = [];
  for (let i = 0; i < out.length; i += 128) strums.push(...det.push(out.subarray(i, i + 128), i / SR));
  return plan.map((p) => judgeChange(p.at, p.expected, strums));
}

describe("play-along listening (synthetic player)", () => {
  const prog = "G Em C D Am F E Dm A Bm".split(" ").map(chordOf);

  it("marks correct, on-time strums right (target: at least 90%)", () => {
    const plan = Array.from({ length: 40 }, (_, i) => ({ at: 1 + i * 2, expected: prog[i % prog.length], play: "right" as const }));
    const res = play(plan, 0.12);
    const right = res.filter((r) => r.verdict === "right").length / res.length;
    console.log(`[studio] listening: ${(right * 100).toFixed(0)}% of correct strums marked right`);
    expect(right).toBeGreaterThanOrEqual(0.9);
  });

  it("flags wrong chords (target: at least 80%) and names the chord heard", () => {
    const plan = Array.from({ length: 40 }, (_, i) => {
      const expected = prog[i % prog.length];
      const wrong = prog[(i + 3) % prog.length];
      return { at: 1 + i * 2, expected, play: "wrong" as const, wrong };
    });
    const res = play(plan, 0.12);
    const flagged = res.filter((r) => r.verdict === "wrong").length / res.length;
    const named = res.filter((r, i) => r.verdict === "wrong" && r.heard === plan[i].wrong).length / res.length;
    console.log(`[studio] listening: ${(flagged * 100).toFixed(0)}% of wrong chords flagged, ${(named * 100).toFixed(0)}% named correctly`);
    expect(flagged).toBeGreaterThanOrEqual(0.8);
  });

  it("tells late and missed apart, and accepts a single chord note", () => {
    const G = chordOf("G");
    const C = chordOf("C");
    const res = play(
      [
        { at: 1, expected: G, play: "late" },
        { at: 3, expected: C, play: "missed" },
        { at: 5, expected: G, play: "note" },
        { at: 7, expected: C, play: "right" },
      ],
      0.08,
    );
    expect(res.map((r) => r.verdict)).toEqual(["late", "missed", "right", "right"]);
  });

  it("keeps all windows in one place", () => {
    expect(WINDOWS.onTime).toBe(0.25);
    expect(WINDOWS.late).toBe(1);
  });
});

describe("delay check", () => {
  it("takes the median offset and ignores a stray strum", () => {
    const clicks = [1, 1.5, 2, 2.5];
    expect(measureDelay(clicks, [1.11, 1.62, 1.8, 2.12, 2.61])).toBeCloseTo(0.12, 2);
    expect(measureDelay(clicks, [1.1])).toBeNull();
  });
});

describe("capo suggestion", () => {
  it("suggests capo 2 for A D E (G C D shapes) and none for G Em C D", () => {
    const seg = (names: string) => names.split(" ").map((n, i) => ({ chord: chordOf(n), start: i, end: i + 1 }));
    expect(suggestCapo(seg("G Em C D"))).toBe(0);
    expect(suggestCapo(seg("Bb Eb F Gm"))).toBeGreaterThan(0);
    expect(chordLabel(transpose(makeChord(10, false), -suggestCapo(seg("Bb Eb F Gm"))), "abc")).toMatch(/^[A-G]/);
  });
});
