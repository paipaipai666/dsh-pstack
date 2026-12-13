#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { decideGate } from "./release-gate.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const DEFAULT_REPO = "paipaipai666/dsh-pstack";
const TITLE_PREFIX = "Upstream release: ";
const SEARCH = "Upstream release in:title";

const LABELS = [
  ["upstream-release", "1D76DB", "Upstream release is runnable"],
  ["release-held", "B60205", "Upstream release waits for a compatible DSH rc"],
  ["risk:major", "D93F0B", "Large change: unattended start allowed, publishing is human"],
];

export function releaseTrackingDisabled(stamp) {
  return stamp?.follow === false;
}

export function normalizeVersion(value) {
  return String(value ?? "")
    .trim()
    .replace(/^v/, "");
}

export function defaultAssignee(repo) {
  return String(repo ?? "").split("/")[0];
}

export function renderIssueBody({ target, forkVersion, gate }) {
  const lines = [];
  lines.push(`Upstream \`l246804/dsh-pstack\` published \`${target}\`.`);
  lines.push("");
  lines.push(`- Current fork version: \`${forkVersion}\``);
  lines.push(`- Target release: \`${target}\``);
  lines.push(`- DSH gate: **${gate.verdict}** — ${gate.reason}`);
  for (const warning of gate.warnings ?? []) lines.push(`- Warning: ${warning}`);
  lines.push("");
  if (gate.verdict === "hold") {
    lines.push("This release is held: no worker run starts from this issue.");
    lines.push("");
    lines.push(
      "Hold condition: an npm `@deepseek-ai/dsh` **rc** release satisfies the upstream `engines.dsh` range. The baseline follows rc only, never alpha (see `docs/fork/RELEASE.md`).",
    );
    lines.push("");
    lines.push(
      "The daily check re-evaluates this issue and switches it to `upstream-release` when the condition clears.",
    );
  } else {
    lines.push("Done means:");
    lines.push("");
    lines.push(
      "- `fork/main` adopts the release's layout and toolchain, `pnpm run vps:check` passes, CI is green.",
    );
    lines.push(
      "- `docs/fork/upstream-base.json` records the release, and its `pstack`/`dsh` agree with the pins in the repository.",
    );
    lines.push(
      "- The draft PR carries evidence, `Risk: major`, the upstream tag, and how to revert.",
    );
    lines.push(
      "- Merge, `npm publish`, and the GitHub release are human steps; the worker stops at the draft PR.",
    );
    lines.push("");
    lines.push(
      "Process: `docs/fork/RELEASE.md`. Review rules: `REVIEW.md`. Verification: `docs/fork/VERIFY.md`.",
    );
  }
  lines.push("");
  lines.push(
    `<!-- dsh-task ${JSON.stringify({ class: "upstream-release", current: forkVersion, latest: target })} -->`,
  );
  return lines.join("\n");
}

export function planSync({ target, gate, forkVersion, stamp, existing }) {
  const recorded = normalizeVersion(stamp?.release);
  if (recorded !== "" && recorded === normalizeVersion(target)) {
    const reason = `docs/fork/upstream-base.json already records ${target}`;
    return existing
      ? { action: "close", number: existing.number, reason }
      : { action: "noop", reason };
  }
  const title = `${TITLE_PREFIX}${target}`;
  const body = renderIssueBody({ target, forkVersion, gate });
  const held = gate.verdict === "hold";
  const labels = held ? ["release-held"] : ["upstream-release", "risk:major"];
  const removeLabels = held ? ["upstream-release"] : ["release-held"];
  if (!existing) {
    return { action: "create", title, body, labels, removeLabels, reason: gate.verdict };
  }
  if ((existing.labels ?? []).includes("auto-sync-running")) {
    return {
      action: "noop",
      reason: `#${existing.number} is running; leaving its task alone`,
    };
  }
  const previous = String(existing.title ?? "").slice(TITLE_PREFIX.length);
  const moved = normalizeVersion(previous) !== normalizeVersion(target);
  const retryLabels = held ? [] : ["auto-sync-done", "auto-sync-failed", "needs-human"];
  return {
    action: "update",
    number: existing.number,
    title,
    body,
    labels,
    removeLabels: [...new Set([...removeLabels, ...retryLabels])],
    comment: moved
      ? `Target moved from \`${previous || "unknown"}\` to \`${target}\`: ${gate.reason}`
      : null,
    reason: gate.verdict,
  };
}

function readOption(argv, name) {
  const prefixed = argv.find((arg) => arg.startsWith(`--${name}=`));
  if (prefixed) return prefixed.slice(name.length + 3);
  const index = argv.indexOf(`--${name}`);
  if (index !== -1 && argv[index + 1] && !argv[index + 1].startsWith("--")) return argv[index + 1];
  return "";
}

function gh(args) {
  return execFileSync("gh", args, { encoding: "utf8", env: process.env });
}

function ensureLabels(repo) {
  for (const [name, color, description] of LABELS) {
    gh([
      "label",
      "create",
      name,
      "--repo",
      repo,
      "--color",
      color,
      "--description",
      description,
      "--force",
    ]);
  }
}

function openReleaseIssue(repo) {
  const raw = gh([
    "issue",
    "list",
    "--repo",
    repo,
    "--state",
    "open",
    "--search",
    SEARCH,
    "--json",
    "number,title,body,labels",
    "--limit",
    "10",
  ]);
  const issues = JSON.parse(raw);
  const match = issues.find((issue) => String(issue.title ?? "").startsWith(TITLE_PREFIX));
  if (!match) return null;
  return {
    number: match.number,
    title: match.title,
    body: match.body,
    labels: (match.labels ?? []).map((label) => label.name),
  };
}

function applyPlan(repo, plan, assignee, existing) {
  if (plan.action === "noop") {
    console.log(`release sync: ${plan.reason}`);
    return;
  }
  if (plan.action === "close") {
    gh([
      "issue",
      "close",
      String(plan.number),
      "--repo",
      repo,
      "--comment",
      `\`docs/fork/upstream-base.json\` records this release; closing the sync issue.`,
    ]);
    console.log(`closed #${plan.number}`);
    return;
  }
  if (plan.action === "create") {
    const args = ["issue", "create", "--repo", repo, "--title", plan.title, "--body", plan.body];
    for (const label of plan.labels) args.push("--label", label);
    if (assignee) args.push("--assignee", assignee);
    console.log(`created ${gh(args).trim()}`);
    return;
  }
  gh([
    "issue",
    "edit",
    String(plan.number),
    "--repo",
    repo,
    "--title",
    plan.title,
    "--body",
    plan.body,
  ]);
  const present = new Set(existing?.labels ?? []);
  for (const label of plan.labels) {
    if (present.has(label)) continue;
    gh(["issue", "edit", String(plan.number), "--repo", repo, "--add-label", label]);
  }
  for (const label of plan.removeLabels ?? []) {
    if (!present.has(label)) continue;
    gh(["issue", "edit", String(plan.number), "--repo", repo, "--remove-label", label]);
  }
  if (plan.comment)
    gh(["issue", "comment", String(plan.number), "--repo", repo, "--body", plan.comment]);
  console.log(`updated #${plan.number} as ${plan.reason}`);
}

async function main() {
  const argv = process.argv.slice(2);
  const repo = readOption(argv, "repo") || DEFAULT_REPO;
  const dryRun = argv.includes("--dry-run");
  const forkVersion = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
  const stamp = JSON.parse(readFileSync(join(ROOT, "docs/fork/upstream-base.json"), "utf8"));
  const existing = openReleaseIssue(repo);
  if (releaseTrackingDisabled(stamp)) {
    if (dryRun) {
      console.log(JSON.stringify({ disabled: true, existing }, null, 2));
      return;
    }
    if (existing) {
      gh([
        "issue",
        "close",
        String(existing.number),
        "--repo",
        repo,
        "--comment",
        "Upstream release tracking is disabled in `docs/fork/upstream-base.json`; this fork stays on its recorded base.",
      ]);
      console.log(`closed #${existing.number}: release tracking disabled`);
    }
    console.log("release sync: disabled by docs/fork/upstream-base.json");
    return;
  }
  const target = readOption(argv, "target") || latestRelease();
  const upstream = fetchUpstreamPackage(target);
  const versions = await fetchPublishedVersions();
  const gate = decideGate({ target, upstream, versions, node: process.versions.node });
  const plan = planSync({ target, gate, forkVersion, stamp, existing });
  if (dryRun) {
    console.log(JSON.stringify({ target, gate, existing, plan }, null, 2));
    return;
  }
  ensureLabels(repo);
  const assignee = readOption(argv, "assignee") || defaultAssignee(repo);
  applyPlan(repo, plan, assignee, existing);
}

function latestRelease() {
  const tag = gh([
    "api",
    "repos/l246804/dsh-pstack/releases?per_page=10",
    "--jq",
    "map(select(.draft == false)) | .[0].tag_name",
  ]).trim();
  if (!tag) throw new Error("no published upstream release found");
  return tag;
}

function fetchUpstreamPackage(target) {
  const raw = gh([
    "api",
    "-H",
    "Accept: application/vnd.github.raw",
    `repos/l246804/dsh-pstack/contents/package.json?ref=${encodeURIComponent(target)}`,
  ]);
  return JSON.parse(raw);
}

async function fetchPublishedVersions() {
  const response = await fetch("https://registry.npmjs.org/@deepseek-ai%2Fdsh");
  if (!response.ok)
    throw new Error(`npm registry returned ${response.status} for @deepseek-ai/dsh`);
  const document = await response.json();
  return Object.keys(document?.versions ?? {});
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
