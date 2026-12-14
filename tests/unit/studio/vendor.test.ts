import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("vendored playback engine", () => {
  it("public copy matches the signalsmith-stretch package exactly", () => {
    const pkg = JSON.parse(readFileSync("node_modules/signalsmith-stretch/package.json", "utf8"));
    const copy = readFileSync(`public/studio/stretch-${pkg.version}.mjs`, "utf8");
    expect(copy).toBe(readFileSync("node_modules/signalsmith-stretch/SignalsmithStretch.mjs", "utf8"));
    expect(readFileSync("src/lib/studio/engine.ts", "utf8")).toContain(`/studio/stretch-${pkg.version}.mjs`);
    expect(pkg.license).toBe("MIT");
  });
});
