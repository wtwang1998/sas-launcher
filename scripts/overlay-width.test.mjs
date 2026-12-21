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

// jsdom has no layout engine, so the card's width contract has to run in a real
// Chromium against the shipped stylesheet and the real component markup.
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

const PROBE = [
  "window.addEventListener('load', () => {",
  "  const rows = [...document.querySelectorAll('[data-key]')].map((stage) => {",
  "    const card = stage.querySelector('.quick-switch')",
  '    const width = card.getBoundingClientRect().width',
  "    const measuring = card.hasAttribute('data-measuring') ? 'yes' : 'no'",
  "    return [stage.getAttribute('data-key'), width.toFixed(2), measuring, window.innerWidth].join('|')",
  '  })',
  "  document.getElementById('out').textContent = rows.join('\\n')",
  '})',
].join('\n')

function panel(entries, measuring) {
  return renderToStaticMarkup(
    createElement(
      I18nProvider,
      { language: 'en' },
      createElement(QuickSwitch, {
        entries,
        now: 92_000,
        ...(measuring ? { onMeasured: () => {} } : {}),
      }),
    ),
  )
}

const shortEntries = [{ id: 'a', name: 'Cardio study', startedAt: 1_000 }]
const mediumEntries = [
  {
    id: 'm',
    name: 'Clinical data cleaning and cardiovascular analysis study for a long running cohort 2026',
    startedAt: 1_000,
  },
]
const longEntries = [
  {
    id: 'l',
    name: 'Cardio study with a deliberately long project name that should reach the maximum card width and then truncate with an ellipsis',
    startedAt: 1_000,
  },
]

const SCENARIOS = [
  ['short measuring', panel(shortEntries, true)],
  ['medium measuring', panel(mediumEntries, true)],
  ['long measuring', panel(longEntries, true)],
  ['full final', panel([...longEntries, ...shortEntries], false)],
  ['filtered final', panel(shortEntries, false)],
]

function page() {
  const stages = SCENARIOS.map(([key, markup]) => `<div data-key="${key}">${markup}</div>`).join(
    '\n',
  )
  return `<!doctype html>
<html lang="en" data-view="overlay">
<head><meta charset="utf-8"><link rel="stylesheet" href="sheet.css">
<style>html,body{margin:0;padding:0;overflow:hidden;background:transparent}</style>
</head>
<body data-view="overlay"><div id="root">${stages}</div><pre id="out">pending</pre>
<script>${PROBE}</script></body></html>`
}

function measure() {
  const bin = browser()
  const dir = mkdtempSync(join(tmpdir(), 'sas-launcher-overlay-width-'))
  try {
    writeFileSync(join(dir, 'sheet.css'), SHEET)
    writeFileSync(join(dir, 'page.html'), page())
    const result = spawnSync(
      bin,
      [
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
        pathToFileURL(join(dir, 'page.html')).href,
      ],
      { encoding: 'utf8', timeout: TIMEOUT_MS },
    )
    if (result.error || result.status === null) {
      throw new Error(
        `Chromium did not finish in ${TIMEOUT_MS} ms: ${String(result.error ?? 'killed')}`,
      )
    }
    const out = /<pre id="out">([\s\S]*?)<\/pre>/.exec(result.stdout || '')?.[1]?.trim() ?? ''
    if (!out || out === 'pending') {
      throw new Error(`the page reported nothing\n${(result.stderr || '').slice(0, 600)}`)
    }
    return Object.fromEntries(
      out.split('\n').map((line) => {
        const [key, width, measuring, viewport] = line.split('|')
        return [key, { width: Number(width), measuring, viewport: Number(viewport) }]
      }),
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

let measuredWidths = null
function widths() {
  measuredWidths ??= measure()
  return measuredWidths
}

it(
  'the_overlay_card_measures_content_between_its_floor_and_ceiling',
  () => {
    const result = widths()
    expect(result['short measuring'].measuring).toBe('yes')
    expect(result['short measuring'].width).toBeCloseTo(460, 0)
    expect(result['medium measuring'].measuring).toBe('yes')
    expect(result['medium measuring'].width).toBeGreaterThan(460)
    expect(result['medium measuring'].width).toBeLessThan(640)
    expect(result['long measuring'].measuring).toBe('yes')
    expect(result['long measuring'].width).toBeCloseTo(640, 0)
  },
  TIMEOUT_MS + 10_000,
)

it(
  'the_refined_card_fills_its_final_window_and_filtering_does_not_change_that_width',
  () => {
    const result = widths()
    const expected = result['full final'].viewport - 112
    expect(result['full final'].width).toBeCloseTo(expected, 0)
    expect(result['filtered final'].width).toBeCloseTo(result['full final'].width, 0)
  },
  TIMEOUT_MS + 10_000,
)
