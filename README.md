<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/design/logo/svg/sas-launcher-horizontal-reverse.svg">
  <img src="docs/design/logo/svg/sas-launcher-horizontal.svg" alt="SAS Launcher" width="380">
</picture>

Run several SAS 9.4 projects side by side, each with its own session environment.

![platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011%20x64-0078D4)
![latest release](https://img.shields.io/github/v/release/wtwang1998/sas-launcher?include_prereleases)
![downloads](https://img.shields.io/github/downloads/wtwang1998/sas-launcher/total)
![license](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)
[![CI](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml/badge.svg)](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml)

**English** | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-Hant.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Deutsch](./README.de.md) | [Français](./README.fr.md) | [Español](./README.es.md)

</div>

## What it is

A Windows launcher for SAS 9.4. Each project keeps its own configuration, and every launch gets a private, writable `SASUSER` directory that is deleted when the session ends. Run several projects at the same time and they still produce tables without touching each other's settings.

![The projects page: three projects, the first one running, each with its configuration chips](docs/images/en/overview-projects.png)

## Why

SAS opens a second window without complaint. Keeping the two apart is the problem: fonts, colours, window state and the default `PROC TEMPLATE` store all live in one user folder, `SASUSER`, and SAS wants exclusive update access to it ([RSASUSER system option](https://support.sas.com/documentation/cdl/en/hostwin/69955/HTML/default/n0npwfu9o7rvtun1f8f4ztpug83z.htm)).

The second window therefore falls back to a copy in Work, and whatever you change there is gone when it exits:

> `NOTE: Unable to open SASUSER.PROFILE. WORK.PROFILE will be opened instead.`

Output suffers more than appearance. A project's own ODS RTF templates cannot be written into that folder, so `PROC TEMPLATE` fails and the tables come out in the default style: the window runs your programs but cannot produce your tables. The official `ODS PATH` workaround covers templates and not preferences, and a shortcut per project does work, at the price of one more icon to maintain.

## Install

Needs Windows 10 or 11 (x64), SAS Foundation 9.4 installed and licensed on the same machine (verified with TS1M7), and the WebView2 Runtime. SAS Launcher only starts SAS; it does not bundle or license it. Windows 11 ships the runtime, Windows 10 may need the Evergreen Runtime, and version 125 or newer gives the native overlay scrollbars (older runtimes fall back to the classic ones).

1. Download the latest installer from [Releases](https://github.com/wtwang1998/sas-launcher/releases).
2. The installer installs for the current user into `%LOCALAPPDATA%\SAS Launcher`; no administrator rights are needed.
3. Upgrades and uninstalls reuse that folder.

> [!NOTE]
> The installer is not code-signed, so SmartScreen warns that "Windows protected your PC". That is expected for unsigned builds: choose **More info** → **Run anyway**. Only download it from this repository's Releases page.

Projects, configurations and diagnostics live in `%LOCALAPPDATA%\com.saslauncher.desktop`, independent of where the program was installed. Uninstalling removes the program files only, so your data survives; delete that folder by hand to start from a clean state.

## What it does

**A configuration per project.** Follow the installation default, pick one of the factory NLS configurations (`zh`, `u8`, `en`, … — one per `nls\<code>\sasv9.cfg`, typically 20 or more), or derive a user configuration from either. A user configuration is a three-line thin `sasv9.cfg` (`-CONFIG` pointing at the factory file, an encoding, a locale) with the four SAS settings files it saved, optionally. No factory text is copied, so a SAS upgrade is inherited rather than repaired. The encoding and locale can be changed from a form, or from a dedicated SAS session whose catalogs are saved back.

![The configurations page: a user configuration derived from `es`, above the factory tiles](docs/images/en/overview-configurations.png)

**A private environment per window.** Every launch gets its own writable `-SASUSER` directory. A project carries your interface and environment settings by default (window layout, function keys, menus, Explorer options, library assignments) and takes back whatever the session changed when it exits, whatever the exit code; ODS templates stay opt-in. The projects you use daily can be started in one go, and projects that are already running are skipped.

**Startup code per project.** Point a project at its own autoexec file and SAS runs it on every launch, before any code you type. The file joins the site's autoexec chain, a missing file refuses the launch, and a script can read `&SASLAUNCHER_STARTUP_FILE` instead of guessing where it lives. **Migrate the startup script** rewrites a script that relies on `%sysget(SAS_EXECFILEPATH)`. Details: [the project's startup file](docs/startup-script.md).

**Diagnostics.** Each record keeps the resolution chain (thin cfg → factory cfg → effective encoding, locale and `SASUSER`), the exact argv, the stage that failed and the exit code. The SAS log is captured with `-ALTLOG` as a copy, so the Log window behaves as usual; the latest 20 records are kept by default, and Settings can change the record count and storage limits.

![The diagnostics page: running sessions first, then the exited ones with the stage they reached](docs/images/en/overview-diagnostics.png)

## Settings

Settings apply immediately, without a save button.

| Setting | What it does |
| --- | --- |
| **Theme** | Follow Windows, or force dark or light. Every colour token is one `light-dark()` pair, so the title bar, native selects and scrollbars follow the choice; this needs a current WebView2 runtime. |
| **Palette** | Eight colour ways: teal, indigo, violet, ruby, amber, graphite, paper, high contrast. A palette picks the accent and the paper it sits on; the status colours (ok, warning, error, info) keep their meaning in every palette. |
| **App language** | Simplified Chinese, Traditional Chinese, English, Japanese, Korean, German, French, Spanish, or follow Windows. The installer has its own 23 interface languages and remembers the choice. |
| **SAS executable path** | Shows the detected `sas.exe`; type a path, pick one, or use **Auto-detect** to drop a manual choice and scan again. |
| **Start at login** | Writes the per-user `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` entry, quoted so paths with spaces work. |
| **Start minimized in the tray** | Only the login launch starts hidden. The row appears once **Start at login** is on, and its value survives turning that switch off, so re-enabling restores the old behaviour. |
| **Minimize to the tray on close** | On by default: closing hides the window, and the tray icon offers *show window* and *quit*. Turned off, closing quits, but asks first while SAS sessions still run; launching the app again reveals a hidden window. |
| **Session records** | **Retention limits** on a new installation keep the newest 20 exited records and 256 MB by default; an installation upgraded from an earlier version keeps its 20-record limit with no space limit until you choose one. Whichever limit is reached first applies, and older records are deleted first. **Storage used** splits the space across session logs, SASUSER folders, and manifest and startup files, and clears ended records after confirmation. |

![The settings page: theme, palette and language above the SAS path and the window switches](docs/images/en/overview-settings.png)

## Known limitations

- The SAS **Enhanced Editor** font, colours and key bindings live in the Windows registry (`HKCU`). SAS offers no way to move them, so they cannot be isolated per configuration or saved. This is a SAS limitation, not a missing feature.
- Data from versions before 0.2 is not migrated: the old folder is archived to `_old-<date>` inside the app data directory, and the app starts clean.

## Build from source

Requires the Rust MSVC toolchain (edition 2024), Visual Studio C++ Build Tools, Node.js and the WebView2 Runtime. The repository pins Rust 1.99.1 in `rust-toolchain.toml` and Node 24.22.3 in `.nvmrc`, so `rustup` and `nvm` pick the right versions up on their own.

```powershell
winget install --id Rustlang.Rustup
winget install --id Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"

git clone https://github.com/wtwang1998/sas-launcher.git
cd sas-launcher
npm ci
npm run tauri dev
```

The first Rust build takes 3–10 minutes. Changes under `src/**` hot-reload; changes under `src-tauri/**` rebuild and restart the window.

| Command | Purpose |
| --- | --- |
| `npm run check` | every gate: formatting, lint, clippy, types, both test suites (~12 s) |
| `npm run test` / `npm run test:rust` | frontend (vitest) / backend (cargo test) |
| `npm run build` | type-check, then build the frontend |
| `npm run tauri build` | build the app and the NSIS installer into `src-tauri/target/release/bundle/nsis/` |

Working on the code with an AI agent? Start with [AGENTS.md](AGENTS.md): it carries the invariants a test cannot catch.

## Continuous integration

Every pull request and every push to `main` runs the same gate you run locally, on `windows-latest`, in three parallel jobs: `web` (formatting, lint, types, frontend tests, build), `rust` (cargo fmt, clippy, backend tests and a tracked `Cargo.lock`), and `commitlint`.

Pushing a `v<version>` tag starts the release workflow: it refuses to build unless the tag matches `package.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json`, builds the unsigned installer, and leaves it in a draft release for review.

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[GPL-3.0-or-later](LICENSE).
