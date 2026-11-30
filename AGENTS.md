<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

# AGENTS.md

## Project docs

- 修改模块前阅读 `docs/architecture.md`；模块边界或入口变化时同步更新。
- 为概念命名时阅读 `docs/glossary.md`；引入新概念时补充术语。
- 开始任何仓库任务前，阅读 `docs/decisions/AGENTS.md`，按其中的查找规则阅读与任务相关的记录。

## Change scope and evidence

- 改动只覆盖任务目标与失败根因；不顺手重构、不合并模块、不改无关文件。需要扩大范围时先提出，由维护者决定。
- 不放宽、跳过或删除判定这次改动的检查（`scripts/check-*.mjs`、`scripts/gate-surface.mjs`、`.github/workflows/**`、`vite.config.ts` 里的门禁任务）。确需修改时在 PR 正文逐项列出，由维护者加 `gate-approved`。
- 完成的标准是命令的输出：按 `docs/fork/VERIFY.md` 记录命令、退出码与真实输出，不接受「应该通过」。

审查规则见 `REVIEW.md`，上游 release 的政策见 `docs/fork/RELEASE.md`。

## Commits

- 破坏性变更提交使用 Conventional Commits 的 `type!:` 形式，例如 `feat!: ...`；不要使用 `!feat:`。

## Local scratch

- 本地验证的临时文件写入仓库 `.tmp/`；后续步骤要读取的文件放在可持续访问的工作区。
- 真实插件运行测试统一走 `playground/`，遵循目录指引。真实会话的模型选择由用户确认，agent 用会话日志佐证。
