# 测试的六条缝

> Summary: six seams, what each catches and misses, and where a change belongs.

**日期**：2026-12-04
**状态**：已实现

## 为什么单独写下来

`AGENTS.md` 是常驻上下文，每加一行就挤掉另一条约束的注意力。缝的取舍属于「为什么这样测」的知识：改测试的人需要它，改业务代码的人不需要。这里记下六条缝各自抓什么、漏什么，以及一次改动该落在哪条缝上。

## 六条缝

| 缝 | 位置 | 抓什么 | 漏什么 |
| --- | --- | --- | --- |
| 纯函数 | `src/lib/*.test.ts`，表驱动 | 标签、排序、默认名、argv 拼装这类无状态逻辑 | 任何依赖 DOM、IPC 或文件系统的行为 |
| 页面 | `src/pages/*.test.tsx`，RTL + `mockIPC` | 用户看得见的文案、提交了什么命令、路由与轮询 | 真实布局、真实 CSS、真实 Rust、真实 SAS |
| IPC 契约 | `src/api.test.ts` | 命令名与参数键和 Rust 是否对齐 | 字段漂移（只改 Rust DTO 时漏） |
| Rust | `src-tauri/src` 的 `#[cfg(test)]` | 持久化、会话、视图派生、更新下载的校验与失败分支 | 真实 SAS 启动、安装器、Windows shell 行为 |
| 发布守卫 | `scripts/*.test.mjs` | 版本一致、README 结构、图标、注释与文档链接、i18n 覆盖、被钉路径的行尾 | 运行时行为 |
| 浏览器契约 | `scripts/hit-test.test.mjs`、`scripts/search-layout.test.mjs` | 真实 Chromium 里每个控件的中心点归谁（遮罩、层级、`pointer-events`、`transform` 造出的层叠上下文），以及搜索框四态的盒高、下方内容的位置与清除按钮的点击区 | 颜色/图标、边缘点击、键盘可达、控件是否被渲染出来 |

## 样式改动落在哪

样式没有「单元测试」这回事，它有两条契约：

- **样式表文本契约**（`src/style.test.ts`）抓机械成因：注释是否闭合、抬升规则是否还在、`pointer-events` 有没有被删、调色板与对比度是否达标。
- **浏览器命中契约**（`scripts/hit-test.test.mjs`）抓结果：把真实 `ProjectCard` 交给真实 Chromium，用 `elementFromPoint` 问每个控件的中心点归谁。`scripts/fixtures/hit-test-broken.css` 是它的反例——摘掉抬升规则之后，四个控件必须重新被整行按钮吞掉，否则这条契约只是在断言「今天的样式表等于今天的样式表」。
- **浏览器布局契约**（`scripts/search-layout.test.mjs`）也抓结果：把真实 `ProjectSearch` 与 `QuickSwitch` 交给真实 Chromium 和发布用样式表，真的聚焦、输入、点清除，量搜索框的盒子。清除按钮回流时，项目页搜索框从 34.14px 长到 46px、首行下移 11.86px；快速切换搜索框从 35.69px 长到 46px，列表、底部提示与卡片底边一起下移 10.31px。jsdom 不做布局，这些只有真实浏览器看得见。`scripts/settings-layout.test.mjs` 同样渲染真实 `Settings`，量每一行控件和每个下拉触发器的右边缘：外层 `min-width` 曾把触发按钮留在左边，主题下拉的右边缘差了 66px。

纯配置与文档改动不需要测试；它们的守卫是 `scripts/*.test.mjs` 里的结构检查。行尾就是这一类：`scripts/line-endings.test.mjs` 用 `git ls-files --eol` 盯着 `.gitattributes` 钉住的三个例外——它们一旦被改回 CRLF，下一次 `npm install` 就会把 `package.json` 的两行改动变成整份 diff。

## 已知边界

浏览器契约按回归驱动扩张：命中探针目前只覆盖项目卡片（0.7.0 的回归出在那里），布局探针覆盖项目页与快速切换的搜索框，以及设置页每一行控件的右边缘。每扩一次都要重新确认夹具仍由真实组件渲染出来，而不是手抄一份 DOM。
