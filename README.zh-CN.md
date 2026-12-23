<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/design/logo/svg/sas-launcher-horizontal-reverse.svg">
  <img src="docs/design/logo/svg/sas-launcher-horizontal.svg" alt="SAS Launcher" width="380">
</picture>

在同一台机器上并行运行多个 SAS 9.4 项目，每个项目一套独立的会话环境。

![平台](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011%20x64-0078D4)
![最新版本](https://img.shields.io/github/v/release/wtwang1998/sas-launcher?include_prereleases)
![下载量](https://img.shields.io/github/downloads/wtwang1998/sas-launcher/total)
![许可证](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)
[![CI](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml/badge.svg)](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml)

[English](./README.md) | **简体中文** | [繁體中文](./README.zh-Hant.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Deutsch](./README.de.md) | [Français](./README.fr.md) | [Español](./README.es.md)

</div>

## 是什么

一个 Windows 上的 SAS 9.4 启动器。每个项目有自己的配置，每次启动给一个独立、可写的 `SASUSER` 目录，会话一退就删掉。多开几个项目，各出各的表，谁也碰不到谁的设置。

![项目页：三个项目，第一个正在运行，各自带着配置胶囊](docs/images/zh-Hans/overview-projects.png)

## 为什么

SAS 同时开几个窗口没问题，难的是让它们各用各的：字体、颜色、窗口状态和 `PROC TEMPLATE` 的默认模板库都在同一个用户目录 `SASUSER` 里，而 SAS 对这个目录的更新要求独占访问（[RSASUSER 系统选项](https://support.sas.com/documentation/cdl/en/hostwin/69955/HTML/default/n0npwfu9o7rvtun1f8f4ztpug83z.htm)）。

于是第二个窗口只能退回 Work 里的副本，在那儿改的东西一退出就没了：

> `NOTE: 无法打开 SASUSER.PROFILE。系统将改为打开 WORK.PROFILE。`

外观还能忍，出表就不行了：项目自己的 ODS RTF 模板写不进这个目录，`PROC TEMPLATE` 当场报错，之后只能用默认样式。窗口照样跑程序，就是出不了你要的表。官方的 `ODS PATH` 只治模板、不治偏好；一个项目配一个快捷方式确实能用，代价是项目一多就多出一堆图标。

## 安装

Windows 10 或 11（x64），本机装好 SAS Foundation 9.4 并完成授权（已在 TS1M7 验证），还需要 WebView2 运行时。SAS Launcher 只负责启动 SAS，既不带 SAS 本体，也不替你授权。Windows 11 自带运行时，Windows 10 可能要另装 Evergreen Runtime；要 125 或更新的版本才有原生悬浮滚动条，旧版会退回经典滚动条。

1. 从 [Releases](https://github.com/wtwang1998/sas-launcher/releases) 下载最新安装包。
2. 安装包只装给当前用户，落在 `%LOCALAPPDATA%\SAS Launcher`，不需要管理员权限。
3. 升级和卸载都沿用这个目录。

> [!NOTE]
> 安装包没做代码签名，SmartScreen 会拦一下，提示“Windows 已保护你的电脑”。未签名的构建都这样，点**更多信息** → **仍要运行**就行。请只从本仓库的 Releases 页面下载。

项目、配置和诊断记录存在 `%LOCALAPPDATA%\com.saslauncher.desktop`，跟程序装在哪没关系。卸载只删程序文件，数据留着；想从干净状态开始，手动删掉这个目录。

## 能做什么

**一个项目一份配置。** 用安装时的默认配置，挑一个出厂 NLS 配置（`zh`、`u8`、`en`……，每个 `nls\<code>\sasv9.cfg` 一条，通常 20 条以上），或者从其中任一个衍生出用户配置。用户配置是一份 3 行的薄壳 `sasv9.cfg`：`-CONFIG` 指向出厂文件，加上编码和区域，可以一并带上它保存的 4 个 SAS 设置文件。出厂文件的内容不复制，所以 SAS 升级是自动继承，不用逐条改。编码和区域能在表单里改，也能开一个专用 SAS 会话调好再存回。

![配置管理页：一份由 `es` 衍生的用户配置，下面是出厂配置卡片](docs/images/zh-Hans/overview-configurations.png)

**每个窗口一套环境。** 每次启动都有独立的、可写的 `-SASUSER` 目录。项目默认带走界面和环境设置（窗口布局、功能键、菜单、Explorer 选项、库分配），会话退出时把改动收回去，退出码是多少都一样；ODS 模板仍要手动勾选。每天要用的项目可以一次全部启动，已经在跑的自动跳过。

**项目专属的启动代码。** 给项目指定一个 autoexec 文件，SAS 每次启动都先跑它，再接受你的输入。它接在站点 autoexec 链的后面，公司或安装自带的 `autoexec.sas` 仍然先跑；文件不存在就直接拒绝启动。脚本可以读 `&SASLAUNCHER_STARTUP_FILE`，不必自己猜路径；已经按 `%sysget(SAS_EXECFILEPATH)` 写好的脚本，点一下**迁移启动文件**就能改写。细节见[项目启动文件](docs/startup-script.md)。

**会话诊断。** 每条记录都留下解析链（薄壳 cfg → 出厂 cfg → 生效的编码、区域和 `SASUSER`）、真实启动参数、失败的阶段和退出码。SAS 日志通过 `-ALTLOG` 抓一份副本，Log 窗口照旧能用；默认保留最近 20 条，可在设置里修改记录条数和空间上限。

![会话诊断页：运行中的会话排在前面，已退出的按到达阶段列出](docs/images/zh-Hans/overview-diagnostics.png)

## 设置

设置项一律立刻生效，没有保存按钮。

| 设置 | 作用 |
| --- | --- |
| **主题** | 跟随系统，或强制深色/浅色。每个色值都是一对 `light-dark()`，标题栏、原生下拉框和滚动条会一起跟着变；这需要较新的 WebView2 运行时。 |
| **配色** | 八种：松石青、靛蓝、紫罗兰、洋红、琥珀、石墨、纸感、高对比度。配色换的是强调色和它铺在什么底色上；状态色（成功、警告、错误、提示）在任何配色下意思都不变。 |
| **应用语言** | 简体中文、繁體中文、English、日本語、한국어、Deutsch、Français、Español，或跟随系统。安装器另有 23 种界面语言，并且记得住你的选择。 |
| **SAS 程序路径** | 显示检测到的 `sas.exe`；可以手输、浏览，也可以用**自动检测**放弃手动指定、重新扫描。 |
| **开机时自动启动** | 往当前用户的 `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` 里写一条，路径带空格也能正常启动。 |
| **启动时最小化到托盘** | 只有开机自启那一次是静默启动。开了**开机时自动启动**这一行才出现；关掉自启时它的值还留着，重新打开就恢复原来的行为。 |
| **关闭时最小化到托盘** | 默认开启：关窗口只是把它藏起来，托盘图标里有**显示窗口**和**退出**。关掉这项之后，关窗口就退出，但仍有 SAS 会话在跑时会先问一句；再启动一次程序会把藏起来的窗口叫回来。 |
| **会话记录** | **保留上限**在新安装中默认保留最近 20 条已结束记录和 256 MB 空间；从旧版本升级的配置继续只按 20 条保留，空间上限默认不限，可在设置页自行选择。两项都设置时先达到的生效，超出按日期从早到晚删除。**会话占用空间**显示日志、SASUSER 目录与清单及启动文件各占多少，并可在确认后清空已结束的记录。 |

![设置页：主题、配色与语言在上，SAS 程序路径与窗口开关在下](docs/images/zh-Hans/overview-settings.png)

## 已知限制

- SAS **增强编辑器**的字体、颜色和按键都在 Windows 注册表（`HKCU`）里。SAS 没给挪走它们的办法，所以这部分没法按配置隔离，也没法保存。这是 SAS 的限制，不是这里少做了什么。
- 0.2 之前版本的数据不迁移：旧目录会归档到应用数据目录下的 `_old-<日期>`，应用从干净状态开始。

## 从源码构建

需要 Rust MSVC 工具链（edition 2024）、Visual Studio C++ Build Tools、Node.js 和 WebView2 运行时。仓库在 `rust-toolchain.toml` 里钉死了 Rust 1.99.1，在 `.nvmrc` 里钉死了 Node 24.22.3，`rustup` 和 `nvm` 会自动选对版本。

```powershell
winget install --id Rustlang.Rustup
winget install --id Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"

git clone https://github.com/wtwang1998/sas-launcher.git
cd sas-launcher
npm ci
npm run tauri dev
```

第一次编译 Rust 依赖要 3–10 分钟。改 `src/**` 走热更新；改 `src-tauri/**` 会重新编译并重启窗口。

| 命令 | 用途 |
| --- | --- |
| `npm run check` | 全部门禁：格式化、lint、clippy、类型、两套测试（约 12 秒） |
| `npm run test` / `npm run test:rust` | 前端（vitest）/ 后端（cargo test） |
| `npm run build` | 类型检查，然后构建前端 |
| `npm run tauri build` | 编译应用并打 NSIS 安装包到 `src-tauri/target/release/bundle/nsis/` |

用 AI agent 参与开发？先读 [AGENTS.md](AGENTS.md)：里面写的是测试兜不住的那几条不变量。

## 持续集成

每个 pull request、每次推送到 `main`，都会在 `windows-latest` 上跑一遍跟你本地一样的门禁，分三个并行 job：`web`（格式化、lint、类型、前端测试、构建）、`rust`（cargo fmt、clippy、后端测试，外加 `Cargo.lock` 有没有跟清单对上）、`commitlint`。

推 `v<version>` tag 会触发发布：tag 跟 `package.json`、`src-tauri/Cargo.toml`、`src-tauri/tauri.conf.json` 三处版本对不上就拒绝构建；对上了就构建未签名安装包，放进 draft release 等人审。

欢迎贡献，见 [CONTRIBUTING.zh-CN.md](CONTRIBUTING.zh-CN.md)。

## 许可证

以 [GPL-3.0-or-later](LICENSE) 发布。
