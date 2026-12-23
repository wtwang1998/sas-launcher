# 更新后首次启动弹框：设计说明

> Summary: after an in-app update restarts the app, the first visible launch shows a one-shot modal listing the simplified Added/Improved/Fixed notes of every intermediate version in the reader's language; detailed notes become eight-language on the release page, the in-app data is a separate bundled JSON, and the seen-version is written back only on dismiss.

**日期**：2026-12-10
**状态**：已实现，随 0.10.0 发布

## 目标

应用内更新装完会自动拉起新版本（见 `2026-12-01-in-app-update.md`）。新版本第一次真正显示在用户面前时，弹一个 cc-switch 式模态框：列出从用户上一个版本到当前版之间每个中间版本的主要变化，只列 新增 / 优化 / 修复 三类精简条目，按界面语言展示，看完即关、只弹一次。用户不用打开浏览器，就能回答「这几个版本我升到了什么、多了什么」。

## 非目标

- 不做开关：「设置 → 更新」不新增任何项（与 cc-switch 一致，用户明确不要）。
- 不做重看入口：关于页不改，不加「上次更新了什么」的按钮；想深究走弹框里的外链或关于页既有的「更新日志」外链。
- 不新增任何网络请求：精简数据内置，离线也能弹；不碰启动时检查更新的既有逻辑与开关。
- 不改 CSP、capabilities、`identifier` / installerHooks / NSIS 安装范围，不引入 `tauri-plugin-updater`。
- 不回改已发布的 GitHub 发布页；不把 亮点 / 已知限制 / 内部改动 放进弹框（它们只属于详细层）。

## 与既有决策的关系

`2026-12-04-release-notes.md` 定过「发布说明不写八种语言」。本设计推翻这条，理由记在这里：应用有八种界面语言，只写中英意味着六种语言的用户永远看不到自己语言的变更说明，而弹框（以及发布页）是唯一告知面。通过标准改为：详细层与精简层都写满八语，守卫 `STRUCTURE_SINCE` 后移到第一份八语详细说明所在的版本；旧决策文档保留作历史记录，本节即其 superseded 声明。

## 决策

**两层内容（照 cc-switch 的分层）**：详细层是 `docs/release-notes/v<version>.md`，逐字上传到 GitHub Release 页，供深究；精简层是独立提交、打进 bundle 的八语 JSON，只装三类短句，供弹框渲染。两层是两个文件、两种粒度，精简条目独立撰写（详版的子集摘要），不是从详版自动抽取——自动抽取会把长句原样搬进弹框。对应关系靠结构守卫兜底，与现有守卫承认同一盲区：查得了结构，查不了文案是否对应。

**详细层八语结构**：中文节在顶部可见（安装包行、五节、顶层 `[!IMPORTANT]`、折叠的内部改动），其余七语各一个 `<details>`，顺序 English、繁體中文、日本語、한국어、Deutsch、Español、Français。每语节自带本语的节标题、本语的未签名 `[!IMPORTANT]` 与本语的「内部改动」折叠区（八语全写，不省略）。`Full Changelog` compare 行仍在全文末尾一行。各语种节标题对照（写第一份八语说明时如改词，须同步模板与 checker）：

| 语种 | 亮点 | 新增 | 优化 | 修复 | 已知限制 |
| --- | --- | --- | --- | --- | --- |
| zh-Hans | 亮点 | 新增 | 优化 | 修复 | 已知限制 |
| en | Highlights | Added | Improved | Fixed | Known limitations |
| zh-Hant | 亮點 | 新增 | 優化 | 修復 | 已知限制 |
| ja | ハイライト | 追加 | 改善 | 修正 | 既知の制限 |
| ko | 하이라이트 | 추가 | 개선 | 수정 | 알려진 제한 |
| de | Höhepunkte | Neu | Verbessert | Behoben | Bekannte Einschränkungen |
| es | Destacados | Agregado | Mejorado | Corregido | Limitaciones conocidas |
| fr | Points forts | Ajout | Amélioré | Corrigé | Limitations connues |

**详细层守卫改造**：`scripts/release-notes.mjs` 的 `splitHalves` 改为按语言切分（中文顶层 + 七个 `<summary>` 语言标记），逐语校验：节顺序与非空、至少一节变更内容、本语 `[!IMPORTANT]` 与内部改动区存在；安装包名与 compare 行只查中文区与全文末尾（与现行相同）。删空节规则沿用现行惯例（`docs/release-notes/README.md`：没有内容的节整节删除），并要求八语的节集合与中文的节集合完全一致——同一节在每一语都以对应译名出现，漏译整节即红灯。现行「全文 ≤180 行」废除，改为每语节 ≤120 行、全文 ≤1200 行的宽松 sanity 上限。`STRUCTURE_SINCE` 的取值定为第一份八语详细说明所在的版本，在该版随发布提交时与经过改造的守卫同批写入；版本号在实现期不预定（预定高了会让首份八语说明逃出守卫），撰写首份八语详细说明是发布动作、不在实现工作内。在此之前，守卫对当前开发版本说明的校验沿用现行规则：文件存在就必须通过结构校验（结构规则改造完成后即按新结构校验其已写语种），版本低于 `STRUCTURE_SINCE` 的历史文件不回溯校验。精简层同步守卫（下限 0.8.0）不依赖 `STRUCTURE_SINCE`，八语详细层生效前即行使。

**精简层数据**：`src/lib/changelog.json`，形状为版本数组，每项含 `version` 与按语言键（`en` / `ja` / `zh-Hans` / `zh-Hant` / `ko` / `de` / `es` / `fr`，即现有 `Language` 值）索引的三类条目数组（`added` / `improved` / `fixed`）。条数不设上限，按详版实际条目逐条写成独立短句；版内呈现顺序固定 新增→优化→修复。存量下限 `0.8.0`：0.8.0、0.9.0 两版回填八语精简条目（由现行中英详版翻译、改写为短句）；下限以下的版本不进数据，跳版时弹框静默截断到下限。已发布 GitHub 页不回改。新版发布时精简条目缺失与详版 md 缺文件同样待遇：守卫红灯、发布失败。

**已看版本记录**：Rust `Settings` 新增 `last_seen_version: String`（容器已有 `#[serde(default)]`，旧 `settings.json` 缺键取空串，无需迁移），`View` 同步暴露该字段（Rust DTO 变更按仓库硬约束同批改 `src/api.ts`）。写回走无参命令 `acknowledge_version`：只写构建版本本身，前端不能伪造；返回更新后的 `View`，与既有 `set_*` 命令一致。

**何时弹（决策一次）**：App 首次快照（`view` 非空）读到后用 `useRef` 只决策一次，与「启动时预取一次」的既有惯例同形。用 `src/lib/update.ts` 的版本比较做三分类：`last_seen` 为空或非版本格式 → 当首次运行，静默写回当前版、不弹；`last_seen` 等于当前版 → 无事；`last_seen` 小于当前版 → 产生待弹切片 `(last_seen, 当前版]`（新版在前，由纯函数 `updateSlice` 给出）；`last_seen` 大于当前版（开发构建/降级残留）→ 不弹、不改写。弹框未关时应用退出，`last_seen` 不写回，下次启动再弹——这是有意语义：没点掉等于没看过。分类为 show 但切片为空（精简数据损坏、当前版条目缺失、或开发构建版本先于其条目存在）时同样不弹、不写回：没展示过就不标记，后续版本补齐条目后该版说明自然可达；静默写回只适用于 fresh 一路。

**窗口不可见不弹**：待弹状态存在 App，窗口首次可见后才真正打开模态（托盘启动/`start_minimized` 零打扰）。感知可见性的具体信号（窗口事件/focus 事件）留给实现者，但行为不变：窗口没显示过，弹框绝不在看不见的地方打开。与既有确认框共存时，一次只显示一个模态（`modality.md`：不叠弹）。

**弹框形态**：新组件 `UpdateNotes`（`src/components/`），走原生 `<dialog>` 并复用确认框已验证的焦点/Esc/关闭动画模式，但内容模型是阅读型而非确认型：标题「已更新到 v<当前版>」、副题「自 v<last_seen> 以来的更新」；每版一个标题行（`v<version>` + 右侧「详情↗」外链到该版 Release 页，即 `releases/tag/v<version>`）；每条前置类别 chip，chip 文案走八语 i18n 键（`updateNotes.added/improved/fixed`，数据里只存类别枚举）；正文滚动区（样式进 `src/style.css`，不写 inline style）；页脚次按钮「查看完整更新内容」（开当前版 Release 页）+ 主按钮「知道了」。Esc 关闭、点框外区域关闭都算看过并走写回；点外链不关闭弹框、不写回。初始焦点在「知道了」上。全部新增文案键（标题/副题/三类 chip/详情/查看完整更新内容/知道了）八语齐全，沿用现有 i18n 覆盖守卫，不动 coverage 基线。外链走既有 Rust 打开链接通道，其 host 校验沿用更新代码已有的 github.com 约束。

**与 Apple 指南的关系（例外记录）**：`alerts.md › Best practices` 写「Avoid showing an alert when your app starts」，本设计是明示例外。例外成立的前提是 `modality.md` 的三条同时满足：收益明确（更新后第一次启动是唯一告知时机）、任务短而单一（读完关闭、不导航）、退出 obvious（单主按钮 + Esc + 点外关闭）。这不是通用启动弹窗的口子：只在版本确实变化且窗口可见时出现，关掉即永不再现于该版本。

## 2026-12-23：首次弹框精简

v0.12.0 真机验收时发现，弹框每条几乎都占两三行（0.12.0 中文 5 条共 12 行、英文 5 条共 17 行），一眼扫不完。照 cc-switch 的做法收紧精简层：

- **每条一行**：一条只说一个结果，操作键位清单、升级默认值等次要细节留在详细说明里；允许按主题合并旧条目（原先「逐条写成独立短句、条数不设上限」的说法由本条取代，硬性条数上限仍然不做）。字符预算：zh-Hans / zh-Hant / ja / ko 每条 ≤ 26 个字符，en / de / es / fr 每条 ≤ 56 个字符。0.8.0–0.12.0 全部内置版本按此重写，详细层与已发布 GitHub 页不回改。
- **旧版本折叠**：弹框只展开最新 3 个版本，其余收进「还有 N 个更早的版本」按钮，点击一次展开全部；`updateSlice` 的数据逻辑不变，单版本或 ≤3 个版本的升级看不到该按钮。文案走八语 `updateNotes.moreVersions.one/.other`。
- **守卫**：`scripts/changelog-sync.test.mjs` 增加逐条字符预算检查；新增真实 Chromium 布局契约 `scripts/update-notes-layout.test.mjs`，用真实 `UpdateNotes`、`style.css` 与内置 changelog，逐语（八语）展开全部版本后断言每个 `li` 在 560px 对话框里只有一行。两者抓不住文案质量与翻译对错，仍靠发布前读一遍。
- **对话框宽度保持 560px**，不靠加宽换行数。

## 数据流

```
App 首次快照 view 到手（只决策一次）
  → classify(view.lastSeenVersion, view.version)
  → fresh（空/乱码）：api.acknowledgeVersion() 静默写回，无弹框
  → same / future：无事
  → show：slice = updateSlice(changelog, lastSeen, current) 存 App 待弹状态
窗口首次可见且无其他模态 → 打开 UpdateNotes（按界面语言取条目，缺语种防御回退 en → zh-Hans）
  → 点「知道了」/ Esc / 点框外 → api.acknowledgeVersion() → Rust 写 last_seen_version = 构建版本 → 关框
  → 点「详情」/「查看完整更新内容」→ 开 Release 页，框不动
下次启动 → last_seen == 当前版，不再弹（直到再升版）
```

## 失败模式

| 场景 | 行为 |
| --- | --- |
| `last_seen` 为空 / 非版本格式 | 静默写回当前版，不弹（全新安装与旧 settings 升级同路） |
| `last_seen` 大于当前版 | 不弹、不改写 |
| 写回失败（磁盘错误） | 弹框照常关闭，下次启动再弹；不弹错误提示打扰用户 |
| 精简 JSON 形状损坏 / 当前版条目缺失 | 纯函数校验返回空切片，不弹、不写回 `last_seen`、启动不崩 |
| 某语种条目缺失（守卫漏网） | 运行时防御回退 English，再缺回退 zh-Hans |
| 待弹时窗口一直不可见（纯托盘运行） | 不弹；进程退出即弃，下次启动重新决策 |
| 跳版跨过下限 0.8.0 | 切片截断到数据内最老版本，不报错、不说明缺口 |

## 测试计划（六个 seam，纵切片顺序由 writing-plans 定）

1. 纯函数：`classify` 与 `updateSlice` 的表驱动测试（含空/乱码/相等/大于/跳版/下限截断）。
2. 纯函数：精简 JSON 校验器（语言键齐全、三类数组、每版至少一条）。
3. Rust store：`last_seen_version` 缺键默认与写回往返（`tempfile` 真文件，不 mock 文件系统）。
4. IPC 契约：`View.lastSeenVersion` 与 `acknowledgeVersion` 在 `api.test.ts` 对齐。
5. 组件：按切片倒序渲染各版与 chip、详情链接、「知道了」/Esc/框外三条关闭路径各触发一次写回、外链不写回。
6. App：首次快照只决策一次、不可见延迟、fresh 静默写回、future 不动、show 但空切片不写回、写回后不重复弹。
7. 发布守卫：详细层逐语校验样本（缺语种/乱序/缺内部改动等各一）+ 精简层版本同步（详版每个 ≥0.8.0 版本在 JSON 中有齐全条目）。

## 真机验收

命令全绿不等于完成（仓库惯例）。发布前真机走：

1. 首个八语版本发布前实测（开发期可用临时版本构建 + 真实旧包复hearsal，沿用 2026-12-04 的验收手法）：从 0.9.0 应用内升级到该版，重启后弹框出现当前版（下限回填版不重复展示给已在 0.9.0 的用户），关掉后重启不再弹。
2. 托盘启动（`start_minimized` 开）：不弹；托盘还原窗口后弹一次。
3. 全新安装：不弹，`settings.json` 出现 `last_seen_version` 为当前版。
4. 「详情」与「查看完整更新内容」打开的正是对应版本页；Esc 与点框外关闭后重开不再弹。
5. 200% 缩放与 480px 宽度下正文可滚、页脚不溢出。

## 备选方案（已否决项，留档）

| 选项 | 否决理由 |
| --- | --- |
| 运行时拉 GitHub 各版 notes 拼弹框 | 逐版请求吃未认证配额，现检查刻意只读 `latest.json`；离线弹不出 |
| 弹框只放「查看更新日志」外链 | 等于没告知，正是要解决的问题 |
| 非模态横幅/角标（更贴 Apple 启动禁忌） | 易被无视；且托盘场景下角标语义为零 |
| 结构化 JSON 单源生成 md + bundle | 写作要改成填 JSON、迁移现有 md 与发布流，收益（零漂移）不值 |
| 从详版自动抽取精简条目 | 长句搬运进弹框难读，且 亮点 条目会重复计入新增 |
| 精简数据设条数上限（如每版 6 条） | 用户明示按实际来；砍条目等于替用户决定不看什么 |
| 弹框开关 / 关于页重看入口 | 用户选择 cc-switch 简约路线，不引入 |

## 留给实现者的事

- 窗口可见性的具体感知方式与待弹状态的挂载点（行为已定：不可见绝不打开、只弹一次、不叠模态）。
- 弹框精确尺寸、滚动区高度与窄宽度折行（沿用 `.app-dialog` 基础与现有样式契约，样式只进 `src/style.css`）。
- 外链打开通道的接线细节（沿用关于页既有的打开方式与 host 校验）。
- 新六语种（详细层）的「内部改动」summary 与节标题的最终定版（参照本文对照表，改词须同步 `docs/release-notes/README.md` 模板与 checker）。
- 每语 120 行 / 全文 1200 行 sanity 上限的最终数值（本文数值为提案，落在同一量级即可）。
