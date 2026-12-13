import { describe, expect, it } from "vite-plus/test";

import {
  fileAllowed,
  isDshPR,
  manifestBeyondDsh,
  scopeProblems,
  verdict,
  workspaceBeyondDshPin,
} from "../scripts/dsh-review.mjs";

const body = (risk: string) => `Automated task for issue #42.

<!-- dsh-pr {"issue":42,"profile":"dsh-upgrade-auto","branch":"auto/dsh-42","risk":"${risk}","channel":"rc","previousChannel":"rc"} -->`;

const manifest = (version: string, extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    name: "@paipaipai666/dsh-pstack",
    version,
    engines: { node: ">=24.22.3", dsh: ">=0.3.0-rc.1" },
    dependencies: { "@deepseek-ai/dsh-agent": "catalog:runtime" },
    ...extra,
  });

const workspace = (version: string, extra = "") => `catalogs:
  runtime:
    "@deepseek-ai/dsh-agent": ${version}
    "@deepseek-ai/dsh-llm": ${version}
minimumReleaseAgeExclude:
  - "@deepseek-ai/dsh-agent"
${extra}`;

const base = {
  branch: "auto/dsh-42",
  body: body("minor"),
  labels: [],
  baseCatalog: "0.3.0-rc.1",
  headCatalog: "0.4.0-rc.1",
  files: ["package.json", "pnpm-workspace.yaml", "src/a.ts"],
  manifestBefore: manifest("0.6.0"),
  manifestAfter: manifest("0.7.0", { engines: { node: ">=24.22.3", dsh: ">=0.4.0-rc.1" } }),
  workspaceBefore: workspace("0.3.0-rc.1"),
  workspaceAfter: workspace("0.4.0-rc.1"),
  pinsOk: true,
  surfaceOk: true,
};

describe("dsh review", () => {
  it("recognises a DSH worker branch", () => {
    expect(isDshPR("auto/dsh-42", body("minor"))).toBe(true);
    expect(isDshPR("auto/fix-42", body("minor"))).toBe(false);
    expect(isDshPR("auto/dsh-42", "no metadata")).toBe(false);
  });

  it("keeps a DSH bump away from checks and policy", () => {
    expect(fileAllowed("src/a.ts")).toBe(true);
    expect(fileAllowed("tests/a.test.ts")).toBe(true);
    expect(fileAllowed("package.json")).toBe(true);
    expect(fileAllowed("docs/fork/dsh-api-surface.json")).toBe(true);
    expect(fileAllowed("docs/fork/BREAKING-CHECKLIST.md")).toBe(false);
    expect(fileAllowed("docs/decisions/2026-11-30-rc-only-release-sync.md")).toBe(false);
    expect(fileAllowed(".github/workflows/ci.yml")).toBe(false);
    expect(fileAllowed("scripts/dsh-review.mjs")).toBe(false);
    expect(fileAllowed("pstack/skills/a.md")).toBe(false);
    expect(scopeProblems(["src/a.ts", "scripts/x.mjs"])).toEqual(["scripts/x.mjs"]);
  });

  it("allows version, engines, and DSH dependency changes only", () => {
    expect(manifestBeyondDsh(manifest("0.6.0"), manifest("0.7.0"))).toEqual([]);
    expect(
      manifestBeyondDsh(
        manifest("0.6.0"),
        manifest("0.7.0", {
          dependencies: {
            "@deepseek-ai/dsh-agent": "catalog:runtime",
            "@deepseek-ai/dsh-new": "catalog:runtime",
          },
        }),
      ),
    ).toEqual([]);
    expect(
      manifestBeyondDsh(manifest("0.6.0"), manifest("0.7.0", { scripts: { test: "true" } })),
    ).toEqual(["scripts"]);
    expect(
      manifestBeyondDsh(
        manifest("0.6.0"),
        manifest("0.7.0", { dependencies: { react: "19.0.0" } }),
      ),
    ).toEqual(["dependencies.react"]);
  });

  it("ignores the DSH catalog and age excludes in pnpm-workspace.yaml", () => {
    expect(
      workspaceBeyondDshPin(
        workspace("0.3.0-rc.1"),
        workspace("0.4.0-rc.1", '  - "@deepseek-ai/dsh-new"\n'),
      ),
    ).toBe(false);
    expect(
      workspaceBeyondDshPin(
        workspace("0.3.0-rc.1"),
        `${workspace("0.4.0-rc.1")}catalogMode: prefer\n`,
      ),
    ).toBe(true);
  });

  it("passes a clean minor bump", () => {
    expect(verdict(base)).toEqual({
      ok: true,
      reason: "minor DSH bump passed the dedicated review",
    });
  });

  it("rejects a risk mismatch and a dirty workspace", () => {
    expect(verdict({ ...base, body: body("patch") }).ok).toBe(false);
    expect(
      verdict({ ...base, workspaceAfter: `${workspace("0.4.0-rc.1")}catalogMode: prefer\n` }).ok,
    ).toBe(false);
  });

  it("requires gate-approved for a major bump", () => {
    const major = {
      ...base,
      body: body("major"),
      headCatalog: "1.0.0",
      manifestAfter: manifest("0.7.0", { engines: { node: ">=24.22.3", dsh: ">=1.0.0" } }),
      workspaceAfter: workspace("1.0.0"),
    };
    expect(verdict(major).ok).toBe(false);
    expect(verdict({ ...major, labels: ["gate-approved"] }).ok).toBe(true);
  });

  it("rejects an alpha baseline", () => {
    expect(
      verdict({
        ...base,
        headCatalog: "0.4.0-alpha.1",
        body: body("minor"),
        workspaceAfter: workspace("0.4.0-alpha.1"),
      }).ok,
    ).toBe(false);
  });
});
