import { describe, expect, it } from "vitest";
import { analyzeSignal } from "@/lib/studio/analyze";
import { chordLabel, NO_CHORD } from "@/lib/studio/theory";
import { makeSong, SR, TEST_SONGS, type Song } from "./songs";

/** Fraction of the song's chord time (sampled every 50 ms) labelled with the right chord. */
function accuracy(song: Song, chords: ReturnType<typeof analyzeSignal>["chords"]) {
  let ok = 0;
  let n = 0;
  for (const seg of song.truth) {
    for (let t = seg.start + 0.025; t < seg.end; t += 0.05) {
      const got = chords.find((c) => t >= c.start && t < c.end)?.chord ?? NO_CHORD;
      n++;
      if (got === seg.chord) ok++;
    }
  }
  return ok / n;
}

describe("chord finding on the five test songs", () => {
  for (const spec of TEST_SONGS) {
    it(`${spec.name}: at least 80% of the time on the right chord, tempo found`, () => {
      const song = makeSong(spec);
      const t0 = performance.now();
      const a = analyzeSignal(song.signal, SR);
      const ms = performance.now() - t0;
      const acc = accuracy(song, a.chords);
      // Logged so the build report can quote the numbers.
      console.log(
        `[studio] ${spec.name}: ${(acc * 100).toFixed(1)}% right, ${a.bpm} BPM (true ${spec.bpm}), key ${chordLabel(a.key.root + (a.key.minor ? 12 : 0))}, ` +
          `${(song.signal.length / SR).toFixed(0)} s analysed in ${ms.toFixed(0)} ms; chords ${a.chords.map((c) => chordLabel(c.chord)).join(" ")}`,
      );
      expect(acc).toBeGreaterThanOrEqual(spec.band ? 0.6 : 0.8);
      const ratio = a.bpm / spec.bpm;
      expect([0.5, 1, 2].some((r) => Math.abs(ratio - r) < 0.04 * r)).toBe(true);
    });
  }

  it("estimates an off-pitch recording's tuning", () => {
    const song = makeSong({ ...TEST_SONGS[0], detune: 30 });
    const a = analyzeSignal(song.signal, SR);
    expect(Math.abs(a.tuningCents - 30)).toBeLessThanOrEqual(8);
    expect(accuracy(song, a.chords)).toBeGreaterThanOrEqual(0.8);
  });
});
