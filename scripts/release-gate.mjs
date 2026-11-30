#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compareVersions } from "./check-version-bump.mjs";

const UPSTREAM_REPO = "l246804/dsh-pstack";
const DSH_PACKAGE = "@deepseek-ai/dsh";
const RC_VERSION = /^\d+\.\d+\.\d+-rc\.\d+$/;
const ENGINE_RANGE = /^>=\s*([0-9A-Za-z.+-]+)$/;

export function isRc(version) {
  return RC_VERSION.test(String(version ?? "").trim());
}

export function parseFloor(range) {
  const value = String(range ?? "").trim();
  const match = ENGINE_RANGE.exec(value);
  if (!match) {
    throw new Error(`unsupported engines range ${JSON.stringify(value)}: expected ">=<version>"`);
  }
  return match[1];
}

export function pickRc(versions, floor) {
  const candidates = (versions ?? [])
    .map((version) => String(version).trim())
    .filter((version) => version !== "" && isRc(version))
    .filter((version) => compareVersions(version, floor) >= 0)
    .sort(compareVersions);
  return candidates.length === 0 ? null : candidates[candidates.length - 1];
}

export function decideGate({ target, upstream, versions, node }) {
  const warnings = [];
  const nodeRange = String(upstream?.engines?.node ?? "").trim();
  if (ENGINE_RANGE.test(nodeRange) && node) {
    const required = parseFloor(nodeRange);
    if (compareVersions(node, required) < 0) {
      warnings.push(`node ${node} is below the upstream floor ${required}`);
    }
  }
  let floor;
  try {
    floor = parseFloor(upstream?.engines?.dsh);
  } catch (error) {
    return { verdict: "hold", target, dsh: null, floor: null, warnings, reason: error.message };
  }
  const picked = pickRc(versions, floor);
  if (picked) {
    return {
      verdict: "run",
      target,
      dsh: picked,
      floor,
      warnings,
      reason: `rc ${picked} satisfies ${floor}`,
    };
  }
  const published = (versions ?? [])
    .map((version) => String(version).trim())
    .filter(isRc)
    .sort(compareVersions);
  const newest = published.length === 0 ? null : published[published.length - 1];
  const tail = newest ? `; newest rc is ${newest}` : "; no rc release is published";
  return {
    verdict: "hold",
    target,
    dsh: null,
    floor,
    warnings,
    reason: `no rc release of ${DSH_PACKAGE} satisfies ${floor}${tail}`,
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

function latestRelease() {
  const tag = gh([
    "api",
    `repos/${UPSTREAM_REPO}/releases?per_page=10`,
    "--jq",
    "map(select(.draft == false)) | .[0].tag_name",
  ]).trim();
  if (!tag) throw new Error(`no published release found for ${UPSTREAM_REPO}`);
  return tag;
}

function fetchUpstreamPackage(target) {
  const raw = gh([
    "api",
    "-H",
    "Accept: application/vnd.github.raw",
    `repos/${UPSTREAM_REPO}/contents/package.json?ref=${encodeURIComponent(target)}`,
  ]);
  return JSON.parse(raw);
}

function readVersionsFile(path) {
  const parsed = JSON.parse(readFileSync(path, "utf8"));
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed.versions === "object" && parsed.versions !== null) {
    return Object.keys(parsed.versions);
  }
  throw new Error(`${path} must hold a version array or a registry document`);
}

async function fetchPublishedVersions() {
  const response = await fetch(`https://registry.npmjs.org/${DSH_PACKAGE.replace("/", "%2F")}`);
  if (!response.ok) throw new Error(`npm registry returned ${response.status} for ${DSH_PACKAGE}`);
  const document = await response.json();
  return Object.keys(document?.versions ?? {});
}

async function main() {
  const argv = process.argv.slice(2);
  const target = readOption(argv, "target") || latestRelease();
  const pkgFile = readOption(argv, "pkg-file");
  const versionsFile = readOption(argv, "versions-file");
  const upstream = pkgFile
    ? JSON.parse(readFileSync(pkgFile, "utf8"))
    : fetchUpstreamPackage(target);
  const versions = versionsFile ? readVersionsFile(versionsFile) : await fetchPublishedVersions();
  const result = decideGate({ target, upstream, versions, node: process.versions.node });
  if (argv.includes("--json")) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`release gate: ${result.verdict} — ${result.reason}`);
  }
  for (const warning of result.warnings) console.error(`release gate warning: ${warning}`);
  if (result.verdict === "hold" && !argv.includes("--no-fail")) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
