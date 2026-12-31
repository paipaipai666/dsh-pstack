# 验证与证据

这份文件回答一个问题：一个自动任务凭什么说「做完了」。没有可复现的命令和输出，就没有完成，只有一句声明。

## 证据最小单位

每条证据必须包含：

1. 完整命令（可复制重跑）；
2. 退出码；
3. 关键输出（失败时的完整错误尾部；成功时的摘要行）。

「tests pass」「门禁绿了」这类结论不算证据。PR 正文的验证段落由 worker 自动写入记录的退出码与输出，agent 不要手写替代。

## VPS 上跑什么

按顺序，前一条不过就不必往下：

```bash
node scripts/release-gate.mjs --target v0.6.0-rc.2
pnpm install --frozen-lockfile
pnpm run vps:check
pnpm run smoke:install
```

- `vps:check` 是 2C2G 小机器上的权威门禁：fmt、typecheck、build、test、runtime 编译测试、生成树检查、审计锁、兼容表、技能锁哈希、注释门禁、DSH pin 一致性、DSH API surface。**不要在 VPS 上跑 `vp check`**：oxlint 在该配置下会崩，完整的 lint 由 GitHub Actions 跑。
- `smoke:install` 在临时 `DSH_HOME` 里安装打包产物并 `--dump-config`，证明用户装得到、装得上。
- 上游 release 的同步还要额外证明：`docs/fork/upstream-base.json` 已更新，`node scripts/check-dsh-pins.mjs` 通过。

## VPS 上验不了什么

| 能力 | 原因 | 谁验 |
|---|---|---|
| Electron / Desktop 界面 | VPS 没有桌面运行时 | 人，在 merge 前 |
| 真实模型会话的交互 | 需要模型凭证，且会烧额度 | 人在 Windows 机器上按需 |

所以 release PR 的正文必须留一段「merge 前请在 Windows 上跑」，列出：

```bash
pnpm run test:desktop
vp run ui:auto-preset -- '<token URL>'
```

跑不了就写「未验证」并说明原因；不要用「应该没问题」代替。

## 失败怎么处理

- 门禁失败：worker 把失败输出交回 agent 修复，最多三轮。
- 三轮仍失败：任务停下并标记 `needs-human`，附失败命令与输出；不无限重试、不降低门禁。
- agent 判断目标本身不可执行（例如 gate 判 hold）：写 `.dsh-decision.json` 说明原因，任务停下等回复，不产生半成品分支。

## 本轮记录（2026-12-31，0.8.0）

DSH 基线 `0.3.0-rc.3` → `0.4.0-rc.2`（npm `next`/`latest` 通道，breaking）。环境：Windows 11，工作目录 `.tmp/maintenance-20261231`，Node `24.22.3`，pnpm `12.15.0`；本地验证命令把 `TEMP`/`TMP` 指向仓库 `.tmp`。

| 命令 | 退出码 | 关键输出 |
|---|---|---|
| `pnpm install --frozen-lockfile --ignore-scripts` | 0 | `Lockfile is up to date, resolution step is skipped`；`Done in 1m 12.1s using pnpm v12.15.0` |
| `.\node_modules\.bin\vp.cmd run vps:check` | 0 | typecheck、build、`Test Files 49 passed (49)` / `Tests 408 passed (408)`、runtime `tests 79` / `pass 69` / `skip 10`；`pstack is up to date.`；`LOCK OK 67 项，全部沿用。`；`217 条引用全部成立。`；`SHIPPED OK 技能目录无残留 Cursor 词汇。`；`Compatibility tables current for dsh-0.4.0-rc.2+port-v1 (0.8.0).`；`dsh pins: catalog, audit baseline, and engine floor agree`；`dsh api surface: 23 package(s) still export what we use` |
| `.\node_modules\.bin\vp.cmd check` | 0 | `pass: All 216 files are correctly formatted`；`Found 0 errors and 8 warnings in 183 files` |
| `node scripts/preset-drift.mjs --fetch` | 0 | `source: @deepseek-ai/dsh-web-app@0.4.0-rc.2 (registry)`；`standard: matches dsh-0.4.0-rc.2`；`cordis: matches dsh-0.4.0-rc.2` |
| `node scripts/check-dsh-upstream.mjs --json --no-fail` | 0 | `current: 0.4.0-rc.2`，`up_to_date: true` |
| `pnpm pack --ignore-scripts --pack-destination ..\artifact-maintenance` | 0 | 生成 `paipaipai666-dsh-pstack-0.8.0.tgz`（3,895,572 字节） |

未在本机验证：`smoke:install` 需要真实 `@deepseek-ai/dsh@0.4.0-rc.2` CLI，本机已安装 Desktop 运行时为 `0.3.0-rc.2`，且本地 pnpm 解析 0.4.0-rc.2 时返回旧版元数据；`test:desktop` 与 `ui:auto-preset` 需要 Electron/Desktop 界面与模型会话，未在本次运行。CI 的 Install smoke 会在 Linux 上用 catalog 的 `0.4.0-rc.2` 重新验证打包产物。

## 本轮记录（2026-12-17，0.7.1）

DSH 基线 `0.3.0-rc.2` → `0.3.0-rc.3`（npm `next` 通道，patch）。环境：Linux，Node `24.22.3`，pnpm `12.15.0`。下表命令在工作树（改动未提交，`HEAD` 与 `origin/fork/main` 相同）上执行；只对比 `base..HEAD` 的命令单独标注。

| 命令 | 退出码 | 关键输出 |
|---|---|---|
| `node scripts/check-dsh-pins.mjs` | 0 | `dsh pins: catalog, audit baseline, and engine floor agree` |
| `pnpm install --ignore-scripts` | 0 | `Done in 17.6s using pnpm v12.15.0`；`pnpm-lock.yaml` 的 `0.3.0-rc.2` 条目换成 `0.3.0-rc.3`，`@deepseek-ai/cordis-plugin-include`/`plugin-group` 随 rc.3 依赖解析到 1.2.1 |
| `pnpm exec vp run typecheck` | 0 | `tsc --noEmit -p tsconfig.json` 无错误 |
| `pnpm run dsh:surface` | 0 | `dsh api surface: wrote 21 package(s) to docs/fork/dsh-api-surface.json`（21 个包版本 `0.3.0-rc.2` → `0.3.0-rc.3`，含 5 个 `/client` 子路径记录，`Service`、`JobRegistry`、`TypertRemoteService`、`PresetDefinition` 等此前漏记的导出也进入快照；`--write` 按 2 空格排整个文件，提交前用 `vp fmt` 还原成基线的紧凑写法） |
| `node scripts/dsh-api-surface.mjs --check` | 0 | `dsh api surface: 21 package(s) still export what we use` |
| `git diff --name-only origin/fork/main` | 0 | 20 个文件：`package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`docs/fork/dsh-api-surface.json`、`port/audit.lock.json`、`port/audit.md`、`tests/doctor.test.ts`、`tests/dsh-api-surface.test.ts`、`scripts/dsh-api-surface.mjs`、`CHANGELOG.md`、`README.md`、`README.zh.md`、`FORK.md`、`docs/fork/{AUDIT,BACKLOG,COMPATIBILITY,REVIEW,STATUS,VERIFY}.md`、`docs/automations.md` |
| `GIT_FILES="$(git diff --name-only origin/fork/main)" node scripts/check-breaking.mjs` | 0 | `## 破坏面清单命中（8 项）`：`runtime-vs-generated`、`dsh-api-surface`、`dsh-version-pins`、`upstream-source-digest`、`risk-policy-touch`、`release-pipeline`、`compat-table`、`comment-gate` |
| `pnpm exec vpx port/release-compatibility.ts` | 0 | `Added compatibility row for dsh-0.3.0-rc.3+port-v1: `0.7.1`.` |
| `node scripts/check-version-bump.mjs origin/fork/main` | 0 | `version bump OK: 0.7.0 -> 0.7.1` |
| `pnpm exec vp fmt --check` | 0 | `All matched files use the correct format.` |
| `pnpm run vps:check` | 0 | fmt、typecheck、build、test（49 文件 407 例）、`test:runtime`（79 例，78 过、1 跳过）、`runtime:check`、`generate:check`、`--check-lock`（67 项沿用）、`--check port/audit.md`（217 条成立）、`--check-shipped`、`compatibility:check`、`skills-lock --check`、`check-dsh-pins`、`dsh-api-surface --check` 全通过；其中注释门禁在 `vps:check` 内不带 `--base`，打印 `comment gate: skipped (set BASE_SHA or pass --base)` |
| `node scripts/check-comments.mjs --base origin/fork/main` | 0 | `comment gate: no new prose comments` |
| `node scripts/preset-drift.mjs --fetch` | 0 | `source: @deepseek-ai/dsh-web-app@0.3.0-rc.1 (registry)`；`standard: matches dsh-0.3.0-rc.1`；`cordis: matches dsh-0.3.0-rc.1`（该命令仍只读 `tests/fixtures/` 下最新的 fixture，仍是 `dsh-0.3.0-rc.1`；rc.2→rc.3 两个预设逐字节相同） |

补充：逐文件比对 rc.2 与 rc.3 的 tarball，只有 `dsh-working-directory` 一条文档注释（`.d.ts` 与源码）、`dsh-tools`/`dsh-working-directory` 的 README、`dsh-agent-preset` 随附的 `dsh-doc` reference 与 `dsh-api-remotes` 的生成 schema 变化；没有导出的符号被删除或改形状。`tests/doctor.test.ts` 的期望同步到 `0.3.0-rc.3`。`test:desktop` 与真实模型会话未在 VPS 上验证，按上方说明在 Windows 上执行。

补充（复审修正）：`pnpm-workspace.yaml` 的 `runtime` catalog 与 `minimumReleaseAgeExclude` 同步到 rc.3 实际解析到的 `cordis-plugin-loader@1.2.1`、`schemastery@3.20.1`、`cordis-plugin-group@1.2.1`、`cordis-plugin-include@1.2.1`；`@deepseek-ai/cosmokit` 在锁文件中同时有 `1.10.0`（`@deepseek-ai/cordis@4.2.0` 依赖）和 `1.10.1`（rc.3 插件依赖），`minimumReleaseAgeExclude` 两条都保留。`scripts/dsh-api-surface.mjs` 补上 `abstract class` 与 `export { type X }` 的识别并重写 `docs/fork/dsh-api-surface.json`，`Service`、`JobRegistry`、`TypertRemoteService`、`PresetDefinition` 等此前漏记的导出现在进入快照，`--check` 仍通过。

补充（复审修正 2）：`scripts/dsh-api-surface.mjs` 的 `resolveTypesEntry` 现在按 `exports` 的 `./<subpath>` `types` 条件解析子路径类型入口（此前只读根 `types`，漏掉 `@deepseek-ai/dsh-api-remotes/client` 等 5 个子路径）；重写快照为 21 个包，`node scripts/dsh-api-surface.mjs --check` 输出 `dsh api surface: 21 package(s) still export what we use`。

## 本轮记录（2026-12-14，0.7.0）

DSH 基线 `0.3.0-rc.1` → `0.3.0-rc.2`（npm `next` 通道，patch）。环境：Linux，Node `24.22.3`，pnpm `12.15.0`。下表命令在工作树（改动未提交，`HEAD` 与 `origin/fork/main` 相同）上执行；只对比 `base..HEAD` 的命令单独标注。

| 命令 | 退出码 | 关键输出 |
|---|---|---|
| `node scripts/check-dsh-pins.mjs` | 0 | `dsh pins: catalog, audit baseline, and engine floor agree` |
| `pnpm install --ignore-scripts` | 0 | `Already up to date`；`package.json` 的 22 个 `@deepseek-ai/dsh-*` 依赖都对应 catalog 的 `0.3.0-rc.2`，`pnpm-lock.yaml` 的 `0.3.0-rc.1` 条目全部换成 `0.3.0-rc.2` |
| `pnpm exec vp run typecheck` | 0 | `tsc --noEmit -p tsconfig.json` 无错误 |
| `pnpm run dsh:surface` | 0 | `dsh api surface: wrote 16 package(s) to docs/fork/dsh-api-surface.json`（`--write` 按 2 空格重排整个文件，重跑会多出纯格式 diff；提交的版本沿用基线的紧凑数组写法） |
| `node scripts/check-breaking.mjs --base origin/fork/main` | 0 | `breaking surface: no changed files given (set GIT_FILES or --base)`（该脚本对比 `base..HEAD`，本树 `HEAD` 与基线相同，没有提交） |
| `GIT_FILES="$(git diff --name-only origin/fork/main)" node scripts/check-breaking.mjs` | 0 | `## 破坏面清单命中（8 项）`（19 个工作树改动文件）：`runtime-vs-generated`、`dsh-api-surface`、`dsh-version-pins`、`upstream-source-digest`、`risk-policy-touch`、`release-pipeline`、`compat-table`、`comment-gate` |
| `pnpm exec vpx port/release-compatibility.ts` | 0 | `Added compatibility row for dsh-0.3.0-rc.2+port-v1: `0.7.0`.` |
| `node scripts/check-version-bump.mjs origin/fork/main` | 0 | `version bump OK: 0.6.0 -> 0.7.0` |
| `pnpm exec vp fmt --check` | 0 | `All matched files use the correct format.` |
| `pnpm exec vp run build` | 0 | build 通过 |
| `pnpm exec vp test` | 0 | `Test Files 49 passed (49)`；`Tests 404 passed (404)` |
| `pnpm exec vp run test:runtime` | 0 | `tests 79`；`pass 78`；`fail 0`；`skipped 1` |
| `pnpm exec vp run runtime:check` | 0 | `runtime-overrides: all generated production scripts have runtime sources (3 skills)` |
| `pnpm exec vp run generate:check` | 0 | `pstack is up to date.` |
| `vpx port/scan.mjs --check-lock` | 0 | `LOCK OK 67 项，全部沿用。` |
| `vpx port/scan.mjs --check port/audit.md` | 0 | `217 条引用全部成立。`（按审计门禁统计的 217 条 `使用位置` 引用复核，与基线同数） |
| `vpx port/scan.mjs --check-shipped` | 0 | `SHIPPED OK 技能目录无残留 Cursor 词汇。` |
| `pnpm exec vp run compatibility:check` | 0 | `Compatibility tables current for dsh-0.3.0-rc.2+port-v1 (0.7.0).` |
| `node scripts/skills-lock.mjs --check` | 0 | `skills-lock: every computedHash matches its synced skill folder` |
| `node scripts/dsh-api-surface.mjs --check` | 0 | `dsh api surface: 16 package(s) still export what we use` |
| `pnpm run vps:check` | 0 | 上面各行都通过；其中注释门禁在 `vps:check` 内不带 `--base`，打印 `comment gate: skipped (set BASE_SHA or pass --base)` |
| `node scripts/check-comments.mjs --base origin/fork/main` | 0 | `comment gate: no new prose comments`（对比 `base..HEAD`，本树 `HEAD` 与基线相同，未读工作树；工作树里受门禁约束的源码只有 `tests/doctor.test.ts` 新增 6 行、无新增注释，按同一规则复核无发现） |
| `node scripts/preset-drift.mjs --fetch` | 0 | `source: @deepseek-ai/dsh-web-app@0.3.0-rc.1 (registry)`；`standard: matches dsh-0.3.0-rc.1`；`cordis: matches dsh-0.3.0-rc.1`（该命令只读 `tests/fixtures/` 下最新的 fixture，仍是 `dsh-0.3.0-rc.1`，验证的是 rc.1） |

补充：直接比对 `dsh-web-app@0.3.0-rc.1` 与 `0.3.0-rc.2` 的 tarball，`presets/standard.patch.yml` 与 `presets/cordis.patch.yml` 字节相同，所以 `cordis.patch.yml` 与 `tests/fixtures/dsh-0.3.0-rc.1` 夹具不需要换。`docs/fork/COMPATIBILITY.md`、`docs/fork/REVIEW.md`、`docs/fork/BACKLOG.md`、`docs/automations.md` 等只改说明文字的文档没有被任何门禁脚本读取（`grep -rn` 在 `scripts/`、`.github/`、`port/scan.mjs` 没有命中），这些改动只有本页的记录可作证据。`test:desktop` 与真实模型会话未在 VPS 上验证，按上方说明在 Windows 上执行。

## 本轮记录（2026-12-13，0.6.0）

环境：Windows 11，项目 `devEngines` 下载的 Node `24.22.3`，pnpm `12.15.0`。Windows 上 `tsgo` 写系统临时目录会被拒绝，因此 `vps:check` 与打包命令带 `TEMP=.tmp`、`TMP=.tmp`；这不改仓库配置。

| 命令 | 退出码 | 关键输出 |
|---|---|---|
| `TEMP=.tmp TMP=.tmp pnpm run vps:check` | 0 | `vp fmt --check` 无改动；`vp run typecheck` 通过；`vp test` 48 文件 405 例通过；`test:runtime` 79 例（69 通过、10 跳过）；`pstack is up to date`；`LOCK OK 67 项，全部沿用`；`217 条引用全部成立`；`SHIPPED OK`；`Compatibility tables current for dsh-0.3.0-rc.1+port-v1 (0.6.0)`；`skills-lock` 全部匹配；`dsh pins: ... agree`；`dsh api surface: 16 package(s) still export what we use` |
| `node scripts/preset-drift.mjs --fetch` | 0 | `standard: matches dsh-0.3.0-rc.1`、`cordis: matches dsh-0.3.0-rc.1` |
| `pnpm exec node scripts/release-gate.mjs --target v0.6.0-rc.3 --json --no-fail` | 0 | `verdict: run`，`dsh: 0.3.0-rc.1`，`warnings: []` |
| `pnpm exec node scripts/check-dsh-upstream.mjs --json --no-fail` | 0 | `current: 0.3.0-rc.1`，`up_to_date: true` |
| `node scripts/check-upstream.mjs --no-fail` | 0 | `current: 0.15.51`，`latest: 0.15.51`，`up_to_date: true` |
| `DSH_CLI=<dsh 0.3.0-rc.1> node scripts/smoke-install.mjs artifacts/paipaipai666-dsh-pstack-0.6.0.tgz` | 0 | `smoke-install OK`，隔离 `DSH_HOME` 的 `--dump-config` 列出 bundle 与五个 preset 行 |
| `node scripts/release-sync-issue.mjs --dry-run` | 0 | `disabled: true`，列出已有的 `#19`；加 `--dry-run` 之外的实跑关闭 `#19` 并打印 `release sync: disabled` |
| Release `49069790934`（push `457e712`） | 0 | `Resolve npm dist-tag` 为 `latest`；`✅ Published package @paipaipai666/dsh-pstack@0.6.0`；生成 GitHub release `v0.6.0` |
| `npm view @paipaipai666/dsh-pstack version dist-tags --json` | 0 | `latest: 0.6.0`；`@…@0.6.0` 的 tarball 可解析 |

未在本机验证：Electron / Desktop 界面与真实模型会话（见上表）。合并前按仓库要求在 Windows 上补跑 `test:desktop` 与 `ui:auto-preset`。

> 下面两节是 2026-12-13 白天的实现记录。当天晚些时候风险模型和 DSH review 已迁到 `issue-autosync`；保留这些命令和结果作为历史证据，当前入口见文末。

## 历史记录（2026-12-13，DSH patch/minor 自动审查）

| 命令 | 退出码 | 关键输出 |
|---|---|---|
| `TEMP=.tmp TMP=.tmp pnpm run vps:check` | 0 | typecheck、build、测试、runtime、generate、lock、shipped、compatibility、skills-lock、dsh pins、API surface 全过；`dsh pins: catalog, audit baseline, and engine floor agree` |
| `TEMP=.tmp TMP=.tmp pnpm exec vp check` | 0 | `Found 0 errors and 7 warnings in 187 files` |
| `node scripts/dsh-review.mjs --classify`（DSH 元数据 / 非 DSH） | 0 | `dsh=true` / `dsh=false` |
| PR #37（临时） | 0 | `DSH review` pass 5s、`Gate surface` pass、`Check (Linux)` pass、`Check (Windows smoke)` pass；PR 已关闭 |
| ruleset `27968635` | 0 | required checks 更新为 `Check (Linux)`、`Gate surface`、`DSH review` |
| `go test ./...`（`D:\code\dsh\issue-autosync`） | 0 | 322 passed in 26 packages |
| VPS worker | 0 | `issue-autosync 0.7.0`，sha256 `376998...`；`max_risk: minor`；`issue-autosync-serve` active，health `ok` |

DSH 分支的完整 workflow 还没有在真实版本升级 PR 上跑过；`dsh-review` 的纯逻辑由 `tests/dsh-review.test.ts` 覆盖，`check-dsh-pins` 和 `dsh-api-surface --check` 是独立门禁。下一次真实 DSH 升级会作为第一次端到端验证。

### 变更范围风险模型

| 命令 | 退出码 | 关键输出 |
|---|---|---|
| `pnpm exec vp test run tests/change-risk.test.ts tests/dsh-review.test.ts tests/gate-surface.test.ts` | 0 | 39 例通过 |
| 临时 worktree 的 `dsh-review`（fake 0.3.0-rc.2，仅版本文件） | 0 | `patch DSH bump passed the dedicated review` |
| 临时 worktree 加一个 `src/doctor.ts` 改动 | 0 | `yellow/deep: source changed` |
| 再加一个 `scripts/check-comments.mjs` 改动 | 1 | `protected paths: scripts/check-comments.mjs` |
| 同一 red PR 加 `PR_LABELS=gate-approved` | 0 | `protected paths: ... (gate-approved)` |
| `pnpm run vps:check` | 0 | 全部门禁通过 |
| `pnpm exec vp check` | 0 | 0 errors，8 warnings |

历史 `auto/pstack-*` 数据（11 个 PR，全部是 patch）：7 Green、2 Yellow（#8、#23）、2 Red（#6、#10）。#23 是 11,283 行 vendored 代码、85 个文件，版本仍是 patch；#26 是 133 行 vendored、2 个文件，版本也是 patch。版本号无法区分这两者，新模型可以。DSH `0.2.2-rc.5 → 0.3.0-rc.1` 样本去掉同提交的 gate/pull 变更后为 45 行手写、2 个 `src/` 文件、26 个导出删除、preset 变化，判为 Yellow deep。

## 当前（2026-12-13，迁移到 issue-autosync）

| 命令 | 退出码 | 关键输出 |
|---|---|---|
| `go test ./...`（`D:\code\dsh\issue-autosync`） | 0 | 337 passed in 27 packages；含历史 pstack 样本、DSH manifest/workspace/API 漂移、gate 豁免、label 变化后重发 check |
| `pnpm exec vp test run tests/dsh-invariants.test.ts` | 0 | 6 例通过（manifest/workspace/API 信号） |
| `pnpm run vps:check` | 0 | 删除项目内风险脚本/工作流后仍全过 |
| `pnpm exec vp check` | 0 | 0 errors，7 warnings |
| worker 部署 | 0 | `issue-autosync 0.7.0`，sha256 `248c653b...`；`issue-autosync-serve` active，health `ok` |
| `POST /repos/.../check-runs`（worker token） | 403 | token 没有 `checks:write`；改用 `repository_dispatch` |
| `POST /repos/.../dispatches`（worker token） | 204 | dispatch 权限可用；`.github/workflows/issue-autosync-check.yml` 用 Actions token 创建 check |

当前拆分：通用引擎在 `issue-autosync/internal/risk`；dsh-pstack 只保留 `.github/risk-policy.json`、`scripts/dsh-invariants.mjs` 和已有信号命令（`check-dsh-pins`、`check-breaking`）。

dsh-pstack 和 `issue-autosync` 均已 push（后者到 `b612157`），VPS 二进制已部署 `248c653b...`。`issue-autosync-check.yml` 随 dsh-pstack push 生效，首次真实 smoke 见下。

### Worker 发布 check 的 smoke（PR #38）

| 检查 | 结果 |
|---|---|
| `Gate surface` | pass（worker dispatch -> `issue-autosync check` -> Actions token） |
| `DSH review` | pass，summary `lane: green/light`；`pins` 和 `invariants` 信号通过 |
| `issue-autosync check` workflow | success（3 次 dispatch） |
| `Check (Linux)` / `Check (Windows smoke)` / `Install smoke (Linux)` | pass |
| `Version bump (auto PRs)` | fail（smoke 分支故意不 bump 版本；非 required check） |

第一次 `DSH review` 失败暴露了 `dsh-invariants` 的误报：未变化的非 DSH `devDependencies`/`engines` 被当成变更。修复为“只比较实际变化的字段”，提交 `9677686`；rebase smoke 分支后重跑，`DSH review` 变 `green/light`，PR #38 已关闭并删除分支。

历史数据仍见上一节：11 个 auto PR 全部 patch，但新模型分为 7 Green、2 Yellow、2 Red。
