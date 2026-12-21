# 快速切换浮层：首帧几何、跨 DPI 交接与 QcClip 抽屉动效

> Summary: one hidden measurement and display-scale handoff fix geometry, while a QcClip-style top-anchored spring drawer animates the final panel.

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

### 6 QcClip 主浮窗的顶边锚定抽屉动效

关掉 DWM 默认过渡后，浮层变得完全瞬时；但用户明确要求保留 QcClip 剪贴板主浮窗那种“从靠近屏幕边缘的一侧向中间滑入并展开”的抽屉感。参考其 `windows/main/window_visibility.rs`：普通显示以靠近指针的窗口边为锚点，顶边锚定时顶边不动，窗口高度从最终高度的 75% 展开；完整内容按最终高度排版并底对齐，所以内容随底边一起向下滑入；打开 400 ms 欠阻尼弹簧（阻尼比 0.65、归一化频率 9.5），过冲约为行程的 6.8% 后回落，透明度在前 40% 时间里 ease-out 到 1；关闭 140 ms，ease-in 收到 85% 高度并淡出到 0；系统减少动态效果时直接显示/隐藏。

我们的浮层比 QcClip 更宽更矮，且最终位置固定在指针显示器中上部，所以采用同一套视觉规律、但不让原生几何重新参与动画：

- 原生窗口仍在显示前完成最终尺寸、位置和正确 DPR，DWM 过渡继续关闭；动画只发生在 WebView 内的卡片。
- `.quick-switch` 是抽屉可见表面，`overflow: hidden`，阴影与圆角跟着其高度变化；`.quick-switch-body` 按最终完整高度排版。`src/lib/overlay-motion.ts` 按弹簧函数采样 48 帧：表面高度 `H × ratio(t)`，内容 `translateY((ratio(t) - 1) × H)`，透明度取 `easeOutQuad(t / 0.4)`。过冲时表面短暂超过最终高度、内容整体向下越过终点，再回落静止。结束或取消后无 `height/opacity/transform` 残留。
- 动画不能在隐藏预热期间提前跑掉：测量完成时先给遮罩设 `data-reveal="opening"` 并把表面 `opacity: 0`；Rust 在 `window.show()`、`set_focus()` 后发出 `overlay:shown(press)`，父级 `Overlay` 把该 `press` 传回，`QuickSwitch` 才创建并播放 WAAPI。若 `overlay:shown` 先于字体/测量完成，测量一拿到抽屉规格就立刻启动，不等兜底。兜底取 600 ms，严格长于 Rust 六轮 DPI 等待（120 ms）以及 400 ms 最晚显示预算；否则慢跨屏交接时前端会在窗口仍隐藏时提前播完动画。这样第一个可见帧是接近 0 透明度的抽屉，而不是已经播完的终态。
- React 开发模式的 `StrictMode` 会在挂载后额外执行一次 setup → cleanup → setup。抽屉规格 `{surface, body, height}` 属于组件整个生命周期：cleanup 可以取消已经启动的动画与计时器，但不能清空抽屉规格，否则真实浏览器里 `document.fonts.ready` 的微任务时序会在第二次挂载时留下 `data-reveal="opening"`、`opacity: 0` 且永不播放动画的透明聚焦窗口；真实卸载时 refs 会随组件实例一起丢弃，无需手动清空。页面回归测试用 `StrictMode` 包裹 `Overlay` 并模拟 resolved `document.fonts.ready` 覆盖这一时序。
- 关闭统一经 `requestClose()`：Esc、回车选择、点击外部、以及 Rust 在失焦时发出的 `overlay:dismiss` 都进入同一关闭态。静置时以当前实际高度为自然高度在 140 ms 内 ease-in 收到其 85% 并淡出（透明度从当前值起算，`0` 也是有效起点，不用真值兜底成 1）；过滤列表或空态改变高度后，关闭不再拿打开时的缓存高度拉伸表面或把内容先平移消失。若打开动画尚未播完，则分别取当前布局的自然高度（卡片内边距、边框与当前内容高度之和）和当前已渲染的局部高度，起点 `(rendered/natural − 1) × natural` 与内容当前的底对齐位移连续，再折向自然高度的 85%，不会在按下 Esc 时先把内容跳回顶部。新热键会卸载旧组件、取消旧动画与计时器，旧关闭不会隐藏新面板。
- 关闭动画带 `fill: "both"`，其终点（85% 高度、`opacity: 0`）会一直保留到组件卸载；`finishClose` 调用异步 `hide_overlay` 时不再先 `cancel` 关闭动画，避免原生窗口真正隐藏前露出完整卡片的一帧闪烁。打开动画进行中若内容变高或变矮（例如立刻输入过滤词），`ResizeObserver` 发现实际高度变化就取消打开 WAAPI、撤掉 `opening` 遮罩并让卡片按新内容自然高度直接呈现实态，避免继续按旧高度留白到 400 ms；测量完成时若组件已进入关闭态则不再上报或覆盖遮罩。
- `overlay:dismiss` 只能代表“仍可见的面板被用户切走焦点”：`hide_overlay` 主动隐藏窗口时也会产生 `Focused(false)`，若照样发事件，它会在隐藏的 WebView 中排队，等下一次热键显示后被新组件误当成当前失焦而立即关闭。因此 Rust 的 `BlurGate.on_focus(gained, visible)` 对隐藏窗口返回不关闭，只有 `held && !gained && visible` 才发事件，并附上当前 `press`；前端只接受 `event.payload === press` 的 dismiss。旧 press 的迟到事件被直接忽略，第二次及以后的热键能稳定重新展开。
- `Ctrl+Shift+S` 是开关而不是“永远重新打开”。Rust 的 `quick_switch_toggle(visible, awaiting, press)` 给出三种纯决策：浮层可见时先 `set_focus()` 再把带当前 `press` 的 `overlay:toggle` 发给前端（因此由失焦或回车选择触发的关闭途中再按热键，会恢复原生焦点并可继续键盘操作）；窗口仍隐藏但已有待显示测量或已取出令牌、正等待跨 DPI `show()` 时取消令牌并保持隐藏；两者皆无时才执行 `show_quick_switch()`。`OverlayReveal` 的 `showing` 令牌从 `take()` 一直保留到实际 `show()` 后的 `shown()`，`finish_after_dpi` 每轮只检查 `is_showing(press)`，取消后不会再把隐藏窗口显示出来。前端处于打开或正在展开时，toggle 走同一个 `requestClose()` 反向收起；若正处于 140 ms 关闭动画，`reopenFromClose()` 取消关闭 fill 并从当前已渲染高度、底对齐位移和透明度用 400 ms 弹簧回到自然高度（`reopenOverlayMotion`），避免先隐藏再从头跳回 75%。`MOD_NOREPEAT` 让系统不再因长按自动重复发送热键，连续切换必须松开再按。
- `prefersReducedMotion()` 为真时完全不创建 WAAPI，不等待 400/140 ms，直接显示或调用 `hide_overlay`。

## 测试放在哪

- **Rust 纯函数与真实窗口**：`overlay_card_width`、`overlay_window_width` 覆盖短、中、长、显示器收紧到低于最小值、NaN/Infinity；`OverlayReveal` 覆盖旧 `press` 被忽略且只能取走一次；真实 `CreateWindowExW` 顶层窗口验证 `DWMWA_TRANSITIONS_FORCEDISABLED` 被 DWM 接受。
- **Rust 开关逻辑**：`quick_switch_toggle` 覆盖可见→通知、隐藏且 awaiting→取消、隐藏且无 awaiting→打开；`cancel_pending` 清掉待显示项和已取出但未显示的 `showing` 令牌，取消后 `is_showing` 为假、迟到的 `take` 不再命中；`shown` 后令牌释放；热键注册参数断言设置 `MOD_NOREPEAT` 且保留用户修饰键。
- **IPC 契约与页面**：`reveal_overlay` 的命令名与 `{ press, width }` 参数键由 `src/api.test.ts` 和 Rust handler 对齐；`Overlay.test.tsx` 固定住“事件 → 等目标 DPR → 测量 → 带本次 `press` 回报”，DPR 未对齐时不得提前调用命令；关闭必须先进入 `data-reveal="closing"`，Esc/选择/外部点击都等到动画时间后才调用一次 `hide_overlay`，快速重开取消旧关闭，旧 press 的 `overlay:dismiss` 不改变当前面板、当前 press 的才进入关闭；过滤到更矮的卡片后，关闭动画从当前高度起算、终点为当前高度的 85%，且 `hide_overlay` 调用时关闭 fill 仍保留；打开到局部高度时关闭，首帧高度与底对齐位移等于打开动画当时画面、再折向完整高度的 85%；打开动画期间内容高度变化会立即取消动画进入实态；`overlay:shown` 先到而测量后到时，测量一完成就创建动画，不等 600 ms 兜底。
- **页面开关**：当前 `press` 的 `overlay:toggle` 在完全打开后进入 140 ms 关闭并只隐藏一次；关闭途中再次 toggle 会取消关闭动画并立即创建新的 400 ms 展开，首帧高度等于关闭当时高度、底对齐位移连续，最终回到完整自然高度，期间不调用 `hide_overlay`；反向展开完成后清除遮罩并可再次正常关闭；旧 press 的 toggle 不生效。
- **真实 Chromium**：`scripts/overlay-width.test.mjs` 用真实 `QuickSwitch` 与 `style.css` 验证 460 下限、自然宽度、640 上限，以及最终态铺满窗口、过滤后短列表宽度不变；`scripts/overlay-motion.test.mjs` 用真实布局与 WAAPI 验证起始高度 75%、内容位移等于高度减最终高度、松开后过冲约为行程 5–9%、400 ms 回落到 100% 且透明度到 1、取消后无残留；关闭 140 ms 在 70 ms 时高度为 96.25%、透明度 0.25，终点 85% 与 0；从 40% 当前高度关闭时起点无内容平移、全程不高于当前高度、终点为当前高度的 85%；从 80% 局部打开高度关闭时首帧内容位移保持 `80% × 自然高度 − 自然高度`，终点回到完整自然高度的 85%；从 90% 高度、50% 透明度反向展开时首帧保持该状态，400 ms 弹簧过冲后回到 100% / 透明度 1；600 ms 启动兜底严格长于 Rust 最晚显示等待。减少动态效果模式显式传给被测函数，不依赖 runner 的默认媒体设置。jsdom 没有排版，不在那里假装测试；但 `Overlay.test.tsx` 的 `StrictMode` 时序测试会验证开发模式第二次打开仍创建并运行抽屉动画。
- **真机**：Windows 2880×1800 主屏（200%）与 2560×1440 副屏（100%）之间，用 Win32 轮询隐藏/可见窗口矩形并高帧率抓取可见帧。修复前 200%→100% 的第一可见帧仍是放大裁切的卡片，下一帧才正常；加入 DPR 门控后，首次出现即正常 DPR 的卡片。加入抽屉后，跨屏打开的可见帧依次为：顶边固定在最终位置、卡片从低透明度开始，底边约 `142 → 187 → 222 → 227`px（相对裁剪坐标，越过最终约 230px 后回落），随后稳定；按下 Esc 后底边从约 230px 快速收到约 155px 并淡出消失，顶边保持不动，没有圆形扩散。重复热键验收中连续按 Esc 关闭后再次热键都能在约 170–250 ms 内重新打开并重新聚焦，原先“第二次打开约 150 ms 后被自动关闭”的时间线消失；桌面有其他程序主动抢走焦点时仍按设计播放关闭动画，不把这种情况误判为重复打开失败。
- **热键开关真机**：`npm run tauri dev` 上连续三轮 `Ctrl+Shift+S`，每轮第一次打开约 111–116 ms 可见并在 450 ms 后保持可见且聚焦，第二次按键后约 105–111 ms 窗口隐藏（即 140 ms 反向收起完成），再按重新打开；关闭途中约 50 ms 再次按键后窗口保持可见且聚焦；窗口未显示时快速连按两次保持隐藏。另在真实鼠标点击外部触发失焦关闭后约 35 ms 按热键，窗口保持可见且原生焦点从外部窗口恢复到浮层，随后再次 toggle 可正常关闭、再打开。

## 代价与边界

- 热键路径多一次前端排版测量与 IPC 往返；浮层窗口必须继续保持启动时预建、隐藏时也能完成字体、布局与 DPR 交接。同 DPI 只多一次微任务级判断；首次跨 DPI 打开会晚约 50–150 ms 才出现，兜底上限 400 ms。
- 抽屉动效是刻意的 400 ms 弹簧；关闭要等约 140 ms 动画结束才真正隐藏窗口，失焦也经由前端动画收尾。系统开启减少动态效果时这两个等待都被跳过。原生窗口几何仍是瞬时最终值，视觉动画只改变卡片表面高度、透明度与内容位移。
- 宽度依赖真实字体与语言的排版结果，因此 Rust 只做上下限和显示器收紧，不复制一套字符宽度公式；任何改动卡片 padding、字号或搜索框自然宽度的样式都会直接反映在测量中，由真实 Chromium 契约看守。
- 浮动窗口的最终宽度以打开时列表为准；运行中会话列表变化要等下一次热键重新打开才重算，这与“过滤不抖宽”是同一个取舍。

## 撤销条件

若 Tauri/WebView2 提供“定位、同步切 DPR、完成渲染、设尺寸、显示、确认首帧”的一体接口，可删掉前端 DPR 轮询、`overlay:shown` 等待与 `finish_after_dpi` 的重试，并把 DWM/动画起始交给该接口；若原生窗口尺寸不再需要瞬时最终值，也可以评估像 QcClip 一样直接动画 HWND 高度。只要首帧仍需按真实排版决定宽度与位置，隐藏测量、屏幕快照与 `press` 令牌就保留，否则宽度或 DPI 会退回先显示后修正的老问题。
