import { Spectrum } from "./fft";

/**
 * Note-strength (chroma) profiles: how much of each of the 12 notes sounds in a slice of audio,
 * whatever the octave. Built from spectral peaks between about 55 Hz and 2 kHz, each peak placed on
 * its nearest semitone (after allowing for the recording's own tuning).
 */
export const FMIN = 55;
export const FMAX = 2000;

export interface Peak {
  /** Fractional MIDI number. */
  midi: number;
  amp: number;
}

/** Spectral peaks of one magnitude spectrum, with parabolic interpolation. */
export function spectralPeaks(mag: Float64Array, sampleRate: number, n: number, out: Peak[] = []): Peak[] {
  out.length = 0;
  const kMin = Math.max(2, Math.floor((FMIN * n) / sampleRate));
  const kMax = Math.min(mag.length - 2, Math.ceil((FMAX * n) / sampleRate));
  let max = 0;
  for (let k = kMin; k <= kMax; k++) if (mag[k] > max) max = mag[k];
  if (max < 1e-5) return out;
  const floor = max * 0.02;
  for (let k = kMin; k <= kMax; k++) {
    const m = mag[k];
    if (m < floor || m <= mag[k - 1] || m < mag[k + 1]) continue;
    const a = mag[k - 1];
    const c = mag[k + 1];
    const d = a - 2 * m + c;
    const p = d === 0 ? 0 : (0.5 * (a - c)) / d;
    const f = ((k + p) * sampleRate) / n;
    out.push({ midi: 69 + 12 * Math.log2(f / 440), amp: m - 0.25 * (a - c) * p });
  }
  return out;
}

/** Add peaks to a 12-bin profile. `tuning` is the recording's offset from A440 in semitones. */
export function addPeaks(peaks: Peak[], tuning: number, chroma: Float64Array): void {
  for (const pk of peaks) {
    const m = pk.midi - tuning;
    const nearest = Math.round(m);
    const d = m - nearest;
    // Peaks far from any semitone are probably noise or inharmonic: weigh them down.
    const w = Math.cos(Math.PI * d) ** 2;
    // Low notes are weaker in recordings but matter most for the chord; compress loudness.
    chroma[((nearest % 12) + 12) % 12] += w * Math.sqrt(pk.amp);
  }
}

/**
 * Tuning of a recording in semitones from A440 (−0.5…0.5), from the circular mean of how far
 * spectral peaks sit from equal-tempered semitones.
 */
export function estimateTuning(signal: Float32Array, sampleRate: number, n = 4096, maxFrames = 400): number {
  const spec = new Spectrum(n);
  const frames = Math.max(1, Math.floor((signal.length - n) / n));
  const step = Math.max(1, Math.floor(frames / maxFrames));
  let x = 0;
  let y = 0;
  const peaks: Peak[] = [];
  for (let f = 0; f < frames; f += step) {
    spectralPeaks(spec.compute(signal, f * n), sampleRate, n, peaks);
    for (const p of peaks) {
      const a = 2 * Math.PI * (p.midi - Math.round(p.midi));
      x += p.amp * Math.cos(a);
      y += p.amp * Math.sin(a);
    }
  }
  if (x === 0 && y === 0) return 0;
  return Math.atan2(y, x) / (2 * Math.PI);
}
