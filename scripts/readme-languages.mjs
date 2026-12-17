import { existsSync } from 'node:fs'

const LANGUAGES = [
  { tag: 'en', file: 'README.md', label: 'English' },
  { tag: 'zh-Hans', file: 'README.zh-CN.md', label: '简体中文' },
  { tag: 'zh-Hant', file: 'README.zh-Hant.md', label: '繁體中文' },
  { tag: 'ja', file: 'README.ja.md', label: '日本語' },
  { tag: 'ko', file: 'README.ko.md', label: '한국어' },
  { tag: 'de', file: 'README.de.md', label: 'Deutsch' },
  { tag: 'fr', file: 'README.fr.md', label: 'Français' },
  { tag: 'es', file: 'README.es.md', label: 'Español' },
]

const newlines = /\r\n/g

const SCREENSHOTS = ['projects', 'configurations', 'diagnostics', 'settings']

const LOGO = {
  light: 'docs/design/logo/svg/sas-launcher-horizontal.svg',
  dark: 'docs/design/logo/svg/sas-launcher-horizontal-reverse.svg',
  width: 380,
  shields: 5,
}

/**
 * The block every readme opens with: wordmark, one-line description, shields
 * and switcher, centred. GitHub is the only renderer that matters, so it is
 * raw HTML with blank lines between the parts -- without them GitHub prints
 * the markdown inside `<div>` as text. Returns the lines between the tags, or
 * null when the readme does not start with the block.
 */
function topBlock(markdown) {
  const lines = markdown.split(/\r?\n/)
  const start = lines.findIndex((line) => line.trim() !== '')
  if (start === -1 || lines[start].trim() !== '<div align="center">') return null
  const end = lines.findIndex((line, index) => index > start && line.trim() === '</div>')
  return end === -1 ? null : lines.slice(start + 1, end)
}

/** Splits the `<picture>` into the two halves that follow the GitHub theme. */
function parseLogo(block) {
  if (!block) return null
  const text = block.join('\n')
  const source = /<source\b[^>]*>/.exec(text)?.[0]
  const img = /<img\b[^>]*>/.exec(text)?.[0]
  if (!source || !img) return null
  const width = /width="(\d+)"/.exec(img)?.[1]
  return {
    media: /media="([^"]+)"/.exec(source)?.[1],
    srcset: /srcset="([^"]+)"/.exec(source)?.[1],
    src: /src="([^"]*)"/.exec(img)?.[1],
    width: width === undefined ? null : Number(width),
    alt: /alt="([^"]*)"/.exec(img)?.[1],
  }
}

function readmeHrefs(line) {
  return [...line.matchAll(/\]\(\.\/(README[^)]*\.md)\)/g)].map((match) => match[1])
}

/**
 * Picks the language switcher out of a readme. It is the one line that links
 * to every other readme, so a prose sentence mentioning one of them cannot be
 * mistaken for it.
 */
function parseSwitcher(markdown, expected = LANGUAGES.length - 1) {
  const lines = markdown.split(/\r?\n/)
  const line = lines.find((candidate) => readmeHrefs(candidate).length >= expected)
  if (!line) return null
  return line.split('|').map((part) => {
    const entry = part.trim()
    const current = /^\*\*(.+)\*\*$/.exec(entry)
    if (current) return { label: current[1], href: null }
    const link = /^\[(.+)\]\(\.\/(README[^)]*\.md)\)$/.exec(entry)
    if (!link) return { label: entry, href: null, malformed: true }
    return { label: link[1], href: link[2] }
  })
}

function headingCounts(markdown) {
  const lines = markdown.split(/\r?\n/)
  return {
    h2: lines.filter((line) => /^## /.test(line)).length,
    h3: lines.filter((line) => /^### /.test(line)).length,
  }
}

function fences(markdown) {
  return [...markdown.matchAll(/^```[^\n]*\n([\s\S]*?)^```$/gm)].map((match) =>
    match[1].replace(newlines, '\n'),
  )
}

function relativeLinks(markdown) {
  return [...markdown.matchAll(/\[[^\]]*\]\((?!https?:|#|mailto:)([^)]+)\)/g)]
    .map((match) => match[1])
    .filter((href) => !href.startsWith('http'))
}

/**
 * Compares every translation against the English readme: same structure, same
 * code, same switcher. The prose is free; the skeleton is not.
 */
function checkReadmes(files) {
  const problems = []
  const english = files['README.md']
  if (english === undefined) return ['README.md is missing']
  const reference = { headings: headingCounts(english), fences: fences(english) }

  for (const { file, label } of LANGUAGES) {
    const markdown = files[file]
    if (markdown === undefined) {
      problems.push(`${file} is missing`)
      continue
    }

    const headings = headingCounts(markdown)
    if (headings.h2 !== reference.headings.h2) {
      problems.push(
        `${file} has ${headings.h2} H2 headings, README.md has ${reference.headings.h2}`,
      )
    }
    if (headings.h3 !== reference.headings.h3) {
      problems.push(
        `${file} has ${headings.h3} H3 headings, README.md has ${reference.headings.h3}`,
      )
    }

    const code = fences(markdown)
    if (code.length !== reference.fences.length) {
      problems.push(
        `${file} has ${code.length} code blocks, README.md has ${reference.fences.length}`,
      )
    }
    code.forEach((block, index) => {
      if (block !== reference.fences[index]) {
        problems.push(`${file} code block ${index + 1} differs from README.md`)
      }
    })

    const switcher = parseSwitcher(markdown)
    if (!switcher) {
      problems.push(`${file} has no language switcher`)
    } else if (switcher.length !== LANGUAGES.length) {
      problems.push(`${file} switcher lists ${switcher.length} languages, not ${LANGUAGES.length}`)
    } else {
      LANGUAGES.forEach((entry, index) => {
        const item = switcher[index]
        if (item.malformed) {
          problems.push(`${file} switcher entry ${index + 1} is not a link or a bold label`)
          return
        }
        if (item.label !== entry.label) {
          problems.push(
            `${file} switcher entry ${index + 1} reads ${item.label}, not ${entry.label}`,
          )
        }
        const current = entry.file === file
        if (current && item.href !== null) {
          problems.push(`${file} links to itself in the switcher`)
        }
        if (!current && item.href !== entry.file) {
          problems.push(
            `${file} switcher entry ${index + 1} links to ${item.href}, not ${entry.file}`,
          )
        }
      })
      const current = switcher.filter((item) => item.href === null && !item.malformed)
      if (current.length !== 1) {
        problems.push(
          `${file} switcher marks ${current.length} languages as current, not 1 (${label}?)`,
        )
      }
    }
  }

  return problems
}

/**
 * The blocks a section is made of, in reading order: a folded paragraph, one
 * list, one table, one quote, a code block, an image. Wrapping is ignored --
 * a paragraph is everything up to the next blank line -- so a translation may
 * break lines wherever it likes; what has to match is whether the reader sees
 * prose, a list, a table or a screenshot, and in which order.
 */
const BLOCK = {
  fence: 'fence',
  img: 'img',
  quote: 'quote',
  table: 'table',
  list: 'list',
  steps: 'steps',
  para: 'para',
}

function blockKind(line) {
  if (line.startsWith('![')) return BLOCK.img
  if (line.startsWith('>')) return BLOCK.quote
  if (line.startsWith('|')) return BLOCK.table
  if (/^[-*] /.test(line)) return BLOCK.list
  if (/^\d+\. /.test(line)) return BLOCK.steps
  return BLOCK.para
}

function sectionBlocks(markdown) {
  const sections = []
  let current = null
  let block = null
  let inFence = false

  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim()
    if (inFence) {
      if (line.startsWith('```')) {
        inFence = false
        block = null
      }
      continue
    }
    if (line.startsWith('```')) {
      inFence = true
      current?.blocks.push(BLOCK.fence)
      block = BLOCK.fence
      continue
    }
    if (line.startsWith('## ')) {
      current = { blocks: [], images: [] }
      sections.push(current)
      block = null
      continue
    }
    if (!current) continue
    if (line === '') {
      block = null
      continue
    }
    const kind = blockKind(line)
    if (kind !== block) {
      current.blocks.push(kind)
      block = kind
    }
    if (kind === BLOCK.img) current.images.push(/\]\(([^)]+)\)/.exec(line)?.[1] ?? '')
  }

  return sections.map((section) => ({ ...section, blocks: section.blocks.join(',') }))
}

/**
 * Compares the shape of every section with README.md. Catches a translation
 * that kept the old bullet lists where the original now runs prose, dropped a
 * screenshot, or split one paragraph into two. It does not count list items or
 * table rows, so an item that went missing inside an existing list still slips
 * through; the headings, code blocks and switcher are `checkReadmes`' job.
 */
function checkShape(files) {
  const problems = []
  const english = files['README.md']
  if (english === undefined) return ['README.md is missing']
  const reference = sectionBlocks(english)

  for (const { file } of LANGUAGES) {
    const markdown = files[file]
    if (markdown === undefined) continue
    const sections = sectionBlocks(markdown)
    if (sections.length !== reference.length) {
      problems.push(`${file} has ${sections.length} sections, README.md has ${reference.length}`)
      continue
    }
    sections.forEach((section, index) => {
      const expected = reference[index]
      if (section.blocks !== expected.blocks) {
        problems.push(
          `${file} section ${index + 1} is ${section.blocks || '(empty)'}, README.md is ${expected.blocks || '(empty)'}`,
        )
      }
      if (section.images.length !== expected.images.length) {
        const shown = section.images.length === 0 ? 'no image' : `${section.images.length} images`
        const wanted =
          expected.images.length === 0 ? 'no image' : `${expected.images.length} images`
        problems.push(`${file} section ${index + 1} shows ${shown}, README.md shows ${wanted}`)
      }
    })
  }

  return problems
}

/**
 * Every readme shows the four reference screenshots in its own interface
 * language. The shared set used to show Simplified Chinese everywhere, so a
 * translation could ship screenshots that spoke a different language.
 */
function checkScreenshots(files, exists = existsSync) {
  const problems = []
  for (const { tag, file } of LANGUAGES) {
    const markdown = files[file]
    if (markdown === undefined) continue
    const expected = SCREENSHOTS.map((page) => `docs/images/${tag}/overview-${page}.png`)
    const shown = sectionBlocks(markdown).flatMap((section) => section.images)
    if (shown.join(',') !== expected.join(',')) {
      problems.push(
        `${file} shows ${shown.join(', ') || 'no screenshots'}, not ${expected.join(', ')}`,
      )
    }
    for (const path of expected) {
      if (!exists(path)) problems.push(`${path} is missing`)
    }
  }
  return problems
}

export {
  checkReadmes,
  checkScreenshots,
  checkShape,
  fences,
  headingCounts,
  LANGUAGES,
  LOGO,
  parseLogo,
  parseSwitcher,
  relativeLinks,
  SCREENSHOTS,
  sectionBlocks,
  topBlock,
}
