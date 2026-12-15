import { guitarVoicings, type Barre } from "@/lib/music/chords";
import { isMinor, rootOf, type ChordCode } from "./theory";

/** One finger on one string. Strings count 0 = low E to 5 = high E; frets are relative to the nut (or capo). */
export interface FingerDot {
  string: number;
  fret: number;
  /** 1 pointer, 2 middle, 3 ring, 4 little. */
  finger: number;
}

export interface Fingering {
  /** Per string: fret to hold, 0 = play open, null = don't play. */
  frets: (number | null)[];
  dots: FingerDot[];
  barre: Barre | null;
}

/**
 * The beginner shape for a chord (the first, lowest voicing from the chord tool) with a finger for every dot.
 * A barre takes finger 1; the other notes get the next fingers from the lowest fret up, bass string first,
 * which gives the usual fingerings for the open and barre shapes (C: 3-2-1, G: 2-1-3, F: barre + 2-3-4).
 */
export function fingeringFor(chord: ChordCode): Fingering | null {
  if (chord < 0) return null;
  const v = guitarVoicings(rootOf(chord), isMinor(chord) ? "min" : "maj")[0];
  if (!v) return null;
  const barre = v.barre;
  const held: { string: number; fret: number }[] = [];
  v.frets.forEach((f, i) => {
    if (f === null || f === 0) return;
    if (barre && f === barre.fret && i >= barre.from && i <= barre.to) return;
    held.push({ string: i, fret: f });
  });
  held.sort((a, b) => a.fret - b.fret || a.string - b.string);
  const first = barre ? 2 : 1;
  const dots = held.map((h, k) => ({ ...h, finger: Math.min(4, first + k) }));
  return { frets: [...v.frets], dots, barre };
}
