import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, it } from 'vitest'

// jsdom has no layout, so a hidden absolutely positioned label that sits below
// the viewport only grows the document scroll range in a real engine. The app
// shell owns the only scroller (`main`); this pins that the document never scrolls.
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

function decode(text) {
  return text
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&')
}

it('a_hidden_label_below_the_viewport_never_lets_the_document_scroll', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sas-launcher-document-scroll-'))
  try {
    writeFileSync(join(dir, 'sheet.css'), SHEET)
    const html = `<!doctype html>
<html lang="zh-Hans"><head><meta charset="utf-8">
<link rel="stylesheet" href="sheet.css">
<style>.probe-filler { height: 1600px }</style>
</head><body><div id="root"><div class="app"><aside class="sidebar"></aside>
<main><div class="content"><div class="probe-filler"></div>
<span class="visually-hidden">enable shortcut</span></div></main></div></div>
<pre id="out" hidden></pre>
<script>
(() => {
  const main = document.querySelector('main')
  const measure = {
    innerHeight: window.innerHeight,
    docScroll: document.documentElement.scrollHeight,
    mainClient: main.clientHeight,
    mainScroll: main.scrollHeight,
  }
  window.scrollTo(0, 99999)
  const rootY = window.scrollY
  main.scrollTop = 99999
  const mainY = main.scrollTop
  document.getElementById('out').textContent = JSON.stringify({ ...measure, rootY, mainY })
})()
</script></body></html>`
    writeFileSync(join(dir, 'page.html'), html)
    const result = spawnSync(
      browser(),
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        '--no-first-run',
        '--no-default-browser-check',
        `--user-data-dir=${join(dir, 'profile')}`,
        '--window-size=800,500',
        '--virtual-time-budget=2000',
        '--dump-dom',
        pathToFileURL(join(dir, 'page.html')).href,
      ],
      { encoding: 'utf8', timeout: TIMEOUT_MS },
    )
    if (result.error || result.status === null) {
      throw new Error(`Chromium did not finish: ${String(result.error ?? 'killed')}`)
    }
    const raw = /<pre id="out"[^>]*>([\s\S]*?)<\/pre>/.exec(result.stdout || '')?.[1] ?? ''
    const metrics = JSON.parse(decode(raw.trim()))
    expect(metrics.rootY, JSON.stringify(metrics)).toBe(0)
    expect(metrics.docScroll, JSON.stringify(metrics)).toBe(metrics.innerHeight)
    expect(metrics.mainScroll, JSON.stringify(metrics)).toBeGreaterThan(metrics.mainClient)
    expect(metrics.mainY, JSON.stringify(metrics)).toBeGreaterThan(0)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
