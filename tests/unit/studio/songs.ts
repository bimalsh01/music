/**
 * Test songs for the play-along studio, synthesised here so the repo holds no recordings:
 * Karplus–Strong plucked strings strumming real guitar voicings (from the chord tool), with
 * optional bass and drums for a "full band" song. Deterministic (seeded noise).
 */
import { guitarVoicings } from "@/lib/music/chords";
import { makeChord, type ChordCode } from "@/lib/studio/theory";

export const SR = 11025;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const OPEN_MIDI = [40, 45, 50, 55, 59, 64];

/** MIDI notes of the chord tool's first guitar shape, optionally played with a capo. */
export function voicing(chord: ChordCode, capo = 0): number[] {
  const root = (((chord % 12) - capo) % 12 + 12) % 12;
  const v = guitarVoicings(root, chord >= 12 ? "min" : "maj")[0];
  return v.frets.flatMap((f, i) => (f === null ? [] : [OPEN_MIDI[i] + f + capo]));
}

/** One plucked string (Karplus–Strong) added into `out` at sample `at`. */
function pluck(out: Float32Array, at: number, midi: number, amp: number, dur: number, rand: () => number, sr: number, detuneCents = 0) {
  const f = 440 * Math.pow(2, (midi - 69 + detuneCents / 100) / 12);
  const period = sr / f;
  const L = Math.max(2, Math.floor(period));
  const frac = period - L;
  const buf = new Float32Array(L + 1);
  // Pick position filter: smoothed noise burst.
  let last = 0;
  for (let i = 0; i <= L; i++) {
    const r = rand() * 2 - 1;
    last = 0.5 * last + 0.5 * r;
    buf[i] = last;
  }
  const n = Math.min(out.length - at, Math.floor(dur * sr));
  const decay = Math.pow(0.001, 1 / (sr * 2.5)) ; // ~2.5 s to -60 dB
  let idx = 0;
  let g = amp;
  for (let i = 0; i < n; i++) {
    const a = buf[idx];
    const nxt = (idx + 1) % (L + 1);
    const b = buf[nxt];
    const s = a * (1 - frac) + b * frac;
    out[at + i] += s * g;
    buf[idx] = 0.996 * 0.5 * (a + b);
    idx = nxt;
    g *= decay;
  }
}

export interface SongSpec {
  name: string;
  bpm: number;
  /** One chord per bar of 4 beats. */
  bars: ChordCode[];
  capo?: number;
  band?: boolean;
  /** Overall tuning offset in cents (an off-pitch recording). */
  detune?: number;
  /** Strum on every beat (default) or a down-down-up pattern. */
  pattern?: "beats" | "ddu";
  seed?: number;
  sr?: number;
}

export interface Song {
  spec: SongSpec;
  signal: Float32Array;
  /** Truth: chord per bar, with times. */
  truth: { start: number; end: number; chord: ChordCode }[];
}

export function makeSong(spec: SongSpec): Song {
  const sr = spec.sr ?? SR;
  const rand = rng(spec.seed ?? 7);
  const beat = 60 / spec.bpm;
  const lead = 0.5;
  const dur = lead + spec.bars.length * 4 * beat + 2;
  const out = new Float32Array(Math.ceil(dur * sr));
  const truth: Song["truth"] = [];
  spec.bars.forEach((chord, bar) => {
    const t0 = lead + bar * 4 * beat;
    truth.push({ start: t0, end: t0 + 4 * beat, chord });
    const notes = voicing(chord, spec.capo ?? 0);
    const strums: { t: number; down: boolean; amp: number }[] = [];
    for (let b = 0; b < 4; b++) {
      const t = t0 + b * beat;
      if (spec.pattern === "ddu") {
        strums.push({ t, down: true, amp: b === 0 ? 0.35 : 0.25 });
        strums.push({ t: t + beat / 2, down: false, amp: 0.15 });
      } else strums.push({ t, down: true, amp: b === 0 ? 0.35 : 0.25 });
    }
    for (const s of strums) {
      const order = s.down ? notes : [...notes].reverse().slice(0, 4);
      order.forEach((m, i) => {
        const jitter = (rand() - 0.5) * 0.006;
        const at = Math.floor((s.t + i * 0.012 + jitter) * sr);
        pluck(out, at, m, s.amp * (0.8 + 0.4 * rand()), beat * (s.down ? 1.1 : 0.6), rand, sr, spec.detune ?? 0);
      });
    }
    if (spec.band) {
      const root = chord % 12;
      const bassMidi = 36 + ((root - 0 + 12) % 12 < 5 ? root + 12 : root);
      for (let b = 0; b < 4; b++) {
        const t = t0 + b * beat;
        const f = 440 * Math.pow(2, (bassMidi - 69) / 12);
        const at = Math.floor(t * sr);
        const n = Math.floor(beat * 0.9 * sr);
        for (let i = 0; i < n && at + i < out.length; i++) {
          const env = Math.exp(-i / (sr * 0.5));
          out[at + i] += 0.25 * env * Math.sin((2 * Math.PI * f * i) / sr);
        }
        // Kick on 1 and 3, snare-ish noise on 2 and 4, hi-hat on eighths.
        if (b % 2 === 0) {
          for (let i = 0; i < sr * 0.15 && at + i < out.length; i++) {
            const env = Math.exp(-i / (sr * 0.04));
            out[at + i] += 0.5 * env * Math.sin(2 * Math.PI * (50 + 80 * Math.exp(-i / (sr * 0.02))) * (i / sr));
          }
        } else {
          for (let i = 0; i < sr * 0.12 && at + i < out.length; i++) out[at + i] += 0.18 * Math.exp(-i / (sr * 0.03)) * (rand() * 2 - 1);
        }
        for (const h of [0, 0.5]) {
          const ah = Math.floor((t + h * beat) * sr);
          for (let i = 0; i < sr * 0.03 && ah + i < out.length; i++) out[ah + i] += 0.05 * Math.exp(-i / (sr * 0.008)) * (rand() * 2 - 1);
        }
      }
    }
  });
  let max = 0;
  for (let i = 0; i < out.length; i++) max = Math.max(max, Math.abs(out[i]));
  for (let i = 0; i < out.length; i++) out[i] = (out[i] / (max || 1)) * 0.8;
  return { spec, signal: out, truth };
}

const C = (name: string): ChordCode => {
  const m = name.match(/^([A-G])(#|b)?(m)?$/)!;
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as "C"];
  const acc = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  return makeChord(base + acc, !!m[3]);
};
const bars = (s: string, repeat = 1) => Array.from({ length: repeat }, () => s.split(" ").map(C)).flat();

/** The five songs the build instruction asks for. */
export const TEST_SONGS: SongSpec[] = [
  { name: "G Em C D at 90 BPM", bpm: 90, bars: bars("G G Em Em C C D D", 3) },
  { name: "A D E at 120 BPM", bpm: 120, bars: bars("A A D D E E A A D E A A", 2), pattern: "ddu" },
  { name: "Minor key (Am Dm E Am) at 100 BPM", bpm: 100, bars: bars("Am Am Dm Dm Am Am E E", 3) },
  { name: "Capo 2: G C D shapes (sounds A D E) at 96 BPM", bpm: 96, bars: bars("A A D D E E A A", 3), capo: 2 },
  { name: "Full band: C G Am F with bass and drums at 104 BPM", bpm: 104, bars: bars("C G Am F", 6), band: true, pattern: "ddu" },
];

export { C as chordOf };

/** One strum of `chord` (or of the given MIDI notes) into `out` at time `t`, for listening tests. */
export function strumInto(out: Float32Array, sr: number, t: number, notes: number[], seed: number, amp = 0.3) {
  const rand = rng(seed);
  notes.forEach((m, i) => {
    const at = Math.floor((t + i * 0.012) * sr);
    if (at >= 0 && at < out.length) pluck(out, at, m, amp * (0.8 + 0.4 * rand()), 1.5, rand, sr);
  });
}
