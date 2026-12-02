import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

const posixOnly = process.platform === "win32" ? test.skip : test;

const shippedScripts = join(
  import.meta.dirname,
  "..",
  "..",
  "..",
  "..",
  "dist",
  "pstack",
  "skills",
  "statechart",
  "scripts",
);
const shippedEntry = join(shippedScripts, "statechart.mjs");
const facts = join(import.meta.dirname, "lean", "fixtures", "WithSorry.facts.json");

function fakeLean(root: string): void {
  const bin = join(root, "bin");
  mkdirSync(bin, { recursive: true });
  const lean = join(bin, "lean");
  writeFileSync(
    lean,
    `#!${process.execPath}
import fs from "node:fs";
const args = process.argv.slice(2);
if (args[0] === "--version") {
  process.stdout.write("Lean (version 4.34.1, commit 1111111111, Release)\\n");
  process.exit(0);
}
const [, extractor, setup, out, file] = args;
fs.writeFileSync(process.env.FAKE_LEAN_LOG, JSON.stringify({
  args,
  cwd: process.cwd(),
  extractor,
  extractorExists: fs.existsSync(extractor),
  sourceExists: fs.existsSync(file),
  source: fs.readFileSync(file, "utf8"),
  setup: JSON.parse(fs.readFileSync(setup, "utf8")),
  hosted: process.env.STATECHART_HOSTED_EXTRACTOR,
}));
fs.writeFileSync(out, JSON.stringify(JSON.parse(fs.readFileSync(process.env.FAKE_LEAN_FACTS, "utf8"))) + "\\n");
`,
  );
  chmodSync(lean, 0o755);
  const lake = join(bin, "lake");
  writeFileSync(lake, "");
  chmodSync(lake, 0o755);
}

function runLean(file: string, out: string, env: NodeJS.ProcessEnv) {
  const childEnv = { ...process.env, ...env };
  delete childEnv.STATECHART_LEAN_REPLAY;
  return spawnSync(process.execPath, [shippedEntry, file, "main", "--out", out], {
    encoding: "utf8",
    env: childEnv,
  });
}

test("the shipped Lean module resolves its extractor beside itself", async () => {
  // The shipped module only exists after the build, so its path is runtime-selected.
  const module = (await import(
    pathToFileURL(join(shippedScripts, "lean", "run.mjs")).href
  )) as { extractorPath: () => string };
  assert.equal(existsSync(module.extractorPath()), true);
});

posixOnly("the hosted extractor writes setup.json, copies the source, and pins the toolchain", () => {
  const root = mkdtempSync(join(tmpdir(), "statechart-hosted-"));
  try {
    const caseDir = join(root, "case");
    mkdirSync(caseDir);
    const source = "theorem main : n + 1 > 0 := by\n  sorry\n";
    writeFileSync(join(caseDir, "Fixture.lean"), source);
    writeFileSync(join(caseDir, "lean-toolchain"), "leanprover/lean4:v4.34.1\n");
    const log = join(root, "lean.json");
    fakeLean(root);
    const out = join(root, "out");
    const result = runLean(join(caseDir, "Fixture.lean"), out, {
      LEAN_SYSROOT: root,
      FAKE_LEAN_LOG: log,
      FAKE_LEAN_FACTS: facts,
    });
    assert.equal(result.status, 1, result.stderr);
    const record = JSON.parse(readFileSync(log, "utf8")) as {
      args: string[];
      cwd: string;
      extractor: string;
      extractorExists: boolean;
      sourceExists: boolean;
      source: string;
      setup: { name: string; isModule: boolean };
      hosted: string;
    };
    assert.equal(record.args[0], "--run");
    assert.equal(record.extractor, join(shippedScripts, "lean", "Extract.lean"));
    assert.equal(record.extractorExists, true);
    assert.equal(record.setup.name, "Fixture");
    assert.equal(record.setup.isModule, false);
    assert.equal(record.args[4], "Fixture.lean");
    assert.equal(record.args[5], "main");
    assert.equal(record.sourceExists, true);
    assert.equal(record.source, source);
    assert.equal(record.cwd, dirname(record.args[2]));
    assert.equal(record.hosted, "1");
    assert.deepEqual(readdirSync(out).sort(), ["facts.json", "lemmas.mmd", "proof.mmd", "report.md"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

posixOnly("the hosted extractor honours the file's lean-toolchain instead of falling back", () => {
  const root = mkdtempSync(join(tmpdir(), "statechart-hosted-pin-"));
  try {
    const caseDir = join(root, "case");
    mkdirSync(caseDir);
    writeFileSync(join(caseDir, "Fixture.lean"), "theorem main : n + 1 > 0 := by\n  sorry\n");
    writeFileSync(join(caseDir, "lean-toolchain"), "leanprover/lean4:v4.35.0\n");
    fakeLean(root);
    const out = join(root, "out");
    const result = runLean(join(caseDir, "Fixture.lean"), out, {
      LEAN_SYSROOT: root,
      FAKE_LEAN_LOG: join(root, "lean.json"),
      FAKE_LEAN_FACTS: facts,
    });
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /Unsupported Lean toolchain v4\.35\.0/u);
    assert.equal(existsSync(out), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});