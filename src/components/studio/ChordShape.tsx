import { guitarVoicings, OPEN_MIDI } from "@/lib/music/chords";
import { fingeringFor } from "@/lib/studio/fingering";
import { isMinor, rootOf, type ChordCode } from "@/lib/studio/theory";

/** Compact guitar chord diagram (first shape from the chord tool) for the play-along fretboard. */
export function ChordShape({ chord, label, faded = false, size = 150 }: { chord: ChordCode; label: string; faded?: boolean; size?: number }) {
  if (chord < 0) {
    return (
      <div aria-label={label} role="img" className="flex items-center justify-center text-3xl text-muted" style={{ width: size, height: size * 1.15 }}>
        –
      </div>
    );
  }
  const v = guitarVoicings(rootOf(chord), isMinor(chord) ? "min" : "maj")[0];
  const fretted = v.frets.filter((f): f is number => f !== null && f > 0);
  const max = fretted.length ? Math.max(...fretted) : 0;
  const base = max <= 4 ? 1 : Math.min(...fretted);
  const W = 100;
  const H = 115;
  const left = 14;
  const right = 86;
  const top = 18;
  const fretH = 22;
  const sx = (i: number) => left + (i * (right - left)) / 5;
  const cy = (f: number) => top + (f - base + 0.5) * fretH;
  const rootPc = rootOf(chord);
  // The same fingers as the 3D guitar, numbered (1 pointer, 2 middle, 3 ring, 4 little).
  const fingers = fingeringFor(chord);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${W} ${H}`}
      width={size}
      height={(size * H) / W}
      className={`transition-opacity duration-300 ${faded ? "opacity-45" : "opacity-100"}`}
    >
      <rect x={left} y={top} width={right - left} height={fretH * 4} fill="var(--color-wood-dark)" />
      {Array.from({ length: 5 }, (_, k) => (
        <rect key={k} x={left} y={top + k * fretH - (k === 0 && base === 1 ? 2 : 0.5)} width={right - left} height={k === 0 && base === 1 ? 4 : 1} fill={k === 0 && base === 1 ? "var(--color-bone)" : "var(--color-fret)"} />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={sx(i) - 0.5} y={top} width={i < 3 ? 1.2 : 0.8} height={fretH * 4} fill="var(--color-string)" />
      ))}
      {base > 1 && (
        <text x={left - 3} y={top + fretH * 0.65} textAnchor="end" fontSize="8" fontWeight="700" fill="var(--color-muted)">
          {base}
        </text>
      )}
      {v.frets.map((f, i) =>
        f === null || f === 0 ? (
          <text key={`m${i}`} x={sx(i)} y={12} textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--color-muted)">
            {f === null ? "×" : "○"}
          </text>
        ) : null,
      )}
      {v.barre && <rect x={sx(v.barre.from) - 6} y={cy(v.barre.fret) - 6} width={sx(v.barre.to) - sx(v.barre.from) + 12} height={12} rx={6} fill="var(--color-accent)" />}
      {v.barre && (
        <text x={sx(v.barre.from)} y={cy(v.barre.fret) + 3.2} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#090A0A">
          1
        </text>
      )}
      {(fingers?.dots ?? []).map((d) => {
        const pc = (OPEN_MIDI[d.string] + d.fret) % 12;
        return (
          <g key={`d${d.string}`}>
            <circle cx={sx(d.string)} cy={cy(d.fret)} r={6.5} fill={pc === rootPc ? "#FFFFFF" : "var(--color-accent)"} stroke="#090A0A" strokeWidth={0.6} />
            <text x={sx(d.string)} y={cy(d.fret) + 3.2} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#090A0A">
              {d.finger}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
