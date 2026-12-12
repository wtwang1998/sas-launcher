/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest'
import rawConfig from '../src-tauri/tauri.conf.json'
import stylesheet from './style.css?raw'
import { PALETTES } from './lib/palette-data'

// jsdom has no layout engine, so it cannot see a scrollbar appear. These tests
// read the files that decide whether Windows ever shows one instead, and lock
// the two decisions that keep them out of sight:
//   1. the window asks WebView2 for the native overlay scrollbars, and
//   2. nothing in the stylesheet opts back into the classic, always-visible
//      ones, and no hidden element can push the document sideways.
// They are regression locks, not layout tests; the layout itself is verified
// on a real window.

type ShellConfig = { app: { windows: { scrollBarStyle?: string }[] } }
const config = rawConfig as ShellConfig

const rule = (selector: string) => {
  const start = stylesheet.indexOf(`${selector} {`)
  expect(start, `stylesheet is missing the ${selector} rule`).toBeGreaterThanOrEqual(0)
  return stylesheet.slice(start, stylesheet.indexOf('}', start))
}

describe('window scrollbars', () => {
  it('asks WebView2 for the native overlay scrollbars', () => {
    expect(config.app.windows[0]?.scrollBarStyle).toBe('fluentOverlay')
  })

  // scrollbar-width/scrollbar-color and the ::-webkit-scrollbar family all
  // force Chromium back to classic bars, which is what the overlay style
  // exists to replace, so the stylesheet must stay out of them.
  it('never styles scrollbars in CSS', () => {
    expect(stylesheet).not.toMatch(/::-webkit-scrollbar/)
    expect(stylesheet).not.toMatch(/scrollbar-width\s*:/)
    expect(stylesheet).not.toMatch(/scrollbar-color\s*:/)
  })

  it('clips sideways overflow at the document root', () => {
    expect(rule('html')).toMatch(/overflow-x:\s*clip/)
  })

  // WebView2 paints the native bars from the page's color scheme, so an
  // undeclared scheme means a dark bar on a light page. The dark theme work
  // owns the value; this only guards that one is declared at all.
  it('declares a color scheme for the native bars to follow', () => {
    expect(rule(':root')).toMatch(/color-scheme:\s*[a-z]/)
  })
})

// The document used to be the scroller and the sidebar only stuck to its top,
// so the brand sat inside the scroll flow it was meant to ignore: at the very
// bottom of a long page, scrolling on past the end nudged it a few pixels and
// scrolling back put it back. The main pane owns scrolling now and the sidebar
// is a sibling outside that scroller, so no scroll offset can reach it. The
// shell is pinned to the viewport height with overflow clipped, which is what
// stops the document from growing a scrollbar of its own again; `main` needs
// `min-height: 0` or, as a grid item, it refuses to shrink to its row and
// pushes the shell past the pinned height instead. The row has to be a
// constrained fraction for the same reason: the default auto row grows with
// the main content, and a pane as tall as its content never scrolls at all.
// Both panes also contain their overscroll: a wheel delta that arrives after
// a pane has reached its bottom chains to the next scroller out by default,
// and the document sits outside both, so the whole shell shifted with it.
describe('the main pane owns scrolling', () => {
  it('pins the shell to the viewport instead of growing with the page', () => {
    const app = rule('.app')
    expect(app).toMatch(/height:\s*100vh/)
    expect(app).not.toMatch(/min-height\s*:/)
    expect(app).toMatch(/overflow:\s*(hidden|clip)/)
    expect(app).toMatch(/grid-template-rows:\s*minmax\(0,\s*1fr\)/)
  })

  it('scrolls the main pane itself', () => {
    const main = rule('main')
    expect(main).toMatch(/overflow-y:\s*auto/)
    expect(main).toMatch(/min-height:\s*0/)
    expect(main).toMatch(/overscroll-behavior:\s*contain/)
  })

  it('keeps the sidebar out of the scroll flow', () => {
    expect(rule('.sidebar')).not.toMatch(/position:\s*sticky/)
    expect(stylesheet).not.toMatch(/position:\s*sticky/)
  })

  // At the smallest window under the largest zoom the sidebar content is
  // taller than the viewport. The clipped shell would cut its last nav item
  // off for good, so the sidebar scrolls itself as a safeguard that normal
  // window sizes never reach; `min-height: 0` is what lets it shrink to its
  // grid row instead of sizing to its content.
  it('lets the sidebar scroll itself when the window is too short for it', () => {
    const sidebar = rule('.sidebar')
    expect(sidebar).toMatch(/overflow-y:\s*auto/)
    expect(sidebar).toMatch(/min-height:\s*0/)
    expect(sidebar).toMatch(/overscroll-behavior:\s*contain/)
  })
})

describe('the help bubble', () => {
  // The form lives inside a collapsible whose inner box is `overflow: hidden`,
  // so an absolutely positioned bubble anchored mid-row was cut off at the
  // card's left edge. It is now portalled to the body and pinned with `fixed`,
  // which no ancestor can clip and no scroll container can stretch.
  it('floats out of every clipping ancestor', () => {
    const bubble = rule('.tooltip-bubble')
    expect(bubble).toMatch(/position:\s*fixed/)
    expect(bubble).toMatch(/pointer-events:\s*none/)
    expect(bubble).toMatch(/left:\s*var\(--tip-left/)
    expect(bubble).toMatch(/top:\s*var\(--tip-top/)
  })

  // The arrow only ever pointed at the icon because the bubble was glued to it;
  // once the placement clamps the bubble back inside the card it would point at
  // nothing, so the card stands on its own.
  it('drops the arrow the anchored bubble needed', () => {
    expect(stylesheet).not.toMatch(/\.tooltip-bubble::before/)
  })

  it('has no retired copy of the same defect', () => {
    expect(stylesheet).not.toMatch(/setup-tip/)
  })
})

// jsdom cannot see colour either, but contrast is arithmetic on the tokens, so
// it can be locked here. These are the pairs the stylesheet paints text with.
// Only the `:root` block counts: palette blocks redefine the same names, and
// reading the last one in the file would silently test the most extreme palette
// instead of the default.
const rootBlock = (() => {
  const start = stylesheet.indexOf(':root {')
  return stylesheet.slice(start, stylesheet.indexOf('}', start))
})()

const tokens = new Map<string, { light: string; dark: string }>()
for (const [, name, light, dark] of rootBlock.matchAll(
  /--([a-z0-9-]+):\s*light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/g,
)) {
  tokens.set(name ?? '', { light: light ?? '', dark: dark ?? '' })
}

const token = (name: string, theme: 'light' | 'dark'): string => {
  const pair = tokens.get(name)
  expect(pair, `--${name} is not a light/dark token pair`).toBeDefined()
  return (theme === 'light' ? pair?.light : pair?.dark) ?? ''
}

/**
 * why: The semantic fills are `color-mix(in srgb, var(--<ink>) N%, var(--paper))`,
 * so their effective colour depends on the paper of whichever palette is on.
 * sRGB mixing is a per-channel lerp, so the test can recompute the real value
 * for every paper instead of trusting a single pinned hex.
 */
const fills = new Map<string, { ink: string; percent: number }>()
for (const [, name, ink, percent] of rootBlock.matchAll(
  /--([a-z0-9-]+):\s*color-mix\(in srgb, var\(--([a-z0-9-]+)\) (\d+)%, var\(--paper\)\)/g,
)) {
  fills.set(name ?? '', { ink: ink ?? '', percent: Number(percent) })
}

const mix = (front: string, back: string, percent: number): string => {
  const channel = (offset: number) =>
    Math.round(
      (Number.parseInt(front.slice(offset, offset + 2), 16) * percent +
        Number.parseInt(back.slice(offset, offset + 2), 16) * (100 - percent)) /
        100,
    )
  return `#${[1, 3, 5].map((offset) => channel(offset).toString(16).padStart(2, '0')).join('')}`
}

const luminance = (hex: string): number => {
  const channel = (index: number) => {
    const value = Number.parseInt(hex.slice(index, index + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

const contrast = (front: string, back: string): number => {
  const a = luminance(front)
  const b = luminance(back)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

// 4.5:1 is WCAG AA for text below 24px, or below 18.66px when bold; every pair
// here is body, label or chip text. A pair that cannot hold the ratio has to
// lose its tint, not its place in the list: the point is that someone decided.
const readablePairs: [string, string][] = [
  ['text', 'paper'],
  ['text', 'paper-soft'],
  ['muted', 'paper'],
  ['muted', 'paper-soft'],
  ['nav-text', 'sidebar'],
  ['button-text', 'paper'],
  ['chip-text', 'chip-bg'],
  ['placeholder', 'paper'],
  // `--selected-text`, `--selected`, `--brand` and `--brand-text` are
  // derived from `--accent` with color-mix(), so they have no hex to compare
  // here; `style.test.ts` holds them against all eight palettes instead.
  ['on-accent', 'accent'],
  // The four semantic fills are mixed from their own ink over `--paper`, so
  // their value moves with the palette's paper; the test below recomputes them.
]

describe('text clears its contrast on the surface it sits on', () => {
  it.each(readablePairs)('%s on %s stays readable in both themes', (front, back) => {
    for (const theme of ['light', 'dark'] as const) {
      expect(
        contrast(token(front, theme), token(back, theme)),
        `--${front} on --${back} (${theme})`,
      ).toBeGreaterThanOrEqual(4.5)
    }
  })
})

// A semantic tint is text-coloured pixels over the paper, so its ratio depends
// on the paper of whichever palette is on: a warm paper lifts the tint, a pure
// black one darkens it. Each family is checked against every paper it can land
// on, not just the default one.
describe('semantic fills stay readable over every paper', () => {
  const families: [string, string][] = [
    ['ok-text', 'ok-bg'],
    ['warn-text', 'warn-chip'],
    ['danger-text', 'danger-bg'],
    ['info-text', 'info-bg'],
  ]

  const papers = [
    { name: 'default', light: token('paper', 'light'), dark: token('paper', 'dark') },
    ...PALETTES.filter((palette) => palette.surfaces).map((palette) => ({
      name: palette.id,
      light: palette.surfaces?.['--paper'].light ?? '',
      dark: palette.surfaces?.['--paper'].dark ?? '',
    })),
  ]

  it.each(families)('%s on %s holds for every palette paper', (front, back) => {
    const fill = fills.get(back)
    expect(fill, `--${back} must be mixed from var(--paper)`).toBeDefined()
    for (const paper of papers) {
      for (const theme of ['light', 'dark'] as const) {
        const tint = mix(token(fill?.ink ?? '', theme), paper[theme], fill?.percent ?? 0)
        expect(
          contrast(token(front, theme), tint),
          `--${front} on --${back} (${paper.name}, ${theme})`,
        ).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})

// The CSP allows style-src 'self' only, so a style attribute renders in dev and
// silently disappears in the packaged build. No linter in this repo looks for
// it, and the rule only holds while nobody writes one.
describe('the stylesheet stays the only place styles are written', () => {
  it('never sets a style attribute', () => {
    const offenders = Object.entries(
      import.meta.glob<string>('./**/*.tsx', { query: '?raw', eager: true, import: 'default' }),
    )
      .filter(([path]) => !path.endsWith('.test.tsx'))
      .filter(([, source]) => source.includes(' style={'))
      .map(([path]) => path)
    expect(offenders).toEqual([])
  })
})
