import { ANALYSIS_RATE, type Analysis } from "./analyze";
import { ANALYSIS_WORKER_URL } from "./worker-url";

export interface LoadProgress {
  stage: "beats" | "chords";
  fraction: number;
}

/** Longest song a phone is asked to handle; laptops get double. */
export const PHONE_LIMIT_SECONDS = 10 * 60;
export const DESKTOP_LIMIT_SECONDS = 20 * 60;

export const ACCEPT = "audio/*,video/*,.mp3,.wav,.m4a,.aac,.ogg,.oga,.flac,.mp4,.mov,.webm";

export function isPhone(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
}

export function lengthLimit(): number {
  return isPhone() ? PHONE_LIMIT_SECONDS : DESKTOP_LIMIT_SECONDS;
}

export class SongTooLongError extends Error {
  constructor(public seconds: number, public limit: number) {
    super("too long");
  }
}
export class UnreadableFileError extends Error {}

/** Decode a file in the browser (nothing is uploaded). Video files give their sound. */
export async function decodeFile(file: File, ctx: BaseAudioContext): Promise<AudioBuffer> {
  // A rough size check first, so a phone never tries to decode an hour of audio.
  const limit = lengthLimit();
  if (isPhone() && file.size > 160 * 1024 * 1024) throw new SongTooLongError(limit * 2, limit);
  const bytes = await file.arrayBuffer();
  let buffer: AudioBuffer;
  try {
    buffer = await ctx.decodeAudioData(bytes);
  } catch {
    throw new UnreadableFileError("unreadable");
  }
  if (buffer.duration > limit) throw new SongTooLongError(buffer.duration, limit);
  return buffer;
}

/** Mono, resampled to the analysis rate. */
export async function analysisSignal(buffer: AudioBuffer): Promise<Float32Array> {
  const length = Math.ceil(buffer.duration * ANALYSIS_RATE);
  const off = new OfflineAudioContext(1, length, ANALYSIS_RATE);
  const src = off.createBufferSource();
  src.buffer = buffer;
  src.connect(off.destination);
  src.start();
  const rendered = await off.startRendering();
  return rendered.getChannelData(0).slice();
}

/** Find chords, key and tempo in a Web Worker. */
export function analyzeInWorker(signal: Float32Array, onProgress: (p: LoadProgress) => void): Promise<Analysis> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(ANALYSIS_WORKER_URL);
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === "progress") onProgress(m);
      else {
        worker.terminate();
        if (m.type === "done") resolve(m.result as Analysis);
        else reject(new Error(m.message));
      }
    };
    worker.onerror = (e) => {
      worker.terminate();
      reject(new Error(e.message));
    };
    worker.postMessage({ signal, sampleRate: ANALYSIS_RATE }, [signal.buffer]);
  });
}

/** Key under which a song's fixes, loops and settings are remembered. */
export function songId(name: string, duration: number): string {
  return `${name}|${Math.round(duration)}`;
}
