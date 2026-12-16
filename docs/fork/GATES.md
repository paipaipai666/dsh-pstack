# 门禁分层

本仓的门禁不是一条命令，而是七层，各自拦住不同的东西。改任何一层都要先确认下层还在。

| 层 | 在哪 | 拦住什么 | 谁能改 |
| --- | --- | --- | --- |
| 1 合并闸门 | GitHub ruleset `fork-main`（id `27968635`） | 红 PR 合不进 `fork/main`：必需 `Check (Linux)`、`Gate surface`、`DSH review` 通过 | 仓库管理员 |
| 2 门禁面 | `issue-autosync/internal/risk` + `Gate surface` check（worker 发布） | PR 改动 `scripts/`、`.github/`、`package.json`、`pnpm-workspace.yaml`、`vite.config.ts`、`port/generate.mjs`、`port/scan.mjs`、`model/`、`docs/fork/dsh-api-surface.json`、`docs/fork/BREAKING-CHECKLIST.md` 时默认要求人工 `gate-approved`；DSH patch/minor 的版本文件由 `.github/risk-policy.json` 的 `exempt` 放行，交给第 2b 层 | 仓库管理员 |
| 2b DSH 审查 | 同一通用引擎 + `policies.dsh-upgrade-auto`（worker 发布 `DSH review` check） | DSH patch/minor：按配置的 diff 分类、阈值和 `signals` 计算车道；major、受保护路径、unknown 元数据要求 `gate-approved`；fatal 信号加标签也不放行 | 仓库维护者 |
| 2c 风险策略 | `.github/risk-policy.json` | 路径分类、阈值、受保护路径、信号命令、exempt 规则；换项目只换这份文件，不复制代码 | 仓库维护者 |
| 3 版本单一事实源 | `scripts/check-dsh-pins.mjs`（`pnpm run dsh:pins`） | catalog、`port/audit.lock.json` 基线、`engines.dsh`、`port/audit.md` 指向不同 DSH 版本；CI 通过 `scripts/dsh-version.mjs` 从 catalog 取版本 | 仓库维护者 |
| 4 任务内门禁 | `issue-autosync` 的 `vps:check` 与 workflow 的 `run` 节点 | 自动化任务落地前必须有证据的运行；不过就 `needs-human` 或直接失败 | 任务配置 |
| 5 差分预言机 | `scripts/pin-dsh-version.mjs` + `scripts/dsh-api-surface.mjs` + `Next DSH (observe)` job | DSH 下一个版本是否破坏我们的类型面：跑一遍 `typecheck`/`test`，并对比 `docs/fork/dsh-api-surface.json` 里我们导入的每个符号是否仍被导出 | 仓库维护者 |

## 为什么第 1 层不是「PR 必须通过检查」那么简单

`required_status_checks` 不只对 PR 生效：实测直接 `git push fork/main` 也会被服务端拒绝（`2 of 2 required status checks are expected`）。

`bypass_actors` 里只有维护者一人，没有管理员组、没有 bot。因此 ruleset 里保留了一个 bypass：维护者本人（`actor_id 144529574`，`bypass_mode: always`）可以直接推，其余路径一律要过检查。这把"维护者在自动化本身坏掉时还能自救"这条逃生门留下，同时把自动化产物关在 PR 里。worker 只在 automerge 管线满足条件时合并 PR，检查本身由 worker 按 base branch 的 `.github/risk-policy.json` 发布。

## 第 2 层的威胁模型

需要拦的不是"有人手滑改了脚本"，而是：一个自动化 PR 把 `scripts/check-comments.mjs` 改成永远成功、把 `.github/risk-policy.json` 的保护路径删掉，或把 `package.json` 的 `vps:check` 里删掉 lint，然后门禁自己就绿了。判定逻辑放在 `issue-autosync/internal/risk`，策略文件从 **base branch** 读取，PR 不能改自己的判定条件；`gate-approved` 标签只能由有写权限的人加，代码改不了它。

第 4 层的 `vps:check` 在 VPS 上跑的是工作树里的脚本，仍属于"被审对象"；真正兜底的是第 2 层的 worker check 与第 1 层的必需检查。

### 自动发布不被自己卡住

DSH 升级会改 `package.json` 的版本/`engines`、`pnpm-workspace.yaml` 的 catalog 和 `docs/fork/dsh-api-surface.json`。策略里的 `exempt` 只对这三个文件、profile `dsh-upgrade-auto`、risk `patch|minor` 放行；`scripts/`、`.github/`、`docs/fork/BREAKING-CHECKLIST.md` 等判定面仍然要求 `gate-approved`。

放行不是信任 PR 自己：通用引擎会重新计算 diff 车道，`signals` 会跑 `check-dsh-pins` 和 `dsh-invariants`（manifest/workspace/API 导出漂移）；minor 还会跑 `check-breaking`。CI 的 DSH 安装版本由 `scripts/dsh-version.mjs` 从 catalog 派生，DSH 升级不再改 `.github/`。

## 风险分级与合并

版本差只当 **先验**，最终车道由 `issue-autosync/internal/risk` 按 base branch 的 `.github/risk-policy.json` 计算：路径分类、阈值、受保护路径和 `signals` 都在配置里，代码不写死项目名。`issue-autosync` 的 `version.Delta` 仍然计算：

- major 不同 → `major`
- major 相同、minor 不同 → `minor`
- 其余情况（patch、`rc.N` 到 `rc.N+1`、同 core 的 rc 到 stable）→ `patch`

`risk:` 标签只能把等级抬高，不能降低。典型例子：

| 变化 | 先验 |
| --- | --- |
| `0.3.0-rc.1` → `0.3.0-rc.2` | patch |
| `0.3.0-rc.1` → `0.3.1` | patch |
| `0.2.2-rc.5` → `0.2.3` | patch |
| `0.3.0-rc.1` → `0.4.0-rc.1` | minor |
| `0.4.0` → `1.0.0` | major |

通用引擎把先验和范围信号合成三条车道（阈值来自策略文件，下面是 dsh-pstack 的当前配置）：

| 车道 | 条件 | 处理 |
| --- | --- | --- |
| Green | 先验 patch/minor；手写代码 ≤ 300 LOC、≤ 10 文件、≤ 3 个目录；vendored 代码 ≤ 500 LOC、≤ 20 文件；没有 `src/`、preset、测试删除、API 导出删除 | 自动合并 |
| Yellow | 没有硬停止，但超出 Green 包络，或有 `src/`、preset、API 导出增删 | `DSH review` 深度审查后自动合并 |
| Red | major/alpha、channel 切换、受保护路径、`package.json`/workspace 越界、安全面、unknown 元数据 | 人工 `gate-approved`；alpha 和检查失败即使加标签也不放行 |

Yellow 再分 light/deep：vendored > 2000 LOC 或 > 50 文件、手写 > 1000 LOC 或 > 20 文件、> 6 个目录、preset 变化、删除导出、minor 带源码改动，都会进入 deep。deep 不是人工，只是要求独立 reviewer 和更完整的证据。

合并策略：PR 必须带 `automerge`（worker 从 issue 复制）、worker 自己创建、base 正确、version 先验 ≤ `minor`、channel 为 `stable`/`rc` 且没有 channel 切换、检查全绿、没有 changes requested、可合并；merge reviewer 审完当前 head 后 squash。`Gate surface` 和 `DSH review` 仍是必需检查。

DSH 的默认路径因此是：

- Green：worker 发布 `Gate surface`/`DSH review` 成功 check，`automerge` 标签来自 `dsh-sync`，可以自动合并。
- Yellow：同上，但 `DSH review` 使用 diff/API 信号并要求 deep review；仍然自动合并。
- Red：worker 发布 failure check，需要人工 `gate-approved` 后重新 sweep；alpha、pin/API 检查失败直接失败。major 不添加 `automerge`。

pstack 更新和 `bug` 修复不自动带 `automerge`；只有人给 issue 加了这个标签，才进入合并管线。

历史自动更新数据（11 个 `auto/pstack-*` PR，全部是 patch）说明只看版本不够：

| PR | 版本 | 手写/文件 | vendored/文件 | 新模型 |
| --- | --- | --- | --- | --- |
| #26 | 0.15.50 | 12/1 | 133/2 | Green |
| #18 | 0.15.48 | 0/0 | 33/5 | Green |
| #8 | 0.15.44 | 5/1 | 14/5 | Yellow（源码/测试改动） |
| #23 | 0.15.49 | 46/2 | 11,283/85 | Yellow deep |
| #6 | 0.15.43 | 599/15 | 1,615/69 | Red（改 `scripts/`、`port/scan.mjs`） |
| #10 | 0.15.46 | 248/11 | 139/11 | Red（改 `scripts/`、`vite.config.ts`） |

同一版本桶里既有 1 个小版本文件更新，也有一次 11k 行 vendored 子系统；版本号无法区分。新模型把 7 个判为 Green、2 个 Yellow、2 个 Red；Red 的两个都触碰了判定面，和历史人工 `gate-approved`/关闭的结果一致。

DSH 侧目前只有一个可用的 minor 样本（`0.2.2-rc.5` → `0.3.0-rc.1`，已去掉同一提交里的 gate/pull 变更）：45 行手写 diff、2 个 `src/` 文件、26 个导出删除、preset 变化，判为 Yellow deep；它需要深度自动化审查，但不需要人工。这个样本与“只有 major 需要人工”的目标一致；下一次真实 DSH 自动升级会用同一模型重新计算。

## 第 5 层：差分预言机

前四层都是"在当前 pin 的版本上正确"，回答不了"上游下一个版本会不会把我们弄坏"。第 5 层把这件事变成可执行的两步：

1. **矩阵**：`Next DSH (observe)` job 先 `node scripts/pin-dsh-version.mjs next` 把 catalog 里 22 个 `@deepseek-ai/dsh*` 条目改成 npm `next` 标签指向的版本，再 `pnpm install --no-frozen-lockfile`、`typecheck`、`test`。类型面破坏（比如 `SubagentActivationSpec` 从嵌套 `request` 改成扁平字段）会在这里直接变成编译错误，而不是等用户在运行时撞上。
2. **表面快照**：`node scripts/dsh-api-surface.mjs --write` 把"我们从每个 DSH 包里导入了哪些符号、该包当前导出了哪些符号"写进 `docs/fork/dsh-api-surface.json`；`--check` 在 CI 里对比，任何我们导入过的符号不再被导出就失败并点名（`@deepseek-ai/dsh-x no longer exports Y`）。这一层抓的是删名/改名，抓不到"还在但形状变了"——那由第 1 步的 `typecheck` 抓。

这个 job 现在是 `continue-on-error: true`，即 **observe 档**：它会跑、会红、会在 PR 上留下记录，但不阻断合并。理由是新门禁直接进 enforce 档会像早期 CI 轮询那样把流水线卡死；等它连续几个版本证明自己不误报，再改成必需检查。

第 5 层还负责"该看哪几项"：`docs/fork/BREAKING-CHECKLIST.md` 把 16 条破坏面按路径立好，`scripts/check-breaking.mjs` 从 diff 里挑出命中的三到十项，CI 与 review 提示都拿这份报告当输入。清单只报不判，判定仍然在 review 节点。

## 复现 ruleset

```bash
gh api repos/paipaipai666/dsh-pstack/rulesets --method POST --input - <<'JSON'
{
  "name": "fork-main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/heads/fork/main"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": false,
        "required_status_checks": [
          { "context": "Check (Linux)" },
          { "context": "Gate surface" },
          { "context": "DSH review" }
        ]
      } }
  ],
  "bypass_actors": [
    { "actor_id": 144529574, "actor_type": "User", "bypass_mode": "always" }
  ]
}
JSON
```

## 已知边界

- `Version bump (auto PRs)` 只对 `auto/*` 分支跑，所以不能设为必需检查：人类 PR 永远不会产生这个 check，设成必需会让所有人类 PR 卡在 "Expected"。它仍然会在自动化 PR 上失败。
- `Gate surface` 和 `DSH review` 不再包含项目逻辑；worker 每个 sweep 读取 base branch 的 `.github/risk-policy.json`，计算后通过 Commit Statuses API 直接发布这两个 commit status。status 不属于任何 check suite，同 head 上后创建的 CI 工作流不会把它藏进旧 suite。worker 下线或没有策略文件时，新 PR 会缺少 status，ruleset 会阻止合并——这是有意的 fail-closed。
- 策略文件从 base branch 读取，PR 里的同名文件不会被使用；改策略必须先在 base 上合入，再对新的 head 重新评估。worker 用 `inputs:` 哈希判断 head/labels/policy 是否变化，标签变化（例如补 `gate-approved`）会触发一次重算和新 status。`ci.yml` 只在 opened/synchronize/reopened 上运行，标签事件不再创建同 SHA 的新 check suite。
- worker 的 token 需要 `statuses:write`（classic token 为 `repo` scope）直接写 commit status；不再需要 `contents:write` 发 dispatch，也不需要 `issue-autosync-check.yml` 转发。token 没有 status 权限时，PR 会停在 "Expected"。
- `DSH review` 对非 DSH PR 也会发布 success check（“not a configured automated update”），这样全局必需检查不会卡住普通 PR。
- `DSH review` 的项目特有信号在 dsh-pstack 的 `scripts/check-dsh-pins.mjs`、`scripts/dsh-invariants.mjs`、`scripts/check-breaking.mjs`；通用 lane 逻辑在 issue-autosync。
- ruleset 不保护 tag：`release.yml` 依靠 `v*` tag 触发，而 tag 由 release 流程创建。
## 第 4 层的三档

`issue-autosync` 里新增的引擎门禁（重大变更必须有人工审批、窄评审不得改树）默认 `enforce`，可以用 `AUTOSYNC_GATES=observe` 先只记录、再收紧；`off` 是明确跳过。取值写错会在加载配置时报错，不会静默降级。

新门禁一律先 observe 一周：门禁的第一周如果只会让人加豁免，那它教会的是怎么绕过。指标与读法见 `docs/fork/REVIEW-METRICS.md`。
