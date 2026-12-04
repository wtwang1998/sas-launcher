# 应用内更新：设计说明

> Summary: a manual update flow — the About page checks once when it opens, downloads the installer in-app with live progress, verifies it against the release manifest, and keeps it installable across restarts; no startup check, no signing, no updater plugin.

**日期**：2026-12-01
**状态**：已实现

## 目标

「关于 → 检查更新」发现新版本后，不再只提供「前往发布页」：用户可以在程序内下载安装包、看到实时进度、下载完成后一键交给安装器；安装器以被动模式装完并自动拉起新版本。

## 非目标

- 不在启动时请求更重的东西：启动只读一份 `latest.json`，且可以在「设置 → 更新」里关掉。检查发生在启动后（等首次快照读到，避开首屏）或打开「关于」页时；两者都只是问一句，不下载、不弹窗。清单是 CDN 上的发布资产、不占 REST 配额，所以这条是产品选择，不是限流妥协。
- 不做断点续传，不估算速度与剩余时间。
- 不引入 `tauri-plugin-updater`，不使用任何签名密钥。
- 不做代码签名：安装包保持 unsigned，信任模型见「安全声明」；签名证书与发布流水线的成本不作为本设计的一部分。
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

**交互位置**：行内状态机，落在「关于」页版本信息卡的状态行（2026-12-04 起与版本信息合并为一张卡，见末节）。用户不需要离开当前页。

**触发**：启动后查一次（等首次快照读到再发，避开首屏；结果存进 App 的 `updateCheck`，失败时保持 `idle` 不落结论），打开「关于」页时若还没有结论再查一次，「检查更新」按钮始终可以强制刷新。启动检查受「设置 → 更新 → 启动时检查更新」控制（默认开），关掉它只影响启动那次，「关于」页照样自查——用户点进版本页本身就说明他想知道。之所以不在应用启动前就查、也不用定时器：启动检查只是把答案提前备好，弹 toast 或角标会把「我什么都没点」变成打扰，尤其在这个程序会最小化到托盘的场景里。

**预发布**：应用内不再安装 rc。检查读 `releases/latest` 上的清单，而该地址只指向正式发布，rc 只出现在发布页；原先「预发布要不要允许安装」的待办随之作废。

**进度**：进度条 + 百分比 + 已下载/总大小；下载中可取消；不显示速度与 ETA，不做续传。速度估算的噪声大于价值，两个参考实现也都没做。

**状态归属**：任务状态由 Rust 持有，App 持有快照，关于页只渲染快照。页面会卸载，任务不能跟着页面死；切页与缩到托盘都要继续下载。

**安装确认**：点「更新并重启」先弹确认对话框，说明会关闭并重启本程序；有 SAS 会话在跑时提示但不拦截。静默重启会打断正在跑的分析。

**落盘**：`%LOCALAPPDATA%\com.saslauncher.desktop\updates\<version>\`。与 `app_local_data_dir()` 一致，卸载即清；`updates/` 只保留最近一次待装包。

**兜底入口**：发布页常驻为「关于 → 链接」卡里的「更新日志」一行，不再是状态行里的次要按钮。未签名包被 Defender 拦下时，用户仍有出路；而状态行只保留与当前状态直接相关的动作，不重复同一个去处。

**实现基座**：自研 Rust 下载器 + NSIS 静默参数，不用 `tauri-plugin-updater`。插件要求签名密钥，且端点只能静态配置，`/releases/latest` 拿不到预发布。

**安装模式**：`passive`（`/P /UPDATE /R`）。有原生进度窗、无需交互，`/R` 让安装器装完自动拉起新版本，`/UPDATE` 保留快捷方式与自启项。

**取消**：用户点「取消」后，命令等下载线程真正停下才返回（线程可能正在写一块 64 KiB 数据），随后页面收到一次 `idle` 事件复位。用户自己的取消不是失败，不显示错误。

**校验**：CI 在安装包旁发布 `SHA256SUMS.txt`，Rust 用 `sha2` 比对，不符删包并拒绝启动安装器。防的是传输损坏与中间代理注入。重启后的包还要再对一次**它自己那个版本的 `latest.json`**，安装前再用同一个哈希重算一次；没有远端清单时一律不装，见「重启后的恢复」。

**URL 来源**：检查只取 `releases/latest/download/latest.json`，版本、资产名、sha256 与大小都在这一份清单里，安装包地址由 `src/lib/update.ts` 按 `releases/download/<tag>/<asset>` 拼出，不再有第二次 releases 请求；Rust 侧仍校验 scheme 为 https、host 为 `github.com` 或 `objects.githubusercontent.com`，并拒绝任何不是 `-Setup.exe` 的资产名。

**HTTP 客户端**：`reqwest` + `native-tls`（SChannel）。需要跟随 302 到 `objects.githubusercontent.com`，且系统证书库与企业代理的语义与 WebView2 一致。

**安装失败可观测**：启动安装器后写 `updates/pending.json`（版本 + 安装包路径）；下次启动若当前版本仍未变，用一次 info toast 提示「上次更新未完成」，清掉标记但保留安装包，关于页可以直接重试。

## 数据流

```
关于页（打开即检查一次，或点击「检查更新」）
  → checkForUpdate()                                    src/lib/update.ts
  → api.releaseManifest() → Rust 读 releases/latest/download/latest.json
  → parseManifest → checkManifest → latest | available{ tag, version, asset, sha256, size }
关于页（点击「下载更新」）
  → api.startUpdateDownload({ tag, version, url, size, checksumsUrl })
  → Rust：校验 host / 版本 / 资产名 → 线程下载到 updates/<version>/<名字>.part
  → 节流 emit "update-state" { kind:"downloading", done, total }（≤10 次/秒）
  → 取 SHA256SUMS.txt → sha256 比对 → 去掉 .part
  → emit { kind:"ready", total } | { kind:"failed", code }
App 持有快照 → 关于页渲染
关于页（点击「更新并重启」→ 确认）
  → api.installUpdate(sha256)                     sha256 来自本次会话或在线清单
  → Rust：先取内存里的 ready（没有则回落到磁盘扫描到的包）→ 校验版本 → 重算哈希
       → 相符：起安装包 /P /UPDATE /R → 写 updates/pending.json → 清 ready → 隐藏托盘 → exit(0)
       → 不符：删包 + updateChecksum，不启动安装器
  → NSIS 被动模式装完，.onInstSuccess 在 /R 下用 RunAsUser 拉起新版本
重启后（App 挂载）
  → api.downloadedUpdate() → Rust 扫 updates/<version>/SAS-Launcher-<version>-x64-Setup.exe
  → 有包：App 持有 ready 快照（没有会话哈希）；没有：无事发生
关于页（挂载且本地有包）
  → api.releaseManifest() 静默查一次清单
  → 远端更新：只显示「下载更新」，不装旧包（新包下载完成时 prune 清掉旧目录）
  → 同版本：api.verifyDownloaded(version, sha256) → 相符才「更新并重启」
  → 本地版本高于 latest：api.releaseManifestFor(version) 拉该版本自己的清单
       → 200：校验哈希；404：api.discardDownloadedUpdate(version) + updateUnknown
  → 清单拉不到（离线）：不提供安装，显示「无法联网校验已下载的安装包」，包保留可重试
下次启动（上次安装未完成）
  → api.pendingUpdate() 返回未完成的版本 → App 弹一次 info toast
  → api.acknowledgePendingUpdate() 只删 pending.json，保留安装包
  → 关于页照旧显示「更新并重启」，可直接重试
```

## 重启后的恢复（2026-12-04）

原先「待装包」只活在内存（`Downloads.ready`）：下完包直接关掉程序，重启后关于页只剩「下载更新」，只能再下一次；上次安装没完成时还会把包删掉，逼用户重下。现在把「已下载」变成可再次校验的磁盘事实，但**不用任何本地记录当信任根**：

- **扫描**：`updates/<version>/` 里必须有与发布名一致的 `SAS-Launcher-<version>-x64-Setup.exe`，目录名必须是裸版本、且版本比当前新；`.part`、别的文件、别的目录一概不算。目录名只是「去查哪份清单」的键，不说明包可信。
- **在线校验**：关于页挂载时如果本地有包，就静默拉一次清单。latest 更新 → 只显示「下载更新」；同版本 → 用它自己的 sha256 验本地文件；本地版本高于 latest（或 latest 读不懂）→ 拉该版本自己的 `releases/download/v<version>/latest.json`：200 就校验，404 说明这个版本根本没发布过 → 删包并报 `updateUnknown`。
- **离线**：没有远端清单就没有信任根，**不提供安装**；行内显示「无法联网校验已下载的安装包，请联网后重试。」，保留「检查更新」重试，发布页入口由「链接」卡的「更新日志」常驻提供，包文件不删（用户可自己双击安装）。同权限程序可以改包，本地记录/名字都挡不住，所以离线不放行。
- **会话锚**：下载完成事件带上下载线程刚校验过的 `sha256`，存进 App 的 ready 快照。当次会话内断网也能装：安装前用这个哈希再算一次；切页不丢，应用重启即失效，回到在线校验。
- **安装**：`install_update(sha256)` 在 spawn 前重算文件哈希；不符 → 删包 + `updateChecksum`，不启动安装器；启动失败 → 不写 pending、保留包可重试。
- **中断的安装**：`pending.json` 仍在时只说明「上次没装完」，启动用一次 info toast 提示，`acknowledge` 只删标记、保留安装包；只有包不存在或版本已不再更新时才清空 `updates/`。
- **信任边界**：安装包未签名，`updates/` 与 currentUser 安装目录都在用户可写位置。在线校验只防传输后的损坏、非恶意替换与「版本号与包不符」的上游打包错误；挡不住同权限程序（它可以直接改启动器）。签名见「非目标」。

## 失败模式与文案

| 场景 | Rust code | 行为 |
|---|---|---|
| 主机、资产名或版本非法 | `updateHost` | 拒绝启动下载 |
| HTTP/IO 失败 | `updateDownload` | 删 `.part`，回到可重试 |
| 哈希不符（下载完成、重启复核或安装前重算） | `updateChecksum` | 删包，不启动安装器 |
| 版本号没有对应的已发布清单（404） | `updateUnknown` | 删包，行内说明，回到清单状态 |
| 清单取不到或内容不合法 | `updateMetadata` | 在线时显示「无法联网校验已下载的安装包」；有会话锚时仍可装 |
| 磁盘写入失败 | `updateDisk` | 删 `.part` |
| 已有任务在跑 | `updateBusy` | 忽略重复请求，页面保留正在下载的行 |
| 安装器启动失败 | `updateInstall` | 不写 pending，保留安装包可重试 |
| 用户取消 | `updateCancelled` | 静默，回到可再次下载 |

每个 code 都必须在 `src/issue-messages.json` 有八语文案，Rust 侧有测试守这条不变量（`updateUnknown` 只有前端产生，因此在测试的 allowlist 里）。

## 安全声明

SHA-256 只防传输损坏与中间人注入，**不防上游篡改**：安装包与哈希同源发布，仓库被攻破时两者会一起被替换。安装包未签名，SmartScreen/Defender 的最终行为只能在真机验证。

没有远端清单时（离线、404、清单读不懂）不把任何本地文件当可信更新：不提供安装，包保留给用户自行双击。唯一的例外是当次会话刚下载的包——它的哈希来自本会话拉到的远端清单，安装前再算一次；应用重启后这条锚即失效。

## 真机验收

命令全绿不等于完成。以下各条必须在真机走一遍：

1. 自定义安装目录（如 `D:\SAS Launcher`）→ 应用内升级 → 目录不变、快捷方式不变、自启项保留。
2. 升级后自动重启到新版本；托盘图标不残留。
3. 未签名安装包由进程直接启动时是否触发 SmartScreen/Defender。
4. 断网、清单不存在（`releases/latest` 上没有 `latest.json`）两条错误路径的文案：都应报「无法检查更新」，发布页入口由「链接」卡的「更新日志」常驻提供。
5. 下载中关闭窗口：无残留可执行文件。
6. 安装器被强杀：下次启动出现一次「上次更新未完成」提示。
7. 发布之后：`releases/latest/download/latest.json` 返回 200，其中的 `sha256` 与发布页的 `SHA256SUMS.txt` 一致。
8. 下载完成后退出再启动：关于页显示「更新并重启」（在线校验通过），不再要求重新下载；远端有更新版本时只显示「下载更新」。
9. 断网重启：本地包不提供安装，行内显示「无法联网校验已下载的安装包」，包文件仍在；联网后点「检查更新」恢复可装。
10. 把一个不存在的版本（如 `updates/9.9.9/`）放进去：关于页删包并显示「不属于任何已发布版本」；真实 0.7.1 包的 `latest.json` sha256 与文件一致时显示可装。

2026-12-03 以 0.7.0 走通前六条：六条全过，unsigned 安装包由应用直接拉起时没有弹 SmartScreen。验收用的靶子包是本地构建的 0.6.9，装到自定义目录后由它把正式版拉下来。

2026-12-03 0.7.1 发布后补验第 7 条：`releases/latest/download/latest.json` 返回 200，其中的 `sha256` 与发布页的 `SHA256SUMS.txt` 一致；同一台机器上 0.7.1 点「检查更新」显示已是最新，装到另一个目录的 0.7.0 仍能用旧接口发现 0.7.1 并开始下载。

2026-12-04 验第 8–10 条：临时 0.7.0 dev 构建 + 真实的 0.7.1 包（其 `latest.json` sha256 与文件一致）→ 关于页显示「版本 v0.7.1 已下载，可以安装。」+「更新并重启」；放入假的 `9.9.9` 包 → 按版本清单 404 → 包被删、行内显示「不属于任何已发布版本」；一次性的 info toast 在 480px 宽度下中文单行显示、图标贴第一行。离线两条路径由页面测试覆盖，未在真机断网复验。

## 检查为什么改读 `latest.json`

`api.github.com` 未认证时每个出口 IP 每小时只有 60 次，同一地址上任何人都在从同一个桶里取。一次连续的检查就能把它用光，而应用只说得出「请求过于频繁」，说不出还要等多久。2026-12-03 实测：未认证的条件请求收到 304 **仍然扣一次**（remaining 58 → 57），所以「加 ETag 省配额」这条路不成立。

现在的做法：`release.yml` 在安装包旁边写一个 `latest.json`（版本、资产名、sha256、大小），应用从 `releases/latest/download/latest.json` 取。那是 CDN 上的发布资产，不进 REST 配额；`releases/latest` 只指向已发布的正式版，所以 rc 不会被当成更新，原先「预发布版要不要允许安装」的待办随之消失。URL 写死在 Rust 的 `update::MANIFEST_URL` 里，页面只能请求这一个文件；解析、版本比较与下载地址拼接留在 `src/lib/update.ts`，都是纯函数。

边界：清单取不到（例如 latest 仍是 0.7.0、没有这个资产）时只报「无法检查更新」，发布页入口交给「链接」卡的「更新日志」，不退回 API。

## 版本与更新合并为一张卡（2026-12-04）

两张卡是一个概念被劈成两半：Fluent 2 对卡片的定义就是「single concept or object」（版本与它的更新是同一个对象），而旧布局在新版本不存在的日子里，更新卡只剩一个按钮，用户看不出这个程序到底要不要更新。

社区做法分两派：一派是 VS Code 那样，关于窗口只管版本，更新放到菜单里，靠静默后台更新器——需要菜单栏和后台检查，launcher 两样都没有，不抄；另一派是 Motrix、PicGo、Clash Verge Rev 那样，把更新做成同一张卡里的一行，状态行永不空白（说明句、时间戳或检查结果），入口轻、结果重。

现在采用后者：

- **一张卡两行**：「版本信息」卡里，身份行（AppMark、名称、`v<版本>` chip、`<commit>` 等宽 chip、右侧复制按钮）下面是状态行（图标 + 状态文字，右侧是该状态下的动作），中间一条 `--line-faint` 分隔线。commit 从独立 `<dl>` 行变成紧挨版本号的 chip，靠 `title` 和一段 `visually-hidden` 文字保住「构建提交」这个可访问名。
- **状态行永不空**：打开关于页自动检查一次，结果存进 App 的 `updateCheck`；切走再回来直接显示上次结果，不再请求网络。空态因此从「只有一个按钮」变成「已是最新版本（vX）」。
- **发布页改为常驻链接行**：「链接」卡新增「更新日志」，和源码仓库、报告问题同形；状态行里原来的「打开发布页」三处全部删掉，检查失败时只留「检查更新」重试，`common.openRelease` 这个键随之删除。
- **删掉的东西**：`about.updateGroup` 标题与键、「更新」这张卡、`.about-facts` 与 `.about-action-arrow` 两条 CSS。i18n 净减一个键（删 2 增 1），八语仍 100% 覆盖，`coverage-baseline.json` 的 238 下限无需改动。

页面测试守的是行为而不是结构：同一个卡里能同时拿到「检查更新」和「已是最新版本」、页面上不再有「更新」标题、commit chip 挨着版本 chip 且带「构建提交」标题、进入页面只发一次 `release_manifest`、切走再回来仍是那一次。

## 启动时预取一次（2026-12-04）

合并之后「关于」页的结论要等打开那一刻才产生，冷启动时仍有 200–500ms 的空窗。现在启动后自己问一次：

- **时机**：首次快照读到之后（不是那条 2.8s 轮询触发的），用 `useRef` 只跑一次；不用定时器——墙钟会让每条 App 测试要么等两秒要么上 fake timers，而「快照已读到」本身就是「首屏已经画完」的信号。
- **结果**：写进 App 的 `updateCheck`，和「关于」页共用同一份状态；成功时页面打开即见结论、零请求；失败时不写 `failed` 而回到 `idle`，把这次问题留给页面再问一次——一次没答上来的后台询问不构成结论。
- **不提示**：没有 toast、没有导航角标。这对托盘启动的场景很重要：窗口根本没显示时，提示等于没提示；而在能看到的场景里，一个圆点或一条弹窗都在替用户决定何时被打断。
- **开关**：「设置 → 更新 → 启动时检查更新」，默认开，存在 Rust 的 `Settings.check_updates_on_start`（旧 `settings.json` 缺这个键时按 `#[serde(default)]` 取默认值，不需要迁移）。关掉只关启动那次，「关于」页仍然自查。
- **失败路径只有一条**：清单取不到时静默；「关于」页仍照常显示「无法检查更新」并给「检查更新」重试。

页面之外的测试落在 `App.test.tsx`：启动只发一次 `release_manifest`、打开关于页不再发第二次、失败时既无 toast 也无横幅、关掉开关后启动零请求但关于页仍查一次。
