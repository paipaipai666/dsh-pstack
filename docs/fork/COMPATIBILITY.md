# Compatibility baseline

## Target

| Item | Value |
|---|---|
| Installed app | `D:\DeepSeek Harness\DeepSeek Harness.exe` |
| App / Electron | Electron `44.7.0` |
| DSH CLI | `D:\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd` |
| DSH version | `0.4.0-rc.2` |
| Bundled runtime Node | `v24.22.3` |
| Fork source | `l246804/dsh-pstack` `v0.3.1`, tracking disabled (`follow: false`) |
| Upstream pstack | `0.15.51` |

## Verified on 2026-12-31

- `@deepseek-ai/dsh` `0.4.0-rc.2` is the newest rc (`next`/`latest`). The catalog, audit
  baseline, and `engines.dsh` all name `0.4.0-rc.2`; CI derives its install version from the
  catalog via `scripts/dsh-version.mjs`. This is a breaking bump: the compatibility key moves to
  `dsh-0.4.0-rc.2+port-v1`, `engines.dsh` moves to `>=0.4.0-rc.2`, and the audit baseline is
  `dsh-0.4.0-rc.2@pstack-aa9d1dfe...` with a `breaking` transition.
- Upgrade guides from `v0.3.0-rc.3` through `v0.4.0-alpha.3` were checked: the root presets gain
  `progress-updates` and a top-level `tool-subagent-control`, the `delegation` group and
  `workflow-ptc`/`tool-workflow` rows are gone; Client associated service keys use
  `remote:<namespace>`; `shell.overlay` is now declared by `dsh-client-ui-layout`; and
  `MessageSourceMap` module augmentation moves to `@deepseek-ai/dsh-llm/types`.
- CUA is a built-in plugin setting and the Ralph bundle is removed. `OPT-04` and `OPT-09` were
  removed from the optional-plugin catalogue, recommendation page, locales, README,
  `port/dsh.md`, and `docs/fork/AUDIT.md`; CAP-041 `/loop` is now a direct mapping using
  `create_goal`, `schedule_create`, and background tasks.
- Runtime dependencies follow the 0.4.0 line: `@deepseek-ai/cordis` `~4.3.0`,
  `@deepseek-ai/cordis-plugin-loader` `~1.3.0`, `@deepseek-ai/schemastery` `~3.21.0`, React 19,
  and Vite+ `1.12.0`. `docs/fork/dsh-api-surface.json` was rewritten for `0.4.0-rc.2`;
  `node scripts/dsh-api-surface.mjs --check` passes and removed exports are not imported.
- `presets/standard.patch.yml` and `presets/cordis.patch.yml` from `@deepseek-ai/dsh-web-app`
  `0.4.0-rc.2` are vendored under `tests/fixtures/dsh-0.4.0-rc.2`; `node scripts/preset-drift.mjs
  --fetch` matches both, and `tests/preset-parity.test.ts` compares the root presets against the
  new fixture.
- The upstream pstack source is unchanged (`0.15.51`, commit `aa9d1dfe...`); all 67
  `sourceDigest`s and 217 audit references still hold.

## Verified on 2026-12-17

- `@deepseek-ai/dsh` `0.3.0-rc.3` is the newest rc (`next`). The catalog, audit baseline, and
  `engines.dsh` all name `0.3.0-rc.3`; CI derives its install version from the catalog via
  `scripts/dsh-version.mjs`. This is a patch bump with no host contract change.
- A manual file-by-file comparison of the rc.2 and rc.3 tarballs of the 24 `@deepseek-ai/*`
  packages this plugin imports found comments and README text in `dsh-working-directory` and
  `dsh-tools`, the bundled `dsh-doc` reference, and the generated remote schema in
  `dsh-api-remotes`; the `dsh-working-directory` doc comment is the only `.d.ts` change, and
  it touches no exported signature. `node scripts/dsh-api-surface.mjs --check` only confirms
  the rewritten snapshot matches the current exports; it does not compare tarball signatures.
- `presets/standard.patch.yml` and `presets/cordis.patch.yml` are byte-identical between rc.2 and
  rc.3, so `cordis.patch.yml` and the rc.1 preset fixture stay unchanged.
- The compatibility key moves to `dsh-0.3.0-rc.3+port-v1` and `engines.dsh` moves to
  `>=0.3.0-rc.3`. The audit baseline is `dsh-0.3.0-rc.3@pstack-aa9d1dfe...` with a `normal`
  transition: the upstream pstack source is unchanged, so all 67 `sourceDigest`s and all 217
  references stay as they were.

## Verified on 2026-12-14

- `@deepseek-ai/dsh` `0.3.0-rc.2` is the newest rc (`next`). The catalog, audit baseline, and
  `engines.dsh` all name `0.3.0-rc.2`; CI derives its install version from the catalog via
  `scripts/dsh-version.mjs`. This is a patch bump with no host contract change.
- Comparing the rc.1 and rc.2 tarballs of the 24 `@deepseek-ai/*` packages this plugin imports:
  the only declaration changes are three additive client types in `dsh-client-ui-plugin-manager`
  (`openItem`, the `plugins.item.control` slot, and that slot in `PluginManagerPageProps`) and a
  comment path in `dsh-tools`' `contracts.d.ts`. No symbol this plugin imports was removed or
  reshaped, and `node scripts/dsh-api-surface.mjs --check` passes against the rewritten snapshot.
- `presets/standard.patch.yml` and `presets/cordis.patch.yml` are byte-identical between rc.1 and
  rc.2, so `cordis.patch.yml` and the rc.1 preset fixture stay unchanged.
- The compatibility key moves to `dsh-0.3.0-rc.2+port-v1` and `engines.dsh` moves to
  `>=0.3.0-rc.2`. The audit baseline is `dsh-0.3.0-rc.2@pstack-aa9d1dfe...` with a `normal`
  transition: the upstream pstack source is unchanged, so all 67 `sourceDigest`s and all 217
  references stay as they were.

## Verified on 2026-12-13

- `@deepseek-ai/dsh` `0.3.0-rc.1` is the newest rc (`next`); `latest` is still `0.2.2-rc.5`.
  The catalog, audit baseline, and `engines.dsh` all name `0.3.0-rc.1`; CI derives its install version from the catalog via `scripts/dsh-version.mjs`.
- The only host contract this plugin uses that moved is the tool registry: `ToolRegistry`
  and `ToolsService` replaced `schemas(scope?)` with `getAll(scope?)`, returning
  `ToolDefinition[]`. `src/host-contract.ts` and `src/doctor.ts` were migrated; every other
  symbol this plugin imports is still exported (`node scripts/dsh-api-surface.mjs --check`).
- The host's `engines.node` is `^24.22.3 || >=26.13.1`. `devEngines.runtime`, `engines.node`,
  CI, release, and both sync workflows pin Node `24.22.3`.
- The runtime uplift carries `@deepseek-ai/cordis` 4.2.0, `cordis-plugin-loader` 1.2.0, and
  `schemastery` 3.20.0.
- `presets/standard.patch.yml` drops `tool-fs`'s `applyPatch`, renames `tool-office` to
  `tool-document`, and adds `tool-cordis`. `presets/cordis.patch.yml` moves `order` 4 → 5 and
  adds `tool-skill.excludedSkills: [official-plugins, personalized-pages]`. The fork presets
  mirror all of it; `node scripts/preset-drift.mjs --fetch` matches both against the
  `dsh-0.3.0-rc.1` fixture.
- `engines.dsh` moves to `>=0.3.0-rc.1` and the compatibility key moves to
  `dsh-0.3.0-rc.1+port-v1`. The audit baseline is
  `dsh-0.3.0-rc.1@pstack-aa9d1dfe...` with a `breaking` transition.

## Upstream 0.15.51 (2026-12-04)

- One commit, `feat(pstack): add /no-prose skill, eval playbook controls, and /reframe recipe
  (#1422)`. It adds `skills/no-prose/SKILL.md`, rewrites the eval playbook's blinding and
  grading steps, and adds `/no-prose` entries to the README, poteto-help, recipes, and guide 09.
  No script or flag changed.
- `port/patches/skills.md`'s eval `Find` now quotes the rewritten step 6 byte for byte, and the
  replacement carries the DSH session-search fallback. `port/generate.mjs --check` is quiet.
- `port/audit.lock.json` moves to `dsh-0.3.0-rc.1@pstack-aa9d1dfe...`. Five capabilities changed
  source: `CAP-004` (`Skill`), `CAP-023` (`claude-slug`), `CAP-030` (`.cursor/skills`),
  `CAP-031` (`.cursor/rules`), and `CAP-034` (`agent-transcripts`). Their decisions are unchanged;
  the other 67 scan rows are byte-identical.

## Verified on 2026-11-22

- `@deepseek-ai/dsh` `0.2.2-rc.5` is the newest published host; the Desktop build on this
  machine is still `0.2.2-rc.3`.
- Every `@deepseek-ai/*` package this plugin imports was compared rc.3 → rc.5. The only type
  change anywhere is `CONTENT_REFUSED` in `@deepseek-ai/dsh-llm`'s `LLM_FAILURE_CODES`;
  `dsh-api-remotes` ships a regenerated client bundle with no exported type change. No package
  pstack imports moved a signature, so rc.5 needs no migration.
- `presets/standard.patch.yml` and `presets/cordis.patch.yml` are byte-identical between rc.3
  and rc.5. They had already drifted from the rc.1 fixture: `tool-office`, a
  `skill-filesystem` `config.customSkillDirs`, and `tool-subagent-control`
  `config.interrupt: false`. The fork now mirrors all three and tests against an rc.5 fixture.
- rc.5 changes behavior rather than contracts: official DeepSeek requests carry
  `safety_check { level: high }`, and a refusal arrives as `CONTENT_REFUSED`, billed and never
  retried. `pstack_subagent` names that code instead of passing the provider message through,
  and the poteto-mode brief says not to retry the same brief.
- `engines.dsh` stays `>=0.2.2-rc.2`: nothing pstack calls is new in rc.5, so the compatibility
  key `dsh-0.2.2-rc.2+port-v1` does not move. The audit baseline does move: `port/audit.md` and
  `port/audit.lock.json` are re-stamped to `dsh-0.2.2-rc.5@pstack-0b46ec3...` as a `normal`
  transition, because the per-capability `sourceDigest`s and all 217 references are unchanged and
  only the DSH-side facts were re-verified.

## Upstream 0.15.50 (2026-11-30)

- `port/audit.lock.json` moves to `dsh-0.2.2-rc.5@pstack-eb55343a...` as a `normal` transition.
  Four capabilities changed source: `CAP-055` (`mise`), `CAP-056` (`tlc`), `CAP-063`
  (`statechart`), and `CAP-065` (`Pele`). Their decisions and recommendations are unchanged, and
  no capability was added or removed.
- The upstream release is one commit, `docs(pstack): tighten statechart skill prose (#1389)`. It
  rewrites the prose of `skills/statechart/SKILL.md` and `references/render.md` into shorter
  sentences and bumps both `plugin.json` files. No script, flag, exit code, or output file changed,
  so the `pstack_script` `statechart` id and its adapter row stay as they were.
- Three `port/patches/skills.md` anchors covered text upstream rewrote: the `Run` paragraph, the
  `Render charts with Pele` paragraph, and the Lean toolchain bullet (whose anchor used to be the
  patched text with the extra Lake bullet appended). Each `Find` now quotes the current upstream
  paragraph byte for byte and the replacements are unchanged, so `/statechart` still runs through
  `pstack_script` and still renders through `pstack_chart`.
- `port/overrides/skills/statechart/references/render.md` is unchanged. It replaces the upstream
  page whole, so the rewritten upstream preamble never reaches the generated tree. The override is
  7 lines and the upstream page is 229, because the override also drops upstream's `## Colors`
  section: the `--pele-*` CSS variables, the light and dark rules, and the one state per trust
  class. `pstack_chart` reads `classDef`/`class` from the `.mmd` and uses its own light palette, so
  the dropped section stays dropped until the tool grows a theme parameter.

## Upstream 0.15.49 (2026-11-30)

- `port/audit.lock.json` moves to `dsh-0.2.2-rc.5@pstack-4d5593ed...` as a `normal` transition.
  Five capabilities changed source: `CAP-004` (`Skill`), `CAP-055` (`mise`), `CAP-056` (`tlc`),
  `CAP-063` (`statechart`), and `CAP-065` (`Pele`). Their decisions and recommendations are
  unchanged, and no capability was added or removed.
- `/statechart` gained a Lean 4 mode: `statechart FILE.lean THEOREM [--view FILE] [--tactics]
  [--out DIR]` writes `lemmas.mmd`, `proof.mmd`, `report.md`, and `facts.json`, and exits 0/1/2.
  The TLA+ mode and its flags are unchanged, and `pstack_script`'s `statechart` id dispatches on
  the first positional argument, so no new tool id or adapter row was needed.
- Lean needs a `v4.34.1` toolchain resolved from `LEAN_SYSROOT`, `lean` and `lake` on PATH, or
  `mise` with network access. A missing or mismatched toolchain exits 2 with the reason and writes
  nothing; the TLA+ mode is unaffected, so `port/dsh.md` records the prerequisite instead of a
  fallback.
- `runtime/skills/statechart/scripts/` carries the upstream Lean command line and worker branch
  plus the 21 TypeScript modules of the pipeline; `lean/index.ts` is the only Lean import, so only
  the modules it reaches ship. `scripts/runtime-skills.mjs` lists `lean/Extract.lean` under
  `RUNTIME_DROPPED_FILES.statechart` because a compiled `.mjs` build cannot produce it, and
  `scripts/replace-runtime-scripts.mjs` copies it from the generated tree back into the shipped
  `scripts/lean/` after the replace, so an installed package keeps the extractor beside
  `run.mjs`. The compiled entry resolves it with `import.meta.dirname`, and the generated and
  shipped trees both keep it beside `run`; `tests/runtime-shipping.test.ts` asserts the file is
  present after a build, and `hosted-extract.test.ts` imports the shipped `run.mjs` and checks
  the resolved path on every platform.
- The entry sets `STATECHART_HOSTED_EXTRACTOR=1`, and that path copies the Lean file into a scratch
  folder, writes the `setup.json` a bare setup needs, pins the toolchain from the file's nearest
  `lean-toolchain`, and runs `lean --run <scripts>/lean/Extract.lean`. A file with `import` lines
  has no search path outside a Lake package, so this path reports that and exits 2 instead of
  running `lake setup-file` against the host repository. `hosted-extract.test.ts` drives the
  shipped entry with a fake `lean` that records argv, cwd, and env, so the setup file, copied
  source, and pinned toolchain are checked without installing Lean. `test:runtime`, which
  `vps:check` and CI run, covers the replay case; its `LEAN_SYSROOT`/PATH case runs the shipped
  entry with the real extractor on Windows and POSIX where a `v4.34.1` toolchain is installed,
  and skips otherwise.
- `pstack_chart` parses the flowcharts those backends emit: `[]`, `()`, `{{}}`, `(())`, and
  `([])` nodes inside `subgraph` blocks, with `-->` and `==>` edges and `classDef`/`class` colours.
  `tests/chart.test.ts` parses and renders all 19 Lean corpus charts.
- DSH range and compatibility key stay `>=0.2.2-rc.2` / `dsh-0.2.2-rc.2+port-v1`.

## Upstream 0.15.48 (2026-11-25)

- `port/audit.lock.json` moves to `dsh-0.2.2-rc.5@pstack-9e278fe4...` as a `normal` transition.
  Only `CAP-004` (`Skill`) changed source: upstream added the `/reframe` skill and linked it from
  `poteto-help` and guide page 2. Its decision and recommendation are unchanged.
- `/reframe` needs no adapter change. It reads the operator's files, searches, and opens the links
  it cites, so it runs on the tools `port/dsh.md` already maps. The generated tree carries it with
  the adapter line.
- DSH range and compatibility key stay `>=0.2.2-rc.2` / `dsh-0.2.2-rc.2+port-v1`.

`pnpm preset:drift` compares the vendored fixtures with the shipped presets and exits non-zero on
drift. Pass `--source=<dir>` to point at an extracted `@deepseek-ai/dsh-web-app` package; CI runs
`--fetch`, which downloads the tarball for the fixture's version from npm and checks that copy.

## Verified on 2026-11-06 (rc.1, superseded)

- `dsh --version` returns `0.2.2-rc.1`.
- A temporary `DSH_HOME` installed the published baseline `dsh-pstack@0.2.1`.
- `dsh --profile web --dump-config` showed all six `dsh-pstack` rows:
  `pstack`, `pstack-models`, `pstack-roles`, `pstack-role-catalog`, `pstack-subagent`,
  `pstack-script`, plus the two agent presets.

This proves the DSH 0.2.2-rc.1 plugin installation path and bundle layer are compatible with
the upstream package.

The fork's own `Build` and `Test` steps also pass on Linux and Windows in GitHub Actions run
[42153283637](https://github.com/paipaipai666/dsh-pstack/actions/runs/42153283637), which
includes the generated-tree check and a packaged tarball artifact.

The artifact `dsh-pstack-0.3.0-beta.1.tgz` installed into a throwaway `DSH_HOME` with
`dsh plugin --profile web add`, and `dsh --profile web --dump-config` showed all six
`dsh-pstack` rows plus the two presets.

## Version constraints

- The fork declares `engines.node >=24.22.3` and `devEngines.runtime` downloads `24.22.3`,
  matching DSH 0.3.0-rc.1's own `^24.22.3 || >=26.13.1` requirement.
- CI uses Node `24.22.3` on every job, including the Windows suite.
- `pstack_script` is smoke-tested on the same `24.22.3` runtime through `test:runtime` and the
  isolated install job.

## Repro

```powershell
$env:DSH_HOME = "D:\code\dsh\dsh-pstack\.tmp\dsh-home"
& "D:\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd" plugin --profile web add dsh-pstack@0.2.1
& "D:\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd" --profile web --dump-config
```
