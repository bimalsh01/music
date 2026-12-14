import { PitchDetector } from "pitchy";
import { addPeaks, spectralPeaks, type Peak } from "./chroma";
import { Spectrum } from "./fft";
import { bestChord, chordPcs, chordScores, type ChordCode } from "./theory";

/**
 * Listening to the player: find each strum from a jump in loudness, read the notes in the half
 * second after it, and judge every chord change as right, wrong chord, late or missed.
 * All the timing windows live here, in one place.
 */
export const WINDOWS = {
  /** A strum within this many seconds of the change (either side) is on time. */
  onTime: 0.25,
  /** Up to this many seconds after the change is late; later than that, the change is missed. */
  late: 1.0,
  /** How much audio after a strum is read to name its chord. */
  listen: 0.5,
  /** The expected chord counts as right if its match is within this of the best match. */
  closeEnough: 0.06,
};

export type Verdict = "right" | "wrong" | "late" | "missed";

export interface Strum {
  /** Context time of the strum, already corrected for the device's measured delay. */
  time: number;
  /** Note strengths of the half second after the strum. */
  chroma: Float64Array;
  /** Pitch class when the strum was one clear note (a single string), else null. */
  note?: number | null;
}

export interface Judgement {
  verdict: Verdict;
  /** Chord heard (sounding pitch) for "wrong", else the expected chord. */
  heard: ChordCode | null;
  /** Seconds after the change (positive = late) for the strum that was used. */
  offset: number | null;
}

/** Does this strum sound like `expected`? Forgiving: close to the best match, or a single chord note. */
export function strumMatches(chroma: Float64Array, expected: ChordCode, note: number | null = null): { ok: boolean; heard: ChordCode } {
  // One clear note (a single string) counts when it belongs to the chord.
  if (note !== null && chordPcs(expected).includes(note)) return { ok: true, heard: expected };
  const scores = chordScores(chroma);
  const { chord, score } = bestChord(scores);
  if (scores[expected] >= score - WINDOWS.closeEnough) return { ok: true, heard: expected };
  return { ok: false, heard: chord };
}

/**
 * Judge one change at context time `changeAt`, given strums heard around it. The first strum that
 * matches decides right or late; strums that never match make it wrong; no strum means missed.
 */
export function judgeChange(changeAt: number, expected: ChordCode, strums: Strum[]): Judgement {
  const near = strums.filter((s) => s.time >= changeAt - WINDOWS.onTime && s.time <= changeAt + WINDOWS.late);
  if (!near.length) return { verdict: "missed", heard: null, offset: null };
  const heardCount = new Map<ChordCode, number>();
  for (const s of near) {
    const m = strumMatches(s.chroma, expected, s.note ?? null);
    if (m.ok) {
      const offset = s.time - changeAt;
      return { verdict: offset <= WINDOWS.onTime ? "right" : "late", heard: expected, offset };
    }
    heardCount.set(m.heard, (heardCount.get(m.heard) ?? 0) + 1);
  }
  const heard = [...heardCount.entries()].sort((a, b) => b[1] - a[1])[0][0];
  return { verdict: "wrong", heard, offset: near[0].time - changeAt };
}

/** Chroma of a short mono buffer (e.g. the half second after a strum). */
export function chromaOf(samples: Float32Array, sampleRate: number, tuning = 0): Float64Array {
  // Work at about 11 kHz: average blocks of samples down, then 4096-point frames every 1024.
  const factor = Math.max(1, Math.round(sampleRate / 11025));
  const sr = sampleRate / factor;
  const n = Math.floor(samples.length / factor);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < factor; j++) s += samples[i * factor + j];
    x[i] = s / factor;
  }
  const N = 4096;
  const spec = getSpectrum(N);
  const out = new Float64Array(12);
  const peaks: Peak[] = [];
  for (let start = -N / 4; start < n - N / 2; start += 1024) addPeaks(spectralPeaks(spec.compute(x, start), sr, N, peaks), tuning, out);
  return out;
}

const spectra = new Map<number, Spectrum>();
function getSpectrum(n: number): Spectrum {
  let s = spectra.get(n);
  if (!s) spectra.set(n, (s = new Spectrum(n)));
  return s;
}

/**
 * Streaming strum detector: feed blocks of microphone samples with the context time of their first
 * sample; it reports strums (with chroma) once half a second of sound after each one is in.
 */
export class StrumDetector {
  private sr: number;
  private hop: number;
  private ring: Float32Array;
  private written = 0; // total samples written
  private startTime = 0; // context time of sample 0
  private hopAcc = 0;
  private hopSum = 0;
  private history: number[] = [];
  private lastOnset = -Infinity;
  private pending: { sample: number }[] = [];
  tuning = 0;
  /** Seconds to subtract from every strum time (the measured device delay). */
  delay = 0;

  constructor(sampleRate: number) {
    this.sr = sampleRate;
    this.hop = Math.round(sampleRate * 0.005);
    this.ring = new Float32Array(Math.ceil(sampleRate * 4));
  }

  /** Add samples; returns strums completed by this block. */
  push(block: Float32Array, blockTime: number): (Strum & { level: number })[] {
    if (this.written === 0) this.startTime = blockTime;
    const out: (Strum & { level: number })[] = [];
    for (let i = 0; i < block.length; i++) {
      const v = block[i];
      this.ring[this.written % this.ring.length] = v;
      this.written++;
      this.hopSum += v * v;
      if (++this.hopAcc === this.hop) {
        const db = 10 * Math.log10(this.hopSum / this.hop + 1e-12);
        this.hopAcc = 0;
        this.hopSum = 0;
        this.onHop(db);
      }
    }
    const need = Math.round(WINDOWS.listen * this.sr);
    while (this.pending.length && this.written - this.pending[0].sample >= need) {
      const { sample } = this.pending.shift()!;
      const buf = new Float32Array(need);
      for (let i = 0; i < need; i++) buf[i] = this.ring[(sample + i) % this.ring.length];
      let e = 0;
      for (let i = 0; i < need; i++) e += buf[i] * buf[i];
      out.push({
        time: this.startTime + sample / this.sr - this.delay,
        chroma: chromaOf(buf, this.sr, this.tuning),
        note: this.singleNote(buf),
        level: 10 * Math.log10(e / need + 1e-12),
      });
    }
    return out;
  }

  private pitch: PitchDetector<Float32Array> | null = null;

  /** Pitch class if the sound just after the strum is one clear note; chords read as unclear. */
  private singleNote(buf: Float32Array): number | null {
    const size = 2048;
    const off = Math.round(this.sr * 0.06);
    if (buf.length < off + size) return null;
    this.pitch ??= PitchDetector.forFloat32Array(size);
    const [f, clarity] = this.pitch.findPitch(buf.subarray(off, off + size), this.sr);
    if (clarity < 0.95 || f < 70 || f > 1400) return null;
    const midi = 69 + 12 * Math.log2(f / 440) - this.tuning;
    return ((Math.round(midi) % 12) + 12) % 12;
  }

  /** Onset when the level jumps 8 dB above the quietest of the last 60 ms, above a floor. */
  private onHop(db: number) {
    const h = this.history;
    h.push(db);
    const keep = Math.round(0.06 / 0.005);
    if (h.length > keep) h.shift();
    const min = Math.min(...h);
    const sample = this.written - this.hop;
    const t = sample / this.sr;
    if (db > -50 && db - min > 8 && t - this.lastOnset > 0.12) {
      this.lastOnset = t;
      // Mark a little before the hop so the attack is inside the listening window.
      this.pending.push({ sample: Math.max(0, sample - this.hop) });
    }
  }
}

/** Plain onset times (no chroma) for the delay check. */
export function onsetTimes(strums: { time: number }[]): number[] {
  return strums.map((s) => s.time);
}

/** Median offset of strums against click times, ignoring strays; null if too few matched. */
export function measureDelay(clicks: number[], strums: number[]): number | null {
  const offsets: number[] = [];
  for (const c of clicks) {
    const s = strums.filter((t) => t >= c - 0.15 && t <= c + 0.6).sort((a, b) => a - b)[0];
    if (s !== undefined) offsets.push(s - c);
  }
  if (offsets.length < 3) return null;
  offsets.sort((a, b) => a - b);
  return offsets[Math.floor(offsets.length / 2)];
}
