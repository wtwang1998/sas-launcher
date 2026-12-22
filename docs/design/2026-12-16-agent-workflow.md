# Agent 工作流：worktree 加 PR 验收

> Summary: Agent changes run in a per-task worktree on their own branch and land only through a maintainer-accepted pull request; the main ruleset requires the PR and the web/rust/commitlint checks.

**日期**：2026-12-16
**状态**：已实现（规则集已生效）
**更新**：2026-12-16 当日起 Rust 产物改为由 worktree 本地 `.cargo/config.toml` 自动共享（见「流程」第 2 步）。2026-12-22 起 Issue 明确为可选，分支名不再要求带 Issue 编号。

## 为什么改

2026-12-16 的三轮修复（`d17788a`、`ad9c001`、`0014164`）全部直接提交推送到 `main`，每一轮自测都通过，每一轮都是维护者在打包版真机上才发现下一层缺陷：先是边缘自动滚动缺失，再是滚过底部的大片空白，最后是行高不一致时落点线画进卡片。agent 的脚本化走查测不到打包版的真实布局与真实数据，而 `main` 当时没有任何分支保护、仓库历史上也没有过一个 PR，直推全程无门禁。这套流程就是把「验收」从 agent 自证改成必经的独立停靠点。

## 流程

> 教训（2026-12-16 用户实机复核）：此前只写了手动前缀 `CARGO_TARGET_DIR=<main-checkout>/src-tauri/target npm run test:rust`。agent 自己带前缀的命令有效，但维护者在 worktree 里直接跑 `npm run tauri dev` 时没带，cargo 退回 worktree 自己的空 `target`，从零编译 409 个单元（截图停在 265/409）。改用根目录配置自动发现后，在新建 worktree 第一次 `cargo build --manifest-path src-tauri/Cargo.toml` 只编译应用自身 1 个 crate、约 25 秒，worktree 内没有生成本地 `src-tauri/target`。

1. 开工先 `git fetch origin`，再建当前任务的 worktree 与同名分支。分支名简短、能说明改动即可（例如 `fix-edge-scroll`；有对应 Issue 时可带编号，如 `fix-7-edge-scroll`，但不是必需，也不必用 0 占位）。Issue 不是流程前提：任务可以只来自会话里的一句话，不默认创建 Issue。

   ```bash
   git worktree add ../<name> -b <name> origin/main
   ```

   在 DSH 里对应 `enter_worktree`，建在主检出的 `.agents/worktrees/<name>` 下，效果相同。
2. 引导只做一次，每个 worktree 跑 `npm ci`，并在 worktree 根写一份不进版本库的 `.cargo/config.toml`，把 cargo 的编译目录指到主检出的绝对路径（主检出是 `git worktree list` 的第一条）：

   ```toml
   [build]
   target-dir = "<main-checkout>/src-tauri/target"
   ```

   `.gitignore` 的 `.cargo/` 条目让这份本机文件不会被提交。cargo 从当前目录向上查找 `.cargo/config.toml`，所以无论在 worktree 根还是 `src-tauri/` 下跑、直接 `npm run tauri dev` 还是在终端里敲命令，都不必再记环境变量。共享的只是编译缓存（实测主检出 `src-tauri/target` 约 5.9G、`node_modules` 约 718M，逐 worktree 重编译代价太高）；cargo 会对 target 目录加锁，构建必须顺序进行，主检出与 worktree 不要同时编译。环境变量 `CARGO_TARGET_DIR` 优先级高于配置文件，设了就会覆盖它，别设。
3. 改动、测试、构建全部在 worktree 内完成；真机走查也在此时做，证据（测试名、命令、截图）留待填进 PR。
4. 推分支开 PR：标题是 conventional commit（squash 合并后即成为 `main` 的提交信息），正文按 `.github/PULL_REQUEST_TEMPLATE.md` 填验证证据；只有 PR 解决已有 Issue 时才带 `Closes #<issue>`，不要为开 PR 自行创建 Issue（除非维护者明确要求）。到这里 agent 停手：合并权和验收权在维护者。squash 合并的标题和正文就是 `main` 上的提交：合并前必须把**最终**标题和正文交给 commitlint 验证，正文每行不超过 100 列，`gh pr merge --body` 的覆盖同样要验；PR 阶段的三个检查不覆盖这一步。
5. 维护者在打包版上验收；有反馈就在同一分支追加提交再请验收，不要为反馈另开分支。验收通过后维护者用已验证的 squash 消息合并；合并会自动关闭关联的 Issue（如有）并可删远端分支，agent 随后删除本地 worktree 与分支、回主检出 `git pull` 快进。

## 服务端门禁

仓库规则集 `main-pull-request-gate`（创建时 id 29661575，状态 active）守住 `main`：

- 必须走 pull request（不要求审批人数，单人自提自合）；
- 必须过三个必需状态检查 `web`、`rust`、`commitlint`，且策略 strict（分支须先更新到最新 `main` 才能合并）——检查名就是 CI 的 job 名，改 job 名必须同步改规则集，否则合并被挡；
- 禁止强推（non-fast-forward）；
- 仓库管理员（RepositoryRole 5）保留 bypass，只作 CI 损坏时的逃生口，正常流程不用。

直推、甚至 agent 或维护者本人手滑直推，都会在服务端被拒；例外只有一种：维护者在会话里明确指示这次直推 `main`，且应当在相应 Issue 或 PR 里留痕。按变更类型开例外口子（文档、琐碎修改）被否决过：口子只会越扩越大。

## 规矩本身如何被守住

三层，缺一不可：`AGENTS.md` 的 Workflow 短节是常驻硬规矩（`scripts/workflow-rules.test.mjs` 守护其中建 worktree、禁直推、止步 PR 三条承重句和本笔记的存在，删规矩先红）；本笔记存机理与参数，改流程时先改这里；规则集是服务端拦截，不依赖任何一方自觉。

## 事故记录：v0.11.0 的 squash 正文

2026-12-16 合并 PR #11 时，`gh pr merge --squash --body` 传入了 311 字符的单行正文；PR 的 `web`、`rust`、`commitlint` 全绿，但推送 `main` 后 `commitlint` 只校验 squash 后的提交，因 `body-max-line-length`（100）报错。标签 `v0.11.0` 已指向该提交且 Release 草稿已构建，所以选择 fix-forward 新 PR、不改写历史或移动标签。防复发规则是合并前用 commitlint 验证最终 squash 标题和正文；`scripts/workflow-rules.test.mjs` 锁定 `AGENTS.md` 中的这条要求。PR 阶段只检查 PR 标题与分支提交，不给 PR 正文加 commitlint 门禁——它拦不住合并时的 `--body` 覆盖。

## 成本与取舍记录

- 不采用按会话共用 worktree：多任务串扰正是直推模式的教训。
- 不给 `node_modules` 做 junction 链回主检出：误在 worktree 里跑 `npm ci` 会污染共享目录，省下的分钟不值得。
- 共享 target 目录只共享编译缓存，不共享源码与产物语义；两边 `Cargo.lock` 一致时增量命中天然成立。改用 worktree 根 `.cargo/config.toml` 的 `build.target-dir` 后由 cargo 自己发现，不再依赖命令前缀。
- 环境里偶尔会生成被 `.gitignore` 忽略的 pnpm 残留锁文件触发锁文件守护测试，删除即可，不属于任何任务的改动。
