# 发布说明的结构与守卫：设计说明

> Summary: one bilingual release note per version, reader-first sections, no commit list, no language switcher, enforced by one pure checker that starts at 0.7.2.

**日期**：2026-12-04
**状态**：已实现

## 目标

发布页的正文就是这个仓库唯一的「发布公告」，读者是已经装了旧版、只想确认「要不要升、升了会看到什么、有什么坑」的人。旧结构（v0.3.0–v0.7.1）每版 100–190 行，同一份内容用英文再写一遍，末尾还挂着一份手抄的提交列表——三件成本叠加，把用户要看的东西埋了。

## 决策

**结构从简、顺序固定**：安装包一行（含「已装旧版怎么升」）→ 亮点 / 新增 / 优化 / 修复 / 已知限制 → 未签名提示 → 折叠的「内部改动」→ 折叠的 English → compare 链接。没有内容的节整节删掉：空节比缺节更糟，读者会以为漏了内容。

**删掉提交列表**。Keep a Changelog 明确批评把 commit log 当 changelog；Tauri 2.13.0 的正文 51k 字符是这条路的终点。追溯交给结尾的 `Full Changelog` compare 链接。

**英文折叠、去掉语言切换器**。`[English](#english)` 指向折叠区内部，GitHub 不会替读者展开 `<details>`，点过去看起来像坏了；「点 summary」本身就是切换。

**不写八种语言**。实测的桌面应用最多两种语言；多语言靠翻译平台与社区（KDE 的发布公告是网站 `.po` 词条），也有项目明确决定永不翻译。真要八语，应走「一份数据 → 生成多语 → 文档页或资产文件」，而不是在正文里堆八段。这条写进了 `docs/release-notes/README.md`，避免下次重新讨论。

**缺文件即失败**。`release.yml` 原先在缺文件时退回 `--generate-notes`，而 main 上没有 PR，生成结果是空白正文——等于发一版没有说明。现在缺文件直接 `::error::` 退出；此时 release 还是草稿，补上文件重打标签即可。

## 守卫

`scripts/release-notes.mjs` 的 `checkReleaseNotes(text, { version })` 是纯函数，返回问题清单；`scripts/release-notes.test.mjs` 用一条通过样本和十三条各破坏一条规则的样本钉住它。`npm run test` 会跑，顺带校验当前版本对应的文件（存在就必须通过）。

- **`STRUCTURE_SINCE = '0.7.2'`**：历史七份说明保留发布时的形状，不回溯重写，也不受新规则约束。改这个常量等于宣布从哪一版起要求新结构。
- **文件不存在就跳过**：开发中的版本还没写说明，不该挡构建；写进去了就必须合格。
- **抓不住的三件事**：文案质量、翻译对错、这份说明是否真的对应本次改动。它们只能靠发布前读一遍，所以模板里保留了「发布前」清单。

## 与发布工作流的关系

`release.yml` 用 `--notes-file` 逐字上传本目录的文件，并在正文缺 `[!IMPORTANT]` 时补一段通用英文提示。守卫要求顶层有这条提示，所以现在这段兜底基本不会触发——它留着是为了十年后的陌生人。
