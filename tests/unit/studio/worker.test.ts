import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { analyzeSignal } from "@/lib/studio/analyze";
import { ANALYSIS_WORKER_URL } from "@/lib/studio/worker-url";
import { bundleWorker } from "../../../scripts/studio-worker-bundle.mjs";
import { SR, TEST_SONGS, makeSong } from "./songs";

const file = `public${ANALYSIS_WORKER_URL}`;

describe("bundled analysis worker", () => {
  it("is up to date with the source (run `pnpm studio:worker` if this fails)", async () => {
    const fresh: string = await bundleWorker(process.cwd());
    expect(readFileSync(file, "utf8")).toBe(fresh);
    const hash = createHash("sha256").update(fresh).digest("hex").slice(0, 10);
    expect(ANALYSIS_WORKER_URL).toBe(`/studio/analysis-${hash}.js`);
  }, 60_000);

  it("runs as a classic worker script and gives the same chords as the source", () => {
    const code = readFileSync(file, "utf8");
    const posted: { type: string; result?: unknown; stage?: string }[] = [];
    const self: { onmessage?: (e: { data: unknown }) => void; postMessage: (m: never) => void } = {
      postMessage: (m) => posted.push(m),
    };
    runInNewContext(code, { self, Float32Array, Float64Array, Uint32Array, Int32Array, Uint8Array, Math, Array, Error, Number, Object, Infinity, NaN, Map, Set });
    const song = makeSong(TEST_SONGS[0]);
    const signal = song.signal.slice(0, SR * 30);
    self.onmessage!({ data: { signal: signal.slice(), sampleRate: SR } });
    const done = posted.find((m) => m.type === "done");
    expect(posted.some((m) => m.type === "progress")).toBe(true);
    expect(done).toBeTruthy();
    expect(JSON.parse(JSON.stringify(done!.result))).toEqual(JSON.parse(JSON.stringify(analyzeSignal(signal, SR))));
  }, 60_000);
});
