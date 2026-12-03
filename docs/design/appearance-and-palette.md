# 外观与配色：两个正交的选择，而不是一串主题

> Summary: appearance (light/dark) and palette (8 accent families) are two orthogonal choices, 16 combinations, every one gated by a contrast test.

## 结论先说

设置页有两行：「外观」（跟随系统 / 浅色 / 深色）和「配色」（8 档）。

- **外观只有一个维度**：`color-scheme`。它决定系统控件、滚动条、以及
  `light-dark()` 取哪一侧的值。
- **配色也只有一个维度**：强调色族。它决定 `--accent` 及其派生色；`纸感` 和
  `高对比度` 两档额外改写纸面与描边，但仍走同一套令牌。
- 两者**正交相乘**：8 × 2 = 16 种组合，全部由 `style.test.ts` 跑对比度门禁。

没有「主题」这个第三个概念。老设置里的 `theme` 键保留（含义就是外观），
`palette` 是新增键，缺省即 `teal`，与旧版 `settings.json` 完全兼容。

## 为什么不把颜色塞进「主题」下拉

市面上两种做法都真实存在：

| 做法 | 代表 | 代价 |
|---|---|---|
| 主题 = 明暗，颜色单列 | Windows 11、VS Code、JetBrains | 两行控件，用户能分别表达「我要浅色」和「我要靛蓝」 |
| 主题 = 明暗 × 颜色 | iTerm2、VS Code 的「Color Theme」、Catppuccin 四风味 | 一行动辄 20+ 项；换个明暗常要重挑颜色 |

本项目是**单窗口小工具**，不是终端模拟器：用户换配色的动机只有「换个强调色」
和「看着不刺眼」，没有 iTerm2 那种「整套 ANSI 16 色」的诉求。因此前者：
两行，各有 3 项和 8 项，都能一眼看完。

`纸感` 与 `高对比度` 证明了这个拆分是对的：它们要改的不是色相而是纸面，
如果当初把颜色当成「主题的一个取值」，这两档就只能塞进明暗里，变成
「浅色 / 深色 / 浅色纸感 / 深色纸感 / …」的组合爆炸。

## 为什么配色不跟随 Windows 强调色

- Tauri 2 只暴露 `tauri::Theme`（Light/Dark），没有强调色 API；要读
  `UISettings.GetColorValue` 得自己写 Win32 绑定。
- Windows 强调色可能是任何颜色（含纯黄、纯绿），8 档里的每一档都做了对比度
  校准，跟随系统意味着这层保证直接失效。
- 跟随系统在这个程序里没有对应语义：它启动的是 SAS 会话，不是 Windows 的一部分。

## 令牌结构

`src/style.css` 的 `:root` 定义一套中性灰（饱和度压到 3% 左右，不再带绿），
每个 `:root[data-palette="…"]` 只覆盖四个值：

```css
--accent: light-dark(#3b4fd6, #8b9bff);
--accent-hover: light-dark(#3446bc, #99a7ff);
--on-accent: light-dark(#ffffff, #0b1113);
```

其余 11 个强调色派生令牌（`--accent-pale`、`--selected`、`--brand`、
`--selected-text` …）在 `:root` 里用 `color-mix(in oklab, var(--accent) N%, var(--paper))`
算出来。8 档 × 2 明暗 × 13 个令牌 = 208 个手工色值，既没人能维护，也没人
能在改一个色相时全部改对；`color-mix` 让「换配色」真的只是换一个数。

`--brand`（应用内左上角方块）直接等于 `--accent`，`--brand-text` 等于
`--on-accent`；窗口图标不跟配色走（`.ico` 一份固定），否则任务栏会出现
用户没选过的颜色。

## 语义色不跟随配色

`--ok-*`、`--warn-*`、`--danger-*`、`--info-*` 保持固定的色相。配色切到
`ruby` 时，危险提示仍然是那个红，而不是「也是红的强调色」——这两者的区分
比配色一致更重要。

## 对比度怎么守

`src/lib/palette-data.ts` 是配色值的唯一事实源；`src/style.css` 的
`[data-palette]` 块必须与它逐值相同，双方都由 `src/style.test.ts` 比对。
同一份测试对 8 × 2 组合计算 WCAG 对比度，要求：

- `--accent` 对 `--paper` ≥ 4.5:1（强调色常用作链接文字与图标）
- `--on-accent` 对 `--accent` ≥ 4.5:1（按钮上的字）

`--selected-text`、`--brand-text` 这类 `color-mix` 派生值没有定值可比，
因此由 `shell.test.ts` 的通用文本对比度表负责，并在 `style.test.ts` 里断言
它们确实派生自 `--accent`（避免有人把它们写回硬编码绿）。

## 宽容的反序列化

`Settings.theme` 与 `Settings.palette` 都标了
`#[serde(default, deserialize_with = "lenient")]`。理由：配色是**发丝级**的
外观偏好，一个来自新版本的未知取值不该让整个 `settings.json` 读失败
（那会连带丢掉 SAS 路径、开机自启等真正重要的设置）。枚举类型本身仍然严格，
`palette.rs` 的测试锁住「类型层拒绝拼写错误」。

## 配色能管到哪一层

配色默认只管三个令牌：`--accent`、`--accent-hover`、`--on-accent`。六个
配色档就停在「强调色 + 派生」，中性面由 `:root` 决定。

例外是 `paper` 与 `contrast` 两档：它们各自给出完整的 14 个中性令牌
（`SURFACE_TOKENS`）。理由是这两种诉求本质上都不是「换个强调色」——
纸感是换一张纸（暖底、降低蓝光），高对比度是换到纯白/纯黑纸面。
把它们塞进强调色槽位，名字就名不副实。

`src/style.test.ts` 的覆盖面测试守这条边界：`palette-data.ts` 里声明了
`surfaces` 的档必须 14 个令牌全给；没声明的档一个中性令牌都不许动。
后者是防「顺手在松石青里微调 `--paper`」——那会悄悄破坏该档的对比度承诺。

## 系统级对比度

两个媒体查询面向不同的人，不能混为一谈：

- `@media (forced-colors: active)` 是**系统接管颜色**，作者失去控制。
  这里只做令牌到系统色的重映射（`CanvasText`、`Highlight`、`HighlightText`、
  `Canvas`），让边框、分隔线、选中态在系统方案下仍然可辨。
  **不得**用 `forced-color-adjust: none` 把这套方案推开——那恰好剥夺了
  真正需要它的人的显示能力。测试会拦这个属性。
- `@media (prefers-contrast: more)` 是**用户想要更清楚，但作者仍掌握颜色**。
  这里只做增强（把 `--muted`、`--placeholder` 抬到 `--text`，把浅淡的分隔线
  抬到 `--line-strong`），**不偷偷把配色档换成 `contrast`**。
  理由：默认值无法区分「用户显式选了松石青」与「用户从没进过设置页」，
  自动换档等于覆盖一次明确的选择。

## 语义色底改派生

`--ok-bg`、`--warn-chip`、`--danger-bg`、`--info-bg` 及它们的边框色改为
`color-mix(in srgb, var(--<族>-text) N%, var(--paper))`。原因是纸面现在会变：
写死的中性灰在暖纸或纯黑纸面上会像一块贴上去的补丁。

用 `srgb` 而不是 `oklab` 是刻意的：sRGB 混色是逐通道线性插值，
`shell.test.ts` 可以精确重算出「这块底到底落在什么颜色上」，再对每种纸面
分别验证文字对比度；`oklab` 的感知插值算不出来，只能靠真机肉眼。
代价是 sRGB 混出的暗色略偏灰，观感上比 oklab 笨一点。

## 选择器为什么是八个点，而不是八个名字

下拉框里写「松石青 / 靛蓝 / 紫罗兰」是在让用户读颜色。八档里的「纸感」和「高对比度」尤其读不出来——
它们主要换的是纸面，名字只能提示方向。所以配色改成一个 radio group：每档一个 24 px 的圆点，
斜切一半是该档的强调色、一半是它自己的纸面；选中的那个加一圈 2 px 描边（`--paper` 打底再叠 `--accent`，
深浅两种外观下都看得见）。名字只在右侧显示当前这一档，八个名字全写出来会把一行撑到 900 px 以上。

用原生 `<input type="radio">` 而不是 `role="radio"` 的按钮：方向键行为、`aria-checked` 状态、
屏幕阅读器的分组语义都是浏览器给的，自己实现要重写一遍还容易漏。biome 的
`useSemanticElements` 也在拦这条路。

为什么不做 Radix／Raycast 那种「每档一张预览卡」：档位是 8 个固定值、且每档都能用一个点表达清楚；
PI-Desktop 的 ADR 0161 记过一次教训——预览卡超过三张就排不下，迷你预览缩到看不清，他们最后退回可搜索的行。
瓦片式只有在「档位会无限增长」时才值得（Raycast 的主题市场就是这种）。

圆点的两级颜色由 `style.test.ts` 的 `every_palette_swatch_paints_that_palette_accent_and_paper` 守着：
圆点必须真的是那一档的颜色，不能手抄一份灰度糊弄过去。

## 品牌标记不跟配色

侧栏的标记（三个叠窗、最前面那个蓝的）是品牌，不跟 `--accent`：配色有八档，让标记跟着变色就等于
放弃标识。它的两个中性色跟随外观翻转——浅色用 `#14181c` 后窗，深色用 `#ffffff` 后窗配亮一档的蓝
`#57a8f2`，这样深色下蓝色仍是这个标记里唯一的饱和色。几何与配色约定见 `docs/design/logo/README.md`。

早期版本把标记放进一个炭黑圆角磁贴里，那是在模仿应用图标；磁贴一旦进界面就变成第二个「色块」，
和配色的强调色打架，所以去掉了。

## 已知取舍

- `--accent` 派生色改用 `color-mix()` 后，观感与原手调值有细微差别；WebView2
  自 Chromium 111 起支持，Tauri 2 在 Win10/11 上的实际版本远高于此。
- Safari/Firefox 不支持 `light-dark()` 与 `color-mix()` 的新组合，但本项目只
  跑 WebView2，不做跨浏览器降级。
- `docs/images/` 里的截图是去绿之前的版本，需要重拍（本文件不含截图，避免二次
  过时）。
- `forced-colors` 与 `prefers-contrast` 两块目前只有「读 CSS」的测试守着，
  没有在真机上开 Windows 高对比度主题、也没有调系统「对比度」滑块验收过。
  这两个是系统级开关，改一次会影响整机观感，只能由人各走一遍。
