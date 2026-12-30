/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest'
import { PALETTES, SURFACE_TOKENS, type AccentPair } from './lib/palette-data'
import css from './style.css?raw'

/** contract: The rules inside one breakpoint. jsdom never evaluates a media query, so a
 *  responsive decision is asserted here the way a colour one is, on the text. */
function breakpoint(maxWidth: number): string {
  const needle = `@media (max-width: ${maxWidth}px) {`
  const start = live.indexOf(needle)
  if (start < 0) throw new Error(`style.css 缺少断点 ${needle}`)
  let depth = 0
  for (let index = live.indexOf('{', start); index < live.length; index += 1) {
    if (live[index] === '{') depth += 1
    else if (live[index] === '}') {
      depth -= 1
      if (depth === 0) return live.slice(live.indexOf('{', start) + 1, index)
    }
  }
  throw new Error(`${needle} 的大括号没有收尾`)
}

/** why: One declaration inside a breakpoint, found by selector so a rule that is present
 *  but empty cannot satisfy the contract. */
function declaredIn(block: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|\\n)[ \\t]*${escaped} \\{([^}]*)\\}`).exec(block)?.[1] ?? ''
}

/** why: A rule that sits inside an unterminated comment still matches a text search,
 *  so every contract below reads the sheet with its comments removed: a rule the
 *  browser never sees must not pass one. */
const live = css.replace(/\/\*[\s\S]*?\*\//g, '')

/**
 * contract: The declarations of a rule, holding the style contracts that only a manual
 * check can gate. jsdom does no layout and no hit testing, so there is no other way to
 * catch these regressions. A selector may own more than one rule (the `font: inherit`
 * reset for fields comes before the block that draws their edge), so every one of them
 * is collected and the caller reads them as one.
 */
function declarations(selector: string): string {
  const needle = `\n${selector} {`
  const blocks: string[] = []
  let from = 0
  while (from <= live.length) {
    const start = live.indexOf(needle, from)
    if (start < 0) break
    const end = live.indexOf('}', start)
    // Start after the opening brace so the selector never rides along with the
    // first declaration.
    blocks.push(live.slice(live.indexOf('{', start) + 1, end))
    from = end
  }
  if (!blocks.length) throw new Error(`style.css 缺少规则 ${selector}`)
  return blocks.join('\n')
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

/** contract: An sRGB `color-mix` of `ink` at `percent` over `paper`, rounded per channel.
 *  The sheet writes the semantic tints in sRGB on purpose, so this repeats the arithmetic
 *  a screen actually paints instead of trusting the token name. */
function srgbMix(ink: string, paper: string, percent: number): string {
  const share = percent / 100
  return `#${[1, 3, 5]
    .map((offset) => {
      const from = Number.parseInt(ink.slice(offset, offset + 2), 16)
      const to = Number.parseInt(paper.slice(offset, offset + 2), 16)
      return Math.round(share * from + (1 - share) * to)
        .toString(16)
        .padStart(2, '0')
    })
    .join('')}`
}

/** contract: The ink and share of a `color-mix(in srgb, var(--ink) p%, var(--paper))` tint. */
function tintOf(token: string): { ink: string; percent: number } {
  const match = declared(token, ':root')?.match(
    /^color-mix\(in srgb, var\((--[a-z-]+)\) (\d{1,2})%, var\(--paper\)\)$/,
  )
  if (!match) throw new Error(`:root 缺少 ${token} 的 tint 式 color-mix`)
  return { ink: match[1], percent: Number(match[2]) }
}

/** why: The value of one declaration in a rule block. Comments inside the block must not
 * swallow the declaration next to them, so it is found by token. */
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

describe('the palette contract', () => {
  it('every_palette_has_its_own_accent_block_and_matches_the_data_table', () => {
    for (const palette of PALETTES) {
      const selector = `:root[data-palette="${palette.id}"]`
      expect(lightDark('--accent', selector), palette.id).toEqual(palette.accent)
      expect(lightDark('--on-accent', selector), palette.id).toEqual(palette.onAccent)
    }
  })

  it('only_a_surface_aware_palette_moves_neutrals_and_it_moves_all_of_them', () => {
    // Half coverage is worse than none: warm paper under cool grey nav text looks patched.
    // The contract has two sides: a family with surfaces gives all 14, one without gives none.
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

  it('control_borders_clear_the_non_text_floor_on_the_surface_they_border', () => {
    // A text field is the paper with a line drawn round it, so when that line is invisible
    // the control has no edge left to find. Apple states no ratio for non-text; the floor
    // held here is WCAG 1.4.11's 3:1, the one a field, a switch and a checkbox boundary
    // are read through.
    const rootPaper = lightDark('--paper', ':root')
    for (const palette of PALETTES) {
      const paper = palette.surfaces?.['--paper'] ?? rootPaper
      for (const scheme of ['light', 'dark'] as const) {
        const border = (palette.surfaces?.['--line-control'] ??
          lightDark('--line-control', ':root'))[scheme]
        expect(
          ratio(border, paper[scheme]),
          `${palette.id}/${scheme} control border`,
        ).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('a_field_edge_is_the_token_at_the_floor_and_a_hairline_is_not_enough', () => {
    // why: The ratio above measures the token, not who wears it. `dc2cc98` moved five rules
    // onto a six-percent hairline and this suite stayed green while the token sat unused.
    // These are the controls whose own fill is the page, so the line is all there is to see.
    for (const selector of [
      'input,\r\nselect',
      'textarea',
      '.switch',
      '.radio-card',
      '.config-trigger',
      '.hotkey-chord',
      '.hotkey-text',
      '.quick-switch-field',
      '.project-search',
    ]) {
      expect(declared('border', selector), selector).toContain('var(--line-control)')
    }
    // The swatch is the exception: its accent half already says where it is, so the ring only
    // has to close the circle, and it is drawn inside the disc instead of around it.
    expect(declared('border', '.palette-swatch')).toBe('0')
    expect(declared('--swatch-ring', '.palette-swatch')).toContain('inset 0 0 0 1px')
    expect(declared('box-shadow', '.palette-swatch')).toBe('var(--swatch-ring)')
    expect(declarations('.palette-swatch:checked')).toContain('var(--swatch-ring)')
  })
})

describe('accent derivation', () => {
  it('selected_rows_and_the_brand_square_follow_the_accent', () => {
    const root = declarations(':root')
    expect(root).toContain('--brand: var(--accent)')
    expect(root).toContain('--brand-text: var(--on-accent)')
    expect(root).toContain('--selected: color-mix(in oklab, var(--accent)')
    expect(root).toContain('--selected-text: color-mix(in oklab, var(--accent)')
  })
})

describe('semantic surfaces', () => {
  it('semantic_backgrounds_tint_the_paper_instead_of_pinning_a_cool_hex', () => {
    // When the paper warms up or turns pure black, a hard-coded cool surface looks pasted
    // on. So --paper is tinted from the family's semantic colour: hue stays, lightness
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

  it('the_ink_on_each_tint_clears_aa_against_the_paper_that_tint_lands_on', () => {
    // The tints let a surface follow the palette, which also moves the background under
    // the ink: every palette's own paper has to be measured, not just the neutral one. A
    // status chip is read as text, so it is held to the same 4.5:1 as body copy — that is
    // where a running project states its state, instead of on a disabled button.
    const rootPaper = lightDark('--paper', ':root')
    for (const token of ['--ok-bg', '--warn-bg', '--warn-chip', '--danger-bg', '--info-bg']) {
      const { ink, percent } = tintOf(token)
      for (const palette of PALETTES) {
        const paper = palette.surfaces?.['--paper'] ?? rootPaper
        for (const scheme of ['light', 'dark'] as const) {
          const inkHex = lightDark(ink, ':root')[scheme]
          expect(
            ratio(inkHex, srgbMix(inkHex, paper[scheme], percent)),
            `${palette.id}/${scheme} ${token}`,
          ).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })
  it('the_project_row_states_its_state_one_step_above_the_metadata_it_sits_with', () => {
    // 11px is the step the chip vocabulary uses inside a dense row; the project row's state
    // is the first thing the list is scanned for, so it takes the 12px step and a dot that
    // anchors it, while the diagnostics chip keeps the label step.
    expect(declarations('.project-status.running')).toContain('font-size: var(--fs-evidence)')
    expect(live).toContain('.project-status.running::before')
  })

  it('the_state_chip_is_a_box_symmetric_about_its_own_label', () => {
    // Inline-flex aligns its baseline to the heading's, and the inherited 1.55 line height
    // then hangs four fifths of the pill under the text: measured on the real window the
    // fill ran 213–233 around a label at 217–227, six pixels below the glyphs and one
    // above, which reads as a sag. A one-line box with equal vertical padding is symmetric
    // about its label, so its centre lands on the heading's instead of under it.
    // The diagnostics chip is held to the same box rule: there the label already sits on
    // the neighbours' baseline (measured 0.0px), so only the box may move, never the text.
    for (const selector of ['.project-status.running', '.session-status']) {
      const chip = declarations(selector)
      expect(chip, `${selector}: 药丸不应继承 1.55 的行高`).toContain('line-height: 1')
      expect(
        chip.match(/padding:\s*\d+px\s+\d+px/),
        `${selector}: 上下内边距必须相等`,
      ).not.toBeNull()
    }
    // A badge is centred on the heading's glyphs, not baseline-aligned to them: measured on
    // the running row a 12px label shares the 15px heading's baseline, so its ink sits 1.5pt
    // low and the pill follows. The raise has to stay positive or the badge sags again.
    // Only the project row gets it: the diagnostics chip sits beside 11px text it must stay
    // on the line of.
    const raise = declarations('.project-status.running').match(/vertical-align:\s*([\d.]+)em/)
    expect(raise, '徽章要抬起，不是基线对齐').not.toBeNull()
    expect(Number(raise?.[1])).toBeGreaterThan(0)
    expect(declarations('.session-status')).not.toContain('vertical-align')
  })
})

describe('the field help card', () => {
  it('surface_is_the_paper_itself_in_light_and_one_step_up_in_dark', () => {
    // Mixing towards --text inverts with the theme: in light mode --text is dark, so the
    // bubble would read as a groove. Light side therefore takes the paper itself, and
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

/** contract: One whole @media block, nested braces included. */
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

describe('accessibility media queries', () => {
  it('prefers_contrast_more_lifts_secondary_ink_and_keeps_the_palette_choice', () => {
    // A higher-contrast request lifts secondary text and borders but must not change the
    // chosen palette: that would override an explicit user choice, and on a default value
    const block = mediaBlock('(prefers-contrast: more)')
    expect(block).toContain('--muted: var(--text)')
    expect(block).toContain('--placeholder: var(--text)')
    expect(block).toContain('--line: var(--line-strong)')
    expect(block).toContain('--line-faint: var(--line-strong)')
    expect(block).toContain(':root[data-palette]')
  })

  it('every_palette_swatch_paints_that_palette_accent_and_paper', () => {
    // The selector holds colours only, no names, so both halves must really be that
    // palette's: one is the accent it swaps, the other the paper it paints.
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
    // Under a Windows contrast theme author colours are overridden and only system
    // colour keywords are honoured (per spec), so remap tokens only.
    const block = mediaBlock('(forced-colors: active)')
    expect(block).toContain('--line: CanvasText')
    expect(block).toContain('--selected: Highlight')
    expect(block).toContain('--selected-text: HighlightText')
    expect(block).toContain('--accent: Highlight')
    expect(block).not.toContain('forced-color-adjust: none')
  })
})

describe('the style contract', () => {
  it('every_comment_closes_before_the_rule_it_sits_in', () => {
    // CSS comments do not nest: one missing */ silently swallows every rule up to the
    // next */, which is how the row's actions lost their lift above the click overlay.
    for (const [comment] of css.matchAll(/\/\*[\s\S]*?\*\//g)) {
      expect(comment).not.toMatch(/[{}]/)
    }
  })

  it('the_row_actions_stay_above_the_click_overlay', () => {
    // The title's ::after spans the summary, so the checkbox and the actions are lifted
    // above it: pressing the bin or Launch must not also be a click on the row. jsdom
    // does no hit testing, which is why the contract lives here.
    const actions = '.project-summary > .card-actions'
    expect(declared('position', '.project-summary')).toBe('relative')
    expect(declared('position', actions)).toBe('relative')
    expect(declared('z-index', actions)).toBe('1')
  })

  it('the_project_chevron_lets_the_click_through_to_the_row', () => {
    // The whole card row is clickable through a pseudo-element over the summary; opening
    // rotates the chevron, and transform creates a stacking context that lifts it above
    expect(declarations('.project-chevron')).toContain('pointer-events: none')
  })

  it('the_reorder_handle_is_a_target_at_the_floor_and_is_never_invisible', () => {
    // It is the only mouse path to reordering and it sits next to the row checkbox, so a
    // 16 px wide target that only exists under the pointer turns a click into a drag.
    expect(declared('width', '.drag-handle')).toBe('24px')
    expect(declared('height', '.drag-handle')).toBe('28px')
    expect(Number(declared('opacity', '.drag-handle'))).toBeGreaterThanOrEqual(0.5)
  })

  it('the_resting_reorder_handle_clears_the_non_text_contrast_floor', () => {
    // The grip is the pointer path to reordering; dimming it at rest must not take it below
    // the 3:1 non-text floor the rest of the controls already hold in every palette.
    const opacity = Number(declared('opacity', '.drag-handle'))
    const rootPaper = lightDark('--paper', ':root')
    const rootMuted = lightDark('--muted', ':root')
    for (const palette of PALETTES) {
      const paper = palette.surfaces?.['--paper'] ?? rootPaper
      const muted = palette.surfaces?.['--muted'] ?? rootMuted
      for (const scheme of ['light', 'dark'] as const) {
        expect(
          ratio(srgbMix(muted[scheme], paper[scheme], opacity * 100), paper[scheme]),
          `${palette.id}/${scheme} resting drag handle`,
        ).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('a_narrow_viewport_wraps_the_row_actions_instead_of_pushing_them_out', () => {
    // At the interface scale's 200 percent step the content column is roughly 306 CSS px.
    // The fixed parts of a row then leave the title no width at all, so it breaks one glyph
    // per line while the actions are painted past the window edge, where nothing can reach
    // them. The row folds instead.
    const narrow = breakpoint(700)
    expect(declaredIn(narrow, '.project-summary')).toContain('flex-wrap: wrap')
    expect(declaredIn(narrow, '.card-actions')).toContain('margin-inline-start: auto')
  })

  it('the_shortcut_switch_ends_its_row_behind_the_chord_group', () => {
    // The switch is the row's state, not a fourth button of the chord group: the group
    // keeps twelve pixels between its own controls and the switch stands eight clear of
    // the group, so a row reads as "these keys, then on or off".
    expect(declared('gap', '.shortcut-control')).toBe('12px')
    expect(declared('margin-inline-start', '.shortcut-control > .switch')).toBe('8px')
  })

  it('the_panel_hint_and_the_setting_state_stay_at_the_label_step', () => {
    // Both were the smallest copy in the app, under the 10 pt desktop floor, and the panel
    // hint is the only place the arrow, Enter and Escape keys are written down.
    expect(declared('font-size', '.quick-switch-hint')).toBe('var(--fs-label)')
    expect(declared('font-size', '.setting-state')).toBe('var(--fs-evidence)')
  })

  it('the_session_status_never_wraps_its_own_label', () => {
    // French and Spanish running states are two words; in the diagnostics row they wrapped
    // inside the pill ("En / cours") once the action buttons took their share of the line.
    expect(declarations('.session-status')).toContain('white-space: nowrap')
  })

  it('the_sas_path_field_keeps_room_for_the_full_path_before_buttons_wrap', () => {
    // The shipped path needs 352 px at 12 px Cascadia Mono. A shrinkable 300 px basis let
    // the button row squeeze it below that, clipping the end to "sas.e" in Korean and
    // Spanish. The field holds its 32em basis and the buttons move to the next line instead.
    const input = declarations('.path-control input')
    expect(input).toContain('flex: 1 0 32em')
    expect(input).toContain('max-width: min(100%, 460px)')
    expect(declarations('.path-control')).toContain('flex-wrap: wrap')
  })

  it('the_field_help_button_reaches_the_desktop_minimum_hit_area', () => {
    // HIG Accessibility › Mobility: desktop controls default to 28 by 28 pt and never
    // drop below 20 by 20 pt; the circled question was a 16 px square in six places.
    for (const side of ['width', 'height']) {
      const value = declared(side, '.help-button')
      expect(value, `.help-button ${side}`).toMatch(/^\d+px$/)
      expect(Number.parseInt(value ?? '0', 10), `.help-button ${side}`).toBeGreaterThanOrEqual(20)
    }
  })

  it('the_active_select_option_draws_its_own_accent_ring', () => {
    // Hover soft is a 5% accent tint (1.06–1.08:1 on paper), too quiet for the keyboard
    // cursor; the accent ring clears 3:1 in every palette via the accent-on-paper contract.
    const active = declarations('.select-menu-option.active')
    expect(active).toMatch(/(?:box-shadow|outline):[^;]*var\(--accent\)/)
  })

  it('the_storage_bar_separates_adjacent_segments_with_the_paper', () => {
    // SASUSER blue against the log accent is 1.28:1 and the neutral against the blue is
    // 1.37:1, so touching fills merge; a 1 px paper stroke reads as a gap at any width.
    const part = declarations('.storage-bar-part')
    expect(part).toContain('stroke: var(--paper)')
    expect(part).toContain('vector-effect: non-scaling-stroke')
  })

  it('setting_rows_lead_with_an_accent_icon_column_centered_on_the_label', () => {
    const label = declarations('.setting-label')
    expect(label).toContain('grid-template-columns: 16px minmax(0, 1fr)')
    expect(label).toContain('column-gap: 12px')
    expect(label).toContain('align-items: center')
    expect(declarations('.setting-icon')).toContain('color: var(--accent)')
  })

  it('a_narrow_settings_row_still_stacks_into_one_column', () => {
    const narrow = breakpoint(760)
    expect(declaredIn(narrow, '.setting-row.wide')).toContain(
      'grid-template-columns: minmax(0, 1fr)',
    )
    expect(declaredIn(narrow, '.setting-control')).toContain('justify-content: flex-start')
  })
})
