#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const LOCKS = [
  { file: join(ROOT, "skills-lock.json"), dir: join(ROOT, ".agents", "skills") },
  {
    file: join(ROOT, "skills", "skills-lock.json"),
    dir: join(ROOT, "skills", ".agents", "skills"),
  },
];

const TEXT_EXTENSIONS = [
  ".md",
  ".txt",
  ".json",
  ".mjs",
  ".cjs",
  ".js",
  ".ts",
  ".sh",
  ".bash",
  ".yml",
  ".yaml",
  ".toml",
];

function canonical(path, content) {
  const text =
    TEXT_EXTENSIONS.some((extension) => path.toLowerCase().endsWith(extension)) ||
    content.subarray(0, 2).toString("utf8") === "#!";
  return text ? Buffer.from(content.toString("utf8").replace(/\r\n/g, "\n")) : content;
}

function collect(base, current, files) {
  for (const entry of readdirSync(current, { withFileTypes: true })) {
    const full = join(current, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === ".git" || entry.name === "node_modules") continue;
      collect(base, full, files);
    } else if (entry.isFile()) {
      files.push({
        path: relative(base, full).split(sep).join("/"),
        content: readFileSync(full),
      });
    }
  }
}

export function skillFolderHash(skillDir) {
  const files = [];
  collect(skillDir, skillDir, files);
  files.sort((left, right) => left.path.localeCompare(right.path));
  const hash = createHash("sha256");
  for (const file of files) {
    hash.update(file.path);
    hash.update(canonical(file.path, file.content));
  }
  return hash.digest("hex");
}

export function lockMismatches() {
  const mismatches = [];
  for (const lock of LOCKS) {
    const data = JSON.parse(readFileSync(lock.file, "utf8"));
    for (const [name, entry] of Object.entries(data.skills)) {
      const dir = join(lock.dir, name);
      const actual = existsSync(dir) ? skillFolderHash(dir) : undefined;
      if (!actual || actual !== entry.computedHash) {
        mismatches.push({
          file: relative(ROOT, lock.file),
          name,
          expected: entry.computedHash,
          actual,
        });
      }
    }
  }
  return mismatches;
}

function write() {
  let updated = 0;
  for (const lock of LOCKS) {
    const data = JSON.parse(readFileSync(lock.file, "utf8"));
    for (const [name, entry] of Object.entries(data.skills)) {
      const actual = skillFolderHash(join(lock.dir, name));
      if (actual !== entry.computedHash) {
        entry.computedHash = actual;
        updated += 1;
      }
    }
    writeFileSync(lock.file, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  }
  console.log(`skills-lock: wrote ${updated} computedHash value${updated === 1 ? "" : "s"}`);
}

function check() {
  const mismatches = lockMismatches();
  if (mismatches.length === 0) {
    console.log("skills-lock: every computedHash matches its synced skill folder");
    return;
  }
  for (const mismatch of mismatches) {
    console.error(
      `${mismatch.file}: ${mismatch.name} has ${mismatch.expected}, the folder is ${mismatch.actual ?? "missing"}`,
    );
  }
  console.error("skills-lock: run `node scripts/skills-lock.mjs --write` after syncing the skills");
  process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--write")) write();
  else check();
}
