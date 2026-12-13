#!/usr/bin/env node
import { parsePRMetadata } from "./gate-surface.mjs";

const VENDOR = ["pstack/"];
const DOC_PREFIXES = [
  "docs/",
  "README",
  "CHANGELOG",
  "FORK",
  "port/AGENTS.md",
  "port/audit.md",
  "port/dsh.md",
  "port/dsh.zh.md",
];
const META = [
  "package.json",
  "pnpm-workspace.yaml",
  "pnpm-lock.yaml",
  "port/audit.lock.json",
  "docs/fork/dsh-api-surface.json",
  "tests/fixtures/",
  "upstream/cursor-plugins",
  "dist/",
];
const PROTECTED = [
  "scripts/",
  ".github/",
  "vite.config.ts",
  "port/generate.mjs",
  "port/scan.mjs",
  "model/",
  "docs/fork/BREAKING-CHECKLIST.md",
  "docs/fork/GATES.md",
  "docs/fork/RELEASE.md",
  "docs/decisions/",
  "review.md",
  "agents.md",
];
const SECURITY = [/^src\/(auth|security|permission|sandbox)/, /^model\//];
const GREEN = { handLoc: 300, handFiles: 10, dirs: 3, vendorLoc: 500, vendorFiles: 20 };
const DEEP = { handLoc: 1000, handFiles: 20, dirs: 6, vendorLoc: 2000, vendorFiles: 50 };

function startsWithAny(file, prefixes) {
  const lower = file.toLowerCase();
  return prefixes.some((prefix) => lower.startsWith(prefix.toLowerCase()));
}

export function fileClass(file) {
  if (VENDOR.some((prefix) => file.startsWith(prefix))) return "vendor";
  if (META.some((entry) => file === entry || file.startsWith(entry))) return "meta";
  if (DOC_PREFIXES.some((entry) => file === entry || file.startsWith(entry))) return "docs";
  if (file.startsWith("tests/")) return "tests";
  return "hand";
}

export function diffStats(files) {
  const categories = {
    hand: [0, 0, 0],
    vendor: [0, 0, 0],
    docs: [0, 0, 0],
    meta: [0, 0, 0],
    tests: [0, 0, 0],
  };
  const dirs = new Set();
  const protectedFiles = [];
  const securityFiles = [];
  const sourceFiles = new Set();
  let testsDeleted = 0;
  let presetChanged = false;
  for (const file of files ?? []) {
    const kind = fileClass(file.path);
    const add = Number(file.additions ?? 0);
    const del = Number(file.deletions ?? 0);
    categories[kind][0] += add;
    categories[kind][1] += del;
    categories[kind][2] += 1;
    if (kind === "hand") dirs.add(file.path.split("/")[0]);
    if (file.path.startsWith("src/")) sourceFiles.add(file.path);
    if (file.path === "cordis.patch.yml") presetChanged = true;
    if (kind === "tests" && del > 0) testsDeleted += del;
    if (startsWithAny(file.path, PROTECTED)) protectedFiles.push(file.path);
    if (SECURITY.some((pattern) => pattern.test(file.path))) securityFiles.push(file.path);
  }
  return {
    handLoc: categories.hand[0] + categories.hand[1],
    handFiles: categories.hand[2],
    vendorLoc: categories.vendor[0] + categories.vendor[1],
    vendorFiles: categories.vendor[2],
    docsLoc: categories.docs[0] + categories.docs[1],
    docsFiles: categories.docs[2],
    metaLoc: categories.meta[0] + categories.meta[1],
    metaFiles: categories.meta[2],
    testLoc: categories.tests[0] + categories.tests[1],
    testFiles: categories.tests[2],
    testsDeleted,
    dirs: dirs.size,
    dirList: [...dirs].sort(),
    sourceFiles: [...sourceFiles],
    sourceChanged: sourceFiles.size > 0,
    presetChanged,
    protectedFiles,
    securityFiles,
  };
}

export function scopeProblems(files) {
  return (files ?? [])
    .map((file) => (typeof file === "string" ? file : file.path))
    .filter((file) => !fileAllowed(file));
}

export function fileAllowed(file) {
  const cleaned = String(file ?? "").replace(/^\.\//, "");
  if (startsWithAny(cleaned, ["review.md", "agents.md", "docs/decisions/"])) return false;
  if (cleaned === "docs/fork/BREAKING-CHECKLIST.md") return false;
  if (cleaned === "docs/fork/GATES.md" || cleaned === "docs/fork/RELEASE.md") return false;
  if (cleaned === "docs/fork/upstream-base.json") return false;
  if (startsWithAny(cleaned, [".github/", "model/", "scripts/", "vite.config.ts"])) return false;
  if (cleaned === "port/generate.mjs" || cleaned === "port/scan.mjs") return false;
  if (cleaned === "package.json" || cleaned === "pnpm-workspace.yaml") return true;
  if (cleaned === "pnpm-lock.yaml" || cleaned === "cordis.patch.yml") return true;
  if (
    cleaned === "CHANGELOG.md" ||
    cleaned === "FORK.md" ||
    cleaned === "README.md" ||
    cleaned === "README.zh.md"
  )
    return true;
  if (cleaned === "port/audit.lock.json" || cleaned === "port/audit.md") return true;
  if (cleaned === "port/dsh.md" || cleaned === "port/dsh.zh.md") return true;
  if (cleaned.startsWith("src/") || cleaned.startsWith("tests/") || cleaned.startsWith("runtime/"))
    return true;
  if (cleaned.startsWith("docs/")) return true;
  return false;
}

export function manifestBeyondVersion(before, after) {
  let a;
  let b;
  try {
    a = JSON.parse(before);
    b = JSON.parse(after);
  } catch {
    return ["unreadable package.json"];
  }
  return Object.keys({ ...a, ...b }).filter(
    (key) => key !== "version" && JSON.stringify(a[key]) !== JSON.stringify(b[key]),
  );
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
  for (const key of Object.keys({ ...a, ...b })) {
    if (JSON.stringify(a[key]) === JSON.stringify(b[key])) continue;
    if (key === "version" || key === "devEngines") continue;
    if (key === "engines") {
      for (const engine of Object.keys({ ...a.engines, ...b.engines })) {
        if (engine !== "dsh" && engine !== "node") problems.push(`engines.${engine}`);
      }
      continue;
    }
    if (["dependencies", "devDependencies", "peerDependencies"].includes(key)) {
      for (const name of Object.keys({ ...a[key], ...b[key] })) {
        if ((a[key] ?? {})[name] === (b[key] ?? {})[name]) continue;
        if (!/^@(deepseek-ai|paipaipai666)\//.test(name)) problems.push(`${key}.${name}`);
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
    if (/^\s*"(?:@deepseek-ai\/[^"]+|schemastery)":\s*\S+\s*$/.test(line)) continue;
    kept.push(line);
  }
  return kept.join("\n").trimEnd();
}

export function workspaceBeyondDshPin(before, after) {
  return normalizeWorkspace(before) !== normalizeWorkspace(after);
}

export function apiDrift(before, after) {
  const removedExports = [];
  if (!before || !after) return { removedExports };
  for (const [pkg, oldPkg] of Object.entries(before.packages ?? {})) {
    const newPkg = after.packages?.[pkg];
    if (!newPkg) {
      for (const symbol of oldPkg.exports ?? []) removedExports.push(`${pkg}:${symbol}`);
      continue;
    }
    const newExports = new Set(newPkg.exports ?? []);
    for (const symbol of oldPkg.exports ?? []) {
      if (!newExports.has(symbol)) removedExports.push(`${pkg}:${symbol}`);
    }
  }
  return { removedExports };
}

export function assessChange(input) {
  const {
    kind = "dsh",
    prior,
    files,
    apiBefore,
    apiAfter,
    manifestBefore,
    manifestAfter,
    workspaceBefore,
    workspaceAfter,
    metadata,
    gates = {},
  } = input;
  const stats = diffStats(files);
  const hardStops = [];
  const fatal = [];
  const api = kind === "dsh" ? apiDrift(apiBefore, apiAfter) : { removedExports: [] };
  const manifestProblems =
    manifestBefore === undefined && manifestAfter === undefined
      ? []
      : kind === "dsh"
        ? manifestBeyondDsh(manifestBefore, manifestAfter)
        : manifestBeyondVersion(manifestBefore, manifestAfter);
  const workspaceProblem =
    workspaceBefore === undefined && workspaceAfter === undefined
      ? false
      : kind === "dsh"
        ? workspaceBeyondDshPin(workspaceBefore, workspaceAfter)
        : (workspaceBefore ?? "") !== (workspaceAfter ?? "");
  if (prior === "major") hardStops.push("major version");
  if (metadata?.known === false) fatal.push("missing PR metadata");
  if (metadata?.channel === "alpha") fatal.push("alpha baseline");
  if (
    metadata?.channel &&
    metadata?.previousChannel &&
    metadata.channel !== metadata.previousChannel
  ) {
    hardStops.push(`channel ${metadata.previousChannel}->${metadata.channel}`);
  }
  if (stats.protectedFiles.length)
    hardStops.push(`protected paths: ${stats.protectedFiles.join(", ")}`);
  if (stats.securityFiles.length)
    hardStops.push(`security surface: ${stats.securityFiles.join(", ")}`);
  if (kind === "dsh") {
    const outside = scopeProblems(files);
    if (outside.length) hardStops.push(`files outside a DSH bump: ${outside.join(", ")}`);
  }
  if (manifestProblems.length)
    hardStops.push(
      `package.json beyond ${kind === "dsh" ? "DSH" : "version"}: ${manifestProblems.join(", ")}`,
    );
  if (workspaceProblem) hardStops.push("pnpm-workspace.yaml beyond the allowed pin");
  if (gates.pinsOk === false) fatal.push("dsh pins disagree");
  if (gates.surfaceOk === false) fatal.push("dsh api surface disagrees");
  if (fatal.length) {
    return { lane: "red", depth: "deep", prior, fatal, hardStops, stats, api, reasons: fatal };
  }
  if (hardStops.length) {
    return { lane: "red", depth: "deep", prior, fatal, hardStops, stats, api, reasons: hardStops };
  }
  const green =
    prior !== "major" &&
    stats.handLoc <= GREEN.handLoc &&
    stats.handFiles <= GREEN.handFiles &&
    stats.dirs <= GREEN.dirs &&
    stats.vendorLoc <= GREEN.vendorLoc &&
    stats.vendorFiles <= GREEN.vendorFiles &&
    !stats.sourceChanged &&
    !stats.presetChanged &&
    stats.testsDeleted === 0 &&
    api.removedExports.length === 0;
  if (green)
    return {
      lane: "green",
      depth: "light",
      prior,
      fatal,
      hardStops,
      stats,
      api,
      reasons: ["small mechanical diff"],
    };
  const deep =
    stats.handLoc > DEEP.handLoc ||
    stats.handFiles > DEEP.handFiles ||
    stats.dirs > DEEP.dirs ||
    stats.vendorLoc > DEEP.vendorLoc ||
    stats.vendorFiles > DEEP.vendorFiles ||
    stats.testsDeleted > 0 ||
    stats.presetChanged ||
    api.removedExports.length > 0 ||
    stats.sourceChanged;
  const laneReasons = [];
  if (stats.sourceChanged) laneReasons.push("source changed");
  if (stats.vendorLoc > GREEN.vendorLoc) laneReasons.push(`vendor ${stats.vendorLoc} LOC`);
  if (stats.handLoc > GREEN.handLoc) laneReasons.push(`hand-written ${stats.handLoc} LOC`);
  if (stats.dirs > GREEN.dirs) laneReasons.push(`${stats.dirs} hand-written areas`);
  if (stats.presetChanged) laneReasons.push("presets changed");
  if (api.removedExports.length) laneReasons.push(`exports removed: ${api.removedExports.length}`);
  return {
    lane: "yellow",
    depth: deep ? "deep" : "light",
    prior,
    fatal,
    hardStops,
    stats,
    api,
    reasons: laneReasons.length ? laneReasons : ["above the green diff envelope"],
  };
}

export function prMetadata(body) {
  return parsePRMetadata(body);
}
