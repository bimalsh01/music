import { PitchDetector } from "pitchy";
import type { ChordSegment } from "./analyze";
import { judgeChange, measureDelay, StrumDetector, WINDOWS, type Strum, type Verdict } from "./judge";
import { transpose, type ChordCode } from "./theory";

export interface Anchor {
  ctx: number;
  song: number;
  rate: number;
}

export interface Mark {
  /** Index of the chord segment this change starts. */
  index: number;
  songTime: number;
  /** Chord shape the player should play (after key change and capo). */
  shape: ChordCode;
  /** Previous shape, for "from → to" weak spots. */
  from: ChordCode | null;
  verdict: Verdict;
  /** Shape heard, for a wrong chord. */
  heard: ChordCode | null;
  offset: number | null;
}

/** Context time when song time `s` sounded on the run that starts at anchor i (null if not on it). */
export function ctxOfSong(anchors: readonly Anchor[], s: number, near: number): number | null {
  let best: number | null = null;
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i];
    if (a.rate <= 0) continue;
    const endCtx = i + 1 < anchors.length ? anchors[i + 1].ctx : Infinity;
    if (s < a.song - 1e-6) continue;
    const t = a.ctx + (s - a.song) / a.rate;
    if (t > endCtx + 1e-6) continue;
    if (best === null || Math.abs(t - near) < Math.abs(best - near)) best = t;
  }
  return best;
}

/**
 * Follows the song as it plays and judges every chord change from what the microphone hears.
 * Feed it microphone blocks and call `update` often (every animation frame is fine).
 */
export class PlayAlong {
  private detector: StrumDetector;
  private strums: Strum[] = [];
  private pending: { index: number; ctx: number; shape: ChordCode; from: ChordCode | null; songTime: number }[] = [];
  private lastSong = -1;
  private lastAnchorCount = 0;
  private lastFirstAnchor: Anchor | null = null;
  readonly marks: Mark[] = [];
  onMark: ((m: Mark) => void) | null = null;

  constructor(
    sampleRate: number,
    private chords: ChordSegment[],
    private opts: { semitones: number; capo: number; delay: number; tuningSemis: number },
  ) {
    this.detector = new StrumDetector(sampleRate);
    this.detector.delay = opts.delay;
    this.detector.tuning = opts.tuningSemis;
  }

  /** Shape the player holds for a sounding chord. */
  shapeOf(chord: ChordCode): ChordCode {
    return chord < 0 ? chord : transpose(chord, Math.round(this.opts.semitones) - this.opts.capo);
  }

  /** Sounding chord (what the mic should hear) for a chord of the original song. */
  private sounding(chord: ChordCode): ChordCode {
    return chord < 0 ? chord : transpose(chord, Math.round(this.opts.semitones));
  }

  mic(samples: Float32Array, time: number) {
    for (const s of this.detector.push(samples, time)) this.strums.push(s);
  }

  /** Call with the engine's anchors, current song time and context time. */
  update(anchors: readonly Anchor[], song: number, now: number, playing: boolean) {
    const first = anchors[anchors.length - 1];
    const jumped = anchors.length !== this.lastAnchorCount || first !== this.lastFirstAnchor;
    this.lastAnchorCount = anchors.length;
    this.lastFirstAnchor = first;
    if (playing) {
      const from = this.lastSong;
      if (song < from - 0.05 || from < 0 || (jumped && song < from)) {
        // Started or jumped back (loop or seek): the chord at the new spot is a change.
        const i = this.chords.findIndex((c) => c.start <= song + 0.05 && song < c.end);
        if (i >= 0) this.addChange(i, Math.max(song, this.chords[i].start), anchors, now);
      } else {
        for (let i = 0; i < this.chords.length; i++) {
          const c = this.chords[i];
          if (c.start > from && c.start <= song) this.addChange(i, c.start, anchors, now);
        }
      }
      this.lastSong = song;
    } else this.lastSong = -1;
    this.settle(now, !playing);
    // Forget old strums.
    while (this.strums.length && this.strums[0].time < now - 15) this.strums.shift();
  }

  private addChange(index: number, songTime: number, anchors: readonly Anchor[], now: number) {
    const c = this.chords[index];
    if (c.chord < 0) return;
    const ctx = ctxOfSong(anchors, songTime, now);
    if (ctx === null) return;
    const prev = index > 0 ? this.chords[index - 1].chord : null;
    // Same chord again (a fix split it, or a repeat): nothing to change, so no mark.
    if (prev !== null && prev === c.chord && songTime > c.start - 0.01) return;
    this.pending.push({ index, ctx, shape: this.shapeOf(c.chord), from: prev !== null && prev >= 0 ? this.shapeOf(prev) : null, songTime });
  }

  /** Judge changes whose window (plus listening time) has passed. `flush` judges all now. */
  private settle(now: number, flush: boolean) {
    const wait = WINDOWS.late + WINDOWS.listen + 0.15;
    while (this.pending.length && (flush || this.pending[0].ctx + wait < now)) {
      const p = this.pending.shift()!;
      const expected = this.sounding(this.chords[p.index].chord);
      const j = judgeChange(p.ctx, expected, this.strums);
      const mark: Mark = {
        index: p.index,
        songTime: p.songTime,
        shape: p.shape,
        from: p.from,
        verdict: j.verdict,
        heard: j.verdict === "wrong" && j.heard !== null && j.heard >= 0 ? transpose(j.heard, -this.opts.capo) : null,
        offset: j.offset,
      };
      this.marks.push(mark);
      this.onMark?.(mark);
    }
  }
}

export interface ScoreSummary {
  total: number;
  right: number;
  wrong: number;
  late: number;
  missed: number;
  /** 0–100: right counts fully, late counts half. */
  score: number;
  /** Up to three changes that went wrong most often. */
  weakest: { from: ChordCode | null; to: ChordCode; misses: number; tries: number; index: number }[];
}

export function summarize(marks: Mark[]): ScoreSummary {
  const count = (v: Verdict) => marks.filter((m) => m.verdict === v).length;
  const total = marks.length;
  const right = count("right");
  const late = count("late");
  const groups = new Map<string, { from: ChordCode | null; to: ChordCode; misses: number; tries: number; index: number }>();
  for (const m of marks) {
    const key = `${m.from}>${m.shape}`;
    const g = groups.get(key) ?? { from: m.from, to: m.shape, misses: 0, tries: 0, index: m.index };
    g.tries++;
    if (m.verdict !== "right") g.misses += m.verdict === "late" ? 0.5 : 1;
    groups.set(key, g);
  }
  const weakest = [...groups.values()]
    .filter((g) => g.misses > 0)
    .sort((a, b) => b.misses / b.tries - a.misses / a.tries || b.misses - a.misses)
    .slice(0, 3);
  return { total, right, late, wrong: count("wrong"), missed: count("missed"), score: total ? Math.round(((right + late / 2) / total) * 100) : 0, weakest };
}

/** Loop around one change: the chord before it and the chord itself. */
export function loopForChange(chords: ChordSegment[], index: number): { start: number; end: number } {
  const prev = chords[Math.max(0, index - 1)];
  const cur = chords[index];
  return { start: prev.start, end: cur.end };
}

/** Delay check: give it the click times and the strums heard; null if it heard too few. */
export function delayFrom(clicks: number[], strums: { time: number }[]): number | null {
  return measureDelay(
    clicks,
    strums.map((s) => s.time),
  );
}

/** Tuning check: average offset (in cents) of clear notes from the nearest semitone at A440. */
export class TuningListener {
  private det: PitchDetector<Float32Array>;
  private buf = new Float32Array(4096);
  private fill = 0;
  private readings: number[] = [];

  constructor(private sampleRate: number) {
    this.det = PitchDetector.forFloat32Array(4096);
  }

  push(samples: Float32Array) {
    for (let i = 0; i < samples.length; i++) {
      this.buf[this.fill++] = samples[i];
      if (this.fill === this.buf.length) {
        let rms = 0;
        for (let j = 0; j < this.buf.length; j++) rms += this.buf[j] * this.buf[j];
        if (Math.sqrt(rms / this.buf.length) > 0.01) {
          const [f, clarity] = this.det.findPitch(this.buf, this.sampleRate);
          if (clarity > 0.93 && f > 70 && f < 700) {
            const midi = 69 + 12 * Math.log2(f / 440);
            this.readings.push((midi - Math.round(midi)) * 100);
          }
        }
        this.buf.copyWithin(0, 2048);
        this.fill = 2048;
      }
    }
  }

  /** Median cents, or null until enough clear notes were heard. */
  cents(): number | null {
    if (this.readings.length < 12) return null;
    const r = [...this.readings].sort((a, b) => a - b);
    return r[Math.floor(r.length / 2)];
  }

  heard(): number {
    return this.readings.length;
  }
}
