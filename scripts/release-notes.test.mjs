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
