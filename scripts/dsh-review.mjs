#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compareVersions } from "./check-version-bump.mjs";
import { parseCatalogVersion } from "./check-dsh-pins.mjs";
import { channelOf, riskOf } from "./check-dsh-upstream.mjs";
import { isDshBump, parsePRMetadata } from "./gate-surface.mjs";

const ALLOWED_PREFIXES = ["src/", "tests/", "runtime/", "docs/"];
const ALLOWED_FILES = new Set([
  "CHANGELOG.md",
  "FORK.md",
  "README.md",
  "README.zh.md",
  "cordis.patch.yml",
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "port/audit.lock.json",
  "port/audit.md",
]);
const DENIED_FILES = new Set([
  "AGENTS.md",
  "REVIEW.md",
  "docs/fork/BREAKING-CHECKLIST.md",
  "docs/fork/GATES.md",
  "docs/fork/RELEASE.md",
  "docs/fork/upstream-base.json",
]);
const DENIED_PREFIXES = [
  ".github/",
  "docs/decisions/",
  "model/",
  "scripts/",
  "vite.config.ts",
  "port/generate.mjs",
  "port/scan.mjs",
];
const DEPENDENCY_KEYS = ["dependencies", "devDependencies", "peerDependencies"];
const DSH_DEPENDENCY = /^@(deepseek-ai|paipaipai666)\//;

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
  return git(["show", `${base}:${file}`]);
}

function changedFiles(base, head) {
  return git(["diff", "--name-only", base, head])
    .split(/\r?\n/)
    .map((file) => file.trim())
    .filter((file) => file !== "");
}

export function isDshPR(branch, body) {
  const meta = parsePRMetadata(body);
  return (
    meta !== null &&
    meta.profile === "dsh-upgrade-auto" &&
    String(branch ?? "").startsWith("auto/dsh-")
  );
}

export function fileAllowed(file) {
  const cleaned = String(file ?? "").replace(/^\.\//, "");
  if (DENIED_FILES.has(cleaned)) return false;
  if (DENIED_PREFIXES.some((prefix) => cleaned === prefix || cleaned.startsWith(prefix)))
    return false;
  if (ALLOWED_FILES.has(cleaned)) return true;
  return ALLOWED_PREFIXES.some((prefix) => cleaned.startsWith(prefix));
}

export function manifestBeyondDsh(before, after) {
  let a;
  let b;
  try {
    a = JSON.parse(before);
    b = JSON.parse(after);
  } catch {
    return ["unreadable package.json"];
  }
  const problems = [];
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    if (JSON.stringify(a[key]) === JSON.stringify(b[key])) continue;
    if (key === "version") continue;
    if (key === "engines") {
      const engineKeys = new Set([
        ...Object.keys(a.engines ?? {}),
        ...Object.keys(b.engines ?? {}),
      ]);
      for (const engine of engineKeys) {
        if (engine !== "dsh" && engine !== "node") problems.push(`engines.${engine}`);
      }
      continue;
    }
    if (DEPENDENCY_KEYS.includes(key)) {
      const names = new Set([...Object.keys(a[key] ?? {}), ...Object.keys(b[key] ?? {})]);
      for (const name of names) {
        if ((a[key] ?? {})[name] === (b[key] ?? {})[name]) continue;
        if (!DSH_DEPENDENCY.test(name)) problems.push(`${key}.${name}`);
      }
      continue;
    }
    problems.push(key);
  }
  return problems;
}

function normalizeWorkspace(text) {
  const lines = String(text ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n");
  const kept = [];
  let inAgeExcludes = false;
  for (const line of lines) {
    if (/^minimumReleaseAgeExclude:\s*$/.test(line)) {
      inAgeExcludes = true;
      continue;
    }
    if (inAgeExcludes) {
      if (/^\S/.test(line)) inAgeExcludes = false;
      else continue;
    }
    if (/^\s*"@deepseek-ai\/dsh[^"]*":\s*\S+\s*$/.test(line)) continue;
    kept.push(line);
  }
  return kept.join("\n");
}

export function workspaceBeyondDshPin(before, after) {
  return normalizeWorkspace(before) !== normalizeWorkspace(after);
}

export function scopeProblems(files) {
  return (files ?? []).filter((file) => !fileAllowed(file));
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
  pinsOk,
  surfaceOk,
}) {
  const meta = parsePRMetadata(body);
  if (!isDshPR(branch, body)) return { ok: true, reason: "not a DSH upgrade" };
  const actual = riskOf(baseCatalog, headCatalog);
  if (actual === "major") {
    const approved = (labels ?? []).includes("gate-approved");
    return approved
      ? { ok: true, reason: "major DSH bump has gate-approved" }
      : { ok: false, reason: "a major DSH bump needs the gate-approved label" };
  }
  const problems = [];
  if (meta?.risk !== actual)
    problems.push(`PR risk ${meta?.risk ?? "missing"} does not match ${actual}`);
  if (!isDshBump(branch, body)) problems.push("only patch and minor DSH bumps are eligible");
  if (channelOf(baseCatalog) === "alpha" || channelOf(headCatalog) === "alpha") {
    problems.push("the DSH baseline follows rc only");
  }
  if (compareVersions(headCatalog, baseCatalog) <= 0) {
    problems.push(`${headCatalog} is not newer than ${baseCatalog}`);
  }
  const scope = scopeProblems(files);
  if (scope.length > 0) problems.push(`files outside a DSH bump: ${scope.join(", ")}`);
  const manifest = manifestBeyondDsh(manifestBefore, manifestAfter);
  if (manifest.length > 0)
    problems.push(`package.json fields outside a DSH bump: ${manifest.join(", ")}`);
  if (workspaceBeyondDshPin(workspaceBefore, workspaceAfter)) {
    problems.push("pnpm-workspace.yaml changed beyond the DSH catalog and age excludes");
  }
  if (!pinsOk) problems.push("dsh pins disagree");
  if (!surfaceOk) problems.push("dsh api surface disagrees");
  return problems.length === 0
    ? { ok: true, reason: `${actual} DSH bump passed the dedicated review` }
    : { ok: false, reason: problems.join("; ") };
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
  const dsh = isDshPR(process.env.PR_BRANCH, process.env.PR_BODY);
  process.stdout.write(`dsh=${dsh}\n`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `dsh=${dsh}\n`);
  return 0;
}

function main() {
  if (process.argv.includes("--classify")) return classify();
  const base = process.env.BASE_SHA;
  const head = process.env.HEAD_SHA || "HEAD";
  const branch = process.env.PR_BRANCH || "";
  const body = process.env.PR_BODY || "";
  const labels = parseList(process.env.PR_LABELS);
  if (!isDshPR(branch, body)) {
    process.stdout.write("dsh review: not a DSH upgrade\n");
    return 0;
  }
  if (!base) {
    process.stderr.write("dsh review: BASE_SHA is required\n");
    return 1;
  }
  const files = changedFiles(base, head);
  const baseCatalog = parseCatalogVersion(baseFile(base, "pnpm-workspace.yaml"));
  const headCatalog = parseCatalogVersion(readFileSync("pnpm-workspace.yaml", "utf8"));
  const manifestBefore = baseFile(base, "package.json");
  const manifestAfter = readFileSync("package.json", "utf8");
  const workspaceBefore = baseFile(base, "pnpm-workspace.yaml");
  const workspaceAfter = readFileSync("pnpm-workspace.yaml", "utf8");
  const pinsOk = run("scripts/check-dsh-pins.mjs", []);
  const surfaceOk = run("scripts/dsh-api-surface.mjs", ["--check"]);
  if (riskOf(baseCatalog, headCatalog) === "minor") {
    run("scripts/check-breaking.mjs", ["--base", base]);
  }
  const result = verdict({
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
    pinsOk,
    surfaceOk,
  });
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
