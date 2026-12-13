#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

function gitShow(rev, file) {
  try {
    return execFileSync("git", ["show", `${rev}:${file}`], { encoding: "utf8" });
  } catch {
    return undefined;
  }
}

function parseJSON(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function manifestBeyondDsh(before, after) {
  const a = parseJSON(before);
  const b = parseJSON(after);
  if (!a || !b) return ["package.json is not readable"];
  const out = [];
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (key === "version" || key === "devEngines") continue;
    if (key === "engines") {
      for (const engine of new Set([
        ...Object.keys(a.engines ?? {}),
        ...Object.keys(b.engines ?? {}),
      ])) {
        if (
          engine !== "dsh" &&
          engine !== "node" &&
          JSON.stringify(a.engines?.[engine]) !== JSON.stringify(b.engines?.[engine])
        ) {
          out.push(`engines.${engine}`);
        }
      }
      continue;
    }
    if (key === "dependencies" || key === "devDependencies" || key === "peerDependencies") {
      for (const dep of new Set([...Object.keys(a[key] ?? {}), ...Object.keys(b[key] ?? {})])) {
        if (
          !/^@(deepseek-ai|paipaipai666)\//.test(dep) &&
          JSON.stringify(a[key]?.[dep]) !== JSON.stringify(b[key]?.[dep])
        ) {
          out.push(`${key}.${dep}`);
        }
      }
      continue;
    }
    if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) out.push(key);
  }
  return out;
}

export function workspaceBeyondDshPin(before, after) {
  if (before === undefined || after === undefined) return false;
  return normalizeWorkspace(before) !== normalizeWorkspace(after);
}

function normalizeWorkspace(text) {
  const lines = String(text).replace(/\r\n/g, "\n").split("\n");
  const kept = [];
  let age = false;
  for (const line of lines) {
    if (/^minimumReleaseAgeExclude:\s*$/.test(line)) {
      age = true;
      continue;
    }
    if (age) {
      if (/^\S/.test(line)) age = false;
      else continue;
    }
    if (/^\s*"(?:@deepseek-ai\/[^"]+|schemastery)":\s*\S+\s*$/.test(line)) continue;
    kept.push(line);
  }
  return kept.join("\n").trimEnd();
}

export function apiDrift(before, after) {
  const removed = [];
  if (!before || !after) return removed;
  for (const [pkg, oldPkg] of Object.entries(before.packages ?? {})) {
    const newPkg = after.packages?.[pkg];
    if (!newPkg) {
      for (const symbol of oldPkg.exports ?? []) removed.push(`${pkg}:${symbol}`);
      continue;
    }
    const newExports = new Set(newPkg.exports ?? []);
    for (const symbol of oldPkg.exports ?? []) {
      if (!newExports.has(symbol)) removed.push(`${pkg}:${symbol}`);
    }
  }
  return removed;
}

export function assessInvariants({ base, head = "HEAD", read = gitShow }) {
  const manifestBefore = read(base, "package.json");
  const manifestAfter = read(head, "package.json");
  const workspaceBefore = read(base, "pnpm-workspace.yaml");
  const workspaceAfter = read(head, "pnpm-workspace.yaml");
  const apiBefore = parseJSON(read(base, "docs/fork/dsh-api-surface.json"));
  const apiAfter = parseJSON(read(head, "docs/fork/dsh-api-surface.json"));
  const fatal = [];
  const hardStops = [];
  if (manifestBefore === undefined || manifestAfter === undefined) {
    fatal.push("package.json is not readable at the requested revisions");
  } else {
    hardStops.push(...manifestBeyondDsh(manifestBefore, manifestAfter));
  }
  if (workspaceBeyondDshPin(workspaceBefore, workspaceAfter)) {
    hardStops.push("pnpm-workspace.yaml changed beyond the DSH pin and release-age exclusions");
  }
  if (!apiBefore || !apiAfter) {
    fatal.push("docs/fork/dsh-api-surface.json is not readable at the requested revisions");
  }
  const removed = apiDrift(apiBefore, apiAfter);
  return {
    fatal,
    hard_stops: hardStops,
    deep: removed.length > 0,
    summary: `removed exports: ${removed.length}`,
  };
}

function main() {
  const args = process.argv.slice(2);
  const baseIndex = args.indexOf("--base");
  const headIndex = args.indexOf("--head");
  const base = baseIndex >= 0 ? args[baseIndex + 1] : "";
  const head = headIndex >= 0 ? args[headIndex + 1] : "HEAD";
  if (!base) {
    process.stdout.write(
      JSON.stringify({ fatal: ["missing --base"], hard_stops: [], deep: false, summary: "" }),
    );
    return;
  }
  const result = assessInvariants({ base, head });
  process.stdout.write(JSON.stringify(result));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
