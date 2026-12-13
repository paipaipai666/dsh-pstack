#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compareVersions } from "./check-version-bump.mjs";
import { assessChange } from "./change-risk.mjs";
import { parseCatalogVersion } from "./check-dsh-pins.mjs";
import { channelOf, riskOf } from "./check-dsh-upstream.mjs";
import { parsePRMetadata } from "./gate-surface.mjs";

function parseList(value) {
  return String(value ?? "")
    .split(/[\n,]/)
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");
}

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" });
}

function baseFile(base, file) {
  try {
    return git(["show", `${base}:${file}`]);
  } catch {
    return undefined;
  }
}

function parseNumstat(base, head) {
  return git(["diff", "--numstat", base, head])
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map((line) => {
      const [additions, deletions, ...rest] = line.split("\t");
      return {
        path: rest.join("\t"),
        additions: Number(additions) || 0,
        deletions: Number(deletions) || 0,
      };
    });
}

function parseJSON(text) {
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function isDshPR(branch) {
  return String(branch ?? "").startsWith("auto/dsh-");
}

export function verdict({
  branch,
  body,
  labels,
  baseCatalog,
  headCatalog,
  files,
  manifestBefore,
  manifestAfter,
  workspaceBefore,
  workspaceAfter,
  apiBefore,
  apiAfter,
  pinsOk,
  surfaceOk,
}) {
  if (!isDshPR(branch)) return { ok: true, reason: "not a DSH upgrade" };
  const meta = parsePRMetadata(body);
  if (meta === null || meta.profile !== "dsh-upgrade-auto") {
    return {
      ok: false,
      reason:
        meta === null ? "missing PR metadata" : `profile ${meta.profile} is not dsh-upgrade-auto`,
      lane: "red",
    };
  }
  const prior = riskOf(baseCatalog, headCatalog);
  if (meta !== null && meta.risk !== prior) {
    return {
      ok: false,
      reason: `PR risk ${meta?.risk ?? "missing"} does not match the ${prior} version delta`,
      lane: "red",
    };
  }
  if (compareVersions(headCatalog, baseCatalog) <= 0) {
    return { ok: false, reason: `${headCatalog} is not newer than ${baseCatalog}`, lane: "red" };
  }
  const assessment = assessChange({
    kind: "dsh",
    prior,
    files,
    apiBefore,
    apiAfter,
    manifestBefore,
    manifestAfter,
    workspaceBefore,
    workspaceAfter,
    metadata: {
      known: meta !== null,
      profile: meta?.profile,
      channel: channelOf(headCatalog),
      previousChannel: channelOf(baseCatalog),
    },
    gates: { pinsOk, surfaceOk },
  });
  if (assessment.fatal.length > 0) {
    return {
      ok: false,
      reason: `fatal: ${assessment.fatal.join("; ")}`,
      lane: "red",
      assessment,
    };
  }
  if (assessment.lane === "red") {
    const approved = (labels ?? []).includes("gate-approved");
    return {
      ok: approved,
      reason: `${assessment.reasons.join("; ")}${approved ? " (gate-approved)" : ""}`,
      lane: "red",
      assessment,
    };
  }
  return {
    ok: true,
    reason: `${assessment.lane}/${assessment.depth}: ${assessment.reasons.join("; ")}`,
    lane: assessment.lane,
    assessment,
  };
}

function run(script, args) {
  try {
    execFileSync(process.execPath, [script, ...args], { stdio: "inherit" });
    return true;
  } catch {
    return false;
  }
}

function classify() {
  const dsh = isDshPR(process.env.PR_BRANCH);
  process.stdout.write(`dsh=${dsh}\n`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `dsh=${dsh}\n`);
  return 0;
}

function writeSummary(result) {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (!file || !result.assessment) return;
  const { assessment } = result;
  const stats = assessment.stats;
  const lines = [
    "## DSH review",
    "",
    `- Lane: **${assessment.lane}/${assessment.depth}**`,
    `- Version prior: **${assessment.prior}**`,
    `- Hand-written: ${stats.handLoc} LOC in ${stats.handFiles} files across ${stats.dirs} areas`,
    `- Vendored: ${stats.vendorLoc} LOC in ${stats.vendorFiles} files`,
    `- Source changed: ${stats.sourceChanged}`,
    `- Removed exports: ${assessment.api.removedExports.length}`,
    `- Reasons: ${assessment.reasons.join("; ")}`,
  ];
  appendFileSync(file, `${lines.join("\n")}\n`);
}

function main() {
  if (process.argv.includes("--classify")) return classify();
  const base = process.env.BASE_SHA;
  const head = process.env.HEAD_SHA || "HEAD";
  const branch = process.env.PR_BRANCH || "";
  const body = process.env.PR_BODY || "";
  const labels = parseList(process.env.PR_LABELS);
  if (!isDshPR(branch)) {
    process.stdout.write("dsh review: not a DSH upgrade\n");
    return 0;
  }
  if (!base) {
    process.stderr.write("dsh review: BASE_SHA is required\n");
    return 1;
  }
  const files = parseNumstat(base, head);
  const catalogBefore = baseFile(base, "pnpm-workspace.yaml");
  const catalogAfter = readFileSync("pnpm-workspace.yaml", "utf8");
  if (catalogBefore === undefined) {
    process.stderr.write("dsh review: base pnpm-workspace.yaml is missing\n");
    return 1;
  }
  const baseVersion = parseCatalogVersion(catalogBefore);
  const headVersion = parseCatalogVersion(catalogAfter);
  const pinsOk = run("scripts/check-dsh-pins.mjs", []);
  const surfaceOk = run("scripts/dsh-api-surface.mjs", ["--check"]);
  if (riskOf(baseVersion, headVersion) === "minor") {
    run("scripts/check-breaking.mjs", ["--base", base]);
  }
  const result = verdict({
    branch,
    body,
    labels,
    baseCatalog: baseVersion,
    headCatalog: headVersion,
    files,
    manifestBefore: baseFile(base, "package.json"),
    manifestAfter: readFileSync("package.json", "utf8"),
    workspaceBefore: catalogBefore,
    workspaceAfter: catalogAfter,
    apiBefore: parseJSON(baseFile(base, "docs/fork/dsh-api-surface.json")),
    apiAfter: parseJSON(readFileSync("docs/fork/dsh-api-surface.json", "utf8")),
    pinsOk,
    surfaceOk,
  });
  writeSummary(result);
  const line = `dsh review: ${result.reason}`;
  if (result.ok) {
    process.stdout.write(`${line}\n`);
    return 0;
  }
  process.stderr.write(`${line}\n`);
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
