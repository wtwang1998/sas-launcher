# 应用内更新：设计说明

> Summary: a manual update flow — download the installer in-app with live progress, then hand it to the OS; no startup check, no resume, no updater plugin.

**日期**：2026-12-01
**状态**：已实现

## 目标

「关于 → 检查更新」发现新版本后，不再只提供「前往发布页」：用户可以在程序内下载安装包、看到实时进度、下载完成后一键交给安装器；安装器以被动模式装完并自动拉起新版本。

## 非目标

- 不做启动时自动检查。GitHub releases 未鉴权时限 60 次/小时/IP，只在用户点击时请求。
- 不做断点续传，不估算速度与剩余时间。
- 不引入 `tauri-plugin-updater`，不使用任何签名密钥。
- 不改 CSP、不改 capabilities、不改 identifier / installerHooks / NSIS 安装范围。

## 参考实现

| | snow-shot | cc-switch |
|---|---|---|
| 形态 | C++/Qt 主程序 + 独立 Rust 更新器进程（JSON-lines 通信） | Tauri 2 + `tauri-plugin-updater` + MSI |
| 下载 | reqwest 流式写 `.part`，Range + 强 ETag 续传，可取消 | Rust 侧整包进内存，`static PENDING` |
| 进度 | JSON 帧，千分比，无节流 | tauri event，百分比 + MB，无节流 |
| 校验 | RSA-PSS 签名 feed | minisign |
| 安装 | 事务式原地替换 + UAC 自我提权，默认「下次启动应用」 | 插件 `install()`，内部 `exit(0)` |

两者的共同点是：检查在客户端、下载在原生侧、进度只有百分比与大小、失败都留第二出口。本设计唯一的偏离是**放弃签名**——维护密钥对单人项目是不对称的负担，丢失即失联；改用同源 SHA-256 做完整性校验，并把残余风险写在下面。

## 决策

**交互位置**：行内状态机，落在「关于」的更新区，不弹独立对话框。用户不需要离开当前页。

**触发**：只保留手动「检查更新」，不加启动时自动检查（未鉴权 API 的限流）。

**预发布**：rc 允许在应用内安装，文案沿用 `about.updatePreRelease`。现有界面已经明确区分 rc，砍掉会丢功能。

**进度**：进度条 + 百分比 + 已下载/总大小；下载中可取消；不显示速度与 ETA，不做续传。速度估算的噪声大于价值，两个参考实现也都没做。

**状态归属**：任务状态由 Rust 持有，App 持有快照，关于页只渲染快照。页面会卸载，任务不能跟着页面死；切页与缩到托盘都要继续下载。

**安装确认**：点「安装并重启」先弹确认对话框，说明会关闭并重启本程序；有 SAS 会话在跑时提示但不拦截。静默重启会打断正在跑的分析。

**落盘**：`%LOCALAPPDATA%\com.saslauncher.desktop\updates\<version>\`。与 `app_local_data_dir()` 一致，卸载即清；`updates/` 只保留最近一次待装包。

**兜底入口**：「前往发布页」保留为次要按钮。未签名包被 Defender 拦下时，用户仍有出路。

**实现基座**：自研 Rust 下载器 + NSIS 静默参数，不用 `tauri-plugin-updater`。插件要求签名密钥，且端点只能静态配置，`/releases/latest` 拿不到预发布。

**安装模式**：`passive`（`/P /UPDATE /R`）。有原生进度窗、无需交互，`/R` 让安装器装完自动拉起新版本，`/UPDATE` 保留快捷方式与自启项。

**取消**：用户点「取消」后，命令等下载线程真正停下才返回（线程可能正在写一块 64 KiB 数据），随后页面收到一次 `idle` 事件复位。用户自己的取消不是失败，不显示错误。

**校验**：CI 在安装包旁发布 `SHA256SUMS.txt`，Rust 用 `sha2` 比对，不符删包并拒绝启动安装器。防的是传输损坏与中间代理注入。

**URL 来源**：安装包地址取自同一次 releases 请求的 `assets[].browser_download_url`，检查时即得 `size`，免第二次请求；Rust 侧再校验 scheme 为 https、host 为 `github.com` 或 `objects.githubusercontent.com`，并拒绝任何不是 `-Setup.exe` 的资产名。

**HTTP 客户端**：`reqwest` + `native-tls`（SChannel）。需要跟随 302 到 `objects.githubusercontent.com`，且系统证书库与企业代理的语义与 WebView2 一致。

**安装失败可观测**：启动安装器后写 `pending-update.json`（版本 + 安装包路径）；下次启动若当前版本仍未变，提示一次「上次更新未完成」并清理标记。

## 数据流

```
关于页（点击「检查更新」）
  → checkForUpdate()                                    src/lib/update.ts
  → GitHub releases API（含 assets）
  → available{ tag, prerelease, assets }
关于页（点击「下载更新」）
  → api.startUpdateDownload({ tag, version, url, size, checksumsUrl })
  → Rust：校验 host / 版本 / 资产名 → 线程下载到 updates/<version>/<名字>.part
  → 节流 emit "update-state" { kind:"downloading", done, total }（≤10 次/秒）
  → 取 SHA256SUMS.txt → sha256 比对 → 去掉 .part
  → emit { kind:"ready", total } | { kind:"failed", code }
App 持有快照 → 关于页渲染
关于页（点击「安装并重启」→ 确认）
  → api.installUpdate()
  → Rust：校验 ready 与版本 → 起安装包 /P /UPDATE /R → 写 pending-update.json
       → 清掉 ready → 隐藏托盘图标 → exit(0)
  → NSIS 被动模式装完，.onInstSuccess 在 /R 下用 RunAsUser 拉起新版本
下次启动
  → api.pendingUpdate() 返回未完成的版本 → App 提示一次 → acknowledgePendingUpdate()
```

## 失败模式与文案

| 场景 | Rust code | 行为 |
|---|---|---|
| 主机、资产名或版本非法 | `updateHost` | 拒绝启动下载 |
| HTTP/IO 失败 | `updateDownload` | 删 `.part`，回到可重试 |
| 哈希不符或清单缺失 | `updateChecksum` | 删包，不启动安装器 |
| 磁盘写入失败 | `updateDisk` | 删 `.part` |
| 已有任务在跑 | `updateBusy` | 忽略重复请求，页面保留正在下载的行 |
| 安装器启动失败 | `updateInstall` | 不写 pending，保留安装包可重试 |
| 用户取消 | `updateCancelled` | 静默，回到可再次下载 |

每个 code 都必须在 `src/issue-messages.json` 有八语文案，Rust 侧有测试守这条不变量。

## 安全声明

SHA-256 只防传输损坏与中间人注入，**不防上游篡改**：安装包与哈希同源发布，仓库被攻破时两者会一起被替换。安装包未签名，SmartScreen/Defender 的最终行为只能在真机验证。

## 真机验收

命令全绿不等于完成。以下六条必须在真机走一遍：

1. 自定义安装目录（如 `D:\SAS Launcher`）→ 应用内升级 → 目录不变、快捷方式不变、自启项保留。
2. 升级后自动重启到新版本；托盘图标不残留。
3. 未签名安装包由进程直接启动时是否触发 SmartScreen/Defender。
4. 断网、GitHub 限流（403 + `x-ratelimit-remaining: 0`）两条错误路径的文案。
5. 下载中关闭窗口：无残留可执行文件。
6. 安装器被强杀：下次启动出现一次「上次更新未完成」提示。

2026-12-03 以 0.7.0 走通：六条全过，unsigned 安装包由应用直接拉起时没有弹 SmartScreen。验收用的靶子包是本地构建的 0.6.9，装到自定义目录后由它把正式版拉下来。

## 检查为什么改读 `latest.json`

`api.github.com` 未认证时每个出口 IP 每小时只有 60 次，同一地址上任何人都在从同一个桶里取。一次连续的检查就能把它用光，而应用只说得出「请求过于频繁」，说不出还要等多久。2026-12-03 实测：未认证的条件请求收到 304 **仍然扣一次**（remaining 58 → 57），所以「加 ETag 省配额」这条路不成立。

现在的做法：`release.yml` 在安装包旁边写一个 `latest.json`（版本、资产名、sha256、大小），应用从 `releases/latest/download/latest.json` 取。那是 CDN 上的发布资产，不进 REST 配额；`releases/latest` 只指向已发布的正式版，所以 rc 不会被当成更新，原先「预发布版要不要允许安装」的待办随之消失。URL 写死在 Rust 的 `update::MANIFEST_URL` 里，页面只能请求这一个文件；解析、版本比较与下载地址拼接留在 `src/lib/update.ts`，都是纯函数。

边界：清单取不到（例如 latest 仍是 0.7.0、没有这个资产）时只报「无法检查更新」，但保留「打开发布页」，不退回 API。
