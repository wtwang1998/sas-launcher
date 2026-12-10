import { existsSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { checkReleaseNotes, STRUCTURE_SINCE } from './release-notes.mjs'

/** contract: The shape every release note written from 0.7.2 on must keep. */
const good = `安装包 \`SAS-Launcher-0.7.2-x64-Setup.exe\`；已装旧版可在「关于」页直接升级，项目与配置留在原处。

### 亮点

- 「关于」页的版本与更新合成一张卡，打开就知道自己要不要更新。

### 修复

- 卡片上的复选框恢复可点。

### 已知限制

- 预发布版仍需到发布页手动下载。

> [!IMPORTANT]
> 安装包未签名。Windows SmartScreen 会拦截首次运行：只有在信任本次构建时才选「更多信息」→「仍要运行」。

<details>
<summary>内部改动（CI、守卫、重构、文档）</summary>

- 新增发布说明的结构守卫。

</details>

<details>
<summary>English</summary>

Installer: \`SAS-Launcher-0.7.2-x64-Setup.exe\`

### Highlights

- The version and its update state now share one card.

### Fixed

- The checkbox on a card can be clicked again.

> [!IMPORTANT]
> This installer is unsigned. Windows SmartScreen will warn when you run it.

</details>

**Full Changelog**: https://github.com/wtwang1998/sas-launcher/compare/v0.7.1...v0.7.2
`

const version = '0.7.2'

/**
 * contract: Each sample breaks exactly one rule, so a green run says the rule is
 * enforced rather than that the whole file is merely readable.
 */
const broken = [
  {
    name: 'an installer name for another version',
    text: good.replaceAll('0.7.2-x64-Setup.exe', '0.7.1-x64-Setup.exe'),
    problem: 'installer',
  },
  {
    name: 'sections out of order',
    text: good.replace('### 修复', '### 优化').replace('### 亮点', '### 修复'),
    problem: 'order',
  },
  {
    name: 'an empty section',
    text: good.replace('- 卡片上的复选框恢复可点。\n\n', ''),
    problem: 'empty',
  },
  {
    name: 'no user-facing section at all',
    text: good
      .replace('### 亮点\n\n- 「关于」页的版本与更新合成一张卡，打开就知道自己要不要更新。\n\n', '')
      .replace('### 修复\n\n- 卡片上的复选框恢复可点。\n\n', ''),
    problem: 'section',
  },
  {
    name: 'an unknown section heading',
    text: good.replace('### 修复', '### 安装'),
    problem: 'unknown',
  },
  {
    name: 'no unsigned-installer warning',
    text: good.replace(
      '> [!IMPORTANT]\n> 安装包未签名。Windows SmartScreen 会拦截首次运行：只有在信任本次构建时才选「更多信息」→「仍要运行」。\n\n',
      '',
    ),
    problem: 'IMPORTANT',
  },
  {
    name: 'no English half',
    text: good.replace(/<details>\n<summary>English<\/summary>[\s\S]*?<\/details>\n\n/, ''),
    problem: 'English',
  },
  {
    name: 'an English half with no section',
    text: good.replace(
      '### Highlights\n\n- The version and its update state now share one card.\n\n### Fixed\n\n- The checkbox on a card can be clicked again.\n\n',
      '',
    ),
    problem: 'English half has no section',
  },
  {
    name: 'a compare link for the wrong version',
    text: good.replace('...v0.7.2', '...v0.7.1'),
    problem: 'Full Changelog',
  },
  {
    name: 'no compare link',
    text: good.replace(
      '**Full Changelog**: https://github.com/wtwang1998/sas-launcher/compare/v0.7.1...v0.7.2\n',
      '',
    ),
    problem: 'Full Changelog',
  },
  {
    name: 'a commit list',
    text: `${good}\n<details>\n<summary>Commits in this release / 本次发布的提交（1）</summary>\n\n- \`abc1234\` feat(about): merge the card\n</details>\n`,
    problem: 'commit',
  },
  {
    name: 'too long',
    text: good.replace(
      '- 卡片上的复选框恢复可点。',
      Array.from({ length: 181 }, (_, index) => `- 第 ${index} 条改动`).join('\n'),
    ),
    problem: 'long',
  },
]

it('the_notes_that_will_ship_keep_the_shape_the_release_expects', () => {
  expect(checkReleaseNotes(good, { version })).toEqual([])
})

it('each_broken_note_names_its_own_problem', () => {
  for (const { name, text, problem } of broken) {
    const problems = checkReleaseNotes(text, { version })
    expect(
      problems.some((entry) => entry.includes(problem)),
      `${name}: got ${problems}`,
    ).toBe(true)
  }
})

/**
 * contract: The eight-language shape from STRUCTURE_SINCE on: Chinese on top, the
 * other seven languages collapsed, every language carrying its own warning and
 * internal-changes block, all section sets equal to the Chinese one.
 */
const goodEight = `安装包 \`SAS-Launcher-0.10.0-x64-Setup.exe\`；已装旧版可在「关于」页直接升级，项目与配置留在原处。

### 亮点

- 「关于」页的版本与更新合成一张卡。

### 修复

- 卡片上的复选框恢复可点。

### 已知限制

- 预发布版仍需到发布页手动下载。

> [!IMPORTANT]
> 安装包未签名。Windows SmartScreen 会拦截首次运行：只有在信任本次构建时才选「更多信息」→「仍要运行」。

<details>
<summary>内部改动（CI、守卫、重构、文档）</summary>

- 发布说明守卫新增八语模式。

</details>

<details>
<summary>English</summary>

Installer: \`SAS-Launcher-0.10.0-x64-Setup.exe\`

### Highlights

- The version and its update state now share one card.

### Fixed

- The checkbox on the card can be clicked again.

### Known limitations

- Pre-releases still come from the release page by hand.

> [!IMPORTANT]
> This installer is unsigned. Windows SmartScreen will warn when you run it.

<details>
<summary>Internal changes (CI, guards, refactoring, docs)</summary>

- The release-notes guard grew an eight-language mode.

</details>

</details>

<details>
<summary>繁體中文</summary>

### 亮點

- 「關於」頁的版本與更新合成一張卡。

### 修復

- 卡片上的核取方塊恢復可點。

### 已知限制

- 預發布版仍須到發布頁手動下載。

> [!IMPORTANT]
> 安裝檔未簽署。Windows SmartScreen 會攔截首次執行：只有在信任本次建置時才選「更多資訊」→「仍要執行」。

<details>
<summary>內部改動（CI、守衛、重構、文件）</summary>

- 發布說明守衛新增八語模式。

</details>

</details>

<details>
<summary>日本語</summary>

### ハイライト

- About ページでバージョンと更新が1つのカードになりました。

### 修正

- カードのチェックボックスが再びクリックできます。

### 既知の制限

- プレリリースは引き続きリリースページから手動でダウンロードします。

> [!IMPORTANT]
> このインストーラーは未署名です。SmartScreen の警告では、信頼できる場合のみ「詳細情報」→「実行」を選んでください。

<details>
<summary>内部の変更（CI、ガード、リファクタリング、ドキュメント）</summary>

- リリースノートのガードに8言語モードが追加されました。

</details>

</details>

<details>
<summary>한국어</summary>

### 하이라이트

- 정보 페이지에서 버전과 업데이트가 하나의 카드로 합쳐졌습니다.

### 수정

- 카드의 확인란을 다시 클릭할 수 있습니다.

### 알려진 제한

- 프리릴리스는 여전히 릴리스 페이지에서 수동으로 다운로드해야 합니다.

> [!IMPORTANT]
> 이 설치 파일은 서명되지 않았습니다. 신뢰할 수 있는 경우에만 SmartScreen 경고에서 추가 정보를 선택하고 실행하세요.

<details>
<summary>내부 변경 (CI, 가드, 리팩토링, 문서)</summary>

- 릴리스 노트 가드에 8개 언어 모드가 추가되었습니다.

</details>

</details>

<details>
<summary>Deutsch</summary>

### Höhepunkte

- Die Version und ihr Update-Status teilen jetzt eine Karte auf der Info-Seite.

### Behoben

- Das Kontrollkästchen auf der Karte lässt sich wieder anklicken.

### Bekannte Einschränkungen

- Vorabversionen kommen weiterhin von der Release-Seite per Hand.

> [!IMPORTANT]
> Dieses Installationsprogramm ist nicht signiert. Wählen Sie bei der SmartScreen-Warnung nur dann „Weitere Informationen“ und „Trotzdem ausführen“, wenn Sie diesem Build vertrauen.

<details>
<summary>Interne Änderungen (CI, Guards, Refactoring, Doku)</summary>

- Der Guard für Release Notes hat einen Acht-Sprachen-Modus bekommen.

</details>

</details>

<details>
<summary>Español</summary>

### Destacados

- La versión y su estado de actualización comparten ahora una tarjeta en Acerca de.

### Corregido

- La casilla de la tarjeta vuelve a poder pulsarse.

### Limitaciones conocidas

- Las versiones preliminares siguen llegando a mano desde la página de lanzamientos.

> [!IMPORTANT]
> Este instalador no está firmado. Ante el aviso de SmartScreen, elige «Más información» y «Ejecutar de todos modos» solo si confías en esta compilación.

<details>
<summary>Cambios internos (CI, guardas, refactorización, documentación)</summary>

- La guarda de las notas de la versión ganó un modo de ocho idiomas.

</details>

</details>

<details>
<summary>Français</summary>

### Points forts

- La version et son état de mise à jour partagent maintenant une carte dans À propos.

### Corrigé

- La case à cocher de la carte est de nouveau cliquable.

### Limitations connues

- Les préversions continuent d'arriver à la main depuis la page des versions.

> [!IMPORTANT]
> Cet installateur n'est pas signé. Face à l'avertissement SmartScreen, choisissez « Informations supplémentaires » puis « Exécuter quand même » uniquement si vous faites confiance à cette compilation.

<details>
<summary>Changements internes (CI, gardes, refactoring, documentation)</summary>

- La garde des notes de version a gagné un mode huit langues.

</details>

</details>

**Full Changelog**: https://github.com/wtwang1998/sas-launcher/compare/v0.9.0...v0.10.0
`

const eightVersion = '0.10.0'

/**
 * contract: Each eight-language sample breaks exactly one rule of the new mode.
 */
const brokenEight = [
  {
    name: 'a missing language block',
    text:
      goodEight.slice(0, goodEight.indexOf('<details>\n<summary>Français</summary>')) +
      goodEight.slice(goodEight.indexOf('**Full Changelog**')),
    problem: 'Français block is missing',
  },
  {
    name: 'a section dropped in one language only',
    text: goodEight.replace(
      '### 修正\n\n- カードのチェックボックスが再びクリックできます。\n\n',
      '',
    ),
    problem: 'section set differs',
  },
  {
    name: 'a missing unsigned-installer warning in one language',
    text: goodEight.replace(
      '> [!IMPORTANT]\n> 이 설치 파일은 서명되지 않았습니다. 신뢰할 수 있는 경우에만 SmartScreen 경고에서 추가 정보를 선택하고 실행하세요.\n\n',
      '',
    ),
    problem: 'ko',
  },
  {
    name: 'a missing internal-changes block in one language',
    text: goodEight.replace(
      '<summary>Interne Änderungen (CI, Guards, Refactoring, Doku)</summary>',
      '<summary>Sonstiges</summary>',
    ),
    problem: 'internal-changes block is missing',
  },
  {
    name: 'sections out of order in one language',
    text: goodEight
      .replace('### Destacados', '### Corregido')
      .replace(
        '### Corregido\n\n- La casilla de la tarjeta vuelve a poder pulsarse.',
        '### Destacados\n\n- La casilla de la tarjeta vuelve a poder pulsarse.',
      ),
    problem: 'out of order',
  },
  {
    name: 'one language past its line cap',
    text: goodEight.replace(
      "- Les préversions continuent d'arriver à la main depuis la page des versions.",
      Array.from({ length: 125 }, (_, index) => `- Ligne ${index}`).join('\n'),
    ),
    problem: 'too long',
  },
]

it('the_eight_language_note_keeps_the_shape_from_structure_since_on', () => {
  expect(checkReleaseNotes(goodEight, { version: eightVersion })).toEqual([])
})

it('each_broken_eight_language_note_names_its_own_problem', () => {
  for (const { name, text, problem } of brokenEight) {
    const problems = checkReleaseNotes(text, { version: eightVersion })
    expect(
      problems.some((entry) => entry.includes(problem)),
      `${name}: got ${problems}`,
    ).toBe(true)
  }
})

it('the_release_note_of_the_version_in_tauri_conf_passes_when_it_exists', () => {
  const current = JSON.parse(readFileSync('src-tauri/tauri.conf.json', 'utf8')).version
  // History keeps the shape it shipped with; the guard starts at STRUCTURE_SINCE.
  if (current.localeCompare(STRUCTURE_SINCE, undefined, { numeric: true }) < 0) {
    expect(STRUCTURE_SINCE).toMatch(/^\d+\.\d+\.\d+$/)
    return
  }
  const path = `docs/release-notes/v${current}.md`
  if (!existsSync(path)) return
  expect(checkReleaseNotes(readFileSync(path, 'utf8'), { version: current })).toEqual([])
})
