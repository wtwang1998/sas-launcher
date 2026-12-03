// Guards for the two failures a machine can actually hold us to: prose that
// nicknames a control with a glyph the code does not use, and prose whose
// references no longer resolve. Neither rule judges whether a sentence is true;
// that residue belongs to review, which is why the policy asks for reasons and
// pointers instead of restatements.

export const KINDS = ['contract', 'why', 'constraint', 'todo']

const GLYPH = /\p{Extended_Pictographic}|[\u2460-\u24FF]|[\u2600-\u27BF]|\uFE0F|\u20E3/u

// Arrows describe a transform, not an affordance; they stay legal.
const ARROWS = new Set(['→', '←', '↑', '↓', '⇒', '⇐', '⇔', '↔', '⟶', '⟵', '↦'])

const KIND = /^(contract|why|constraint|todo):(\s|$)/
const TITLE = /\b(?:describe|it|test)\(\s*(['"`])([^'"`]*)\1/g
const LUCIDE = /import \{([^}]+)\} from 'lucide-react'/
const PATH = /^(?:[\w.-]+\/)+[\w.-]+\.(?:md|ts|tsx|rs|css|json|toml|nsh)$/
const CLASS = /^\.([a-z][a-z0-9]*(?:-[a-z0-9]+)*)$/
const CUSTOM_PROPERTY = /^--[a-z][\w-]*$/
const IDENTIFIER = /^[A-Z][A-Za-z0-9]*$/

// `.log` in prose is a file, not a rule in the stylesheet.
const EXTENSIONS = new Set(
  'log css md json ts tsx mjs cjs js jsx rs toml nsh bak png svg ico exe lock yml yaml html txt sh bat ps1'.split(
    ' ',
  ),
)

function isGlyph(char) {
  return GLYPH.test(char) && !ARROWS.has(char)
}

function lineAt(source, index) {
  return source.slice(0, index).split('\n').length
}

// Every comment line, with block continuations folded in, plus the test titles
// that read as prose even though they live in a string.
export function commentLines(source) {
  const out = []
  let inBlock = false
  source.split(/\r?\n/).forEach((line, index) => {
    const trimmed = line.trim()
    if (inBlock) {
      const end = trimmed.indexOf('*/')
      out.push({
        line: index + 1,
        text: (end === -1 ? trimmed : trimmed.slice(0, end)).replace(/^\*+\s?/, ''),
      })
      if (end !== -1) inBlock = false
      return
    }
    if (trimmed.startsWith('//')) {
      out.push({ line: index + 1, text: trimmed.slice(2) })
    } else if (trimmed.startsWith('/*')) {
      const end = trimmed.indexOf('*/', 2)
      out.push({ line: index + 1, text: end === -1 ? trimmed.slice(2) : trimmed.slice(2, end) })
      if (end === -1) inBlock = true
    }
  })
  return out
}

export function docComments(source) {
  const lines = source.split(/\r?\n/)
  const blocks = []
  for (let index = 0; index < lines.length; index++) {
    const trimmed = lines[index].trim()
    if (!trimmed.startsWith('/**')) continue
    const content = []
    let cursor = index
    const rest = trimmed.slice(3)
    const sameLine = rest.indexOf('*/')
    if (sameLine !== -1) {
      content.push(rest.slice(0, sameLine))
    } else {
      content.push(rest)
      cursor++
      while (cursor < lines.length) {
        const raw = lines[cursor].trim()
        const end = raw.indexOf('*/')
        content.push((end === -1 ? raw : raw.slice(0, end)).replace(/^\*+\s?/, ''))
        cursor++
        if (end !== -1) break
      }
    }
    const kept = content.map((text) => text.trim()).filter(Boolean)
    blocks.push({ line: index + 1, first: kept[0] ?? '', body: kept.join('\n') })
    index = Math.max(index, cursor - 1)
  }
  return blocks
}

export function hasKind(first) {
  return KIND.test(first)
}

export function strayGlyph(source) {
  const found = []
  const push = (text) => {
    for (const char of text) if (isGlyph(char) && !found.includes(char)) found.push(char)
  }
  for (const comment of commentLines(source)) push(comment.text)
  for (const match of source.matchAll(TITLE)) push(match[2])
  return found
}

export function missingKind(source) {
  return docComments(source).some((block) => !hasKind(block.first))
}

function localIcons(source) {
  const match = source.match(LUCIDE)
  return new Set(match ? match[1].split(',').map((name) => name.trim()) : [])
}

function problemsIn(text, file, resolve, imported) {
  const problems = []
  for (const match of text.matchAll(/`([^`]+)`/g)) {
    const token = match[1].trim()
    if (PATH.test(token) && !resolve.exists(token)) {
      problems.push(`${file}: \`${token}\` does not exist`)
    } else if (CLASS.test(token)) {
      const name = token.slice(1)
      if (!EXTENSIONS.has(name) && !resolve.classes.has(name)) {
        problems.push(`${file}: \`${token}\` is not a rule in style.css`)
      }
    } else if (CUSTOM_PROPERTY.test(token)) {
      if (!resolve.vars.has(token))
        problems.push(`${file}: \`${token}\` is not defined in style.css`)
    } else if (IDENTIFIER.test(token) && resolve.icons.has(token) && !imported.has(token)) {
      problems.push(`${file}: icon \`${token}\` is named but not imported here`)
    }
  }
  const bare = text.replace(/`[^`]*`/g, ' ')
  for (const match of bare.matchAll(/(?<![\w.])\.([a-z][a-z0-9]*(?:-[a-z0-9]+)*)(?![\w-])/g)) {
    if (EXTENSIONS.has(match[1])) continue
    if (!resolve.classes.has(match[1]))
      problems.push(`${file}: .${match[1]} is not a rule in style.css`)
  }
  return problems
}

export function checkFile(file, source, resolve) {
  const findings = []
  const imported = localIcons(source)

  for (const comment of commentLines(source)) {
    for (const char of comment.text) {
      if (isGlyph(char))
        findings.push({ file, line: comment.line, reason: `glyph ${char} names a control` })
    }
    for (const problem of problemsIn(comment.text, file, resolve, imported)) {
      findings.push({ file, line: comment.line, reason: problem })
    }
  }

  for (const match of source.matchAll(TITLE)) {
    for (const char of match[2]) {
      if (isGlyph(char)) {
        findings.push({
          file,
          line: lineAt(source, match.index),
          reason: `glyph ${char} in a test title`,
        })
      }
    }
  }

  for (const block of docComments(source)) {
    if (!hasKind(block.first))
      findings.push({ file, line: block.line, reason: 'doc comment declares no kind' })
  }

  return findings.sort((left, right) => left.line - right.line)
}

// Markdown links are the same class of claim as a backticked path, and the
// cheapest stale one to catch: 26.7% of popular repos point at code elements
// that are already gone.
const LINK = /\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g

export function relativeTargets(markdown) {
  const targets = []
  for (const match of markdown.matchAll(LINK)) {
    const target = match[1]
    if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(target)) continue
    const path = target.split('#')[0].split('?')[0]
    if (path) targets.push(path)
  }
  return targets
}

// The layer boundary: comments and test titles carry the machine-facing
// reason, so they are written in English; the long reasoning lives in
// docs/design/ in Chinese. A Chinese token the sentence quotes as code or in
// quotes is data being pointed at, not prose.
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/u

function stripQuoted(text) {
  return text.replace(/`[^`]*`/g, ' ').replace(/"[^"]*"|'[^']*'/g, ' ')
}

export function chineseProse(source) {
  const found = []
  for (const comment of commentLines(source)) {
    if (CJK.test(stripQuoted(comment.text))) {
      found.push({ line: comment.line, text: comment.text.trim() })
    }
  }
  for (const match of source.matchAll(TITLE)) {
    if (CJK.test(stripQuoted(match[2]))) {
      found.push({ line: lineAt(source, match.index), text: match[2] })
    }
  }
  return found.sort((left, right) => left.line - right.line)
}

export function missingSummary(markdown) {
  const lines = markdown.split(/\r?\n/)
  const heading = lines.findIndex((line) => line.startsWith('# '))
  if (heading === -1) return true
  for (let index = heading + 1; index < lines.length; index++) {
    const line = lines[index].trim()
    if (!line) continue
    return !line.startsWith('> Summary: ')
  }
  return true
}

export function hasCjk(text) {
  return CJK.test(text)
}
