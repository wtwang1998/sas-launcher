# 快速切换浮层的宽度按内容决定，且首帧即最终尺寸

> Summary: one hidden measurement and display-scale handoff make every visible frame of the quick switch panel already final.

**日期**：2026-12-21  
**状态**：已实现，真机验收完成

## 症状与根因

`Ctrl+Shift+S` 后，浮层先以默认尺寸出现一瞬，再跳到按项目名排版后的宽度。窗口在 `emit("overlay:open", payload)` 之后立刻 `show()`，而 React 收到事件、提交列表、浏览器完成排版与字体测量都在那之后；旧样式又只让卡片在固定 572 CSS px 窗口里按内容伸缩。首帧画的是上一状态，测量的宽度到达后才改变卡片，所以肉眼能看到一次快速缩放。

另一个约束来自多显示器不同缩放：Tao 在窗口移到另一 DPI 的显示器后，下一个事件循环才应用新的缩放因子。先 `set_size` 再 `set_position` 时，Windows 会在移动后按新 DPI 把刚设好的物理尺寸再缩一次，隐藏窗口上抓得到 `1216×568 → 608×284`，显示出来就是错误的小尺寸。

第三个问题只靠原生窗口矩形看不出来：Tao 的 `scale_factor` 已经变成目标值，WebView2 的首个合成帧却还可能用旧 DPR 绘制。实测从 200% 主屏切到 100% 副屏时，原生窗口第一帧已是 `608×284`，画面里的卡片却仍按 200% 放大并被右边缘裁切，约 0.11 秒后才重绘成正常大小；用户看到的就是首帧位置/尺寸跳动一次。同 DPI 下的首次显示还会带上 DWM 对分层窗口的打开过渡（像素边界约 `936 → 982 → 986`px，中心不变），需要一起关掉。

## 决定

### 1 隐藏窗口里完成唯一一次测量

- 热键只把浮层窗口 `hide()`，生成递增的 `press` 令牌并随 `overlay:open` 发给前端；此时还不能 `show()`。
- `QuickSwitch` 收到 `onMeasured` 时给卡片加 `data-measuring`：`flex: 0 0 auto; width: max-content; min-width: 460px; max-width: 640px`。`useLayoutEffect` 等 `document.fonts.ready`；若打开时 `devicePixelRatio` 与载荷里的目标 `scale` 不同，再等它对齐并让两帧渲染落地，然后读取卡片 border-box 的真实宽度，向上取整，通过 `reveal_overlay(press, width)` 回传。同 DPI 不做这两帧等待；空闲时预热拼音字典的初始挂载没有回调，不上报测量。
- Rust 在 `OverlayReveal` 中只保留最新一次 `press`。`reveal_overlay` 回到主线程后取走对应待显示状态，按显示器逻辑宽度收紧卡片宽度，再算出含两侧各 56 CSS px 阴影带的窗口宽度。**先设最终尺寸与位置，最后才 `show()` 和 `set_focus()`**，所以第一个可见帧就是最终大小。
- 卡片最终态是 `flex: 1; min-width: 0`，铺满窗口减阴影带后的宽度。宽度在打开时确定，过滤查询只换行，不再改变卡片宽度；`min-width: 0` 也阻止 `white-space: nowrap` 的长名字把 flex 项的最低宽度顶回去。

### 2 宽度边界与显示器约束

- 卡片最小 460、最大 640 CSS px；短列表保持原有紧凑宽度，长项目名最多拿到 640，超过部分继续省略号截断。
- 窗口目标是“卡片 + 112 CSS px 阴影带”。若光标所在显示器的逻辑宽度扣掉阴影带后更窄，则按显示器收紧，甚至允许低于 460；非有限测量值按测量失败回落到 460。
- 位置仍居中于指针所在显示器，纵向在上三分之一；物理尺寸用目标显示器自己的 `scale_factor` 计算，不能拿隐藏窗口旧显示器的缩放来算。

### 3 过期回报与兜底

- `OverlayReveal` 记录 `issued` 与 `pending`。前端带回旧 `press`、旧回报晚到、两次热键重叠时，旧回报都被忽略；第二次热键会先把窗口藏起来，重新测新列表。
- 前端若在 400 ms 内没有确认目标 DPR 并回报宽度（例如渲染器卡住），后台线程经主线程调用同一条显示路径，按最小宽度 460 直接显示一次；它先取走 `pending`，之后迟到的测量不会再把已显示的窗口改宽。正常跨 DPI 交接不靠这个超时推进。
- 发 `overlay:open` 前窗口不可见；兜底和正常回报都只走一次 `reveal_overlay_now`，没有“先显示再修正”的分支。

### 4 跨 DPI 显示器的交接

热键触发时先对指针所在显示器取一份 `OverlayScreen` 快照（位置、物理宽高、缩放），随 `(rows, scale)` 存进本次 `PendingOverlay`。如果隐藏窗口当前缩放与目标不同，先 `hide()`，再把隐藏窗口预移到目标显示器，让 Windows 发出 DPI 变更；随后才 `emit("overlay:open", payload)`，载荷里的 `scale` 告诉前端要等哪个 DPR。前端确认 DPR 后才量宽度并调用 `reveal_overlay`；Rust 用同一份屏幕快照算最终物理尺寸与位置，而不是重新读取已经可能移动的指针。`finish_after_dpi` 保留为原生缩放尚未跟上的 20 ms × 最多 5 轮复查。窗口全程隐藏，这段等待不产生可见中间帧。

### 5 关掉 DWM 的首次显示过渡

`apply_overlay_window_attributes` 在浮层启动时除圆角与边框外，还对真实 HWND 调用 `DwmSetWindowAttribute(..., DWMWA_TRANSITIONS_FORCEDISABLED, TRUE)`，让 DWM 不对浮层做显示/隐藏缩放或淡入。该属性按 Microsoft 文档是只写给 `DwmSetWindowAttribute` 的，不能用 `DwmGetWindowAttribute` 读回；自动化测试因此断言真实新建 HWND 的 `DwmSetWindowAttribute` 返回 `S_OK`，实际首帧是否有过渡由真机逐帧验收。

## 测试放在哪

- **Rust 纯函数与真实窗口**：`overlay_card_width`、`overlay_window_width` 覆盖短、中、长、显示器收紧到低于最小值、NaN/Infinity；`OverlayReveal` 覆盖旧 `press` 被忽略且只能取走一次；真实 `CreateWindowExW` 顶层窗口验证 `DWMWA_TRANSITIONS_FORCEDISABLED` 被 DWM 接受。
- **IPC 契约与页面**：`reveal_overlay` 的命令名与 `{ press, width }` 参数键由 `src/api.test.ts` 和 Rust handler 对齐；`Overlay.test.tsx` 固定住“事件 → 等目标 DPR → 测量 → 带本次 `press` 回报”，DPR 未对齐时不得提前调用命令。
- **真实 Chromium**：`scripts/overlay-width.test.mjs` 用真实 `QuickSwitch` 与 `style.css` 验证 460 下限、自然宽度、640 上限，以及最终态铺满窗口、过滤后短列表宽度不变；jsdom 没有排版，不在那里假装测试。
- **真机**：Windows 2880×1800 主屏（200%）与 2560×1440 副屏（100%）之间，用 Win32 轮询隐藏/可见窗口矩形并抓取可见帧。修复前 200%→100% 的第一可见帧仍是放大裁切的卡片，下一帧才正常；加入 DPR 门控后，首次出现即完整卡片，200%→100% 与 100%→200% 两个方向的第一帧边界都等于最终边界，之后不再放大、裁切或缩放。

## 代价与边界

- 热键路径多一次前端排版测量与 IPC 往返；浮层窗口必须继续保持启动时预建、隐藏时也能完成字体、布局与 DPR 交接。同 DPI 只多一次微任务级判断；首次跨 DPI 打开会晚约 50–150 ms 才出现，兜底上限 400 ms。
- 宽度依赖真实字体与语言的排版结果，因此 Rust 只做上下限和显示器收紧，不复制一套字符宽度公式；任何改动卡片 padding、字号或搜索框自然宽度的样式都会直接反映在测量中，由真实 Chromium 契约看守。
- 浮动窗口的最终宽度以打开时列表为准；运行中会话列表变化要等下一次热键重新打开才重算，这与“过滤不抖宽”是同一个取舍。

## 撤销条件

若 Tauri/WebView2 提供“定位、同步切 DPR、完成渲染、设尺寸、显示”的一体接口，可删掉前端 DPR 轮询与 `finish_after_dpi` 的重试，并把 `DwmSetWindowAttribute` 交给该接口；只要首帧仍需按真实排版决定宽度与位置，隐藏测量、屏幕快照与 `press` 令牌就保留，否则宽度或 DPI 会退回先显示后修正的老问题。
