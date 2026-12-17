import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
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
} from './readme-languages.mjs'

const switcher = [
  '**English** | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-Hant.md)',
  '[日本語](./README.ja.md) | [한국어](./README.ko.md) | [Deutsch](./README.de.md)',
  '[Français](./README.fr.md) | [Español](./README.es.md)',
].join(' | ')

function readme(overrides = {}) {
  return {
    switcher,
    body: '## Why\n\ntext\n\n```sas\n%put hi;\n```\n',
    ...overrides,
  }
}

function document({ switcher: line = switcher, body = '## Why\n\ntext\n' } = {}) {
  return `# SAS Launcher\n\n${line}\n\n${body}`
}

describe('parseSwitcher', () => {
  it('reads the bolded entry as the current language and the rest as links', () => {
    const entries = parseSwitcher(document())
    expect(entries).toHaveLength(8)
    expect(entries[0]).toEqual({ label: 'English', href: null })
    expect(entries[1]).toEqual({ label: '简体中文', href: 'README.zh-CN.md' })
  })

  it('ignores prose that links to a single readme', () => {
    const markdown = `${document()}\nSee [English](./README.md) for more.\n`
    expect(parseSwitcher(markdown)).toHaveLength(8)
  })

  it('returns null when the line is missing', () => {
    expect(parseSwitcher('# SAS Launcher\n\nNo switcher here.\n')).toBeNull()
  })
})

describe('headingCounts', () => {
  it('counts H2 and H3 separately', () => {
    expect(headingCounts('## A\n### B\n## C\n#### D\n')).toEqual({ h2: 2, h3: 1 })
  })
})

describe('fences', () => {
  it('keeps the content of each block and drops the language tag', () => {
    expect(fences('```sas\n%put hi;\n```\n\ntext\n\n```powershell\nnpm ci\n```\n')).toEqual([
      '%put hi;\n',
      'npm ci\n',
    ])
  })
})

describe('relativeLinks', () => {
  it('keeps local targets and drops web, anchor and mail links', () => {
    const markdown =
      '[a](docs/a.png) [b](https://x.test) [c](#top) [d](mailto:x@y) ![e](docs/e.png)\n'
    expect(relativeLinks(markdown)).toEqual(['docs/a.png', 'docs/e.png'])
  })
})

describe('checkReadmes', () => {
  const complete = () => {
    const files = {}
    for (const language of LANGUAGES) {
      const label = language.label === 'English' ? `**English**` : `**${language.label}**`
      const line = LANGUAGES.map((entry) =>
        entry.file === language.file ? label : `[${entry.label}](./${entry.file})`,
      ).join(' | ')
      files[language.file] = `# SAS Launcher\n\n${line}\n\n${readme().body}`
    }
    return files
  }

  it('accepts a complete set', () => {
    expect(checkReadmes(complete())).toEqual([])
  })

  it('reports a missing translation', () => {
    const files = complete()
    delete files['README.ja.md']
    expect(checkReadmes(files)).toContain('README.ja.md is missing')
  })

  it('reports a translation with a different section count', () => {
    const files = complete()
    files['README.de.md'] = files['README.de.md'].replace('## Why\n', '## Warum\n## Noch eins\n')
    expect(checkReadmes(files).join('\n')).toContain('README.de.md has 2 H2 headings')
  })

  it('reports a translation whose code block drifted', () => {
    const files = complete()
    files['README.fr.md'] = files['README.fr.md'].replace('%put hi;', '%put bonjour;')
    expect(checkReadmes(files).join('\n')).toContain('README.fr.md code block 1 differs')
  })

  it('reports a switcher that forgets a language', () => {
    const files = complete()
    files['README.es.md'] = files['README.es.md'].replace(' | [Deutsch](./README.de.md)', '')
    expect(checkReadmes(files).join('\n')).toContain('README.es.md has no language switcher')
  })

  it('reports a translation that links to itself', () => {
    const files = complete()
    files['README.ko.md'] = files['README.ko.md'].replace(
      '**한국어** | [Deutsch]',
      '[한국어](./README.ko.md) | [Deutsch]',
    )
    expect(checkReadmes(files).join('\n')).toContain('README.ko.md links to itself')
  })
})

describe('topBlock', () => {
  const header = [
    '<div align="center">',
    '',
    '<img src="docs/design/logo/svg/sas-launcher-horizontal.svg" width="380">',
    '',
    'One line about the product.',
    '',
    '</div>',
  ].join('\n')

  it('reads the lines between the tags', () => {
    expect(topBlock(`${header}\n\n## Why\n`)).toContain('One line about the product.')
  })

  it('returns null when the readme opens with a heading', () => {
    expect(topBlock(`# SAS Launcher\n\n${header}\n`)).toBeNull()
  })

  it('returns null when the block is never closed', () => {
    expect(topBlock('<div align="center">\n\ntext\n')).toBeNull()
  })
})

describe('parseLogo', () => {
  const block = [
    '',
    '<picture>',
    `  <source media="(prefers-color-scheme: dark)" srcset="${LOGO.dark}">`,
    `  <img src="${LOGO.light}" alt="SAS Launcher" width="${LOGO.width}">`,
    '</picture>',
    '',
  ]

  it('separates the dark source from the light image', () => {
    expect(parseLogo(block)).toEqual({
      media: '(prefers-color-scheme: dark)',
      srcset: LOGO.dark,
      src: LOGO.light,
      width: 380,
      alt: 'SAS Launcher',
    })
  })

  it('returns null when there is no picture', () => {
    expect(parseLogo(['text only'])).toBeNull()
  })
})

describe('the header every readme opens with', () => {
  const readmes = LANGUAGES.map(({ file }) => ({ file, markdown: readFileSync(file, 'utf8') }))

  it('starts the file, closes before the first section and holds the top matter', () => {
    for (const { file, markdown } of readmes) {
      const block = topBlock(markdown)
      expect(block, `${file} does not open with the centred block`).not.toBeNull()
      expect(
        block.some((line) => line.startsWith('## ')),
        `${file} block holds a section`,
      ).toBe(false)
      const shields = block.filter((line) => /^\[?!\[/.test(line.trim()))
      expect(shields, `${file} shields`).toHaveLength(LOGO.shields)
      expect(parseSwitcher(block.join('\n')), `${file} switcher`).not.toBeNull()
    }
  })

  it('draws the wordmark twice, once per GitHub theme', () => {
    for (const { file, markdown } of readmes) {
      const logo = parseLogo(topBlock(markdown))
      expect(logo, `${file} has no picture`).not.toBeNull()
      expect(logo.media, `${file} dark media`).toBe('(prefers-color-scheme: dark)')
      expect(logo.srcset, `${file} dark srcset`).toBe(LOGO.dark)
      expect(logo.src, `${file} light src`).toBe(LOGO.light)
      expect(logo.width, `${file} width`).toBe(LOGO.width)
      expect(logo.alt?.trim(), `${file} alt`).toBeTruthy()
    }
  })

  it('describes the project in one line between the wordmark and the shields', () => {
    for (const { file, markdown } of readmes) {
      const block = topBlock(markdown)
      const picture = block.findIndex((line) => line.includes('</picture>'))
      const shields = block.findIndex((line) => line.includes('img.shields.io'))
      const prose = block.slice(picture + 1, shields).filter((line) => line.trim() !== '')
      expect(prose, `${file} tagline`).toHaveLength(1)
    }
  })

  it('points at files that exist', () => {
    for (const path of [LOGO.light, LOGO.dark]) expect(existsSync(path), path).toBe(true)
  })
})

describe('sectionBlocks', () => {
  const document = [
    '## One',
    '',
    'A paragraph that runs over',
    'two source lines.',
    '',
    '- a',
    '- b',
    '',
    '![the projects page](docs/images/projects.png)',
    '',
    '## Two',
    '',
    '> a note',
    '> still the same note',
    '',
    '1. first',
    '',
    '| a | b |',
    '| --- | --- |',
    '| c | d |',
    '',
    '```sh',
    'npm ci',
    '```',
  ].join('\n')

  it('folds a wrapped paragraph into one block and keeps the rest in order', () => {
    expect(sectionBlocks(document)).toEqual([
      { blocks: 'para,list,img', images: ['docs/images/projects.png'] },
      { blocks: 'quote,steps,table,fence', images: [] },
    ])
  })

  it('ignores the centred header and the text before the first section', () => {
    expect(sectionBlocks('<div align="center">\n\nlogo\n\n</div>\n\n## One\n\ntext\n')).toEqual([
      { blocks: 'para', images: [] },
    ])
  })
})

describe('checkScreenshots', () => {
  const screenshot = (page, tag) => `docs/images/${tag}/overview-${page}.png`
  const shots = (tag) =>
    `## Shots\n\n${SCREENSHOTS.map((page) => `![${page}](${screenshot(page, tag)})`).join('\n\n')}\n`
  const complete = () =>
    Object.fromEntries(LANGUAGES.map((language) => [language.file, shots(language.tag)]))
  const onDisk = (missing) => (path) => path !== missing

  it('accepts each readme showing its own language and files that exist', () => {
    expect(checkScreenshots(complete(), () => true)).toEqual([])
  })

  it('reports a readme that shows another language screenshots', () => {
    const files = complete()
    files['README.fr.md'] = shots('de')
    expect(checkScreenshots(files, () => true).join('\n')).toContain(
      'README.fr.md shows docs/images/de/overview-projects.png',
    )
  })

  it('reports an incomplete screenshot set', () => {
    const files = complete()
    files['README.zh-Hant.md'] = shots('zh-Hant').replace(
      '\n\n![settings](docs/images/zh-Hant/overview-settings.png)',
      '',
    )
    expect(checkScreenshots(files, () => true).join('\n')).toContain(
      'README.zh-Hant.md shows docs/images/zh-Hant/overview-projects.png',
    )
  })

  it('reports a screenshot file that is missing from disk', () => {
    expect(checkScreenshots(complete(), onDisk(screenshot('settings', 'ja'))).join('\n')).toContain(
      'docs/images/ja/overview-settings.png is missing',
    )
  })
})

describe('checkShape', () => {
  const section = (body) => `## One\n\n${body}\n`
  const files = (body) => ({
    'README.md': section('prose\n'),
    'README.zh-CN.md': section('prose\n'),
    'README.zh-Hant.md': section('prose\n'),
    'README.ja.md': section(body),
    'README.ko.md': section('prose\n'),
    'README.de.md': section('prose\n'),
    'README.fr.md': section('prose\n'),
    'README.es.md': section('prose\n'),
  })

  it('accepts a translation whose prose wraps differently', () => {
    expect(checkShape(files('prose\nthat wraps\n'))).toEqual([])
  })

  it('reports a section that still uses bullets', () => {
    expect(checkShape(files('- a\n- b\n')).join('\n')).toContain(
      'README.ja.md section 1 is list, README.md is para',
    )
  })

  it('reports a missing screenshot', () => {
    const broken = files('prose\n')
    broken['README.md'] = section('prose\n\n![shot](docs/images/a.png)\n')
    expect(checkShape(broken).join('\n')).toContain('README.ja.md section 1 shows no image')
  })

  it('accepts localized screenshots under each language folder', () => {
    const localized = Object.fromEntries(
      LANGUAGES.map((language) => [
        language.file,
        section(`prose\n\n![shot](docs/images/${language.tag}/a.png)\n`),
      ]),
    )
    expect(checkShape(localized)).toEqual([])
  })

  it('reports an extra section', () => {
    const broken = files('prose\n')
    broken['README.de.md'] += '## Two\n\ntext\n'
    expect(checkShape(broken).join('\n')).toContain('README.de.md has 2 sections')
  })
})

describe('the readmes in this repository', () => {
  const files = Object.fromEntries(
    LANGUAGES.map((language) => [language.file, readFileSync(language.file, 'utf8')]),
  )

  it('keep one structure, one switcher and one set of code blocks', () => {
    expect(checkReadmes(files)).toEqual([])
  })

  it('keep the same block shape, section by section', () => {
    expect(checkShape(files)).toEqual([])
  })

  it('only link to files that exist', () => {
    const missing = []
    for (const language of LANGUAGES) {
      for (const href of relativeLinks(files[language.file])) {
        if (!existsSync(href)) missing.push(`${language.file}: ${href}`)
      }
    }
    expect(missing).toEqual([])
  })

  it('shows screenshots in its own interface language', () => {
    expect(checkScreenshots(files)).toEqual([])
  })
})
