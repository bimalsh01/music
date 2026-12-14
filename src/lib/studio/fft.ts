/** In-place radix-2 complex FFT. Plain signal processing, no dependencies. */
export class FFT {
  readonly n: number;
  private rev: Uint32Array;
  private cos: Float64Array;
  private sin: Float64Array;

  constructor(n: number) {
    if (n & (n - 1)) throw new Error("FFT size must be a power of two");
    this.n = n;
    this.rev = new Uint32Array(n);
    const bits = Math.log2(n);
    for (let i = 0; i < n; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
      this.rev[i] = r;
    }
    this.cos = new Float64Array(n / 2);
    this.sin = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) {
      this.cos[i] = Math.cos((-2 * Math.PI * i) / n);
      this.sin[i] = Math.sin((-2 * Math.PI * i) / n);
    }
  }

  transform(re: Float64Array, im: Float64Array): void {
    const { n, rev, cos, sin } = this;
    for (let i = 0; i < n; i++) {
      const j = rev[i];
      if (j > i) {
        let t = re[i];
        re[i] = re[j];
        re[j] = t;
        t = im[i];
        im[i] = im[j];
        im[j] = t;
      }
    }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1;
      const step = n / size;
      for (let start = 0; start < n; start += size) {
        for (let k = 0; k < half; k++) {
          const wr = cos[k * step];
          const wi = sin[k * step];
          const a = start + k;
          const b = a + half;
          const tr = re[b] * wr - im[b] * wi;
          const ti = re[b] * wi + im[b] * wr;
          re[b] = re[a] - tr;
          im[b] = im[a] - ti;
          re[a] += tr;
          im[a] += ti;
        }
      }
    }
  }
}

export function hann(n: number): Float64Array {
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
  return w;
}

/** Magnitude spectrum (bins 0..n/2) of one windowed frame starting at `start` (zero-padded past the end). */
export class Spectrum {
  readonly n: number;
  readonly mag: Float64Array;
  private fft: FFT;
  private win: Float64Array;
  private re: Float64Array;
  private im: Float64Array;

  constructor(n: number) {
    this.n = n;
    this.fft = new FFT(n);
    this.win = hann(n);
    this.re = new Float64Array(n);
    this.im = new Float64Array(n);
    this.mag = new Float64Array(n / 2 + 1);
  }

  compute(signal: ArrayLike<number>, start: number): Float64Array {
    const { n, re, im, win, mag } = this;
    const len = signal.length;
    for (let i = 0; i < n; i++) {
      const j = start + i;
      re[i] = j >= 0 && j < len ? signal[j] * win[i] : 0;
      im[i] = 0;
    }
    this.fft.transform(re, im);
    // Scale so a full-scale sine reads about 1.
    const s = 4 / n;
    for (let k = 0; k <= n / 2; k++) mag[k] = Math.hypot(re[k], im[k]) * s;
    return mag;
  }
}
