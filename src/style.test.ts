/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest'
import { PALETTES, SURFACE_TOKENS, type AccentPair } from './lib/palette-data'
import css from './style.css?raw'

/**
 * contract: 规则里的声明块，用来守住“只能靠手工验”的那几条样式契约。
 * jsdom 不做布局与命中测试，这类回归没有别的办法拦。
 */
function declarations(selector: string): string {
  const start = css.indexOf(`\n${selector} {`)
  if (start < 0) throw new Error(`style.css 缺少规则 ${selector}`)
  const end = css.indexOf('}', start)
  // Start after the opening brace so the selector never rides along with the
  // first declaration.
  return css.slice(css.indexOf('{', start) + 1, end)
}

/** contract: WCAG relative luminance of a `#rrggbb` colour. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map(
    (offset) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255,
  )
  const [r, g, b] = channels.map((value) =>
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((left, right) => right - left)
  return (hi + 0.05) / (lo + 0.05)
}

/** why: 规则块里某条声明的值；块内的注释不该把相邻声明吞掉，所以按 token 找。 */
function declared(token: string, selector: string): string | undefined {
  const match = declarations(selector).match(new RegExp(`${token}:\\s*([^;]+);`))
  return match?.[1].trim()
}

/** contract: Both sides of a `light-dark(a, b)` pair, in scheme order. */
function lightDark(token: string, selector: string): AccentPair {
  const hexes = declared(token, selector)?.match(/#[0-9a-f]{6}/gi) ?? []
  if (hexes.length !== 2) throw new Error(`${selector} 缺少 ${token} 的 light-dark() 双值`)
  return { light: hexes[0], dark: hexes[1] }
}

describe('配色契约', () => {
  it('every_palette_has_its_own_accent_block_and_matches_the_data_table', () => {
    for (const palette of PALETTES) {
      const selector = `:root[data-palette="${palette.id}"]`
      expect(lightDark('--accent', selector), palette.id).toEqual(palette.accent)
      expect(lightDark('--on-accent', selector), palette.id).toEqual(palette.onAccent)
    }
  })

  it('only_a_surface_aware_palette_moves_neutrals_and_it_moves_all_of_them', () => {
    // 半套覆盖比不覆盖更糟：暖纸面配冷灰导航文字，肉眼就是“有的地方暖”。
    // 所以契约有两面——有 surfaces 的档必须 14 个全给，没有的一个也不许动。
    for (const palette of PALETTES) {
      const selector = `:root[data-palette="${palette.id}"]`
      const block = declarations(selector)
      for (const token of SURFACE_TOKENS) {
        const value = declared(token, selector)
        if (palette.surfaces) {
          expect(value, `${palette.id} 缺少 ${token}`).toBeDefined()
          expect(lightDark(token, selector), `${palette.id} ${token}`).toEqual(
            palette.surfaces[token],
          )
        } else {
          expect(value, `${palette.id} 不该覆盖 ${token}（${block.length} 字节）`).toBeUndefined()
        }
      }
    }
  })

  it('accent_and_ink_clear_wcag_aa_on_the_surface_that_palette_actually_paints', () => {
    // Paper is no longer shared: a surface-aware palette moves it, so all 16
    // appearance × palette combinations have to be checked against their own.
    const rootPaper = lightDark('--paper', ':root')
    for (const palette of PALETTES) {
      const paper = palette.surfaces?.['--paper'] ?? rootPaper
      for (const scheme of ['light', 'dark'] as const) {
        const accent = palette.accent[scheme]
        expect(
          ratio(accent, paper[scheme]),
          `${palette.id}/${scheme} accent on paper`,
        ).toBeGreaterThanOrEqual(4.5)
        expect(
          ratio(palette.onAccent[scheme], accent),
          `${palette.id}/${scheme} on-accent`,
        ).toBeGreaterThanOrEqual(4.5)
        for (const token of [
          '--text',
          '--muted',
          '--placeholder',
          '--nav-text',
          '--button-text',
          '--chip-text',
        ] as const) {
          const ink = (palette.surfaces?.[token] ?? lightDark(token, ':root'))[scheme]
          expect(
            ratio(ink, paper[scheme]),
            `${palette.id}/${scheme} ${token} on paper`,
          ).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })
})

describe('强调色派生', () => {
  it('selected_rows_and_the_brand_square_follow_the_accent', () => {
    const root = declarations(':root')
    expect(root).toContain('--brand: var(--accent)')
    expect(root).toContain('--brand-text: var(--on-accent)')
    expect(root).toContain('--selected: color-mix(in oklab, var(--accent)')
    expect(root).toContain('--selected-text: color-mix(in oklab, var(--accent)')
  })
})

describe('语义底色', () => {
  it('semantic_backgrounds_tint_the_paper_instead_of_pinning_a_cool_hex', () => {
    // 纸面变暖或变纯黑时，写死的冷色底会像贴错地方。改成按该族语义色给
    // --paper 上色：色相留在语义色，明度跟着纸面走，一档配色不用配两套底。
    for (const token of [
      '--ok-bg',
      '--ok-border',
      '--warn-bg',
      '--warn-border',
      '--danger-bg',
      '--danger-border',
      '--info-bg',
      '--info-border',
    ]) {
      expect(declared(token, ':root'), `${token} 应从 --paper 派生`).toMatch(
        /^color-mix\(in srgb, var\(--[a-z-]+\) \d{1,2}%, var\(--paper\)\)$/,
      )
    }
  })
})

describe('字段说明卡', () => {
  it('surface_is_the_paper_itself_in_light_and_one_step_up_in_dark', () => {
    // 朝 --text 混合是随主题反向的：浅色下 --text 是深色，混过去把纸面拉暗，
    // 气泡就读成卡片上的凹槽。所以浅色侧固定取纸面本身，只给深色侧抬一档。
    expect(declared('--tip', ':root'), '--tip 的浅色侧应当就是 --paper').toMatch(
      /^light-dark\(var\(--paper\),\s*color-mix\(in srgb, var\(--paper\) \d{1,2}%, var\(--text\)\)\)$/,
    )
  })

  it('floats_on_the_dialog_shadow_because_paper_on_paper_has_no_other_edge', () => {
    expect(declarations('.tooltip-bubble')).toContain(
      'box-shadow: 0 20px 64px var(--shadow-dialog)',
    )
  })

  it('keeps_no_hardcoded_bubble_colour_behind_it', () => {
    expect(css).not.toMatch(/--bubble\b/)
  })
})

/** contract: 某条 @media 的整个块（含嵌套大括号）。 */
function mediaBlock(query: string): string {
  const start = css.indexOf(`@media ${query} {`)
  if (start < 0) throw new Error(`style.css 缺少 @media ${query}`)
  let depth = 0
  for (let index = css.indexOf('{', start); index < css.length; index += 1) {
    if (css[index] === '{') depth += 1
    else if (css[index] === '}') {
      depth -= 1
      if (depth === 0) return css.slice(start, index + 1)
    }
  }
  throw new Error(`@media ${query} 没有闭合`)
}

describe('无障碍媒体查询', () => {
  it('prefers_contrast_more_lifts_secondary_ink_and_keeps_the_palette_choice', () => {
    // 系统要求更高对比度时增强次级文字与描边，但不改用户选的配色——改档等于
    // 覆盖用户的显式选择，而“是否显式选过”在默认值上根本没法区分。
    const block = mediaBlock('(prefers-contrast: more)')
    expect(block).toContain('--muted: var(--text)')
    expect(block).toContain('--placeholder: var(--text)')
    expect(block).toContain('--line: var(--line-strong)')
    expect(block).toContain('--line-faint: var(--line-strong)')
    expect(block).toContain(':root[data-palette]')
  })

  it('every_palette_swatch_paints_that_palette_accent_and_paper', () => {
    // 选择器里只有颜色，没有名字，所以这两半必须真的是这一档的颜色：
    // 一半是它换掉的强调色，一半是它画的纸面（不动纸面的档就引用 --paper）。
    const rootPaper = lightDark('--paper', ':root')
    for (const palette of PALETTES) {
      const selector = `.palette-swatch[data-palette-id="${palette.id}"]`
      const paper = palette.surfaces?.['--paper'] ?? rootPaper
      expect(lightDark('--swatch-accent', selector), palette.id).toEqual(palette.accent)
      const declaredPaper = declared('--swatch-paper', selector)
      if (declaredPaper?.startsWith('var(')) {
        // A palette that leaves the paper alone may only borrow the root one.
        expect(palette.surfaces, `${palette.id} 不动的纸面不该单独写双值`).toBeUndefined()
      } else {
        expect(lightDark('--swatch-paper', selector), palette.id).toEqual(paper)
      }
    }
  })

  it('forced_colors_mode_remaps_tokens_to_system_colours', () => {
    // Windows 对比度主题下作者色被强制覆盖，只有系统色关键字会被尊重（spec），
    // 所以这里只做令牌重映射，别自作聪明去 forced-color-adjust: none。
    const block = mediaBlock('(forced-colors: active)')
    expect(block).toContain('--line: CanvasText')
    expect(block).toContain('--selected: Highlight')
    expect(block).toContain('--selected-text: HighlightText')
    expect(block).toContain('--accent: Highlight')
    expect(block).not.toContain('forced-color-adjust: none')
  })
})

describe('样式契约', () => {
  it('the_project_chevron_lets_the_click_through_to_the_row', () => {
    // 卡片整行可点靠一个覆盖摘要的伪元素；展开时箭头旋转，transform 新建了
    // 层叠上下文，把原本被伪元素盖住的箭头抬到上面，点击就再也落不到开关上。
    expect(declarations('.project-chevron')).toContain('pointer-events: none')
  })
})
