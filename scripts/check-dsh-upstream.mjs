#!/usr/bin/env node
// Compare the pinned @deepseek-ai/dsh version with the npm registry and emit a
// dsh-upgrade issue. The baseline follows rc (and a stable promotion); alpha is
// reported but never selected automatically.
import { readFileSync, writeFileSync } from "node:fs";
import { compareVersions } from "./check-version-bump.mjs";
import { parseCatalogVersion } from "./check-dsh-pins.mjs";

const REGISTRY = "https://registry.npmjs.org/@deepseek-ai%2Fdsh";

export function channelOf(version) {
  const withoutBuild = String(version ?? "").split("+")[0];
  const index = withoutBuild.indexOf("-");
  if (index < 0) return "stable";
  const first = withoutBuild
    .slice(index + 1)
    .split(".")[0]
    .toLowerCase();
  return ["alpha", "beta", "rc"].includes(first) ? first : "unknown";
}

function coreOf(version) {
  return String(version)
    .split("-")[0]
    .split(".")
    .map((part) => Number(part));
}

export function riskOf(current, target) {
  const a = coreOf(current);
  const b = coreOf(target);
  if (a[0] !== b[0]) return "major";
  if (a[1] !== b[1]) return "minor";
  return "patch";
}

export function automergeEligible(risk, channel, previousChannel) {
  return (
    (risk === "patch" || risk === "minor") && channel === previousChannel && channel !== "alpha"
  );
}

export function selectTarget(current, versions) {
  const currentChannel = channelOf(current);
  const candidates = versions.filter((version) => {
    if (version === current) return false;
    if (compareVersions(version, current) <= 0) return false;
    const channel = channelOf(version);
    if (currentChannel === "alpha") return channel === "alpha";
    if (currentChannel === "rc") return channel === "rc" || channel === "stable";
    if (currentChannel === "stable") return channel === "stable";
    return false;
  });
  candidates.sort(compareVersions);
  return candidates.at(-1) ?? null;
}

function renderBody(current, target) {
  const previousChannel = channelOf(current);
  const channel = channelOf(target);
  const risk = riskOf(current, target);
  return `Upstream \`@deepseek-ai/dsh\` has a newer version.

- Current: \`${current}\`
- Target: \`${target}\`
- Channel: \`${previousChannel}\` -> \`${channel}\`
- Risk: \`${risk}\`

The DSH baseline follows the rc channel only. An alpha pin is a failure, not a shortcut.
The worker runs the DSH upgrade profile and opens a draft pull request.
CI installs the catalog version through \`scripts/dsh-version.mjs\`; do not edit \`.github/workflows\`.
Patch and minor bumps pass the dedicated \`DSH review\` job. Only a major bump needs \`gate-approved\`.

<!-- dsh-task {"current":"${current}","latest":"${target}","channel":"${channel}","previous_channel":"${previousChannel}"} -->
`;
}

async function fetchVersions() {
  const response = await fetch(REGISTRY, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`registry answered ${response.status}`);
  const packument = await response.json();
  return Object.keys(packument.versions ?? {});
}

async function main(argv) {
  const args = new Set(argv.slice(2));
  const bodyFile = (() => {
    const at = argv.indexOf("--body-file");
    return at === -1 ? "" : (argv[at + 1] ?? "");
  })();
  const current = parseCatalogVersion(readFileSync("pnpm-workspace.yaml", "utf8"));
  let target = null;
  let error = "";
  try {
    target = selectTarget(current, await fetchVersions());
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }
  if (error && !args.has("--no-fail")) throw new Error(error);
  const upToDate = error ? "unknown" : target === null ? "true" : "false";
  const risk = target === null ? "" : riskOf(current, target);
  const channel = target === null ? "" : channelOf(target);
  const previousChannel = channelOf(current);
  const automerge = target !== null && automergeEligible(risk, channel, previousChannel);
  if (bodyFile && target !== null) writeFileSync(bodyFile, renderBody(current, target));
  const result = {
    current,
    latest: target,
    channel,
    previous_channel: previousChannel,
    risk,
    automerge,
    up_to_date: upToDate,
    error,
  };
  if (args.has("--github-output")) {
    for (const [key, value] of Object.entries(result)) {
      if (value === null || value === "") continue;
      process.stdout.write(`${key}=${value}\n`);
    }
  } else if (args.has("--json")) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } else {
    process.stdout.write(`${JSON.stringify(result)}\n`);
  }
}

if (
  process.argv[1] &&
  process.argv[1].replaceAll("\\", "/").endsWith("scripts/check-dsh-upstream.mjs")
) {
  await main(process.argv);
}
