# pstack 能力审核

本文件是本轮 0→1 的审核记录。事实按下方基线取证，处置结论由你确认。审核完成后，本文件作为插件实现的依据。

## 本轮基线

- DSH：`@deepseek-ai/dsh` 0.4.0-rc.2。
- 能力基线：DSH Web profile 的标准模式。headless 只用于 playground 自动化，不参与能力判定。
- pstack：`upstream/cursor-plugins` 提交 `aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb`，插件版本 0.15.51。上游没有新增能力；本轮把 DSH 运行时基线从 0.3.0-rc.3 前移到 0.4.0-rc.2。上一个审核基线为 `dsh-0.3.0-rc.3@pstack-aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb`，本轮为破坏性更新（`breaking`），兼容键更换为 `dsh-0.4.0-rc.2+port-v1`。
- 审核日期：2026-12-31。
- 工具清单取自运行时 `Tool.listTools`。官方插件状态取自当前 Web profile 的 `dsh.profile.bundles`。
- `list_subagent_models` 由 `@deepseek-ai/dsh-tool-subagent` 的 `modelDiscovery` 注册。`modelDiscovery` 为 false 时工具根本不注册，不是隐藏或空列表。默认 false，Web 与 Desktop 标准预设设为 true，headless、SDK、ACP 不包含。
- `subagent` 的 `agent_preset` 由 `allowedAgentPresets` 开启。预设是 Cordis 插件组合，子代理启动时按所选预设挂载，系统提示与工具随组合加载。
- 扫描器：`vpx port/scan.mjs` 输出 `.audit/scan/capability-scan.tsv`，覆盖 117 个 Markdown 文件与 71 个脚本或配置文件。`vpx port/scan.mjs --check port/audit.md` 校验本文件引用的行号。

## 本轮运行时复核（DSH 0.3.0-rc.3 → 0.4.0-rc.2）

本轮把 DSH 运行时基线前移到 npm `next` 指向的 `0.4.0-rc.2`，跨 `0.3.0-rc.4`、`0.4.0-alpha.1`、`0.4.0-alpha.2`、`0.4.0-alpha.3` 与 `v0.3.0-rc.3` 五站升级说明逐项核对。上游 pstack 源未变，67 项能力的 `sourceDigest` 全部沿用；兼容键更换为 `dsh-0.4.0-rc.2+port-v1`，`engines.dsh` 改为 `>=0.4.0-rc.2`，`transition` 记为 `breaking`。

| 变化 | 观察 | 处置影响 |
|:--|:--|:--|
| 根预设与工具面 | `0.3.0-rc.3` guide 移除 workflow/Ralph 工具与引擎；`0.4.0-rc.2` 的 `standard`/`cordis` 预设新增 `progress-updates`，并用顶层 `tool-subagent-control` 取代旧 `delegation` 组 | `cordis.patch.yml` 三个根预设删除 `delegation` 组与 `workflow-ptc`/`tool-workflow` 行；补 `progress-updates` 与顶层 `tool-subagent-control`；新增 `tests/fixtures/dsh-0.4.0-rc.2` 并更新 `tests/preset-parity.test.ts` |
| Client 关联服务键 | `0.4.0-alpha.1` 把关联服务键改为 `remote:<namespace>` | `src/client/index.ts` 的 `remote.pluginManager`、`remote.pstackRoles` 改为 `remote:pluginManager`、`remote:pstackRoles` |
| `shell.overlay` 槽位 | `0.4.0-rc.2` 的 `dsh-client-ui-layout` 已声明 `shell.overlay` 槽位，不再需要本地重复声明 | 删除本地 `src/client/shell-overlay.ts`，改为类型导入 `@deepseek-ai/dsh-client-ui-layout/client`；解除 TS2717 |
| LLM 类型映射 | `0.4.0-alpha.3` 要求 `MessageSourceMap` 声明在 `@deepseek-ai/dsh-llm/types` | `src/playbook-router.ts` 与 `src/skill-index.ts` 的模块增强改到 `/types`，并补类型导入 |
| 已退役官方插件 | CUA 进入内置插件设置，`0.3.0-rc.3` 移除 Ralph 组合包 | 可选插件目录删除 `OPT-04`/`OPT-09`，推荐页、图标、文案与 README/`port/dsh.md` 同步删除；CAP-041 `/loop` 由「官方插件」改为「直接映射」(`create_goal`/`schedule_create`/后台任务) |
| 其他升级说明 | subagent results、`parentAgentOptionsForDelegation`、tool registry selector、agent factory/事件、timer `std:timer`、workspace/forge/session-search、JobRegistry detach 等 | 源码与测试不使用这些面；`src/subagent.ts` 保持 `startActivation` 与 `output` 工具定义，typecheck 通过 |
| 依赖与 API 快照 | 依赖 catalog 对齐 `0.4.0-rc.2`，`cordis` `~4.3.0`、`cordis-plugin-loader` `~1.3.0`、`schemastery` `~3.21.0`、React 19、Vite+ 1.12 | `docs/fork/dsh-api-surface.json` 按 `0.4.0-rc.2` 重写；移除的导出均未被本插件导入 |

## 本轮运行时复核（DSH 0.3.0-rc.2 → 0.3.0-rc.3）

本轮只把 DSH 运行时基线从 npm `next` 指向的 `0.3.0-rc.2` 前移到 `0.3.0-rc.3`：`@deepseek-ai/dsh@0.3.0-rc.2` → `@deepseek-ai/dsh@0.3.0-rc.3`。上游 pstack 源未变，67 项能力的 `sourceDigest` 全部沿用。兼容键随基线名前移为 `dsh-0.3.0-rc.3+port-v1`，`engines.dsh` 改为 `>=0.3.0-rc.3`；审核仍为普通更新（`normal`），不构成破坏性变更。

| 变化 | 观察 | 处置影响 |
|:--|:--|:--|
| 被导入的 `@deepseek-ai/*` 类型面 | 22 个被导入包在 rc.2 → rc.3 之间没有删除或改变形状；`dsh-api-surface.json` 按 rc.3 重写后，我们导入的符号仍全部被导出 | 无代码迁移；`node scripts/dsh-api-surface.mjs --check` 通过 |
| 运行时依赖 | `@deepseek-ai/cordis` 4.2.0 未变；`cordis-plugin-loader` 1.2.0 → 1.2.1、`schemastery` 3.20.0 → 3.20.1 随 rc.3 的 peer 解析前移 | catalog 的 `runtime` 行同步 `cordis-plugin-loader`、`schemastery` 与 `dsh-sandbox-policy`、`dsh-typert-protocol` 到 rc.3 对应的版本；`minimumReleaseAgeExclude` 同时补上解析到的 `cordis-plugin-group`/`cordis-plugin-include` 1.2.1 与 `cordis-plugin-loader` 1.2.1、`schemastery` 3.20.1 |
| 标准模式根预设 | `presets/standard.patch.yml` 与 `presets/cordis.patch.yml` 在 rc.2 与 rc.3 之间没有行变化 | `cordis.patch.yml` 与 `tests/fixtures/dsh-0.3.0-rc.1` 基线不变；`node scripts/preset-drift.mjs --fetch` 对 0.3.0-rc.3 报两个预设都匹配 |

## 本轮运行时复核（DSH 0.2.2-rc.5 → 0.3.0-rc.1）

本轮换到 npm `next` 指向的 rc：`@deepseek-ai/dsh@0.3.0-rc.1`。它不是补丁更新，宿主契约与根预设都变了，因此兼容键换到 `dsh-0.3.0-rc.1+port-v1`，`engines.dsh` 改为 `>=0.3.0-rc.1`，`engines.node` 与 CI/devEngines 改为 `>=24.22.3`（该版本的 `engines.node` 是 `^24.22.3 || >=26.13.1`）。

| 变化 | 观察 | 处置影响 |
|:--|:--|:--|
| 工具注册表接口 | `@deepseek-ai/dsh-tools` 的 `ToolRegistry`/`ToolsService` 用 `getAll(scope?)` 取代 `schemas(scope?)`，返回 `ToolDefinition[]`；`register`、`get`、`include` 不变 | `src/host-contract.ts` 的 `ToolsHost` 改用 `getAll`，`src/doctor.ts` 的工具名探测改读 `getAll(exec.agent).map((tool) => tool.name)`；`vp run typecheck` 通过，其余 21 个被导入包的符号仍存在（`node scripts/dsh-api-surface.mjs --check`） |
| 运行时依赖 | `@deepseek-ai/cordis` 4.2.0、`cordis-plugin-loader` 1.2.0、`schemastery` 3.20.0 | catalog 同步到这三版；`@deepseek-ai/*` 仍由宿主提供，不打包 |
| 标准模式根预设 | `tool-fs` 不再带 `config.applyPatch`；`tool-office` 改为 `tool-document`；新增 `tool-cordis`；`preset-standard` 其余行不变 | `cordis.patch.yml` 的 poteto-mode 与 pstack-auto 预设删除 `applyPatch`、改名为 `tool-document`、补 `tool-cordis`；`tests/preset-parity.test.ts` 基线换到 `tests/fixtures/dsh-0.3.0-rc.1` |
| Cordis 预设 | `preset-cordis` 的 `order` 从 4 到 5；`tool-skill` 新增 `config.excludedSkills: [official-plugins, personalized-pages]`；`tool-fs` 同样去掉 `applyPatch` | creator 预设同步 `excludedSkills` 并删除 `applyPatch`；`node scripts/preset-drift.mjs --fetch` 对 0.3.0-rc.1 报两个预设都匹配 |
| 插件工具面 | `@deepseek-ai/dsh-web-app` 的 0.3.0-rc.1 随包提供 `dsh-tool-document` 与 `dsh-tool-cordis` | `pstack_doctor` 的可选插件表与 `port/dsh.md` 的 Office 行按 `tool-document` 名称核对；没有新增插件内补偿 |

`dsh-api-surface.json` 已按 0.3.0-rc.1 重写：我们导入的符号全部仍被导出，新增导出不构成破坏。67 项能力的 DSH 侧判定沿用；标准模式的工具面除上述注册表方法外没有删除。

## 本轮运行时复核（DSH 0.2.2-rc.2 → 0.2.2-rc.5）

本轮只换 DSH 运行时基线，上游 pstack 源未变：`vpx port/scan.mjs --check-lock` 的 67 项 `sourceDigest` 全部沿用，`vpx port/scan.mjs --check port/audit.md` 的 217 条引用全部成立，因此 67 项能力的上游事实与处置不重算，只复核 DSH 侧判定。复核取 rc.5 的 npm 产物与运行时，逐文件比对，不沿用 rc.2 的满足性判断。

- 本插件导入的 22 个 `@deepseek-ai/*` 包 rc.3 → rc.5 只有两处实现差异：`dsh-llm` 的 `lib/types/error.js`、`lib/index.js`，以及 `dsh-api-remotes` 的 `lib/client.js`（typert 信息表重新生成）。类型面唯一变化是 `dsh-llm` 的 `lib/types/error.d.ts` 新增 `CONTENT_REFUSED`。
- 其余包（含 `dsh-tools`、`dsh-subagent`、`dsh-skill`、`dsh-agent`、`dsh-session`、`dsh-settings`、`dsh-working-directory`）逐文件相同，标准模式的工具面与 schema 不变。
- `@deepseek-ai/dsh-official-bundles` 的 rc.3 与 rc.5 逐文件相同，官方插件清单不变，CAP-041、CAP-046、CAP-050 的「官方插件」依据不变。
- `dsh-web-app` 的 `presets/standard.patch.yml` 与 `presets/cordis.patch.yml` 在 rc.3 与 rc.5 逐字节相同；它们比 rc.2 多出 `tool-office`、`skill-filesystem` 的 `customSkillDirs` 与 `tool-subagent-control` 的 `interrupt: false`，本仓根预设已按 rc.5 对齐（见 `cordis.patch.yml` 与 `tests/preset-parity.test.ts`）。

| 变化 | 观察 | 处置影响 |
|:--|:--|:--|
| 官方 DeepSeek 请求强制内容安全审查 | `llm-deepseek` 对每次官方请求带 `safety_check {level: high}`；拒答以 `CONTENT_REFUSED` 上报，该码不在 `retryChoice` 集合内，且失败前已记 billed usage | 不新增能力项：拒答属于模型侧行为，标准模式已按错误返回。插件在 `src/subagent.ts` 的失败摘要里点名该码，说明「已计费、重试同一提示词会再拒、改写或换模型」，poteto-mode 指令同步一句；CAP-001 等子代理派发项的处置与推荐不变 |
| LiveShare 桌面 tunnel worker 改用 `ELECTRON_RUN_AS_NODE` | `dsh-liveshare` 只在桌面端分享链路生效 | 与 pstack 能力无关，67 项均不涉及 |
| Web 端 DeepSeek 模型默认使用服务端 Messages 搜索 | 搜索由 DSH 默认行为决定，不按次收费；其他模型仍走 DeepSeek Search API | 上游 pstack 没有映射 Web 搜索工具，`port/dsh.md` 与任何处置都不需要改 |

本轮不改 `package.json` 的 `engines.dsh`（仍为 `>=0.2.2-rc.2`）与 `baseline.compatibilityKey`：rc.5 没有移除或改变任何被映射的 API，兼容范围不变。运行时复核那一轮把 `baseline.id` 记为 `dsh-0.2.2-rc.5@pstack-0b46ec399d55f2829e88822998f53b84944837d3`，随后两轮 pstack 同步各自前移，当前值为 `dsh-0.2.2-rc.5@pstack-eb55343ae3a4756eb49fee9367d1e870992414b4`，以 `port/audit.lock.json` 为准。

## 处置状态

本轮已确认处置 67 项，沿用 0.15.43 基线以来的处置结论。0.15.43 的普通更新删除了 `check-plan`，其能力此前已标为已移除并从活动 lock 删除，历史只留在 Git 提交里；0.15.44 至 0.15.51 没有删除能力。0.15.49 的 Lean 4 证明编译落在 `Skill`（CAP-004）、`statechart`（CAP-063）、`mise`（CAP-055）、`tlc`（CAP-056）与 `Pele`（CAP-065）的既有处置内；0.15.50 只改这 4 项的措辞与行号。0.15.51 新增 `/no-prose` 并重写 eval playbook，只改 CAP-004、CAP-023、CAP-030、CAP-031、CAP-034 的源 digest；DSH 0.4.0-rc.2 移除 Ralph 后 CAP-041 `/loop` 从「官方插件」调整为「直接映射」，其余处置不变，`直接映射` 36、`官方插件` 2、`插件实现` 21、`舍弃` 8。

- `直接映射`：DSH 标准模式已经提供。
- `官方插件`：启用 DSH 随附的官方插件即可。
- `插件实现`：本插件需要开发，按 `插件要求与验收` 实现。
- `舍弃`：不实现，不宣称等价。

需要补充意见时，在审核清单的 `备注` 列写。

## 审核看板

| 指标 | 数值 |
|:--|--:|
| 能力总数 | 67 |
| 已确认处置 | 67 |
| 待确认处置 | 0 |
| 技能 | 58 |
| 脚本入口 | 4 |
| 引用校验 | 217 |
| 🟢 直接映射 | 36 |
| 🔵 官方插件 | 2 |
| 🟠 插件实现 | 21 |
| 🔴 舍弃 | 8 |

`脚本入口` 只统计随包可执行入口（watch-pr、worktree-audit、log、statechart），不含 Java 测试辅助、Cursor Automations 等运行时能力项。

| 分类 | 能力 | 推荐分布 |
|:--|--:|:--|
| [A 工具](#cat-a) | 12 | 🟢 直接映射 8 · 🟠 插件实现 3 · 🔴 舍弃 1 |
| [B 子代理字段](#cat-b) | 10 | 🟢 直接映射 5 · 🟠 插件实现 5 |
| [C 模型与角色](#cat-c) | 7 | 🟢 直接映射 2 · 🟠 插件实现 5 |
| [D 路径与历史](#cat-d) | 5 | 🟢 直接映射 4 · 🔴 舍弃 1 |
| [E Cursor 平台](#cat-e) | 14 | 🟢 直接映射 9 · 🔵 官方插件 1 · 🟠 插件实现 3 · 🔴 舍弃 1 |
| [F 其他 Cursor 插件](#cat-f) | 6 | 🔵 官方插件 1 · 🟠 插件实现 3 · 🔴 舍弃 2 |
| [G 运行时与脚本](#cat-g) | 13 | 🟢 直接映射 8 · 🟠 插件实现 2 · 🔴 舍弃 3 |

## 按推荐分组

| 推荐 | 数量 | 编号 |
|:--|--:|:--|
| 🟢 直接映射 | 36 | [CAP-002](#cap-002) [CAP-003](#cap-003) [CAP-005](#cap-005) [CAP-006](#cap-006) [CAP-007](#cap-007) [CAP-008](#cap-008) [CAP-009](#cap-009) [CAP-010](#cap-010) [CAP-014](#cap-014) [CAP-018](#cap-018) [CAP-019](#cap-019) [CAP-021](#cap-021) [CAP-022](#cap-022) [CAP-026](#cap-026) [CAP-027](#cap-027) [CAP-030](#cap-030) [CAP-031](#cap-031) [CAP-032](#cap-032) [CAP-034](#cap-034) [CAP-037](#cap-037) [CAP-038](#cap-038) [CAP-040](#cap-040) [CAP-041](#cap-041) [CAP-042](#cap-042) [CAP-043](#cap-043) [CAP-044](#cap-044) [CAP-045](#cap-045) [CAP-047](#cap-047) [CAP-055](#cap-055) [CAP-056](#cap-056) [CAP-057](#cap-057) [CAP-058](#cap-058) [CAP-060](#cap-060) [CAP-061](#cap-061) [CAP-063](#cap-063) [CAP-067](#cap-067) |
| 🔵 官方插件 | 2 | [CAP-046](#cap-046) [CAP-050](#cap-050) |
| 🟠 插件实现 | 21 | [CAP-001](#cap-001) [CAP-004](#cap-004) [CAP-011](#cap-011) [CAP-013](#cap-013) [CAP-015](#cap-015) [CAP-016](#cap-016) [CAP-017](#cap-017) [CAP-020](#cap-020) [CAP-023](#cap-023) [CAP-024](#cap-024) [CAP-025](#cap-025) [CAP-028](#cap-028) [CAP-029](#cap-029) [CAP-035](#cap-035) [CAP-039](#cap-039) [CAP-048](#cap-048) [CAP-049](#cap-049) [CAP-051](#cap-051) [CAP-062](#cap-062) [CAP-065](#cap-065) [CAP-068](#cap-068) |
| 🔴 舍弃 | 8 | [CAP-012](#cap-012) [CAP-033](#cap-033) [CAP-036](#cap-036) [CAP-052](#cap-052) [CAP-053](#cap-053) [CAP-054](#cap-054) [CAP-064](#cap-064) [CAP-066](#cap-066) |

`CAP-066` 视频渲染延期（deferred），不计入本轮实现范围。

## 字段说明

- 🟢 直接映射：DSH Web 标准模式已有对应工具或行为。
- 🔵 官方插件：启用 DSH 随附的官方插件可以补足。
- 🟠 插件实现：需要本插件开发。
- 🔴 舍弃：没有可用的等价能力，不实现。
- ⚪ 待取证：证据不足，需要下一轮确认。
- 💡 推荐：每项给出推荐方案、具体做法和理由，处置以审核结果为准。
- ⚔️ 冲突：同一能力有多套入口时，各入口的重叠与建议主路径。
- 🚧 最终遗留：按推荐方案补足后仍无法消除的限制。

每个小节按事实、缺口、插件要求、冲突、最终遗留、推荐的顺序排列。先知道插件会提供什么，再读冲突，避免遇到尚未介绍的工具名。

## 待确认

当前无待确认项。

<a id="审核清单"></a>

## 审核清单

`处置` 列记录审核结果。未确认项保持 `待审核`，不进入实现。`编号` 可以点击，跳到下面的详细小节。

分类入口：[A 工具](#cat-a) · [B 子代理字段](#cat-b) · [C 模型与角色](#cat-c) · [D 路径与历史](#cat-d) · [E Cursor 平台](#cat-e) · [F 其他 Cursor 插件](#cat-f) · [G 运行时与脚本](#cat-g)

| 编号 | 能力 | 推荐 | 关键缺口 | 处置 | 备注 |
|---|---|---|---|---|---|
| [CAP-001](#cap-001) | Task 子代理调用 | 🟠 插件实现 | 没有一次调用接收全部 Cursor 字段 | 插件实现 | |
| [CAP-002](#cap-002) | 结构化提问 | 🟢 直接映射 | 无 | 直接映射 | |
| [CAP-003](#cap-003) | 待办清单 | 🟢 直接映射 | 没有跳过状态，也没有增量合并 | 直接映射 | |
| [CAP-004](#cap-004) | 技能调用与路由 | 🟠 插件实现 | 被 `disable-model-invocation` 隐藏的技能不能由模型通过 `skill` 工具加载，也没有专用加载工具 | 插件实现 | |
| [CAP-005](#cap-005) | 读取文件 | 🟢 直接映射 | 无 | 直接映射 | |
| [CAP-006](#cap-006) | 写入文件 | 🟢 直接映射 | 无 | 直接映射 | |
| [CAP-007](#cap-007) | 编辑文件 | 🟢 直接映射 | 无 | 直接映射 | |
| [CAP-008](#cap-008) | 内容搜索 | 🟢 直接映射 | 无 | 直接映射 | |
| [CAP-009](#cap-009) | 路径搜索 | 🟢 直接映射 | 无 | 直接映射 | |
| [CAP-010](#cap-010) | 命令执行 | 🟢 直接映射 | `bash` 不保留交互式 TTY 与工作目录状态 | 直接映射 | |
| [CAP-011](#cap-011) | Cursor 内置技能创作 | 🟠 插件实现 | 没有内置的技能创作流程与描述优化循环 | 插件实现 | |
| [CAP-012](#cap-012) | 可视化图表命令 | 🔴 舍弃 | 没有开箱即用的图表命令；社区 `@nagi-ovo/dsh-visualize` 已记录在 `port/dsh.md`，本包不依赖 | 舍弃（社区包已记录） | |
| [CAP-013](#cap-013) | 子代理类型 | 🟠 插件实现 | 默认 profile 的 `subagent` schema 不含 `agent_preset` | 插件实现 | |
| [CAP-014](#cap-014) | 通用子代理 | 🟢 直接映射 | 无 | 直接映射 | |
| [CAP-015](#cap-015) | poteto-agent 预设 | 🟠 插件实现 | DSH 自带预设不包含这个角色，新插件需要提供 `poteto-agent` 预设 | 插件实现 | |
| [CAP-016](#cap-016) | comment-sicko 只读评审预设 | 🟠 插件实现 | 只读靠提示，不靠权限 | 插件实现 | |
| [CAP-017](#cap-017) | 只读子代理 | 🟠 插件实现 | 标准模式没有只读子代理入口 | 插件实现 | |
| [CAP-018](#cap-018) | 执行环境 | 🟢 直接映射 | Cursor 云代理本身按上游排除项舍弃 | 直接映射 | |
| [CAP-019](#cap-019) | 云代理基线分支 | 🟢 直接映射 | 云代理舍弃后，这个字段只对工作树有意义 | 直接映射 | |
| [CAP-020](#cap-020) | 后台子代理 | 🟠 插件实现 | `pstack_subagent` 启动后立即返回，结果以 completion notice 送达；没有 background 字段 | 插件实现 | |
| [CAP-021](#cap-021) | 恢复子代理 | 🟢 直接映射 | 无 | 直接映射 | |
| [CAP-022](#cap-022) | 文件附件 | 🟢 直接映射 | 没有附件对象，只有路径 | 直接映射 | |
| [CAP-023](#cap-023) | Claude 模型 slug | 🟠 插件实现 | 本部署的路由不是 Claude 命名，slug 必须映射到实际路由 | 插件实现 | |
| [CAP-024](#cap-024) | Grok 模型 slug | 🟠 插件实现 | 本部署不提供 Grok 命名路由时必须改用实际路由 | 插件实现 | |
| [CAP-025](#cap-025) | GPT 模型 slug | 🟠 插件实现 | 按实际路由映射 | 插件实现 | |
| [CAP-026](#cap-026) | 继承父模型 | 🟢 直接映射 | 无 | 直接映射 | |
| [CAP-027](#cap-027) | 自动模型 | 🟢 直接映射 | 无 | 直接映射 | |
| [CAP-028](#cap-028) | 角色模型规则文件 | 🟠 插件实现 | 需要一个跨会话可读的角色配置文件 | 插件实现 | |
| [CAP-029](#cap-029) | 角色模型配置流程 | 🟠 插件实现 | 需要插件提供完整的模型列表工具、配置入口与角色映射，对应本地扩展中的插件配置入口与角色模型配置 | 插件实现 | |
| [CAP-030](#cap-030) | Cursor 技能目录 | 🟢 直接映射 | 路径名不同，内容格式兼容 | 直接映射 | |
| [CAP-031](#cap-031) | Cursor 规则文件 | 🟢 直接映射 | 需要把规则内容放进 `AGENTS.md` | 直接映射 | |
| [CAP-032](#cap-032) | Cursor 插件目录 | 🟢 直接映射 | 打包格式不同，需要 DSH 插件包 | 直接映射 | |
| [CAP-033](#cap-033) | Cursor 项目设置 | 🔴 舍弃 | 项目级设置只服务 automations/benny，随 Automations 一起舍弃 | 舍弃 | |
| [CAP-034](#cap-034) | 会话记录 | 🟢 直接映射 | 没有直接暴露 JSONL 路径 | 直接映射 | |
| [CAP-035](#cap-035) | Cursor Automations | 🟠 插件实现 | 定时用 `schedule_create`，事件用官方 webhook，本地生命周期用社区 `dsh-automations`；配方见 `docs/automations.md` | 插件实现 | |
| [CAP-036](#cap-036) | Routine 调用 | 🔴 舍弃 | 随 Automations 一并舍弃 | 舍弃 | |
| [CAP-037](#cap-037) | Slack 检索 | 🟢 直接映射 | 只有用户自行配置 Slack MCP 才可用 | 直接映射 | |
| [CAP-038](#cap-038) | Bugbot 评审 | 🟢 直接映射 | Bugbot 专属步骤舍弃，普通评审线程照常处理 | 直接映射 | |
| [CAP-039](#cap-039) | Cursor 云代理 | 🟠 插件实现 | 不提供机器，只提供远端目标注册表与派发接口 | 插件实现 | |
| [CAP-040](#cap-040) | 内置 PR 工具 | 🟢 直接映射 | 无 | 直接映射 | |
| [CAP-041](#cap-041) | 循环命令 | 🟢 直接映射 | 接口不同，语义接近 | 直接映射 | |
| [CAP-042](#cap-042) | 插件安装与管理 | 🟢 直接映射 | 命令名不同，能力具备 | 直接映射 | |
| [CAP-043](#cap-043) | 项目验证技能 | 🟢 直接映射 | 生成路径从 `.cursor/skills` 改为 `.agents/skills` | 直接映射 | |
| [CAP-044](#cap-044) | 计划模式 | 🟢 直接映射 | 无 | 直接映射 | |
| [CAP-045](#cap-045) | MCP 连接 | 🟢 直接映射 | 需要用户提供服务器配置与凭证 | 直接映射 | |
| [CAP-046](#cap-046) | Webhook 接收 | 🔵 官方插件 | 官方 `@deepseek-ai/dsh-webhook` 加 provider 适配器把已验证投递变成会话；只有 GitHub 适配器 | 官方插件 | |
| [CAP-047](#cap-047) | Tailscale 暴露页面 | 🟢 直接映射 | 宿主 `--host <tailnet-ip> --public-url` 绑具体接口地址；`0.0.0.0` 在加载时被拒绝 | 直接映射 | |
| [CAP-048](#cap-048) | cursor-team-kit 插件 | 🟠 插件实现 | 三份技能是 cursor-team-kit 的 MIT 指令文件，仓库默认没有 | 插件实现 | |
| [CAP-049](#cap-049) | UI 控制技能 | 🟠 插件实现 | 需要外部 `agent-browser` 技能 | 插件实现 | |
| [CAP-050](#cap-050) | CLI 控制技能 | 🔵 官方插件 | 没有现成的 control-cli 技能，DSH 标准模式也没有 TUI 驱动技能 | 官方插件 | |
| [CAP-051](#cap-051) | 代码去噪技能 | 🟠 插件实现 | `deslop` 属于 `cursor-team-kit`，pstack 仓库和 DSH 标准模式都没有这份技能 | 插件实现 | |
| [CAP-052](#cap-052) | Graphite CLI | 🔴 舍弃 | 上游明确非必需 | 舍弃 | |
| [CAP-053](#cap-053) | Origin forge CLI | 🔴 舍弃 | 本机没有 `origin` | 舍弃 | |
| [CAP-054](#cap-054) | Bun 运行时 | 🔴 舍弃 | `watch-pr` 已由 runtime TypeScript 经 `pstack_script` 用 Host Node 运行，不需要 Bun | 舍弃 | |
| [CAP-055](#cap-055) | mise 工具管理器 | 🟢 直接映射 | 首次运行需要网络与管理器可用 | 直接映射 | |
| [CAP-056](#cap-056) | TLC 模型检查器 | 🟢 直接映射 | 需要网络与 mise | 直接映射 | |
| [CAP-057](#cap-057) | Java 运行时 | 🟢 直接映射 | 需要网络与 mise 才能安装首选版本 | 直接映射 | |
| [CAP-058](#cap-058) | GitHub CLI | 🟢 直接映射 | 无 gh 凭证时 PR 步骤不可用 | 直接映射 | |
| [CAP-060](#cap-060) | watch-pr 脚本 | 🟢 直接映射 | 需要 Bun、网络与 gh 登录 | 直接映射 | |
| [CAP-061](#cap-061) | worktree-audit 脚本 | 🟢 直接映射 | 无 | 直接映射 | |
| [CAP-062](#cap-062) | 决策日志脚本 | 🟠 插件实现 | 只出货 `log.mjs`，经 `pstack_script` 的 `log` 入口调用 | 插件实现 | |
| [CAP-063](#cap-063) | statechart 脚本树 | 🟢 直接映射 | 依赖 Bun 或 Node 的 TypeScript 执行、mise、TLC、Java 与网络 | 直接映射 | |
| [CAP-064](#cap-064) | 依赖安装器 | 🔴 舍弃 | `watch-pr` 依赖在构建期内联，dist 与 `script-registry` 都没有 `bootstrap.ts` | 舍弃 | |
| [CAP-065](#cap-065) | Pele 图表渲染 | 🟠 插件实现 | `pstack_chart` 把 `chart.mmd` 画成 SVG，不依赖 Mermaid 或浏览器 | 插件实现 | |
| [CAP-066](#cap-066) | 视频渲染 | 🔴 舍弃 | 延期（deferred），不在本轮范围；需要视频时由用户使用外部工具 | 舍弃 | |
| [CAP-067](#cap-067) | 性能测量 工具链 | 🟢 直接映射 | 本机缺少 `py-spy` | 直接映射 | |
| [CAP-068](#cap-068) | Custom Mode 自定义模式 | 🟠 插件实现 | 标准模式没有常驻技能的根 preset | 插件实现 | |

## 判定顺序

每项能力按以下顺序取第一个可行层级，不允许跳级。

1. DSH Web 标准模式已经提供的工具或行为。
2. DSH 随附但默认未启用的官方插件。
3. 本插件需要开发的能力。
4. 三项都不能满足时记录为舍弃或不支持。

## 本轮变化（DSH 0.3.0-rc.2 → 0.3.0-rc.3）

普通更新，兼容键随基线名移到 `dsh-0.3.0-rc.3+port-v1`。上游 pstack 源未变（提交 `aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb`，pstack 0.15.51），`vpx port/scan.mjs --check-lock` 67 项 `sourceDigest` 全部沿用，没有新增、删除或改名能力。

| 变化 | 观察 | 处置影响 |
|:--|:--|:--|
| DSH 运行时前移 | npm `next` 指向的 `0.3.0-rc.2` 前移到 `0.3.0-rc.3`；catalog 的 22 个 `@deepseek-ai/dsh-*` 条目、`engines.dsh`、`port/audit.lock.json` 基线同步 | `engines.dsh` 改为 `>=0.3.0-rc.3`，兼容键 `dsh-0.3.0-rc.3+port-v1`；`baseline.transition` 为 `normal`，`baseline.previous` 指向 `dsh-0.3.0-rc.2@pstack-aa9d1dfe...` |
| 被导入包的类型面 | 24 个 `@deepseek-ai/*` 包的 rc.2 与 rc.3 tarball 逐文件比对：`dsh-working-directory` 的 `.d.ts` 与源码各改一条文档注释，`dsh-tools` 只改 README，`dsh-agent-preset` 的 `dsh-doc` reference 与 `dsh-api-remotes` 的生成远端 schema 有变化；除此之外 `.d.ts` 相同 | 插件只对 `dsh-api-remotes` 做纯类型导入，`dsh-working-directory` 的注释不涉及导出签名；无源码迁移，`dsh-api-surface.json` 按 rc.3 重写，`--check` 通过 |
| 标准模式与 Cordis 根预设 | `presets/standard.patch.yml` 与 `presets/cordis.patch.yml` 在 rc.2 与 rc.3 之间逐字节相同 | `cordis.patch.yml` 与 `tests/fixtures/dsh-0.3.0-rc.1` 基线不变 |

`baseline.id` 更新为 `dsh-0.3.0-rc.3@pstack-aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb`，`baseline.previous` 指向 `dsh-0.3.0-rc.2@pstack-aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb`，`transition` 为 `normal`，兼容键 `dsh-0.3.0-rc.3+port-v1`。

## 本轮变化（0.15.50 → 0.15.51）

普通内容更新，兼容键不变（兼容键的移动来自同一轮的 DSH 0.3.0-rc.1 基线）。上游提交 `aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb`（pstack 0.15.51）只有一个提交 `feat(pstack): add /no-prose skill, eval playbook controls, and /reframe recipe (#1422)`。

| 变化 | 观察 | 处置影响 |
|:--|:--|:--|
| 新增 `/no-prose` 技能 | `skills/no-prose/SKILL.md` 46 行：清点 agent 面向的 Markdown，把可机械执行的断言落成代码、类型、lint 或测试，删除死散文，必要时按 eval playbook 做三臂盲测 | 落在既有 `Skill`（CAP-004）处置内；`port/generate.mjs` 自动补 DSH 适配行，随包提供，不新增能力项 |
| eval playbook 重写 | `skills/poteto-mode/playbooks/eval.md` 的盲测流程增加预注册、确定性检查、`k >= 2` 重复试验、顺序交换与 intention-to-treat | `port/patches/skills.md` 的 `Find` 改为覆盖新步骤 6 整段，替换文案同步；生成器 `--check` 通过 |
| 入口与指南 | `README.md`、`skills/poteto-help/SKILL.md`、`skills/poteto-help/references/recipes.md`、`docs/guide/09-make-it-yours.md` 各加一行 `/no-prose` 入口 | poteto-help 的引用行号前移；`port/audit.md` 的 15 条过期引用按新行号更新 |
| 扫描结果 | `vpx port/scan.mjs --check-lock` 只有 CAP-004（`Skill`）、CAP-023（`claude-slug`）、CAP-030（`.cursor/skills`）、CAP-031（`.cursor/rules`）、CAP-034（`agent-transcripts`）的 `sourceDigest` 变化，其余 67 项源未变 | 5 项按新基线重取证据后处置与推荐不变；没有新增、删除或改名能力 |

`baseline.id` 更新为 `dsh-0.3.0-rc.1@pstack-aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb`，`baseline.previous` 指向 `dsh-0.2.2-rc.5@pstack-eb55343ae3a4756eb49fee9367d1e870992414b4`，`transition` 为 `breaking`，兼容键 `dsh-0.3.0-rc.1+port-v1`。

## 本轮变化（0.15.49 → 0.15.50）

普通更新，兼容键不变。上游提交 `eb55343ae3a4756eb49fee9367d1e870992414b4`（pstack 0.15.50）只有一个提交 `docs(pstack): tighten statechart skill prose (#1389)`，改动集中在 4 个文件：`pstack/.cursor-plugin/plugin.json` 与 `pstack/plugin.json` 的版本号，`pstack/skills/statechart/SKILL.md`（正文按短句重写，134 行改动），以及 `pstack/skills/statechart/references/render.md`（12 行改动）。没有新增、删除或改动脚本，没有新增能力词条。

`vpx port/scan.mjs --check-lock` 只有 CAP-055（`mise`）、CAP-056（`tlc`）、CAP-063（`statechart`）、CAP-065（`Pele`）的 `sourceDigest` 变化，其余 63 项源未变，按能力 key 与 `sourceDigest` 直接沿用。扫描器仍覆盖 116 个 Markdown 文件与 71 个脚本或配置文件，与上一轮相同。

| 变化 | 观察 | 处置影响 |
|:--|:--|:--|
| `statechart` 技能正文改为短句 | `skills/statechart/SKILL.md` 全篇重写：`description` 改为「Check a TLA+ model with TLC or a Lean 4 proof and draw it as Mermaid」；`Run`、`TLA+ workflow`、`Lean 4 workflow`、`Show the chart`、`Hand off` 五节都换成更短的句子，语义不变 | CAP-063 标为待复核后按新基线复核：`statechart` 的入口、参数、退出码与产物都没有变，本仓经 `pstack_script` 的 `statechart` id 调用，处置与推荐不变 |
| 工具链与 mise 段落拆分重排 | `skills/statechart/SKILL.md:23` 起 「The first TLA+ run installs TLC and Java with mise and needs network access」，`skills/statechart/SKILL.md:38` 起 「Toolchain lookup checks `LEAN_SYSROOT`…」；旧版 25 行的同一句移到 23 行，38 行的分号改成句号 | CAP-055 与 CAP-056 的引用按新行号更新，`mise` 仍是唯一自动安装通道，处置与推荐不变 |
| Lake 包段落改写 | `skills/statechart/SKILL.md:39` 改为 「Runs on a Lake package call `lake setup-file` in place…」，由陈述行为改为按「先复制到临时目录」的操作指引 | 本仓的 `port/patches/skills.md` 已在该段落之后补「独立文件不能有 `import`」一条，`Find` 改为覆盖整段新原文，否则生成器逐字节失配 |
| 渲染段落改写 | `skills/statechart/SKILL.md:129` 由 「Render charts with Pele. When the operator asks…」改为「Render charts with Pele per `references/render.md` when…」。上游仍把 Pele 当唯一渲染器 | CAP-065 的引用改指 129 行；`port/patches/skills.md` 的 `Find` 改为整段新原文，替换文案不变，仍指向 `pstack_chart` |
| `references/render.md` 首段落改为操作步骤 | `skills/statechart/references/render.md:3` 起把安装 Pele、按 `.mmd` 命名写 SVG、传 `render` 选项与 `PeleError` 处理写成一句短口令，`Colors` 一节把三种标记规则合并成一段 | 本仓用 `port/overrides/skills/statechart/references/render.md` 整份覆盖，不经过该段落，无需改动；该文件仍能画 TLA+ 与 Lean 4 两个子集 |
| 版本号 | `pstack/plugin.json` 与 `pstack/.cursor-plugin/plugin.json` 由 0.15.49 升到 0.15.50 | 两份 README 的徽章与兼容表、`FORK.md`、`docs/fork/STATUS.md`、`docs/fork/COMPATIBILITY.md`、`docs/fork/AUDIT.md` 同步到 0.15.50；`docs/fork/upstream-base.json` 记录的是 l246804 仓库的 release tag，不是 pstack 版本，本轮不动 |

本轮不改 `package.json` 的 `engines.dsh`（仍为 `>=0.2.2-rc.2`）与 `baseline.compatibilityKey`（仍为 `dsh-0.2.2-rc.2+port-v1`）：0.15.50 没有新增、删除或改变任何被映射的能力。`baseline.id` 更新为 `dsh-0.2.2-rc.5@pstack-eb55343ae3a4756eb49fee9367d1e870992414b4`，`baseline.previous` 指向 `dsh-0.2.2-rc.5@pstack-4d5593ed7f5d978ab643800443aad3d8c131d289`。

## 本轮变化（0.15.48 → 0.15.49）

普通更新，兼容键不变。上游提交 `4d5593ed7f5d978ab643800443aad3d8c131d289`（pstack 0.15.49）只做一件事：给 `/statechart` 增加 Lean 4 证明编译。技能正文按 TLA+ 与 Lean 4 两条工作流重写，`references/render.md` 增加 Lean 流程图配色，并新增 `scripts/lean/` 下的 TypeScript 分析流水线、`Extract.lean` 取数脚本与语料测试。`vpx port/scan.mjs --check-lock` 只有 CAP-004（`Skill`）、CAP-055（`mise`）、CAP-056（`tlc`）、CAP-063（`statechart`）、CAP-065（`Pele`）源 digest 变化，其余 67 项源未变，按能力 key 与 `sourceDigest` 直接沿用。扫描器仍为 116 个 Markdown 文件，脚本或配置从 50 个增至 73 个，多出的是 `skills/statechart/scripts/lean/` 下的 21 个 `.ts` 模块（`Extract.lean` 没有扩展名也不可执行，不进扫描）。

| 变化 | 观察 | 处置影响 |
|:--|:--|:--|
| Lean 4 证明编译 | `skills/statechart/SKILL.md:28` 起新增 Lean 4 用法：`statechart FILE.lean THEOREM [--view FILE] [--tactics] [--out DIR]`，输出 `lemmas.mmd`、`proof.mmd`、`report.md`、`facts.json`；退出码 0/1/2/130/143 分证明干净、审计发现、参数或工具错误、信号终止。`skills/statechart/scripts/statechart.ts:11` 起的命令行按第一个位置参数是否为 `.lean` 分派，`skills/statechart/scripts/worker.ts` 增加 `lean` 分支 | 不新增能力：全部落在 CAP-004（`Skill`）、CAP-063（`statechart`）与 CAP-065（`Pele` 的替代 `pstack_chart`）的既有处置内，TLA+ 路径不变。生成树按上游原样收录；本仓 `runtime/skills/statechart/scripts` 同步移植 `lean/` 的 21 个模块，见下方「随包运行时」一行 |
| Lean 工具链查找 | `skills/statechart/scripts/lean/run.ts:210` 报「Lean on PATH is …」；`skills/statechart/scripts/lean/toolchain.ts:49` 只接受 `v4.34.1`，其余 pin 以 2 退出；`skills/statechart/scripts/lean/run.ts:230` 起依次查 `LEAN_SYSROOT`、PATH 上的 `lean`/`lake`、`mise` 的 `http:lean` | CAP-055 标为待复核后按新基线复核：mise 仍是 Lean 与 TLC/Java 的唯一自动安装通道，处置与推荐不变。`port/dsh.md` 与 `port/dsh.zh.md` 的 `statechart` 行补充 Lean 前提与缺失时的退出码 2 |
| Lean 4 与 TLA+ 共用一条技能入口 | `skills/poteto-help/SKILL.md:93` 与 `README.md:157` 的技能描述改为「TLA+ 模型或 Lean 4 证明」，`skills/create-formal-verification-skill/SKILL.md:19`、`skills/create-formal-verification-skill/SKILL.md:35` 仍只点名 TLA+ | CAP-004 的引用改指 `skills/poteto-help/SKILL.md:93`；CAP-056 的引用沿用 `skills/create-formal-verification-skill/SKILL.md:19` 并新增 `skills/poteto-help/SKILL.md:93`，因为帮助表这一行现在同时提到 TLA+ 与 Lean 4。处置与推荐不变 |
| 旧「用户」措辞改为「operator」 | `skills/statechart/SKILL.md` 与 `skills/statechart/references/render.md` 全篇把 `the reader` / `the user` 改为 `the operator` | 纯措辞变化；`port/patches/skills.md` 的渲染段 `Find` 已按新原文整段替换，否则生成失败 |
| 启动器段落改写 | `skills/statechart/SKILL.md:13` 改为「run it with a runtime that executes TypeScript」并列出 Node 22.18–22.x、23.6+、Bun 1.1.5+、Deno 2.0+ 与原生 Windows 命令；同一段前移后与旧原文不再逐字节一致 | `port/patches/skills.md` 的启动器 `Find` 改为新段落并整段替换为 `pstack_script` 说明；本仓从不经过该启动器，补丁只负责删去不适用的 Bun/Deno/Windows 指引，并补上 Lean 工具链前提 |
| `references/render.md` 按图表类型分组 | `skills/statechart/references/render.md:3` 改称 `the operator`，`skills/statechart/references/render.md:9` 把 `.mmd` 与配色规则拆成 TLA+（`stateDiagram-v2`）与 Lean 4（`flowchart TD`，新增 `target`/`goalRoot`/`sorry`/`error`/`native` 等类）两段 | 本仓用 `port/overrides/skills/statechart/references/render.md` 整份覆盖，改为 `pstack_chart` 版本，并说明它能画 Lean 流程图子集、不实现 Pele 的 `--pele-*` 主题变量 |
| Pele 仍是唯一渲染器 | `skills/statechart/SKILL.md:134` 的「Render charts with Pele」一句未变含义，只把 `user` 改为 `operator` | CAP-065 标为待复核后按新基线复核：`pstack_chart` 解析语料里的 Lean `flowchart TD`（`[]`/`()`/`{{}}`/`(())`/`([])` 节点、`-->` 与 `==>` 边、`classDef`/`class`、`subgraph`），`tests/chart.test.ts` 把 `lean-corpus` 的 19 份图表全部解析并渲染，插件实现与推荐不变 |
| TLC 调用位置不变 | `skills/statechart/scripts/run.ts:189` 至 `skills/statechart/scripts/run.ts:198` 仍用 mise 装 `java@temurin-25` 与 TLC；`skills/statechart/scripts/backends/report.ts:135` 仍点名 `tlc-<rule>.out` | CAP-056 的引用按新行号保留，能力与处置不变 |
| 上游测试语料 | 新增 `skills/statechart/scripts/test/lean-corpus/`（10 组 `facts.json` 与 19 份期望图表）与 7 个 Lean 测试文件；`skills/statechart/scripts/test/lean-render.test.ts`、`skills/statechart/scripts/test/lean-attribute.test.ts` 引入 `fast-check`，`skills/statechart/scripts/package.json` 已把它列为 devDependency | 测试目录不在扫描范围。本仓没有安装 `fast-check`，这两个文件不在本仓执行；随包测试用 `runtime/skills/statechart/scripts/statechart.test.ts` 的语料重放用例，`test:runtime` 在门禁里执行它，`LEAN_SYSROOT` 用例在装有 `v4.34.1` 的环境跑真实取数 |
| 随包运行时 | 生成树的 `statechart` 脚本目录会被 `runtime/` 的编译产物整份替换，`Extract.lean` 不是编译产物，装包后会消失 | `runtime/skills/statechart/scripts/` 移植 Lean 命令行、worker 分支与 21 个模块（`lean/index.ts` 是唯一入口）；`scripts/runtime-skills.mjs` 的 `RUNTIME_DROPPED_FILES.statechart` 声明 `lean/Extract.lean`，`scripts/replace-runtime-scripts.mjs` 删除目录后把它从生成树复制回随包目录，`tests/runtime-shipping.test.ts` 在构建后断言它存在。`STATECHART_HOSTED_EXTRACTOR=1` 的取数路径把源文件复制进临时目录、写入 `bareSetup` 的 `setup.json`、按 `lean-toolchain` 定版本再运行 `Extract.lean`；带 `import` 的文件没有包就没有搜索路径，该路径以 2 说明原因。`lemmas.mmd`/`proof.mmd` 由 `pstack_chart` 渲染，`tests/chart.test.ts` 解析并渲染 `lean-corpus` 的 19 份图表 |
| 插件版本号 | `plugin.json` 与 `.cursor-plugin/plugin.json` 由 0.15.48 改为 0.15.49 | 生成树的 `pstack/plugin.json` 随生成器刷新；兼容表由 `port/release-compatibility.ts` 同步 |

## 上游适配结论

上游 `docs/harness/claude-code.md` 共 67 行，只处理四类内容。

1. 工具名替换。`Task` 换成 `Agent`，`AskQuestion` 换成 `AskUserQuestion`，`Grep` 与 `Glob` 在没有对应工具时改用 `rg`。
2. 子代理字段替换。写清 `subagent_type`、`readonly`、`environment`、`cloud_base_branch`、`run_in_background`、`resume`、`file_attachments` 的去向。
3. 模型与路径替换。Claude slug 换成 `opus`、`sonnet`、`haiku`，规则文件换到 `~/.claude/rules/pstack-models.md`，技能与插件目录换到 `.claude/`。
4. Cursor-only 能力排除。第 58 至 67 行列出 Cursor Automations、Bugbot、Cursor cloud agents、内置 PR tool，要求用一行 `Skipped in Claude Code: <step>. <reason>.` 记录后继续，不停止、不追问、不重试。内置 PR tool 改用 `gh` 等 forge 命令，不算跳过。

`/loop` 与 `create-skill` 是 Cursor 内置能力，claude-code.md 没有为它们写映射行。技能里依赖它们的地方在 Claude Code 上没有替代路径。脚本在适配文档中完全没有出现，上游也没有为脚本提供运行时替代，脚本的环境要求只能在技能正文和 README 里说明。

本仓库采用同样的边界。DSH 有对应能力的，按标准模式或官方插件映射。DSH 没有的，按舍弃处理并写入 `dsh.md`。不为 Cursor 云服务或平台能力编造等价物。

## 本轮变化（0.15.46 → 0.15.48）

普通更新，兼容键不变。上游提交 `9e278fe4d4ecd8bfe98b1b79bf4be662efb338cc`（pstack 0.15.48）跨过中间版本号 0.15.47，`upstream/cursor-plugins` 的 `pstack/` 树只有这一个提交的变化：新增 `/reframe` 技能，在 `poteto-help` 与引导页登记，并在技能正文里列出模糊描述可能指向的两三个问题。`vpx port/scan.mjs --check-lock` 只有 CAP-004（`Skill`）`sourceDigest` 变化，其余 66 项源未变，按能力 key 与 `sourceDigest` 直接沿用。逐个比较能力行后，除 `Skill` 外的变化只是行号位移，来自 `README.md`、`docs/guide/02-poteto-mode.md` 与 `skills/poteto-help/SKILL.md` 在表格前插入的新内容；扫描器变为 116 个 Markdown 文件与 50 个脚本或配置文件，多出的是 `skills/reframe/SKILL.md`。

| 变化 | 观察 | 处置影响 |
|:--|:--|:--|
| 新增 `reframe` 技能 | `skills/reframe/SKILL.md` 的 frontmatter 为 `disable-model-invocation: true`，正文只使用文件读取与检索、以及打开引用链接确认用法，不调用 `Task`、`AskQuestion`、`TodoWrite` 或任何脚本 | 不新增能力：全部落在 CAP-004（`Skill`）、CAP-005（`Read`）与 CAP-039（Web 检索）的既有处置内。生成器按 `disable-model-invocation` 收录进生成树，技能表自动多一条，不需要改 `port/dsh.md` |
| `poteto-help` 多一行指引 | `skills/poteto-help/SKILL.md:71` 新增 `/reframe` 的路由行，其余文本未变 | CAP-004 的引用行号后移一行并改指向该行；处置与推荐不变 |
| 引导页与 README 登记 `/reframe` | `docs/guide/02-poteto-mode.md:77` 至 `skills/reframe/SKILL.md` 的示例段、`README.md:130` 的技能表行 | 生成树按上游原样收录；`port/patches/readme.md` 与 `port/patches/guide.md` 的 `Find` 段落未被上游改写，补丁继续逐字节命中，不需要调整 |
| 插件版本号 | `plugin.json` 与 `.cursor-plugin/plugin.json` 由 0.15.46 改为 0.15.48 | 生成树的 `pstack/plugin.json` 随生成器刷新；兼容表由 `port/release-compatibility.ts` 同步 |

## 本轮变化（0.15.44 → 0.15.46）

普通更新，兼容键不变。上游提交 `0b46ec399d55f2829e88822998f53b84944837d3`（pstack 0.15.46）跨过中间版本号 0.15.45，pstack 树经历 `dd24b67` 与 `0b46ec3` 两个提交的变化：`/statechart` 在原生 Windows 上不再依赖 `/bin/sh`，并让 TLC 的 `\r\n` 行尾不再掩盖被破坏的规则；同时把 Gemini 面板席位的默认档位抬到 `xhigh`。`vpx port/scan.mjs --check-lock` 只有 CAP-023（`claude-slug`）与 CAP-063（`statechart`）源 digest 变化，其余 66 项源未变，按能力 key 与 `sourceDigest` 直接沿用。扫描器变为 115 个 Markdown 文件与 50 个脚本或配置文件，多出的两个是新增的 `scripts/janitor.ts` 与 `scripts/kill.ts`。

| 变化 | 观察 | 处置影响 |
|:--|:--|:--|
| 行读取按 `\r?\n` 切分 | `skills/statechart/scripts/frontends/dot.ts:38` 新增 `splitLines`，`skills/statechart/scripts/run.ts:58`、`skills/statechart/scripts/run.ts:61`、`skills/statechart/scripts/run.ts:137`、`skills/statechart/scripts/run.ts:140` 改用它 | CAP-063 标为待复核后按新基线复核，属于脚本内部修复，处置与推荐不变 |
| janitor 与进程组终止脱离 `/bin/sh` | 新增 `skills/statechart/scripts/kill.ts:3`（Windows 用 `taskkill`，其余平台 `process.kill(-pid)`）与 `skills/statechart/scripts/janitor.ts:4`；`skills/statechart/scripts/statechart.ts:119` 的 janitor 改为用当前 Node 启动 `janitor.ts`，并在 worker 退出后补写 `exited` | CAP-063 复核；`janitor.ts` 只在 Windows 上对已退出的 worker 跳过终止，其余平台语义与旧 shell 版一致。随包树运行的是 `runtime/` 的编译产物，因此 `runtime/skills/statechart/scripts` 同步移植并新增 `janitor.ts`/`kill.ts`，由 `runtime:check` 守住 |
| `java` 与 `mise` 以 `windowsHide` 启动 | `skills/statechart/scripts/run.ts:85` 的 `runChild` 增加 `windowsHide: true`，临时目录同时设置 `TEMP` 与 `TMP` | CAP-055、CAP-057 的引用行号随之下移，能力本身不变 |
| 原生 Windows 运行方式写入技能正文 | `skills/statechart/SKILL.md:19` 说明 `scripts/statechart` 是 POSIX shell 启动器，原生 Windows 用 `node --disable-warning=ExperimentalWarning scripts/statechart.ts`（Node 22.18–22.x 或 23.6+） | 本仓走 `pstack_script` 的 `statechart` id，不经过该启动器，也不进入 Windows 分支；`port/patches/skills.md` 的 `Find` 文本仍与上游一致，暂不触发新适配 |
| 新增 Windows 行尾回归 | `skills/statechart/scripts/test/cli.test.ts`、`skills/statechart/scripts/test/messages.test.ts` 新增语料重放 | 测试目录不在扫描范围；本仓 `runtime/skills/statechart/scripts/statechart.test.ts` 补充 `splitLines` 的 CRLF 用例，构建后由 `test:runtime` 执行 |
| Gemini 面板席位默认改为 `gemini-4-neon-xhigh` | `skills/arena/SKILL.md:17`、`skills/arena/SKILL.md:28`、`skills/poteto-mode/SKILL.md:92`、`skills/setup-pstack/SKILL.md:64`、`skills/setup-pstack/SKILL.md:65`、`skills/setup-pstack/SKILL.md:67` 的默认 slug 由 `gemini-4-neon-high` 改为 `gemini-4-neon-xhigh` | CAP-023 标为待复核后按新基线复核，处置与推荐不变；`src/native-text.ts` 已按 `gemini-4-*` 家族匹配，`xhigh` 规则与测试早已覆盖，无需改代码 |
| 面板席位按预算取档 | `skills/poteto-mode/SKILL.md:96` 由「never runs above `gemini-4-neon-high`」改为「runs at `gemini-4-neon-xhigh` unless its line names another level」；`skills/setup-pstack/SKILL.md:38` 说明 Gemini 4 Neon 有 `low` 到 `xhigh` 的 slug、面板角色按预算取 `xhigh`/`high`/`medium` | CAP-029 的既有处置覆盖；本仓覆盖版只写 `inherit-parent`，角色档位由 `src/budget.ts` 计算，不引入 slug 迁移步骤 |
| 旧规则迁移扩到 `gemini-4-neon-high` | `skills/setup-pstack/SKILL.md:20` 把面板角色里的 `gemini-4-neon-high` 也算旧默认，逐条换成 `gemini-4-neon-xhigh`，其他档位的 Neon 条目视为用户选择并保留 | 走 CAP-029 的迁移流程；`port/dsh.md` 与 `port/dsh.zh.md` 的「旧 Gemini 面板条目」一句已按「当前版本之外的 `gemini-4-*` slug」表述，对新旧默认都成立，不改 |
| `docs/harness/claude-code.md` 同步换 slug | `docs/harness/claude-code.md:46` 的默认映射表 | 上游的 Claude Code 适配文档，不进入生成树；只体现 CAP-023 与 CAP-029 的既有处置，不新增能力 |
| 上游 README 业务插件条目更新 | `third_party/quickbooks-online` 与根 `README.md` 的 QuickBooks 说明 | 不进入本仓移植范围，无影响 |

## 本轮变化（0.15.43 → 0.15.44）

普通更新，兼容键不变。上游提交 `e58dd043600587dbaf58ba315e7f2b38373eeb43` 只做一件事：把 Gemini 面板席位从 `gemini-4-carbon-*` 换成 `gemini-4-neon-*`。`vpx port/scan.mjs --check-lock` 只有 CAP-023（`claude-slug`）源 digest 变化，其余 67 项源未变，按能力 key 与 `sourceDigest` 直接沿用。扫描器仍为 115 个 Markdown 文件与 48 个脚本或配置文件。

| 变化 | 观察 | 处置影响 |
|:--|:--|:--|
| 面板席位默认模型换为 `gemini-4-neon-high` | `skills/arena/SKILL.md:17`、`skills/arena/SKILL.md:28`、`skills/poteto-mode/SKILL.md:92`、`skills/setup-pstack/SKILL.md:64`、`skills/setup-pstack/SKILL.md:65`、`skills/setup-pstack/SKILL.md:67` 的默认 slug 由 `gemini-4-carbon-high` 改为 `gemini-4-neon-high` | CAP-023 标为待复核后按新基线复核，处置与推荐不变；`src/native-text.ts` 的 slug 转译规则改为按版本位匹配 `gemini-4-*`，测试同步 |
| Gemini 上限不再是该 slug 本身 | `skills/poteto-mode/SKILL.md:96` 由「never runs above `gemini-4-carbon-high`, its top slug」改为「never runs above `gemini-4-neon-high`」，删去「top slug」的说法，因为 Neon 另有 `xhigh` slug | 与无路由高于 `xhigh` 的预算规则一致；CAP-023 与 CAP-029 的既有处置覆盖，无新增能力 |
| 旧规则迁移 | `skills/setup-pstack/SKILL.md:20` 新增一段：面板角色里 `gemini-4-neon-*` 以外的 `gemini-4-*` 条目算旧默认，逐条换成 `gemini-4-neon-high` 并告知用户 | 属于 setup-pstack 的迁移流程，走 CAP-029；本仓的中文覆盖版跳过上游 slug 步骤，见该小节 |
| `docs/harness/claude-code.md` 同步换 slug | `docs/harness/claude-code.md:46` 的默认映射表 | 上游的 Claude Code 适配文档，不进入生成树；只体现 CAP-023 与 CAP-029 的既有处置，不新增能力 |

## 本轮变化（0.15.42 → 0.15.43）

普通更新。上游提交 `2f87c854fe3e2fcda44ca86b46ede35aad3c46b7` 做了三件事：把大量技能正文缩短、删除几项能力、调整默认模型路由。按 `port/AGENTS.md` 的审核继承规则，39 项源变化重新比对，其余 29 项源未变直接沿用。

| 变化 | 观察 | 处置影响 |
|:--|:--|:--|
| `check-plan.mjs` 及其测试删除 | multi-phase-plan 改为五步、不再运行脚本，上游其他文件也不再引用它 | CAP-059 标为已移除并从活动 lock 删除；`pstack_script` 入口由五个减为四个 |
| `reflect` 去掉三个评审者与 synthesizer | `skills/reflect/SKILL.md` 变为单文件、无子代理 | CAP-001、CAP-014 等派发能力的 `使用位置` 更新；不再有 reflect 专属角色 |
| `architect` 缩短为一段 brief 加 arena 路由 | `skills/architect/SKILL.md` 删除 runner prompt、红旗清单与 rationale 模板 | CAP-015 等位置更新；不再有 `architect runners` 角色 |
| `orchestrate` playbook 删除 | 编程规模的工作改走 figure-it-out | CAP-039 与 playbook 索引更新，无新增能力 |
| `worker.md` 新增 | 启动子代理时首行要求读该文件 | 走现有 `pstack_skill` 资源读取，CAP-004 覆盖 |
| 默认路由改为 Opus 优先，上限 `xhigh` | `hardest tasks`、`reflect tooling`、`reflect judgment, divergent, synthesizer`、`architect runners` 四个角色退休；`# defaults: 3`；`unlimited` 预算撤销；`arena cross-judge pool` 去掉 Fable 位 | CAP-029 的推荐与要求按新角色集更新；`# defaults: 2` 的旧文件按迁移规则处理 |
| 技能正文缩短 | 多处 `rejects a slug` 回退梯缩短，`# defaults: 2` 出现于 `poteto-mode` | CAP-023 的位置与 native-text 转译规则同步更新 |

其余 39 项源变化的共同原因是正文缩短导致行号移动或段落删除，能力本身与处置不变，`port/audit.md` 的引用行号已按新基线重新校验。


---

<a id="cat-a"></a>

## A 工具　🟢 直接映射 8 · 🟠 插件实现 3 · 🔴 舍弃 1

<a id="cap-001"></a>

### CAP-001 Task 子代理调用　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/arena/SKILL.md:17`、`skills/how/SKILL.md:15`、`skills/no-comments/SKILL.md:19`、`skills/arena/SKILL.md:17` |
| 🖱️ Cursor 行为 | pstack 的并行、评审和探索都通过 `Task` 派生子代理。技能里写明 `subagent_type`、`readonly`、`environment`、`run_in_background`、`resume`、`file_attachments` 等字段。 |
| 🧰 标准模式 | `subagent`、`subagent_fork`、`workflow` 三个工具。子代理默认后台运行，返回子会话 id，完成后以通知交付结果；`send_message` 可继续对话。 |
| 🧩 官方插件 | 智能体团队（`@deepseek-ai/dsh-agent-team` 和 `@deepseek-ai/dsh-tool-agent-team`）提供具名队友与共享任务板，不是匿名子代理的直接替代。 |
| 🕳️ 剩余缺口 | 没有一次调用接收全部 Cursor 字段。预设选择需要额外的工具入口。 |
| 🛠️ 插件要求与验收 | 插件提供 `pstack_subagent`，字段至少包含 `agent`、`role`、`reasoningEffort`、`cwd`、`maxDepth`。验收：一次调用启动 poteto-agent 与 comment-sicko 各一个，返回子会话 id，完成后收到两份结果。 |
| ⚔️ 冲突 | DSH 有三套多代理入口，标准 `subagent`、官方智能体团队、插件 `pstack_subagent`。智能体团队有具名队友和共享任务板，pstack 需要临时子代理、角色预设和按角色选模型。两者同时启用会出现两条派发路径和两套任务视图。pstack 主路径应选 `pstack_subagent`，智能体团队不作为 pstack 的派发层。 |
| 🚧 最终遗留 | 即使插件提供 `pstack_subagent`，子代理仍不是智能体团队的具名队友，不会出现在团队任务板。只读、附件和恢复语义依赖提示或 DSH 本地后端。 |
| 💡 推荐 | 🟠 插件实现。插件提供 `pstack_subagent`，字段至少包含 `agent`、`role`、`reasoningEffort`、`cwd`、`maxDepth`。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-002"></a>

### CAP-002 AskQuestion 结构化提问　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/automate-me/SKILL.md:17`、`skills/poteto-mode/playbooks/autonomous-run.md:9`、`skills/setup-pstack/SKILL.md:32`、`docs/harness/claude-code.md:10` |
| 🖱️ Cursor 行为 | `AskQuestion` 用于给用户多选项确认，例如 automates-me 的偏好采集与 setup-pstack 的预算选择。 |
| 🧰 标准模式 | `ask_user_question` 支持 `header`、`options`、`multi_select`、自定义回答。`multi_select` 对应 Cursor 的 `allow_multiple`。空选择表示跳过，不视为同意。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 无。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟢 直接映射。标准模式覆盖，无剩余缺口。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-003"></a>

### CAP-003 TodoWrite 待办清单　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-mode/SKILL.md:108`、`skills/arena/SKILL.md:9`、`skills/figure-it-out/SKILL.md:13`、`skills/poteto-help/SKILL.md:52` |
| 🖱️ Cursor 行为 | 每个多阶段技能开头要求打开 todolist，并在阶段结束时更新。被跳过的步骤留在列表里，写成 `skip: <reason>`。Cursor 的 `TodoWrite` 支持 `merge` 增量更新。 |
| 🧰 标准模式 | `todo_write` 接收完整列表，状态只有 `pending`、`in_progress`、`completed` 三种。没有 `merge`，每次调用替换整个列表。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 没有跳过状态，也没有增量合并。跳过只能在条目文本里写 `skip: <reason>`，状态只能取 `pending`、`in_progress`、`completed` 之一。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 跳过的步骤与已完成步骤共用 `completed` 状态，只能靠 `skip:` 文本前缀区分。每次更新都要重发完整列表。 |
| 💡 推荐 | 🟢 直接映射。跳过统一写成条目文本 `skip: <reason>` 并标为 `completed`，不保留 `pending`。`merge` 不实现，调用方每次提交完整列表。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-004"></a>

### CAP-004 Skill 技能调用与路由　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/architect/SKILL.md:11`、`skills/arena/SKILL.md:17`、`skills/automate-me/SKILL.md:11`、`skills/poteto-help/SKILL.md:93` |
| 🖱️ Cursor 行为 | 技能之间用 `the **name** skill` 或 `/name` 互相路由。 |
| 🧰 标准模式 | `skill` 工具加载会话技能目录中的技能。`dsh-skill-filesystem` 支持 `disable-model-invocation: true` 的技能不进入模型目录，`user-invocable: true` 的技能仍可作为用户命令。`read` 可以读取任意 `SKILL.md`。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 被 `disable-model-invocation` 隐藏的技能不能由模型通过 `skill` 工具加载，也没有专用加载工具。 |
| 🛠️ 插件要求与验收 | 插件提供 `pstack_skill` 按名称加载隐藏技能，支持 `resource` 子路径。验收：加载 `poteto-mode` 的 `playbooks/babysit.md` 并返回正文。 |
| ⚔️ 冲突 | `skill` 工具与插件提供的 `pstack_skill` 是两套加载入口。同名技能同时存在时模型可能选错。约定 `skill` 只加载模型目录内的技能，隐藏技能用 `pstack_skill` 或直接读文件。 |
| 🚧 最终遗留 | 被 `disable-model-invocation` 隐藏的技能不会出现在模型目录，模型不能自动发现，只能靠技能正文点名或用户显式调用。 |
| 💡 推荐 | 🟠 插件实现。插件提供 `pstack_skill`，按名称加载模型目录不可见的技能，并支持 `resource` 子路径。普通技能仍走 `skill`。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-005"></a>

### CAP-005 Read 读取文件　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/automate-me/SKILL.md:63`、`skills/poteto-help/SKILL.md:13`、`skills/poteto-mode/playbooks/hillclimb.md:9`、`skills/automate-me/SKILL.md:63` |
| 🖱️ Cursor 行为 | 读取技能文件、源码、配置和证据文件，也读取截图等图像证据。 |
| 🧰 标准模式 | `read` 返回带行号的 UTF-8 内容，支持 `offset`、`limit`，默认 2000 行，单次 50KB 上限。`read_image` 读取 PNG、JPEG、WebP、GIF。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 无。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟢 直接映射。标准模式覆盖，无剩余缺口。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-006"></a>

### CAP-006 Write 写入文件　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | 无出现 |
| 🖱️ Cursor 行为 | 技能产出 SKILL.md、报告、脚本和配置。正文没有直接点名 `Write`，但产出文件时隐含使用。 |
| 🧰 标准模式 | `write` 创建或整体替换文件。挂载 `fs-observation-policy` 时覆盖写要求先读同一版本。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 无。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟢 直接映射。标准模式覆盖，无剩余缺口。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-007"></a>

### CAP-007 Edit 编辑文件　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `automations/benny/skills/reproduce-and-fix-issues/references/feature-map.example.md:135`、`automations/benny/skills/reproduce-and-fix-issues/references/feature-map.example.md:144` |
| 🖱️ Cursor 行为 | `Edit` 在 automations 的修复流程中用于定点修改。 |
| 🧰 标准模式 | `edit` 按字面量替换，要求唯一匹配，`replace_all` 可放开。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 无。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟢 直接映射。标准模式覆盖，无剩余缺口。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-008"></a>

### CAP-008 Grep 内容搜索　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `docs/harness/claude-code.md:13` |
| 🖱️ Cursor 行为 | 技能正文用 grep 查找调用点与证据。 |
| 🧰 标准模式 | `grep` 使用 ripgrep 正则，按文件分组返回行号，单次 250 条后转入溢出文件。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 无。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟢 直接映射。标准模式覆盖，无剩余缺口。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-009"></a>

### CAP-009 Glob 路径搜索　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `docs/harness/claude-code.md:13` |
| 🖱️ Cursor 行为 | 技能正文用 glob 找文件。 |
| 🧰 标准模式 | `glob` 按修改时间排序，单次 100 条，包含隐藏与忽略文件，排除 VCS 元数据。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 无。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟢 直接映射。标准模式覆盖，无剩余缺口。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-010"></a>

### CAP-010 Bash 命令执行　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `docs/harness/claude-code.md:13`、`docs/harness/claude-code.md:13` |
| 🖱️ Cursor 行为 | 技能用 shell 跑 `git`、`gh`、`rg`、测试、构建和脚本。 |
| 🧰 标准模式 | `bash` 每次调用是新 shell，支持 `workdir`、超时与 `run_in_background`，后台作业用 `job_output` 读取。沙箱与审批策略生效。 |
| 🧩 官方插件 | 持久终端（`@deepseek-ai/dsh-experimental-terminal-bundle`）提供跨调用存活的进程，适合 REPL 与长驻开发服务器。 |
| 🕳️ 剩余缺口 | `bash` 不保留交互式 TTY 与工作目录状态。需要交互或常驻进程时依赖终端插件。 |
| ⚔️ 冲突 | `bash` 的后台作业和官方持久终端都能跑长驻进程。同时启用会有两套进程生命周期与清理方式，`job_output` 看不到终端进程。约定普通命令与脚本走 `bash`，需要交互 TTY 或 REPL 时才开终端插件。 |
| 🚧 最终遗留 | 不开持久终端时没有交互式 TTY，需要输入的 CLI 与 TUI 无法驱动。开启后终端进程由 agent 持有，会话结束需要人工清理。 |
| 💡 推荐 | 🟢 直接映射。普通命令与脚本走 `bash`。需要交互 TTY、REPL 或长驻进程时启用官方持久终端插件。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-011"></a>

### CAP-011 create-skill Cursor 内置技能创作　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/automate-me/SKILL.md:3`、`skills/automate-me/SKILL.md:3`、`skills/poteto-mode/playbooks/authoring-a-skill.md:5`、`skills/automate-me/SKILL.md:3` |
| 🖱️ Cursor 行为 | automate-me 和 reflect 把技能创建交给 Cursor 内置的 `create-skill`，包括描述优化循环。poteto-help 明确说它是 Cursor 内置能力。 |
| 🧰 标准模式 | DSH 标准模式没有与 `create-skill` 同名的内置技能。技能本身是 `SKILL.md` 文件，可以用 `write` 创建，但创作规则与描述优化循环没有内置替代。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 没有内置的技能创作流程与描述优化循环。 |
| 🛠️ 插件要求与验收 | 用 `writing-for-agents` 技能作为 `create-skill` 的替代品。该技能作为插件依赖或随插件提供，不进入 DSH 标准模式。验收：按它的规则创建一个 `SKILL.md`，frontmatter 通过 `dsh-skill-filesystem` 校验。 |
| ⚔️ 冲突 | `writing-for-agents` 与 `create-skill` 是替代关系，不是等价关系。`writing-for-agents` 覆盖写作规则，但没有 Cursor 的描述优化循环。 |
| 🚧 最终遗留 | `writing-for-agents` 不含描述优化循环和自动注册检查，仍需人工校验 frontmatter。 |
| 💡 推荐 | 🟠 插件实现。用 `writing-for-agents` 技能作为 `create-skill` 的替代品。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-012"></a>

### CAP-012 /visualize 可视化图表命令　🔴 舍弃

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/ketchup/SKILL.md:37`、`skills/ketchup/SKILL.md:43` |
| 🖱️ Cursor 行为 | ketchup 把 `/visualize` 生成的图表算作可用视觉证据。 |
| 🧰 标准模式 | DSH 标准模式没有同名命令。可以用 Mermaid 文本或自写脚本生成图表。`statechart` 属于本插件技能，不属于标准模式。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 没有开箱即用的图表命令，也没有内置图表渲染器。 |
| ⚔️ 冲突 | Mermaid 文本与自写脚本都能出图，但没有统一命令。`statechart` 只输出 Mermaid 文本，而且需要 TLA+ 模型，简单图表反而更重。 |
| 🚧 最终遗留 | 没有开箱即用的 `/visualize` 命令，图表能力取决于外部渲染器或模型手写 Mermaid。 |
| 💡 推荐 | 🔴 舍弃。统一图表命令不实现，需要图表时由技能正文要求模型手写 Mermaid。 |
| ✅ 处置 | 舍弃 |

[返回审核清单](#审核清单)

---

<a id="cat-b"></a>

## B 子代理字段　🟢 直接映射 6 · 🟠 插件实现 4

<a id="cap-013"></a>

### CAP-013 subagent_type 子代理类型　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/how/SKILL.md:15`、`skills/no-comments/SKILL.md:19`、`skills/poteto-help/SKILL.md:60`、`skills/how/SKILL.md:15` |
| 🖱️ Cursor 行为 | `Task` 调用通过 `subagent_type` 选择 `generalPurpose`、`poteto-agent`、`comment-sicko` 或 `Explore`。 |
| 🧰 标准模式 | `subagent` 没有类型字段。若挂载时配置 `allowedAgentPresets`，模型可选 `agent_preset`。 |
| 🧩 官方插件 | 智能体团队用具名队友，不按类型路由。 |
| 🕳️ 剩余缺口 | 默认 profile 的 `subagent` schema 不含 `agent_preset`。 |
| 🛠️ 插件要求与验收 | 插件提供 `pstack_subagent`，`agent` 字段接受 `poteto-agent`、`comment-sicko`、`general` 三种值。验收：三种类型各派生一次，子会话返回各自的预设版本。 |
| ⚔️ 冲突 | 标准 `subagent` 没有类型字段，官方智能体团队按具名队友组织，插件的 `pstack_subagent` 才按预设路由。三者混用会出现同一份角色指令被不同入口解释。 |
| 🚧 最终遗留 | 预设路由只在 `pstack_subagent` 内生效，标准 `subagent` 看不到这些预设。 |
| 💡 推荐 | 🟠 插件实现。插件提供 `pstack_subagent`，`agent` 字段接受 `poteto-agent`、`comment-sicko`、`general` 三种值。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-014"></a>

### CAP-014 generalPurpose 通用子代理　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/how/SKILL.md:15`、`skills/interrogate/SKILL.md:17`、`skills/how/SKILL.md:15`、`skills/swarm/SKILL.md:27` |
| 🖱️ Cursor 行为 | 多数探索、评审和并行工作派生 `generalPurpose` 子代理。 |
| 🧰 标准模式 | 不传预设的 `subagent` 即为通用子代理，继承父会话工具与模型。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 无。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟢 直接映射。标准模式覆盖，无剩余缺口。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-015"></a>

### CAP-015 poteto-agent 预设　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-help/SKILL.md:60`、`skills/poteto-help/SKILL.md:60`、`agents/poteto-agent.md:2`、`docs/harness/claude-code.md:20` |
| 🖱️ Cursor 行为 | pstack 的 `agents/poteto-agent.md` 是代码实现代理，接收 poteto-mode 指令路径。 |
| 🧰 标准模式 | DSH 有 `@deepseek-ai/dsh-agent-preset` 预设机制。预设是 Cordis 插件组合，`subagent` 配置 `allowedAgentPresets` 后暴露 `agent_preset`，子代理启动时按 `agentPreset` 挂载组合，系统提示与工具随组合加载。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | DSH 自带预设不包含这个角色，新插件需要提供 `poteto-agent` 预设。 |
| 🛠️ 插件要求与验收 | 插件以 agent preset 形式挂载 `poteto-agent`，预设组合加载 `agents/poteto-agent.md` 的指令与所需工具。验收：`pstack_subagent` 以 `agent: poteto-agent` 派生，子代理开箱即按预设身份工作。 |
| ⚔️ 冲突 | `poteto-agent` 是插件预设，官方插件里没有同名角色。不要把 `poteto-agent` 配成团队队友，否则角色指令与团队任务板会同时作用。 |
| 🚧 最终遗留 | 预设的指令文件随插件发布，用户自定义角色时要改插件配置，不能只改工作区文件。 |
| 💡 推荐 | 🟠 插件实现。插件以 agent preset 形式挂载 `poteto-agent`，预设组合加载 `agents/poteto-agent.md` 的指令与所需工具。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-016"></a>

### CAP-016 comment-sicko 只读评审预设　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/no-comments/SKILL.md:19`、`agents/comment-sicko.md:2`、`docs/guide/05-build-and-clean.md:77`、`skills/no-comments/SKILL.md:19` |
| 🖱️ Cursor 行为 | `agents/comment-sicko.md` 是只读评论评审代理，`no-comments` 技能派生它。 |
| 🧰 标准模式 | 用 `subagent` 派生普通子代理并提示不得编辑。没有只读强制。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 只读靠提示，不靠权限。 |
| 🛠️ 插件要求与验收 | 插件以 agent preset 形式挂载 `comment-sicko`，提示里禁止编辑。验收：评审一个 diff 并返回报告，结束后 `git status` 无新增改动。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 只读评审无法强制只读，评审代理可以写工作区，需要在结束后检查 `git status`。 |
| 💡 推荐 | 🟠 插件实现。插件以 agent preset 形式挂载 `comment-sicko`，提示里禁止编辑。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-017"></a>

### CAP-017 readonly 只读子代理　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/how/SKILL.md:15`、`skills/how/SKILL.md:15`、`skills/how/SKILL.md:15` |
| 🖱️ Cursor 行为 | `readonly: true` 要求子代理只读。 |
| 🧰 标准模式 | `subagent` 没有只读参数。子代理继承父会话的沙箱策略，可以写工作区。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 标准模式没有只读子代理入口。只能在派发提示中禁止编辑，并在结束后用 `git status` 核对。 |
| 🛠️ 插件要求与验收 | 插件提供只读子代理预设，子代理会话以 `read-only` 沙箱模式启动，保留 `bash` 读取与查询能力。验收：子代理尝试写文件被拒绝，`git status` 无改动。 |
| ⚔️ 冲突 | DSH 沙箱有 `read-only` 模式，但标准 `subagent` 没有直接暴露这个设置。官方插件也没有只读角色，需要插件在派生时指定沙箱模式。 |
| 🚧 最终遗留 | 只读子代理需要独立会话策略。`read-only` 沙箱能拒绝写入，但仍允许读取可读范围内的内容。 |
| 💡 推荐 | 🟠 插件实现。插件提供只读子代理预设，子代理会话以 `read-only` 沙箱模式启动，保留 `bash` 读取与查询能力。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-018"></a>

### CAP-018 environment 执行环境　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/swarm/SKILL.md:27`、`docs/harness/claude-code.md:24`、`docs/harness/claude-code.md:25`、`docs/harness/claude-code.md:67` |
| 🖱️ Cursor 行为 | `environment: "cloud"` 表示 Cursor 云代理，`"local"` 表示本机。 |
| 🧰 标准模式 | `create_worktree` 创建独立工作树并切换会话目录；`subagent` 的 `cwd` 可指向工作树。 |
| 🧩 官方插件 | Git 工作树（`@deepseek-ai/dsh-experimental-tool-worktree`）提供同类能力。 |
| 🕳️ 剩余缺口 | Cursor 云代理本身按上游排除项舍弃。只用工作树替代隔离。 |
| ⚔️ 冲突 | 标准 `create_worktree` 与官方 Git 工作树插件都能建工作树。两套入口会产生不同目录与清理路径。约定子代理隔离用 `create_worktree`，界面操作走官方插件。 |
| 🚧 最终遗留 | 工作树只能隔离本机文件，不能替代 Cursor 云代理的远程机器与仪表盘。 |
| 💡 推荐 | 🟢 直接映射。本机隔离用 `create_worktree`。Cursor 云代理按上游排除项舍弃，不实现也不宣称等价。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-019"></a>

### CAP-019 cloud_base_branch 云代理基线分支　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/swarm/SKILL.md:29`、`skills/swarm/SKILL.md:29` |
| 🖱️ Cursor 行为 | `cloud_base_branch` 指定云代理检出的基线分支。 |
| 🧰 标准模式 | `create_worktree` 的 `from` 接受本地提交、分支或标签。 |
| 🧩 官方插件 | Git 工作树插件。 |
| 🕳️ 剩余缺口 | 云代理舍弃后，这个字段只对工作树有意义。 |
| ⚔️ 冲突 | `create_worktree` 与官方 Git 工作树插件都能指定基线分支，两套入口的默认分支可能不同。 |
| 🚧 最终遗留 | 只对工作树有意义，云代理本身不实现。 |
| 💡 推荐 | 🟢 直接映射。`create_worktree` 的 `from` 承接基线分支。云代理字段不映射，只保留工作树语义。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-020"></a>

### CAP-020 run_in_background 后台子代理　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/arena/SKILL.md:22`、`skills/arena/SKILL.md:22`、`skills/swarm/SKILL.md:27`、`skills/arena/SKILL.md:22` |
| 🖱️ Cursor 行为 | `run_in_background: true` 让派生立即返回。 |
| 🧰 标准模式 | `subagent` 立即返回子会话 id，完成后通知父会话。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | `pstack_subagent` 的 schema 没有 `run_in_background` 字段，传了会报 `unknown pstack_subagent argument`。 |
| 🧾 DSH 实现 | `src/subagent.ts:484-570`：一次调用启动子代理后立即返回，结果以 completion notice 送达；技能正文不传后台字段。 |
| 🧪 测试 | `tests/subagent.test.ts`。 |
| ⚔️ 冲突 | 标准 `subagent` 与 `pstack_subagent` 都返回子会话 id；pstack 角色与预算只走后者。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟠 插件实现。`pstack_subagent` 启动即返回，结果以 completion notice 送达；技能正文不写 `run_in_background`。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-021"></a>

### CAP-021 resume 恢复子代理　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `docs/harness/claude-code.md:28` |
| 🖱️ Cursor 行为 | `resume` 继续已存在的子代理。 |
| 🧰 标准模式 | `send_message` 给已结算的本地子代理发消息会开启新一轮。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 无。 |
| ⚔️ 冲突 | `send_message` 可以恢复，但 pstack 的默认约定是新任务用全新子代理，只有必须保留本地状态时才恢复。两套做法并存时按这条约定选择。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟢 直接映射。标准模式覆盖，无剩余缺口。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-022"></a>

### CAP-022 file_attachments 文件附件　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `docs/harness/claude-code.md:29` |
| 🖱️ Cursor 行为 | `file_attachments` 把文件交给子代理。 |
| 🧰 标准模式 | 在 `subagent` 提示中写文件路径，子代理用 `read` 读取。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 没有附件对象，只有路径。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 没有附件对象，文件必须写进提示词路径。 |
| 💡 推荐 | 🟢 直接映射。附件改为在子代理提示中写绝对路径，由子代理用 `read` 读取。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

---

<a id="cat-c"></a>

## C 模型与角色　🟢 直接映射 2 · 🟠 插件实现 5

<a id="cap-023"></a>

### CAP-023 claude-slug Claude 模型 slug　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-mode/SKILL.md:90`、`skills/arena/SKILL.md:17`、`agents/poteto-agent.md:5`、`skills/setup-pstack/SKILL.md:64` |
| 🖱️ Cursor 行为 | 技能默认使用 `claude-opus-5-5-xhigh` 等 Cursor 模型 slug，并带 `-fast` 后缀与推理档位。 |
| 🧰 标准模式 | `list_subagent_models` 只在 `modelDiscovery: true` 的 `dsh-tool-subagent` 实例上注册，Web 标准预设已开启；关闭时工具不存在。没有记录模型选择策略时只返回父会话当前路由；开启子代理模型选择后按 Session 记录的路由列表返回。`subagent` 接受 `provider`、`model`、`reasoning_effort`。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 本部署的路由不是 Claude 命名，slug 必须映射到实际路由。没有映射时不能照抄。 |
| 🛠️ 插件要求与验收 | 插件提供 `pstack_models` 工具枚举完整 provider、model 与 effort。角色配置把 Cursor `claude-*` slug 映射到实际路由；未配置映射时报错，不照抄 slug。验收：`pstack_models` 返回完整列表，角色配置解析出实际 `provider`、`model`、`reasoning_effort`。 |
| ⚔️ 冲突 | DSH 的模型选择设置会记录会话路由，插件角色配置（见 CAP-028）又会覆盖每个角色的路由。两个来源同时生效时以插件角色配置为准，但用户在界面改的模型可能被静默覆盖。 |
| 🚧 最终遗留 | Cursor slug 与实际路由之间需要维护映射表，DSH 升级或供应商变化后要重新映射。 |
| 💡 推荐 | 🟠 插件实现。调用时用插件 `pstack_models` 返回的实际路由填 `provider`、`model`、`reasoning_effort`。`list_subagent_models` 只在 Web 与 Desktop 标准预设提供，不能作为唯一来源。Cursor slug 到实际路由的映射写进角色配置，见 CAP-028。技能正文里的 slug 由 `toDshText` 统一译成角色名；发布目录中的 `gemini-4-*` 版本位由 `src/native-text.ts` 的转译规则匹配，所以上游再换 Gemini 面板版本（`carbon` → `neon` → 之后任一版本）不必改规则。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-024"></a>

### CAP-024 grok-slug Grok 模型 slug　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | 无（上游 0.15.42 已移除 Grok 默认模型） |
| 🖱️ Cursor 行为 | 默认代码模型是 `grok-4.7-xhigh-fast`，arena 与 swarm 大量使用。 |
| 🧰 标准模式 | 同上，按 `list_subagent_models` 的实际路由选择。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 本部署不提供 Grok 命名路由时必须改用实际路由。 |
| 🛠️ 插件要求与验收 | 插件提供 `pstack_models` 工具枚举完整路由。角色配置把 `grok-*` slug 映射到实际路由；没有对应路由时报错并记录替代关系。验收：角色配置解析出实际路由。 |
| ⚔️ 冲突 | 同 CAP-023，插件角色配置与 DSH 会话模型设置是两个来源。 |
| 🚧 最终遗留 | 本部署不提供 Grok 命名路由时必须改用实际路由，映射表同样需要维护。 |
| 💡 推荐 | 🟠 插件实现。Grok slug 按插件 `pstack_models` 的实际路由映射。本部署没有对应路由时选最接近的可用路由，并在角色配置记录替代关系。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-025"></a>

### CAP-025 gpt-slug GPT 模型 slug　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | 无（上游 0.15.42 已移除 GPT slug） |
| 🖱️ Cursor 行为 | `reflect` 的评审配置提到 `gpt-*` 模型。 |
| 🧰 标准模式 | 同上。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 按实际路由映射。 |
| 🛠️ 插件要求与验收 | 插件提供 `pstack_models` 工具枚举完整路由。角色配置把 `gpt-*` slug 映射到实际路由，不按名字猜测。验收：角色配置解析出实际路由。 |
| ⚔️ 冲突 | 同 CAP-023，插件角色配置与 DSH 会话模型设置是两个来源。 |
| 🚧 最终遗留 | GPT 命名路由不存在时只能按实际路由映射。 |
| 💡 推荐 | 🟠 插件实现。GPT slug 按插件 `pstack_models` 的实际路由映射，不按名字猜测。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-026"></a>

### CAP-026 inherit-parent 继承父模型　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/arena/SKILL.md:17`、`skills/setup-pstack/SKILL.md:14`、`skills/poteto-help/SKILL.md:44`、`skills/arena/SKILL.md:17` |
| 🖱️ Cursor 行为 | 角色值写 `inherit-parent` 时子代理使用父会话模型。 |
| 🧰 标准模式 | `subagent` 省略 `provider` 与 `model` 即继承父路由。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 无。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟢 直接映射。标准模式覆盖，无剩余缺口。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-027"></a>

### CAP-027 auto-model 自动模型　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/arena/SKILL.md:17`、`skills/setup-pstack/SKILL.md:14`、`skills/poteto-help/SKILL.md:44`、`skills/arena/SKILL.md:17` |
| 🖱️ Cursor 行为 | 角色值写 `auto` 时使用父会话模型。 |
| 🧰 标准模式 | 省略路由字段，或由 `agentPreset` 决定。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 无。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟢 直接映射。标准模式覆盖，无剩余缺口。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-028"></a>

### CAP-028 pstack-models.mdc 角色模型规则文件　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-mode/SKILL.md:88`、`skills/arena/SKILL.md:17`、`skills/swarm/SKILL.md:22`、`skills/poteto-help/SKILL.md:27` |
| 🖱️ Cursor 行为 | `~/.cursor/rules/pstack-models.mdc` 是 always-applied 规则，保存每个角色的模型与预算。 |
| 🧰 标准模式 | DSH 没有等价的全局 `.mdc` 规则目录。工作区指令走 `AGENTS.md`，会话预设走 agent preset。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 需要一个跨会话可读的角色配置文件。DSH 当前没有提供，需要插件自己声明位置与格式。 |
| 🛠️ 插件要求与验收 | 插件提供角色配置读取与校验，文件位置与格式在 `dsh.md` 声明。验收：修改一个角色路由后，下一次 `pstack_subagent` 调用使用新路由。 |
| ⚔️ 冲突 | 角色配置文件和 DSH 的模型选择设置是两套来源。插件读取自己的文件，界面设置不会自动同步。 |
| 🚧 最终遗留 | 需要插件提供配置入口与校验。文件丢失时回退到技能默认值，用户看不到差异。 |
| 💡 推荐 | 🟠 插件实现。插件提供角色配置读取与校验，文件位置与格式在 `dsh.md` 声明。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-029"></a>

### CAP-029 setup-pstack 角色模型配置流程　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-help/SKILL.md:27`、`skills/poteto-help/SKILL.md:27`、`skills/setup-pstack/SKILL.md:2`、`docs/guide/01-setup.md:15` |
| 🖱️ Cursor 行为 | `setup-pstack` 检测可用模型，按预算把每个角色映射到模型，写入 always-applied 规则。 |
| 🧰 标准模式 | `list_subagent_models` 只在 `modelDiscovery: true` 的 `dsh-tool-subagent` 实例上注册，Web 标准预设已开启；关闭时工具不存在。没有记录模型选择策略时只列父路由。没有配置界面与预算映射。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 需要插件提供完整的模型列表工具、配置入口与角色映射，对应本地扩展中的插件配置入口与角色模型配置。上游 0.15.44 把面板席的旧 Gemini 条目当作旧默认，逐条换成 `gemini-4-neon-high` 并告知用户；本仓的覆盖版只写 `inherit-parent`，不写 slug，所以直接沿用第 2 步现有的「旧文件迁移」规则，不引入 slug 迁移步骤。 |
| 🛠️ 插件要求与验收 | 插件提供 `pstack_models` 工具，枚举 LLM 服务注册的全部 provider、model 与 effort，不依赖 `list_subagent_models` 或 `modelDiscovery`。插件提供角色配置页或配置命令，列出角色、当前路由、可选路由与预算，写回角色配置文件。验收：在 `modelDiscovery` 关闭的 profile 中 `pstack_models` 仍返回完整路由；Web UI 修改一个角色并保存，重启后仍生效。 |
| ⚔️ 冲突 | 无。`setup-pstack` 和设置页都写同一份角色配置文件，以最后写入的值为准。 |
| 🚧 最终遗留 | 同一角色的路由没有版本历史，后写覆盖先写。 |
| 💡 推荐 | 🟠 插件实现。插件提供 `pstack_models` 工具，枚举 LLM 服务注册的全部 provider、model 与 effort，不依赖 `list_subagent_models` 或 `modelDiscovery`。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

---

<a id="cat-d"></a>

## D 路径与历史　🟢 直接映射 4 · 🔴 舍弃 1

<a id="cap-030"></a>

### CAP-030 .cursor/skills Cursor 技能目录　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/automate-me/SKILL.md:17`、`skills/create-verification-skill/SKILL.md:9`、`skills/maintain-verification-skill/SKILL.md:25`、`skills/automate-me/SKILL.md:17` |
| 🖱️ Cursor 行为 | 项目技能放 `.cursor/skills/`，个人技能放 `~/.cursor/skills/`。create-verification-skill 与 automate-me 会写这个目录。 |
| 🧰 标准模式 | `dsh-skill-filesystem` 扫描 `<project>/.dsh/skills`、`<project>/.agents/skills`、`<dshHome>/skills`、`<agentsHome>/skills`，支持目录包与扁平文件。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 路径名不同，内容格式兼容。生成或迁移技能时需要改路径。 |
| ⚔️ 冲突 | `.dsh/skills`、`.agents/skills`、插件内置技能与用户技能目录有优先级。同名技能会被高优先级根覆盖，pstack 生成树与项目自定义技能可能撞名。 |
| 🚧 最终遗留 | 没有命名空间隔离，技能名必须全局唯一。 |
| 💡 推荐 | 🟢 直接映射。生成器把 `.cursor/skills` 改写为 `.agents/skills`。安装前检查技能重名，撞名时保留项目技能。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-031"></a>

### CAP-031 .cursor/rules Cursor 规则文件　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-mode/SKILL.md:88`、`skills/arena/SKILL.md:17`、`skills/swarm/SKILL.md:22`、`skills/poteto-help/SKILL.md:27` |
| 🖱️ Cursor 行为 | `.cursor/rules/*.mdc` 是 always-applied 规则。 |
| 🧰 标准模式 | 工作区指令用 `AGENTS.md`。DSH 没有 `.mdc` 目录。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 需要把规则内容放进 `AGENTS.md`。角色模型规则是例外，见 CAP-028。 |
| ⚔️ 冲突 | `AGENTS.md` 与插件内的角色规则都会进入上下文，内容冲突时模型无法判断优先级。 |
| 🚧 最终遗留 | DSH 没有 `.mdc` 的 glob 作用域与 alwaysApply 语义，规则对所有会话生效。 |
| 💡 推荐 | 🟢 直接映射。规则内容改写进 `AGENTS.md`。角色模型规则走 CAP-028 的插件配置文件，不写进 `AGENTS.md`。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-032"></a>

### CAP-032 .cursor/plugins Cursor 插件目录　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `agents/poteto-agent.md:10`、`docs/harness/claude-code.md:54`、`agents/poteto-agent.md:10` |
| 🖱️ Cursor 行为 | Cursor 插件安装目录与 `.cursor-plugin/plugin.json` 清单。 |
| 🧰 标准模式 | DSH 用 profile 的 `dsh.profile.bundles` 与 `plugin_manager` 管理插件。清单是 `package.json` 与 `cordis.patch.yml`。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 打包格式不同，需要 DSH 插件包。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟢 直接映射。插件按 DSH 插件包发布，清单用 `package.json` 与 `cordis.patch.yml`，不保留 Cursor 插件目录格式。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-033"></a>

### CAP-033 .cursor/settings.json Cursor 项目设置　🔴 舍弃

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `automations/benny/FOR_AGENTS.md:32`、`automations/benny/FOR_AGENTS.md:67`、`automations/benny/FOR_AGENTS.md:83`、`automations/benny/README.md:11` |
| 🖱️ Cursor 行为 | automations/benny 的配置说明提到 `.cursor/settings.json`。 |
| 🧰 标准模式 | DSH 有 `settings` 服务与 profile 配置，项目级设置文件没有在文档中确认。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 项目级设置只服务 automations/benny，随 Automations 一起舍弃。DSH 侧没有确认的对应位置。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 该配置入口不实现。 |
| 💡 推荐 | 🔴 舍弃。项目级设置只服务 automations/benny，随 Automations 一起舍弃。 |
| ✅ 处置 | 舍弃 |

[返回审核清单](#审核清单)

<a id="cap-034"></a>

### CAP-034 agent-transcripts 会话记录　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/automate-me/SKILL.md:29`、`skills/poteto-mode/playbooks/eval.md:22`、`skills/recall/SKILL.md:15`、`skills/automate-me/SKILL.md:29` |
| 🖱️ Cursor 行为 | Cursor 把会话写成 `~/.cursor/projects/<slug>/agent-transcripts/<uuid>.jsonl`。recall 与 automate-me 直接读这些文件。 |
| 🧰 标准模式 | DSH 持久化会话并提供 `session_search`、`session_event_search`、`session_event_read`、`session_trace`。 |
| 🧩 官方插件 | 会话搜索（`@deepseek-ai/dsh-experimental-session-search`）已启用。 |
| 🕳️ 剩余缺口 | 没有直接暴露 JSONL 路径。按工作区搜索的语义可用，跨工作区读取被禁止，符合 pstack 的边界要求。 |
| ⚔️ 冲突 | 会话搜索工具与官方会话搜索插件可能同时提供搜索入口，结果范围相同但排序可能不同。 |
| 🚧 最终遗留 | 没有直接 JSONL 路径，跨工作区读取被禁止，recall 只能读当前工作区。 |
| 💡 推荐 | 🟢 直接映射。会话检索改用 `session_search`、`session_event_search`、`session_event_read` 与 `session_trace`，只读当前工作区。不实现 JSONL 文件读取。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

---

<a id="cat-e"></a>

## E Cursor 平台　🟢 直接映射 9 · 🔵 官方插件 1 · 🟠 插件实现 3 · 🔴 舍弃 1

<a id="cap-035"></a>

### CAP-035 Cursor Automations　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/make-bot-ui/SKILL.md:37`、`automations/benny/FOR_AGENTS.md:31`、`skills/make-bot-ui/SKILL.md:37`、`skills/make-bot-ui/SKILL.md:37` |
| 🖱️ Cursor 行为 | Benny 自动化、routine 创建、`api2.cursor.sh/automations` webhook 与 routine 唤醒。 |
| 🧰 标准模式 | 定时跟进有 `schedule_create`；已验证的入站事件有官方 `@deepseek-ai/dsh-webhook` 接缝。两者都不是 automation 对象。 |
| 🧩 官方插件 | `@deepseek-ai/dsh-webhook` 与 `@deepseek-ai/dsh-webhook-github`，见 CAP-046。 |
| 🕳️ 剩余缺口 | 定时、事件、会话生命周期三半分别由 `schedule_create`、官方 webhook、社区 `dsh-automations` 覆盖，配方见 `docs/automations.md`。automation 对象本身的确认卡、`SendToUser` 密钥请求与云端面板仍不可用，那属于 CAP-036。 |
| ⚔️ 冲突 | `schedule_create` 只按时间触发；webhook 接缝不去重、不回报完成，`202` 不等于会话已启动；无人值守时 `pstack-script-policy` 与 `pstack-remote` 的 `mode: ask` 会把流程卡住，改成 `allow` 是明确的信任决策。 |
| 🚧 最终遗留 | routine 对象不实现。事件触发链路可用但需要用户自备 provider 适配器或社区包。 |
| 💡 推荐 | 🟠 插件实现。文档给出三条配方，不新造 automation 对象。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-036"></a>

### CAP-036 Routine 调用　🔴 舍弃

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/make-bot-ui/SKILL.md:11`、`skills/make-bot-ui/SKILL.md:11`、`automations/benny/skills/reproduce-and-fix-issues/SKILL.md:39`、`docs/guide/09-make-it-yours.md:106` |
| 🖱️ Cursor 行为 | `update_state` 的 routine 创建、webhook 触发与 `SendToUser` 密钥请求。多数正文里的 routine 是普通词，真正依赖集中在 make-bot-ui 与 automations。 |
| 🧰 标准模式 | 没有等价物。DSH 有定时任务（`schedule_create`）但不接收外部 webhook。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 随 Automations 一并舍弃。 |
| ⚔️ 冲突 | 同 CAP-035，`schedule_create` 只按时间触发，不能替代 routine 的事件唤醒。 |
| 🚧 最终遗留 | routine 创建、webhook 触发与密钥请求都不可用。 |
| 💡 推荐 | 🔴 舍弃。随 Automations 一并舍弃。 |
| ✅ 处置 | 舍弃 |

[返回审核清单](#审核清单)

<a id="cap-037"></a>

### CAP-037 Slack 检索　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `automations/benny/skills/reproduce-and-fix-issues/references/control-adapter.md:169`、`docs/guide/07-overnight.md:118`、`automations/benny/skills/reproduce-and-fix-issues/SKILL.md:3` |
| 🖱️ Cursor 行为 | `why` 的实时团队聊天来源通过 Slack MCP 查询。文档明确要求先检查可用的 Slack MCP 与其 schema。 |
| 🧰 标准模式 | `dsh-mcp-client` 支持配置 stdio 或 streamable-http 的 MCP 服务器，工具名带 `mcp__<server>__<tool>` 前缀。 |
| 🧩 官方插件 | 无内置 Slack 连接器。 |
| 🕳️ 剩余缺口 | 只有用户自行配置 Slack MCP 才可用。未配置时按 `why` 的要求报告不可用，不编造。 |
| ⚔️ 冲突 | Slack 只能通过用户配置的 MCP 服务器接入，DSH 没有内置 Slack。多个 Slack MCP 同时配置会造成工具重名或权限冲突。 |
| 🚧 最终遗留 | 未配置 MCP 时 Slack 来源不可用，`why` 必须报告缺失。 |
| 💡 推荐 | 🟢 直接映射。Slack 只在用户配置 Slack MCP 后可用。未配置时 `why` 按来源缺失报告，不编造内容。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-038"></a>

### CAP-038 Bugbot 评审　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-help/SKILL.md:46`、`skills/poteto-help/SKILL.md:46`、`skills/poteto-help/SKILL.md:46`、`skills/poteto-help/SKILL.md:46` |
| 🖱️ Cursor 行为 | Bugbot 在 GitHub PR 上留评论。 |
| 🧰 标准模式 | `gh` 命令读取与回复评审线程。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | Bugbot 专属步骤舍弃，普通评审线程照常处理。 |
| ⚔️ 冲突 | Bugbot 评论是普通 PR 线程，但 Bugbot 的通过计数只有 PR 监视器能算。把两者混在一起会把评论数当通过数。 |
| 🚧 最终遗留 | 没有 Bugbot 专属检查，只能靠 `gh` 读取线程并人工判断。 |
| 💡 推荐 | 🟢 直接映射。Bugbot 专属检查舍弃。PR 评审线程用 `gh` 读取与回复，通过与否由人工判断。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-039"></a>

### CAP-039 cloud agent Cursor 云代理　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-help/SKILL.md:81`、`skills/poteto-mode/playbooks/autopilot-full.md:8`、`docs/guide/07-overnight.md:3`、`skills/poteto-help/SKILL.md:81` |
| 🖱️ Cursor 行为 | `environment: "cloud"` 把子代理放到 Cursor 提供的云端 VM 上执行，附带仪表盘状态、镜像与计费。 |
| 🧰 标准模式 | 本地 `create_worktree` 能做隔离，但机器必须开着；`dsh --profile headless` 是现成的一次性远程执行入口。 |
| 🧩 官方插件 | `fs-ssh` / `subprocess-ssh` / `sandbox-ssh`（`ctx.ssh`）可让远端机器充当文件、进程与沙箱提供方，属于自定义 profile 的组装级选择。 |
| 🕳️ 剩余缺口 | 平台不提供机器、镜像、计费与仪表盘；这一步无法由插件凭空补足。 |
| 🛠️ 插件要求与验收 | 只提供接入接口，不提供机器：`pstack_remote`（`list` / `run` / `status` / `logs` / `cancel`）、`pstack-remote` bundle 行（`targets[].{name,transport,host,url,tokenRef,workspaceRoot,defaultProfile}`）、`ssh` 与 `http` 两种 transport、作业记录与事件流落盘、默认 `ask` 审批。机器侧契约只有一条：装 DSH 与 `dsh --profile headless --json` 可执行。验收：假 `dsh` 子进程跑通全链路，假 HTTP worker 断言事件顺序与退出码，契约写进 `docs/remote-worker.md`。 |
| ⚔️ 冲突 | 与本地 worktree 并存：能本地做就本地做，远端只在需要另一台机器、另一套环境或长时间运行时使用。与社区 `dsh-remote` 重叠但不冲突：那个把远端镜像成本地工作区，本插件把任务派到远端。 |
| 🚧 最终遗留 | 机器存活、网络、凭据与远端 DSH 版本都由用户负责；没有托管 VM 的仪表盘，也没有过夜后自动回收的保证。 |
| 💡 推荐 | 🟠 插件实现。开放式接口：我们定义目标注册与派发契约，用户提供机器。`environment: "cloud"` 翻译成 `environment: "remote"` 并指名目标；没有登记目标时退回本地 worktree 并说明。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-040"></a>

### CAP-040 built-in PR tool 内置 PR 工具　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `docs/harness/claude-code.md:61`、`docs/harness/claude-code.md:68` |
| 🖱️ Cursor 行为 | Cursor 内置 PR 面板。 |
| 🧰 标准模式 | `bash` 调 `gh`。 |
| 🧩 官方插件 | 变更请求与工作树（`@deepseek-ai/dsh-experimental-forge-bundle`）提供 PR 跟踪，已启用。 |
| 🕳️ 剩余缺口 | 无。按 `gh` 路径执行，不算跳过。 |
| ⚔️ 冲突 | `gh` 是执行路径，官方变更请求与工作树插件是展示层。两者都依赖 gh 登录，但 PR 状态可能刷新不同步。 |
| 🚧 最终遗留 | 官方插件的界面看不到 pstack 的 PR 判定，pstack 也不读插件缓存。 |
| 💡 推荐 | 🟢 直接映射。PR 操作统一走 `bash` 调 `gh`。官方 forge 插件只作界面展示，不作为 pstack 的 PR 判定来源。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-041"></a>

### CAP-041 /loop 循环命令　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-help/references/prompting.md:41`、`skills/poteto-mode/playbooks/autonomous-run.md:6`、`skills/statechart/scripts/pipeline.ts:19`、`docs/guide/07-overnight.md:26` |
| 🖱️ Cursor 行为 | Cursor 内置 `/loop` 让同一目标反复运行，直到完成或停止。Babysit 要求 `drive` 与 `background` 在 `/loop` 下运行。上游 `claude-code.md` 没有为 `/loop` 写映射行。 |
| 🧰 标准模式 | `create_goal` 建立跨轮次目标，自动继续直到完成或阻塞；`schedule_create` 负责定时心跳；后台 `bash` watcher 观察外部事件。 |
| 🧩 官方插件 | 无。DSH 0.4.0-rc.2 已移除 Ralph 循环（`@deepseek-ai/dsh-experimental-ralph-bundle`）。 |
| 🕳️ 剩余缺口 | 接口不同，语义接近。需要确认在插件技能中如何触发。上游对 `/loop` 的缺失处理可以作为参照。 |
| ⚔️ 冲突 | 两套循环：DSH 的 `create_goal` 跨轮次继续同一会话，Cursor `/loop` 是外部命令。约定用 `create_goal` 驱动同一目标，定时用 `schedule_create`，观察外部事件用后台任务。 |
| 🚧 最终遗留 | `/loop` 的精确时间语义与动态唤醒无法完全复现，PR 监视器的重新布防行为需要重写。 |
| 💡 推荐 | 🟢 直接映射。用 `create_goal` 配 `schedule_create` 或后台 `bash` watcher 表达循环，不再依赖已移除的 Ralph 组合包。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-042"></a>

### CAP-042 /plugin 插件安装与管理　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-help/SKILL.md:38`、`skills/poteto-help/SKILL.md:38`、`docs/guide/01-setup.md:10`、`plugin.json:2` |
| 🖱️ Cursor 行为 | poteto-help 让用户用 `/add-plugin pstack` 安装，或用侧栏 Customize。 |
| 🧰 标准模式 | `plugin_manager` 与 `plugin_market` 工具，以及 Web UI 的插件页。 |
| 🧩 官方插件 | 自定义插件索引（`@deepseek-ai/dsh-experimental-plugin-market-bundle`）已启用。 |
| 🕳️ 剩余缺口 | 命令名不同，能力具备。 |
| ⚔️ 冲突 | `plugin_manager` 管安装与启停，`plugin_market` 管索引浏览。两个工具职责不同但都能触发安装，容易混用。 |
| 🚧 最终遗留 | Cursor 的 `/add-plugin` 命令名不存在，用户需要改用插件页或工具。 |
| 💡 推荐 | 🟢 直接映射。安装与启停走 `plugin_manager`，索引浏览走 `plugin_market`。用户入口是插件页，不提供 `/add-plugin` 命令。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-043"></a>

### CAP-043 /verify 项目验证技能　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/create-verification-skill/SKILL.md:9`、`skills/maintain-verification-skill/SKILL.md:25`、`skills/poteto-help/references/recipes.md:20`、`automations/benny/skills/reproduce-and-fix-issues/SKILL.md:99` |
| 🖱️ Cursor 行为 | create-verification-skill 生成 `.cursor/skills/verify-<app>/`，用户用 `/verify-<app>` 调用。 |
| 🧰 标准模式 | 项目技能放 `.dsh/skills` 或 `.agents/skills`，`user-invocable` 技能以 `/name` 命令形式出现。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 生成路径从 `.cursor/skills` 改为 `.agents/skills`。技能名可以保持 `verify-<app>`。 |
| ⚔️ 冲突 | 项目验证技能与 `.dsh/skills`、`.agents/skills` 的优先级有关，同名 `verify-*` 会覆盖。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟢 直接映射。生成器把验证技能写到 `.agents/skills/verify-<app>`，保留技能名，用户用 `/verify-<app>` 调用。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-044"></a>

### CAP-044 plan mode 计划模式　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `README.md:273` |
| 🖱️ Cursor 行为 | README 提到 plan mode。Cursor 计划模式先出方案再执行。 |
| 🧰 标准模式 | `exit_plan_mode` 工具存在，计划模式可用。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 无。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟢 直接映射。标准模式覆盖，无剩余缺口。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-045"></a>

### CAP-045 MCP 连接　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/automate-me/SKILL.md:55`、`skills/automate-me/SKILL.md:55`、`skills/recall/SKILL.md:20`、`skills/automate-me/SKILL.md:55` |
| 🖱️ Cursor 行为 | why 与 recall 通过 MCP 查询 Slack、工单、错误追踪等外部来源。 |
| 🧰 标准模式 | `dsh-mcp-client` 按 profile 配置 stdio 或 streamable-http 服务器，工具注册为 `mcp__<server>__<tool>`。默认不启用任何服务器。 |
| 🧩 官方插件 | 无独立插件条目，能力在运行时包中。 |
| 🕳️ 剩余缺口 | 需要用户提供服务器配置与凭证。未配置时按不可用处理。 |
| ⚔️ 冲突 | MCP 工具可能与原生工具重名，例如 GitHub MCP 与 `gh`。模型会看到两套入口。 |
| 🚧 最终遗留 | 每个服务器都要用户提供配置与凭证，未配置时相关来源不可用。 |
| 💡 推荐 | 🟢 直接映射。MCP 服务器由用户在 profile 配置，工具按 `mcp__<server>__<tool>` 调用。未配置的来源报告不可用。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-046"></a>

### CAP-046 Webhook 接收　🔵 官方插件

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/make-bot-ui/SKILL.md:5`、`skills/poteto-help/SKILL.md:102`、`skills/poteto-mode/references/bugbot-triage.md:122`、`skills/make-bot-ui/SKILL.md:5` |
| 🖱️ Cursor 行为 | make-bot-ui 让本机服务器 POST 到 Cursor routine 的 webhook。 |
| 🧰 标准模式 | `ctx.webhookRuntime` 是官方接缝：provider 适配器验证投递，可信插件登记进程内规则，规则返回的请求变成普通 Workspace 会话。 |
| 🧩 官方插件 | `@deepseek-ai/dsh-webhook` 与 `@deepseek-ai/dsh-webhook-github`。`dsh plugin --profile web add` 两个包，再用 `dsh web --patch .../examples/github-review/cordis.yml` 挂载。 |
| 🕳️ 剩余缺口 | 只有 GitHub 适配器；其它 provider 需要写一个小规则插件。接缝是进程内 fire-and-forget，不去重、不回报完成，`202` 只代表签名与 JSON 被接受。插件不提供公网入站服务，绑定地址与密钥由用户决定。 |
| ⚔️ 冲突 | 无人值守时审批策略仍是本地配置；`0.0.0.0` 在加载时被拒绝，对外只能用具体接口地址或反代。 |
| 🚧 最终遗留 | make-bot-ui 的 routine 对象链路仍缺后半段（见 CAP-036），但入站事件到会话这一段不再是缺口。 |
| 💡 推荐 | 🔵 官方插件。安装两包并在 overlay 里启动，配方见 `docs/automations.md`。 |
| ✅ 处置 | 官方插件 |

[返回审核清单](#审核清单)

<a id="cap-047"></a>

### CAP-047 Tailscale 暴露页面　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/make-bot-ui/SKILL.md:6`、`docs/guide/09-make-it-yours.md:106`、`skills/make-bot-ui/SKILL.md:6`、`skills/make-bot-ui/SKILL.md:57` |
| 🖱️ Cursor 行为 | make-bot-ui 要求把本机页面绑到 `0.0.0.0`，用 Tailscale 提供 tailnet URL。 |
| 🧰 标准模式 | `dsh web` 接受一个具体的 `--host <ipv4-or-ipv6>` 与 `--public-url`；未指定地址在加载时被拒绝。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | Tailscale 本身仍需用户安装并登录。DSH 侧只需绑 tailnet 地址：`dsh --profile web --host <tailscale-ip> --public-url http://<tailscale-ip>:<port>`，用 `tailscale ip -4` 取值。 |
| ⚔️ 冲突 | `0.0.0.0` 永远不工作，上游要求绑全接口这一步必须改写。光标会话 token 仍然生效，链接要带完整 URL 交给设备。 |
| 🚧 最终遗留 | 无。需要用户自己的网络与设备。 |
| 💡 推荐 | 🟢 直接映射。宿主已有绑具体接口的能力，`port/dsh.md` 记录用法。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-068"></a>

### CAP-068 Custom Mode 自定义模式　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `README.md:105`、`docs/guide/01-setup.md:64`、`docs/guide/02-poteto-mode.md:101`、`skills/poteto-help/SKILL.md:57` |
| 🖱️ Cursor 行为 | Cursor 支持把技能设为 Custom Mode：用 Option+Enter 或 Use as Mode 进入后，`/poteto-mode` 常驻上下文，每一轮都在，直到用户退出。 |
| 🧰 标准模式 | 标准模式把技能当作单轮或按需显式加载的内容，没有常驻技能 section；`poteto-agent` preset 只给委派子代理用。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 标准模式没有持久根 preset，无法在一整段会话里保留完整 `poteto-mode` 技能正文。 |
| 🛠️ 插件要求与验收 | 插件提供两个根 preset：`poteto-mode` 保留标准通用工具，`poteto-mode-creator` 保留创造模式工具并加入 `tool-cordis` 与 agent-preset 技能目录。两者都保留 `tool-subagent-control`，但直接派发只保留 `pstack_subagent`，不放官方 `tool-subagent` 与 `subagent_fork`。两者都由 `pstack-poteto-mode` 行以 `systemPrompt` section 注入完整 `SKILL.md` 正文（去掉 frontmatter）与 agent harness 适配文档的绝对路径，并告诉模型每会话读一次 `docs/harness/dsh.md`；section 用 `interpolate: false` 保留正文里的 `{{...}}`。检测到 `agentTeams` 服务时，`pstack-poteto-mode` 让两个根 preset 跳过持久 section 并注册冲突提示。`poteto-agent` 仍是只给委派子代理的 preset，三者分开。验收：新会话选择任一 `poteto-mode` 根 preset，系统提示包含 `# Poteto mode` 与 `Non-negotiables`；第二轮仍在模式内且不需要再次加载 `pstack-skill`；询问当前持久模式时回答对应 preset 名称；工具列表只有 `pstack_subagent` 作为直接派发工具，没有 `subagent`、`subagent_fork` 或 `list_subagent_models`。 |
| ⚔️ 冲突 | `poteto-agent` preset 也注入 `poteto-mode` 指令路径，但只用于子代理；两个根 preset 与它同名概念不同，不能互相替代。Agent Teams 的 `spawn_teammate`、`send_message`、`list_agents`、`interrupt_agent` 和共享任务板会与 pstack 的子代理控制和 todo/playbook 形成两套派发路径；根 preset 不能在 Agent Teams 存在时挂载持久 workflow section。 |
| 🚧 最终遗留 | 只有选择两个根 preset 之一的新会话才有持久技能；已有会话或其它 preset 需要每个任务调用 `/poteto-mode`。headless 一次性 runner 不组合 agent preset，验证必须在 Web 会话进行。 |
| 💡 推荐 | 🟠 插件实现。新增 `poteto-mode` 与 `poteto-mode-creator` 两个根 preset 与 `pstack-poteto-mode` section 插件，分别保留标准与创造模式的通用工具，直接派发只走 `pstack_subagent`，把完整技能常驻系统提示，与只给委派用的 `poteto-agent` 分开；检测到 Agent Teams 时降级为冲突提示。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

---

<a id="cat-f"></a>

## F 其他 Cursor 插件　🔵 官方插件 1 · 🟠 插件实现 3 · 🔴 舍弃 2

<a id="cap-048"></a>

### CAP-048 cursor-team-kit 插件　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-help/SKILL.md:118`、`skills/poteto-mode/playbooks/autopilot-full.md:10`、`docs/guide/05-build-and-clean.md:59`、`README.md:265` |
| 🖱️ Cursor 行为 | `cursor-team-kit` 1.2.0 在兄弟目录，带 19 个技能，许可证是 MIT。pstack 明确引用其中三个，`deslop`、`control-ui`、`control-cli`。poteto-help 说它们不在 pstack 里。 |
| 🧰 标准模式 | DSH 标准模式没有这个插件，也没有等价的三份技能。`dsh-skill-filesystem` 支持 `bundledSkillDir` 和 `customSkillDirs`，可以加载插件随包或项目目录里的技能。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 三份技能是 cursor-team-kit 的 MIT 指令文件，仓库默认没有。`control-ui` 和 `control-cli` 依赖宿主机的浏览器与 PTY 工具，`deslop` 只依赖 `git`。 |
| 🛠️ 插件要求与验收 | 插件以 vendored 形式随包提供 `cursor-team-kit` 的 `deslop`、`control-ui`、`control-cli` 三个技能目录，放在包内 `skills/` 下，保留上游 LICENSE 与来源版本。插件 composition 用 `dsh-skill-filesystem` 的 `bundledSkillDir` 指向该目录，不写插件工具代码。依赖处理以上游 `SKILL.md` 为准；上游没有写依赖缺失处理时，插件不额外处理，只在 `dsh.md` 与 README 记录前提。验收：三份技能可被发现，正文与上游一致。 |
| ⚔️ 冲突 | 如果用户另外安装 `cursor-team-kit` 或同名技能，会出现两份实现。`bundledSkillDir` 的 rank 600 低于项目根与用户根，高优先级版本覆盖随包版本。约定随包版本作默认，用户覆盖时以高优先级版本为准。 |
| 🚧 最终遗留 | `control-ui` 和 `control-cli` 只是指令，实际能力取决于宿主机是否安装浏览器与 PTY 工具。上游没有规定缺失时的处理，插件不额外补偿，只在 `dsh.md` 与 README 记录前提。 |
| 💡 推荐 | 🟠 插件实现。插件以 vendored 形式随包提供三份 MIT 技能目录，保留 LICENSE 与来源版本，通过 `dsh-skill-filesystem` 的 `bundledSkillDir` 暴露，不写插件工具代码。依赖处理按上游，不在插件层额外处理。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-049"></a>

### CAP-049 control-ui UI 控制技能　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-help/SKILL.md:118`、`skills/poteto-mode/playbooks/autopilot-full.md:14`、`skills/poteto-help/SKILL.md:118`、`skills/poteto-help/SKILL.md:118` |
| 🖱️ Cursor 行为 | `control-ui` 驱动浏览器、Electron 与 Web UI，采集截图和交互证据。 |
| 🧰 标准模式 | DSH 标准模式没有 UI 控制技能。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 需要外部 `agent-browser` 技能。Electron 与桌面应用要额外适配。 |
| 🛠️ 插件要求与验收 | 插件依赖 `agent-browser` 技能作为浏览器控制层。验收：打开页面、点击、截图并返回证据。 |
| ⚔️ 冲突 | `agent-browser` 是外部浏览器控制技能，`control-ui` 是 cursor-team-kit 的同类技能。两者都控制浏览器，同时使用会争抢同一个实例。约定只保留一个作为控制层。 |
| 🚧 最终遗留 | Electron 与桌面应用没有现成控制技能，需要自建。 |
| 💡 推荐 | 🟠 插件实现。插件依赖外部 `agent-browser` 技能作为唯一 UI 控制层。Electron 与桌面应用的控制不在本阶段实现。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-050"></a>

### CAP-050 control-cli CLI 控制技能　🔵 官方插件

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-help/SKILL.md:118`、`skills/poteto-mode/playbooks/autopilot-full.md:14`、`skills/poteto-help/SKILL.md:118`、`skills/poteto-help/SKILL.md:118` |
| 🖱️ Cursor 行为 | `control-cli` 驱动 CLI 与 TUI，使用 PTY 或 tmux 采集终端证据。 |
| 🧰 标准模式 | `bash` 可运行命令。交互式 TUI 需要持久终端插件。 |
| 🧩 官方插件 | 持久终端（`@deepseek-ai/dsh-experimental-terminal-bundle`）。 |
| 🕳️ 剩余缺口 | 没有现成的 control-cli 技能，DSH 标准模式也没有 TUI 驱动技能。 |
| ⚔️ 冲突 | `control-cli` 依赖 PTY 或 tmux，持久终端插件也提供终端。两套终端会话不能互相读取。 |
| 🚧 最终遗留 | 没有现成的 `control-cli` 技能，TUI 驱动要按项目自建。 |
| 💡 推荐 | 🔵 官方插件。启用持久终端（`@deepseek-ai/dsh-experimental-terminal-bundle`），`control-cli` 的 TUI 驱动走该插件的 PTY，不另建终端会话。 |
| ✅ 处置 | 官方插件 |

[返回审核清单](#审核清单)

<a id="cap-051"></a>

### CAP-051 deslop 代码去噪技能　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-help/SKILL.md:118`、`skills/poteto-mode/playbooks/autopilot-full.md:10`、`docs/guide/05-build-and-clean.md:59`、`skills/poteto-help/SKILL.md:118` |
| 🖱️ Cursor 行为 | 提交前运行 `cursor-team-kit` 的 `deslop`，删除叙述性注释、无依据的守卫、死兼容路径和无关改动。该技能使用 MIT 许可证。 |
| 🧰 标准模式 | DSH 标准模式没有代码清理技能。`deslop` 是 cursor-team-kit 的 MIT 单独技能，可作为 vendored 技能加载。pstack 自带的 `unslop` 只处理 prose。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | `deslop` 属于 `cursor-team-kit`，pstack 仓库和 DSH 标准模式都没有这份技能。 |
| 🛠️ 插件要求与验收 | 插件以 vendored 形式随包提供 `deslop` 技能目录，按上游 `SKILL.md` 原样复制到包内 `skills/deslop/`，保留 LICENSE 与来源版本，不写插件工具代码。验收：对一个真实 diff 运行一次，报告删除的注释与守卫。 |
| ⚔️ 冲突 | `deslop` 清代码，`unslop` 清 prose，名字接近但对象不同。不要把 `unslop` 当 `deslop` 用。 |
| 🚧 最终遗留 | `deslop` 只是指令技能，不能强制每个提交都运行，需要在 playbook 中显式点名。 |
| 💡 推荐 | 🟠 插件实现。插件以 vendored 形式随包提供 `deslop` 技能目录，保留上游 LICENSE 与来源版本，不写插件工具代码。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-052"></a>

### CAP-052 gt Graphite CLI　🔴 舍弃

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-mode/playbooks/babysit.md:6`、`skills/poteto-mode/playbooks/shipping.md:5`、`skills/poteto-mode/playbooks/autopilot-full.md:8` |
| 🖱️ Cursor 行为 | pstack 多次声明 `Never require Graphite (gt)`。它是可选的堆叠 PR 工具。 |
| 🧰 标准模式 | `git` 与 `gh` 可以完成堆叠 PR 操作，但没有 Graphite 的自动重排。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 上游明确非必需。未安装时按 `gh` 与 `git` 的路径执行。 |
| ⚔️ 冲突 | `gh` 与 Graphite 都能做堆叠 PR，但 Graphite 会重写分支。 |
| 🚧 最终遗留 | 上游明确非必需，缺少 Graphite 时堆叠操作更手工。 |
| 💡 推荐 | 🔴 舍弃。Graphite 依赖不实现，堆叠 PR 操作走 `git` 与 `gh`。 |
| ✅ 处置 | 舍弃 |

[返回审核清单](#审核清单)

<a id="cap-053"></a>

### CAP-053 Origin forge CLI　🔴 舍弃

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-mode/playbooks/autopilot-full.md:8`、`skills/poteto-mode/playbooks/autopilot-full.md:8`、`skills/poteto-mode/playbooks/autopilot-full.md:8`、`skills/poteto-mode/playbooks/autopilot-full.md:8` |
| 🖱️ Cursor 行为 | 若 `command -v origin` 成功则用 `origin pr`，否则回退 `gh`，并记录回退。 |
| 🧰 标准模式 | `gh` 是默认 forge。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 本机没有 `origin`。按上游规则回退 `gh`。 |
| ⚔️ 冲突 | Origin 与 `gh` 是两套 forge，上游要求二选一。 |
| 🚧 最终遗留 | 本机没有 Origin，固定走 `gh`。 |
| 💡 推荐 | 🔴 舍弃。Origin 路径不实现，forge 操作固定回退 `gh`。 |
| ✅ 处置 | 舍弃 |

[返回审核清单](#审核清单)

---

<a id="cat-g"></a>

## G 运行时与脚本　🟢 直接映射 8 · 🟠 插件实现 2 · 🔴 舍弃 3

<a id="cap-054"></a>

### CAP-054 Bun 运行时　🔴 舍弃

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-mode/scripts/bootstrap.ts:21`、`skills/poteto-mode/scripts/bootstrap.ts:21`、`skills/statechart/scripts/statechart:22`、`skills/poteto-mode/scripts/bootstrap.ts:43` |
| 🖱️ Cursor 行为 | `watch-pr` 入口 shebang 是 `#!/usr/bin/env bun`，并调用 `bootstrap.ts` 安装依赖。 |
| 🧰 标准模式 | DSH 自带 Node 运行时。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | `watch-pr` 已改为 runtime TypeScript，`pstack_script` 用 Host Node 执行；不再需要 Bun。 |
| 🧾 DSH 实现 | `runtime/skills/poteto-mode/scripts/watch-pr/cli.ts` 编译为 `runtime/dist/poteto-mode/scripts/watch-pr/cli.mjs`，由 `src/script.ts` 的 `pstack_script` 执行。 |
| 🧪 测试 | `runtime/skills/poteto-mode/scripts/watch-pr/cli.test.ts`。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 仍需外部 `gh` 登录与网络访问 GitHub。 |
| 💡 推荐 | 🔴 舍弃。不在 DSH 侧保留 Bun 依赖，`watch-pr` 统一用 Host Node 执行。 |
| ✅ 处置 | 舍弃 |

[返回审核清单](#审核清单)

<a id="cap-055"></a>

### CAP-055 mise 工具管理器　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/statechart/scripts/run.ts:189`、`skills/statechart/scripts/run.ts:192`、`skills/statechart/scripts/lean/run.ts:230`、`skills/statechart/SKILL.md:23` |
| 🖱️ Cursor 行为 | `statechart` 首次运行用 mise 安装 TLC 与 Java。 |
| 🧰 标准模式 | 本机有 mise。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 首次运行需要网络与管理器可用。 |
| ⚔️ 冲突 | mise 与 DSH 自己的 Node 运行时管理可能各自装工具。 |
| 🚧 最终遗留 | 首次安装需要网络。 |
| 💡 推荐 | 🟢 直接映射。`statechart` 首次运行用 mise 安装 TLC 与 Java。安装失败时报告工具链缺失，不跳过。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-056"></a>

### CAP-056 TLC 模型检查器　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/create-formal-verification-skill/SKILL.md:19`、`skills/poteto-help/SKILL.md:93`、`skills/statechart/scripts/backends/report.ts:135`、`docs/guide/06-verify-and-ship.md:110` |
| 🖱️ Cursor 行为 | `statechart` 的形式化验证路径调用 TLC。 |
| 🧰 标准模式 | 本机没有 `tlc`。`statechart` 首次运行通过 mise 安装 TLC。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 需要网络与 mise。安装失败时形式化验证不可用，必须明确报告，不把跳过算作成功。 |
| ⚔️ 冲突 | TLC 由 mise 安装，版本不受 DSH 管理。 |
| 🚧 最终遗留 | 离线或 mise 失败时形式化验证不可用。 |
| 💡 推荐 | 🟢 直接映射。TLC 由 mise 安装后调用。安装或下载失败时形式化验证标记为不可用，不把跳过算作通过。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-057"></a>

### CAP-057 Java 运行时　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/statechart/scripts/run.ts:69`、`skills/statechart/scripts/run.ts:188`、`skills/statechart/scripts/run.ts:192`、`skills/statechart/scripts/run.ts:198` |
| 🖱️ Cursor 行为 | `statechart` 的 `ConfigOracle.java` 与 TLC 需要 Java。statechart 首选 `java@temurin-25`。 |
| 🧰 标准模式 | 本机有 Temurin 17，statechart 会通过 mise 安装 `java@temurin-25`。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 需要网络与 mise 才能安装首选版本。已有 Java 11 以上可以手动指定 `JAVA`。 |
| ⚔️ 冲突 | statechart 首选 temurin-25，本机已有 Java 17，两个版本并存。 |
| 🚧 最终遗留 | 需要网络安装首选版本，或手动指定 `JAVA`。 |
| 💡 推荐 | 🟢 直接映射。优先用 mise 安装 `java@temurin-25`。安装失败时允许用户指定现有 Java 11+ 的 `JAVA` 路径。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-058"></a>

### CAP-058 gh GitHub CLI　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-mode/playbooks/autopilot-full.md:8`、`skills/recall/SKILL.md:21`、`skills/poteto-mode/playbooks/autopilot-full.md:8` |
| 🖱️ Cursor 行为 | PR 创建、检查、评审线程、合并、堆叠操作都走 `gh`。 |
| 🧰 标准模式 | 本机有 gh 2.100.0，已登录状态待用 `gh auth status` 验证。 |
| 🧩 官方插件 | 变更请求与工作树插件依赖 gh 登录。 |
| 🕳️ 剩余缺口 | 无 gh 凭证时 PR 步骤不可用。 |
| ⚔️ 冲突 | `gh` 与官方变更请求与工作树插件共用登录状态。 |
| 🚧 最终遗留 | 无 gh 凭证时 PR 步骤不可用。 |
| 💡 推荐 | 🟢 直接映射。PR 相关步骤先检查 `gh auth status`。未登录时停止并报告需要凭证，不降级为假成功。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-060"></a>

### CAP-060 watch-pr 脚本　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-mode/playbooks/babysit.md:6`、`skills/poteto-mode/playbooks/shipping.md:9`、`skills/poteto-mode/scripts/package.json:6`、`skills/poteto-mode/scripts/package.json:7` |
| 🖱️ Cursor 行为 | babysit 与 shipping 用 `watch-pr` 轮询 PR 状态，输出 JSON 或人类可读文本。 |
| 🧰 标准模式 | Bun 入口，依赖 `commander@14.0.0` 与 `gh`；`bootstrap.ts` 会在运行时安装依赖。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 需要 Bun、网络与 gh 登录。首次运行会写 `node_modules`。 |
| ⚔️ 冲突 | `watch-pr` 轮询 `gh`，官方变更请求与工作树插件也显示 PR 状态，两边可能不同步。 |
| 🚧 最终遗留 | `watch-pr` 只支持 GitHub，不支持 Origin。 |
| 💡 推荐 | 🟢 直接映射。`watch-pr` 原样运行，首次执行由 `bootstrap.ts` 安装依赖。只支持 GitHub，Origin 路径回退 `gh`。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-061"></a>

### CAP-061 worktree-audit 脚本　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-mode/playbooks/worktree-cleanup.md:3`、`skills/poteto-mode/scripts/worktree-audit.sh:7` |
| 🖱️ Cursor 行为 | worktree-cleanup 用 `worktree-audit.sh` 分类工作树，输出清理建议。 |
| 🧰 标准模式 | Bash 脚本，依赖 `git`。原样复制并保留可执行位。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 无。 |
| ⚔️ 冲突 | `worktree-audit` 扫描所有 git 工作树，Git 工作树插件创建的目录也会被扫描。 |
| 🚧 最终遗留 | 扫描结果包含非本插件创建的工作树，需要人工确认。 |
| 💡 推荐 | 🟢 直接映射。标准模式覆盖，无剩余缺口。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-062"></a>

### CAP-062 log.sh 决策日志脚本　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/show-me-your-work/scripts/log.sh:3`、`skills/show-me-your-work/scripts/log.sh:7`、`skills/show-me-your-work/SKILL.md:38` |
| 🖱️ Cursor 行为 | show-me-your-work 用 `log.sh` 追加 TSV 行，自动写表头、转义单元格。 |
| 🧰 标准模式 | DSH 没有 TSV 决策日志脚本。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 上游 `log.sh` 不随包；本插件出货 `log.mjs`。 |
| 🧾 DSH 实现 | `runtime/skills/show-me-your-work/scripts/log.ts` 编译为 `runtime/dist/show-me-your-work/scripts/log.mjs`，由 `pstack_script` 的 `log` 入口调用。 |
| 🧪 测试 | `runtime/skills/show-me-your-work/scripts/log.test.ts`。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 无。 |
| 💡 推荐 | 🟠 插件实现。`pstack_script id:"log"` 用 Host Node 追加 TSV。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-063"></a>

### CAP-063 statechart 脚本树　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/create-formal-verification-skill/SKILL.md:35`、`skills/poteto-help/SKILL.md:93`、`skills/statechart/scripts/package.json:2`、`docs/guide/06-verify-and-ship.md:118` |
| 🖱️ Cursor 行为 | 0.15.49 起同一条命令有两种模式：`SPEC.tla` 做 TLA+ 模型检查并输出 Mermaid 状态图；`FILE.lean THEOREM` 让 `Extract.lean` 取出证明事实，再由 `scripts/lean/` 的流水线编译成 `lemmas.mmd`、`proof.mmd`、`report.md` 与 `facts.json`。退出码 0/1 才写文件，2 是参数或工具错误，130/143 是信号终止。入口仍是 `scripts/statechart`，按第一个位置参数的扩展名分派。 |
| 🧰 标准模式 | `sh` 启动器选择 TypeScript 运行时，调用 `statechart.ts`；原生 Windows 没有该启动器，改用 Node 直接运行 `statechart.ts`（`--disable-warning=ExperimentalWarning`，Node 22.18–22.x 或 23.6+）。进程组终止与 janitor 由 Node 脚本承担（`scripts/kill.ts`、`scripts/janitor.ts`），不再依赖 `/bin/sh`；TLC 输出按 `\r?\n` 切行。首次运行用 mise 安装 TLC 与 Java。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | TLA+ 模式依赖 mise、TLC、Java 与网络；Lean 4 模式依赖 `v4.34.1` 的 Lean 工具链（`LEAN_SYSROOT`、PATH 上的 `lean`/`lake`，或联网的 `mise`），缺失时以 2 退出且不写文件。上游的 Windows 运行方式不适用于本仓：`pstack_script` 的 `statechart` id 直接用 Host Node 运行编译产物。 |
| ⚔️ 冲突 | `statechart` 输出 Mermaid 文本，不提供图片渲染；需要图片时由用户在插件之外生成。 |
| 🚧 最终遗留 | TLC、Java 与 Lean 4.34.1 都由 mise 首次安装，依赖网络；本仓无法替代 Lean 对包代码的 elaborate，Lean 图只解释证明，不替代独立的构建与公理检查。 |
| 💡 推荐 | 🟢 直接映射。`statechart` 原样运行，两种模式都经 `pstack_script` 的 `statechart` id。TLC、Java、Lean 或网络缺失时报告不可用，只输出已有文本，不声称完成形式化检查。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

<a id="cap-064"></a>

### CAP-064 bootstrap.ts 依赖安装器　🔴 舍弃

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/poteto-mode/scripts/watch-pr/watch-pr:2` |
| 🖱️ Cursor 行为 | `watch-pr` 启动前调用 `ensureDependenciesInstalled()`，安装 `commander` 等依赖。 |
| 🧰 标准模式 | `pstack_script` 用 Host Node 执行随包 `runtime/dist` 产物。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 不随包出货 `bootstrap.ts`；`watch-pr` 的依赖在构建期打进 runtime 产物。 |
| 🧾 DSH 实现 | `package.json:90` 把 `commander` 标为 `catalog:inlined`；`runtime/dist/poteto-mode/scripts/watch-pr/cli.mjs` 直接运行。 |
| 🧪 测试 | `runtime/skills/poteto-mode/scripts/watch-pr/cli.test.ts`。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 无需联网安装依赖；仍需 `gh` 登录与网络访问。 |
| 💡 推荐 | 🔴 舍弃。构建期内联依赖，运行期没有 bootstrap 步骤。 |
| ✅ 处置 | 舍弃 |

[返回审核清单](#审核清单)

<a id="cap-065"></a>

### CAP-065 Pele 图表渲染　🟠 插件实现

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/statechart/references/render.md:3`、`skills/statechart/references/render.md:7`、`skills/statechart/references/render.md:13`、`skills/statechart/SKILL.md:129` |
| 🖱️ Cursor 行为 | statechart 用 npm 包 `pele@1.9.0` 把 `.mmd` 渲染成 SVG，API 在 `https://pele.run/api`。0.15.49 起要渲染的文件按模式分成 `chart.mmd`（TLA+）与 `lemmas.mmd`/`proof.mmd`（Lean 4 `flowchart TD`），`render.md` 为后者新增 `target`/`goalRoot`/`sorry`/`error`/`native` 等类的配色。 |
| 🧰 标准模式 | DSH 标准模式没有图表渲染器。`statechart` 把颜色写进 `chart.mmd` 的 `classDef`/`class` 行，缺的只是一个画笔。 |
| 🧩 官方插件 | 无。社区 `dsh-plugin-mermaid-gb-svg` 按固定约定转 SVG，不认 statechart 的标注配色。 |
| 🕳️ 剩余缺口 | 本包新增 `pstack_chart`：解析 statechart 发出的 Mermaid 子集，画成独立 SVG，内置 `breaks`/`mayBreak`/`bugPath`/`repeats` 调色板（后两类上游只写 `class` 不写 `classDef`），并从 `.mmd` 读取 Lean 图表的 `classDef`/`class`，不依赖 Mermaid、浏览器或外部二进制。 |
| 🧾 DSH 实现 | `src/chart.ts` 的 `pstack_chart`；`port/overrides/skills/statechart/references/render.md` 指向该工具。 |
| 🧪 测试 | `tests/chart.test.ts`。 |
| 🛠️ 插件要求与验收 | 工具 `pstack_chart`（`input` 指向 `chart.mmd`，默认写 `<input>.svg`）；`tests/chart.test.ts` 覆盖解析、配色、转义、行号报错与整份语料渲染；`pstack\skills\statechart\scripts\test\corpus` 33 份图全部可渲染。验收：`vp test run tests/chart.test.ts` 通过，且不新增运行时依赖。 |
| ⚔️ 冲突 | 布局是确定的近似值，不是 Mermaid 的排版。`chart.mmd` 仍是权威产物；无法解析的行按行号报错，不猜测。 |
| 🚧 最终遗留 | 交叉边与自环只画一条近似曲线；复杂图的可读性不如 Pele 的在线渲染。`render.md` 里的 Pele `--pele-*` 主题与明暗两套 CSS 不落地，SVG 固定用浅色调色板，图例只来自 `.mmd` 自带的 `Legend` 子图。 |
| 💡 推荐 | 🟠 插件实现。 |
| ✅ 处置 | 插件实现 |

[返回审核清单](#审核清单)

<a id="cap-066"></a>

### CAP-066 视频渲染　🔴 舍弃（延期）

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/ketchup-video/SKILL.md:27`、`skills/ketchup-video/SKILL.md:27` |
| 🖱️ Cursor 行为 | ketchup-video 要求把幻灯片渲染成带字幕的无声 mp4，逐帧检查字幕可读性与停留时长。 |
| 🧰 标准模式 | DSH 没有视频生成工具。只能通过 `bash` 调用外部渲染器。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 本插件不提供内置视频渲染器；社区 `dsh-ffmpeg` 只能做转码、字幕与抽帧。 |
| 🛠️ 插件要求与验收 | 无。本轮不实现，标记为 deferred。 |
| ⚔️ 冲突 | `ketchup` 与 `ketchup-video` 共用截图素材。插件只提供文字摘要，视频需用户在插件之外生成。 |
| 🚧 最终遗留 | 没有内置视频输出，`ketchup-video` 只能说明无法渲染。 |
| 💡 推荐 | 🔴 舍弃（延期）。本轮不做；若以后要做，先补幻灯片生成，再接 `dsh-ffmpeg`。 |
| ✅ 处置 | 舍弃 |

[返回审核清单](#审核清单)

<a id="cap-067"></a>

### CAP-067 性能测量 工具链　🟢 直接映射

| 维度 | 内容 |
|:--|:--|
| 📍 使用位置 | `skills/benchmark-checklist/SKILL.md:3`、`skills/benchmark-checklist/SKILL.md:17`、`skills/poteto-mode/playbooks/hillclimb.md:10` |
| 🖱️ Cursor 行为 | benchmark-checklist 要求用 `uptime`、`nproc`、`top`、`pidstat`、`node --cpu-prof`、`py-spy`、`perf`、`strace` 定位限制因素。 |
| 🧰 标准模式 | 全部通过 `bash` 调用。 |
| 🧩 官方插件 | 无。 |
| 🕳️ 剩余缺口 | 本机缺少 `py-spy`。其余命令可用。缺工具时按 benchmark-checklist 的要求写明限制，不猜数字。 |
| ⚔️ 冲突 | 无。 |
| 🚧 最终遗留 | 缺少 `py-spy`，Python 性能剖析只能换工具或跳过。 |
| 💡 推荐 | 🟢 直接映射。性能测量全部走 `bash`。缺少 `py-spy` 时先说明并询问是否安装；不安装时改用 `perf`、`strace` 或 `node --cpu-prof`，都没有就在报告中写明限制，不猜数字。 |
| ✅ 处置 | 直接映射 |

[返回审核清单](#审核清单)

## 脚本登记

上游脚本原样复制，不重写为 Node。下表逐个登记用途、解释器、外部命令和限制。

| 编号 | 入口 | 用途 | 解释器 | 外部命令 | 网络与写入 | 本机可用性 | 限制 |
|---|---|---|---|---|---|---|---|
| SCR-001 | `skills/poteto-mode/scripts/watch-pr/watch-pr` | babysit 与 shipping 的 PR 轮询，见 `skills/poteto-mode/playbooks/babysit.md:12` | `#!/usr/bin/env bun` | `gh`、`git` | 首次运行 `bun install --frozen-lockfile` 写 `node_modules`，需要网络 | bun 可用，gh 2.100.0 可用 | 需要 gh 登录与网络 |
| SCR-002 | `skills/poteto-mode/scripts/worktree-audit.sh` | worktree-cleanup 的工作树分类，见 `skills/poteto-mode/playbooks/worktree-cleanup.md:3` | `#!/usr/bin/env bash` | `git`、`gh`、`awk`、`du`、`stat`、`date`、`head`、`sort` | 只读审计；可能执行 `git fetch` | bash 与 git 可用 | gh 未登录时 PR 状态缺失 |
| SCR-003 | `skills/show-me-your-work/scripts/log.sh` | show-me-your-work 的 TSV 决策日志，见 `skills/show-me-your-work/SKILL.md:38` | `#!/usr/bin/env bash` | `date`、`mkdir`、`printf`、`tr` | 追加写日志文件 | 可用 | 无 |
| SCR-004 | `skills/statechart/scripts/statechart` | TLA+ 模型检查与 Mermaid 状态图，见 `skills/statechart/SKILL.md:13` | `#!/bin/sh`，依次尝试 node、bun、deno | `mise`、`java`、`tlc` | 首次 `mise install` 需要网络，写临时目录与输出目录 | node、bun、mise 可用，tlc 缺失 | 需要网络安装 TLC 与 `java@temurin-25` |
| SCR-005 | `skills/statechart/scripts/test/java.ts` | statechart 的 Java 测试辅助，调用 `ConfigOracle.java` 与 `tlc2.TLC` | `#!/usr/bin/env node` | `java`、`tlc2.TLC` | 只读测试 | java 17 可用，TLC 由 mise 安装 | 无 TLC 时不可用 |
| SCR-006 | `automations/benny` | 问题分诊与复现自动化，依赖 Slack、Cursor Automations 与 webhook | Cursor Automations | Cursor 平台 | routine 与 webhook | 不可用 | 上游 `claude-code.md` 排除 Automations，按平台排除项处理 |

## 技能覆盖索引

按扫描命中生成，用于定位。一个技能可能在正文里以同义说法要求某项能力，索引不替代上面的逐项判断。表内列出全部 58 个技能，没有任何词表命中的技能也保留，说明它对宿主没有专门接口要求，只使用通用 Bash 与文件工具，或只用文字约定。

| 技能 | 命中的能力编号 | 说明 |
|---|---|---|
| architect | CAP-003 CAP-004 CAP-023 CAP-024 CAP-028 CAP-031 | 见上方能力小节 |
| arena | CAP-001 CAP-003 CAP-004 CAP-020 CAP-023 CAP-024 CAP-026 CAP-027 CAP-028 CAP-031 | 见上方能力小节 |
| automate-me | CAP-002 CAP-004 CAP-005 CAP-011 CAP-030 CAP-034 CAP-045 | 见上方能力小节 |
| benchmark-checklist | CAP-067 | 见上方能力小节 |
| blast-radius | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| bro | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| correct | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| create-formal-verification-skill | CAP-004 CAP-056 CAP-063 | 见上方能力小节 |
| create-verification-skill | CAP-004 CAP-030 CAP-043 | 见上方能力小节 |
| figure-it-out | CAP-003 CAP-004 | 见上方能力小节 |
| how | CAP-001 CAP-004 CAP-013 CAP-014 CAP-017 CAP-023 CAP-024 CAP-026 CAP-027 CAP-028 CAP-031 | 见上方能力小节 |
| in-your-own-words | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| interrogate | CAP-004 CAP-014 | 见上方能力小节 |
| ketchup | CAP-004 CAP-012 | 见上方能力小节 |
| ketchup-video | CAP-004 CAP-066 | 见上方能力小节 |
| maintain-formal-verification-skill | CAP-004 | 见上方能力小节 |
| maintain-verification-skill | CAP-004 CAP-030 CAP-043 | 见上方能力小节 |
| make-bot-ui | CAP-035 CAP-036 CAP-046 CAP-047 | 见上方能力小节 |
| no-comments | CAP-001 CAP-004 CAP-013 CAP-016 | 见上方能力小节 |
| poteto-help | CAP-003 CAP-004 CAP-005 CAP-011 CAP-013 CAP-015 CAP-026 CAP-027 CAP-028 CAP-029 CAP-031 CAP-038 CAP-039 CAP-041 CAP-042 CAP-043 CAP-046 CAP-048 CAP-049 CAP-050 CAP-051 CAP-056 CAP-063 CAP-068 | 见上方能力小节 |
| poteto-mode | CAP-001 CAP-002 CAP-003 CAP-004 CAP-005 CAP-011 CAP-013 CAP-015 CAP-018 CAP-020 CAP-023 CAP-024 CAP-026 CAP-027 CAP-029 CAP-034 CAP-036 CAP-038 CAP-039 CAP-040 CAP-041 CAP-045 CAP-046 CAP-048 CAP-049 CAP-050 CAP-051 CAP-052 CAP-053 CAP-054 CAP-058 CAP-060 CAP-061 CAP-064 CAP-066 CAP-067 | 见上方能力小节 |
| principle-attack-the-premise | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-boundary-discipline | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-build-the-lever | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-encode-lessons-in-structure | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-exhaust-the-design-space | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-experience-first | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-explain-the-number | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-fix-root-causes | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-foundational-thinking | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-guard-the-context-window | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-laziness-protocol | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-make-operations-idempotent | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-migrate-callers-then-delete-legacy-apis | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-minimize-reader-load | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-model-the-domain | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-never-block-on-the-human | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-outcome-oriented-execution | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-prove-it-works | CAP-004 | 见上方能力小节 |
| principle-redesign-from-first-principles | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-separate-before-serializing-shared-state | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-sequence-verifiable-units | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-subtract-before-you-add | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-test-behavior-not-implementation | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| principle-type-system-discipline | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| recall | CAP-004 CAP-034 CAP-045 CAP-058 | 见上方能力小节 |
| reflect | CAP-001 CAP-004 CAP-005 CAP-011 CAP-013 CAP-014 CAP-017 CAP-023 CAP-024 CAP-025 CAP-026 CAP-027 CAP-028 CAP-030 CAP-031 CAP-032 CAP-034 CAP-038 CAP-045 CAP-054 | 见上方能力小节 |
| setup-pstack | CAP-001 CAP-002 CAP-004 CAP-023 CAP-024 CAP-026 CAP-027 CAP-028 CAP-029 CAP-031 CAP-067 | 见上方能力小节 |
| sharpen | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| show-me-your-work | CAP-004 CAP-034 CAP-062 | 见上方能力小节 |
| statechart | CAP-041 CAP-054 CAP-055 CAP-056 CAP-057 CAP-063 CAP-065 | 见上方能力小节 |
| swarm | CAP-001 CAP-003 CAP-004 CAP-013 CAP-014 CAP-018 CAP-019 CAP-020 CAP-024 CAP-026 CAP-027 CAP-028 CAP-031 | 见上方能力小节 |
| tdd | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| teach | CAP-004 | 见上方能力小节 |
| technical-writing | CAP-004 | 见上方能力小节 |
| typescript-best-practices | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| unslop | 无命中 | 无专门接口要求，使用通用 Bash 与文件工具 |
| why | CAP-001 CAP-004 CAP-005 CAP-014 CAP-017 CAP-023 CAP-024 CAP-026 CAP-027 CAP-028 CAP-031 CAP-037 CAP-045 CAP-058 CAP-067 | 见上方能力小节 |
