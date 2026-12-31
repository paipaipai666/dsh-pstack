# Changelog

## Unreleased

### Changed

- 风险模型和 `DSH review`/`Gate surface` 判定迁移到 `issue-autosync/internal/risk`；worker 读取 base branch 的 `.github/risk-policy.json`，为所有打开的 PR 发布这两个 check。dsh-pstack 删除 `scripts/change-risk.mjs`、`scripts/dsh-review.mjs`、`scripts/gate-surface.mjs` 和对应 workflow，只保留策略文件与项目信号。
- 风险策略可配置：路径分类、阈值、受保护路径、`exempt`、`signals` 都在 `.github/risk-policy.json`；项目特有信号是 `scripts/check-dsh-pins.mjs`、`scripts/dsh-invariants.mjs`、`scripts/check-breaking.mjs`，通用 lane 逻辑不再复制到每个项目。
- DSH patch/minor 的版本文件由 `exempt` 放行，`DSH review` 会跑 pin/manifest/workspace/API 漂移信号；major、受保护路径、unknown 元数据进入 red，需要 `gate-approved`。alpha/pin/不变式失败是 fatal，加标签也不放行。
- CI 的 DSH 安装版本由 `scripts/dsh-version.mjs` 从 catalog 派生，`check-dsh-pins` 不再读 `.github/workflows`；DSH 升级不再需要改 CI。
- `check-dsh-upstream` 对 patch 和 minor 都添加 `automerge`；worker 的 `max_risk` 升到 `minor`。major 仍不进入合并管线。
- 用 11 个历史 `auto/pstack-*` PR 校准：全部是 patch，但新模型分为 7 green、2 yellow（含一次 11k 行 vendored 子系统）、2 red（都改动了 `scripts/`/`vite.config.ts` 等判定面）。
- `docs/fork/GATES.md` 增加风险分级表、车道阈值、worker check 边界和历史数据。

## 0.8.0

DSH 基线从 `0.3.0-rc.3` 跨到 `0.4.0-rc.2`（npm `next`/`latest` 指向）。这是破坏性更新：兼容键换到 `dsh-0.4.0-rc.2+port-v1`，`engines.dsh` 改为 `>=0.4.0-rc.2`，`port/audit.lock.json` 的 `transition` 记为 `breaking`。上游 pstack 源未变（`0.15.51`，`aa9d1dfe...`），67 项 `sourceDigest` 与 217 条审核引用全部沿用。

### Changed

- 依赖 catalog、lockfile 与 `docs/fork/dsh-api-surface.json` 对齐 `@deepseek-ai/dsh` `0.4.0-rc.2`：`cordis` `~4.3.0`、`cordis-plugin-loader` `~1.3.0`、`schemastery` `~3.21.0`、React 19、Vite+ `1.12.0`。
- 逐项核对 `v0.3.0-rc.3` 到 `v0.4.0-alpha.3` 升级说明：三个根预设删除已移除的 `delegation` 组与 `workflow-ptc`/`tool-workflow` 行，补 `progress-updates` 与顶层 `tool-subagent-control`；新增 `tests/fixtures/dsh-0.4.0-rc.2` 并让 `tests/preset-parity.test.ts` 对齐新基线。
- Client 入口把关联服务键改为 `remote:pluginManager` / `remote:pstackRoles`；`shell.overlay` 槽位改由 `@deepseek-ai/dsh-client-ui-layout/client` 声明，删除本地重复声明；`MessageSourceMap` 模块增强迁到 `@deepseek-ai/dsh-llm/types`。
- 移除已退役的 CUA/Ralph 可选插件：可选插件目录、推荐页、图标、文案、README、`port/dsh.md` 与 `docs/fork/AUDIT.md` 删除 `OPT-04`/`OPT-09`；CAP-041 `/loop` 从「官方插件」改为「直接映射」(`create_goal`/`schedule_create`/后台任务)。
- 双语 README 兼容表新增 `dsh-0.4.0-rc.2+port-v1` 行（`0.8.0`），旧行保留；`docs/fork/COMPATIBILITY.md` 记录本轮验证。
- `tests/doctor.test.ts`、`tests/poteto-mode.test.ts`、`tests/optional-plugins.test.ts` 按新基线与退役插件更新。
- `.github/workflows/dsh-sync.yml` 刷新已有 DSH issue 时补回 `dsh-upgrade` 标签（与 `upstream-sync.yml` 的 `pstack-update` 行为一致），失败后重试仍能路由。

### Verification

- `vp run vps:check` 通过；具体命令、退出码与输出见 `docs/fork/VERIFY.md` 的本轮记录。

## 0.7.1

DSH 基线从 `0.3.0-rc.2` 前移到 `0.3.0-rc.3`（npm `next` 指向）。兼容键随基线名移到 `dsh-0.3.0-rc.3+port-v1`，`engines.dsh` 改为 `>=0.3.0-rc.3`。这是 patch 通道的普通更新，没有宿主契约破坏。

### Changed

- catalog 的 22 个 `@deepseek-ai/dsh-*` 条目、`engines.dsh` 与 `port/audit.lock.json` 基线同步到 `0.3.0-rc.3`；CI 仍通过 `scripts/dsh-version.mjs` 从 catalog 取安装版本。
- 逐文件比对 rc.2 与 rc.3 的 `@deepseek-ai/*` tarball：唯一 `.d.ts` 变化是 `dsh-working-directory` 的一条文档注释，不涉及导出签名；其余改动是 `dsh-tools` 与 `dsh-working-directory` 的 README、`dsh-agent-preset` 随附的 `dsh-doc` reference 以及 `dsh-api-remotes` 的生成远端 schema。没有导入符号被删除或改形状，`docs/fork/dsh-api-surface.json` 按 rc.3 重写后 `--check` 通过。
- 运行时依赖随 rc.3 的 peer 解析前移：`cordis-plugin-loader` 1.2.0 → 1.2.1、`schemastery` 3.20.0 → 3.20.1，`cordis-plugin-group` 与 `cordis-plugin-include` 解析到 1.2.1。catalog 的 `runtime` 行与 `minimumReleaseAgeExclude` 同步到这些版本；`scripts/dsh-api-surface.mjs` 补上 `abstract class` 与 `export { type X }` 的识别，快照不再漏掉 `Service`、`JobRegistry`、`TypertRemoteService` 等真实导出。
- `presets/standard.patch.yml` 与 `presets/cordis.patch.yml` 在 rc.2 与 rc.3 之间逐字节相同，`cordis.patch.yml` 与 `tests/fixtures/dsh-0.3.0-rc.1` 基线不变。
- `port/audit.md` 与 `port/audit.lock.json` 以 `normal` 更新移到基线 `dsh-0.3.0-rc.3@pstack-aa9d1dfe...`；上游 pstack 源未变，67 项 `sourceDigest` 全部沿用。
- 双语 README 兼容表新增 `dsh-0.3.0-rc.3+port-v1` 行（`0.7.1`），旧行保留。
- `tests/doctor.test.ts` 的 DSH 版本期望同步到 `0.3.0-rc.3`。

### Verification

- `pnpm run vps:check` 通过；具体命令、退出码与输出见 `docs/fork/VERIFY.md` 的本轮记录。

## 0.7.0

DSH 基线从 `0.3.0-rc.1` 前移到 `0.3.0-rc.2`（npm `next` 指向）。兼容键随基线名移到 `dsh-0.3.0-rc.2+port-v1`，`engines.dsh` 改为 `>=0.3.0-rc.2`。这是 patch 通道的普通更新，没有宿主契约破坏。

### Changed

- catalog 的 22 个 `@deepseek-ai/dsh-*` 条目、`engines.dsh` 与 `port/audit.lock.json` 基线同步到 `0.3.0-rc.2`；CI 仍通过 `scripts/dsh-version.mjs` 从 catalog 取安装版本。
- 逐文件比对 rc.1 与 rc.2 的 `@deepseek-ai/*` tarball：唯一声明变化是 `dsh-client-ui-plugin-manager` 新增 `openItem`、`plugins.item.control` 槽与 `PluginManagerPageProps` 的对应槽（纯类型导入，不影响本插件），以及 `dsh-tools` 的一条注释路径。没有导入符号被删除或改形状，`docs/fork/dsh-api-surface.json` 按 rc.2 重写后 `--check` 通过。
- `presets/standard.patch.yml` 与 `presets/cordis.patch.yml` 在 rc.1 与 rc.2 之间逐字节相同，`cordis.patch.yml` 与 `tests/fixtures/dsh-0.3.0-rc.1` 基线不变。
- `port/audit.md` 与 `port/audit.lock.json` 以 `normal` 更新移到基线 `dsh-0.3.0-rc.2@pstack-aa9d1dfe...`；上游 pstack 源未变，67 项 `sourceDigest` 全部沿用。
- 双语 README 兼容表新增 `dsh-0.3.0-rc.2+port-v1` 行（`0.7.0`），旧行保留。
- `tests/doctor.test.ts` 的 DSH 版本期望同步到 `0.3.0-rc.2`。

### Verification

- `pnpm run vps:check` 通过；具体命令、退出码与输出见 `docs/fork/VERIFY.md` 的本轮记录。

## 0.6.0

DSH 基线从 `0.2.2-rc.5` 换到 `0.3.0-rc.1`，同时同步上游 pstack 0.15.51（`upstream/cursor-plugins` 提交 `aa9d1dfe`）。兼容键换成 `dsh-0.3.0-rc.1+port-v1`，`engines.dsh` 改为 `>=0.3.0-rc.1`，`engines.node` 与 CI/devEngines 改为 `>=24.22.3`。

### Breaking

- `@deepseek-ai/dsh-tools` 的 `ToolRegistry`/`ToolsService` 用 `getAll(scope?)` 取代 `schemas(scope?)`。`src/host-contract.ts` 的 `ToolsHost` 改到 `getAll`，`src/doctor.ts` 的工具名探测改读 `getAll(exec.agent).map((tool) => tool.name)`；`vp run typecheck` 通过，`node scripts/dsh-api-surface.mjs --check` 确认其余导入符号仍被导出。
- 运行时依赖随宿主升级：`@deepseek-ai/cordis` 4.2.0、`cordis-plugin-loader` 1.2.0、`schemastery` 3.20.0。
- DSH 0.3.0-rc.1 的 `engines.node` 是 `^24.22.3 || >=26.13.1`；`devEngines.runtime`、CI、release 与两个 sync workflow 的 Node pin 都改到 `24.22.3`。

### Changed

- 标准模式根预设去掉了 `tool-fs` 的 `applyPatch`，把 `tool-office` 换成 `tool-document`，并新增 `tool-cordis`；`preset-cordis` 的 `order` 从 4 到 5，`tool-skill` 新增 `excludedSkills: [official-plugins, personalized-pages]`。`cordis.patch.yml` 的 poteto-mode、pstack-auto 与 creator 预设按此对齐，预设基线换到 `tests/fixtures/dsh-0.3.0-rc.1`；`node scripts/preset-drift.mjs --fetch` 对两个预设都报匹配。
- 上游 0.15.51 只有一个提交 `feat(pstack): add /no-prose skill, eval playbook controls, and /reframe recipe (#1422)`：新增 `/no-prose` 技能，重写 `skills/poteto-mode/playbooks/eval.md` 的盲测流程，并在 README、poteto-help、recipes 与指南里补入口。`port/patches/skills.md` 的 eval `Find` 改为覆盖新步骤 6 整段，生成器 `--check` 通过。
- `port/audit.md` 与 `port/audit.lock.json` 移到基线 `dsh-0.3.0-rc.1@pstack-aa9d1dfe`，`transition` 为 `breaking`。`vpx port/scan.mjs --check-lock` 只有 CAP-004、CAP-023、CAP-030、CAP-031、CAP-034 的 `sourceDigest` 变化；15 条因上游新增内容而前移的引用已按新行号更新。
- 双语 README 的兼容表新增 `dsh-0.3.0-rc.1+port-v1` 行；`docs/fork/COMPATIBILITY.md` 记录 DSH 0.3.0-rc.1 与 pstack 0.15.51 的变化。
- `release.yml` 的无后缀稳定版改为发到 `latest`；`-rc.N` 与 `-alpha.N` 仍发各自 tag。
- 不再跟进 `l246804/dsh-pstack` 的后续 release：`docs/fork/upstream-base.json` 加 `"follow": false`，`release-sync-issue.mjs` 关闭已有跟踪 issue 并每日 no-op。pstack 与 DSH 的同步不受影响。

### Verification

- `vp run typecheck`、`vp run build`、`vp test`（48 文件 405 例）、`vp run test:runtime`、`vp run generate:check`、`port/scan.mjs --check-lock`、`--check port/audit.md`、`--check-shipped`、`vp run compatibility:check`、`skills-lock.mjs --check`、`check-comments.mjs`、`check-dsh-pins.mjs`、`dsh-api-surface.mjs --check` 均通过；完整输出见 `docs/fork/VERIFY.md` 的本轮记录。

## 0.5.9

同步上游 pstack 0.15.50（`upstream/cursor-plugins` 提交 `eb55343a`）。DSH 范围与兼容键 `dsh-0.2.2-rc.2+port-v1` 不变，因此是在同一基线上的补丁版本。

### Changed

- 上游 0.15.50 只有一个提交 `docs(pstack): tighten statechart skill prose (#1389)`：把 `skills/statechart/SKILL.md` 与 `skills/statechart/references/render.md` 的正文改成更短的句子，并升两个 `plugin.json` 的版本号。入口、参数、退出码与产物文件都没有变，因此 `pstack_script` 的 `statechart` id 与 `port/dsh.md` 的适配行不动。
- `port/audit.md` 与 `port/audit.lock.json` 以普通更新（`normal`）移到基线 `dsh-0.2.2-rc.5@pstack-eb55343a`。只有 `CAP-055`（`mise`）、`CAP-056`（`tlc`）、`CAP-063`（`statechart`）与 `CAP-065`（`Pele`）的 `sourceDigest` 变化，4 项的推荐与处置原样沿用，其余 63 项源未变。审核记录新增本轮变化小节，`mise`（`skills/statechart/SKILL.md:25` → `:23`）与 `Pele`（`:132` → `:129`）的引用改指新行号，217 条引用全部成立。
- `port/patches/skills.md` 的三个 `Find` 改为上游新原文的整段：`Run` 段、`Render charts with Pele` 段，以及 Lean 工具链一条（旧锚点是「已替换的文本 + 后补的 Lake 一条」，上游把该条改成分号后逐字节失配）。替换文案不变，`/statechart` 仍经 `pstack_script` 调用、仍由 `pstack_chart` 出图。
- README 徽章与兼容表、`FORK.md`、`docs/fork/STATUS.md`、`docs/fork/COMPATIBILITY.md`、`docs/fork/AUDIT.md` 记录 0.15.50 与包版本 0.5.9。

### Fixed

- 随包 Lean 模式在编译入口把 `Extract.lean` 解析到 `scripts/Extract.lean`，而构建把它放在 `scripts/lean/Extract.lean`，装包后取数仍会找不到文件。`lean/run.ts` 改为从 `import.meta.dirname` 找同名脚本；真实工具链用例改跑随包入口，新增 `hosted-extract.test.ts` 用假 `lean` 记录 argv/cwd/env，断言 `setup.json`、复制后的源文件、工具链 pin 与 extractor 路径；同一文件还会在 Windows 上导入随包 `lean/run.mjs`，断言解析出的路径存在。真实 `v4.34.1` 工具链已从项目 `.tmp/lean` 的 Windows 构建执行随包入口，真实取数写出 `facts.json`、`lemmas.mmd`、`proof.mmd`、`report.md`；首次运行时修正了 live 用例漏掉 `proof.mmd` 的断言。
- `vps:check` 与 `ci` 现在在 `vp test` 之后跑 `vp run test:runtime`，编译后的 `statechart.test.ts` 与 `hosted-extract.test.ts` 因此进入权威门禁；GitHub Actions 的两个 job 已有同一步骤。
- `skills-lock.json` 的 `computedHash` 改为可复算：`scripts/skills-lock.mjs` 按 `skills@1.7.4` 的规则（相对路径排序后 `sha256(relativePath + content)`，文本文件先把 CRLF 归一为 LF）校验两份锁，`vps:check`/`ci` 跑 `--check`；四个本地技能的过期哈希已按当前文件重算。`prepare` 改由 `scripts/sync-skills.mjs` 执行，失败时还原锁文件，成功后用 `--write` 固定规范形式，且 `tests/skill-sources.test.ts` 用一个先写坏锁再退出的假命令固定这条还原路径。
- `typecheck` 任务关闭 vite-plus 任务缓存，避免新增目录后复用旧结果；1.5.0 在本机已能识别新目录，这道开关是对缓存策略的兜底。

### Notes

- `port/overrides/skills/statechart/references/render.md` 整份覆盖上游同名文件，上游重写的开头段落不会进入生成树，本轮无需改动。该覆盖文件同时不保留上游的 `## Colors` 一节：`--pele-*` CSS 变量、明暗两套规则与每个信任类一条状态的样式都不在生成树里，`pstack_chart` 只读 `.mmd` 的 `classDef`/`class` 并用固定浅色调色板。
- Lean 的真实 `v4.34.1` 工具链已在本机项目目录的 `.tmp/lean` 下执行，Windows 与 Linux 构建都跑通了随包入口的完整 `lean --run Extract.lean` 取数（Linux 全量运行时测试 79/79）；CI 不下载 Lean，因此该用例在 CI 里跳过，假 `lean` 契约在 Linux job 覆盖 hosted 取数的参数与文件布局。

## 0.5.8

同步上游 pstack 0.15.49（`upstream/cursor-plugins` 提交 `4d5593ed`）。DSH 范围与兼容键 `dsh-0.2.2-rc.2+port-v1` 不变，因此是在同一基线上的补丁版本。

### Added

- `/statechart` 增加 Lean 4 证明编译：`statechart FILE.lean THEOREM [--view FILE] [--tactics] [--out DIR]` 先让上游的 `Extract.lean` 取出一份证明事实，再编译成 `lemmas.mmd`（引理依赖流程图）、`proof.mmd`（证明树）、`report.md`（审计结论与未证明路径）与 `facts.json`。退出 0 表示证明干净，1 表示有审计发现（`sorry`、失败步骤、未闭合目标、`native_decide` 之类的未检查原生计算、自定义公理），2 表示参数或工具错误，130/143 表示信号终止。TLA+ 模式与参数不变，`pstack_script` 的 `statechart` id 按第一个位置参数的扩展名分派，因此没有新增工具 id。
- `runtime/skills/statechart/scripts/` 移植上游的 Lean 4 命令行与 worker 分支，以及 `lean/` 下 21 个 TypeScript 模块；`lean/index.ts` 是 `statechart.ts` 与 `worker.ts` 唯一的 Lean 入口，随包只保留它引用的模块，上游 `lean/` 下的测试不进安装包。`statechart.test.ts` 新增三个用例：生成树的 CLI 重放 `WithSorry` 语料、runtime 入口跑同一份语料并写出证明图、缺 `THEOREM` 时以 2 退出；另有两条默认跳过的树内用例，在 `LEAN_SYSROOT` 或 PATH 上有 `v4.34.1` 时用真实工具链跑一遍。
- `src/chart.ts` 的 `pstack_chart` 认识 Lean 4 流程图的 `{{}}`（六边形）、`(())`（圆）、`([])`（一端圆角），以及 `==>` 粗边与 `-.->` 虚线边；`[]`、`()` 与带标签的 `-- "…" -->`、`== "…" ==>` 照旧。流程图一行改为从左到右逐段读取节点与箭头，节点标签里出现括号、尖括号或 `#…;` 实体时不再被截断。`tests/chart.test.ts` 新增用例把 `test/lean-corpus` 的 19 份 Lean 图表全部解析并渲染一遍。

### Changed

- `port/audit.md` 与 `port/audit.lock.json` 以普通更新（`normal`）移到基线 `dsh-0.2.2-rc.5@pstack-4d5593ed`。只有 `CAP-004`（`Skill`）、`CAP-055`（`mise`）、`CAP-056`（`tlc`）、`CAP-063`（`statechart`）与 `CAP-065`（`Pele`）的 `sourceDigest` 变化，5 项的推荐与处置原样沿用，其余 62 项源未变。审核记录新增本轮变化小节，`Pele`（`skills/statechart/SKILL.md:132`）与 `Skill`（`skills/poteto-help/SKILL.md:93`）的引用改指新行号，217 条引用全部成立。
- `port/patches/skills.md` 的 `statechart` `Find` 一律整段换成上游新原文：启动器段落改为 `pstack_script` 加 Lean 工具链前提，渲染器段落的 `user` 改为 `operator`，Lean 用法示例由 `<skill dir>/scripts/statechart …` 改成 `pstack_script({ id: "statechart", … })`（随包入口是 `statechart.mjs`，宿主不经过上游的 POSIX 启动器），并在工具链一条之后补上「独立文件不能有 `import`」。上游改写这些段落后旧锚点会逐字节失配，因此必须整段替换。
- `port/overrides/skills/statechart/references/render.md` 与 `port/dsh.md`、`port/dsh.zh.md` 的 `statechart` 行改写成双模式：`pstack_chart` 同时画 TLA+ 状态图与 Lean 4 流程图，并声明 Lean 需要 `v4.34.1` 工具链、缺失时以 2 退出。
- README 徽章与兼容表、`FORK.md`、`docs/fork/STATUS.md`、`docs/fork/COMPATIBILITY.md` 记录 0.15.49 与包版本 0.5.8。

### Fixed

- 生成树的 `statechart` 脚本目录会被 `runtime/` 的编译产物整份替换，`Extract.lean` 不在编译产物里，Lean 模式装包后会找不到取数脚本。`replace-runtime-scripts.mjs` 现在在删除之后，把 `RUNTIME_DROPPED_FILES` 里带目录的源文件（目前只有 `statechart/lean/Extract.lean`）从生成树复制回随包目录；`check-runtime-overrides.mjs` 仍按同一份登记放行，`tests/runtime-shipping.test.ts` 断言随包树里确实有 `lean/Extract.lean`、`lean/index.mjs` 与 `worker.mjs`。
- 随包 Lean 取数原先在临时目录里跑，却既没写 `setup.json`、也没把用户文件放进去，还把 `pinnedVersion` 传成 `undefined`，真实工具链上必然失败。`STATECHART_HOSTED_EXTRACTOR=1` 的路径改为：把源文件复制进临时目录，用它的名字写 `bareSetup` 的 `setup.json`，按调用方的 `lean-toolchain`（其次文件自己的头）确定版本，再运行 `lean --run <scripts>/lean/Extract.lean`。带 `import` 的文件没有包就没有搜索路径，这条路径直接说明原因并以 2 退出，不猜路径。
- 随包入口把 `worker` 与 `janitor` 写死成 `.ts`，编译后的 `statechart.mjs` 因此去找不存在的 `worker.ts`，TLA+ 与 Lean 两条路径在装包后都跑不起来。入口改为按自身扩展名找同名 `.mjs` 或 `.ts`。`LEAN_SYSROOT` 的 `bin/` 现在也加进 worker 的 `PATH`，与 `pstack_script` 只启动 Node、不继承登录 shell 的环境一致。
- `vp test` 只跑 `tests/**`，`test:runtime` 只跑 `runtime/dist` 里编译后的测试，而 `vp pack` 只收 `.ts`/`.mjs`，所以随包的 `statechart.test.ts` 与本轮新增的 Lean 用例此前没有任何门禁执行。`test:runtime` 现在先跑 `scripts/copy-runtime-test-data.mjs` 把 `lean/fixtures/*.json` 放到编译后的测试旁边，再跑 `node --test`；`runtime/skills/statechart/scripts/statechart.test.ts` 的 Lean 用例因此在门禁里真正执行。

### Notes

- 本机没有 Lean、`lake` 或 `mise`，因此 Lean 模式只用 `STATECHART_LEAN_REPLAY` 重放上游语料验证；真实 `v4.34.1` 工具链的取数路径没有在本机执行，上游 `lean-live` 测试同样需要联网安装 Lean。`statechart.test.ts` 里的 `LEAN_SYSROOT` 用例就是为这条路径准备的：有工具链的环境跑一遍完整的 `lean --run Extract.lean`，本机默认跳过。
- 上游 `test/lean-render.test.ts` 与 `test/lean-attribute.test.ts` 依赖 `fast-check`（上游已列为 devDependency），本仓没有安装该依赖，这两个文件不在本仓执行；随包测试改用不需要它的语料重放用例。
- `pstack_chart` 画的是 `pstack/skills/statechart/scripts/test/lean-corpus` 里的语法，不是 Mermaid 全集：`style`、`click`、`%%{init}%%` 之类不在 Lean 后端输出里的写法照旧按行号报错。

## 0.5.7

同步上游 pstack 0.15.48（`upstream/cursor-plugins` 提交 `9e278fe4`）。DSH 范围与兼容键 `dsh-0.2.2-rc.2+port-v1` 不变，因此是在同一基线上的补丁版本。

### Added

- 上游新增 `/reframe` 技能（59 个技能）：从用户自己的文件与描述出发，逐个给出 8 至 12 个会改变实现方向的领域术语，每个术语列出它命名的那部分描述、一个真实项目或论文及其核对过的链接，并借用相邻领域 2 至 3 个换名解决同一问题的术语，说明类比在哪里失效，最后用新词重写描述。描述可能指向多个问题时，先列出两三个候选问题及各自可区分的标志。`poteto-help` 的路由表与引导页第 2 页同步登记。

### Changed

- `port/audit.md` 与 `port/audit.lock.json` 以普通更新（`normal`）移到基线 `dsh-0.2.2-rc.5@pstack-9e278fe4`。只有 `CAP-004`（`Skill`）的 `sourceDigest` 变化，其余 66 项的能力与处置原样沿用；`Skill` 的推荐与处置不变，因为 `/reframe` 只使用已映射的文件读取、检索与打开链接。审核记录新增本轮变化小节，并把 10 处因上述文件插入内容而后移一行的引用改成新行号。
- README 徽章与兼容表、`FORK.md`、`docs/fork/STATUS.md`、`docs/fork/AUDIT.md`、`docs/fork/COMPATIBILITY.md` 记录 0.15.48 与包版本 0.5.7；README 首屏、`FORK.md` 与 `docs/fork/STATUS.md` 的技能数由 58 改为 59。

### Notes

- `port/patches/*.md`、`port/overrides/**`、`port/dsh.md`、`port/dsh.zh.md` 都不需要改：上游只动了技能表、引导页与 `poteto-help`，没有改写补丁的 `Find` 段落，也没有引入新的 Cursor 专有名称。
- 随包脚本（`runtime/`）与 `src/**` 不变；生成脚本目录与 0.15.46 一致。

## Unreleased

### Added

- 差分预言机（第五层门禁）：`scripts/pin-dsh-version.mjs` 把 catalog 里 22 个 `@deepseek-ai/dsh*` 条目整体改到指定版本或 npm `next`；`scripts/dsh-api-surface.mjs` 记录我们从 16 个 DSH 包里导入的每个符号与该包当前的导出，写进 `docs/fork/dsh-api-surface.json`，`--check` 会在任何导入过的符号不再被导出时失败并点名。`ci` 与 `vps:check` 末尾都跑这条检查。
- `Next DSH (observe)` job：在 npm `next` 版本上跑 `typecheck` 与 `test`，把「上游下一个版本会不会弄坏我们」变成编译错误而不是运行时惊喜；目前 `continue-on-error: true`，只观察不阻断。
- `docs/fork/BREAKING-CHECKLIST.md`：16 条按路径触发的破坏面清单，每条写清触发路径、必须确认什么、哪次事故证明了它（runtime 与生成树不一致、DSH API 拍平、版本漂移、租约围栏、证据门禁、任务日志泄露等）。
- `scripts/check-breaking.mjs`：读清单的机器块，从本次 diff 的文件列表里挑出命中的项（真实 diff 上命中 7 项，改 `cordis.patch.yml` 只命中 `preset-rows`），输出可直接塞进 review 提示的报告；`pnpm run breaking:check` 以 `origin/fork/main` 为基线。
- `docs/fork/REVIEW-METRICS.md` 与 `scripts/review-metrics.mjs`：门禁的三档（`enforce` / `observe` / `off`）、评审自身的四个指标（合并率、被拒率、回滚率、合并耗时中位数），以及为什么高合并率 + 低回滚率也可能是「什么都没查」。

### Changed

- CI 的 `Check (Linux)` 里新增 `Report the breaking surfaces this diff touches` 步骤：PR 上打印本次命中的清单项，作为 review 的输入。
- `docs/fork/dsh-api-surface.json` 与 `docs/fork/BREAKING-CHECKLIST.md` 加入 `scripts/gate-surface.mjs` 的保护面：删条目同样需要 `gate-approved` 标签，否则检查可以被自己的输入改绿。
- `scripts/gate-surface.mjs` 把「`package.json` 只动了 `version`」排除在受保护变更之外。此前 `auto/*` 分支同时受两条门禁约束：`Version bump (auto PRs)` 要求升版本（必须改 `package.json`），而 `Gate surface` 要求任何 `package.json` 改动都带 `gate-approved` 标签 —— worker 无法给自己打标签，于是每个自动化 PR 都卡死在这一对约束里（PR #17 就是这样红的）。版本号不由任何检查读取，升版本本身不是「改自己的判定条件」；改 `scripts`、依赖、`engines` 等仍照旧受保护。

### Fixed

- worker 提交时不再运行仓库自带的 git hook（`git commit --no-verify`）。VPS 上 husky 的 `vp check --fix` 会因为 oxlint 在 2 GB 机器上崩溃（`crates/oxc_allocator/src/pool/fixed_size.rs:112`）而让提交失败，把一次本可完成的修复变成任务失败。worker 的判定仍由 `verify_commands` 复现，CI 负责 lint。

- `docs/fork/GATES.md` 更正为实测结论：`required_status_checks` 同样拦直接推 `fork/main`（`2 of 2 required status checks are expected`），因此 ruleset 保留维护者本人的 bypass；并补上第五层、observe 档与版本号规则的说明。

### Notes

- 清单只报不判：判定仍然是 review 节点的事，这里只保证「该看的那几项」不会因为上下文太长被跳过。
- 这一批全是工具链与文档，不进发布包（`package.json` 的 `files` 里没有 `scripts/`、`tests/`、`docs/fork/`），所以不占用版本号，等下一次有 `dist/` 变化的发布一起带走。
## 0.5.6

### Added

- `scripts/check-dsh-pins.mjs` (`pnpm run dsh:pins`, wired into `ci` and `vps:check`) that proves the workspace catalog, the DSH version CI installs, the audit baseline, `engines.dsh`, and `port/audit.md` all name the same release. It immediately found a real drift: the catalog compiled against `0.2.2-rc.3` while CI installed and the audit recorded `0.2.2-rc.5`. The catalog is now `0.2.2-rc.5`, so the types we compile and the runtime we verify are the same release.
- `scripts/gate-surface.mjs` and a `Gate surface` job that fails any pull request touching `scripts/`, `.github/`, `package.json`, `pnpm-workspace.yaml`, `vite.config.ts`, `port/generate.mjs`, `port/scan.mjs`, or `model/` until a maintainer adds the `gate-approved` label: a change must not be able to rewrite the checks that judge it without a human saying so.

## 0.5.5

Automated pull requests now have to show what they actually ran, and two gates keep the repository from drifting back to "trust the agent".

### Added

- `scripts/check-comments.mjs` (npm script `comment:check`) rejects new prose comments in source files, allowing only machine directives such as `eslint-`, `@ts-`, and `<reference`. The `Version bump (auto PRs)` job runs it against the pull request base, and `vps:check` runs it too, where it skips without `BASE_SHA`.
- `docs/fork/FEATURE-MAP.md` maps the port's four layers, what has to move together when one changes, and which gate proves it.

### Changed

- `pnpm run vps:check` ends with the comment gate, so a branch that adds commentary fails the same way it would in CI.
- Upstream sync and release issues now state `Done means:` and `Evidence to attach:`, so an automated task cannot close by asserting success.

## 0.5.4

`@deepseek-ai/dsh-agent-preset` and `@deepseek-ai/dsh-agent-preset-registry` were runtime dependencies even though the plugin only imports them as types. Installing the plugin into a profile therefore pulled a second, version-pinned copy of the host runtime into that profile: `0.2.2-rc.3` here, with `dsh-app-boot`, `dsh-official-bundles`, and `dsh-package-manifest` along for the ride. Once the app moved to `0.2.2-rc.5`, the stale copy answered the host's client API, and the window failed with `client api: agentPresets/list failed: transport failure for /api/agentPresets/list: HTTP 404`.

### Fixed

- Both host preset packages are development dependencies now, so a profile install no longer drops a pinned host runtime beside the app. `tests/package-deps.test.ts` fails if a `@deepseek-ai/*` package returns to `dependencies`; `@deepseek-ai/schemastery` stays allowed because `preset.ts` imports it as a value and it is a library, not a host service.
- A profile that already holds the stale copies recovers by removing them after the upgrade and restarting the app. `pstack_doctor` reports the loaded DSH version, so the next mismatch is visible instead of silent.

## 0.5.3

Tracks DSH `0.2.2-rc.5` without changing the compatibility key. `engines.dsh` stays `>=0.2.2-rc.2` and the key stays `dsh-0.2.2-rc.2+port-v1`, because every `@deepseek-ai/*` package this plugin imports kept its signatures between rc.3 and rc.5. The audit baseline id follows the re-audit.

### Added

- `pstack_doctor` reports the `dsh` CLI version against the package's own `engines.dsh` range, so a below-range CLI shows up as the activation refusal it becomes instead of as a silent no-op.
- `pnpm preset:drift` compares the vendored preset fixtures with what the host ships. `--source=<dir>` points at an unpacked `@deepseek-ai/dsh-web-app`, `--fetch` downloads the registry tarball for the fixture version, and CI runs the `--fetch` form, so a DSH release that adds, drops, or reconfigures a preset row fails the build. `tests/preset-drift.test.ts` covers the normalization, the multiset diff, the newest-fixture pick, and the tarball reader.
- `pstack_subagent` names `CONTENT_REFUSED`: the failure says the model refused on content-safety grounds, the attempt was billed, and the same prompt refuses again.
- The poteto-mode brief tells the agent not to retry a refused brief verbatim.

### Changed

- `tests/preset-parity.test.ts` compares every shared row of both root presets as a whole block against a new `tests/fixtures/dsh-0.2.2-rc.5` fixture, instead of six hand-listed config blocks. The old rc.1 fixture had been stale since rc.2: `tool-office`, the `skill-filesystem` `customSkillDirs` config, and `tool-subagent-control` `interrupt: false` were all missing, and the test could not see them.
- `port/audit.md` re-audited against rc.5 as a normal update: the baseline id moves to `dsh-0.2.2-rc.5@pstack-0b46ec3`, the 67 capability digests and 217 references stay as they are, and a new section records the package-by-package review that justifies keeping the compatibility key.
- The `poteto-mode` preset now carries `tool-office` and the same `customSkillDirs` and `interrupt: false` rows the shipped `standard` preset does; `poteto-mode-creator` already matched.
- CI installs `@deepseek-ai/dsh@0.2.2-rc.5` for the tarball smoke.
- Docs refreshed to rc.5: `docs/fork/COMPATIBILITY.md` records the package-by-package comparison, `AUDIT.md`, `BACKLOG.md`, and `REVIEW.md` no longer name rc.1, and `docs/automations.md` pins the rc.5 webhook packages.

## 0.5.2

Synchronizes the port with upstream pstack 0.15.46 (commit `0b46ec3`). The DSH range and compatibility key `dsh-0.2.2-rc.2+port-v1` are unchanged, so this is a patch release on the same baseline.

### Changed

- Regenerated `pstack/` from upstream 0.15.46. `/statechart` no longer spawns `/bin/sh`: the process-group kill and the janitor are Node scripts (`scripts/kill.ts`, `scripts/janitor.ts`), `java` and `mise` start with `windowsHide`, and the janitor spares a reused Windows pid once the worker exits. Line readers split on `\r?\n`, so TLC's Windows line ends no longer hide a broken rule. `skills/statechart/SKILL.md` now names the native Windows command.
- The Gemini panel seat defaults move from `gemini-4-neon-high` to `gemini-4-neon-xhigh` in the `arena` runners and cross-judge defaults, `poteto-mode`, and `setup-pstack`. A panel seat now takes its own budget target, and `/setup-pstack` treats the old `gemini-4-neon-high` default as one to replace. Native text translation already rewrites the whole `gemini-4-*` family, so no code changed.
- `port/patches/skills.md` replaces the statechart runtime paragraph as a whole, so the generated line states that `pstack_script` needs no launcher and the POSIX and native Windows commands do not apply.
- The audit lock moves to baseline `dsh-0.2.2-rc.2@pstack-0b46ec3` as a normal update. Only `CAP-023` (Claude slug) and `CAP-063` (statechart scripts) changed source; their decisions and recommendations are unchanged.

## 0.5.1

Synchronizes the port with upstream pstack 0.15.44 (commit `e58dd04`). The DSH range and compatibility key `dsh-0.2.2-rc.2+port-v1` are unchanged, so this is a patch release on the same baseline.

### Changed

- Regenerated `pstack/` from upstream 0.15.44, which moves the Gemini panel seat from `gemini-4-carbon-high` to `gemini-4-neon-high` in the `arena` runners and cross-judge defaults, `poteto-mode`, and `setup-pstack`, and drops the claim that the seat's slug is Gemini's top effort.
- Native text translation (`src/native-text.ts`) rewrites the whole `gemini-4-*` slug family instead of one version, so a later upstream rename needs no code change.
- `port/dsh.md` and `port/dsh.zh.md` now state the full role-file migration: a retired role name, a leftover `# budget: unlimited` line, and an old `gemini-4-*` panel entry each get reported to the user, the panel entry carried over to the route that role now targets. The generated `pstack/docs/harness/dsh.md` follows.
- The audit lock moves to baseline `dsh-0.2.2-rc.2@pstack-e58dd04` as a normal update. Only `CAP-023` (Claude slug) changed source; its decision and recommendation are unchanged.

## 0.5.0

Graduates the `0.5.0-beta.*` series to a stable release synchronized with upstream pstack `0.15.43` and DSH `>=0.2.2-rc.2`.

### Added

- `pstack_subagent` (`src/subagent.ts`, `src/role-config.ts`): supports optional `roleIndex` single-slot selection on auto-panel roles (`arena runners`, `interrogate reviewers`), automatic cross-vendor selection for `arena cross-judge pool`, per-child `{{index}}`/`{{total}}` template interpolation, and automatic `worker.md` kickoff instructions (`Read <WORKER_DOC_PATH> before anything else.`).
- Child presets (`cordis.patch.yml`, `src/readonly.ts`): raises default delegation `maxDepth` to `3`, mounts `agent-instructions` and `time-context` across child presets, gives `preset-poteto-agent` skill discovery and isolated compaction, and enforces `read-only` sandbox policy on `comment-sicko`.
- Budget ladder (`src/role-manifest.ts`, `src/budget.ts`): defines per-role baseline `defaultEffort` (`xhigh` for single-agent roles, `high` for panel/worker roles) so `large`/`medium`/`small` shift down `0/1/2` steps per role.
- `worktree-audit` & `pstack_script` (`runtime/skills/poteto-mode/scripts/worktree-audit.ts`, `src/script.ts`): when `--sessions` is omitted, auto-discovers active Host sessions (`DSH_LIVE_SESSIONS_JSON`) and persisted `$DSH_HOME/sessions` logs (including DSH v4 `.jsonl.zstd` files).
- `pstack_doctor` (`src/doctor.ts`): checks `gh auth status`, surfaces workspace `.cursor/rules/*.mdc` reminders when `AGENTS.md` is present, and classifies mounted `mcp__*` tools into `/why` evidence categories.
- Path-scoped skills (`src/skill.ts`, `src/poteto-mode.ts`): adds `forPath` resolution for `typescript-best-practices` (`.ts`/`.tsx`) and documents it in the persistent `poteto-mode` prompt section.
- `pstack_chart` (`src/chart.ts`): extends Mermaid rendering to `flowchart TD/LR` with `subgraph ... end`, self-loops, layered group + `breaks`/`mayBreak`/`bugPath`/`repeats` styles, decoded `title` escapes, and optional bottom `subtitle` strips.

### Fixed

- `swarm` cloud worktree fallback (`port/patches/skills.md`, `pstack/skills/swarm/SKILL.md`), `src/native-text.ts` (`claude-fable-*` / `gemini-*` rewrites), `scripts/translate-skill-catalog.mjs` (`dist/pstack/agents` & `dist/pstack/docs/guide`), and `src/doctor.ts` (`ffmpeg -version`).

## 0.5.0-beta.10

Synchronizes the port with upstream pstack 0.15.43 (commit `2f87c85`).

### Changed

- Regenerated `pstack/` from upstream 0.15.43, which shortens most skill and playbook bodies, cuts `architect` to a short brief plus a route to `arena`, makes `reflect` one file with no subagents, deletes the Orchestrate playbook, and adds `poteto-mode/worker.md`. The setup marker becomes `# defaults: 3`.
- The role set drops to nine. `hardest tasks`, `reflect tooling`, `reflect judgment, divergent, synthesizer`, and `architect runners` are retired, so an old role file reports those lines as unknown and `/setup-pstack` drops them. `arena cross-judge pool` and `arena runners` keep their panel shape.
- The budget drops `unlimited`, because no role runs above `xhigh`. `large`, `medium`, and `small` target `xhigh`, `high`, and `medium`; a stored `unlimited` label reads as unset instead of becoming a tier.
- `pstack_script` exposes four ids. Upstream deleted `check-plan.mjs` and nothing calls it any more, so the `check-plan` entry, its runtime source and test, and the desktop smoke check are gone.
- Requires DSH `>=0.2.2-rc.2`. The port now sends the flat `SubagentActivationSpec` expected by rc.2 and no longer calls the removed `SubagentRuntime.list()`.

### Fixed

- Native text translation covers the new Opus 5.5 fast slugs and the shortened slug-rejection ladders in `arena`, `swarm`, and `poteto-mode`, so no shipped skill carries a Cursor slug or tells an agent to walk a slug list.

## 0.5.0-beta.9

Synchronizes the port with upstream pstack 0.15.42 (commit `bf0c7cd`).

### Changed

- Regenerated `pstack/` from upstream 0.15.42, including the one-file `how` and `why` skills, the `# defaults: 2` setup marker, the 13-role default model set, and the statechart renderer and SANY fixes.
- Removed the retired `how explorer`, `how explainer`, `why investigators`, and `why synthesizer` roles from the DSH role manifest, client copy, and setup baseline.
- Extended native-text translation for the new upstream model slugs, and refreshed the audit baseline and bilingual compatibility tables.

## 0.5.0-beta.6

Fixes the delegation tool so a model no longer has to fill every optional field.

### Fixed

- `pstack_subagent` only requires `description`, `prompt`, and `agent`. `role`, `roleIndex`, `reasoningEffort`, and `cwd` can be left out, and the text `"null"` is read as absent instead of becoming a directory named `null`. Found by running the tool from a fresh session.
## 0.5.0-beta.5

Makes `/statechart` usable on Windows. The script was written and tested on POSIX hosts, so two of
its assumptions fail there: the janitor process and the TLC output parser. A third gap showed up in
the renderer as soon as a real chart came out of the script.

### Fixed

- `runtime/skills/statechart/scripts/statechart.ts`: the janitor that clears `tlc.out` and the
  scratch directory was spawned as `/bin/sh -c 'while read ...; kill -s KILL -- "-$1"'`. On Windows
  that throws `spawn /bin/sh ENOENT` before TLC ever runs. The janitor is now POSIX-only, with a
  comment explaining that the `finally` block already removes the same files while the parent lives.
- `runtime/skills/statechart/scripts/run.ts`: killing a TLC process group used the same `/bin/sh`
  trick. Windows now calls `taskkill /PID <pid> /T /F`.
- `runtime/skills/statechart/scripts/frontends/dot.ts`: TLC prints CRLF on Windows, so the
  `@!@!@STARTMSG`/`@!@!@ENDMSG` markers never matched and a violated invariant was reported as
  "its output names no rule that broke". Lines are now trimmed of a trailing `\r` before matching.
- `src/chart.ts`: the statechart backend writes a YAML front matter block with the diagram title, and
  the parser rejected it (`expected stateDiagram-v2 on the first line`). Front matter is now read,
  the `title` is drawn above the diagram, and a missing closing `---` reports its own line.

### Changed

- `tests/chart.test.ts` covers the front matter case.

## 0.5.0-beta.4

Renders the charts `statechart` produces. The script writes the colours into `chart.mmd`, but DSH had
no renderer, so every diagram arrived as text. A first-party renderer closes that gap without pulling
in Mermaid or a browser.

### Added

- `pstack_chart` (`src/chart.ts`, row `pstack-chart`): parses the Mermaid subset the statechart backend
  emits and writes a standalone SVG. States become rounded rectangles, groups become bordered boxes,
  parallel regions sit side by side, transitions keep their labels, and the
  `breaks`/`mayBreak`/`bugPath`/`repeats` marks keep their colours. `bugPath` and `repeats` get a
  built-in palette because the backend declares only the first two with `classDef`.
  `chart.mmd` stays authoritative; a line the parser cannot read is reported with its line number.
- `tests/chart.test.ts`: parsing, grouping, marks, XML escaping, syntax errors, and an SVG for every
  chart in the statechart corpus.

### Changed

- The `statechart` row in both adapters (`port/dsh.md`, `port/dsh.zh.md`) now points at `pstack_chart`
  instead of telling the model to return the Mermaid text.
- `port/audit.md` reclassifies what is covered today: CAP-046 as an official plugin (the webhook seam),
  CAP-047 as a direct mapping (`--host`), CAP-035 as a plugin implementation (the automation recipes),
  and CAP-065 as a plugin implementation (this renderer). The dropped list is now six items, and the
  video case stays deferred.
## 0.5.0-beta.3

Closes the migration gap that was still silent: a Cursor project's `.mdc` rules never load here, and
nothing said so. Adds the automation recipes that replace Cursor's scheduled and triggered objects.

### Added

- `pstack_doctor` now inspects the session workspace (or a `workspacePath` argument) and reports every
  `.cursor/rules/*.mdc` file it finds, whether `AGENTS.md` exists, and a hint when rules would be
  silently inert. The check is read-only and never creates a directory.
- `docs/automations.md`: the capability map and four recipes for scheduled work (`schedule_create`),
  event deliveries (`@deepseek-ai/dsh-webhook`), local lifecycle triggers (`dsh-automations`), and
  dispatch to another machine (`pstack_remote`). It also spells out why an unattended run with
  `mode: ask` parks, and when `mode: allow` is the honest choice.
- The document is listed in `package.json#files`, so the published install carries it.

### Changed

- Both READMEs point at `docs/automations.md` from the migration table, and both adapters
  (`port/dsh.md`, `port/dsh.zh.md`) point there from the Automations row.
- The doctor tool description mentions the workspace check.

## 0.5.0-beta.2

Fixes the packaging of `0.5.0-beta.1`; no behaviour changed.

### Fixed

- `docs/remote-worker.md` was left out of the published tarball, because `package.json#files`
  listed only `dist`, `assets`, `cordis.patch.yml`, `locale`, and the READMEs. The tool description
  points at that file, so the install now ships it.

## 0.5.0-beta.1

Adds a way to run a pstack task on a machine you own. The package still supplies no machine: it
holds a target registry, dispatches one headless DSH run, and records the event stream.

### Added

- `pstack_remote` with `list`, `run`, `status`, `logs`, and `cancel`. A target is an SSH host with
  `dsh` on its `PATH`, an HTTP worker that streams NDJSON, or a local command used by tests. The
  task text travels on stdin, never as shell syntax.
- The `pstack-remote` bundle row owns the target registry and the approval policy. `mode: ask` is
  the default and gates `run`/`cancel` through the approval prompt; `allow` and `deny` exist for a
  trusted profile and for keeping targets registered while dispatch is impossible.
- Job records live under `$DSH_HOME/remote/jobs/`. A job whose Host process exited is reported as
  failed with that reason instead of hanging.
- `docs/remote-worker.md` documents the whole worker contract, including a complete Node worker.
- `pstack_doctor` now checks `bun` (needed by `watch-pr`) and `jq` (needed by `worktree-audit`).

### Changed

- `environment: "cloud"` in skill text now maps to a registered `pstack_remote` target; without a
  target the step falls back to a local worktree as before.
- Both adapters (`port/dsh.md`, `port/dsh.zh.md`) gained the remote tool row and the Tailscale,
  webhook, and `/visualize` replacements; the READMEs gained a "Migrating from Cursor" section.
- `port/audit.md`: CAP-039 moves from dropped to plugin-implemented; CAP-066 (video rendering) is
  marked deferred.

## 0.4.0-beta.2

Fixes the Desktop boot failure introduced by the 0.3.1 rebase. Published to npm as
`@paipaipai666/dsh-pstack@0.4.0-beta.2`; both `latest` and `beta` point at it.

### Fixed

- The client bundle registered its factory as `dsh-pstack` while the composition mounts
  `@paipaipai666/dsh-pstack`. The Desktop client loader keyed the row by the package name, found no
  factory, loaded the bundle a second time, and aborted the boot with
  `client-modules: duplicate factory registration for "dsh-pstack"`. The banner id now comes from
  `package.json#name` at build time, and `tests/package-name.test.ts` asserts that the built
  `dist/client.js` carries it.
- The plugin-detail Configure action and the remote role descriptors still compared against the bare
  name, so the dialog never appeared and the Host rejected the descriptors. Both now share
  `src/package-name.ts` with the rest of the package identity.
- `ci.yml` install smoke matches `./*dsh-pstack-*.tgz` instead of a hardcoded beta version.

## 0.4.0-beta.1

Rebased on upstream `dsh-pstack 0.3.1`, which replaced `pstack/scripts/` with `port/`, flattened
`src/internal/` into `src/`, and moved the generated tree from `pstack/pstack/` to `pstack/`.
Everything the fork added is carried forward on the new base.

### Added

- `pstack_script` now runs the five bundled scripts from `runtime/`, compiled by a third pack and
  copied into the shipped tree by `scripts/replace-runtime-scripts.mjs`. The runner uses the host's
  own Node, which is what makes the scripts work in a desktop install where `node` is not on `PATH`.
- `pstack_doctor` reports the host prerequisites for those scripts plus the optional-plugin install
  state read from the profile manifest.
- `src/native-text.ts` translates the Cursor vocabulary that survives inside the vendored skills:
  `Task`, `subagent_type` (quoted and bare), `generalPurpose`, `readonly: true|false`,
  `readonly/Ask mode`, `environment: "cloud"|"local"`, `cloud_base_branch`, `AskQuestion`,
  `TodoWrite`, `~/.cursor/skills/` (now `$DSH_HOME/skills/`), the remaining `~/.cursor/` paths, and
  the Cursor model slugs.
- `tests/patch-name.ts` renders `cordis.patch.yml` with the package name the upstream tests expect,
  because the scoped name needs YAML quotes that the upstream assertions do not use.
- `tests/skill-sources.test.ts` keeps the three skill trees, their manifests, and both lock files in
  agreement.
- READMEs gained a repository-layout table, a fork note, the two fork-only tools, and the new
  install command; `FORK.md` documents the fork additions, the submodule state, and the upstream
  sync procedure.

### Changed

- `pstack-subagent` keeps upstream's `maxDepth: 2`; the fork no longer raises it to 3.
- The bundle now inserts three skill rows (`pstack-skills`, `pstack-vendored-skills`,
  `pstack-authored-skills`) and five presets, following upstream's layout.
- `pstack-script-policy` asks by default and still supports `allow` and `deny`.
- `port/generate.mjs` and `port/scan.mjs` normalize line endings and build paths with `/`, and treat
  a shebang file without an extension as an entry, so both work on Windows.
- `scripts/smoke-install.mjs` asserts the new rows and resolves the tarball to an absolute path,
  because `dsh plugin add` resolves a relative one against the profile directory.

### Removed

- The fork's own `src/internal/` layer, `src/remote.ts`, `src/roles.ts`, the bundle config dialog,
  and the optional-plugin page: upstream rewrote the client, the role remote, and the skill
  providers, and keeping the old client would have meant two implementations of one surface.
- `tests/upstream-parity.test.ts`, `tests/upstream-drift.test.ts`, and `pstack/scripts/`: `port/`
  now owns the generated tree, and `port/scan.mjs --check-lock` plus `port/audit.md` own the audit.

### Known gaps

- Four runtime tests spawn `sh` or create a directory symlink; they are skipped on Windows.
- `0.4.0-beta.1` was never published; `0.4.0-beta.2` is the first version on npm.
