# 发布说明模板

`release.yml` 只认两样东西：推上去的 `v<version>` 标签，和这个目录里的 `v<version>.md`。文件必须在被打了标签的那个提交里；缺了会让发布**失败**（不是警告）——`--generate-notes` 只列合并的 PR，而 main 上直接提交、没有 PR，退回生成等于发一版空白说明。

正文由工作流逐字上传（`gh release create --notes-file`），所以这里写的每一个字都会出现在发布页上。结构由 `scripts/release-notes.mjs` 守卫，规则从 `STRUCTURE_SINCE`（`0.7.2`）起生效；`v0.3.0`–`v0.7.1` 保留发布时的原始形状，不回溯重写。

## 结构（v0.7.2 起）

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

（英文同一结构，含它自己的 IMPORTANT 提示）

</details>

**Full Changelog**: https://github.com/wtwang1998/sas-launcher/compare/v<上一个>...v<本次>
```

## 规则

| 规则 | 为什么 |
| --- | --- |
| 首行点明安装包名与「已装旧版怎么升」 | 覆盖升级是唯一安装路径，这句话比一张下载矩阵有用 |
| 节次只留 亮点 / 新增 / 优化 / 修复 / 已知限制 | 读者按顺序扫，位置稳定才好跳读 |
| 没有内容的节整节删掉 | 空节比缺节更糟：读者以为内容被漏了 |
| `[!IMPORTANT]` 必须在顶层（不在折叠区内） | 未签名包会被 SmartScreen 拦下，这条不能要求读者先展开才看到 |
| 「内部改动」进 `<details>` | CI、守卫、重构对用户没意义，但对追溯的人有用 |
| 英文放 `<summary>English</summary>` | 中文读者面前只留一份正文；英文读者点一下展开 |
| 结尾一行 `Full Changelog` compare 链接 | 追溯靠链接，不靠正文 |
| 全文不超过 180 行 | 超过就不再是摘要，而是日志 |

## 不写什么

- **不写逐条提交列表**。Keep a Changelog 明确批评把 commit log 当 changelog；Tauri 的 2.13.0 正文 51k 字符就是这条路的终点。要逐条追溯，`Full Changelog` 链接已经在结尾。
- **不写语言切换器**。`[English](#english)` 指向折叠区内部，GitHub 不会替你展开 `<details>`，点了看起来像坏了；「点 summary」就是切换方式。
- **不写八种语言**。实测的桌面应用里最多只写两种语言（[Motrix](https://github.com/agalwood/Motrix/releases/tag/v2.5.2) 中英、[Clash Verge Rev](https://github.com/clash-verge-rev/clash-verge-rev/releases/tag/v2.5.10) 只写中文）；多语言发布说明靠的是翻译平台与社区（KDE 的发布公告进的是网站 `.po` 词条，[Plasma 6.3 的 release notes 翻译就在 Phabricator 上](https://phabricator.kde.org/D30985)），也有项目明确决定发布说明永不翻译（[ADR-0078](https://github.com/sowoi/check-opencloud-security/blob/main/adr/0078-changelogs-and-release-notes-are-never-translated.md)）。真要八语，走「一份数据 → 生成多语 → 发布为文档页或资产文件，正文只放索引」，而不是在正文里堆八段。
- **不写回退与降级**：升级只为破坏性变更负责，降级不是受支持的路径。
- **不写没人做过的承诺**，不写提交之外的内部链接。
- **正文不能只有一个链接**（Obsidian 那种写法只适合它那个量级）。

## 守卫

`scripts/release-notes.mjs` 的 `checkReleaseNotes(text, { version })` 返回问题清单，测试在 `scripts/release-notes.test.mjs`：一条通过样本 + 十三条各破坏一条规则的样本。`npm run test`（也就 `npm run check`）会跑它，并顺带校验 `tauri.conf.json` 当前版本对应的那份说明——文件存在就必须通过，不存在就跳过，所以开发中的版本不会挡构建。

它抓得住：版本号与安装包名对不上、节次乱序、空节、未知节、缺未签名提示、缺英文半区、英文半区没内容、compare 链接错版本、出现提交列表、超长。抓不住：文案质量、翻译对错、以及这份说明是否真的对应本次改动——那三样只能靠发布前读一遍。

## 发布前

- 安装包名里的版本、六处版本字段和标签必须一致；`npm run version:check -- v<version>` 一次校验全部。
- `npm run test -- scripts/release-notes.test.mjs` 单独跑一遍守卫。
- 真机覆盖升级一次：数据目录、快捷方式与自启项不变。
- 每个页面的主要动作至少点一次——命令不会告诉你一个按钮被别的元素盖住。
- 100% 与 200% 缩放下各看一次任务栏图标；发布后用一个旧版本真机确认应用内更新能发现并装上本次发布。
