import { describe, expect, it } from "vite-plus/test";

import {
  assessChange,
  fileAllowed,
  manifestBeyondDsh,
  scopeProblems,
  workspaceBeyondDshPin,
} from "../scripts/change-risk.mjs";

const file = (path: string, additions: number, deletions = 0) => ({ path, additions, deletions });

const workspace = (version: string, extra = "") => `catalogs:
  runtime:
    "@deepseek-ai/dsh-agent": ${version}
    "@deepseek-ai/dsh-llm": ${version}
    "@deepseek-ai/cordis": 4.2.0
minimumReleaseAgeExclude:
  - "@deepseek-ai/dsh-agent"
${extra}`;

const manifest = (version: string, dsh = ">=0.3.0-rc.1") =>
  JSON.stringify({
    name: "@paipaipai666/dsh-pstack",
    version,
    engines: { node: ">=24.22.3", dsh },
    dependencies: { "@deepseek-ai/dsh-agent": "catalog:runtime" },
  });

const dsh = {
  kind: "dsh" as const,
  prior: "minor",
  files: [file("src/host-contract.ts", 10, 2)],
  manifestBefore: manifest("0.6.0"),
  manifestAfter: manifest("0.7.0", ">=0.4.0-rc.1"),
  workspaceBefore: workspace("0.3.0-rc.1"),
  workspaceAfter: workspace("0.4.0-rc.1"),
  metadata: { known: true, channel: "rc", previousChannel: "rc" },
  gates: { pinsOk: true, surfaceOk: true },
};

const api = (removed: string[] = []) => ({
  packages: {
    "@deepseek-ai/dsh-agent": {
      imported: ["Agent"],
      exports: ["Agent", ...removed],
    },
  },
});

describe("change risk", () => {
  it("keeps the historical small pstack bump green", () => {
    const result = assessChange({
      kind: "pstack",
      prior: "patch",
      files: [
        file("port/patches/skills.md", 6, 5),
        file("pstack/plugin.json", 1, 1),
        file("pstack/skills/statechart/SKILL.md", 65, 66),
      ],
      metadata: { known: true, channel: "stable", previousChannel: "stable" },
      gates: { pinsOk: true, surfaceOk: true },
    });
    expect(result.lane).toBe("green");
    expect(result.stats.vendorLoc).toBe(133);
  });

  it("raises the historical 11k-line pstack bump to a deep review", () => {
    const files = [file("port/patches/skills.md", 34, 4), file("pstack/statechart.ts", 11283, 0)];
    for (let i = 0; i < 84; i += 1) files.push(file(`pstack/lean/f${i}.ts`, 0));
    const result = assessChange({
      kind: "pstack",
      prior: "patch",
      files,
      metadata: { known: true, channel: "stable", previousChannel: "stable" },
      gates: { pinsOk: true, surfaceOk: true },
    });
    expect(result.lane).toBe("yellow");
    expect(result.depth).toBe("deep");
  });

  it("turns a protected path red even on a small diff", () => {
    const result = assessChange({
      kind: "pstack",
      prior: "patch",
      files: [file("port/scan.mjs", 3), file("scripts/desktop-e2e.mjs", 1)],
      metadata: { known: true, channel: "stable", previousChannel: "stable" },
      gates: { pinsOk: true, surfaceOk: true },
    });
    expect(result.lane).toBe("red");
    expect(result.hardStops.join(" ")).toContain("port/scan.mjs");
  });

  it("marks a minor source change as a deep yellow", () => {
    const result = assessChange(dsh);
    expect(result.lane).toBe("yellow");
    expect(result.depth).toBe("deep");
    expect(result.reasons).toContain("source changed");
    expect(assessChange({ ...dsh, prior: "patch" }).depth).toBe("deep");
  });

  it("marks removed exports and presets as deep", () => {
    const result = assessChange({
      ...dsh,
      apiBefore: api(["OldExport"]),
      apiAfter: api([]),
      files: [file("src/a.ts", 1), file("cordis.patch.yml", 1)],
    });
    expect(result.lane).toBe("yellow");
    expect(result.depth).toBe("deep");
    expect(result.api.removedExports).toContain("@deepseek-ai/dsh-agent:OldExport");
  });

  it("marks a major version red", () => {
    expect(assessChange({ ...dsh, prior: "major" }).lane).toBe("red");
  });

  it("treats missing metadata as fatal red", () => {
    const result = assessChange({ ...dsh, metadata: { known: false } });
    expect(result.lane).toBe("red");
    expect(result.fatal).toContain("missing PR metadata");
  });

  it("rejects alpha and a channel change", () => {
    expect(assessChange({ ...dsh, metadata: { known: true, channel: "alpha" } }).lane).toBe("red");
    expect(
      assessChange({ ...dsh, metadata: { known: true, channel: "stable", previousChannel: "rc" } })
        .lane,
    ).toBe("red");
  });

  it("ignores trailing workspace whitespace but not a catalog mode change", () => {
    expect(workspaceBeyondDshPin(workspace("0.3.0-rc.1"), `${workspace("0.4.0-rc.1")}\n`)).toBe(
      false,
    );
    expect(
      workspaceBeyondDshPin(
        workspace("0.3.0-rc.1"),
        `${workspace("0.4.0-rc.1")}catalogMode: prefer\n`,
      ),
    ).toBe(true);
  });

  it("allows only version, engines, and DSH dependencies in package.json", () => {
    expect(
      manifestBeyondDsh(
        manifest("0.6.0"),
        JSON.stringify({
          ...JSON.parse(manifest("0.7.0")),
          devEngines: { runtime: { name: "node", version: "24.22.3" } },
          dependencies: {
            "@deepseek-ai/dsh-agent": "catalog:runtime",
            "@deepseek-ai/dsh-new": "catalog:runtime",
          },
        }),
      ),
    ).toEqual([]);
    expect(
      manifestBeyondDsh(
        manifest("0.6.0"),
        JSON.stringify({ ...JSON.parse(manifest("0.7.0")), scripts: {} }),
      ),
    ).toEqual(["scripts"]);
  });

  it("keeps checks and policy out of a DSH diff", () => {
    expect(fileAllowed("src/a.ts")).toBe(true);
    expect(fileAllowed("scripts/dsh-review.mjs")).toBe(false);
    expect(fileAllowed("docs/fork/BREAKING-CHECKLIST.md")).toBe(false);
    expect(fileAllowed("pstack/skills/a.md")).toBe(false);
    expect(scopeProblems(["src/a.ts", ".github/workflows/ci.yml"])).toEqual([
      ".github/workflows/ci.yml",
    ]);
  });

  it("rejects a pstack file inside a DSH bump", () => {
    const result = assessChange({ ...dsh, files: [file("pstack/skills/a.md", 1)] });
    expect(result.lane).toBe("red");
    expect(result.hardStops.join(" ")).toContain("pstack/skills/a.md");
  });
});
