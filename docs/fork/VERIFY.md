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

## 本轮记录（2026-12-13，DSH patch/minor 自动审查）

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