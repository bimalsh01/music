import { Spectrum } from "./fft";

/**
 * Beat finding from where the sound energy jumps (onsets): an onset-strength curve, the tempo from
 * its autocorrelation, then dynamic-programming beat tracking (Ellis 2007). No learned models.
 */
export interface OnsetEnvelope {
  /** Onset strength per frame. */
  env: Float64Array;
  /** Seconds per frame. */
  hop: number;
}

export function onsetEnvelope(signal: Float32Array, sampleRate: number, n = 1024, hopSamples = 128, onProgress?: (p: number) => void): OnsetEnvelope {
  const spec = new Spectrum(n);
  const frames = Math.max(1, Math.floor((signal.length - n) / hopSamples) + 1);
  const env = new Float64Array(frames);
  const bins = n / 2 + 1;
  let prev = new Float64Array(bins);
  let cur = new Float64Array(bins);
  for (let f = 0; f < frames; f++) {
    const mag = spec.compute(signal, f * hopSamples);
    let flux = 0;
    for (let k = 1; k < bins; k++) {
      cur[k] = Math.log1p(1000 * mag[k]);
      const d = cur[k] - prev[k];
      if (d > 0) flux += d;
    }
    env[f] = f === 0 ? 0 : flux;
    [prev, cur] = [cur, prev];
    if (onProgress && f % 2000 === 0) onProgress(f / frames);
  }
  // Remove the slowly moving level (local mean over ~0.4 s) and keep only the rises.
  const hop = hopSamples / sampleRate;
  const w = Math.max(1, Math.round(0.2 / hop));
  const out = new Float64Array(frames);
  let sum = 0;
  let count = 0;
  for (let i = -w; i < frames; i++) {
    const add = i + w;
    if (add < frames) {
      sum += env[add];
      count++;
    }
    const drop = i - w - 1;
    if (drop >= 0) {
      sum -= env[drop];
      count--;
    }
    if (i >= 0) out[i] = Math.max(0, env[i] - sum / count);
  }
  let sd = 0;
  for (let i = 0; i < frames; i++) sd += out[i] * out[i];
  sd = Math.sqrt(sd / frames) || 1;
  for (let i = 0; i < frames; i++) out[i] /= sd;
  return { env: out, hop };
}

/** Tempo in BPM from the onset curve, preferring values near 110 BPM when two octaves compete. */
export function estimateTempo({ env, hop }: OnsetEnvelope, minBpm = 50, maxBpm = 200): number {
  const minLag = Math.max(1, Math.floor(60 / maxBpm / hop));
  const maxLag = Math.min(env.length - 1, Math.ceil(60 / minBpm / hop));
  const ac = new Float64Array(maxLag + 2);
  const len = env.length;
  for (let lag = minLag - 1; lag <= maxLag + 1 && lag < len; lag++) {
    let s = 0;
    for (let i = lag; i < len; i++) s += env[i] * env[i - lag];
    ac[lag] = s / (len - lag);
  }
  let best = minLag;
  let bestScore = -Infinity;
  for (let lag = minLag; lag <= maxLag; lag++) {
    const bpm = 60 / (lag * hop);
    const prior = Math.exp(-0.5 * (Math.log2(bpm / 110) / 0.9) ** 2);
    // Reward lags whose double also lines up (the beat, not an off-beat).
    const dbl = 2 * lag < ac.length ? ac[2 * lag] : 0;
    const score = (ac[lag] + 0.5 * dbl) * prior;
    if (score > bestScore) {
      bestScore = score;
      best = lag;
    }
  }
  // Parabolic refinement.
  const a = ac[best - 1] ?? ac[best];
  const b = ac[best];
  const c = ac[best + 1] ?? ac[best];
  const d = a - 2 * b + c;
  const p = d === 0 ? 0 : Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / d));
  return 60 / ((best + p) * hop);
}

/** Beat times in seconds. */
export function trackBeats(oe: OnsetEnvelope, bpm: number, tightness = 100): number[] {
  const { env, hop } = oe;
  const n = env.length;
  if (n < 4) return [];
  const period = 60 / bpm / hop;
  const score = new Float64Array(n);
  const back = new Int32Array(n).fill(-1);
  const lo = Math.round(period / 2);
  const hi = Math.round(period * 2);
  for (let t = 0; t < n; t++) {
    let best = 0;
    let arg = -1;
    for (let tau = t - hi; tau <= t - lo; tau++) {
      if (tau < 0) continue;
      const pen = -tightness * Math.log((t - tau) / period) ** 2;
      const s = score[tau] + pen;
      if (arg < 0 || s > best) {
        best = s;
        arg = tau;
      }
    }
    score[t] = env[t] + (arg >= 0 ? Math.max(0, best) : 0);
    back[t] = arg >= 0 && best > 0 ? arg : -1;
  }
  // Start from the best-scoring frame in the last beat period.
  let t = n - 1;
  let bestEnd = -Infinity;
  for (let i = Math.max(0, n - Math.round(period)); i < n; i++) {
    if (score[i] > bestEnd) {
      bestEnd = score[i];
      t = i;
    }
  }
  const frames: number[] = [];
  while (t >= 0) {
    frames.push(t);
    t = back[t];
  }
  frames.reverse();
  return frames.map((f) => f * hop);
}

/**
 * Fill the whole song with beats: extend the tracked grid back to the start and on to the end at
 * the tracked period, so every second of audio falls inside a beat.
 */
export function completeBeats(beats: number[], bpm: number, duration: number): number[] {
  const period = 60 / bpm;
  if (!beats.length) {
    const out: number[] = [];
    for (let t = 0; t < duration; t += period) out.push(t);
    return out;
  }
  const out = [...beats];
  while (out[0] - period > -period * 0.25) out.unshift(Math.max(0, out[0] - period));
  if (out[0] > 0.05) out.unshift(0);
  while (out[out.length - 1] + period < duration) out.push(out[out.length - 1] + period);
  return out;
}
