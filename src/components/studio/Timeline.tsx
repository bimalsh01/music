"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { ChordSegment } from "@/lib/studio/analyze";
import { LOW_CONFIDENCE } from "@/lib/studio/analyze";
import type { Verdict } from "@/lib/studio/judge";

/** Seconds shown across the waves; now is always in the middle. */
const WINDOW = 12;
const LANE = 24;
const PROG = 16;

export interface TimelineMark {
  songTime: number;
  verdict: Verdict;
}

const VERDICT_COLOR: Record<Verdict, string> = { right: "#1ecf9a", wrong: "#ff5c5c", late: "#f5b54a", missed: "#8f959b" };

/**
 * The song as soft waves scrolling past a playhead in the middle, faded at both edges, with the chord
 * names above and the whole song as a thin line below. Click to jump, drag across the waves to loop,
 * tap a chord name to fix it.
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
  className = "h-[150px]",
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
      const { ink, muted, accent, inset } = colors;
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
      const t0 = viewStart(now);
      const x = (t: number) => ((t - t0) / WINDOW) * w;
      const waveTop = LANE + 2;
      const waveBottom = h - PROG - 8;
      const mid = (waveTop + waveBottom) / 2;
      const amp = (waveBottom - waveTop) / 2;
      const nowX = x(now);
      // Loop region.
      const lp = preview.current ? { start: Math.min(preview.current.a, preview.current.b), end: Math.max(preview.current.a, preview.current.b) } : s.loop;
      if (lp) {
        g.fillStyle = "rgba(57,255,136,0.10)";
        g.fillRect(x(lp.start), 0, x(lp.end) - x(lp.start), waveBottom);
      }
      // Chord names where each chord starts; the one playing now in green.
      g.font = "700 14px system-ui, sans-serif";
      g.textBaseline = "middle";
      let free = -Infinity;
      for (const ch of s.chords) {
        if (ch.end < t0 || ch.start > t0 + WINDOW) continue;
        const a = Math.max(x(ch.start), 0);
        const label = s.chordName(ch.chord);
        const tw = g.measureText(label).width;
        if (a < free) continue;
        const current = now >= ch.start && now < ch.end;
        g.fillStyle = current ? accent : ch.confidence < LOW_CONFIDENCE ? muted : ink;
        g.globalAlpha = current ? 1 : 0.7;
        g.fillText(label, a + 2, LANE / 2);
        free = a + tw + 10;
      }
      g.globalAlpha = 1;
      // The music as soft waves: a few flowing lines whose height follows how loud the song is, scrolling
      // past the playhead. Played music is green, music still to come is grey.
      const per = 100;
      const env = (t: number) => {
        const i = Math.floor(t * per);
        if (i < 0 || i >= s.fine.length) return 0;
        let m = 0;
        for (let k = Math.max(0, i - 6); k <= Math.min(s.fine.length - 1, i + 6); k++) m += s.fine[k];
        return Math.min(1, (m / 13) * 1.6);
      };
      const step = 3;
      const env1: number[] = [];
      for (let px = 0; px <= w + step; px += step) env1.push(env(t0 + (px / w) * WINDOW));
      const strands = [
        { f: 0.9, ph: 0, a: 1, lw: 2.2, al: 0.95 },
        { f: 1.35, ph: 2.1, a: 0.7, lw: 1.4, al: 0.55 },
        { f: 0.6, ph: 4.2, a: 0.45, lw: 1.1, al: 0.4 },
      ];
      const strandPath = (k: number) => {
        const st = strands[k];
        g.beginPath();
        env1.forEach((v, n) => {
          const px = n * step;
          const t = t0 + (px / w) * WINDOW;
          const y = mid + Math.sin(t * Math.PI * 2 * st.f + st.ph) * amp * st.a * (0.12 + 0.88 * v);
          if (n === 0) g.moveTo(px, y);
          else g.lineTo(px, y);
        });
      };
      for (const [side, color] of [
        [0, accent],
        [1, muted],
      ] as const) {
        g.save();
        g.beginPath();
        if (side === 0) g.rect(0, 0, Math.max(0, nowX), h);
        else g.rect(nowX, 0, w - nowX, h);
        g.clip();
        // A faint body under the lines.
        g.beginPath();
        env1.forEach((v, n) => g.lineTo(n * step, mid - amp * (0.12 + 0.88 * v)));
        for (let n = env1.length - 1; n >= 0; n--) g.lineTo(n * step, mid + amp * (0.12 + 0.88 * env1[n]));
        g.closePath();
        g.fillStyle = color;
        g.globalAlpha = 0.08;
        g.fill();
        g.lineJoin = "round";
        g.strokeStyle = color;
        strands.forEach((st, k) => {
          strandPath(k);
          g.lineWidth = st.lw;
          g.globalAlpha = st.al * (side === 0 ? 1 : 0.8);
          g.stroke();
        });
        g.restore();
      }
      g.globalAlpha = 1;
      // Marks.
      for (const m of s.marks) {
        if (m.songTime < t0 || m.songTime > t0 + WINDOW) continue;
        g.fillStyle = VERDICT_COLOR[m.verdict];
        g.beginPath();
        g.arc(x(m.songTime), waveBottom - 4, 4, 0, Math.PI * 2);
        g.fill();
      }
      // Fade out at both edges.
      g.globalCompositeOperation = "destination-in";
      const fade = g.createLinearGradient(0, 0, w, 0);
      fade.addColorStop(0, "rgba(0,0,0,0)");
      fade.addColorStop(0.16, "rgba(0,0,0,1)");
      fade.addColorStop(0.84, "rgba(0,0,0,1)");
      fade.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fade;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "source-over";
      // Playhead, in the middle.
      const ph = g.createLinearGradient(0, waveTop - 4, 0, waveBottom);
      ph.addColorStop(0, "rgba(57,255,136,0)");
      ph.addColorStop(0.5, accent);
      ph.addColorStop(1, "rgba(57,255,136,0)");
      g.fillStyle = ph;
      g.fillRect(nowX - 1, waveTop - 4, 2, waveBottom - waveTop + 4);
      // The whole song as a thin line at the bottom: tap anywhere on it to jump there.
      const oy = h - PROG / 2 - 2;
      const ox = (t: number) => (t / Math.max(0.01, s.duration)) * w;
      g.fillStyle = inset;
      roundRect(g, 0, oy - 2, w, 4, 2);
      g.fill();
      if (s.loop) {
        g.fillStyle = "rgba(57,255,136,0.35)";
        g.fillRect(ox(s.loop.start), oy - 2, ox(s.loop.end) - ox(s.loop.start), 4);
      }
      roundRect(g, 0, oy - 2, Math.max(4, ox(now)), 4, 2);
      g.fillStyle = accent;
      g.fill();
      g.beginPath();
      g.arc(Math.min(w - 5, Math.max(5, ox(now))), oy, 5, 0, Math.PI * 2);
      g.fill();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [getTime]);

  const timeAt = (clientX: number, lane: "chords" | "wave" | "overview") => {
    const r = canvas.current!.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    if (lane === "overview") return f * duration;
    return Math.max(0, Math.min(duration, viewStart(getTime()) + f * WINDOW));
  };
  const laneAt = (clientY: number): "chords" | "wave" | "overview" => {
    const r = canvas.current!.getBoundingClientRect();
    const y = clientY - r.top;
    return y < LANE ? "chords" : y > r.height - PROG - 6 ? "overview" : "wave";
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

function viewStart(now: number) {
  return now - WINDOW / 2;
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
