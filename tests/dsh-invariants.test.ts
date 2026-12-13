import { describe, expect, it } from "vite-plus/test";

import {
  apiDrift,
  assessInvariants,
  manifestBeyondDsh,
  workspaceBeyondDshPin,
} from "../scripts/dsh-invariants.mjs";

const manifest = (overrides = {}) =>
  JSON.stringify({
    name: "@paipaipai666/dsh-pstack",
    version: "0.6.0",
    engines: { node: ">=24.22.3", dsh: ">=0.3.0-rc.1" },
    devEngines: { runtime: { name: "node", version: "24.22.3" } },
    dependencies: { "@deepseek-ai/dsh-agent": "catalog:runtime" },
    ...overrides,
  });

const workspace = (version: string, extra = "") => `catalogs:
  runtime:
    "@deepseek-ai/dsh-agent": ${version}
    "@deepseek-ai/dsh-llm": ${version}
    "schemastery": ~3.20.0
minimumReleaseAgeExclude:
  - "@deepseek-ai/dsh-agent"
${extra}`;

describe("DSH invariants", () => {
  it("does not flag unchanged non-DSH dependency or engine values", () => {
    const before = manifest({
      engines: { node: ">=24.22.3", dsh: ">=0.3.0-rc.1", pnpm: "10" },
      devDependencies: { react: "18.2.0" },
    });
    expect(manifestBeyondDsh(before, before)).toEqual([]);
  });

  it("allows the version, engine, devEngine, and DSH dependency changes", () => {
    expect(
      manifestBeyondDsh(
        manifest(),
        manifest({
          version: "0.6.1",
          engines: { node: ">=24.22.3", dsh: ">=0.4.0-rc.1" },
          dependencies: {
            "@deepseek-ai/dsh-agent": "catalog:runtime",
            "@deepseek-ai/dsh-llm": "catalog:runtime",
          },
        }),
      ),
    ).toEqual([]);
  });

  it("rejects scripts and non-DSH dependencies", () => {
    expect(manifestBeyondDsh(manifest(), manifest({ scripts: { test: "true" } }))).toContain(
      "scripts",
    );
    expect(
      manifestBeyondDsh(manifest(), manifest({ dependencies: { react: "^19.0.0" } })),
    ).toContain("dependencies.react");
  });

  it("ignores a trailing newline but rejects a workspace setting", () => {
    expect(workspaceBeyondDshPin(workspace("0.3.0-rc.1"), `${workspace("0.3.0-rc.2")}\n`)).toBe(
      false,
    );
    expect(
      workspaceBeyondDshPin(
        workspace("0.3.0-rc.1"),
        `${workspace("0.3.0-rc.2")}catalogMode: prefer\n`,
      ),
    ).toBe(true);
  });

  it("reports removed exports as a deep signal", () => {
    expect(
      apiDrift(
        { packages: { "@deepseek-ai/dsh-llm": { exports: ["Client", "Old"] } } },
        { packages: { "@deepseek-ai/dsh-llm": { exports: ["Client"] } } },
      ),
    ).toEqual(["@deepseek-ai/dsh-llm:Old"]);
  });

  it("assembles the JSON signal", () => {
    const files = new Map([
      ["base:package.json", manifest()],
      ["HEAD:package.json", manifest({ version: "0.6.1", scripts: { test: "true" } })],
      ["base:pnpm-workspace.yaml", workspace("0.3.0-rc.1")],
      ["HEAD:pnpm-workspace.yaml", workspace("0.3.0-rc.2")],
      [
        "base:docs/fork/dsh-api-surface.json",
        JSON.stringify({ packages: { a: { exports: ["X"] } } }),
      ],
      ["HEAD:docs/fork/dsh-api-surface.json", JSON.stringify({ packages: { a: { exports: [] } } })],
    ]);
    const result = assessInvariants({
      base: "base",
      head: "HEAD",
      read: (rev, file) => files.get(`${rev}:${file}`),
    });
    expect(result.fatal).toEqual([]);
    expect(result.hard_stops).toContain("scripts");
    expect(result.deep).toBe(true);
  });
});
