# 右键菜单

> Summary: no context menu on blank space; text fields keep the system menu, edit actions only. Two layers, both required.

界面里能右键的地方有两类：空白处和输入框。空白处的菜单整个去掉，输入框只留编辑动作。
实现分两层，两层都必须留着。

## 第一层：空白处不弹菜单

`src/lib/context-menu.ts` 在 `document` 上拦 `contextmenu`：光标不在 `input` / `textarea` /
`[contenteditable]` 里就 `preventDefault`，WebView2 因此根本不会发起菜单请求。

为什么不做成自绘的应用菜单：界面上没有一个动作值得放进右键。启动、编辑、删除都已经在卡片上，
复制路径、复制日志、复制版本号也都有按钮。多一份菜单就多一份要跟着界面改的东西。

为什么不用原生的 `AreDefaultContextMenusEnabled(false)`：它是一刀切，输入框里的剪切/复制/粘贴
会跟着一起没。而剪切和粘贴在这里是必需品——项目名、目录、启动文件都是粘贴进来的。

## 第二层：输入框只留编辑动作

`src-tauri/src/context_menu.rs` 挂在 WebView2 的 `ContextMenuRequested` 上，在菜单显示前删除条目。
保留：撤销、剪切、复制、粘贴、全选；debug 构建另外保留"检查元素"。
去掉：表情符号、导入密码、书写方向、粘贴为纯文本，以及 Edge 以后可能加的任何新条目。

用原生裁剪而不是自绘菜单，是因为粘贴不能自己实现：`navigator.clipboard.readText()` 要权限，
而且塞进输入框还得自己拼 undo 栈。留着系统的条目，粘贴就是系统行为。

白名单之外的条目一律删除，这是有意的：Edge 升级新增的项默认不会出现在我们的界面上。
代价是**条目名是 Edge 的私有字符串**，升级后可能改名。

改名了才需要看日志，所以日志默认关着。开着的方法：

```powershell
$env:SAS_LAUNCHER_CONTEXT_MENU_DEBUG=1; npm run tauri dev
```

打开后每次右键会把 WebView2 给的原始条目（`context menu N: name Kind label`）和裁剪后的
结果（`context menu kept: 撤销 | 剪切 | …`）打到 stderr，照着改 `EDITING` / `DEVTOOLS` 即可。
它只在 debug 构建里存在。

## 维护要点

- 别把 `AreDefaultContextMenusEnabled(false)` 当成"更简单的方案"：它会连输入框一起关掉。
- 新增保留项要同时改 `EDITING`、`context_menu.rs` 顶部的注释和测试。
- 空白处那层不能因为有了原生裁剪就删掉：全部条目被删掉时是一个空菜单，不是没有菜单。
- 验证只能靠真机：WebView2 的菜单窗口截不到图，自动化右键也会被前台的焦点恢复掉。

