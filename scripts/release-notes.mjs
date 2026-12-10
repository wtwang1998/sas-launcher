/**
 * contract: The release note shape every version from STRUCTURE_SINCE on keeps, as one
 * pure check. The release workflow uploads docs/release-notes/v<version>.md verbatim, so
 * this is the only place that can tell a note that reads well from one that lost a part.
 *
 * Two shapes coexist: below STRUCTURE_SINCE the bilingual note (Chinese on top, English
 * collapsed) keeps its original rules; from STRUCTURE_SINCE on, every language carries
 * the full shape. The constant names the first eight-language release: when that release
 * is cut, confirm it still names the tag being shipped.
 */
export const STRUCTURE_SINCE = '0.10.0'

/** contract: Sections a reader scans, in the order they appear, per language. */
const SECTION_TITLES = {
  'zh-Hans': ['亮点', '新增', '优化', '修复', '已知限制'],
  en: ['Highlights', 'Added', 'Improved', 'Fixed', 'Known limitations'],
  'zh-Hant': ['亮點', '新增', '優化', '修復', '已知限制'],
  ja: ['ハイライト', '追加', '改善', '修正', '既知の制限'],
  ko: ['하이라이트', '추가', '개선', '수정', '알려진 제한'],
  de: ['Höhepunkte', 'Neu', 'Verbessert', 'Behoben', 'Bekannte Einschränkungen'],
  es: ['Destacados', 'Agregado', 'Mejorado', 'Corregido', 'Limitaciones conocidas'],
  fr: ['Points forts', 'Ajout', 'Amélioré', 'Corrigé', 'Limitations connues'],
}

/** contract: At least one of the first four sections has to carry what changed. */
const CHANGE_RANKS = [0, 1, 2, 3]

/** contract: Beyond this the bilingual note stops being a summary and becomes a log. */
const LEGACY_MAX_LINES = 180
/** contract: Per-language sanity caps in eight-language mode; the total only catches runaway files. */
const LANGUAGE_MAX_LINES = 120
const TOTAL_MAX_LINES = 1200

const INTERNAL_ZH = '内部改动（CI、守卫、重构、文档）'

/** contract: The collapsed blocks after the Chinese top, in file order. */
const LANGUAGE_BLOCKS = [
  {
    language: 'en',
    summary: 'English',
    internal: 'Internal changes (CI, guards, refactoring, docs)',
  },
  { language: 'zh-Hant', summary: '繁體中文', internal: '內部改動（CI、守衛、重構、文件）' },
  {
    language: 'ja',
    summary: '日本語',
    internal: '内部の変更（CI、ガード、リファクタリング、ドキュメント）',
  },
  { language: 'ko', summary: '한국어', internal: '내부 변경 (CI, 가드, 리팩토링, 문서)' },
  {
    language: 'de',
    summary: 'Deutsch',
    internal: 'Interne Änderungen (CI, Guards, Refactoring, Doku)',
  },
  {
    language: 'es',
    summary: 'Español',
    internal: 'Cambios internos (CI, guardas, refactorización, documentación)',
  },
  {
    language: 'fr',
    summary: 'Français',
    internal: 'Changements internes (CI, gardes, refactoring, documentation)',
  },
]

const escapeVersion = (version) => version.replaceAll('.', '\\.')

/** contract: Everything from the start of the note up to the English half belongs to the
 * Chinese reader, including the collapsed internal-changes block. */
function splitHalves(lines) {
  const english = lines.findIndex((line) => line.trim() === '<summary>English</summary>')
  if (english === -1) return { chinese: lines, english: null }
  const end = lines.findIndex((line, index) => index > english && line.trim() === '</details>')
  return {
    chinese: lines.slice(0, english - 1),
    english: end === -1 ? lines.slice(english + 1) : lines.slice(english + 1, end),
  }
}

/** contract: The `###` headings of one block, with the lines that follow each. */
function sections(lines) {
  const found = []
  for (const line of lines) {
    const heading = /^###\s+(.+?)\s*$/.exec(line)
    if (heading) found.push({ title: heading[1], body: [] })
    else if (found.length > 0) found[found.length - 1].body.push(line)
  }
  return found
}

const hasContent = (body) => body.some((line) => line.trim() !== '')

/** contract: The compare link naming this version, as the last line of the file. */
function checkCompareLine(lines, version, problems) {
  const compare = new RegExp(`compare/v[0-9.]+...v${escapeVersion(version)}$`)
  if (!lines.some((line) => line.startsWith('**Full Changelog**:') && compare.test(line))) {
    problems.push(`the Full Changelog line for v${version} is missing`)
  }
}

/** contract: No commit list anywhere — the compare link is the way back. */
function checkNoCommitList(lines, problems) {
  if (
    lines.some((line) => /^\-\s+`[0-9a-f]{7,40}`\s/.test(line) || line.includes('<summary>Commits'))
  ) {
    problems.push('the notes carry a commit list')
  }
}

/** contract: The bilingual rules every version below STRUCTURE_SINCE shipped with. */
function checkLegacy(lines, version, problems) {
  const { chinese, english } = splitHalves(lines)

  const installer = `SAS-Launcher-${version}-x64-Setup.exe`
  if (!chinese.some((line) => line.includes(installer))) {
    problems.push(`the installer name for v${version} is missing`)
  }

  const titles = SECTION_TITLES['zh-Hans']
  const found = sections(chinese)
  let previous = -1
  for (const { title, body } of found) {
    const rank = titles.indexOf(title)
    if (rank === -1) {
      problems.push(`the section «${title}» is unknown`)
      continue
    }
    if (rank < previous) problems.push(`the section «${title}» comes out of order`)
    previous = rank
    if (!hasContent(body)) problems.push(`the section «${title}» is empty`)
  }
  if (!found.some(({ title }) => CHANGE_RANKS.includes(titles.indexOf(title)))) {
    problems.push('no user-facing section (亮点/新增/优化/修复) is present')
  }

  if (!chinese.some((line) => line.trim().startsWith('> [!IMPORTANT]'))) {
    problems.push('the unsigned-installer [!IMPORTANT] note is missing')
  }

  if (english === null) {
    problems.push('the English half is missing')
  } else if (!english.some((line) => /^###\s+/.test(line))) {
    problems.push('the English half has no section')
  }

  checkCompareLine(lines, version, problems)
  checkNoCommitList(lines, problems)

  if (lines.length > LEGACY_MAX_LINES) {
    problems.push(`the notes are too long: ${lines.length} lines, over ${LEGACY_MAX_LINES}`)
  }
}

/** contract: One language block in eight-language mode. Returns the section ranks present. */
function checkLanguageBlock(blockLines, language, internal, problems) {
  const titles = SECTION_TITLES[language]
  const ranks = []
  let previous = -1
  for (const { title, body } of sections(blockLines)) {
    const rank = titles.indexOf(title)
    if (rank === -1) {
      problems.push(`the ${language} section «${title}» is unknown`)
      continue
    }
    if (rank < previous) problems.push(`the ${language} section «${title}» comes out of order`)
    previous = rank
    ranks.push(rank)
    if (!hasContent(body)) problems.push(`the ${language} section «${title}» is empty`)
  }
  if (!ranks.some((rank) => CHANGE_RANKS.includes(rank))) {
    problems.push(`the ${language} block has no user-facing section`)
  }
  if (!blockLines.some((line) => line.trim().startsWith('> [!IMPORTANT]'))) {
    problems.push(`the ${language} [!IMPORTANT] note is missing`)
  }
  if (!blockLines.some((line) => line.trim() === `<summary>${internal}</summary>`)) {
    problems.push(`the ${language} internal-changes block is missing`)
  }
  return [...new Set(ranks)].sort((a, b) => a - b)
}

/** contract: The eight-language rules from STRUCTURE_SINCE on. */
function checkEightLanguage(lines, version, problems) {
  const compareAt = lines.findIndex((line) => line.trim().startsWith('**Full Changelog**:'))
  const endAll = compareAt === -1 ? lines.length : compareAt

  const found = []
  for (const block of LANGUAGE_BLOCKS) {
    const summaryAt = lines.findIndex(
      (line) => line.trim() === `<summary>${block.summary}</summary>`,
    )
    if (summaryAt === -1) {
      problems.push(`the ${block.summary} block is missing`)
      continue
    }
    const start =
      summaryAt > 0 && lines[summaryAt - 1].trim() === '<details>' ? summaryAt - 1 : summaryAt
    found.push({ ...block, start })
  }
  found.sort((a, b) => a.start - b.start)

  const segments = []
  const chineseEnd = found.length > 0 ? found[0].start : endAll
  segments.push({ language: 'zh-Hans', internal: INTERNAL_ZH, lines: lines.slice(0, chineseEnd) })
  for (let index = 0; index < found.length; index += 1) {
    const end = index + 1 < found.length ? found[index + 1].start : endAll
    segments.push({
      language: found[index].language,
      internal: found[index].internal,
      lines: lines.slice(found[index].start, end),
    })
  }

  const installer = `SAS-Launcher-${version}-x64-Setup.exe`
  if (!segments[0].lines.some((line) => line.includes(installer))) {
    problems.push(`the installer name for v${version} is missing`)
  }

  let chineseRanks = []
  for (const segment of segments) {
    const ranks = checkLanguageBlock(segment.lines, segment.language, segment.internal, problems)
    if (segment.language === 'zh-Hans') {
      chineseRanks = ranks
    } else if (ranks.join() !== chineseRanks.join()) {
      problems.push(`the ${segment.language} section set differs from the Chinese one`)
    }
    if (segment.lines.length > LANGUAGE_MAX_LINES) {
      problems.push(
        `the ${segment.language} block is too long: ${segment.lines.length} lines, over ${LANGUAGE_MAX_LINES}`,
      )
    }
  }

  checkCompareLine(lines, version, problems)
  checkNoCommitList(lines, problems)

  if (lines.length > TOTAL_MAX_LINES) {
    problems.push(`the notes are too long: ${lines.length} lines, over ${TOTAL_MAX_LINES}`)
  }
}

/**
 * contract: One problem per broken rule, as a sentence naming the rule. An empty list
 * means the note can ship.
 */
export function checkReleaseNotes(text, { version }) {
  const problems = []
  const lines = text.replaceAll('\r\n', '\n').split('\n')
  const eightLanguage = version.localeCompare(STRUCTURE_SINCE, undefined, { numeric: true }) >= 0
  if (eightLanguage) checkEightLanguage(lines, version, problems)
  else checkLegacy(lines, version, problems)
  return problems
}
