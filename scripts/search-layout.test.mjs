import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, it } from 'vitest'

// jsdom has no layout engine, so a field that grows when its clear button mounts
// only shows up in a real Chromium against the shipped stylesheet and the real
// components. Each probe renders the real component, types with a real input event
// and measures the boxes the reader sees.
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
  "import { useState } from 'react'",
  "import { createRoot } from 'react-dom/client'",
  "import { ProjectSearch } from '../../src/components/ProjectSearch'",
  "import { QuickSwitch } from '../../src/QuickSwitch'",
  "import { I18nProvider } from '../../src/i18n/provider'",
  '',
  'function ProjectsStage() {',
  "  const [query, setQuery] = useState('')",
  '  return (',
  '    <>',
  "      <ProjectSearch query={query} onChange={setQuery} onClear={() => setQuery('')} />",
  '      <div id="next-row" />',
  '    </>',
  '  )',
  '}',
  '',
  'const QUICK_ENTRIES = [',
  "  { id: 'a', name: 'Cardio study A', startedAt: 1000 },",
  "  { id: 'b', name: 'Cardio study B', startedAt: 1000 },",
  "  { id: 'c', name: 'Cardio study C', startedAt: 1000 },",
  ']',
  '',
  "const subject = new URLSearchParams(location.search).get('subject')",
  "createRoot(document.getElementById('root')).render(",
  "  subject === 'quick' ? (",
  '    <I18nProvider language="en">',
  '      <QuickSwitch entries={QUICK_ENTRIES} now={92000} />',
  '    </I18nProvider>',
  '  ) : (',
  '    <I18nProvider language="zh-Hans">',
  '      <ProjectsStage />',
  '    </I18nProvider>',
  '  ),',
  ')',
].join('\n')

let bundled = null
function clientSource() {
  if (bundled !== null) return bundled
  mkdirSync(join(ROOT, '.agents'), { recursive: true })
  const dir = mkdtempSync(join(ROOT, '.agents', 'search-layout-'))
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

function projectsProbe() {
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
      const shell = await waitFor(
        () => document.querySelector('.project-search'),
        'the search shell',
      )
      const input = await waitFor(
        () => document.querySelector('.project-search-field'),
        'the search input',
      )
      const nextRow = document.getElementById('next-row')
      const measure = () => ({
        shellHeight: round(shell.getBoundingClientRect().height),
        nextTop: round(nextRow.getBoundingClientRect().top),
        clear: Boolean(shell.querySelector('.icon-button')),
      })
      const states = {}
      states.empty = measure()
      input.focus()
      await wait(40)
      states.focused = measure()
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
      setter.call(input, 'yd')
      input.dispatchEvent(new Event('input', { bubbles: true }))
      const clear = await waitFor(() => shell.querySelector('.icon-button'), 'the clear button')
      await wait(40)
      const chip = clear.getBoundingClientRect()
      const middle = chip.top + chip.height / 2
      const hitsClear = (x) => {
        const hit = document.elementFromPoint(x, middle)
        return Boolean(hit && (hit === clear || clear.contains(hit)))
      }
      states.typed = {
        ...measure(),
        chipWidth: round(chip.width),
        chipHeight: round(chip.height),
        hitOutsideChip: hitsClear(chip.left - 3),
        missOutsideHitArea: hitsClear(chip.left - 6),
      }
      clear.click()
      await waitFor(() => !shell.querySelector('.icon-button'), 'the clear button to unmount')
      await wait(40)
      states.cleared = measure()
      out.textContent = JSON.stringify({ ok: true, states })
    } catch (error) {
      out.textContent = JSON.stringify({ ok: false, error: String(error?.message ?? error) })
    }
  })()
}

function quickProbe() {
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
      const card = await waitFor(
        () => document.querySelector('.quick-switch'),
        'the quick switch card',
      )
      const field = await waitFor(
        () => document.querySelector('.quick-switch-field'),
        'the quick switch field',
      )
      const input = await waitFor(
        () => document.querySelector('.quick-switch-search'),
        'the quick switch input',
      )
      const list = await waitFor(
        () => document.querySelector('.quick-switch-list'),
        'the quick switch list',
      )
      const hint = await waitFor(
        () => document.querySelector('.quick-switch-hint'),
        'the quick switch hint',
      )
      const measure = () => {
        const box = card.getBoundingClientRect()
        return {
          fieldHeight: round(field.getBoundingClientRect().height),
          listTop: round(list.getBoundingClientRect().top),
          listBottom: round(list.getBoundingClientRect().bottom),
          hintBottom: round(hint.getBoundingClientRect().bottom),
          cardBottom: round(box.bottom),
          rows: list.querySelectorAll('.quick-switch-row').length,
          clear: Boolean(field.querySelector('.icon-button')),
          viewportHeight: innerHeight,
        }
      }
      await wait(120)
      const empty = measure()
      input.focus()
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
      setter.call(input, 'car')
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await waitFor(() => field.querySelector('.icon-button'), 'the quick switch clear button')
      await wait(150)
      const typed = measure()
      out.textContent = JSON.stringify({ ok: true, empty, typed })
    } catch (error) {
      out.textContent = JSON.stringify({ ok: false, error: String(error?.message ?? error) })
    }
  })()
}

function runPage({ probe, width, height, overlay, subject = 'projects' }) {
  const bin = browser()
  const dir = mkdtempSync(join(tmpdir(), 'sas-launcher-search-layout-'))
  try {
    writeFileSync(join(dir, 'sheet.css'), SHEET)
    writeFileSync(join(dir, 'client.js'), clientSource())
    const html = overlay
      ? `<!doctype html>
<html lang="en" data-view="overlay"><head><meta charset="utf-8">
<link rel="stylesheet" href="sheet.css">
<style>html,body{margin:0;padding:0;overflow:hidden;background:transparent}</style>
</head><body data-view="overlay"><div id="root"></div><pre id="out" hidden>pending</pre>
<script src="client.js"></script><script>(${probe.toString()})()</script></body></html>`
      : `<!doctype html>
<html lang="zh-Hans"><head><meta charset="utf-8">
<link rel="stylesheet" href="sheet.css">
<style>html,body{margin:0;padding:0;background:#f7f7f7}</style>
</head><body><div id="root"></div><pre id="out" hidden>pending</pre>
<script src="client.js"></script><script>(${probe.toString()})()</script></body></html>`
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
        `${pathToFileURL(join(dir, 'page.html')).href}?subject=${subject}`,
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

it('the_projects_search_shell_and_the_list_below_keep_their_place_through_a_search', () => {
  const result = runPage({ probe: projectsProbe, width: 1280, height: 900 })
  expect(result.ok, result.error).toBe(true)
  const { states } = result
  expect(states.empty.clear).toBe(false)
  expect(states.typed.clear).toBe(true)
  expect(states.typed.chipWidth, JSON.stringify(states.typed)).toBeCloseTo(24, 0)
  expect(states.typed.chipHeight, JSON.stringify(states.typed)).toBeCloseTo(24, 0)
  expect(states.typed.hitOutsideChip, JSON.stringify(states.typed)).toBe(true)
  expect(states.typed.missOutsideHitArea, JSON.stringify(states.typed)).toBe(false)
  for (const name of ['focused', 'typed', 'cleared']) {
    expect(
      Math.abs(states[name].shellHeight - states.empty.shellHeight),
      `${name} changed the shell height: ${JSON.stringify(states)}`,
    ).toBeLessThan(0.25)
    expect(
      Math.abs(states[name].nextTop - states.empty.nextTop),
      `${name} moved the first row below the search: ${JSON.stringify(states)}`,
    ).toBeLessThan(0.25)
  }
}, 70_000)

it('typing_in_the_quick_switch_keeps_the_field_and_the_footer_in_place', () => {
  const result = runPage({
    subject: 'quick',
    overlay: true,
    probe: quickProbe,
    width: 752,
    height: 418,
  })
  expect(result.ok, result.error).toBe(true)
  const { empty, typed } = result
  expect(empty.clear).toBe(false)
  expect(typed.clear).toBe(true)
  expect(empty.rows).toBe(3)
  expect(typed.rows).toBe(3)
  expect(
    Math.abs(typed.fieldHeight - empty.fieldHeight),
    `typing changed the quick switch field height: ${JSON.stringify(result)}`,
  ).toBeLessThan(0.25)
  expect(
    Math.abs(typed.hintBottom - empty.hintBottom),
    `typing moved the quick switch footer: ${JSON.stringify(result)}`,
  ).toBeLessThan(0.25)
  expect(
    Math.abs(typed.listTop - empty.listTop),
    `typing moved the quick switch list: ${JSON.stringify(result)}`,
  ).toBeLessThan(0.25)
  expect(
    Math.abs(typed.cardBottom - empty.cardBottom),
    `typing grew the quick switch card: ${JSON.stringify(result)}`,
  ).toBeLessThan(0.25)
  // Three rows reserve a 318px window in overlay_height; the 418px browser window
  // leaves room for that viewport, so the card's bottom stays on screen below.
  expect(empty.viewportHeight, JSON.stringify(result)).toBeGreaterThanOrEqual(318)
  expect(typed.cardBottom, JSON.stringify(result)).toBeLessThanOrEqual(typed.viewportHeight)
}, 70_000)
