import { isMinor, rootOf, transpose, type ChordCode } from "./theory";

/** Shapes a beginner can play open: C A G E D, Am Em Dm. */
const EASY = new Set<string>(["0M", "9M", "7M", "4M", "2M", "9m", "4m", "2m"]);
/** Playable but harder open/near-open shapes. */
const OK = new Set<string>(["5M", "11m", "6m", "0m", "5m", "11M", "7m"]);

function cost(c: ChordCode): number {
  if (c < 0) return 0;
  const k = `${rootOf(c)}${isMinor(c) ? "m" : "M"}`;
  return EASY.has(k) ? 0 : OK.has(k) ? 1 : 2;
}

/**
 * Capo fret (0–7) that turns the song's chords into the easiest open shapes, weighting each chord
 * by how long it plays. Ties go to the lower fret.
 */
export function suggestCapo(chords: { chord: ChordCode; start: number; end: number }[], keyShift = 0): number {
  let best = 0;
  let bestCost = Infinity;
  for (let capo = 0; capo <= 7; capo++) {
    let total = 0;
    for (const c of chords) total += cost(transpose(c.chord, keyShift - capo)) * (c.end - c.start);
    if (total < bestCost - 1e-9) {
      bestCost = total;
      best = capo;
    }
  }
  return best;
}
