"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { ChordSegment } from "@/lib/studio/analyze";
import { LOW_CONFIDENCE } from "@/lib/studio/analyze";
import type { Verdict } from "@/lib/studio/judge";

/** Seconds shown across the main lane. */
const WINDOW = 16;
const LANE = 30;
const OVERVIEW = 26;

export interface TimelineMark {
  songTime: number;
  verdict: Verdict;
}

const VERDICT_COLOR: Record<Verdict, string> = { right: "#1ecf9a", wrong: "#ff5c5c", late: "#f5b54a", missed: "#8f959b" };

/**
 * The song as a scrolling waveform with the chords above it, and the whole song in a thin strip
 * below. Click to jump, drag across the waveform to loop, tap a chord name to fix it.
 */
export function Timeline({
  fine,
  duration,
  chords,
  label,
  loop,
  marks,
  getTime,
  onSeek,
  onLoop,
  onChordTap,
  chordName,
  className = "h-[170px] min-[860px]:h-[200px]",
}: {
  /** Loudness every 10 ms. */
  fine: Float32Array;
  duration: number;
  chords: ChordSegment[];
  label: string;
  loop: { start: number; end: number } | null;
  marks: TimelineMark[];
  getTime: () => number;
  onSeek: (t: number) => void;
  onLoop: (a: number, b: number) => void;
  onChordTap: (index: number) => void;
  chordName: (c: number) => string;
  /** The canvas height (Tailwind classes). The drawing fits whatever height it gets. */
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({ chords, loop, marks, chordName, fine, duration });
  useLayoutEffect(() => {
    state.current = { chords, loop, marks, chordName, fine, duration };
  });
  const drag = useRef<{
    x: number;
    t: number;
    moved: boolean;
    lane: "chords" | "wave" | "overview";
  } | null>(null);
  const preview = useRef<{ a: number; b: number } | null>(null);

  useEffect(() => {
    const c = canvas.current!;
    let raf = 0;
    let frameNo = 0;
    let colors = { ink: "#eee", muted: "#999", accent: "#39ff88", inset: "#17191b", raised: "#26292d" };
    let lastKey = "";
    let lastState: unknown[] = [];
    const draw = () => {
      raf = requestAnimationFrame(draw);
      // Theme colours are read twice a second, not every frame (reading styles forces a layout pass).
      if (frameNo++ % 30 === 0) {
        const css = getComputedStyle(c);
        colors = {
          ink: css.getPropertyValue("--color-ink") || "#eee",
          muted: css.getPropertyValue("--color-muted") || "#999",
          accent: css.getPropertyValue("--color-accent") || "#39ff88",
          inset: css.getPropertyValue("--color-inset") || "#17191b",
          raised: css.getPropertyValue("--color-raised") || "#26292d",
        };
      }
      const { ink, muted, accent, inset, raised } = colors;
      const dpr = window.devicePixelRatio || 1;
      const w = c.clientWidth;
      const h = c.clientHeight;
      const s = state.current;
      const now = getTime();
      // Skip the frame when nothing on it has changed (paused, not dragging).
      const pv = preview.current;
      const key = `${now}|${w}|${h}|${dpr}|${pv?.a}|${pv?.b}|${ink}|${accent}`;
      const st = [s.chords, s.loop, s.marks, s.fine, s.duration];
      if (key === lastKey && st.every((v, i) => v === lastState[i])) return;
      lastKey = key;
      lastState = st;
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      const g = c.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const t0 = viewStart(now, s.duration);
      const x = (t: number) => ((t - t0) / WINDOW) * w;
      const waveTop = LANE + 4;
      const waveH = h - LANE - OVERVIEW - 12;
      // Loop region.
      const lp = preview.current ? { start: Math.min(preview.current.a, preview.current.b), end: Math.max(preview.current.a, preview.current.b) } : s.loop;
      if (lp) {
        g.fillStyle = "rgba(57,255,136,0.12)";
        g.fillRect(x(lp.start), 0, x(lp.end) - x(lp.start), LANE + waveH + 4);
      }
      // Chords.
      g.font = "700 14px system-ui, sans-serif";
      g.textBaseline = "middle";
      for (const ch of s.chords) {
        if (ch.end < t0 || ch.start > t0 + WINDOW) continue;
        const a = x(ch.start);
        const b = x(ch.end);
        const current = now >= ch.start && now < ch.end;
        g.fillStyle = current ? accent : ch.confidence < LOW_CONFIDENCE ? inset : raised;
        roundRect(g, a + 1, 2, Math.max(2, b - a - 2), LANE - 4, 8);
        g.fill();
        if (ch.confidence < LOW_CONFIDENCE && !current) {
          g.strokeStyle = muted;
          g.setLineDash([3, 3]);
          g.stroke();
          g.setLineDash([]);
        }
        if (b - a > 18) {
          g.fillStyle = current ? "#090A0A" : ink;
          g.save();
          g.beginPath();
          g.rect(a, 0, b - a, LANE);
          g.clip();
          g.fillText(s.chordName(ch.chord), Math.max(a, 0) + 7, LANE / 2);
          g.restore();
        }
      }
      // Waveform.
      const mid = waveTop + waveH / 2;
      g.fillStyle = muted;
      const per = 100;
      for (let px = 0; px < w; px += 2) {
        const t = t0 + (px / w) * WINDOW;
        const i = Math.floor(t * per);
        if (i < 0 || i >= s.fine.length) continue;
        const v = Math.min(1, s.fine[i] * 1.4) * (waveH / 2);
        g.globalAlpha = t < now ? 0.9 : 0.45;
        g.fillRect(px, mid - v, 1.5, v * 2 + 1);
      }
      g.globalAlpha = 1;
      // Marks.
      for (const m of s.marks) {
        if (m.songTime < t0 || m.songTime > t0 + WINDOW) continue;
        g.fillStyle = VERDICT_COLOR[m.verdict];
        g.beginPath();
        g.arc(x(m.songTime), waveTop + waveH - 5, 5, 0, Math.PI * 2);
        g.fill();
      }
      // Playhead.
      g.fillStyle = ink;
      g.fillRect(x(now) - 1, 0, 2, LANE + waveH + 4);
      // Overview.
      const oy = h - OVERVIEW;
      g.fillStyle = inset;
      roundRect(g, 0, oy, w, OVERVIEW, 8);
      g.fill();
      const ox = (t: number) => (t / s.duration) * w;
      if (s.loop) {
        g.fillStyle = "rgba(57,255,136,0.25)";
        g.fillRect(ox(s.loop.start), oy, ox(s.loop.end) - ox(s.loop.start), OVERVIEW);
      }
      g.fillStyle = raised;
      g.fillRect(ox(t0), oy, Math.max(3, ox(t0 + WINDOW) - ox(t0)), OVERVIEW);
      g.fillStyle = muted;
      const cols = Math.floor(w / 3);
      for (let k = 0; k < cols; k++) {
        const a = Math.floor(((k / cols) * s.duration) * per);
        const b = Math.floor((((k + 1) / cols) * s.duration) * per);
        let m = 0;
        for (let i = a; i < b && i < s.fine.length; i++) m = Math.max(m, s.fine[i]);
        const v = Math.min(1, m * 1.4) * (OVERVIEW / 2 - 3);
        g.fillRect(k * 3, oy + OVERVIEW / 2 - v, 2, v * 2 + 1);
      }
      g.fillStyle = accent;
      g.fillRect(ox(now) - 1, oy, 2, OVERVIEW);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [getTime]);

  const timeAt = (clientX: number, lane: "chords" | "wave" | "overview") => {
    const r = canvas.current!.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    if (lane === "overview") return f * duration;
    return Math.max(0, Math.min(duration, viewStart(getTime(), duration) + f * WINDOW));
  };
  const laneAt = (clientY: number): "chords" | "wave" | "overview" => {
    const r = canvas.current!.getBoundingClientRect();
    const y = clientY - r.top;
    return y < LANE ? "chords" : y > r.height - OVERVIEW - 4 ? "overview" : "wave";
  };

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={label}
      className={`block w-full cursor-pointer touch-none select-none rounded-2xl ${className}`}
      onPointerDown={(e) => {
        const lane = laneAt(e.clientY);
        const t = timeAt(e.clientX, lane);
        drag.current = { x: e.clientX, t, moved: false, lane };
        (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.lane !== "wave") return;
        if (Math.abs(e.clientX - d.x) > 6) d.moved = true;
        if (d.moved) preview.current = { a: d.t, b: timeAt(e.clientX, "wave") };
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        const p = preview.current;
        preview.current = null;
        if (!d) return;
        if (d.moved && p) {
          onLoop(Math.min(p.a, p.b), Math.max(p.a, p.b));
          return;
        }
        if (d.lane === "chords") {
          const i = chords.findIndex((c) => c.start <= d.t && d.t < c.end);
          if (i >= 0) onChordTap(i);
          return;
        }
        onSeek(timeAt(e.clientX, d.lane));
      }}
      onPointerCancel={() => {
        drag.current = null;
        preview.current = null;
      }}
    />
  );
}

function viewStart(now: number, duration: number) {
  return Math.max(0, Math.min(Math.max(0, duration - WINDOW), now - WINDOW * 0.3));
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}
