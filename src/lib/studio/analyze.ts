import { completeBeats, estimateTempo, onsetEnvelope, trackBeats } from "./beats";
import { addPeaks, estimateTuning, spectralPeaks, type Peak } from "./chroma";
import { Spectrum } from "./fft";
import {
  bestChord,
  CHORD_COUNT,
  chordScores,
  diatonicChords,
  estimateKey,
  keyFromChords,
  NO_CHORD,
  type ChordCode,
  type SongKey,
} from "./theory";

/** One chord on the timeline. Times in seconds of the original song. */
export interface ChordSegment {
  start: number;
  end: number;
  chord: ChordCode;
  /** 0–1: how clearly this chord beat the others. Below 0.5 is shown lighter ("check this one"). */
  confidence: number;
}

export interface Analysis {
  duration: number;
  bpm: number;
  beats: number[];
  key: SongKey;
  keyConfidence: number;
  /** Tuning of the recording in cents from A440 (−50…50). */
  tuningCents: number;
  chords: ChordSegment[];
  /** Waveform overview: max |sample| per column. */
  peaks: number[];
}

export const ANALYSIS_RATE = 11025;
export const LOW_CONFIDENCE = 0.5;
const CHROMA_N = 4096;
const CHROMA_HOP = 512;

export type Progress = (stage: "beats" | "chords", fraction: number) => void;

/** Waveform overview with `columns` points. */
export function waveformPeaks(signal: Float32Array, columns = 1600): number[] {
  const out: number[] = new Array(columns).fill(0);
  const per = signal.length / columns;
  let max = 0;
  for (let c = 0; c < columns; c++) {
    let m = 0;
    const end = Math.min(signal.length, Math.floor((c + 1) * per));
    for (let i = Math.floor(c * per); i < end; i++) {
      const v = Math.abs(signal[i]);
      if (v > m) m = v;
    }
    out[c] = m;
    if (m > max) max = m;
  }
  return out.map((v) => Math.round((v / (max || 1)) * 1000) / 1000);
}

/**
 * Full analysis of a mono signal at ANALYSIS_RATE: tempo and beats, tuning, key, and one chord per
 * beat smoothed into segments. Plain signal processing only.
 */
export function analyzeSignal(signal: Float32Array, sampleRate = ANALYSIS_RATE, onProgress?: Progress): Analysis {
  const duration = signal.length / sampleRate;

  // 1. Beats and tempo.
  const oe = onsetEnvelope(signal, sampleRate, 1024, 128, (p) => onProgress?.("beats", p * 0.8));
  let bpm = estimateTempo(oe);
  const tracked = trackBeats(oe, bpm);
  if (tracked.length > 8) {
    const iv = tracked.slice(1).map((t, i) => t - tracked[i]).sort((a, b) => a - b);
    bpm = 60 / iv[Math.floor(iv.length / 2)];
  }
  const beats = completeBeats(tracked, bpm, duration);
  onProgress?.("beats", 1);

  // 2. Tuning, then a chroma frame every CHROMA_HOP samples.
  const tuning = estimateTuning(signal, sampleRate);
  const spec = new Spectrum(CHROMA_N);
  const frames = Math.max(1, Math.floor(signal.length / CHROMA_HOP));
  const chroma: Float64Array[] = [];
  const energy = new Float64Array(frames);
  const peaks: Peak[] = [];
  for (let f = 0; f < frames; f++) {
    const start = f * CHROMA_HOP - CHROMA_N / 2; // frame centred on f * hop
    const mag = spec.compute(signal, start);
    const c = new Float64Array(12);
    addPeaks(spectralPeaks(mag, sampleRate, CHROMA_N, peaks), tuning, c);
    chroma.push(c);
    let e = 0;
    for (let k = 0; k < mag.length; k++) e += mag[k] * mag[k];
    energy[f] = e;
    if (f % 500 === 0) onProgress?.("chords", (f / frames) * 0.9);
  }
  const loudest = energy.reduce((m, v) => Math.max(m, v), 0) || 1;

  // 3. One averaged profile per beat (ignoring the first and last 15% of each beat, where the
  //    analysis window still hears the neighbouring beat).
  const beatChroma: Float64Array[] = [];
  const beatQuiet: boolean[] = [];
  const total = new Float64Array(12);
  for (let b = 0; b < beats.length; b++) {
    const t0 = beats[b];
    const t1 = b + 1 < beats.length ? beats[b + 1] : duration;
    const d = t1 - t0;
    let f0 = Math.ceil(((t0 + 0.15 * d) * sampleRate) / CHROMA_HOP);
    let f1 = Math.floor(((t1 - 0.15 * d) * sampleRate) / CHROMA_HOP);
    f0 = Math.min(Math.max(0, f0), frames - 1);
    f1 = Math.min(Math.max(f0, f1), frames - 1);
    const acc = new Float64Array(12);
    let e = 0;
    for (let f = f0; f <= f1; f++) {
      for (let i = 0; i < 12; i++) acc[i] += chroma[f][i];
      e += energy[f];
    }
    e /= f1 - f0 + 1;
    beatChroma.push(acc);
    beatQuiet.push(e < loudest * 1e-4);
    for (let i = 0; i < 12; i++) total[i] += acc[i];
  }

  // 4. Key from the whole song.
  const key = estimateKey(total);
  const inKey = diatonicChords(key);

  // 5. Viterbi over beats: 24 chords + "no chord", with a strong pull to stay on the same chord
  //    and a small bonus for chords in the key. This merges short flickers.
  const S = CHORD_COUNT + 1;
  const N_STATE = CHORD_COUNT;
  const KAPPA = 14;
  const STAY = Math.log(0.86);
  const MOVE = Math.log(0.14 / (S - 1));
  const KEY_BONUS = 0.6;
  const B = beatChroma.length;
  const emis: Float64Array[] = [];
  const scoresPerBeat: Float64Array[] = [];
  for (let b = 0; b < B; b++) {
    const sc = chordScores(beatChroma[b]);
    scoresPerBeat.push(sc);
    const em = new Float64Array(S);
    const sum = beatChroma[b].reduce((s, v) => s + v, 0);
    for (let c = 0; c < CHORD_COUNT; c++) em[c] = KAPPA * sc[c] + (inKey.has(c) ? KEY_BONUS : 0);
    em[N_STATE] = beatQuiet[b] || sum === 0 ? KAPPA * 2 : KAPPA * 0.55;
    emis.push(em);
  }
  const path = viterbi(emis, STAY, MOVE);

  // 6. Merge beats into segments, with a confidence per segment.
  const chords: ChordSegment[] = [];
  for (let b = 0; b < B; b++) {
    const chord = path[b] === N_STATE ? NO_CHORD : path[b];
    const start = beats[b];
    const end = b + 1 < beats.length ? beats[b + 1] : duration;
    const conf = chord === NO_CHORD ? 1 : beatConfidence(scoresPerBeat[b], chord);
    const last = chords[chords.length - 1];
    if (last && last.chord === chord) {
      const n = (last.end - last.start) / ((end - start) || 1);
      last.confidence = (last.confidence * n + conf) / (n + 1);
      last.end = end;
    } else chords.push({ start, end, chord, confidence: conf });
  }
  onProgress?.("chords", 1);

  const songKey = keyFromChords(chords, key);

  return {
    duration,
    bpm: Math.round(bpm * 10) / 10,
    beats: beats.map((t) => Math.round(t * 1000) / 1000),
    key: songKey,
    keyConfidence: key.confidence,
    tuningCents: Math.round(tuning * 100),
    chords: chords.map((c) => ({ ...c, confidence: Math.round(c.confidence * 100) / 100 })),
    peaks: waveformPeaks(signal),
  };
}

/** Softmax-style probability that `chord` is right among all patterns. */
function beatConfidence(scores: Float64Array, chord: ChordCode): number {
  const { score, second, chord: top } = bestChord(scores);
  if (top !== chord) return 0.3;
  // A clear winner by 0.08 cosine or more reads as confident.
  return Math.max(0, Math.min(1, 0.35 + (score - second) * 8));
}

function viterbi(emis: Float64Array[], stay: number, move: number): number[] {
  const T = emis.length;
  if (!T) return [];
  const S = emis[0].length;
  let prev = Float64Array.from(emis[0]);
  const back: Int32Array[] = [];
  for (let t = 1; t < T; t++) {
    let bestPrev = 0;
    for (let s = 1; s < S; s++) if (prev[s] > prev[bestPrev]) bestPrev = s;
    const cur = new Float64Array(S);
    const bk = new Int32Array(S);
    for (let s = 0; s < S; s++) {
      const fromSelf = prev[s] + stay;
      const fromBest = prev[bestPrev] + move;
      if (fromSelf >= fromBest || bestPrev === s) {
        cur[s] = fromSelf + emis[t][s];
        bk[s] = s;
      } else {
        cur[s] = fromBest + emis[t][s];
        bk[s] = bestPrev;
      }
    }
    back.push(bk);
    prev = cur;
  }
  let s = 0;
  for (let i = 1; i < S; i++) if (prev[i] > prev[s]) s = i;
  const path = new Array<number>(T);
  path[T - 1] = s;
  for (let t = T - 1; t > 0; t--) {
    s = back[t - 1][s];
    path[t - 1] = s;
  }
  return path;
}
