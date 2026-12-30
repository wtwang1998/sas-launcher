import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, it } from 'vitest'

// jsdom has no layout engine, so a select trigger that sits inside a wider wrapper
// still passes every page test while its visible edge stops short of the column
// edge. This probe renders the real Settings page in Chromium against the shipped
// stylesheet and measures the right edge of every control against its row.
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

const ENTRY = [
  "import { createRoot } from 'react-dom/client'",
  "import { Settings } from '../../src/pages/Settings'",
  "import { I18nProvider } from '../../src/i18n/provider'",
  "import { makeView } from '../../src/test/fixtures'",
  '',
  'const view = makeView({',
  "  themePreference: 'system',",
  "  zoom: '100',",
  "  languagePreference: 'system',",
  "  palette: 'teal',",
  '})',
  'const noop = () => {}',
  'const asyncNoop = async () => {}',
  "createRoot(document.getElementById('root')).render(",
  '  <I18nProvider language="zh-Hans">',
  '    <main className="content">',
  '      <Settings',
  '        view={view}',
  '        busy={false}',
  '        notice={null}',
  '        onDismissNotice={noop}',
  '        onTheme={noop}',
  '        onPalette={noop}',
  '        onZoom={noop}',
  '        onLanguage={noop}',
  '        onSavePath={asyncNoop}',
  '        onBrowse={noop}',
  '        onAutoDetect={asyncNoop}',
  '        onStartup={noop}',
  '        onStartMinimized={noop}',
  '        onCloseToTray={noop}',
  '        onCheckUpdatesOnStart={noop}',
  '        onSessionRetention={noop}',
  '        onClearRecords={noop}',
  '        onShortcut={noop}',
  '        onShortcutEnabled={noop}',
  '      />',
  '    </main>',
  '  </I18nProvider>,',
  ')',
].join('\n')

let bundled = null
function clientSource() {
  if (bundled !== null) return bundled
  mkdirSync(join(ROOT, '.agents'), { recursive: true })
  const dir = mkdtempSync(join(ROOT, '.agents', 'settings-layout-'))
  try {
    const entry = join(dir, 'entry.tsx')
    const outfile = join(dir, 'client.js')
    writeFileSync(entry, ENTRY)
    const result = spawnSync(
      process.execPath,
      [
        join(ROOT, 'node_modules/esbuild/bin/esbuild'),
        entry,
        '--bundle',
        '--format=iife',
        '--platform=browser',
        '--define:process.env.NODE_ENV="production"',
        '--log-level=error',
        `--outfile=${outfile}`,
      ],
      { encoding: 'utf8', timeout: TIMEOUT_MS },
    )
    if (result.status !== 0) {
      throw new Error(`could not bundle the probe client: ${result.stderr || result.error}`)
    }
    bundled = readFileSync(outfile, 'utf8')
    return bundled
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

function decode(text) {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

function settingsProbe() {
  const out = document.getElementById('out')
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const waitFor = async (predicate, label) => {
    for (let i = 0; i < 200; i += 1) {
      const value = predicate()
      if (value) return value
      await wait(20)
    }
    throw new Error(`timed out waiting for ${label}`)
  }
  const round = (value) => Math.round(value * 100) / 100
  ;(async () => {
    try {
      await waitFor(() => document.querySelector('.setting-row'), 'the settings rows')
      await wait(120)
      const controlsFor = (row) =>
        [...row.querySelectorAll('button, .palette-swatch')].filter((element) => {
          const box = element.getBoundingClientRect()
          const style = getComputedStyle(element)
          return box.width > 0 && box.height > 0 && style.visibility !== 'hidden'
        })
      const rows = [...document.querySelectorAll('.setting-row')].map((row, index) => {
        const control = row.querySelector('.setting-control')
        const boxes = controlsFor(row).map((element) => element.getBoundingClientRect())
        const label = row.querySelector('.setting-label')
        const icon = label?.querySelector(':scope > svg')
        const text = label?.querySelector('.setting-text')
        const iconBox = icon?.getBoundingClientRect()
        const textBox = text?.getBoundingClientRect()
        return {
          index,
          label: row.querySelector('.setting-label')?.textContent?.trim().slice(0, 30) ?? '',
          controlRight: round(control.getBoundingClientRect().right),
          rowRight: round(row.getBoundingClientRect().right),
          maxControlRight: boxes.length ? round(Math.max(...boxes.map((box) => box.right))) : null,
          controlCount: boxes.length,
          iconLeft: iconBox && iconBox.width > 0 ? round(iconBox.left) : null,
          iconCenterY:
            iconBox && iconBox.width > 0 ? round((iconBox.top + iconBox.bottom) / 2) : null,
          iconWidth: iconBox && iconBox.width > 0 ? round(iconBox.width) : null,
          iconHeight: iconBox && iconBox.width > 0 ? round(iconBox.height) : null,
          textLeft: textBox ? round(textBox.left) : null,
          textCenterY: textBox ? round((textBox.top + textBox.bottom) / 2) : null,
          labelLeft: label ? round(label.getBoundingClientRect().left) : null,
        }
      })
      const selects = [...document.querySelectorAll('.select-menu')].map((wrapper) => {
        const trigger = wrapper.querySelector('.select-menu-trigger')
        return {
          label:
            trigger?.getAttribute('aria-label') ||
            wrapper.querySelector('.select-menu-value')?.textContent?.trim() ||
            '',
          wrapperRight: round(wrapper.getBoundingClientRect().right),
          triggerRight: round(trigger?.getBoundingClientRect().right ?? Number.NaN),
        }
      })
      out.textContent = JSON.stringify({ ok: true, rows, selects })
    } catch (error) {
      out.textContent = JSON.stringify({ ok: false, error: String(error?.message ?? error) })
    }
  })()
}

function runPage(width, height) {
  const bin = browser()
  const dir = mkdtempSync(join(tmpdir(), 'sas-launcher-settings-layout-'))
  try {
    writeFileSync(join(dir, 'sheet.css'), SHEET)
    writeFileSync(join(dir, 'client.js'), clientSource())
    const html = `<!doctype html>
<html lang="zh-Hans"><head><meta charset="utf-8">
<link rel="stylesheet" href="sheet.css">
<style>html,body{margin:0;padding:0;background:#f7f7f7}</style>
</head><body><div id="root"></div><pre id="out" hidden>pending</pre>
<script src="client.js"></script><script>(${settingsProbe.toString()})()</script></body></html>`
    writeFileSync(join(dir, 'page.html'), html)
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
        `--window-size=${width},${height}`,
        '--virtual-time-budget=8000',
        '--dump-dom',
        pathToFileURL(join(dir, 'page.html')).href,
      ],
      { encoding: 'utf8', timeout: TIMEOUT_MS },
    )
    if (result.error || result.status === null) {
      throw new Error(`Chromium did not finish: ${String(result.error ?? 'killed')}`)
    }
    const raw = /<pre id="out"[^>]*>([\s\S]*?)<\/pre>/.exec(result.stdout || '')?.[1]?.trim() ?? ''
    if (!raw || raw === 'pending') {
      throw new Error(`the probe reported nothing\n${(result.stderr || '').slice(0, 600)}`)
    }
    return JSON.parse(decode(raw))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

it('every_setting_row_control_ends_on_the_row_right_edge', () => {
  const result = runPage(1280, 900)
  expect(result.ok, result.error).toBe(true)
  expect(result.rows.length, JSON.stringify(result)).toBeGreaterThanOrEqual(9)
  for (const row of result.rows) {
    expect(row.controlCount, JSON.stringify(row)).toBeGreaterThan(0)
    expect(
      Math.abs(row.maxControlRight - row.controlRight),
      `row ${row.index} (${row.label}) misses the right edge: ${JSON.stringify(row)}`,
    ).toBeLessThan(0.5)
    expect(Math.abs(row.controlRight - row.rowRight), JSON.stringify(row)).toBeLessThan(0.5)
  }
  expect(result.selects.length, JSON.stringify(result.selects)).toBeGreaterThanOrEqual(5)
  for (const select of result.selects) {
    expect(
      Math.abs(select.triggerRight - select.wrapperRight),
      `select "${select.label}" does not fill its wrapper: ${JSON.stringify(select)}`,
    ).toBeLessThan(0.5)
  }
}, 70_000)

it('every_setting_row_icon_is_centered_on_its_label_block_in_one_column', () => {
  const result = runPage(1280, 900)
  expect(result.ok, result.error).toBe(true)
  expect(result.rows.length, JSON.stringify(result)).toBeGreaterThanOrEqual(9)
  const iconLefts = new Set()
  for (const row of result.rows) {
    expect(
      row.iconLeft,
      `row ${row.index} (${row.label}) has no leading icon: ${JSON.stringify(row)}`,
    ).not.toBeNull()
    expect(
      Math.abs(row.iconLeft - row.labelLeft),
      `row ${row.index} (${row.label}) icon leaves the label column: ${JSON.stringify(row)}`,
    ).toBeLessThan(0.5)
    expect(row.textLeft, JSON.stringify(row)).toBeGreaterThan(row.iconLeft)
    expect(row.iconWidth, JSON.stringify(row)).toBe(20)
    expect(row.iconHeight, JSON.stringify(row)).toBe(20)
    expect(
      Math.abs(row.iconCenterY - row.textCenterY),
      `row ${row.index} (${row.label}) icon is not centered on the label block: ${JSON.stringify(row)}`,
    ).toBeLessThanOrEqual(1)
    iconLefts.add(row.iconLeft)
  }
  expect(
    iconLefts.size,
    `setting row icons do not share one column: ${JSON.stringify(result.rows.map((row) => row.iconLeft))}`,
  ).toBe(1)
}, 70_000)
