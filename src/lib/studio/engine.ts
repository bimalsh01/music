/**
 * Playback for the studio: the song plays through Signalsmith Stretch (MIT, WebAssembly in an
 * AudioWorklet), so speed and key change while playing without changing pitch or tempo.
 * The engine keeps its own map from audio-context time to song time, so the timeline, the
 * fretboard and the play-along judging all agree on "now".
 */

export interface LoopRange {
  start: number;
  end: number;
  /** Play one bar of clicks before each repeat. */
  countIn: boolean;
}

interface Anchor {
  ctx: number;
  song: number;
  /** 0 while paused for a count-in. */
  rate: number;
}

type StretchNode = AudioWorkletNode & {
  addBuffers(buffers: Float32Array[]): Promise<number>;
  dropBuffers(): Promise<unknown>;
  schedule(change: Record<string, number | boolean>): Promise<unknown>;
  latency(): Promise<number>;
};

const STRETCH_URL = "/studio/stretch-1.3.2.mjs";
const LEAD = 0.12;

let stretchFactory: Promise<(ctx: BaseAudioContext) => Promise<StretchNode>> | null = null;

async function loadStretch() {
  // Loaded at runtime from our own copy, not bundled: the same file also runs as the worklet.
  stretchFactory ??= import(/* webpackIgnore: true */ STRETCH_URL).then((m: { default: unknown }) => {
    const create = m.default as unknown as ((ctx: BaseAudioContext) => Promise<StretchNode>) & { moduleUrl?: string };
    // Load the worklet from our own file (a blob: URL would break the site's security policy).
    create.moduleUrl = STRETCH_URL;
    return create;
  });
  return stretchFactory;
}

export class Engine {
  readonly ctx: AudioContext;
  private node: StretchNode | null = null;
  private out: GainNode;
  private clickGain: GainNode;
  duration = 0;
  private anchors: Anchor[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  playing = false;
  rate = 1;
  semitones = 0;
  loop: LoopRange | null = null;
  /** Seconds per bar at the song's tempo (for count-ins). */
  barSeconds = 2;
  onEnded: (() => void) | null = null;
  /** Called with ctx times of count-in clicks, so play-along can skip them. */
  onCountIn: ((clickTimes: number[]) => void) | null = null;
  private scheduledLoopAt = -1;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.connect(ctx.destination);
    this.clickGain = ctx.createGain();
    this.clickGain.gain.value = 0.6;
    this.clickGain.connect(ctx.destination);
  }

  async load(buffer: AudioBuffer): Promise<void> {
    if (!this.node) {
      const create = await loadStretch();
      this.node = await create(this.ctx);
      this.node.connect(this.out);
    }
    this.stop();
    await this.node.dropBuffers();
    const chans = [buffer.getChannelData(0), buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : buffer.getChannelData(0)];
    await this.node.addBuffers(chans.map((c) => c.slice()));
    this.duration = buffer.duration;
    this.anchors = [{ ctx: this.ctx.currentTime, song: 0, rate: 0 }];
  }

  setVolume(v: number) {
    this.out.gain.value = v;
  }

  /** Song time sounding at context time `t` (default: now). */
  songAt(t = this.ctx.currentTime): number {
    let a = this.anchors[0];
    for (const x of this.anchors) if (x.ctx <= t) a = x;
    return Math.min(this.duration, a.song + Math.max(0, t - a.ctx) * a.rate);
  }

  /** Context time at which song time `s` will sound, if it is ahead on the current run. */
  ctxAt(s: number): number | null {
    const a = this.anchors[this.anchors.length - 1];
    if (!this.playing || a.rate === 0) {
      // Count-in pending: the loop start sounds when the following anchor begins.
      return null;
    }
    if (s < a.song - 1e-6) return null;
    return a.ctx + (s - a.song) / a.rate;
  }

  /** Anchors in order, for mapping chord changes to context time. */
  timeline(): readonly Anchor[] {
    return this.anchors;
  }

  play(from = this.songAt(), countIn = false) {
    if (!this.node) return;
    if (from >= this.duration - 0.05) from = this.loop ? this.loop.start : 0;
    const t = this.ctx.currentTime + LEAD;
    this.playing = true;
    this.anchors = this.anchors.filter((a) => a.ctx < t);
    if (countIn) {
      const bar = this.barSeconds / this.rate;
      this.clicks(t, bar);
      this.anchors.push({ ctx: t, song: from, rate: 0 });
      this.anchors.push({ ctx: t + bar, song: from, rate: this.rate });
      void this.node.schedule({ output: t, active: false, input: from, rate: this.rate, semitones: this.semitones });
      void this.node.schedule({ output: t + bar, active: true, input: from, rate: this.rate, semitones: this.semitones });
    } else {
      this.anchors.push({ ctx: t, song: from, rate: this.rate });
      void this.node.schedule({ output: t, active: true, input: from, rate: this.rate, semitones: this.semitones });
    }
    this.trim();
    this.scheduledLoopAt = -1;
    this.timer ??= setInterval(() => this.tick(), 40);
  }

  pause() {
    if (!this.node) return;
    const t = this.ctx.currentTime + 0.02;
    const s = this.songAt(t);
    this.playing = false;
    this.anchors = this.anchors.filter((a) => a.ctx < t);
    this.anchors.push({ ctx: t, song: s, rate: 0 });
    void this.node.schedule({ output: t, active: false });
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  stop() {
    if (this.playing) this.pause();
  }

  seek(s: number) {
    s = Math.max(0, Math.min(this.duration, s));
    if (this.playing) this.play(s);
    else this.anchors = [{ ctx: this.ctx.currentTime, song: s, rate: 0 }];
  }

  /** Change speed (0.5–1.25) or key (−6…+6) while playing. */
  set(change: { rate?: number; semitones?: number }) {
    if (change.rate !== undefined) this.rate = change.rate;
    if (change.semitones !== undefined) this.semitones = change.semitones;
    if (!this.node) return;
    if (this.playing && change.rate !== undefined) {
      const t = this.ctx.currentTime + LEAD;
      const last = this.anchors[this.anchors.length - 1];
      if (last.rate === 0) {
        // In a count-in: just play the rest at the new speed.
        void this.node.schedule({ output: Math.max(t, last.ctx), semitones: this.semitones, rate: this.rate });
        return;
      }
      const s = this.songAt(t);
      this.anchors = this.anchors.filter((a) => a.ctx < t);
      this.anchors.push({ ctx: t, song: s, rate: this.rate });
      this.scheduledLoopAt = -1;
      void this.node.schedule({ output: t, input: s, rate: this.rate, semitones: this.semitones, active: true });
    } else {
      void this.node.schedule({ output: this.ctx.currentTime, rate: this.rate, semitones: this.semitones });
    }
  }

  setLoop(loop: LoopRange | null) {
    this.loop = loop;
    this.scheduledLoopAt = -1;
    if (loop && this.playing) {
      const s = this.songAt();
      if (s < loop.start || s > loop.end) this.play(loop.start, loop.countIn);
    }
  }

  private tick() {
    if (!this.playing || !this.node) return;
    const now = this.ctx.currentTime;
    const last = this.anchors[this.anchors.length - 1];
    if (last.rate === 0) return;
    const end = this.loop ? this.loop.end : this.duration;
    const endCtx = last.ctx + (end - last.song) / last.rate;
    if (endCtx - now < 0.4 && this.scheduledLoopAt !== endCtx) {
      if (this.loop) {
        this.scheduledLoopAt = endCtx;
        const from = this.loop.start;
        if (this.loop.countIn) {
          const bar = this.barSeconds / this.rate;
          this.clicks(endCtx, bar);
          this.anchors.push({ ctx: endCtx, song: from, rate: 0 });
          this.anchors.push({ ctx: endCtx + bar, song: from, rate: this.rate });
          void this.node.schedule({ output: endCtx, active: false, input: from });
          void this.node.schedule({ output: endCtx + bar, active: true, input: from, rate: this.rate, semitones: this.semitones });
        } else {
          this.anchors.push({ ctx: endCtx, song: from, rate: this.rate });
          void this.node.schedule({ output: endCtx, input: from, rate: this.rate, semitones: this.semitones, active: true });
        }
        this.trim();
      } else if (now >= endCtx) {
        this.pause();
        this.anchors = [{ ctx: now, song: this.duration, rate: 0 }];
        this.onEnded?.();
      }
    }
  }

  private trim() {
    const now = this.ctx.currentTime;
    while (this.anchors.length > 2 && this.anchors[1].ctx < now - 5) this.anchors.shift();
  }

  /** Four clicks across one bar starting at `t`. */
  clicks(t: number, bar: number, count = 4): number[] {
    const times: number[] = [];
    for (let i = 0; i < count; i++) {
      const at = t + (i * bar) / count;
      times.push(at);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.frequency.value = i === 0 ? 1500 : 1000;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(1, at + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
      o.connect(g);
      g.connect(this.clickGain);
      o.start(at);
      o.stop(at + 0.08);
    }
    this.onCountIn?.(times);
    return times;
  }

  dispose() {
    this.stop();
    this.node?.disconnect();
    this.out.disconnect();
    this.clickGain.disconnect();
  }
}

/** Opens the microphone (no voice processing) and streams blocks with their context times. */
export async function openMicStream(ctx: AudioContext, onBlock: (samples: Float32Array, time: number) => void) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("no-mic");
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  await ctx.audioWorklet.addModule("/studio/mic-worklet.js");
  const src = ctx.createMediaStreamSource(stream);
  const node = new AudioWorkletNode(ctx, "studio-mic", { numberOfOutputs: 0 });
  node.port.onmessage = (e) => onBlock(e.data.samples as Float32Array, e.data.time as number);
  src.connect(node);
  return {
    sampleRate: ctx.sampleRate,
    stop() {
      stream.getTracks().forEach((t) => t.stop());
      try {
        src.disconnect();
        node.disconnect();
      } catch {
        // already disconnected
      }
    },
  };
}

/** Keep the screen on while playing (where the browser allows it). */
export async function keepAwake(): Promise<() => void> {
  try {
    const lock = await (navigator as Navigator & { wakeLock?: { request(t: "screen"): Promise<{ release(): Promise<void> }> } }).wakeLock?.request("screen");
    return () => void lock?.release().catch(() => {});
  } catch {
    return () => {};
  }
}
