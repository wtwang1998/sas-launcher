<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/design/logo/svg/sas-launcher-horizontal-reverse.svg">
  <img src="docs/design/logo/svg/sas-launcher-horizontal.svg" alt="SAS Launcher" width="380">
</picture>

한 대의 컴퓨터에서 여러 SAS 9.4 프로젝트를 동시에 실행하고, 프로젝트마다 독립된 세션 환경을 제공합니다.

![플랫폼](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011%20x64-0078D4)
![최신 릴리스](https://img.shields.io/github/v/release/wtwang1998/sas-launcher?include_prereleases)
![다운로드 수](https://img.shields.io/github/downloads/wtwang1998/sas-launcher/total)
![라이선스](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)
[![CI](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml/badge.svg)](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml)

[English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-Hant.md) | [日本語](./README.ja.md) | **한국어** | [Deutsch](./README.de.md) | [Français](./README.fr.md) | [Español](./README.es.md)

</div>

## 무엇인가

Windows용 SAS 9.4 실행기입니다. 프로젝트마다 자체 설정이 있고, 실행할 때마다 쓰기 가능한 별도의 `SASUSER` 디렉터리를 만들어 세션이 끝나면 지웁니다. 여러 프로젝트를 동시에 열어도 각자 결과물을 만들 수 있고, 서로의 설정은 건드리지 않습니다.

![프로젝트 페이지: 세 개의 프로젝트와 구성 배지](docs/images/ko/overview-projects.png)

## 왜 만들었나

SAS 자체는 창을 여러 개 열 수 있습니다. 문제는 다중 실행이 아니라 모든 창이 같은 사용자 설정 폴더(`SASUSER`)를 공유한다는 점입니다. 글꼴, 색상, 창 상태, `PROC TEMPLATE`의 기본 템플릿 저장소가 이 폴더 하나에 들어 있고, SAS는 이 폴더의 갱신 접근에 배타를 요구합니다([RSASUSER 시스템 옵션](https://support.sas.com/documentation/cdl/en/hostwin/69955/HTML/default/n0npwfu9o7rvtun1f8f4ztpug83z.htm)).

그래서 두 번째 창은 Work 라이브러리의 복사본으로 물러서고, 모양은 모두 기본값이며 변경은 종료할 때 사라집니다.

> `NOTE: SASUSER.PROFILE을 열 수 없습니다. WORK.PROFILE을 엽니다.`

보고서를 내보낼 때는 더 직접적입니다. 프로젝트 전용 ODS RTF 템플릿을 이 폴더에 쓸 수 없어 `PROC TEMPLATE`가 그 자리에서 오류가 나고, 이후에는 기본 스타일만 쓸 수 있습니다. 그 창에서는 프로그램이 돌아가도 필요한 보고서는 나오지 않습니다. 공식 `ODS PATH`는 템플릿만 다루고 기본 설정은 다루지 않습니다. "프로젝트마다 바로 가기 하나"도 가능하지만 프로젝트가 늘면 아이콘이 잔뜩 쌓입니다.

## 설치

Windows 10 또는 11(x64), 이 컴퓨터에 SAS Foundation 9.4가 설치되어 있고 라이선스가 있어야 하며(TS1M7에서 검증), WebView2 런타임이 필요합니다. SAS Launcher는 SAS를 실행할 뿐, SAS 본체를 포함하지도 라이선스하지도 않습니다. Windows 11은 런타임을 기본 포함하고, Windows 10은 Evergreen Runtime 설치가 필요할 수 있습니다. 네이티브 오버레이 스크롤바에는 125 이상이 필요하고 그 이전 버전은 클래식 스크롤바로 돌아갑니다.

1. [Releases](https://github.com/wtwang1998/sas-launcher/releases)에서 최신 설치 프로그램을 내려받습니다.
2. 설치 프로그램은 현재 사용자에게만 설치하고 `%LOCALAPPDATA%\\SAS Launcher`에 둡니다. 관리자 권한은 필요 없습니다.
3. 업그레이드와 제거도 이 폴더를 사용합니다.

> [!NOTE]
> 설치 프로그램은 코드 서명이 없어 Windows SmartScreen이 "Windows에서 PC를 보호했습니다"를 표시합니다. 이는 서명되지 않은 빌드의 정상 동작입니다. **추가 정보** → **그래도 실행**을 선택하세요. 내려받기는 이 저장소의 Releases 페이지에서만 하세요.

프로젝트, 구성, 진단 기록은 `%LOCALAPPDATA%\\com.saslauncher.desktop`에 저장되며 프로그램 설치 위치와 무관합니다. 제거는 프로그램 파일만 지우고 데이터는 남깁니다. 깨끗한 상태에서 시작하려면 그 폴더를 직접 삭제하세요.

## 기능

**프로젝트마다 하나의 구성.** 설치된 기본 구성을 따르거나, 출하 시 NLS 구성(`zh`, `u8`, `en` 등, `nls\<code>\sasv9.cfg`마다 하나, 보통 20개 이상) 중 하나를 고르거나, 그중 하나에서 사용자 구성을 파생합니다. 사용자 구성은 3줄짜리 얇은 `sasv9.cfg`로, `-CONFIG`가 출하 시 구성 파일을 가리키고 인코딩과 로캘을 더한 것입니다. 저장해 둔 SAS 설정 파일 4개를 붙일 수도 있습니다. 출하 시 파일 내용은 복사되지 않으므로 SAS 업그레이드는 자동으로 상속되고 하나씩 손볼 필요가 없습니다. 인코딩과 로캘은 폼에서 바꿀 수 있고, 전용 SAS 세션을 열어 조정한 뒤 종료할 때 catalog를 구성에 저장할 수도 있습니다.

![구성 관리 페이지: `es`에서 파생한 사용자 구성과 그 아래의 출하 시 구성](docs/images/ko/overview-configurations.png)

**창마다 하나의 환경.** 실행할 때마다 독립적이고 쓰기 가능한 `-SASUSER` 폴더를 주고 세션이 끝나면 삭제합니다. 프로젝트는 기본적으로 인터페이스 설정과 환경 설정(창 배치, 기능 키, 메뉴, Explorer 옵션, 라이브러리 할당)을 가져가고, 종료 코드와 관계없이 세션 중의 변경을 되돌려 받습니다. ODS 템플릿은 직접 선택해야 합니다. 자주 쓰는 프로젝트는 한꺼번에 실행할 수 있고, 이미 실행 중인 것은 자동으로 건너뜁니다.

**프로젝트 전용 시작 코드.** 프로젝트에 자체 autoexec 파일을 지정하면 SAS가 실행할 때마다 입력을 받기 전에 그것을 먼저 실행합니다. 파일은 사이트 autoexec 체인에 붙고, 파일이 없으면 실행을 거부합니다. 스크립트는 경로를 추측하지 않고 `&SASLAUNCHER_STARTUP_FILE`을 읽을 수 있습니다. `%sysget(SAS_EXECFILEPATH)`에 기대는 스크립트는 "시작 파일 마이그레이션"으로 고칠 수 있습니다. 자세한 내용은 [프로젝트 시작 파일](docs/startup-script.md)을 참고하세요.

**진단.** 각 기록은 해석 체인(얇은 cfg → 출하 시 cfg → 실제 적용된 인코딩, 로캘, `SASUSER`), 실제 시작 인수, 실패한 단계와 종료 코드를 보관합니다. SAS 로그는 `-ALTLOG`로 복사본을 수집하므로 Log 창은 그대로 쓸 수 있고, 기본으로 최근 20개를 보관하며 설정에서 개수와 공간 한도를 바꿀 수 있습니다.

![세션 진단 페이지: 실행 중인 세션이 먼저, 종료된 것은 도달한 단계와 함께 표시](docs/images/ko/overview-diagnostics.png)

## 설정

설정은 즉시 적용되고 저장 버튼은 없습니다.

| 설정 | 기능 |
| --- | --- |
| **테마** | 시스템을 따르거나 어둡게/밝게 강제합니다. 색 값마다 `light-dark()` 한 쌍이며 제목 표시줄, 네이티브 드롭다운, 스크롤바가 함께 따라갑니다. 비교적 최신 WebView2 런타임이 필요합니다. |
| **색상 팔레트** | 8가지: 청록, 인디고, 바이올렛, 루비, 앰버, 그래파이트, 페이퍼, 고대비. 팔레트가 바꾸는 것은 강조색과 그 색이 놓이는 종이뿐이며, 상태색(성공·경고·오류·정보)은 어떤 팔레트에서도 의미를 유지합니다. |
| **앱 언어** | 简体中文, 繁體中文, English, 日本語, 한국어, Deutsch, Français, Español 중 선택하거나 시스템을 따릅니다. 설치 프로그램에는 별도로 23개 UI 언어가 있고 선택을 기억합니다. |
| **SAS 프로그램 경로** | 감지된 `sas.exe`를 표시합니다. 직접 입력, 찾아보기, "자동 감지"로 수동 지정을 포기하고 다시 검색할 수 있습니다. |
| **로그인 시 자동 실행** | 현재 사용자의 `HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run`에 기록하며 경로에 공백이 있어도 정상 실행됩니다. |
| **시작 시 트레이로 최소화** | 로그인 자동 실행 때만 조용히 시작합니다. "로그인 시 자동 실행"을 켜야 이 행이 나타나고, 자동 실행을 꺼도 값은 유지되며 다시 켜면 원래 동작으로 돌아옵니다. |
| **닫을 때 트레이로 최소화** | 기본으로 켜져 있습니다. 창을 닫으면 숨기기만 하고 트레이 아이콘에 "창 표시"와 "종료"가 있습니다. 끄면 닫을 때 종료되지만 SAS 세션이 돌고 있으면 먼저 확인합니다. 프로그램을 다시 실행하면 숨겨진 창이 되돌아옵니다. |
| **세션 기록** | **보존 한도**는 새 설치에서 기본으로 종료된 기록 20개와 256 MB를 보존하며, 이전 버전에서 업그레이드한 설정은 20개 한도만 유지하고 공간 한도는 선택할 때까지 무제한입니다. 두 한도를 모두 설정하면 먼저 도달한 한도가 적용되고 오래된 순서로 삭제됩니다. **세션 사용 공간**은 로그, SASUSER 폴더, 매니페스트 및 시작 파일의 사용량을 보여 주고 확인 후 종료된 기록을 지울 수 있습니다. |

![설정 페이지: 테마, 배색, 언어 아래에 SAS 경로와 창 스위치](docs/images/ko/overview-settings.png)

## 알려진 제한

- SAS **확장 편집기**의 글꼴, 색상, 키 할당은 Windows 레지스트리(`HKCU`)에 저장됩니다. SAS가 그 위치를 바꾸는 옵션을 제공하지 않으므로 이 부분은 구성별로 분리하거나 저장할 수 없습니다. 이는 SAS의 제한이며 기능 부족이 아닙니다.
- 0.2 이전 버전의 데이터는 마이그레이션하지 않습니다. 이전 폴더는 앱 데이터 폴더 안의 `_old-<날짜>`로 보관되고 앱은 깨끗한 상태에서 시작합니다.

## 소스에서 빌드

Rust MSVC 도구 체인(edition 2024), Visual Studio C++ Build Tools, Node.js, WebView2 런타임이 필요합니다. 저장소는 `rust-toolchain.toml`로 Rust 1.99.1을, `.nvmrc`로 Node 24.22.3을 고정하며 `rustup`과 `nvm`이 자동으로 선택합니다.

```powershell
winget install --id Rustlang.Rustup
winget install --id Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"

git clone https://github.com/wtwang1998/sas-launcher.git
cd sas-launcher
npm ci
npm run tauri dev
```

Rust 의존성의 첫 빌드는 약 3~10분 걸립니다. `src/**` 변경은 핫 리로드, `src-tauri/**` 변경은 다시 컴파일하고 창을 재시작합니다.

| 명령 | 용도 |
| --- | --- |
| `npm run check` | 모든 게이트: 포맷, lint, clippy, 타입, 두 테스트 묶음(약 12초) |
| `npm run test` / `npm run test:rust` | 프런트엔드(vitest) / 백엔드(cargo test) |
| `npm run build` | 타입 검사 후 프런트엔드 빌드 |
| `npm run tauri build` | 앱을 컴파일하고 NSIS 설치 프로그램을 `src-tauri/target/release/bundle/nsis/`에 출력 |

AI 에이전트와 함께 개발하나요. 먼저 [AGENTS.md](AGENTS.md)를 읽으세요. 테스트로 지킬 수 없는 불변 조건이 적혀 있습니다.

## 지속적 통합

모든 pull request와 `main`으로의 push마다 `windows-latest`에서 로컬과 같은 게이트를 세 개의 병렬 job으로 실행합니다. `web`(포맷, lint, 타입, 프런트엔드 테스트, 빌드), `rust`(cargo fmt, clippy, 백엔드 테스트, `Cargo.lock`과 매니페스트 일치), `commitlint`입니다.

`v<version>` 태그를 push하면 릴리스가 시작됩니다. 태그와 `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json` 세 곳의 버전이 다르면 빌드를 거부합니다. 통과하면 서명되지 않은 설치 프로그램을 빌드해 draft release에 두고 사람의 검토를 기다립니다.

기여를 환영합니다. [CONTRIBUTING.md](CONTRIBUTING.md)를 보세요.

## 라이선스

[GPL-3.0-or-later](LICENSE)로 배포합니다.
