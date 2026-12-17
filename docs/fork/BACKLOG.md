# dsh-pstack fork backlog

> 基于 `l246804/dsh-pstack` v0.3.1（pstack 0.15.36），fork 版本 `0.5.3`
> 目标 DSH：0.3.0-rc.3（npm rc 通道；兼容键 `dsh-0.3.0-rc.3+port-v1`）
> 状态：A 全部完成；B 的 FIX-01 至 FIX-09 基本完成（FIX-03 的 maxDepth 与 FIX-08 的真实集成 smoke 除外）；ADD-01 已提前落地
> 维护原则：保留 MIT 许可证与原作者署名；优先把通用修复回馈上游，长期分叉只保留 DSH 版本适配和团队特有功能。

## 进度（2026-11-10，rebase 到上游 0.3.1）

| 项 | 状态 | 说明 |
|---|---|---|
| RB-01 生成树迁移 | 已完成 | 生成树从 `pstack/pstack/` 移到 `pstack/`，由 `port/generate.mjs` 整体重写，`--check` 进 CI |
| RB-02 `src/` 拍平 | 已完成 | fork 的五个模块迁到 `src/`，`src/internal/` 不再存在 |
| RB-03 bundle 行 | 已完成 | 采用上游三行技能与五个 preset，再追加 `pstack-doctor`、`pstack-script-policy`、`pstack-script` |
| RB-04 客户端 | 已完成 | 采用上游客户端与角色 Remote，删除 fork 旧对话框与可选插件页（`src/remote.ts` 在 0.5.0 以远程派发工具的身份重新出现） |
| RB-05 runtime 构建 | 已完成 | 第三个 pack 构建 `runtime/`，`scripts/replace-runtime-scripts.mjs` 替换生成树里的脚本并丢弃编译后的测试 |
| RB-06 审核门 | 已完成 | `port/scan.mjs --check-lock` 与 `--check port/audit.md` 取代 fork 自建的 parity/drift 测试 |
| REMOTE 远程派发 | 已完成（0.5.0-beta.1） | `pstack_remote` 五个动作、`pstack-remote` 注册表与审批、`$DSH_HOME/remote/jobs` 作业记录、`docs/remote-worker.md` 契约；19 条单测覆盖本地/超时/取消/HTTP 流 |

## 建议的第一批（MVP）

如果只选一轮，建议先做这 8 项：

`FND-01`, `FND-02`, `FND-03`, `FIX-01`, `FIX-02`, `FIX-03`, `FIX-04`, `FIX-08`

目标：先把 fork 变成可重复构建、可测试、可发布的基线，再解决最影响日常使用的安全/体验问题。

---

## A. Fork 基建（FND）

| ID | 类型 | 优先级 | 内容 | 为什么 | 验收标准 | 预估 | 依赖/风险 |
|---|---|---|---|---|---|---|---|
| FND-01 | 基建 | P0 | 创建 GitHub fork / 组织仓库，配置 `origin`（我们的 fork）和 `upstream`（l246804），包名改为 `@your-scope/dsh-pstack` | 当前只是本地工作副本；需要真实远程、issue/PR 和发布入口 | `git remote -v` 正确；GitHub 页面可见 fork；包名不冲突 | S | 需要 GitHub 登录/组织权限 |
| FND-02 | 基建 | P0 | 锁定 DSH 0.2.2-rc.1 兼容基线，建立 `compat/dsh-0.2.2` 分支和版本矩阵 | 上游按 DSH alpha.3 构建，rc.1 未显式验收；后续 DSH 还会破坏性变更 | `pnpm install` + `vp check` + `vp test` 在 rc.1 通过；README 写明支持范围 | M | 需要 Node >=24.21.1；当前本机 Node 24.15，需要升级/用 corepack |
| FND-03 | 基建 | P0 | 添加 GitHub Actions：typecheck、test、build、`generate-pstack-harness-tree.mjs --check`，并加 Windows runner | 上游只有 release workflow；没有 PR CI，DSH API 漂移无法在 PR 阶段发现 | PR 上 4 个 job 全绿；Windows runner 至少跑安装+`pstack_script` smoke | M | Windows runner 可能需要处理 pwsh/bash 差异 |
| FND-04 | 基建 | P1 | 添加 upstream 同步 workflow：定期检查 `cursor/plugins` 的 pstack 与 DSH 版本变化，开 issue/PR | pstack 0.15.36 会继续更新；手工同步容易漏 | 每周自动检查；有变化时生成 issue/PR；无变化时不产生噪音 | M | 需要 GitHub token 权限；上游 submodule 拉取成本 |
| FND-05 | 基建 | P1 | 增加 `FORK.md`、`NOTICE`、`CHANGELOG`、发布流程（npm dist-tag / GitHub release） | 合规、可追溯、避免和原包混淆 | 保留 MIT 和原作者版权；说明修改点；发布流程文档可执行 | S | 无 |
| FND-06 | 基建 | P2 | 添加 `pnpm bootstrap` / `doctor` 脚本：检查 Node、pnpm、git submodule、DSH 版本 | 新成员/CI 环境搭建容易卡在版本和 submodule | 一条命令报告缺什么；CI 复用同一脚本 | S | 无 |

## B. 修复与加固（FIX）

| ID | 类型 | 优先级 | 内容 | 为什么 | 验收标准 | 预估 | 依赖/风险 |
|---|---|---|---|---|---|---|---|
| FIX-01 | 安全 | P0 | `pstack_script` 增加审批/显式 opt-in/审计模式，不再默认绕过 bash 审批与文件系统沙箱 | 当前任何能调用工具的内容都能在无审批下运行随包脚本；这是最大的安全边界 | 默认需要用户确认或配置显式允许；审计记录 id/args/cwd/结果；现有测试更新 | M | 需要 DSH 的 approval/fs API；Desktop Electron 路径要验证 |
| FIX-02 | 体验 | P0 | 增加根 `pstack` agent preset（或 `pstack-mode`），让 `/poteto-mode` 可在会话内常驻 | 当前每个任务都要重新输入 `/poteto-mode`；Cursor 的核心体验缺失 | 新会话选择 `pstack` preset 后，每轮自动带 poteto-mode persona；不破坏 `poteto-agent` / `comment-sicko` | M | 需要 DSH agent preset 支持；参考 lqhl/dsh-pstack 的 `pstack` preset |
| FIX-03 | 正确性 | P1 | `maxDepth` 默认从 2 调到 3，或加 `pstack_doctor` 检测 `/orchestrate` 需求并提示 | 自己的审查文档建议至少 3；默认 2 对三级编排偏小 | `/orchestrate` 开箱能启动 coordinator→subcoordinator→worker；测试覆盖 | S | 需确认 DSH `maxDepth` 语义和并发上限 |
| FIX-04 | 文档 | P1 | 清理生成树中残留的 Cursor 文案：`poteto-help` 的 Option+Enter/Custom Mode、`guide/01-setup.md` 的 Custom Mode 等 | 用户会照 Cursor 文档操作，但 DSH 没有该功能；与 `dsh.md` 矛盾 | 安装后 `/poteto-help`、`/setup-pstack` 不再出现 Cursor-only 指令；用 `pstack/harness/` 覆盖或生成期改写 | S | 需同步更新中英文 |
| FIX-05 | 可靠性 | P1 | 生成期原生 DSH 文本转译：把 `Task`、`subagent_type`、`.cursor`、`pstack-models.mdc`、Cursor 模型 slug 等替换为 DSH 等价物 | 目前 58 个 skill 中有 23 个只加“读 dsh.md”指针，模型每轮都要翻译，容易误调用 | 生成树不再出现 Cursor-only 调用名；`generate --check` 可重复；保留 upstream 原文副本 | L | 改写风险高，需要逐技能回归；建议先覆盖 `poteto-mode`/`how`/`why`/`arena`/`swarm`/`interrogate`/`reflect` |
| FIX-06 | Windows | P1 | Windows 兼容性加固：pwsh 命令、路径、CRLF、`pstack_script` 的 Electron/Node 运行时、测试矩阵 | 本机是 Windows；上游只在 Web/Linux 路径验证 | Windows 上 `/poteto-mode`、`pstack_script`、`pstack_subagent` smoke 通过 | M | CUA/desktop 仍无法完整支持，只能做 shell/脚本层 |
| FIX-07 | 正确性 | P2 | 给 `pstack_subagent` 的 `role`/`roleIndex`/`reasoningEffort`/`cwd` schema 增加更友好的空值/错误提示 | 当前所有参数都要求显式传 null，模型容易漏传导致调用失败 | 常见遗漏返回可操作的错误；测试覆盖 | S | 无 |
| FIX-08 | 可靠性 | P2 | 增加真实 DSH 集成测试：`pstack_subagent`、`pstack_script`、`pstack_skill`、角色文件读写 | 现有 18 个测试文件多为单元/渲染测试，缺真实 API 集成 | CI 中启动隔离 DSH profile，跑真实子代理/脚本 smoke | L | 需要隔离 DSH home/profile；可能依赖凭证 |
| FIX-09 | 文档 | P2 | 统一 `README.md` / `README.zh.md` / `pstack/README.md` 的版本和兼容矩阵，修复 npm latest 落后 main | 用户按 README 安装 `dsh-pstack` 可能拿到 0.2.1，不是 0.3.0-beta.1 | README 明确 GitHub tag 安装；npm beta dist-tag 发布 | S | 需要 npm 发布权限 |

## C. 新增能力（ADD）

| ID | 类型 | 优先级 | 内容 | 为什么 | 验收标准 | 预估 | 依赖/风险 |
|---|---|---|---|---|---|---|---|
| ADD-01 | 新增 | P1 | `pstack_doctor`：检查 `git`、`gh`、`node`、`ffmpeg`、`mise`/Java、可选插件（session-search/forge/browser/CUA/terminal）、MCP server | 很多 playbook 失败不是代码问题，而是外部依赖/可选插件没开 | 一条命令输出“可用/缺失/会降级”；每个缺口给出启用命令 | M | 需要 DSH 插件管理器/命令探测 |
| ADD-02 | 新增 | P1 | `pstack_pr`：模型侧 GitHub PR 工具，封装 `gh pr create/view/checks/comment/review/merge` | 当前没有模型侧 change-request 工具，只有 `watch-pr` 轮询 | 结构化 JSON；支持 create/read/comment/review/merge；测试覆盖 | M | 需要 `gh` 登录；不能替代 Cursor 内置 PR 面板 |
| ADD-03 | 新增 | P2 | `pstack_mcp_categories`：扫描已注册 `mcp__*` 工具，映射到 `why` 的 7 类证据源 | `why` 的自动类别发现缺失，用户要手动配置 MCP | 工具返回每类可用/缺失；`/why` 能按结果派 investigator | M | MCP client 必须先配置 |
| ADD-04 | 新增 | P2 | `pstack_record`：封装 ffmpeg/OBS/系统录屏，输出视频/帧级证据 | DSH 没有内置录屏；视觉类 playbook 需要视频 | 给定命令/窗口能录制 mp4 并返回路径；失败有明确降级 | M | Windows/macOS/Linux 录制差异大 |
| ADD-05 | 新增 | P2 | `pstack_update`：检查 fork、pstack 上游、DSH 版本，输出升级建议 | 现在依赖人工看 README/commit | 报告当前版本/最新版本/破坏性边界/建议动作 | S | 需要 GitHub API 或 git fetch |
| ADD-06 | 新增 | P2 | 自动检测并建议可选插件（已有推荐页，可做自动探测/缺失提醒） | 用户经常漏开 session-search/forge/browser，导致 playbook 降级 | 启动时/首次使用提示缺失项；不自动启用 | S | 已有 `optional-plugins` 基础设施，可复用 |
| ADD-07 | 新增 | P2 | Headless/CLI profile 支持：`ask_user_question` 的纯文本 fallback、`agentPresets` 可用性检测 | 当前只以 Web profile 为唯一基准 | `dsh headless` 能跑 `/poteto-mode` 的最小流程 | L | DSH headless 能力有限；可能只支持子集 |
| ADD-08 | 新增 | P3 | 角色配置页增强：批量导入/导出、角色预设、复制到另一台机器 | 17 个角色逐个配置麻烦 | 导出 JSON/MDC；导入校验；预设模板 | M | UI 工作量大 |
| ADD-09 | 新增 | P3 | `pstack_status` 健康面板：当前角色路由、可用模型、启用插件、脚本依赖、最近失败 | 排障入口分散 | 一个页面/工具汇总状态 | M | 需要收集多个服务状态 |
| ADD-10 | 新增 | P1 | 新增 `pstack-auto` 根 preset：额外挂一个 `dsh-skill-filesystem` 行，指向生成树里去掉 `disable-model-invocation` 的少量入口技能，让模型在匹配任务里自己加载；预设名带 “(experimental)”，首次用该预设的 Session 在 Web UI 里弹一次实验性提示（`044cd8e`、`1be177d`） | 58/59 技能默认隐藏，用户必须手动触发，上手成本高；实验证明只有"可见目录"改变行为，索引旁路无效；路由与可见性都还是实验能力，需要在选用时告知风险 | 已达成：入口集合非对照首次命中 6/10（基线 0/10），固定上下文成本 +413 token；实验性标注与浮层提示已落地（`1be177d`）；`playground/cases` 自动触发回归已落地（`CASE-PSTACK-AUTO-SKILL-01`：有可见树时首次加载即 `skill:unslop`，同一提示在无可见树的 profile 下零加载）；Web 端已确认预设卡片带“（实验性）”、选中时弹一次提示、`知道了` 按 Session 记住，且该行为由 `vp run ui:auto-preset -- '<token URL>'` 自动回归（退出码 0/1/2；选普通 Poteto 模式时零弹窗，作为负对照）；剩余：入口集合仍需按真实任务继续调 | M | 入口集合要逐个调；部分放弃上游"操作者规则手动加载"的意图；实验期提示会降低一点转化 |
| ADD-11 | 新增 | P1 | 把 `pstack-playbook-router` 接进 `pstack-auto` preset：每条用户消息做一次 playbook 路由，命中就注入一句"该走哪个 playbook 的哪一步"，正文仍由模型自己打开（已落地 `044cd8e`，解析失败重试见 `a9f5b63`） | 第二轮实验：不路由时 6 个任务 0 次打开 playbook，路由后有路由即读 4/4；路由每次约 1k token、1.1–2.3 s | 已达成：非对照任务首次命中 5/5、对照零误报；剩余：`feature`/`multi-phase-plan` 歧义处置（BL-06）；`playground/cases` 增加一条路由回归 | M | 失败模式已实测两类：路由选错（`feature`→`multi-phase-plan`）、路由不出 JSON（`bug-entry`）；无 trace 时两类都不可见 |

## D. 平台边界（PLAT，暂缓/不修）

| ID | 内容 | 处置 |
|---|---|---|
| PLAT-01 | Cursor Automations、webhook、`SendToUser`、routine wake | 平台限制；文档标注跳过，不做假实现 |
| PLAT-02 | Bugbot 启动/配置/等待 | 只支持已有 comment 当普通 review thread |
| PLAT-03 | Cursor cloud agents、Projects | 用本地 worktree/后台 job 替代；不承诺完整 |
| PLAT-04 | CUA Windows 完整支持 | 等 DSH 核心；当前只 macOS PTC |
| PLAT-05 | forge 事件订阅 / `/loop` | 用 `create_goal` + `schedule_create` + 后台轮询；不做假事件总线 |
| PLAT-06 | 内置视频渲染 / 图像生成 / TLA+ | 外部工具或 `ADD-04` 包装；不内置 |

---

## 备注

- 所有“修复”项都应在 `fork/main` 上以独立 commit/PR 完成，便于回馈上游。
- 所有“新增”项优先做成插件内工具/技能，不改 DSH 核心；只有 `FIX-02`（根 preset）可能需要 DSH preset API。
- 平台边界项不进入第一批；如果用户选择，也只做文档/降级说明。

## 进度（2026-11-10）

- `FIX-01`..`FIX-09`、`ADD-01` 基本完成；`FIX-03` 的 `maxDepth` 仍为 2，`FIX-08` 的真实 DSH 集成 smoke 尚未做。`0.5.0-beta.6` 已发布，`latest` 与 `beta` 都指向它。
- 本次质量补丁修掉 6 处用户级技能路径、两条永不命中的 `environment` 规则、缺失的 `generalPurpose`/`readonly: false`/`readonly/Ask mode` 覆盖，生成器新增 `TEXT_REWRITES` 命中守卫，把 `agent-browser` 定为仓库自用 dev 技能（根 manifest 与根锁保留、同步到 `.agents/skills/`，供 playground 浏览器自动化，不随包发货）并补齐锁条目，README 加双语仓库结构表，FORK.md 说明空 submodule。

后续仍未做（按发现顺序）：

| ID | 内容 | 为什么现在不做 | 何时做 |
|---|---|---|---|
| BL-01 | `run_in_background: true` 保持原样，不翻译 | 逐字替换在 `arena`、`poteto-mode`、`swarm` 三处都会破坏句子语法；现有做法是在 `<dsh_adapter>` 与 `dsh.md` 表里说明“省略该字段” | 等 DSH 子代理接口支持后台子代理时再映射 |
| BL-02 | 两个锁文件的分工需要写进文档 | `skills/skills-lock.json` 记录随包发布的 vendored 技能（`skills/.agents/skills/`）的来源与 hash；根 `skills-lock.json` 记录仓库自用技能（`.agents/skills/`，含 `agent-browser`、authored 与 mattpocock 对）；两者由 `tests/skill-sources.test.ts` 双向校验 | 下一次改 vendored 技能时同步，避免再出现单边缺条目 |
| BL-04 | `typescript-best-practices` 的 `paths` 字段在 DSH 失效 | `dsh-skill-filesystem` 的 frontmatter 只认 `name`、`description` 等字段，`paths` 被忽略；DSH 没有按文件路径自动挂载技能的机制 | 等 DSH 技能清单支持路径条件 |
| BL-05 | `pstack-skill-index` 索引旁路实测无效 | 每轮多花 2.1–2.3k 固定上下文，非对照任务首次命中只有 3/10（全量可见 5/7、精选 10 个 6/10）；只在提示词字面命中英文触发词时生效 | 已按实验结论搁置，见 `docs/fork/SKILL-DISCOVERY.md`；若改用语义路由再评估 |
| BL-06 | `feature` 与 `multi-phase-plan` 的边界没定 | 实测两者对大改动都成立：一个客户端+宿主配置页重写被路由到 `multi-phase-plan`，模型照做，于是"读对了路由、读错了 playbook" | 定 playbook 分类或加一条"由 `feature` 转 `multi-phase-plan`"的交接规则时一并处理 |

`BL-03` 于 2026-12-02 关闭。`scripts/skills-lock.mjs` 复刻 `skills@1.7.4` 的 `computeSkillFolderHash`：排除 `.git` 与 `node_modules`，按相对路径 `localeCompare` 排序后，对每个文件依次更新 `sha256(relativePath)` 与文件字节；文本文件先归一化 CRLF 为 LF，`prepare` 成功后由 `--write` 写入规范形式，`vps:check`/`ci` 跑 `--check`。升级 `skills`（`pnpm-workspace.yaml` 的 `agentic` catalog）时先核对该函数的实现；若算法变化，`--check` 会立即报错，不要直接改写哈希。
