# 上游 release 同步

本页是一次「上游 `l246804/dsh-pstack` 发新 release，fork 怎么跟」的固定流程。它把过去需要人临场判断的三件事——跟不跟、什么时候跟、谁来点开跑——写成文件和脚本里的规则。

> **当前不跟进。** `docs/fork/upstream-base.json` 记录 `"follow": false`，fork 固定在 `v0.3.1` 基线。`scripts/release-sync-issue.mjs` 会关闭已有的跟踪 issue，并在每日检查里直接 no-op。要恢复跟进，把 `follow` 改为 `true`。

## 边界

| 项 | 规则 |
|---|---|
| 跟什么 | 当前不跟进。开关是 `docs/fork/upstream-base.json` 的 `follow`；打开后跟上游 `l246804/dsh-pstack` 的 GitHub release（含 `rc`） |
| DSH 基线 | **只跟 rc 通道**；alpha 不进 catalog、不进 `engines.dsh`、不进 CI 安装版本 |
| 内容同步 | `pstack-update`（`cursor/plugins` 的 pstack 版本）与 release 同步互不影响，等待期内照常执行 |
| 启动审批 | 不需要。release 任务可以无人审批启动 |
| 发布 | merge 可自动。稳定版发 `latest`；rc/alpha 发对应 tag；GitHub release 由 workflow 生成 |
| 失败 | 门禁连续三轮不过就停，交给人，不无限重试 |

## 判定规则

`scripts/release-gate.mjs` 是唯一判定源，生成器与人工都用它：

```bash
node scripts/release-gate.mjs --target v0.6.0-rc.2
node scripts/release-gate.mjs --target v0.6.0-rc.2 --json
```

判定只看一件事：

> 是否存在一个 **rc 版本**的 `@deepseek-ai/dsh`，满足上游该 release 的 `engines.dsh` 区间。

- 存在 → `verdict: run`，选中满足条件的最高 rc。
- 不存在 → `verdict: hold`，理由里写清缺哪一个，以及当前最新的 rc 是什么。
- 上游 `engines.node` 高于当前 Node 只记 `warnings`：它由 release PR 自己改 CI 的 Node pin，不构成 hold。

判定是自愈的：`release-held` 的 issue 每天由 `.github/workflows/upstream-sync.yml` 重判一次，条件满足自动翻成 `upstream-release`，不需要人再拍一次。

当前（2026-12-13）的状态：**不跟进**。`follow: false` 让生成器关闭 `#19` 并停止创建新的 release 跟踪 issue；DSH 0.3.0-rc.2 与 pstack 0.15.51 的同步照常走各自的通道。恢复到 `follow: true` 后，gate 仍按上表重判。

## issue 的三种状态

| 标签 | 含义 | worker 行为 |
|---|---|---|
| `release-held` | 判定为 hold | 不路由、不认领 |
| `upstream-release` | 可跑 | 路由到 `release-sync` profile，无人审批启动 |
| `risk:major` | 变更规模 | 与上面同时打；profile 声明 `allow_major` 才允许无人启动 |

issue 标题固定为 `Upstream release: <tag>`。目标变了（例如先 `rc.1` 后 `rc.2`）时**原地刷新**同一个 issue 的标题、正文、标签，并评论一句目标变更，不新开一条。

每次重判都会重写正文并清掉 `auto-sync-done`、`auto-sync-failed`、`needs-human`，所以一次失败或完成之后，下一个目标会被重新认领；`auto-sync-running` 期间不改写任务，等它结束后的下一轮再说。三个 sync workflow 的关闭步骤都按标题前缀找 issue，不依赖 worker 可能改掉的标签：失败过一轮后 `dsh-upgrade`、`pstack-update` 可能已经不在了，标签条件会让旧 issue 永久占位。

## 一次 release 怎么跑

1. 生成器解析上游最新 release，调 gate，决定 create / update / close。
2. worker 认领 `upstream-release`，在隔离 worktree 里启动 agent。
3. agent 按上游 release 的目录与工具链重做移植，验证循环最多三轮。
4. 三个窄审查（`runtime`、`port`、`evidence`）只报告不改树，再由一个 applier 统一改。
5. 开草稿 PR，正文带证据、`Risk: major`、上游 tag、回滚方式。
6. CI（含 Windows job）绿后停在这里；merge、发布由人完成。

一次 release 是**一个 issue、一个 PR**。阶段是 PR 里的提交，不拆成多个 issue。

运行前提：worker 的 `lease_ttl` 与 `stale_running_timeout` 要大于 `release-sync` 的 4 小时预算（建议 6 小时），否则宿主重启或第二台 worker 会接管仍在运行的任务。

## 完成与关闭

完成条件是三件事同时成立：

- `docs/fork/upstream-base.json` 的 `release` 等于该 tag；
- `pnpm run vps:check` 在分支上通过，CI 全绿；
- 兼容表、`CHANGELOG.md`、包版本已经按仓库规则更新。

生成器每天读 `docs/fork/upstream-base.json`：`follow` 为 `false` 时关闭已有 issue 并 no-op；`release` 与最新 tag 一致时也会自动关闭这个 issue。没有这个机器戳，开着的旧 issue 会永久压制新 release 的 issue。

## 发布标签

`release.yml` 从版本后缀选 npm dist-tag：

- 无后缀，例如 `0.6.0`：发到 `latest`。
- `-rc.N`：发到 `rc`。
- `-alpha.N`：发到 `alpha`。

`npm publish` 不传 `--tag` 会把 `latest` 指过去，所以发布步骤必须显式带 tag。`latest` 只接受无预发布后缀的版本。

## 与其他门禁的关系

- `REVIEW.md`：审查规则，release PR 与人工审查共用。
- `docs/fork/VERIFY.md`：验证命令与证据要求。
- `docs/fork/BREAKING-CHECKLIST.md`：按 diff 路径触发的破坏面清单，release PR 必读。
- `docs/fork/GATES.md`：门禁分工；`scripts/**`、`.github/**` 受 `gate-approved` 保护，release PR 若必须改 CI，要在正文里单独列出，由人 merge 时加标签。

## 相关文件

| 文件 | 作用 |
|---|---|
| `scripts/release-gate.mjs` | rc-only 判定，输出 run / hold |
| `scripts/release-sync-issue.mjs` | 生成器的 issue 生命周期（create / update / hold / close） |
| `docs/fork/upstream-base.json` | 机器戳：当前跟到哪个上游 release |
| `.github/workflows/upstream-sync.yml` | 每日检查入口 |