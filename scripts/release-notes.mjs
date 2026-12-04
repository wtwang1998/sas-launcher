/**
 * contract: The release note shape every version from STRUCTURE_SINCE on keeps, as one
 * pure check. The release workflow uploads docs/release-notes/v<version>.md verbatim, so
 * this is the only place that can tell a note that reads well from one that lost a part.
 */
export const STRUCTURE_SINCE = '0.7.2'

/** contract: Sections a reader scans, in the order they appear. */
const SECTION_ORDER = ['亮点', '新增', '优化', '修复', '已知限制']
/** contract: At least one of these has to carry what changed. */
const CHANGE_SECTIONS = ['亮点', '新增', '优化', '修复']
/** contract: Beyond this the note stops being a summary and becomes a log. */
const MAX_LINES = 180

const escapeVersion = (version) => version.replaceAll('.', '\\.')

/**
 * contract: Everything from the start of the note up to the English half belongs to the
 * Chinese reader, including the collapsed internal-changes block.
 */
function splitHalves(lines) {
  const english = lines.findIndex((line) => line.trim() === '<summary>English</summary>')
  if (english === -1) return { chinese: lines, english: null }
  const end = lines.findIndex((line, index) => index > english && line.trim() === '</details>')
  return {
    chinese: lines.slice(0, english - 1),
    english: end === -1 ? lines.slice(english + 1) : lines.slice(english + 1, end),
  }
}

/** contract: The `###` headings of one half, with the lines that follow each. */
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

/**
 * contract: One problem per broken rule, as a sentence naming the rule. An empty list
 * means the note can ship.
 */
export function checkReleaseNotes(text, { version }) {
  const problems = []
  const lines = text.replaceAll('\r\n', '\n').split('\n')
  const { chinese, english } = splitHalves(lines)

  const installer = `SAS-Launcher-${version}-x64-Setup.exe`
  if (!chinese.some((line) => line.includes(installer))) {
    problems.push(`the installer name for v${version} is missing`)
  }

  const found = sections(chinese)
  let previous = -1
  for (const { title, body } of found) {
    const rank = SECTION_ORDER.indexOf(title)
    if (rank === -1) {
      problems.push(`the section «${title}» is unknown`)
      continue
    }
    if (rank < previous) problems.push(`the section «${title}» comes out of order`)
    previous = rank
    if (!hasContent(body)) problems.push(`the section «${title}» is empty`)
  }
  if (!found.some(({ title }) => CHANGE_SECTIONS.includes(title))) {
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

  const compare = new RegExp(`compare/v[0-9.]+...v${escapeVersion(version)}$`)
  if (!lines.some((line) => line.startsWith('**Full Changelog**:') && compare.test(line))) {
    problems.push(`the Full Changelog line for v${version} is missing`)
  }

  if (
    lines.some((line) => /^-\s+`[0-9a-f]{7,40}`\s/.test(line) || line.includes('<summary>Commits'))
  ) {
    problems.push('the notes carry a commit list')
  }

  if (lines.length > MAX_LINES) {
    problems.push(`the notes are too long: ${lines.length} lines, over ${MAX_LINES}`)
  }

  return problems
}
