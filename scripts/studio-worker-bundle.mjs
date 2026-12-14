import { join } from "node:path";
import { rolldown } from "rolldown";

/** Bundle src/lib/studio/analysis.worker.ts and everything it imports into one minified script. */
export async function bundleWorker(root) {
  const bundle = await rolldown({
    input: join(root, "src/lib/studio/analysis.worker.ts"),
    platform: "browser",
    resolve: { alias: { "@": join(root, "src") } },
    logLevel: "silent",
  });
  const { output } = await bundle.generate({ format: "iife", minify: true, comments: false });
  await bundle.close();
  return output[0].code;
}
