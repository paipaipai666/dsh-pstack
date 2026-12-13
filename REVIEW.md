# 审查规则

本文件写给这个仓库的审查者看，无论是自动任务里的审查节点，还是 pull request 上的人。规则从**基础分支**读取（`git show origin/fork/main:REVIEW.md`），PR 里改这份文件不影响它自己的审查结果。

## 什么算 Important

只有这些算必须改：

- 结论错了：代码做的事和 PR 声称的不一样。
- 生成树与来源不一致：`pstack/` 里的改动无法由 `port/` 复现，或生成脚本与 `runtime/` 里的同源实现不一致。
- 版本与元数据互相矛盾：`package.json`、`pstack/plugin.json`、`pnpm-workspace.yaml`、`engines.dsh`、审计基线、两份 README 兼容表、`CHANGELOG.md` 里有任意两处对不上。
- 证据不能复现：PR 里记录的命令、退出码、输出与实际不符，或改动的文件没有任何记录在案的命令覆盖它。
- 破坏面被静默跨过：`docs/fork/BREAKING-CHECKLIST.md` 的某条被本次 diff 的路径触发，但 PR 没有给出该条的确认结论。
- 回滚变难：改动无法用一次 revert 撤销，或没有说明怎么撤销。

其余都是 Nit，最多报五条。生成树、上游快照、锁文件不报风格问题。

## 每次都要查

1. `pnpm run generate:check`：`pstack/` 与生成器、补丁、覆盖文件一致。
2. `pnpm run runtime:check`：生成树里的生产脚本在 `runtime/` 有同源实现（`poteto-mode`、`show-me-your-work`、`statechart`）。
3. `node scripts/check-dsh-pins.mjs`：catalog、审计基线、`engines.dsh` 指向同一个 DSH 版本；CI 通过 `scripts/dsh-version.mjs` 从 catalog 取版本。
4. `node scripts/dsh-api-surface.mjs --check`：我们导入的 DSH 符号没有消失或变形。
5. `node scripts/check-comments.mjs`：源码没有新增解释性注释；理由应该进提交信息、`CHANGELOG.md` 或 `docs/fork/`。
6. 兼容表与版本：`README.md`、`README.zh.md` 的表格、`FORK.md`、`docs/fork/STATUS.md`、`docs/fork/AUDIT.md` 提到当前包版本。
7. 证据：`docs/fork/VERIFY.md` 要求的命令都跑过，且输出与结论一致。

## release 同步的额外要求

- `docs/fork/upstream-base.json` 的 `release` 必须等于本次目标 tag；pstack 与 dsh 的版本以 `package.json`、`pnpm-workspace.yaml` 的实际 pin 为准，不写进这份戳。
- DSH 基线只跟 **rc**：`engines.dsh`、catalog、`port/audit.lock.json` 里出现 alpha 版本就是 Important。
- 上游 `engines.node` 高于 CI 的 Node pin 时，PR 必须显式列出这一处 CI 改动；`scripts/**`、`.github/**` 受 `gate-approved` 保护，merge 时由人加标签。
- `Gate surface` 和 `DSH review` 现在由 issue-autosync worker 读取 `.github/risk-policy.json` 后发布；dsh-pstack 不再保存风险模型代码。DSH patch/minor 的 `package.json`、`pnpm-workspace.yaml`、`docs/fork/dsh-api-surface.json` 由策略的 `exempt` 放行，`DSH review` 会跑 `check-dsh-pins`、`dsh-invariants` 和 minor 的破坏面清单。
- Red 车道（major、受保护路径、unknown 元数据、安全面）需要 `gate-approved`；fatal（pin/不变式/alpha）即使有标签也不放行。major 不会进入 automerge。
- 若上游改掉了目录结构或生成器，审查重点是「fork 侧的私有增量（`runtime/`、`src/` 里的 fork 工具、`scripts/` 门禁）有没有在新的结构上被重新接上」，而不是上游自身的改动。

## 输出格式

每条发现写一条，带证据：

```text
severity: high|medium|low
file: path:line
claim: 哪里错了
proof: 能复现的命令或读取位置
```

- 同一个问题只报一次；后续轮次只报新出现的 diff。
- 三轮之后停下来，交给人判断方向，不再重复同一类发现。
- 没有发现就明确说没有，不要用「看起来不错」凑数。