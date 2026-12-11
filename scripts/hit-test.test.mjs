import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { render } from '@testing-library/react'
import { createElement } from 'react'
import { expect, it } from 'vitest'
import { PresenceRow } from '../src/components/PresenceRow'
import { ProjectCard } from '../src/components/ProjectCard'
import { I18nProvider } from '../src/i18n/provider'

// jsdom does no layout and no hit testing, so a rule that parks a control under the
// row's click overlay passes every page test: that is how 0.7.0 shipped a checkbox
// and a bin nobody could press. This seam is a real Chromium: it lays the card out
// with the shipped stylesheet and asks which element owns the centre of each control.
const ROOT = resolve(import.meta.dirname, '..')
const SHEET = readFileSync(join(ROOT, 'src/style.css'), 'utf8')
const BROKEN = readFileSync(join(ROOT, 'scripts/fixtures/hit-test-broken.css'), 'utf8')

// One run takes ~0.7 s alone but 10 s beside the rest of the suite on this machine, and a
// single legitimate probe on windows-latest has been killed at 20 s twice in a row, so the
// cap sits well clear of CI launch times while still meaning "stuck" (a native dialog, a
// locked profile) rather than "slow". The failure names the browser and elapsed time either way.
const TIMEOUT_MS = 60_000

// The cases below launch Chromium once or twice each, so the suite-wide 15 s test
// timeout sits under a single legitimate probe (CI measured 19.6 s for two probes
// with every report intact). Each case carries a budget derived from the probe cap
// instead, with headroom for the render and file work around the launches.
const ONE_PROBE_TIMEOUT_MS = TIMEOUT_MS + 10_000
const TWO_PROBE_TIMEOUT_MS = 2 * TIMEOUT_MS + 20_000

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  process.env.LOCALAPPDATA &&
    join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean)

/** contract: The Chromium this machine has, or a name-the-file error rather than a vague failure. */
function browser() {
  for (const candidate of CANDIDATES) {
    if (existsSync(candidate)) return candidate
  }
  throw new Error(
    `no Chromium found: set CHROME_PATH or install Chrome or Edge (looked at ${CANDIDATES.join(', ')})`,
  )
}

let version = null
function browserVersion(bin) {
  if (version) return version
  const result = spawnSync(bin, ['--version'], { encoding: 'utf8', timeout: TIMEOUT_MS })
  version = (result.stdout || '').trim() || 'unknown'
  return version
}

// Runs inside the page, in Chromium, against the real layout. It reports one line per
// probe so a failure names the element that stole the click, not just "expected true".
const PROBE = [
  "window.addEventListener('load', () => {",
  '  const inside = (node, target) => Boolean(node && target) && (node === target || target.contains(node))',
  "  const summary = document.querySelector('.project-summary')",
  "  const toggle = document.querySelector('.project-toggle')",
  '  const probes = [',
  "    ['drag', '.drag-handle', 'self'],",
  "    ['checkbox', 'input.project-checkbox', 'self'],",
  "    ['delete', '.card-actions .delete', 'self'],",
  "    ['launch', '.card-actions .launch', 'self'],",
  "    ['chevron', '.project-chevron', 'toggle'],",
  "    ['blank', null, 'toggle'],",
  '  ]',
  '  const rows = probes.map(([name, selector, want]) => {',
  '    let hit',
  '    if (selector) {',
  '      const target = document.querySelector(selector)',
  // A control that is no longer in the card is the probe's failure to report, not a reason
  // to abort the page: the run then names the missing control.
  "      if (!target) return [name, 'FAIL', 'missing', ''].join('|')",
  '      const rect = target.getBoundingClientRect()',
  '      hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)',
  '    } else {',
  '      const rect = summary.getBoundingClientRect()',
  '      hit = document.elementFromPoint(rect.right - 8, rect.top + 6)',
  '    }',
  "    const owner = want === 'self' ? document.querySelector(selector) : toggle",
  '    const ok = inside(hit, owner)',
  "    const tag = hit ? hit.tagName.toLowerCase() : 'none'",
  "    const cls = hit ? hit.getAttribute('class') || '' : ''",
  "    return [name, ok ? 'PASS' : 'FAIL', tag, cls].join('|')",
  '  })',
  "  document.getElementById('out').textContent = rows.join('\\n')",
  '})',
].join('\n')

/** contract: The real card, wrapped the way the project list wraps it, rendered by React. */
function markup() {
  const project = {
    id: 'p1',
    name: '项目 A',
    note: null,
    config: { kind: 'builtIn', code: 'u8' },
    profile: null,
    folder: null,
    startupFile: null,
    startupExposesPath: false,
  }
  const config = {
    reference: { kind: 'builtIn', code: 'u8' },
    name: 'u8',
    encoding: 'UTF-8',
    locale: 'zh_CN',
    uiLanguage: null,
    preset: 'verified',
    derivedFrom: null,
    hasProfile: false,
    error: null,
  }
  const { container } = render(
    createElement(
      I18nProvider,
      { language: 'zh-Hans' },
      createElement(
        'div',
        { className: 'cards' },
        createElement(
          PresenceRow,
          { state: 'stable' },
          createElement(ProjectCard, {
            project,
            config,
            busy: false,
            running: false,
            checked: false,
            editing: false,
            drag: {
              label: '拖动 项目 A 调整顺序，当前第 1 项，共 1 项',
              onPointerDown: () => {},
              onKeyDown: () => {},
            },
            onCheck: () => {},
            onToggle: () => {},
            onDelete: () => {},
            onLaunch: () => {},
          }),
        ),
      ),
    ),
  )
  return container.querySelector('.cards').outerHTML
}

/** contract: A page that carries the card plus the stylesheets under test, in order. */
function page(sheets) {
  const links = sheets
    .map((_, index) => `<link rel="stylesheet" href="sheet-${index}.css">`)
    .join('\n')
  return `<!doctype html>
<html lang="zh-Hans">
<head><meta charset="utf-8">${links}
<style>html,body{margin:0;padding:24px;background:#fff}</style>
</head>
<body><div id="root">${markup()}</div><pre id="out">pending</pre>
<script>${PROBE}</script></body></html>`
}

/** contract: Run the probe page in Chromium and return what each control's centre actually hit. */
function measure(sheets) {
  const bin = browser()
  const dir = mkdtempSync(join(tmpdir(), 'sas-launcher-hit-'))
  try {
    sheets.forEach((css, index) => {
      writeFileSync(join(dir, `sheet-${index}.css`), css)
    })
    writeFileSync(join(dir, 'page.html'), page(sheets))
    const started = Date.now()
    const result = spawnSync(
      bin,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        `--user-data-dir=${join(dir, 'profile')}`,
        '--window-size=1280,900',
        '--virtual-time-budget=4000',
        '--dump-dom',
        pathToFileURL(join(dir, 'page.html')).href,
      ],
      { encoding: 'utf8', timeout: TIMEOUT_MS },
    )
    const elapsed = Date.now() - started
    if (result.error || result.status === null) {
      throw new Error(
        `Chromium did not finish in ${TIMEOUT_MS} ms: ${bin} (${browserVersion(bin)}), elapsed ${elapsed} ms: ${String(result.error ?? 'killed')}`,
      )
    }
    const out = /<pre id="out">([\s\S]*?)<\/pre>/.exec(result.stdout || '')?.[1]?.trim() ?? ''
    if (!out || out === 'pending') {
      throw new Error(
        `the page reported nothing: ${bin} (${browserVersion(bin)}), elapsed ${elapsed} ms\n${(result.stderr || '').slice(0, 600)}`,
      )
    }
    return out.split('\n').map((line) => {
      const [name, verdict, tag, cls] = line.split('|')
      return { name, ok: verdict === 'PASS', hit: cls ? `${tag}.${cls.split(' ')[0]}` : tag }
    })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const report = (probes) =>
  probes
    .map(
      (probe) =>
        `  ${probe.name.padEnd(9)} ${probe.ok ? `hit ${probe.hit}` : `blocked by ${probe.hit}`}`,
    )
    .join('\n')

it(
  'each_control_owns_the_centre_of_its_click',
  () => {
    const probes = measure([SHEET])
    console.log(`shipped sheet:\n${report(probes)}`)
    console.log(`lift removed:\n${report(measure([SHEET, BROKEN]))}`)
    const failures = probes.filter((probe) => !probe.ok)
    expect(failures, `\n${report(probes)}\n`).toEqual([])
  },
  TWO_PROBE_TIMEOUT_MS,
)

it(
  'the_probe_sees_a_card_whose_lift_above_the_overlay_is_gone',
  () => {
    // The red half: with the lift removed the controls must lose their own centre,
    // otherwise this file is only asserting that today's sheet equals today's sheet.
    const probes = measure([SHEET, BROKEN])
    for (const name of ['checkbox', 'delete', 'launch']) {
      const probe = probes.find((candidate) => candidate.name === name)
      expect(
        probe?.ok,
        `${name} still owns its centre with the lift gone — the broken sheet stopped reproducing 0.7.0`,
      ).toBe(false)
    }
  },
  ONE_PROBE_TIMEOUT_MS,
)
