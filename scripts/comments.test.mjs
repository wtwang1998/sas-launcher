import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  checkFile,
  chineseProse,
  hasCjk,
  KINDS,
  missingKind,
  missingSummary,
  relativeTargets,
  strayGlyph,
} from './comments.mjs'

// A comment may not re-state what the code already says; it carries the reason,
// the untestable constraint, or the pointer. The two things a machine can hold
// us to are: no pictographic alias for a control (the ⓘ that lied), and every
// reference in prose still resolving. Both are cheap; neither claims to judge
// whether a sentence is true.

const empty = { exists: () => false, classes: new Set(), vars: new Set(), icons: new Set() }

describe('glyphs in prose', () => {
  it('catches the pictograph that names a control', () => {
    expect(strayGlyph('/** The small ⓘ affordance. */')).toEqual(['ⓘ'])
  })

  it('catches it in a test title, where a stale name also misleads', () => {
    expect(strayGlyph("describe('the hidden ⓘ bubble', () => {})")).toEqual(['ⓘ'])
  })

  it('catches warning signs, emoji and enclosed numerals', () => {
    expect(strayGlyph('// ⚠ checked at start-up')).toEqual(['⚠'])
    expect(strayGlyph('/* ✅ done, ① first */')).toEqual(['✅', '①'])
  })

  it('leaves arrows alone: they describe a transform, not a control', () => {
    expect(strayGlyph('// config → factory → effective options')).toEqual([])
    expect(strayGlyph('// 外层走 0fr → 1fr 的过渡，⇔ 双向')).toEqual([])
  })

  it('leaves plain prose and punctuation alone', () => {
    expect(strayGlyph('/** The commit this build came from, `-dirty` when modified. */')).toEqual(
      [],
    )
    expect(strayGlyph('// 先渲染再量：布局阶段写坐标。')).toEqual([])
  })
})

describe('the declared kind', () => {
  it('rejects a doc comment that never says what it is', () => {
    expect(missingKind('/** The small affordance that explains an option. */')).toBe(true)
  })

  it('rejects a capitalised or unpunctuated alias of a kind', () => {
    expect(missingKind('/** Contract: the rect. */')).toBe(true)
    expect(missingKind('/** why - because it clips */')).toBe(true)
  })

  it('accepts the four kinds, on the first line or the second', () => {
    for (const kind of KINDS) expect(missingKind(`/** ${kind}: the rect. */`)).toBe(false)
    expect(missingKind('/**\n * why: the card is `overflow: hidden`.\n */')).toBe(false)
  })

  it('does not demand a kind from a line comment', () => {
    expect(missingKind('// 先渲染再量。')).toBe(false)
  })
})

describe('references in prose', () => {
  const resolve = {
    exists: (p) => p === 'docs/design/appearance-and-palette.md',
    classes: new Set(['help-button', 'tooltip-bubble']),
    vars: new Set(['--tip-left']),
    icons: new Set(['CircleHelp', 'Info']),
  }

  it('fails a path that no longer exists', () => {
    const source = '/** why: see `docs/design/appearance-and-palette.md`. */'
    expect(checkFile('src/a.tsx', source, resolve)).toEqual([])
    expect(checkFile('src/a.tsx', '/** why: see `docs/design/gone.md`. */', resolve)).toHaveLength(
      1,
    )
  })

  it('fails a class name the stylesheet no longer defines', () => {
    expect(checkFile('src/a.tsx', '/** why: the `.help-button` rule. */', resolve)).toEqual([])
    expect(
      checkFile('src/a.tsx', '/** why: the `.info-button` rule. */', resolve)[0].reason,
    ).toMatch(/info-button/)
  })

  it('fails a custom property the stylesheet no longer defines', () => {
    expect(checkFile('src/a.tsx', '/** why: written through `--tip-left`. */', resolve)).toEqual([])
    expect(
      checkFile('src/a.tsx', '/** why: written through `--tip-top`. */', resolve),
    ).toHaveLength(1)
  })

  it('fails an icon named in prose that this file never imports', () => {
    const imported =
      "import { CircleHelp } from 'lucide-react'\n/** why: `CircleHelp` reads as a question. */"
    expect(checkFile('src/a.tsx', imported, resolve)).toEqual([])
    expect(
      checkFile('src/a.tsx', '/** why: `Info` warns rather than asks. */', resolve)[0].reason,
    ).toMatch(/Info/)
  })

  it('ignores identifiers written as plain words: only deliberate references count', () => {
    expect(checkFile('src/a.tsx', '/** why: CircleHelp reads as a question. */', resolve)).toEqual(
      [],
    )
    expect(checkFile('src/a.tsx', '/** why: the `.tooltip` rule. */', empty)).toHaveLength(1)
  })
})

describe('the sources in this repository', () => {
  const roots = ['src', 'src-tauri/src']
  const files = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (/\.(ts|tsx|rs)$/.test(path)) files.push(path)
    }
  }
  for (const root of roots) walk(root)

  const css = readFileSync('src/style.css', 'utf8')
  const resolve = {
    exists: (path) => {
      try {
        readFileSync(path)
        return true
      } catch {
        return false
      }
    },
    classes: new Set([...css.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((match) => match[1])),
    vars: new Set([...css.matchAll(/(--[a-z][\w-]*)\s*:/g)].map((match) => match[1])),
    icons: new Set(
      files
        .filter((path) => path.endsWith('.tsx') || path.endsWith('.ts'))
        .flatMap((path) => {
          const source = readFileSync(path, 'utf8')
          const line = source.match(/import \{([^}]+)\} from 'lucide-react'/)
          return line ? line[1].split(',').map((name) => name.trim()) : []
        }),
    ),
  }

  it('names no control with a glyph and leaves every doc comment declared', () => {
    const findings = files.flatMap((path) => checkFile(path, readFileSync(path, 'utf8'), resolve))
    expect(findings).toEqual([])
  })

  it('reads a glyphed test title as prose too', () => {
    const findings = files
      .filter((path) => path.endsWith('.test.tsx') || path.endsWith('.test.ts'))
      .flatMap((path) => checkFile(path, readFileSync(path, 'utf8'), resolve))
    expect(findings).toEqual([])
  })
})

describe('links in the documents', () => {
  it('keeps relative targets and drops external, absolute and anchor ones', () => {
    const markdown = [
      '[a](./README.de.md)',
      '[b](https://example.com/x)',
      '[c](#english)',
      '[d](/etc/passwd)',
      '[e](docs/images/x.png "shot")',
      '[f](./docs/i18n.md#langs)',
      '[g](mailto:someone@example.com)',
    ].join('\n')
    expect(relativeTargets(markdown)).toEqual([
      './README.de.md',
      'docs/images/x.png',
      './docs/i18n.md',
    ])
  })

  it('points every relative link in the readmes and docs at a file that exists', () => {
    const documents = [...readdirSync('.').filter((name) => /^README(\.[\w-]+)?\.md$/.test(name))]
    const walkDocs = (dir) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name)
        if (entry.isDirectory()) walkDocs(path)
        else if (path.endsWith('.md')) documents.push(path)
      }
    }
    walkDocs('docs')

    const broken = []
    for (const document of documents) {
      for (const target of relativeTargets(readFileSync(document, 'utf8'))) {
        const path = join(dirname(document), decodeURIComponent(target))
        if (!existsSync(path)) broken.push(`${document} -> ${target}`)
      }
    }
    expect(broken).toEqual([])
  })
})

describe('the language of prose', () => {
  it('fails Chinese prose in a line comment, a doc comment or a test title', () => {
    expect(chineseProse('// 先渲染再量。')).toHaveLength(1)
    expect(chineseProse('/** why: 卡片会被裁掉。 */')).toHaveLength(1)
    expect(chineseProse("describe('气泡不越界', () => {})")).toHaveLength(1)
    expect(chineseProse('/* 侧栏标记 */')).toHaveLength(1)
  })

  it('allows a Chinese token the sentence quotes as code or in quotes', () => {
    expect(chineseProse('// the separator inserts `和/及` between labels.')).toHaveLength(0)
    expect(chineseProse('// "衍生" means derived, not deleted.')).toHaveLength(0)
  })

  it('leaves Chinese data alone: a string is not prose', () => {
    expect(chineseProse("const label = '松石青'")).toHaveLength(0)
    expect(chineseProse("const script = '/*设置常用文件夹路径*/'")).toHaveLength(0)
  })
})

describe('the design summaries', () => {
  it('wants one English line directly under the heading', () => {
    expect(missingSummary('# Title\n\n> Summary: the card is portaled.\n\n正文\n')).toBe(false)
    expect(missingSummary('# Title\n\n## 结论先说\n\n正文\n')).toBe(true)
    expect(missingSummary('# Title\n\n> the card is portaled.\n')).toBe(true)
  })
})

describe('the layer boundary in this repository', () => {
  it('opens every design note with one English summary line', () => {
    const missing = readdirSync('docs/design')
      .filter((name) => name.endsWith('.md'))
      .filter((name) => missingSummary(readFileSync(join('docs/design', name), 'utf8')))
    expect(missing).toEqual([])
  })

  it('keeps the agent instructions in English', () => {
    expect(hasCjk(readFileSync('AGENTS.md', 'utf8'))).toBe(false)
  })
})
