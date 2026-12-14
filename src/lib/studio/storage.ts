import type { ChordSegment } from "./analyze";

/** What the studio remembers on this device. Nothing is sent anywhere. */
const PREFIX = "wg-studio:";

export interface SongSettings {
  rate: number;
  semitones: number;
  capo: number;
  loop: { start: number; end: number; countIn: boolean } | null;
  /** The listener's chord fixes, replacing the found chords. */
  chords: ChordSegment[] | null;
  best: number | null;
}

export const DEFAULT_SETTINGS: SongSettings = { rate: 1, semitones: 0, capo: 0, loop: null, chords: null, best: null };

function read<T>(key: string): T | null {
  try {
    const v = localStorage.getItem(PREFIX + key);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: carry on without remembering.
  }
}

export function loadSong(id: string): SongSettings {
  return { ...DEFAULT_SETTINGS, ...(read<Partial<SongSettings>>("song:" + id) ?? {}) };
}
export function saveSong(id: string, s: SongSettings) {
  write("song:" + id, s);
}

/** Measured delay between the speaker click and the microphone hearing a strum, in seconds. */
export function loadDelay(): number | null {
  return read<number>("delay");
}
export function saveDelay(seconds: number) {
  write("delay", seconds);
}
export function clearDelay() {
  try {
    localStorage.removeItem(PREFIX + "delay");
  } catch {
    // ignore
  }
}
