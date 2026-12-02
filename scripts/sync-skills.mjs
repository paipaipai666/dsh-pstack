#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const WORKSPACE = process.argv.includes("--workspace");
const LOCK = WORKSPACE ? join(ROOT, "skills", "skills-lock.json") : join(ROOT, "skills-lock.json");
const snapshot = readFileSync(LOCK);
const bin = process.env.SKILLS_BIN ?? "skills";
const cwd = WORKSPACE ? join(ROOT, "skills") : ROOT;
const common = ["experimental_sync", "-y", "-a", "universal", "--copy"];
const commands = WORKSPACE
  ? [common]
  : [
      [...common, "--exclude", "@deepseek-ai/dsh-agent-preset"],
      ["add", "./skills/authored", "-y", "-a", "universal"],
    ];

for (const args of commands) {
  const quote = (value) => (/\s/u.test(value) ? `"${value}"` : value);
  const result =
    process.platform === "win32"
      ? spawnSync([bin, ...args].map(quote).join(" "), {
          cwd,
          env: process.env,
          stdio: "inherit",
          shell: true,
        })
      : spawnSync(bin, args, { cwd, env: process.env, stdio: "inherit" });
  if (result.status !== 0) {
    writeFileSync(LOCK, snapshot);
    console.error(`sync-skills: restored ${LOCK} after a failed sync`);
    process.exit(result.status ?? 1);
  }
}

const canonical = spawnSync(
  process.execPath,
  [join(ROOT, "scripts", "skills-lock.mjs"), "--write"],
  { cwd: ROOT, stdio: "inherit" },
);
if (canonical.status !== 0) {
  writeFileSync(LOCK, snapshot);
  console.error(`sync-skills: restored ${LOCK} after a failed lock write`);
  process.exit(canonical.status ?? 1);
}
