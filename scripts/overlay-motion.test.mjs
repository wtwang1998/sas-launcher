import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { QuickSwitch } from '../src/QuickSwitch'
import { I18nProvider } from '../src/i18n/provider'

// The drawer reveal is Web Animation geometry over real layout height, so only a
// real Chromium can verify the 75% start, spring overshoot, content slide, fade
// and cleanup afterwards.
const ROOT = resolve(import.meta.dirname, '..')
const SHEET = readFileSync(join(ROOT, 'src/style.css'), 'utf8')
const TIMEOUT_MS = 60_000
const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  process.env.LOCALAPPDATA &&
    join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean)

function browser() {
  for (const candidate of CANDIDATES) {
    if (existsSync(candidate)) return candidate
  }
  throw new Error(`no Chromium found; set CHROME_PATH (looked at ${CANDIDATES.join(', ')})`)
}

function bundleMotion(outfile) {
  const result = spawnSync(
    process.execPath,
    [
      join(ROOT, 'node_modules/esbuild/bin/esbuild'),
      join(ROOT, 'src/lib/overlay-motion.ts'),
      '--bundle',
      '--format=iife',
      '--global-name=OverlayMotion',
      '--platform=browser',
      `--outfile=${outfile}`,
    ],
    { encoding: 'utf8', timeout: TIMEOUT_MS },
  )
  if (result.status !== 0) {
    throw new Error(`could not bundle overlay motion: ${result.stderr || result.error}`)
  }
}

const PROBE = [
  "window.addEventListener('load', () => {",
  "  const surface = document.querySelector('.quick-switch')",
  "  const content = document.querySelector('.quick-switch-body')",
  '  const fullHeight = surface.getBoundingClientRect().height',
  '  const reduced = __REDUCED_MOTION__',
  '  const state = () => {',
  '    const style = getComputedStyle(surface)',
  '    const transform = getComputedStyle(content).transform',
  '    let contentY = 0',
  '    const matrix = /matrix\\(([^)]+)\\)/.exec(transform)',
  "    if (matrix) contentY = Number(matrix[1].split(',')[5])",
  '    return {',
  '      height: surface.getBoundingClientRect().height,',
  '      opacity: Number(style.opacity),',
  '      contentY,',
  '      heightStyle: style.height,',
  '      transform,',
  '    }',
  '  }',
  '  const probe = { fullHeight, reduced, showFallbackMs: OverlayMotion.OVERLAY_MOTION.showFallbackMs }',
  '  const open = OverlayMotion.revealOverlayMotion(surface, content, fullHeight, reduced)',
  '  probe.open = Boolean(open)',
  '  if (open) {',
  '    open.pause()',
  '    const surfaceTiming = open.surface.effect.getTiming()',
  '    const contentTiming = open.content.effect.getTiming()',
  '    probe.openDuration = surfaceTiming.duration',
  '    probe.contentDuration = contentTiming.duration',
  '    open.seek(0); probe.at0 = state()',
  '    open.seek(160); probe.at160 = state()',
  '    open.seek(400); probe.at400 = state()',
  '    let peak = 0',
  '    let peakAt = 0',
  '    for (let ms = 0; ms <= 400; ms += 4) {',
  '      open.seek(ms)',
  '      const h = surface.getBoundingClientRect().height',
  '      if (h > peak) { peak = h; peakAt = ms }',
  '    }',
  '    probe.peak = peak',
  '    probe.peakAt = peakAt',
  '    open.seek(0)',
  '    open.cancel()',
  '    probe.afterCancel = state()',
  '  }',
  '  const reopen = OverlayMotion.reopenOverlayMotion(surface, content, fullHeight, Math.round(fullHeight * 0.9), 0.5, reduced)',
  '  probe.reopen = Boolean(reopen)',
  '  if (reopen) {',
  '    reopen.pause()',
  '    probe.reopenDuration = reopen.surface.effect.getTiming().duration',
  '    reopen.seek(0); probe.reopen0 = state()',
  '    reopen.seek(400); probe.reopen400 = state()',
  '    let reopenPeak = 0',
  '    for (let ms = 0; ms <= 400; ms += 4) {',
  '      reopen.seek(ms)',
  '      reopenPeak = Math.max(reopenPeak, surface.getBoundingClientRect().height)',
  '    }',
  '    probe.reopenPeak = reopenPeak',
  '    reopen.cancel()',
  '  }',
  '  const close = OverlayMotion.concealOverlayMotion(surface, content, fullHeight, fullHeight, 1, reduced)',
  '  probe.close = Boolean(close)',
  '  if (close) {',
  '    close.pause()',
  '    probe.closeDuration = close.surface.effect.getTiming().duration',
  '    close.seek(0); probe.close0 = state()',
  '    close.seek(70); probe.close70 = state()',
  '    close.seek(140); probe.close140 = state()',
  '    close.cancel()',
  '  }',
  '  const shortHeight = Math.round(fullHeight * 0.4)',
  '  const short = OverlayMotion.concealOverlayMotion(surface, content, shortHeight, shortHeight, 1, reduced)',
  '  probe.short = Boolean(short)',
  '  if (short) {',
  '    short.pause()',
  '    short.seek(0); probe.short0 = state()',
  '    short.seek(70); probe.short70 = state()',
  '    short.seek(140); probe.short140 = state()',
  '    short.cancel()',
  '  }',
  '  const partialHeight = Math.round(fullHeight * 0.8)',
  '  const mid = OverlayMotion.concealOverlayMotion(surface, content, fullHeight, partialHeight, 1, reduced)',
  '  probe.mid = Boolean(mid)',
  '  if (mid) {',
  '    mid.pause()',
  '    mid.seek(0); probe.mid0 = state()',
  '    mid.seek(140); probe.mid140 = state()',
  '    mid.cancel()',
  '  }',
  "  document.getElementById('out').textContent = JSON.stringify(probe)",
  '})',
].join('\n')

function markup() {
  return renderToStaticMarkup(
    createElement(
      I18nProvider,
      { language: 'en' },
      createElement(QuickSwitch, {
        entries: [{ id: 'a', name: 'Cardio study', startedAt: 1_000 }],
        now: 92_000,
      }),
    ),
  )
}

function probe(reducedMotion) {
  const bin = browser()
  const dir = mkdtempSync(join(tmpdir(), 'sas-launcher-overlay-motion-'))
  try {
    writeFileSync(join(dir, 'sheet.css'), SHEET)
    bundleMotion(join(dir, 'motion.js'))
    const html = `<!doctype html>
<html lang="en" data-view="overlay"><head><meta charset="utf-8">
<link rel="stylesheet" href="sheet.css">
<style>html,body{margin:0;padding:0;overflow:hidden;background:transparent}</style>
</head><body data-view="overlay"><div id="root">${markup()}</div><pre id="out">pending</pre>
<script src="motion.js"></script><script>${PROBE.replace('__REDUCED_MOTION__', String(reducedMotion))}</script></body></html>`
    writeFileSync(join(dir, 'page.html'), html)
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${join(dir, 'profile')}`,
      '--window-size=712,900',
      '--virtual-time-budget=4000',
      '--dump-dom',
    ]
    if (reducedMotion) args.push('--force-prefers-reduced-motion')
    args.push(pathToFileURL(join(dir, 'page.html')).href)
    const result = spawnSync(bin, args, { encoding: 'utf8', timeout: TIMEOUT_MS })
    if (result.error || result.status === null) {
      throw new Error(`Chromium did not finish: ${String(result.error ?? 'killed')}`)
    }
    const out = /<pre id="out">([\s\S]*?)<\/pre>/.exec(result.stdout || '')?.[1]?.trim() ?? ''
    if (!out || out === 'pending') {
      throw new Error(`the page reported nothing\n${(result.stderr || '').slice(0, 600)}`)
    }
    return JSON.parse(out.replace(/&quot;/g, '"'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

it(
  'the_panel_slides_down_from_a_top_anchored_drawer_with_a_spring',
  () => {
    const result = probe(false)
    expect(result.reduced).toBe(false)
    const full = result.fullHeight
    expect(result.open).toBe(true)
    expect(result.showFallbackMs).toBeGreaterThan(520)
    expect(result.openDuration).toBe(400)
    expect(result.contentDuration).toBe(400)

    expect(result.at0.height).toBeCloseTo(full * 0.75, 0)
    expect(result.at0.contentY).toBeCloseTo(-full * 0.25, 0)
    expect(result.at0.opacity).toBeCloseTo(0, 2)
    expect(result.at160.opacity).toBeCloseTo(1, 2)
    expect(result.at160.height).toBeGreaterThan(result.at0.height)
    expect(result.at160.contentY).toBeCloseTo(result.at160.height - full, 0)
    expect(result.at400.height).toBeCloseTo(full, 0)
    expect(result.at400.contentY).toBeCloseTo(0, 0)
    expect(result.at400.opacity).toBeCloseTo(1, 2)

    const overshoot = (result.peak - full) / (full - full * 0.75)
    expect(overshoot).toBeGreaterThan(0.05)
    expect(overshoot).toBeLessThan(0.09)
    expect(result.peakAt).toBeGreaterThan(80)
    expect(result.peakAt).toBeLessThan(260)

    expect(result.afterCancel.height).toBeCloseTo(full, 0)
    expect(result.afterCancel.opacity).toBeCloseTo(1, 2)
    expect(result.afterCancel.transform).toBe('none')
    expect(result.reopen).toBe(true)
    expect(result.reopenDuration).toBe(400)
    expect(result.reopen0.height).toBeCloseTo(full * 0.9, 0)
    expect(result.reopen0.contentY).toBeCloseTo(-full * 0.1, 0)
    expect(result.reopen0.opacity).toBeCloseTo(0.5, 2)
    expect(result.reopen400.height).toBeCloseTo(full, 0)
    expect(result.reopen400.contentY).toBeCloseTo(0, 0)
    expect(result.reopen400.opacity).toBeCloseTo(1, 2)
    expect(result.reopenPeak).toBeGreaterThan(full)
    expect(result.reopenPeak).toBeLessThan(full * 1.02)
  },
  TIMEOUT_MS + 10_000,
)

it(
  'the_panel_folds_back_up_over_140ms_with_ease_in_and_fade_out',
  () => {
    const result = probe(false)
    const full = result.fullHeight
    expect(result.close).toBe(true)
    expect(result.closeDuration).toBe(140)
    expect(result.close0.height).toBeCloseTo(full, 0)
    expect(result.close0.opacity).toBeCloseTo(1, 2)
    expect(result.close70.height).toBeCloseTo(full * 0.9625, 0)
    expect(result.close70.contentY).toBeCloseTo(result.close70.height - full, 0)
    expect(result.close70.opacity).toBeCloseTo(0.25, 2)
    expect(result.close140.height).toBeCloseTo(full * 0.85, 0)
    expect(result.close140.opacity).toBeCloseTo(0, 2)
    expect(result.short).toBe(true)
    const short = Math.round(full * 0.4)
    expect(result.short0.height).toBeCloseTo(short, 0)
    expect(result.short0.contentY).toBeCloseTo(0, 0)
    expect(result.short70.height).toBeCloseTo(short * 0.9625, 0)
    expect(result.short70.height).toBeLessThanOrEqual(short)
    expect(result.short70.contentY).toBeCloseTo(result.short70.height - short, 0)
    expect(result.short140.height).toBeCloseTo(short * 0.85, 0)
    expect(result.mid).toBe(true)
    const partial = Math.round(full * 0.8)
    expect(result.mid0.height).toBeCloseTo(partial, 0)
    expect(result.mid0.contentY).toBeCloseTo(partial - full, 0)
    expect(result.mid140.height).toBeCloseTo(full * 0.85, 0)
  },
  TIMEOUT_MS + 10_000,
)

it(
  'reduced_motion_skips_the_drawer_animation',
  () => {
    const result = probe(true)
    expect(result.reduced).toBe(true)
    expect(result.open).toBe(false)
    expect(result.close).toBe(false)
    expect(result.reopen).toBe(false)
  },
  TIMEOUT_MS + 10_000,
)
