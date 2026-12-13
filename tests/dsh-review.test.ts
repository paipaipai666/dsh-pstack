import { describe, expect, it } from "vite-plus/test";

import { isDshPR, verdict } from "../scripts/dsh-review.mjs";

const body = (risk: string) => `Automated task for issue #42.

<!-- dsh-pr {"issue":42,"profile":"dsh-upgrade-auto","branch":"auto/dsh-42","risk":"${risk}","channel":"rc","previousChannel":"rc"} -->`;

const manifest = (version: string, dsh = ">=0.3.0-rc.1") =>
  JSON.stringify({
    name: "@paipaipai666/dsh-pstack",
    version,
    engines: { node: ">=24.22.3", dsh },
    dependencies: { "@deepseek-ai/dsh-agent": "catalog:runtime" },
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
  labels: [] as string[],
  baseCatalog: "0.3.0-rc.1",
  headCatalog: "0.4.0-rc.1",
  files: [{ path: "src/a.ts", additions: 10, deletions: 2 }],
  manifestBefore: manifest("0.6.0"),
  manifestAfter: manifest("0.7.0", ">=0.4.0-rc.1"),
  workspaceBefore: workspace("0.3.0-rc.1"),
  workspaceAfter: workspace("0.4.0-rc.1"),
  pinsOk: true,
  surfaceOk: true,
};

describe("dsh review", () => {
  it("recognises a DSH worker branch", () => {
    expect(isDshPR("auto/dsh-42")).toBe(true);
    expect(isDshPR("auto/fix-42")).toBe(false);
  });

  it("rejects a DSH branch without the upgrade profile", () => {
    expect(
      verdict({
        ...base,
        body: body("minor").replace("dsh-upgrade-auto", "dsh-bugfix"),
      }).ok,
    ).toBe(false);
  });

  it("lets a clean minor bump land without a human", () => {
    const result = verdict({ ...base, files: [{ path: "docs/fork/STATUS.md", additions: 4 }] });
    expect(result.ok).toBe(true);
    expect(result.lane).toBe("green");
  });

  it("routes a source-changing minor to the deep automated review", () => {
    const result = verdict(base);
    expect(result.ok).toBe(true);
    expect(result.lane).toBe("yellow");
    expect(result.assessment?.depth).toBe("deep");
  });

  it("rejects a risk mismatch", () => {
    expect(verdict({ ...base, body: body("patch") }).ok).toBe(false);
  });

  it("rejects a workspace change beyond the DSH pin", () => {
    expect(
      verdict({ ...base, workspaceAfter: `${workspace("0.4.0-rc.1")}catalogMode: prefer\n` }).ok,
    ).toBe(false);
  });

  it("requires gate-approved for a protected path", () => {
    const files = [{ path: "scripts/check-dsh-pins.mjs", additions: 3 }];
    expect(verdict({ ...base, files }).ok).toBe(false);
    expect(verdict({ ...base, files, labels: ["gate-approved"] }).ok).toBe(true);
  });

  it("requires gate-approved for a major bump", () => {
    const major = {
      ...base,
      body: body("major"),
      headCatalog: "1.0.0",
      manifestAfter: manifest("0.7.0", ">=1.0.0"),
      workspaceAfter: workspace("1.0.0"),
    };
    expect(verdict(major).ok).toBe(false);
    expect(verdict({ ...major, labels: ["gate-approved"] }).ok).toBe(true);
  });

  it("rejects an alpha baseline even with gate-approved", () => {
    const alpha = {
      ...base,
      headCatalog: "0.4.0-alpha.1",
      workspaceAfter: workspace("0.4.0-alpha.1"),
      labels: ["gate-approved"],
    };
    expect(verdict(alpha).ok).toBe(false);
  });
});
