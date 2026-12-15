"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Dictionary } from "@/i18n/dictionary";
import { format } from "@/i18n/format";
import type { Locale } from "@/i18n/routing";
import { getAudioContext } from "@/lib/audio/context";
import { CHORD_PAGE_LOCALE, chordPageFor, chordPagePath } from "@/lib/music/chordPages";
import { namingFor } from "@/lib/music/notes";
import type { Analysis, ChordSegment } from "@/lib/studio/analyze";
import { suggestCapo } from "@/lib/studio/capo";
import { Engine, keepAwake, openMicStream } from "@/lib/studio/engine";
import { StrumDetector } from "@/lib/studio/judge";
import { ACCEPT, analysisSignal, analyzeInWorker, decodeFile, songId, SongTooLongError, UnreadableFileError } from "@/lib/studio/load";
import { delayFrom, loopForChange, PlayAlong, summarize, TuningListener, type Mark, type ScoreSummary } from "@/lib/studio/playalong";
import { loadDelay, loadSong, saveDelay, saveSong, DEFAULT_SETTINGS, type SongSettings } from "@/lib/studio/storage";
import { chordLabel, isMinor, keyLabel, rootOf, transpose, type ChordCode } from "@/lib/studio/theory";
import { PrimaryButton, RoundButton, Switch } from "@/components/shell/controls";
import { ChevronLeft, ChevronRight, Mic, PlayTriangle, StopSquare } from "@/components/shell/icons";
import { PageTitle } from "@/components/shell/HowTo";
import { fingeringFor, type Fingering } from "@/lib/studio/fingering";
import { ChordShape } from "./ChordShape";
import { Guitar3D } from "./Guitar3D";
import { Timeline } from "./Timeline";

export type StudioFocus = "slower" | "pitch" | "identifier" | "keyfinder";
type StudioText = Dictionary["studio"];

interface Song {
  name: string;
  id: string;
  buffer: AudioBuffer;
  analysis: Analysis;
  /** Loudness every 10 ms, for the timeline. */
  fine: Float32Array;
}

type Phase = { kind: "start" } | { kind: "loading"; label: string; fraction: number } | { kind: "error"; message: string } | { kind: "ready" };
type Setup = "off" | "mic" | "tune" | "delay" | "ready" | "playing" | "score";

const RATES = Array.from({ length: 16 }, (_, i) => +(0.5 + i * 0.05).toFixed(2));

function clock(s: number) {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, "0")}`;
}

function fineLoudness(buffer: AudioBuffer): Float32Array {
  const ch = buffer.getChannelData(0);
  const step = Math.max(1, Math.round(buffer.sampleRate / 100));
  const out = new Float32Array(Math.ceil(ch.length / step));
  let max = 0;
  for (let i = 0; i < out.length; i++) {
    let m = 0;
    const end = Math.min(ch.length, (i + 1) * step);
    for (let j = i * step; j < end; j += 4) m = Math.max(m, Math.abs(ch[j]));
    out[i] = m;
    max = Math.max(max, m);
  }
  if (max > 0) for (let i = 0; i < out.length; i++) out[i] /= max;
  return out;
}

const isIOS = () => typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)));

export function Studio({ locale, focus, L }: { locale: Locale; focus: StudioFocus; L: StudioText }) {
  const naming = namingFor(locale);
  const [phase, setPhase] = useState<Phase>({ kind: "start" });
  /** The device's measured mic delay (seconds), read from storage once a song is loaded. */
  const [delay, setDelay] = useState<number | null>(null);
  const [song, setSong] = useState<Song | null>(null);
  const [settings, setSettingsRaw] = useState<SongSettings>(DEFAULT_SETTINGS);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [fixing, setFixing] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [pendingA, setPendingA] = useState<number | null>(null);
  /** null: zoomed in on the fingers (the default once a song is loaded); false shows the whole guitar. */
  const [zoom, setZoom] = useState<boolean | null>(null);
  const [panel, setPanel] = useState(false);

  const engine = useRef<Engine | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const release = useRef<(() => void) | null>(null);

  const setSettings = useCallback(
    (patch: Partial<SongSettings>) => {
      setSettingsRaw((s) => {
        const next = { ...s, ...patch };
        if (song) saveSong(song.id, next);
        return next;
      });
    },
    [song],
  );

  const chords: ChordSegment[] = useMemo(() => settings.chords ?? song?.analysis.chords ?? [], [settings.chords, song]);
  const capo = settings.capo;
  const keyShift = settings.semitones;
  /** Shape the player holds for a chord of the original song. */
  const shape = useCallback((c: ChordCode) => (c < 0 ? c : transpose(c, keyShift - capo)), [keyShift, capo]);
  const name = useCallback((c: ChordCode) => chordLabel(c, naming), [naming]);

  // ---------- Loading ----------
  const loadFile = useCallback(
    async (file: File) => {
      let ctx: AudioContext;
      try {
        ctx = getAudioContext();
      } catch {
        setPhase({ kind: "error", message: L.noAudio });
        return;
      }
      engine.current?.stop();
      setPlaying(false);
      setPhase({ kind: "loading", label: L.reading, fraction: 0.02 });
      try {
        const buffer = await decodeFile(file, ctx);
        const signal = await analysisSignal(buffer);
        const analysis = await analyzeInWorker(signal, (p) =>
          setPhase({ kind: "loading", label: p.stage === "beats" ? L.findingBeats : L.findingChords, fraction: 0.05 + (p.stage === "beats" ? p.fraction * 0.35 : 0.35 + p.fraction * 0.6) }),
        );
        const id = songId(file.name, buffer.duration);
        engine.current ??= new Engine(ctx);
        await engine.current.load(buffer);
        engine.current.barSeconds = (60 / (analysis.bpm || 100)) * 4;
        const saved = loadSong(id);
        engine.current.set({ rate: saved.rate, semitones: saved.semitones });
        engine.current.setLoop(saved.loop);
        setSettingsRaw(saved);
        setSong({ name: file.name, id, buffer, analysis, fine: fineLoudness(buffer) });
        setNow(0);
        setDelay(loadDelay());
        setPanel(window.matchMedia("(min-width: 1280px)").matches);
        setPhase({ kind: "ready" });
      } catch (e) {
        if (e instanceof SongTooLongError) setPhase({ kind: "error", message: format(L.tooLong, { len: clock(e.seconds), max: clock(e.limit) }) });
        else if (e instanceof UnreadableFileError) setPhase({ kind: "error", message: L.unreadable });
        else setPhase({ kind: "error", message: L.unreadable });
      }
    },
    [L],
  );

  // ---------- Transport ----------
  const getTime = useCallback(() => engine.current?.songAt() ?? 0, []);

  useEffect(() => {
    if (phase.kind !== "ready") return;
    const id = setInterval(() => {
      const e = engine.current;
      if (!e) return;
      setNow(e.songAt());
      setPlaying(e.playing);
    }, 80);
    return () => clearInterval(id);
  }, [phase.kind]);

  const play = useCallback(
    (from?: number, countIn = false) => {
      const e = engine.current;
      if (!e) return;
      e.play(from, countIn);
      setPlaying(true);
      void keepAwake().then((r) => (release.current = r));
    },
    [],
  );
  const pause = useCallback(() => {
    engine.current?.pause();
    setPlaying(false);
    release.current?.();
    release.current = null;
  }, []);

  useEffect(() => () => {
    engine.current?.dispose();
    engine.current = null;
    release.current?.();
  }, []);

  const setRate = (rate: number) => {
    const r = Math.max(0.5, Math.min(1.25, +rate.toFixed(2)));
    engine.current?.set({ rate: r });
    setSettings({ rate: r });
  };
  const [tuneOffset, setTuneOffset] = useState(0);
  const setKey = (n: number) => {
    const k = Math.max(-6, Math.min(6, n));
    engine.current?.set({ semitones: k + tuneOffset });
    setSettings({ semitones: k });
  };
  const setCapo = (n: number) => setSettings({ capo: Math.max(0, Math.min(7, n)) });

  // Loops snap to chord changes.
  const snap = useCallback(
    (t: number) => {
      const edges = [0, ...chords.map((c) => c.end)];
      let best = edges[0];
      for (const x of edges) if (Math.abs(x - t) < Math.abs(best - t)) best = x;
      return best;
    },
    [chords],
  );
  const setLoop = useCallback(
    (a: number | null, b?: number, countIn = settings.loop?.countIn ?? false) => {
      if (a === null || b === undefined) {
        engine.current?.setLoop(null);
        setSettings({ loop: null });
        return;
      }
      let s = snap(a);
      let e = snap(b);
      if (e <= s) {
        const i = chords.findIndex((c) => c.start <= a && a < c.end);
        if (i < 0) return;
        s = chords[i].start;
        e = chords[i].end;
      }
      const loop = { start: s, end: e, countIn };
      engine.current?.setLoop(loop);
      setSettings({ loop });
    },
    [snap, chords, setSettings, settings.loop?.countIn],
  );

  // ---------- Keyboard ----------
  useEffect(() => {
    if (phase.kind !== "ready") return;
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]") || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const e = engine.current;
      if (!e) return;
      if (ev.code === "Space" && !t.closest("button, a")) {
        ev.preventDefault();
        if (e.playing) pause();
        else play();
      } else if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
        if (t.closest("[role=slider], input[type=range]")) return;
        ev.preventDefault();
        e.seek(e.songAt() + (ev.key === "ArrowLeft" ? -5 : 5));
      } else if (ev.key === "l" || ev.key === "L") {
        if (settings.loop) setLoop(null);
        else {
          const s = e.songAt();
          const i = chords.findIndex((c) => c.start <= s && s < c.end);
          if (i >= 0) setLoop(chords[i].start, chords[Math.min(chords.length - 1, i + 1)].end);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase.kind, play, pause, setLoop, settings.loop, chords]);

  // ---------- Fix a chord ----------
  const fixChord = (index: number, chord: ChordCode) => {
    const next = chords.map((c, i) => (i === index ? { ...c, chord, confidence: 1 } : c));
    setSettings({ chords: mergeSame(next) });
    setFixing(null);
  };
  const moveStart = (index: number, delta: number) => {
    if (index === 0) return;
    const next = chords.map((c) => ({ ...c }));
    const beats = song?.analysis.beats ?? [];
    const cur = next[index];
    const target = delta < 0 ? [...beats].reverse().find((b) => b < cur.start - 0.01) : beats.find((b) => b > cur.start + 0.01);
    if (target === undefined || target <= next[index - 1].start + 0.05 || target >= cur.end - 0.05) return;
    cur.start = target;
    next[index - 1].end = target;
    setSettings({ chords: next });
  };

  // ---------- Play-along ----------
  const [setup, setSetup] = useState<Setup>("off");
  const [micState, setMicState] = useState<"none" | "on" | "denied">("none");
  const mic = useRef<{ stop(): void; sampleRate: number } | null>(null);
  const micSink = useRef<((s: Float32Array, t: number) => void) | null>(null);
  const [delayMsg, setDelayMsg] = useState<string | null>(null);
  const [guitarCents, setGuitarCents] = useState<number | null>(null);
  const [tuneHeard, setTuneHeard] = useState(0);
  const pa = useRef<PlayAlong | null>(null);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [summary, setSummary] = useState<ScoreSummary | null>(null);
  const playStart = useRef(0);

  const stopMic = useCallback(() => {
    mic.current?.stop();
    mic.current = null;
    micSink.current = null;
  }, []);
  useEffect(() => () => stopMic(), [stopMic]);

  const allowMic = async () => {
    const e = engine.current;
    if (!e) return;
    try {
      mic.current = await openMicStream(e.ctx, (s, t) => micSink.current?.(s, t));
      setMicState("on");
      setSetup("tune");
    } catch {
      setMicState("denied");
    }
  };

  // Tuning check listens while on the "tune" step.
  useEffect(() => {
    if (setup !== "tune" || !mic.current) return;
    const tl = new TuningListener(mic.current.sampleRate);
    micSink.current = (s) => tl.push(s);
    const id = setInterval(() => {
      setTuneHeard(tl.heard());
      const c = tl.cents();
      if (c !== null) setGuitarCents(Math.round(c));
    }, 250);
    return () => {
      clearInterval(id);
      micSink.current = null;
    };
  }, [setup]);

  const songCents = song?.analysis.tuningCents ?? 0;
  const tuneDiff = guitarCents === null ? null : guitarCents - songCents;

  const runDelayCheck = () => {
    const e = engine.current;
    if (!e || !mic.current) return;
    setDelayMsg(null);
    const det = new StrumDetector(mic.current.sampleRate);
    const heard: { time: number }[] = [];
    micSink.current = (s, t) => heard.push(...det.push(s, t));
    const t0 = e.ctx.currentTime + 0.6;
    const clicks = e.clicks(t0, 3.2, 4);
    setTimeout(() => {
      micSink.current = null;
      const d = delayFrom(clicks, heard);
      if (d === null) setDelayMsg(L.delayFail);
      else {
        const v = Math.max(0, Math.min(0.6, d));
        saveDelay(v);
        setDelay(v);
        setDelayMsg(format(L.delayDone, { ms: Math.round(v * 1000) }));
      }
    }, 4500);
  };

  const startPlayAlong = (from?: number) => {
    const e = engine.current;
    if (!e) return;
    const withMic = micState === "on" && mic.current;
    setMarks([]);
    setSummary(null);
    if (withMic) {
      const p = new PlayAlong(mic.current!.sampleRate, chords, { semitones: keyShift, capo, delay: delay ?? 0, tuningSemis: (guitarCents ?? 0) / 100 });
      p.onMark = (m) => setMarks((ms) => [...ms, m]);
      pa.current = p;
      micSink.current = (s, t) => p.mic(s, t);
    } else pa.current = null;
    const start = from ?? (settings.loop ? settings.loop.start : e.songAt() >= e.duration - 1 ? 0 : e.songAt());
    playStart.current = start;
    e.onEnded = () => finishPlayAlong();
    play(start, true);
    setSetup("playing");
  };

  const finishPlayAlong = useCallback(() => {
    const e = engine.current;
    if (e) {
      e.onEnded = null;
      if (e.playing) e.pause();
    }
    setPlaying(false);
    release.current?.();
    const p = pa.current;
    if (p && e) {
      p.update(e.timeline(), e.songAt(), e.ctx.currentTime + 10, false);
      const s = summarize(p.marks);
      setSummary(s);
      if (s.total > 0) setSettingsRaw((cur) => {
        const best = Math.max(cur.best ?? 0, s.score);
        const next = { ...cur, best };
        if (song) saveSong(song.id, next);
        return next;
      });
      pa.current = null;
      micSink.current = null;
      setSetup("score");
    } else setSetup("off");
  }, [song]);

  // Drive the judge while playing.
  useEffect(() => {
    if (setup !== "playing") return;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const e = engine.current;
      const p = pa.current;
      if (e && p) p.update(e.timeline(), e.songAt(), e.ctx.currentTime, e.playing);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [setup]);

  // ---------- Render ----------
  const G = L.guide;
  if (phase.kind !== "ready" || !song) {
    return (
      <section
        className="mx-auto flex w-full max-w-[1400px] flex-col items-center gap-6 px-6 text-center"
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const f = e.dataTransfer.files[0];
          if (f && phase.kind !== "loading") void loadFile(f);
        }}
      >
        <PageTitle>{L.titles[focus]}</PageTitle>
        <p className="m-0 max-w-[640px] text-[17px] leading-relaxed text-muted">{L.intro[focus]}</p>
        <div
          className={`flex w-full max-w-[560px] flex-col items-center justify-center gap-4 rounded-[28px] border-2 border-dashed px-6 py-8 ${dragOver ? "border-accent bg-flash" : "border-raised bg-surface"}`}
        >
          {phase.kind === "loading" ? (
            <div className="flex w-full max-w-[420px] flex-col gap-3" role="status" aria-live="polite">
              <span className="text-lg font-semibold">{phase.label}</span>
              <div className="h-3 w-full overflow-hidden rounded-full bg-inset" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(phase.fraction * 100)}>
                <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${Math.round(phase.fraction * 100)}%` }} />
              </div>
            </div>
          ) : (
            <>
              <span className="hidden font-display text-2xl font-bold min-[860px]:block">{L.drop}</span>
              <PrimaryButton onClick={() => fileInput.current?.click()} className="w-full max-w-[320px]">
                {L.choose}
              </PrimaryButton>
              <span className="text-sm text-muted">{L.formats}</span>
              {phase.kind === "error" && (
                <p role="alert" className="m-0 max-w-[480px] text-[15px] font-semibold text-bad">
                  {phase.message}
                </p>
              )}
            </>
          )}
          <input
            ref={fileInput}
            type="file"
            accept={ACCEPT}
            className="hidden"
            aria-label={L.choose}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void loadFile(f);
            }}
          />
        </div>
        <p className="m-0 text-sm font-semibold text-accent-text">{L.privacy}</p>
        <Guitar3D
          chord={PREVIEW_CHORD}
          next={-1}
          showNext={false}
          capo={0}
          close={false}
          playing={false}
          strum={0}
          label={format(G.guitar, { chord: name(PREVIEW_CHORD) })}
          fallback={<ChordShape chord={PREVIEW_CHORD} label={format(L.shapeOf, { chord: name(PREVIEW_CHORD) })} />}
          className="h-[260px] w-full min-[640px]:h-[min(46vh,520px)]"
        />
        <p className="m-0 -mt-2 max-w-[560px] text-[15px] leading-relaxed text-muted">{G.preview}</p>
        <Legend G={G} fingering={fingeringFor(PREVIEW_CHORD)} showNext={false} />
      </section>
    );
  }

  const a = song.analysis;
  const curIndex = chords.findIndex((c) => c.start <= now + 1e-3 && now < c.end);
  const cur = curIndex >= 0 ? chords[curIndex] : null;
  let nextIndex = curIndex + 1;
  while (nextIndex < chords.length && chords[nextIndex].chord === (cur?.chord ?? -2)) nextIndex++;
  const nxt = nextIndex < chords.length ? chords[nextIndex] : null;
  // Before the first chord starts, show the first chord so there's something to hold.
  const heldShape = cur ? shape(cur.chord) : now < (chords[0]?.start ?? 0) && chords[0] ? shape(chords[0].chord) : -1;
  const nextShape = nxt ? shape(nxt.chord) : -1;
  // While paused on a rest (like the silence before a song starts), show the chord that comes next,
  // so a beginner always sees where to put their fingers before pressing Play.
  const curShape = heldShape < 0 && !playing && nxt ? nextShape : heldShape;
  const untilNext = nxt ? Math.max(0, (nxt.start - now) / settings.rate) : 0;
  const countdown = nxt && cur ? Math.min(1, Math.max(0, (now - cur.start) / Math.max(0.01, nxt.start - cur.start))) : 0;
  const shiftedKey = { root: (a.key.root + keyShift + 12) % 12, minor: a.key.minor };
  const keyText = keyLabel(shiftedKey, naming, L.minor, L.major);
  const best = suggestCapo(chords, keyShift);
  const lastMark = marks[marks.length - 1];
  const fingering = fingeringFor(curShape);
  const showNext = playing && !!nxt && untilNext < 1.6 && nextShape !== curShape;
  const close = zoom ?? true;

  const chordLink = (c: ChordCode) => {
    if (c < 0 || locale !== CHORD_PAGE_LOCALE) return null;
    const p = chordPageFor(rootOf(c), isMinor(c) ? "min" : "maj");
    return p ? chordPagePath(p) : null;
  };
  const curLink = chordLink(curShape);

  const speedControl = (
    <Control key="speed" label={L.speed} value={`${Math.round(settings.rate * 100)}%`} highlight={focus === "slower"}>
      <RoundButton label={L.slower} onClick={() => setRate(settings.rate - 0.05)} className="size-12">
        −
      </RoundButton>
      <input
        type="range"
        min={0}
        max={RATES.length - 1}
        step={1}
        value={RATES.indexOf(+settings.rate.toFixed(2))}
        aria-label={L.speed}
        aria-valuetext={`${Math.round(settings.rate * 100)}%`}
        onChange={(e) => setRate(RATES[+e.target.value])}
        className="min-w-0 flex-1 accent-[var(--color-accent)]"
      />
      <RoundButton label={L.faster} onClick={() => setRate(settings.rate + 0.05)} className="size-12">
        +
      </RoundButton>
    </Control>
  );
  const keyControl = (
    <Control key="key" label={L.keyShift} value={`${keyShift > 0 ? "+" : ""}${keyShift} · ${keyText}`} highlight={focus === "pitch"}>
      <RoundButton label={L.keyDown} onClick={() => setKey(keyShift - 1)} className="size-12">
        −
      </RoundButton>
      <input
        type="range"
        min={-6}
        max={6}
        step={1}
        value={keyShift}
        aria-label={L.keyShift}
        onChange={(e) => setKey(+e.target.value)}
        className="min-w-0 flex-1 accent-[var(--color-accent)]"
      />
      <RoundButton label={L.keyUp} onClick={() => setKey(keyShift + 1)} className="size-12">
        +
      </RoundButton>
    </Control>
  );
  const capoControl = (
    <Control key="capo" label={L.capo} value={capo ? format(L.capoFret, { n: capo }) : L.noCapo}>
      <RoundButton label={`${L.capo} −`} onClick={() => setCapo(capo - 1)} className="size-12">
        −
      </RoundButton>
      <button
        type="button"
        onClick={() => setCapo(best)}
        aria-pressed={capo === best}
        className={`min-h-11 flex-1 cursor-pointer rounded-full border-none px-3 text-sm font-bold ${capo === best ? "bg-inset text-muted" : "bg-accent text-on-accent"}`}
      >
        {best ? format(L.suggested, { n: best }) : L.noCapo}
      </button>
      <RoundButton label={`${L.capo} +`} onClick={() => setCapo(capo + 1)} className="size-12">
        +
      </RoundButton>
    </Control>
  );
  const controls = focus === "pitch" ? [keyControl, speedControl, capoControl] : [speedControl, keyControl, capoControl];
  const pill = "min-h-11 cursor-pointer rounded-full border-none px-4 text-sm font-bold";

  return (
    <section className="flex w-full flex-col gap-4 px-4 min-[640px]:px-6">
      {/* Top bar: what's loaded, and the two buttons that change the page. */}
      <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center gap-x-5 gap-y-2">
        <h1 className="m-0 font-display text-xl font-extrabold tracking-[-0.02em] min-[860px]:text-2xl">{L.titles[focus]}</h1>
        <span className="min-w-0 flex-1 truncate text-[15px] text-muted" title={song.name}>
          {song.name}
        </span>
        <Fact label={L.key} value={keyText} big={focus === "keyfinder"} />
        <Fact label={L.bpm} value={String(Math.round(a.bpm * settings.rate))} />
        <Fact label={L.length} value={clock(a.duration)} />
        <button
          type="button"
          onClick={() => {
            pause();
            stopMic();
            setMicState("none");
            setSetup("off");
            setSong(null);
            setPhase({ kind: "start" });
          }}
          className={`${pill} bg-inset text-ink`}
        >
          {L.newSong}
        </button>
        <button type="button" onClick={() => setPanel(!panel)} aria-expanded={panel} aria-controls="studio-settings" className={`${pill} inline-flex items-center gap-2 ${panel ? "bg-raised text-ink" : "bg-inset text-ink"}`}>
          <SlidersIcon />
          {panel ? G.hideSettings : G.settings}
        </button>
      </div>

      <div className={`mx-auto grid w-full max-w-[1600px] gap-6 ${panel ? "min-[1024px]:grid-cols-[minmax(0,1fr)_360px]" : ""}`}>
        {/* Stage */}
        <div className="flex min-w-0 flex-col gap-4">
          {/* Now / next */}
          <div className="flex flex-wrap items-end justify-center gap-x-10 gap-y-2 pt-2" aria-live="off">
            <div className="flex flex-col items-center">
              <span className="text-sm font-semibold text-muted">{L.now}</span>
              <span className="font-display text-[56px] leading-none font-extrabold text-accent-text min-[860px]:text-[72px]">{curShape >= 0 ? name(curShape) : "–"}</span>
            </div>
            <div className="flex flex-col items-center opacity-70">
              <span className="text-sm font-semibold text-muted">{L.next}</span>
              <span className="font-display text-[32px] leading-none font-bold min-[860px]:text-[40px]">{nxt ? name(nextShape) : "–"}</span>
              <span className="text-sm tabular text-muted">{nxt ? `${untilNext.toFixed(1)} s` : " "}</span>
            </div>
          </div>
          <div className="mx-auto h-1.5 w-full max-w-[520px] overflow-hidden rounded-full bg-inset" aria-hidden="true">
            <div className="h-full bg-accent" style={{ width: `${countdown * 100}%` }} />
          </div>

          {/* The guitar */}
          <div className="relative">
            <Guitar3D
              chord={curShape}
              next={nextShape}
              showNext={showNext}
              capo={capo}
              close={close}
              playing={playing}
              strum={curIndex}
              label={curShape >= 0 ? format(G.guitar, { chord: name(curShape) }) : G.noChord}
              fallback={<ChordShape chord={curShape} label={format(L.shapeOf, { chord: name(curShape) })} size={200} />}
              className="h-[300px] w-full min-[640px]:h-[min(58vh,620px)]"
            />
            <button
              type="button"
              onClick={() => setZoom(!close)}
              className={`${pill} absolute top-2 right-2 inline-flex items-center gap-2 bg-surface/90 text-ink max-[639px]:hidden`}
            >
              <ZoomIcon out={close} />
              {close ? G.zoomOut : G.zoomIn}
            </button>
            {capo > 0 && (
              <span className="absolute top-2 left-2 rounded-full bg-surface/90 px-4 py-2 text-sm font-bold">{format(L.capoFret, { n: capo })}</span>
            )}
          </div>

          {curShape < 0 ? <p className="m-0 text-center text-[15px] text-muted">{G.noChord}</p> : <Legend G={G} fingering={fingering} showNext={showNext} />}
          {curLink && (
            <a href={curLink} target="_blank" rel="noopener" className="self-center text-sm font-semibold text-accent-text">
              {format(L.chordPage, { chord: name(curShape) })}
            </a>
          )}
          {setup === "playing" && lastMark && (
            <div className="self-center">
              <MarkTip L={L} mark={lastMark} name={name} />
            </div>
          )}
          {cur && cur.confidence < 0.5 && setup !== "playing" && (
            <button type="button" onClick={() => setFixing(curIndex)} className={`${pill} self-center bg-inset text-ink`}>
              {L.check}
            </button>
          )}

          {/* Transport */}
          <div className="flex items-center justify-center gap-4">
            <RoundButton label={L.back5} onClick={() => engine.current?.seek(engine.current.songAt() - 5)}>
              <ChevronLeft />
            </RoundButton>
            <PrimaryButton active={playing} onClick={() => (playing ? pause() : play())} className="w-[200px]" ariaLabel={playing ? L.pause : L.play}>
              {playing ? <StopSquare /> : <PlayTriangle />}
              {playing ? L.pause : L.play}
            </PrimaryButton>
            <RoundButton label={L.fwd5} onClick={() => engine.current?.seek(engine.current.songAt() + 5)}>
              <ChevronRight />
            </RoundButton>
          </div>
          <span className="tabular text-center text-sm text-muted">
            {clock(now)} / {clock(a.duration)}
          </span>
          <p className="m-0 text-center text-[15px] text-muted">{playing ? G.slowTip : G.playHint}</p>

          {/* Play along with a score */}
          <div className="flex justify-center">
            <PlayAlongPanel
              L={L}
              setup={setup}
              micState={micState}
              hasDelay={delay !== null}
              delayMsg={delayMsg}
              tuneHeard={tuneHeard}
              tuneDiff={tuneDiff}
              summary={summary}
              best={settings.best}
              name={name}
              onOpen={() => setSetup(micState === "on" ? (delay === null ? "delay" : "ready") : "mic")}
              onAllow={allowMic}
              onNoMic={() => setSetup("ready")}
              onMatchTune={() => {
                const off = (tuneDiff ?? 0) / 100;
                setTuneOffset(off);
                engine.current?.set({ semitones: keyShift + off });
                setSetup(delay === null ? "delay" : "ready");
              }}
              onTuneNext={() => setSetup(delay === null ? "delay" : "ready")}
              onDelay={runDelayCheck}
              onDelayNext={() => setSetup("ready")}
              onRemeasure={() => setSetup("delay")}
              onStart={() => startPlayAlong()}
              onStop={finishPlayAlong}
              onTryAgain={() => startPlayAlong(playStart.current)}
              onLoopWeakest={() => {
                const w = summary?.weakest[0];
                if (!w) return;
                const r = loopForChange(chords, w.index);
                setLoop(r.start, r.end, true);
                startPlayAlong(r.start);
              }}
              onNewSong={() => fileInput.current?.click()}
              isIOS={isIOS()}
            />
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <Timeline
              fine={song.fine}
              duration={a.duration}
              chords={chords.map((c) => ({ ...c, chord: shape(c.chord) }))}
              label={L.timeline}
              loop={settings.loop}
              marks={marks}
              getTime={getTime}
              chordName={name}
              onSeek={(t) => engine.current?.seek(t)}
              onLoop={(s, e) => setLoop(s, e)}
              onChordTap={(i) => {
                pause();
                setFixing(i);
              }}
            />
            <p className="m-0 text-sm text-muted">{L.loopHint}</p>
          </div>

          {fixing !== null && chords[fixing] && (
            <FixPanel
              L={L}
              time={clock(chords[fixing].start)}
              current={shape(chords[fixing].chord)}
              name={name}
              onPick={(c) => fixChord(fixing, transpose(c, capo - keyShift))}
              onMove={(d) => moveStart(fixing, d)}
              canMove={fixing > 0}
              onReset={settings.chords ? () => setSettings({ chords: null }) : null}
              onClose={() => setFixing(null)}
            />
          )}
          <p className="m-0 text-center text-sm font-semibold text-accent-text">{L.privacy}</p>
        </div>

        {/* Settings: a side panel on wide screens, a sheet from the bottom on phones. */}
        {panel && (
          <>
            <button type="button" aria-label={G.hideSettings} onClick={() => setPanel(false)} className="fixed inset-0 z-40 cursor-default border-none bg-black/50 min-[1024px]:hidden" />
            <aside
              id="studio-settings"
              aria-label={G.settings}
              onKeyDown={(e) => e.key === "Escape" && setPanel(false)}
              className="flex flex-col gap-4 max-[1023px]:fixed max-[1023px]:inset-x-0 max-[1023px]:bottom-0 max-[1023px]:z-50 max-[1023px]:max-h-[80dvh] max-[1023px]:overflow-y-auto max-[1023px]:rounded-t-[28px] max-[1023px]:bg-bg max-[1023px]:p-5 max-[1023px]:pb-8 max-[1023px]:shadow-[0_-12px_40px_rgba(0,0,0,0.45)] min-[1024px]:sticky min-[1024px]:top-4 min-[1024px]:max-h-[calc(100dvh-2rem)] min-[1024px]:self-start min-[1024px]:overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="m-0 font-display text-xl font-bold">{G.settings}</h2>
                <button type="button" onClick={() => setPanel(false)} aria-label={G.hideSettings} className="flex size-11 cursor-pointer items-center justify-center rounded-full border-none bg-inset text-xl text-ink">
                  ×
                </button>
              </div>
              {controls}
              <div className="flex flex-col gap-3 rounded-2xl bg-surface px-5 py-4">
                <span className="font-semibold">{L.loop}</span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingA(snap(engine.current?.songAt() ?? 0))}
                    className={`${pill} ${pendingA !== null ? "bg-accent text-on-accent" : "bg-inset text-ink"}`}
                  >
                    {L.setA}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const b = engine.current?.songAt() ?? 0;
                      const s = pendingA ?? settings.loop?.start ?? 0;
                      setPendingA(null);
                      setLoop(s, b);
                    }}
                    className={`${pill} bg-inset text-ink`}
                  >
                    {L.setB}
                  </button>
                  {settings.loop && (
                    <button type="button" onClick={() => setLoop(null)} className={`${pill} bg-inset text-ink`}>
                      {L.clearLoop}
                    </button>
                  )}
                </div>
                {settings.loop && (
                  <span className="tabular text-sm text-muted">
                    {clock(settings.loop.start)} – {clock(settings.loop.end)}
                  </span>
                )}
                <Switch
                  label={L.countIn}
                  checked={settings.loop?.countIn ?? false}
                  onChange={(v) => (settings.loop ? setLoop(settings.loop.start, settings.loop.end, v) : undefined)}
                />
              </div>
              <p className="m-0 hidden text-sm text-muted min-[1024px]:block">{L.keys}</p>
            </aside>
          </>
        )}
      </div>
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPT}
        className="hidden"
        aria-label={L.choose}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) {
            setSetup("off");
            void loadFile(f);
          }
        }}
      />
    </section>
  );
}

const PREVIEW_CHORD: ChordCode = 7; // G major

/** What each mark on the guitar means, showing only the marks the current chord uses. */
function Legend({ G, fingering, showNext }: { G: StudioText["guide"]; fingering: Fingering | null; showNext: boolean }) {
  if (!fingering) return null;
  const open = fingering.frets.some((f) => f === 0);
  const muted = fingering.frets.some((f) => f === null);
  const item = "flex items-center gap-2 text-[15px]";
  return (
    <ul className="m-0 mx-auto flex max-w-[980px] list-none flex-wrap items-center justify-center gap-x-6 gap-y-2 p-0">
      <li className={item}>
        <MarkIcon kind="dot" />
        <span>
          {G.dot} <span className="text-muted">({G.fingers})</span>
        </span>
      </li>
      {fingering.barre && (
        <li className={item}>
          <MarkIcon kind="bar" />
          {G.bar}
        </li>
      )}
      {open && (
        <li className={item}>
          <MarkIcon kind="open" />
          {G.open}
        </li>
      )}
      {muted && (
        <li className={item}>
          <MarkIcon kind="muted" />
          {G.muted}
        </li>
      )}
      {showNext && (
        <li className={item}>
          <MarkIcon kind="ghost" />
          {G.comingUp}
        </li>
      )}
      <li className={`${item} font-semibold`}>{G.strum}</li>
    </ul>
  );
}

function MarkIcon({ kind }: { kind: "dot" | "bar" | "open" | "muted" | "ghost" }) {
  return (
    <svg width={kind === "bar" ? 34 : 22} height={22} viewBox={kind === "bar" ? "0 0 34 22" : "0 0 22 22"} aria-hidden="true" className="shrink-0">
      {kind === "dot" && (
        <>
          <circle cx={11} cy={11} r={10} fill="#39ff88" stroke="#0b0d0c" strokeWidth={1.2} />
          <text x={11} y={15.5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#0b0d0c">
            1
          </text>
        </>
      )}
      {kind === "bar" && <rect x={1} y={5} width={32} height={12} rx={6} fill="#39ff88" />}
      {kind === "open" && (
        <>
          <circle cx={11} cy={11} r={10} fill="rgba(9,10,10,0.6)" />
          <circle cx={11} cy={11} r={6} fill="none" stroke="#39ff88" strokeWidth={2.4} />
        </>
      )}
      {kind === "muted" && (
        <>
          <circle cx={11} cy={11} r={10} fill="rgba(9,10,10,0.6)" />
          <path d="M7 7l8 8M15 7l-8 8" stroke="#ff6b6b" strokeWidth={2.4} strokeLinecap="round" />
        </>
      )}
      {kind === "ghost" && <circle cx={11} cy={11} r={9} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="4 3" />}
    </svg>
  );
}

function SlidersIcon() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
      <circle cx={16} cy={6} r={2} />
      <circle cx={10} cy={12} r={2} />
      <circle cx={18} cy={18} r={2} />
    </svg>
  );
}

function ZoomIcon({ out }: { out: boolean }) {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      <circle cx={10.5} cy={10.5} r={6.5} />
      <path d="M15.5 15.5L20 20M7.5 10.5h6" />
      {!out && <path d="M10.5 7.5v6" />}
    </svg>
  );
}

/** Join neighbours that ended up with the same chord after a fix. */
function mergeSame(chords: ChordSegment[]): ChordSegment[] {
  const out: ChordSegment[] = [];
  for (const c of chords) {
    const last = out[out.length - 1];
    if (last && last.chord === c.chord) last.end = c.end;
    else out.push({ ...c });
  }
  return out;
}

function Fact({ label, value, big = false }: { label: string; value: string; big?: boolean }) {
  return (
    <span className="flex items-baseline gap-2">
      <span className="text-sm text-muted">{label}</span>
      <span className={`tabular font-bold ${big ? "font-display text-3xl text-accent-text" : "text-lg"}`}>{value}</span>
    </span>
  );
}

function Control({ label, value, highlight = false, children }: { label: string; value: string; highlight?: boolean; children: ReactNode }) {
  return (
    <div className={`flex flex-col gap-3 rounded-2xl bg-surface px-5 py-4 ${highlight ? "ring-2 ring-accent" : ""}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">{label}</span>
        <span className="tabular text-sm font-bold text-accent-text">{value}</span>
      </div>
      <div className="flex items-center gap-3">{children}</div>
    </div>
  );
}

function MarkTip({ L, mark, name }: { L: StudioText; mark: Mark; name: (c: ChordCode) => string }) {
  const color = { right: "text-ok", wrong: "text-bad", late: "text-[#f5b54a]", missed: "text-muted" }[mark.verdict];
  const text =
    mark.verdict === "right"
      ? `${L.right}: ${name(mark.shape)}`
      : mark.verdict === "wrong"
        ? format(L.tipWrong, { heard: mark.heard !== null ? name(mark.heard) : "?", chord: name(mark.shape) })
        : mark.verdict === "late"
          ? format(L.tipLate, { chord: name(mark.shape), ms: Math.round((mark.offset ?? 0) * 1000) })
          : format(L.tipMissed, { chord: name(mark.shape) });
  return (
    <p role="status" className={`m-0 text-lg font-bold ${color}`}>
      {text}
    </p>
  );
}

function PlayAlongPanel(p: {
  L: StudioText;
  setup: Setup;
  micState: "none" | "on" | "denied";
  hasDelay: boolean;
  delayMsg: string | null;
  tuneHeard: number;
  tuneDiff: number | null;
  summary: ScoreSummary | null;
  best: number | null;
  name: (c: ChordCode) => string;
  isIOS: boolean;
  onOpen(): void;
  onAllow(): void;
  onNoMic(): void;
  onMatchTune(): void;
  onTuneNext(): void;
  onDelay(): void;
  onDelayNext(): void;
  onRemeasure(): void;
  onStart(): void;
  onStop(): void;
  onTryAgain(): void;
  onLoopWeakest(): void;
  onNewSong(): void;
}) {
  const { L } = p;
  const btn = "min-h-11 cursor-pointer rounded-full border-none px-5 text-sm font-bold";
  const secondary = `${btn} bg-inset text-ink`;
  if (p.setup === "off") {
    return (
      <button type="button" onClick={p.onOpen} className={`${secondary} inline-flex items-center gap-2`}>
        <Mic />
        {L.playAlong}
      </button>
    );
  }
  return (
    <div className="flex w-full max-w-[640px] flex-col gap-4 rounded-[28px] bg-surface p-6">
      <h2 className="m-0 font-display text-2xl font-bold">{p.setup === "score" ? L.scoreTitle : L.playAlong}</h2>
      {p.setup === "mic" && (
        <>
          <p className="m-0 text-[15px] leading-relaxed text-muted">{L.micWhy}</p>
          <p className="m-0 text-[15px] leading-relaxed">{L.headphones}</p>
          {p.isIOS && <p className="m-0 text-sm text-muted">{L.iphoneTip}</p>}
          {p.micState === "denied" && (
            <p role="alert" className="m-0 text-[15px] font-semibold text-bad">
              {L.micDenied}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            {p.micState !== "denied" && (
              <button type="button" onClick={p.onAllow} className={`${btn} bg-accent text-on-accent`}>
                {L.allowMic}
              </button>
            )}
            <button type="button" onClick={p.onNoMic} className={secondary}>
              {L.noMic}
            </button>
          </div>
        </>
      )}
      {p.setup === "tune" && (
        <>
          <p className="m-0 text-[15px]">{L.tuneCheck}</p>
          <div className="h-2 w-full max-w-[320px] overflow-hidden rounded-full bg-inset" aria-hidden="true">
            <div className="h-full bg-accent" style={{ width: `${Math.min(100, (p.tuneHeard / 12) * 100)}%` }} />
          </div>
          {p.tuneDiff !== null && (
            <p role="status" className="m-0 text-[15px] font-semibold">
              {Math.abs(p.tuneDiff) <= 15 ? L.tuneOk : format(L.tuneOff, { cents: Math.abs(p.tuneDiff), dir: p.tuneDiff > 0 ? L.above : L.below })}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            {p.tuneDiff !== null && Math.abs(p.tuneDiff) > 15 && (
              <button type="button" onClick={p.onMatchTune} className={`${btn} bg-accent text-on-accent`}>
                {L.tuneMatch}
              </button>
            )}
            <button type="button" onClick={p.onTuneNext} className={secondary}>
              {p.tuneDiff === null ? L.skip : L.next2}
            </button>
          </div>
        </>
      )}
      {p.setup === "delay" && (
        <>
          <p className="m-0 text-[15px]">{L.delayCheck}</p>
          {p.delayMsg && (
            <p role="status" className="m-0 text-[15px] font-semibold">
              {p.delayMsg}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={p.onDelay} className={`${btn} ${p.hasDelay ? "bg-inset text-ink" : "bg-accent text-on-accent"}`}>
              {p.hasDelay ? L.delayAgain : L.delayStart}
            </button>
            {p.hasDelay && (
              <button type="button" onClick={p.onDelayNext} className={`${btn} bg-accent text-on-accent`}>
                {L.next2}
              </button>
            )}
          </div>
        </>
      )}
      {p.setup === "ready" && (
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={p.onStart} className={`${btn} bg-accent text-on-accent`}>
            {L.start}
          </button>
          {p.micState === "on" && (
            <button type="button" onClick={p.onRemeasure} className={secondary}>
              {L.delayAgain}
            </button>
          )}
        </div>
      )}
      {p.setup === "playing" && (
        <button type="button" onClick={p.onStop} className={`${secondary} self-start`}>
          {L.stopPlayAlong}
        </button>
      )}
      {p.setup === "score" && p.summary && (
        <>
          <div className="flex flex-wrap items-baseline gap-4">
            <span className="font-display text-[64px] leading-none font-extrabold text-accent-text">{p.summary.score}%</span>
            {p.best !== null && <span className="text-sm font-semibold text-muted">{format(L.best, { n: p.best })}</span>}
          </div>
          <p className="m-0 text-[15px]">
            {format(L.counts, { right: p.summary.right, wrong: p.summary.wrong, late: p.summary.late, missed: p.summary.missed })}
          </p>
          {p.summary.weakest.length > 0 && (
            <>
              <h3 className="m-0 text-lg font-bold">{L.weakest}</h3>
              <ol className="m-0 flex flex-col gap-1 pl-5">
                {p.summary.weakest.map((w, i) => (
                  <li key={i} className="text-[15px]">
                    {w.from !== null ? `${p.name(w.from)} → ` : ""}
                    {p.name(w.to)} ({Math.round(((w.tries - w.misses) / w.tries) * 100)}%)
                  </li>
                ))}
              </ol>
            </>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={p.onTryAgain} className={`${btn} bg-accent text-on-accent`}>
              {L.tryAgain}
            </button>
            {p.summary.weakest.length > 0 && (
              <button type="button" onClick={p.onLoopWeakest} className={secondary}>
                {L.loopWeakest}
              </button>
            )}
            <button type="button" onClick={p.onNewSong} className={secondary}>
              {L.newSong}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function FixPanel({
  L,
  time,
  current,
  name,
  onPick,
  onMove,
  canMove,
  onReset,
  onClose,
}: {
  L: StudioText;
  time: string;
  current: ChordCode;
  name: (c: ChordCode) => string;
  onPick: (c: ChordCode) => void;
  onMove: (d: number) => void;
  canMove: boolean;
  onReset: (() => void) | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="group"
      aria-label={format(L.fixTitle, { time })}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="flex flex-col gap-4 rounded-[28px] bg-surface p-6 outline-none"
    >
      <h2 className="m-0 font-display text-xl font-bold">{format(L.fixTitle, { time })}</h2>
      <span className="text-sm font-semibold text-muted">{L.fixPick}</span>
      <div className="grid grid-cols-6 gap-2 min-[860px]:grid-cols-12">
        {Array.from({ length: 24 }, (_, c) => (
          <button
            key={c}
            type="button"
            aria-pressed={c === current}
            onClick={() => onPick(c)}
            className={`min-h-11 cursor-pointer rounded-xl border-none text-sm font-bold ${c === current ? "bg-accent text-on-accent" : "bg-inset text-ink"}`}
          >
            {name(c)}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {canMove && (
          <>
            <span className="text-sm font-semibold text-muted">{L.moveStart}</span>
            <button type="button" onClick={() => onMove(-1)} className="min-h-11 cursor-pointer rounded-full border-none bg-inset px-4 text-sm font-bold text-ink">
              {L.earlier}
            </button>
            <button type="button" onClick={() => onMove(1)} className="min-h-11 cursor-pointer rounded-full border-none bg-inset px-4 text-sm font-bold text-ink">
              {L.later}
            </button>
          </>
        )}
        {onReset && (
          <button type="button" onClick={onReset} className="min-h-11 cursor-pointer rounded-full border-none bg-inset px-4 text-sm font-bold text-ink">
            {L.resetFixes}
          </button>
        )}
        <button type="button" onClick={onClose} className="ml-auto min-h-11 cursor-pointer rounded-full border-none bg-accent px-5 text-sm font-bold text-on-accent">
          {L.done}
        </button>
      </div>
    </div>
  );
}
