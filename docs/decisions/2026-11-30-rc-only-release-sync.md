# 决策：上游 release 只在 rc 基线上无人审批同步

Status: accepted
Date: 2026-11-30
Scope: .github/workflows/upstream-sync.yml, scripts/release-gate.*, scripts/release-sync-issue.*, docs/fork/RELEASE.md, docs/fork/VERIFY.md, docs/fork/upstream-base.json, REVIEW.md, tests/release-gate.test.ts, tests/release-sync-issue.test.ts
Implemented-by: PR #20
Review: 2026-11-30

## 背景

上游 `l246804/dsh-pstack` 的 0.6.0 系列把宿主基线抬到 `@deepseek-ai/dsh` 的 alpha 通道（`>=0.2.3-alpha.3`），而本 fork 只验证过 rc（`0.2.2-rc.5`）。上游每次发版，人都要判断跟不跟、何时跟、谁点开跑；同步器又只为 pstack 内容同步建标签路由，release 类 issue 既无标签也无元数据，所以从未被认领。

## 决策

release 同步只在 rc 基线上进行：上游 release 的 `engines.dsh` 区间必须能被某个 rc 版本满足，否则保持 `release-held`，每天重判，满足后自动翻成 `upstream-release`。alpha 不进 catalog、不进 `engines.dsh`、不进 CI。

可跑时 worker 无人审批启动（`allow_major`，加载时要求存在验证门禁），终点是草稿 PR；merge、`npm publish`、GitHub release 全部人工。内容同步 `pstack-update` 与 release 同步互不影响。

## 替代方案

- **每次由人判断跟不跟**：政策是常量，重复问人只会把它变成时好时坏的口头约定；拒绝。
- **跟着上游上 alpha**：用户明确要求基线与 CI 只跟 rc；拒绝。
- **把 release 拆成多个 stage issue**：引擎的原子单位是 issue，多拆只增加认领与确认次数；改为一个 PR、阶段落在提交里；拒绝。
- **major 仍要求 approval 节点**：worker 从不 merge，PR 本身就是审批；多一道暂停只是把人工确认翻倍；拒绝。

## 后果

- `v0.6.0-rc.2` 在 `0.2.3-rc.*` 出现前保持 held，不消耗 agent 时间、不产生半成品分支。
- rc 出现后自动开跑；若上游继续要求 alpha，则继续 held。
- 发布链路不变：merge 与发布仍由人完成。
- 门禁面（`scripts/**`、`.github/**`）仍受 `gate-approved` 保护，release PR 若改 CI 需要人放行。