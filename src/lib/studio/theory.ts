import { ROOTS, type Naming } from "@/lib/music/notes";

/**
 * A detected chord: 0–11 = major on that root, 12–23 = minor on root (code − 12), −1 = no chord
 * (silence or noise). Phase 1 finds only major and minor chords.
 */
export type ChordCode = number;
export const NO_CHORD = -1;
export const CHORD_COUNT = 24;

export const rootOf = (c: ChordCode) => c % 12;
export const isMinor = (c: ChordCode) => c >= 12;
export const makeChord = (root: number, minor: boolean): ChordCode => (((root % 12) + 12) % 12) + (minor ? 12 : 0);

/** Move a chord by semitones (key change, capo). */
export function transpose(c: ChordCode, semitones: number): ChordCode {
  if (c < 0) return c;
  return makeChord(rootOf(c) + semitones, isMinor(c));
}

/** Pitch classes of the chord's notes, root first. */
export function chordPcs(c: ChordCode): number[] {
  const r = rootOf(c);
  return [r, (r + (isMinor(c) ? 3 : 4)) % 12, (r + 7) % 12];
}

/** "Em", "C#", "Sol", "Fism"… in the page's note naming. */
export function chordLabel(c: ChordCode, naming: Naming = "abc"): string {
  if (c < 0) return "–";
  const root = ROOTS[naming][rootOf(c)].replace("♯", "#").replace("♭", "b");
  return root + (isMinor(c) ? "m" : "");
}

/** Semitone offsets of harmonics 1–6 from the fundamental (octave, fifth above octave, …). */
const HARMONIC_SEMIS = [0, 12, 19, 24, 28, 31];
const HARMONIC_DECAY = 0.6;

/**
 * Chord patterns for matching note-strength (chroma) profiles. Each note of the chord adds its own
 * overtones, so a C major pattern also leans a little towards G and E from the harmonics – this
 * keeps a strong 5th harmonic of the root from turning minor chords into major ones.
 */
export const TEMPLATES: Float64Array[] = Array.from({ length: CHORD_COUNT }, (_, c) => {
  const t = new Float64Array(12);
  chordPcs(c).forEach((pc, i) => {
    const w = i === 0 ? 1.15 : 1;
    HARMONIC_SEMIS.forEach((s, h) => (t[(pc + s) % 12] += w * Math.pow(HARMONIC_DECAY, h)));
  });
  return normalize(t);
});

export function normalize(v: Float64Array): Float64Array {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += v[i] * v[i];
  const n = Math.sqrt(s) || 1;
  for (let i = 0; i < v.length; i++) v[i] /= n;
  return v;
}

export function dot(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < 12; i++) s += a[i] * b[i];
  return s;
}

/** Similarity (cosine) of a chroma profile to every chord pattern. */
export function chordScores(chroma: ArrayLike<number>): Float64Array {
  const v = normalize(Float64Array.from(chroma));
  const out = new Float64Array(CHORD_COUNT);
  for (let c = 0; c < CHORD_COUNT; c++) out[c] = dot(v, TEMPLATES[c]);
  return out;
}

export function bestChord(scores: ArrayLike<number>): { chord: ChordCode; score: number; second: number } {
  let chord = 0;
  let score = -Infinity;
  let second = -Infinity;
  for (let c = 0; c < scores.length; c++) {
    if (scores[c] > score) {
      second = score;
      score = scores[c];
      chord = c;
    } else if (scores[c] > second) second = scores[c];
  }
  return { chord, score, second };
}

// ---------------------------------------------------------------------------------------------
// Keys

export interface SongKey {
  root: number;
  minor: boolean;
}

// Krumhansl–Kessler key profiles.
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

function correlate(x: ArrayLike<number>, profile: number[], shift: number): number {
  let mx = 0;
  let mp = 0;
  for (let i = 0; i < 12; i++) {
    mx += x[i];
    mp += profile[i];
  }
  mx /= 12;
  mp /= 12;
  let num = 0;
  let dx = 0;
  let dp = 0;
  for (let i = 0; i < 12; i++) {
    const a = x[(i + shift) % 12] - mx;
    const b = profile[i] - mp;
    num += a * b;
    dx += a * a;
    dp += b * b;
  }
  return num / (Math.sqrt(dx * dp) || 1);
}

/** Key from overall note strengths (Krumhansl–Schmuckler), with how clearly it won (0–1). */
export function estimateKey(chroma: ArrayLike<number>): SongKey & { confidence: number } {
  const all: { root: number; minor: boolean; r: number }[] = [];
  for (let root = 0; root < 12; root++) {
    all.push({ root, minor: false, r: correlate(chroma, MAJOR_PROFILE, root) });
    all.push({ root, minor: true, r: correlate(chroma, MINOR_PROFILE, root) });
  }
  all.sort((a, b) => b.r - a.r);
  return { root: all[0].root, minor: all[0].minor, confidence: Math.max(0, Math.min(1, (all[0].r - all[1].r) * 5)) };
}

/** Chords that belong to the key (I ii iii IV V vi, or i III iv v V VI VII), as a soft prior. */
export function diatonicChords(key: SongKey): Set<ChordCode> {
  const r = key.minor ? (key.root + 3) % 12 : key.root; // relative major
  const set = new Set<ChordCode>([
    makeChord(r, false),
    makeChord(r + 2, true),
    makeChord(r + 4, true),
    makeChord(r + 5, false),
    makeChord(r + 7, false),
    makeChord(r + 9, true),
  ]);
  if (key.minor) set.add(makeChord(key.root + 7, false)); // harmonic-minor V
  return set;
}

/**
 * Key from the chords themselves: the key whose chords cover most of the song, with extra weight
 * on its home chord (I or i) and its V. Breaks the ties a note-strength profile alone gets wrong
 * (A–D–E songs reading as E major).
 */
export function keyFromChords(segments: { start: number; end: number; chord: ChordCode }[], chromaKey: SongKey): SongKey {
  let best = chromaKey;
  let bestScore = -Infinity;
  const total = segments.reduce((s, c) => s + (c.chord >= 0 ? c.end - c.start : 0), 0) || 1;
  for (let root = 0; root < 12; root++) {
    for (const minor of [false, true]) {
      const key = { root, minor };
      const dia = diatonicChords(key);
      const tonic = makeChord(root, minor);
      const five = makeChord(root + 7, false);
      let s = 0;
      for (const seg of segments) {
        if (seg.chord < 0) continue;
        const d = (seg.end - seg.start) / total;
        if (dia.has(seg.chord)) s += d;
        if (seg.chord === tonic) s += 0.6 * d;
        if (seg.chord === five) s += 0.2 * d;
      }
      const first = segments.find((c) => c.chord >= 0);
      const last = [...segments].reverse().find((c) => c.chord >= 0);
      if (first?.chord === tonic) s += 0.1;
      if (last?.chord === tonic) s += 0.1;
      if (root === chromaKey.root && minor === chromaKey.minor) s += 0.05;
      if (s > bestScore) {
        bestScore = s;
        best = key;
      }
    }
  }
  return best;
}

export function keyLabel(key: SongKey, naming: Naming, minorWord: string, majorWord: string): string {
  return `${ROOTS[naming][key.root]} ${key.minor ? minorWord : majorWord}`;
}
