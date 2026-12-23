import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, it } from 'vitest'

// jsdom has no layout, so a bullet that wraps to a second line only shows up in a
// real Chromium against the shipped stylesheet and the real bundled changelog. The
// modal is a first-launch glance: every bullet has to stay on one line, and every
// older version is still reachable after the expand button.
const ROOT = resolve(import.meta.dirname, '..')
const SHEET = readFileSync(join(ROOT, 'src/style.css'), 'utf8')
const DATA = JSON.parse(readFileSync(join(ROOT, 'src/lib/changelog.json'), 'utf8'))
const TIMEOUT_MS = 60_000
const LANGUAGES = ['zh-Hans', 'en', 'zh-Hant', 'ja', 'ko', 'de', 'es', 'fr']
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

function clientSource() {
  mkdirSync(join(ROOT, '.agents'), { recursive: true })
  const dir = mkdtempSync(join(ROOT, '.agents', 'update-notes-layout-'))
  try {
    const entry = join(dir, 'entry.tsx')
    const outfile = join(dir, 'client.js')
    writeFileSync(
      entry,
      `import { createRoot } from 'react-dom/client'
import { UpdateNotes } from '${join(ROOT, 'src/components/UpdateNotes').replaceAll('\\', '/')}'
import { translate } from '${join(ROOT, 'src/i18n/index').replaceAll('\\', '/')}'
import data from '${join(ROOT, 'src/lib/changelog.json').replaceAll('\\', '/')}'

const slice = [...data.versions].reverse()
let root
window.__mountNotes = (language) => {
  if (root) root.unmount()
  root = createRoot(document.getElementById('host'))
  root.render(
    <UpdateNotes
      t={translate(language)}
      language={language}
      currentVersion={slice[0].version}
      lastSeenVersion="0.8.0"
      slice={slice}
      onOpenRelease={() => {}}
      onDismiss={() => {}}
      onGone={() => {}}
    />,
  )
}
`,
    )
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
      throw new Error(`could not bundle the notes probe: ${result.stderr || result.error}`)
    }
    return readFileSync(outfile, 'utf8')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

function decode(text) {
  return text
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&')
}

function probeSource(languages) {
  return `(() => {
  const out = document.getElementById('out')
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const waitFor = async (predicate, label) => {
    for (let i = 0; i < 200; i += 1) {
      const value = predicate()
      if (value) return value
      await wait(20)
    }
    throw new Error('timed out waiting for ' + label)
  }
  ;(async () => {
    const results = {}
    for (const language of ${JSON.stringify(languages)}) {
      window.__mountNotes(language)
      const dialog = await waitFor(
        () => [...document.querySelectorAll('dialog')].find((el) => el.querySelector('.update-notes-list')),
        language + ' dialog',
      )
      const more = dialog.querySelector('.update-notes-more')
      if (more) {
        more.click()
        await waitFor(
          () => !dialog.querySelector('.update-notes-more'),
          language + ' expanded notes',
        )
      }
      await wait(30)
      const items = [...dialog.querySelectorAll('.update-notes-list li')].map((el) => {
        const rect = el.getBoundingClientRect()
        const style = getComputedStyle(el)
        const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.55
        return {
          lines: Math.max(1, Math.round(rect.height / lineHeight)),
          text: (el.textContent || '').slice(0, 48),
        }
      })
      results[language] = {
        dialogWidth: Math.round(dialog.getBoundingClientRect().width),
        items,
      }
    }
    out.textContent = JSON.stringify(results)
  })().catch((error) => {
    out.textContent = JSON.stringify({ error: String(error) })
  })
})()`
}

function measure() {
  const dir = mkdtempSync(join(tmpdir(), 'sas-launcher-notes-layout-'))
  try {
    writeFileSync(join(dir, 'sheet.css'), SHEET)
    writeFileSync(join(dir, 'client.js'), clientSource())
    writeFileSync(
      join(dir, 'page.html'),
      `<!doctype html>
<html lang="zh-Hans">
<head><meta charset="utf-8"><link rel="stylesheet" href="sheet.css"></head>
<body><div id="host"></div><pre id="out"></pre>
<script src="client.js"></script>
<script>${probeSource(LANGUAGES)}</script></body></html>`,
    )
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
        '--window-size=1200,1200',
        '--virtual-time-budget=20000',
        '--dump-dom',
        pathToFileURL(join(dir, 'page.html')).href,
      ],
      { encoding: 'utf8', timeout: TIMEOUT_MS },
    )
    if (result.error || result.status === null) {
      throw new Error(`Chromium did not finish: ${String(result.error ?? 'killed')}`)
    }
    const raw = /<pre id="out">([\s\S]*?)<\/pre>/.exec(result.stdout || '')?.[1] ?? ''
    if (!raw.trim()) {
      throw new Error(`the page reported nothing:\n${(result.stderr || '').slice(0, 600)}`)
    }
    return JSON.parse(decode(raw.trim()))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

it('every_bundled_bullet_stays_on_one_line_at_the_default_dialog_width', () => {
  const results = measure()
  if (results.error) throw new Error(results.error)
  for (const language of LANGUAGES) {
    const expected = DATA.versions.reduce(
      (sum, entry) =>
        sum +
        ['added', 'improved', 'fixed'].reduce(
          (count, category) => count + (entry.notes[language]?.[category]?.length ?? 0),
          0,
        ),
      0,
    )
    const report = results[language]
    expect(report, language).toBeDefined()
    expect(report.items, language).toHaveLength(expected)
    const wrapped = report.items.filter((item) => item.lines > 1)
    expect(
      wrapped,
      `${language} (dialog ${report.dialogWidth}px) has bullets over one line: ${JSON.stringify(wrapped)}`,
    ).toEqual([])
  }
}, 120_000)
