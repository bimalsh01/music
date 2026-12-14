/// <reference lib="webworker" />
import { analyzeSignal } from "./analyze";

/** Runs the chord finding off the main thread so the page never freezes. */
self.onmessage = (e: MessageEvent<{ signal: Float32Array; sampleRate: number }>) => {
  try {
    const result = analyzeSignal(e.data.signal, e.data.sampleRate, (stage, fraction) => self.postMessage({ type: "progress", stage, fraction }));
    self.postMessage({ type: "done", result });
  } catch (err) {
    self.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
  }
};
