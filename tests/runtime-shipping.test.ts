import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vite-plus/test";

import { scriptPath } from "../src/script.ts";

/**
 * These assertions inspect the package tree after `vp run build`. A replaced skill's
 * generated scripts directory is deleted and rebuilt from `runtime/`, so anything the
 * shipped entry loads must be a runtime build output, or a generated source the build
 * copies back from `RUNTIME_DROPPED_FILES`, such as the Lean extractor.
 */
const shippedScripts = dirname(scriptPath("statechart"));

const listFiles = (dir: string): string[] => {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full));
    else if (entry.isFile()) out.push(relative(dir, full));
  }
  return out;
};

describe("shipped runtime overrides", () => {
  it("ships the statechart janitor and kill helpers from runtime", () => {
    const scripts = shippedScripts;
    expect(existsSync(join(scripts, "janitor.mjs"))).toBe(true);
    expect(existsSync(join(scripts, "kill.mjs"))).toBe(true);
  });

  it("ships the Lean mode the statechart skill documents", () => {
    const scripts = shippedScripts;
    expect(existsSync(join(scripts, "statechart.mjs"))).toBe(true);
    expect(existsSync(join(scripts, "worker.mjs"))).toBe(true);
    expect(existsSync(join(scripts, "lean", "index.mjs"))).toBe(true);
    expect(existsSync(join(scripts, "lean", "run.mjs"))).toBe(true);
    expect(existsSync(join(scripts, "lean", "pipeline.mjs"))).toBe(true);
  });

  it("ships the Lean extractor the runtime spawns", () => {
    const scripts = shippedScripts;
    const extractor = join(scripts, "lean", "Extract.lean");
    expect(existsSync(extractor)).toBe(true);
    expect(readFileSync(extractor, "utf8")).toContain("def main (args : List String)");
  });

  it("ships the statechart Lean module tree as compiled JavaScript", () => {
    const lean = join(shippedScripts, "lean");
    expect(existsSync(lean)).toBe(true);
    const strays = listFiles(lean).filter(
      (path) => !path.endsWith(".mjs") && !path.endsWith(".lean"),
    );
    expect(strays).toEqual([]);
  });
});
