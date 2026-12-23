# 发布说明模板

`release.yml` 只认两样东西：推上去的 `v<version>` 标签，和这个目录里的 `v<version>.md`。文件必须在被打了标签的那个提交里；缺了会让发布**失败**（不是警告）——`--generate-notes` 只列合并的 PR，而 main 上直接提交、没有 PR，退回生成等于发一版空白说明。

正文由工作流逐字上传（`gh release create --notes-file`），所以这里写的每一个字都会出现在发布页上。结构由 `scripts/release-notes.mjs` 守卫，分两档：低于 `STRUCTURE_SINCE` 的历史版本保留发布时的形状（`v0.8.0`、`v0.9.0` 是双语新结构，更早的是原始形状），不回溯重写；从 `STRUCTURE_SINCE` 起是八语结构（当前常量 `0.10.0`，即第一份八语说明的版本）。

## 结构（自 `STRUCTURE_SINCE` 起为八语）

```markdown
安装包 `SAS-Launcher-<version>-x64-Setup.exe`；已装旧版可在「关于」页直接升级，项目与配置留在原处。

### 亮点
- 只在确实有值得先讲的东西时出现

### 新增 / 优化 / 修复
- 只写有内容的节，顺序固定为 亮点 → 新增 → 优化 → 修复 → 已知限制

### 已知限制
- 用户会当成缺陷的行为，一条一句

> [!IMPORTANT]
> 安装包未签名。Windows SmartScreen 会拦截首次运行：只有在信任本次构建时才选「更多信息」→「仍要运行」。

<details>
<summary>内部改动（CI、守卫、重构、文档）</summary>

- 只写发布里有影响的部分，不逐条抄提交

</details>

<details>
<summary>English</summary>

（同一结构：节标题为 Highlights / Added / Improved / Fixed / Known limitations，
含它自己的 [!IMPORTANT] 与内部改动折叠区）

</details>

<details><summary>繁體中文</summary>（同一结构）</details>
<details><summary>日本語</summary>（同一结构）</details>
<details><summary>한국어</summary>（同一结构）</details>
<details><summary>Deutsch</summary>（同一结构）</details>
<details><summary>Español</summary>（同一结构）</details>
<details><summary>Français</summary>（同一结构）</details>

**Full Changelog**: https://github.com/wtwang1998/sas-launcher/compare/v<上一个>...v<本次>
```

八语节集合必须与中文一致：删空节的规则照旧（没有内容的节整节删除），但同一节在每一语都要以对应译名出现，整节漏译会被守卫拦下。各语节标题与内部改动区标题的准确写法以 `scripts/release-notes.mjs` 的常量为准，改词须同步。

## 规则

| 规则 | 为什么 |
| --- | --- |
| 首行点明安装包名与「已装旧版怎么升」 | 覆盖升级是唯一安装路径，这句话比一张下载矩阵有用 |
| 节次只留 亮点 / 新增 / 优化 / 修复 / 已知限制 | 读者按顺序扫，位置稳定才好跳读 |
| 没有内容的节整节删掉 | 空节比缺节更糟：读者以为内容被漏了 |
| `[!IMPORTANT]` 必须在顶层（不在折叠区内） | 未签名包会被 SmartScreen 拦下，这条不能要求读者先展开才看到 |
| 「内部改动」进 `<details>`，每语一份 | CI、守卫、重构对用户没意义，但对追溯的人有用 |
| 其余七语各自折叠，顺序为 English、繁體中文、日本語、한국어、Deutsch、Español、Français | 中文读者面前只留一份正文；每位读者点一下 summary 展开自己的语言 |
| 结尾一行 `Full Changelog` compare 链接 | 追溯靠链接，不靠正文 |
| 每语不超过 120 行、全文不超过 1200 行 sanity 上限（双语旧版仍是全文 180 行） | 单语超过就不再是摘要，而是日志；总量上限只防失控的生成事故 |
| 八语节集合与中文节集合一致 | 删空节照旧，但整节漏译与正文不一致会在发布前被拦下 |

## 不写什么

- **不写逐条提交列表**。Keep a Changelog 明确批评把 commit log 当 changelog；Tauri 的 2.13.0 正文 51k 字符就是这条路的终点。要逐条追溯，`Full Changelog` 链接已经在结尾。
- **不写语言切换器**。`[English](#english)` 指向折叠区内部，GitHub 不会替你展开 `<details>`，点了看起来像坏了；「点 summary」就是切换方式。
- **八种语言自 0.10.0 起写满（这条推翻了旧版「不写八种语言」的决定）**。界面有八种语言，只写中英意味着其余六语用户永远看不到自己语言的变更说明，而发布页与应用内更新弹框是唯一的告知面。理由与完整设计见 `docs/design/2026-12-10-update-notes-dialog.md`；已发布的历史版本不回改（内容已定版），应用内精简层从 0.8.0 起回填、与详细层同守卫。代价是每版要写八份详细翻译加八语精简条目——这是明示的取舍，不是疏忽。
- **不写回退与降级**：升级只为破坏性变更负责，降级不是受支持的路径。
- **不写没人做过的承诺**，不写提交之外的内部链接。
- **正文不能只有一个链接**（Obsidian 那种写法只适合它那个量级）。

## 守卫

`scripts/release-notes.mjs` 的 `checkReleaseNotes(text, { version })` 返回问题清单，测试在 `scripts/release-notes.test.mjs`：双语模式一条通过样本 + 十三条各破坏一条规则的样本，八语模式一条通过样本 + 六条各破坏一条规则的样本。`npm run test`（也就 `npm run check`）会跑它，并顺带校验 `tauri.conf.json` 当前版本对应的那份说明——文件存在就必须通过，不存在就跳过，所以开发中的版本不会挡构建；当前版本低于 `STRUCTURE_SINCE` 时整项跳过（历史形状不回溯）。

它抓得住：版本号与安装包名对不上、任一语种节次乱序/空节/未知节、缺该语未签名提示、缺任一语种块、任一语种节集合与中文不一致、compare 链接错版本、出现提交列表、超长。另有同步守卫 `scripts/changelog-sync.test.mjs`：0.8.0 起每个详细版本必须在 `src/lib/changelog.json` 有八语齐全的精简条目，反之亦然；同一守卫还逐条校验精简条目的长度预算（中日韩 ≤ 26 个字符、拉丁语系 ≤ 56 个字符），浏览器契约 `scripts/update-notes-layout.test.mjs` 在真实 Chromium 里确认八语每条在默认对话框宽度下单行。抓不住：文案质量、翻译对错、精简条目是否真的对应详细版原文——这些只能靠发布前读一遍。

## 发布前

- 安装包名里的版本、六处版本字段和标签必须一致；`npm run version:check -- v<version>` 一次校验全部。
- `npm run test -- scripts/release-notes.test.mjs` 单独跑一遍守卫。
- 本版精简条目已写入 `src/lib/changelog.json`（八语的 新增 / 优化 / 修复），`npm run test -- scripts/changelog-sync.test.mjs` 通过；0.8.0 起每版必填，缺即发布失败；每条压在一行内（字符预算见上），并用 `npm run test -- scripts/update-notes-layout.test.mjs` 确认真实渲染单行。
- 确认 `scripts/release-notes.mjs` 的 `STRUCTURE_SINCE` 与本次标签的关系正确：首个八语版本必须等于该常量（当前 `0.10.0`），更高版本无须改动。
- 真机覆盖升级一次：数据目录、快捷方式与自启项不变。
- 每个页面的主要动作至少点一次——命令不会告诉你一个按钮被别的元素盖住。
- 100% 与 200% 缩放下各看一次任务栏图标；发布后用一个旧版本真机确认应用内更新能发现并装上本次发布。
