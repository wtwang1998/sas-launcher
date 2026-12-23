<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/design/logo/svg/sas-launcher-horizontal-reverse.svg">
  <img src="docs/design/logo/svg/sas-launcher-horizontal.svg" alt="SAS Launcher" width="380">
</picture>

同じマシン上で複数の SAS 9.4 プロジェクトを並行して実行し、プロジェクトごとに独立したセッション環境を持たせます。

![プラットフォーム](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011%20x64-0078D4)
![最新リリース](https://img.shields.io/github/v/release/wtwang1998/sas-launcher?include_prereleases)
![ダウンロード数](https://img.shields.io/github/downloads/wtwang1998/sas-launcher/total)
![ライセンス](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)
[![CI](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml/badge.svg)](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml)

[English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-Hant.md) | **日本語** | [한국어](./README.ko.md) | [Deutsch](./README.de.md) | [Français](./README.fr.md) | [Español](./README.es.md)

</div>

## これは何か

Windows 向けの SAS 9.4 ランチャーです。プロジェクトごとに設定を持ち、起動のたびに独立して書き込み可能な `SASUSER` ディレクトリを作り、セッションが終わると削除します。複数のプロジェクトを同時に開いても、それぞれが自分の表を出せて、互いの設定には触れません。

![プロジェクトページ: 3 つのプロジェクトと構成チップ](docs/images/ja/overview-projects.png)

## なぜ作ったか

SAS 自体は複数ウィンドウを開けます。問題は多重起動ではなく、すべてのウィンドウが同じユーザー設定フォルダー（`SASUSER`）を共有することです。フォント、色、ウィンドウ状態、`PROC TEMPLATE` の既定テンプレートストアがこの 1 つのフォルダーに入っており、SAS はその更新アクセスに排他を要求します（[RSASUSER システムオプション](https://support.sas.com/documentation/cdl/en/hostwin/69955/HTML/default/n0npwfu9o7rvtun1f8f4ztpug83z.htm)）。

そのため 2 つ目のウィンドウは Work ライブラリ内のコピーにフォールバックし、見た目は既定のまま、変更は終了時に失われます。

> `NOTE: SASUSER.PROFILE を開けません。WORK.PROFILE を開きます。`

レポート出力ではもっと直接的です。プロジェクト固有の ODS RTF テンプレートがこのフォルダーに書き込めず、`PROC TEMPLATE` がその場でエラーになり、以後は既定スタイルしか使えません。そのウィンドウではプログラムは動いても、必要なレポートは出せません。公式の `ODS PATH` はテンプレートだけを扱い、環境設定は扱いません。「プロジェクトごとにショートカットを 1 つ」という手もありますが、プロジェクトが増えるとアイコンだらけになります。

## インストール

Windows 10 または 11（x64）、本マシンに SAS Foundation 9.4 がインストールされライセンスされていること（TS1M7 で検証済み）、そして WebView2 ランタイム。SAS Launcher は SAS を起動するだけで、SAS 本体の同梱もライセンスもしません。Windows 11 はランタイムを同梱し、Windows 10 では Evergreen Runtime のインストールが必要な場合があります。ネイティブのオーバーレイスクロールバーには 125 以降が必要で、それ以前はクラシックなスクロールバーに戻ります。

1. [Releases](https://github.com/wtwang1998/sas-launcher/releases) から最新のインストーラーをダウンロードします。
2. インストーラーは現在のユーザーにだけインストールし、`%LOCALAPPDATA%\\SAS Launcher` に置きます。管理者権限は不要です。
3. アップグレードとアンインストールもこのフォルダーを使います。

> [!NOTE]
> インストーラーはコード署名されていないため、Windows SmartScreen が「Windows によって PC が保護されました」と表示します。これは未署名ビルドでは正常な動作です。**詳細情報** → **実行** を選んでください。ダウンロードは本リポジトリの Releases ページからのみ行ってください。

プロジェクト、構成、診断記録は `%LOCALAPPDATA%\\com.saslauncher.desktop` に保存され、プログラムのインストール先とは無関係です。アンインストールはプログラムファイルだけを削除し、データは残ります。まっさらな状態から始めたい場合は、そのフォルダーを手動で削除してください。

## 機能

**プロジェクトごとに 1 つの構成。** インストール済みの既定構成に従うか、出荷時の NLS 構成（`zh`、`u8`、`en` など、`nls\<code>\sasv9.cfg` ごとに 1 件、通常 20 件以上）から選ぶか、そのいずれかからユーザー構成を派生させます。ユーザー構成は 3 行の薄い `sasv9.cfg` で、`-CONFIG` が出荷時の構成ファイルを指し、エンコーディングとロケールを加えたもの。保存した 4 つの SAS 設定ファイルを添付することもできます。出荷時のファイル内容はコピーされないため、SAS のアップグレードは自動的に継承され、個別に手直しする必要はありません。エンコーディングとロケールはフォームで変更でき、専用の SAS セッションで調整して終了時に catalog を保存することもできます。

![構成管理ページ: `es` から派生したユーザー構成と、その下の出荷時構成](docs/images/ja/overview-configurations.png)

**ウィンドウごとに 1 つの環境。** 起動ごとに独立した書き込み可能な `-SASUSER` フォルダーを用意します。プロジェクトは既定でインターフェース設定と環境設定（ウィンドウ配置、ファンクションキー、メニュー、Explorer オプション、ライブラリ割り当て）を持ち帰り、終了コードに関係なくセッション中の変更を回収します。ODS テンプレートは手動で選択する必要があります。よく使うプロジェクトはまとめて起動でき、すでに実行中のものは自動的にスキップされます。

**プロジェクト固有の起動コード。** プロジェクトに専用の autoexec ファイルを指定すると、SAS は起動のたびに入力を受け付ける前にそれを実行します。ファイルはサイトの autoexec チェーンに載り、ファイルがなければ起動を拒否します。スクリプトはパスを推測せず `&SASLAUNCHER_STARTUP_FILE` を読めます。`%sysget(SAS_EXECFILEPATH)` に頼っているスクリプトは「スタートアップファイルを移行」で書き換えられます。詳細は[プロジェクトのスタートアップファイル](docs/startup-script.md)を参照してください。

**診断。** 各レコードは解決チェーン（薄い cfg → 出荷時 cfg → 実際に効いているエンコーディング、ロケール、`SASUSER`）、実際の起動引数、失敗した段階、終了コードを保持します。SAS ログは `-ALTLOG` でコピーとして取得するため Log ウィンドウはそのまま使え、既定では最新 20 件を保持し、設定で件数と容量上限を変更できます。

![セッション診断ページ: 実行中のセッションが先、終了したものは到達した段階とともに並ぶ](docs/images/ja/overview-diagnostics.png)

## 設定

設定はすぐに反映され、保存ボタンはありません。

| 設定 | 内容 |
| --- | --- |
| **テーマ** | システムに従う、またはダーク/ライトを強制。各色値は `light-dark()` のペアで、タイトルバー、ネイティブのドロップダウン、スクロールバーも一緒に切り替わります。比較的新しい WebView2 ランタイムが必要です。 |
| **配色** | 8 色：ティール、インディゴ、バイオレット、ルビー、アンバー、グラファイト、ペーパー、ハイコントラスト。配色が変えるのはアクセント色と、それが載る紙の色だけ。ステータス色（成功・警告・エラー・情報）はどの配色でも意味を保ちます。 |
| **アプリの言語** | 简体中文、繁體中文、English、日本語、한국어、Deutsch、Français、Español、またはシステムに従う。インストーラーには別に 23 の UI 言語があり、選択内容を記憶します。 |
| **SAS プログラムのパス** | 検出された `sas.exe` を表示します。手入力、参照、「自動検出」で手動指定をやめて再スキャンできます。 |
| **サインイン時に自動起動** | 現在のユーザーの `HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run` に書き込みます。パスにスペースがあっても正しく起動します。 |
| **起動時にタスクトレイへ最小化** | サインイン時の自動起動のときだけ静かに起動します。「サインイン時に自動起動」を有効にするとこの行が現れ、自動起動を切っても値は保持され、再度有効にすると元の動作に戻ります。 |
| **閉じるときにタスクトレイへ最小化** | 既定で有効です。ウィンドウを閉じると隠れるだけで、トレイアイコンに「ウィンドウを表示」と「終了」があります。無効にすると閉じた時点で終了しますが、SAS セッションが動いている場合は先に確認します。プログラムを再度起動すると、隠れていたウィンドウが呼び戻されます。 |
| **セッション記録** | **保持上限**は新規インストールでは既定で終了済み 20 件と 256 MB を保持し、旧バージョンからアップグレードした設定は 20 件の上限のみを引き継いで容量上限は選択するまで無制限です。両方を設定した場合は先に達した上限が適用され、古い順に削除されます。**セッションの使用容量**はログ、SASUSER フォルダー、マニフェストと起動ファイルの内訳を表示し、確認後に終了済み記録を消去できます。 |

![設定ページ: テーマ、配色、言語の下に SAS のパスとウィンドウのスイッチ](docs/images/ja/overview-settings.png)

## 既知の制限

- SAS **拡張エディター**のフォント、色、キー割り当ては Windows レジストリ（`HKCU`）に保存されます。SAS はその場所を変えるオプションを提供していないため、この部分は構成ごとに分離も保存もできません。これは SAS 側の制限であり、機能不足ではありません。
- 0.2 より前のバージョンのデータは移行しません。古いフォルダーはアプリのデータフォルダー内の `_old-<日付>` にアーカイブされ、アプリはまっさらな状態から始まります。

## ソースからビルド

Rust の MSVC ツールチェーン（edition 2024）、Visual Studio C++ Build Tools、Node.js、WebView2 ランタイムが必要です。リポジトリは `rust-toolchain.toml` で Rust 1.99.1 を、`.nvmrc` で Node 24.22.3 を固定しており、`rustup` と `nvm` が自動的に選択します。

```powershell
winget install --id Rustlang.Rustup
winget install --id Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"

git clone https://github.com/wtwang1998/sas-launcher.git
cd sas-launcher
npm ci
npm run tauri dev
```

Rust 依存の初回ビルドは約 3〜10 分です。`src/**` の変更はホットリロード、`src-tauri/**` の変更は再ビルドとウィンドウの再起動になります。

| コマンド | 用途 |
| --- | --- |
| `npm run check` | すべてのゲート: 整形、lint、clippy、型、2 種類のテスト（約 12 秒） |
| `npm run test` / `npm run test:rust` | フロントエンド（vitest）/ バックエンド（cargo test） |
| `npm run build` | 型チェックの後にフロントエンドをビルド |
| `npm run tauri build` | アプリをコンパイルし、NSIS インストーラーを `src-tauri/target/release/bundle/nsis/` に出力 |

AI エージェントと一緒に開発しますか。まず [AGENTS.md](AGENTS.md) を読んでください。テストでは守りきれない不変条件が書かれています。

## 継続的インテグレーション

pull request ごと、`main` への push ごとに、`windows-latest` 上でローカルと同じゲートを 3 つの並列ジョブで実行します。`web`（整形、lint、型、フロントエンドテスト、ビルド）、`rust`（cargo fmt、clippy、バックエンドテスト、`Cargo.lock` とマニフェストの一致）、`commitlint` です。

`v<version>` タグを push するとリリースが始まります。タグと `package.json`、`src-tauri/Cargo.toml`、`src-tauri/tauri.conf.json` の 3 か所のバージョンが一致しない場合はビルドを拒否します。通過すると未署名インストーラーをビルドし、draft release に置いて人の確認を待ちます。

コントリビューションを歓迎します。[CONTRIBUTING.md](CONTRIBUTING.md) をご覧ください。

## ライセンス

[GPL-3.0-or-later](LICENSE) で公開しています。
