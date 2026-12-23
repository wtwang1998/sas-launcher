<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/design/logo/svg/sas-launcher-horizontal-reverse.svg">
  <img src="docs/design/logo/svg/sas-launcher-horizontal.svg" alt="SAS Launcher" width="380">
</picture>

在同一台機器上並行執行多個 SAS 9.4 專案，每個專案擁有一套獨立的工作階段環境。

![平台](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011%20x64-0078D4)
![最新版本](https://img.shields.io/github/v/release/wtwang1998/sas-launcher?include_prereleases)
![下載次數](https://img.shields.io/github/downloads/wtwang1998/sas-launcher/total)
![授權條款](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)
[![CI](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml/badge.svg)](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml)

[English](./README.md) | [简体中文](./README.zh-CN.md) | **繁體中文** | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Deutsch](./README.de.md) | [Français](./README.fr.md) | [Español](./README.es.md)

</div>

## 是什麼

一個 Windows 上的 SAS 9.4 啟動器。每個專案有自己的組態，每次啟動給一個獨立、可寫的 `SASUSER` 資料夾，工作階段一結束就刪掉。多開幾個專案，各出各的報表，誰也碰不到誰的設定。

![專案頁：三個專案，第一個正在執行，各自帶著組態標籤](docs/images/zh-Hant/overview-projects.png)

## 為什麼

SAS 同時開幾個視窗沒問題，難的是讓它們各用各的：字型、顏色、視窗狀態和 `PROC TEMPLATE` 的預設樣板儲存區都在同一個使用者資料夾 `SASUSER` 裡，而 SAS 對這個資料夾的更新要求獨佔存取（[RSASUSER 系統選項](https://support.sas.com/documentation/cdl/en/hostwin/69955/HTML/default/n0npwfu9o7rvtun1f8f4ztpug83z.htm)）。

於是第二個視窗只能退回 Work 裡的副本，在那邊改的東西一結束就沒了：

> `NOTE: 無法開啟 SASUSER.PROFILE。將改為開啟 WORK.PROFILE。`

外觀還能忍，出報表就不行了：專案自己的 ODS RTF 樣板寫不進這個資料夾，`PROC TEMPLATE` 當場報錯，之後只能用預設樣式。視窗照樣執行程式，就是產不出你要的報表。官方的 `ODS PATH` 只治樣板、不治偏好設定；一個專案配一個捷徑確實能用，代價是專案一多就多出一堆圖示。

## 安裝

Windows 10 或 11（x64），本機裝好 SAS Foundation 9.4 並完成授權（已在 TS1M7 驗證），還需要 WebView2 執行階段。SAS Launcher 只負責啟動 SAS，既不帶 SAS 本體，也不替你授權。Windows 11 內建執行階段，Windows 10 可能要另外安裝 Evergreen Runtime；要 125 或更新的版本才有原生浮動捲軸，舊版會退回傳統捲軸。

1. 從 [Releases](https://github.com/wtwang1998/sas-launcher/releases) 下載最新安裝包。
2. 安裝程式只裝給目前的使用者，落在 `%LOCALAPPDATA%\SAS Launcher`，不需要系統管理員權限。
3. 升級和解除安裝都沿用這個資料夾。

> [!NOTE]
> 安裝程式沒做程式碼簽章，SmartScreen 會攔一下，提示「Windows 已保護您的電腦」。未簽章的建置都這樣，點**更多資訊** → **仍要執行**就行。請只從本儲存庫的 Releases 頁面下載。

專案、組態和診斷記錄存在 `%LOCALAPPDATA%\com.saslauncher.desktop`，跟程式裝在哪沒關係。解除安裝只刪程式檔案，資料留著；想從乾淨狀態開始，手動刪掉這個資料夾。

## 能做什麼

**一個專案一份組態。** 用安裝時的預設組態，挑一個出廠 NLS 組態（`zh`、`u8`、`en`……，每個 `nls\<code>\sasv9.cfg` 一筆，通常 20 筆以上），或者從其中任一個衍生出使用者組態。使用者組態是一份 3 行的薄殼 `sasv9.cfg`：`-CONFIG` 指向出廠檔案，加上編碼和地區設定，可以一併帶上它儲存的 4 個 SAS 設定檔。出廠檔案的內容不複製，所以 SAS 升級是自動繼承，不用逐條改。編碼和地區設定能在表單裡改，也能開一個專用的 SAS 工作階段調好再存回。

![組態管理頁：一份由 `es` 衍生的使用者組態，下面是出廠組態卡片](docs/images/zh-Hant/overview-configurations.png)

**每個視窗一套環境。** 每次啟動都有獨立的、可寫的 `-SASUSER` 資料夾。專案預設帶走介面和環境設定（視窗配置、功能鍵、功能表、Explorer 選項、程式庫指派），工作階段結束時把變更收回，結束碼是多少都一樣；ODS 樣板仍要手動勾選。每天要用的專案可以一次全部啟動，已經在執行的自動跳過。

**專案專屬的啟動程式碼。** 給專案指定一個 autoexec 檔案，SAS 每次啟動都先跑它，再接受你的輸入。它接在站台 autoexec 鏈的後面，公司或安裝自帶的 `autoexec.sas` 仍然先跑；檔案不存在就直接拒絕啟動。指令碼可以讀 `&SASLAUNCHER_STARTUP_FILE`，不必自己猜路徑；已經按 `%sysget(SAS_EXECFILEPATH)` 寫好的指令碼，按一下**移轉啟動檔**就能改寫。細節見[專案啟動檔案](docs/startup-script.md)。

**工作階段診斷。** 每筆記錄都留下解析鏈（薄殼 cfg → 出廠 cfg → 生效的編碼、地區設定和 `SASUSER`）、真實啟動參數、失敗的階段和結束碼。SAS 日誌透過 `-ALTLOG` 擷取一份副本，Log 視窗照舊能用；預設保留最近 20 筆，可在設定裡修改記錄筆數與空間上限。

![工作階段診斷頁：執行中的工作階段排在前面，已結束的按到達階段列出](docs/images/zh-Hant/overview-diagnostics.png)

## 設定

設定項一律立刻生效，沒有儲存按鈕。

| 設定 | 作用 |
| --- | --- |
| **主題** | 跟隨系統，或強制深色/淺色。每個色值都是一對 `light-dark()`，標題列、原生下拉選單和捲軸會一起跟著變；這需要較新的 WebView2 執行階段。 |
| **配色** | 八種：松石青、靛藍、紫羅蘭、洋紅、琥珀、石墨、紙感、高對比度。配色換的是強調色和它鋪在什麼底色上；狀態色（成功、警告、錯誤、提示）在任何配色下意思都不變。 |
| **應用程式語言** | 简体中文、繁體中文、English、日本語、한국어、Deutsch、Français、Español，或跟隨系統。安裝程式另有 23 種介面語言，並且記得住你的選擇。 |
| **SAS 程式路徑** | 顯示偵測到的 `sas.exe`；可以手動輸入、瀏覽，也可以用**自動偵測**放棄手動指定、重新掃描。 |
| **登入時自動啟動** | 往目前使用者的 `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` 裡寫一筆，路徑含空格也能正常啟動。 |
| **啟動時最小化到系統匣** | 只有登入自啟那一次是靜默啟動。開了**登入時自動啟動**這一列才出現；關掉自啟時它的值還留著，重新開啟就恢復原來的行為。 |
| **關閉時最小化到系統匣** | 預設開啟：關視窗只是把它藏起來，系統匣圖示裡有**顯示視窗**和**結束**。關掉這項之後，關視窗就結束，但仍有 SAS 工作階段在執行時會先問一句；再啟動一次程式會把藏起來的視窗叫回來。 |
| **工作階段記錄** | **保留上限**在新安裝中預設保留最近 20 筆已結束記錄與 256 MB 空間；從舊版本升級的設定繼續只按 20 筆保留，空間上限預設不限，可在設定頁自行選擇。兩項都設定時先達到的生效，超出按日期由早到晚刪除。**工作階段佔用空間**顯示日誌、SASUSER 目錄與清單及啟動檔案各佔多少，並可在確認後清除已結束的記錄。 |

![設定頁：主題、配色與語言在上，SAS 程式路徑與視窗開關在下](docs/images/zh-Hant/overview-settings.png)

## 已知限制

- SAS **增強編輯器**的字型、顏色和按鍵都在 Windows 登錄檔（`HKCU`）裡。SAS 沒給挪走它們的辦法，所以這部分沒法按組態隔離，也沒法儲存。這是 SAS 的限制，不是這裡少做了什麼。
- 0.2 之前版本的資料不移轉：舊資料夾會封存到應用程式資料夾下的 `_old-<日期>`，應用程式從乾淨狀態開始。

## 從原始碼建置

需要 Rust MSVC 工具鏈（edition 2024）、Visual Studio C++ Build Tools、Node.js 和 WebView2 執行階段。儲存庫在 `rust-toolchain.toml` 裡鎖定 Rust 1.99.1，在 `.nvmrc` 裡鎖定 Node 24.22.3，`rustup` 和 `nvm` 會自動選對版本。

```powershell
winget install --id Rustlang.Rustup
winget install --id Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"

git clone https://github.com/wtwang1998/sas-launcher.git
cd sas-launcher
npm ci
npm run tauri dev
```

第一次編譯 Rust 相依套件要 3–10 分鐘。改 `src/**` 走熱更新；改 `src-tauri/**` 會重新編譯並重啟視窗。

| 指令 | 用途 |
| --- | --- |
| `npm run check` | 全部門檻：格式化、lint、clippy、型別、兩套測試（約 12 秒） |
| `npm run test` / `npm run test:rust` | 前端（vitest）/ 後端（cargo test） |
| `npm run build` | 型別檢查，然後建置前端 |
| `npm run tauri build` | 編譯應用程式並打包 NSIS 安裝程式到 `src-tauri/target/release/bundle/nsis/` |

用 AI agent 參與開發？先讀 [AGENTS.md](AGENTS.md)：裡面寫的是測試攔不住的那幾條不變條件。

## 持續整合

每個 pull request、每次推送到 `main`，都會在 `windows-latest` 上跑一遍跟你本機一樣的門檻，分三個平行 job：`web`（格式化、lint、型別、前端測試、建置）、`rust`（cargo fmt、clippy、後端測試，外加 `Cargo.lock` 有沒有跟清單對上）、`commitlint`。

推 `v<version>` tag 會觸發發行：tag 跟 `package.json`、`src-tauri/Cargo.toml`、`src-tauri/tauri.conf.json` 三處版本對不上就拒絕建置；對上了就建置未簽章安裝程式，放進 draft release 等人審。

歡迎貢獻，見 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 授權條款

以 [GPL-3.0-or-later](LICENSE) 發佈。
