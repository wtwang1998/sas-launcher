# 快速切换浮层的宽度按内容决定，且首帧即最终尺寸

> Summary: the hidden panel measures its real card width once, then Rust sizes, places and shows it so the first visible frame never resizes.

**日期**：2026-12-21  
**状态**：已实现，真机验收完成

## 症状与根因

`Ctrl+Shift+S` 后，浮层先以默认尺寸出现一瞬，再跳到按项目名排版后的宽度。窗口在 `emit("overlay:open", payload)` 之后立刻 `show()`，而 React 收到事件、提交列表、浏览器完成排版与字体测量都在那之后；旧样式又只让卡片在固定 572 CSS px 窗口里按内容伸缩。首帧画的是上一状态，测量的宽度到达后才改变卡片，所以肉眼能看到一次快速缩放。

另一个约束来自多显示器不同缩放：Tao 在窗口移到另一 DPI 的显示器后，下一个事件循环才应用新的缩放因子。先 `set_size` 再 `set_position` 时，Windows 会在移动后按新 DPI 把刚设好的物理尺寸再缩一次，隐藏窗口上抓得到 `1216×568 → 608×284`，显示出来就是错误的小尺寸。

## 决定

### 1 隐藏窗口里完成唯一一次测量

- 热键只把浮层窗口 `hide()`，生成递增的 `press` 令牌并随 `overlay:open` 发给前端；此时还不能 `show()`。
- `QuickSwitch` 收到 `onMeasured` 时给卡片加 `data-measuring`：`flex: 0 0 auto; width: max-content; min-width: 460px; max-width: 640px`。`useLayoutEffect` 等 `document.fonts.ready` 后读取卡片 border-box 的真实宽度，向上取整，通过 `reveal_overlay(press, width)` 回传；空闲时预热拼音字典的初始挂载没有回调，不上报测量。
- Rust 在 `OverlayReveal` 中只保留最新一次 `press`。`reveal_overlay` 回到主线程后取走对应待显示状态，按显示器逻辑宽度收紧卡片宽度，再算出含两侧各 56 CSS px 阴影带的窗口宽度。**先设最终尺寸与位置，最后才 `show()` 和 `set_focus()`**，所以第一个可见帧就是最终大小。
- 卡片最终态是 `flex: 1; min-width: 0`，铺满窗口减阴影带后的宽度。宽度在打开时确定，过滤查询只换行，不再改变卡片宽度；`min-width: 0` 也阻止 `white-space: nowrap` 的长名字把 flex 项的最低宽度顶回去。

### 2 宽度边界与显示器约束

- 卡片最小 460、最大 640 CSS px；短列表保持原有紧凑宽度，长项目名最多拿到 640，超过部分继续省略号截断。
- 窗口目标是“卡片 + 112 CSS px 阴影带”。若光标所在显示器的逻辑宽度扣掉阴影带后更窄，则按显示器收紧，甚至允许低于 460；非有限测量值按测量失败回落到 460。
- 位置仍居中于指针所在显示器，纵向在上三分之一；物理尺寸用目标显示器自己的 `scale_factor` 计算，不能拿隐藏窗口旧显示器的缩放来算。

### 3 过期回报与兜底

- `OverlayReveal` 记录 `issued` 与 `pending`。前端带回旧 `press`、旧回报晚到、两次热键重叠时，旧回报都被忽略；第二次热键会先把窗口藏起来，重新测新列表。
- 前端若在 120 ms 内没有回报，后台线程经主线程调用同一条显示路径，按最小宽度 460 直接显示一次；它先取走 `pending`，之后迟到的测量不会再把已显示的窗口改宽。最坏结果是文字提前截断，不会闪烁。
- 发 `overlay:open` 前窗口不可见；兜底和正常回报都只走一次 `reveal_overlay_now`，没有“先显示再修正”的分支。

### 4 跨 DPI 显示器的交接

`reveal_overlay_now` 先把隐藏窗口 `set_position` 到目标显示器并计算目标物理尺寸。若隐藏窗口当前缩放与目标不同，不立刻 `set_size`，而是等 20 ms 后回到主线程复查 `scale_factor`；Windows 还没交接完就再等一轮（最多 5 轮）。缩放一致后才设物理尺寸、显示并聚焦。窗口全程隐藏，这段等待不产生可见中间帧。同显示器或同缩放时没有额外等待。

## 测试放在哪

- **Rust 纯函数**：`overlay_card_width`、`overlay_window_width` 覆盖短、中、长、显示器收紧到低于最小值、NaN/Infinity；`OverlayReveal` 覆盖旧 `press` 被忽略且只能取走一次。
- **IPC 契约**：`reveal_overlay` 的命令名与 `{ press, width }` 参数键由 `src/api.test.ts` 和 Rust handler 对齐；`Overlay.test.tsx` 固定住“事件 → 测量 → 带本次 `press` 回报”。
- **真实 Chromium**：`scripts/overlay-width.test.mjs` 用真实 `QuickSwitch` 与 `style.css` 验证 460 下限、自然宽度、640 上限，以及最终态铺满窗口、过滤后短列表宽度不变；jsdom 没有排版，不在那里假装测试。
- **真机**：Windows 2880×1800 主屏（200%）与 2560×1440 副屏（100%）之间，用 Win32 轮询隐藏/可见窗口矩形。跨屏首次打开顺序是隐藏状态下先移动、DPI 交接、再设最终 `608×284`，然后第一次 `visible=True` 已是 `608×284`；反向移动得到 `1216×568` 并在首次可见时就已是该尺寸。两条路径在可见期间没有出现旧默认宽度或随后缩放。

## 代价与边界

- 热键路径多一次前端排版测量与 IPC 往返；浮层窗口必须继续保持启动时预建、隐藏时也能完成字体与布局测量。真机测得从 armed 到回报约 10 ms，跨 DPI 再多约 20 ms 交接。
- 宽度依赖真实字体与语言的排版结果，因此 Rust 只做上下限和显示器收紧，不复制一套字符宽度公式；任何改动卡片 padding、字号或搜索框自然宽度的样式都会直接反映在测量中，由真实 Chromium 契约看守。
- 浮动窗口的最终宽度以打开时列表为准；运行中会话列表变化要等下一次热键重新打开才重算，这与“过滤不抖宽”是同一个取舍。

## 撤销条件

若 Tauri 提供“定位、等目标 DPI、设尺寸、显示”的一体同步接口，或浮层不再需要跨 DPI 多屏定位，可删掉 `finish_after_dpi` 的等待与重试；只要首帧仍需按真实排版决定宽度，隐藏测量与 `press` 令牌就保留，否则会退回默认尺寸闪一下的老问题。
