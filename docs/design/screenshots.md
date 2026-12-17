# README 截图：可重复拍摄与隐私边界

> Summary: npm run screenshots recaptures the eight-language README screenshots from synthetic data on a throwaway LOCALAPPDATA root, without committing machine paths or secrets.

**日期**：2026-12-17
**状态**：已实现
**入口**：`scripts/screenshots/index.mjs`；单元守卫 `scripts/screenshots.test.mjs`

## 为什么有它

八个 README 各自使用本语言界面的四张 2144×1520 截图。这些图此前用一次性脚本拍出，脚本留在 `.agents/` 里不进版本库，界面改动后无法复现，下一个人只能重写。把工具入库的价值是让重拍成为一条命令，同时把「哪些本机信息不能进仓库」变成代码与测试里的契约。

## 怎么用

```powershell
# 先构建一次调试版（脚本不会替你编译）
cargo build --manifest-path src-tauri/Cargo.toml

# 全部语言
npm run screenshots

# 只重拍部分语言
npm run screenshots -- de fr

# SAS 不在 Program Files 默认位置时显式指定
npm run screenshots -- --sas-exe D:\Tools\SASHome\SASFoundation\9.4\sas.exe
```

前提：Windows 10/11 x64、SAS 9.4 已安装且可被扫描、WebView2 Runtime、已执行 `npm ci`、已构建 `src-tauri/target/debug/sas-launcher.exe`，以及没有另一个 `sas-launcher` 正在运行。当前提交的参考截图拍于 200% Windows 显示缩放；脚本按物理像素量取并裁剪，产物始终是 2144×1520。

## 一次运行做什么

1. 从 `ProgramW6432`、`ProgramFiles`、`ProgramFiles(x86)` 按与 Rust 端相同的顺序寻找 `SASHome\SASFoundation\9.4\sas.exe`；`--sas-exe` 可覆盖。默认不写死任何本机绝对路径。
2. 生成仅含虚构项目与配置的隔离数据：每个语言一个临时 `LOCALAPPDATA` 根，应用在 `os.tmpdir()` 下创建的 `sas-launcher-screenshots-*` 目录里运行，结束后整棵清理。真实的 `%LOCALAPPDATA%\com.saslauncher.desktop` 不会被读取、覆盖或删除。
3. 自行启动本仓库的 Vite（127.0.0.1:1420，strictPort），再启动调试版应用；CDP 端口向系统申请空闲端口，不写死。退出时只结束自己启动的 Vite 与应用进程树。
4. 逐页点击侧栏，用 `capture.ps1` 的 `PrintWindow` 截图：先量出不可见窗口边框造成的黑边，再把外框放大并裁掉黑边。截图先写入临时输出目录。
5. 全部拍完并逐张校验（2144×1520、外沿无纯黑像素、右侧无持续滚动条）之后，才替换 `docs/images/<locale>/overview-*.png`。任何一张失败，仓库里的旧图保持原样。

## 隐私契约与测试

`scripts/screenshots.test.mjs` 随 `npm run test` 运行，不启动应用也不依赖 SAS：

- 语言集合必须与 README 的八种界面语言一致；每种语言的三个项目名和默认用户配置名都必须存在，配置名与 `shared/labels.json` 的单语模板一致。
- `--sas-exe` 若位于当前用户目录下会被拒绝（避免用户名被拍进设置页），显式路径必须存在且文件名为 `sas.exe`。
- 子进程环境强制以临时目录覆盖 `LOCALAPPDATA`；种子文件的每条路径都落在本次临时根目录内。
- 静态扫描入库的四个文件（`index.mjs`、`seed.mjs`、`cdp.mjs`、`capture.ps1`），禁止 `C:\Users\...`、`/home/...`、`Program Files\SASHome` 形式的写死路径与密码/令牌类字段。
- 当前 32 张已提交截图逐张解码，验证尺寸、无黑边、无滚动条。

## 边界与取舍

- 脚本不加入 CI 或 `npm run check` 的浏览器步骤：它依赖真实 Windows 桌面、SAS 9.4 安装和 WebView2，CI 上没有这些。纯函数与静态契约在 `npm run test` 里，真实拍摄仍需人工在本机执行并目检结果。
- 脚本不自动调用 `cargo build`，也不重新生成 Rust 产物；缺少调试版时只报错并给出构建命令。
- 截图里设置页显示的 SAS 路径来自本机实际安装位置，因此安装在用户目录下的 SAS 一律拒绝拍摄；参考图保留标准的 Program Files 形式。
- 若以后 README 不再使用界面截图，或截图不再由这条路径维护，同时删除 `scripts/screenshots/`、`scripts/screenshots.test.mjs`、`package.json` 的 `screenshots` 脚本与本笔记即可；现有截图守卫 `scripts/readme-languages.test.mjs` 仍独立成立。
