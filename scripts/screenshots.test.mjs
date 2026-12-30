import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, win32 } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LANGUAGES } from './readme-languages.mjs'
import {
  childEnv,
  findSasExe,
  inspectScreenshot,
  parseArgs,
  resolveSasExe,
  screenshotProblems,
} from './screenshots/index.mjs'
import { buildSeed, LOCALES, NAMES, PAGES, writeSeed } from './screenshots/seed.mjs'

describe('screenshot locales and dataset', () => {
  it('covers exactly the readme interface languages', () => {
    expect(LOCALES).toEqual(LANGUAGES.map((language) => language.tag))
    expect(PAGES).toEqual(['projects', 'configurations', 'diagnostics', 'settings'])
  })

  it('keeps a full translated story for every locale', () => {
    const labels = JSON.parse(readFileSync('shared/labels.json', 'utf8'))
    for (const tag of LOCALES) {
      const names = NAMES[tag]
      expect(Object.keys(names).sort()).toEqual(['config', 'p1', 'p2', 'p3'])
      for (const value of Object.values(names)) expect(value.trim()).not.toBe('')
      expect(names.config).toBe(
        labels['config.derivedName'][tag].replace('{base}', 'es').replace('{index}', '1'),
      )
    }
    expect(new Set(LOCALES.map((tag) => NAMES[tag].p1)).size).toBe(LOCALES.length)
  })
})

describe('parseArgs', () => {
  it('defaults to every locale', () => {
    expect(parseArgs([])).toEqual({ help: false, locales: LOCALES, sasExe: null })
  })

  it('accepts locale tags and --sas-exe in both forms', () => {
    expect(parseArgs(['de', 'fr'])).toEqual({ help: false, locales: ['de', 'fr'], sasExe: null })
    expect(parseArgs(['--sas-exe', 'C:\\Tools\\SAS\\sas.exe', 'ja'])).toEqual({
      help: false,
      locales: ['ja'],
      sasExe: 'C:\\Tools\\SAS\\sas.exe',
    })
    expect(parseArgs(['--sas-exe=C:\\Tools\\SAS\\sas.exe'])).toEqual({
      help: false,
      locales: LOCALES,
      sasExe: 'C:\\Tools\\SAS\\sas.exe',
    })
  })

  it('accepts --help', () => {
    expect(parseArgs(['--help'])).toMatchObject({ help: true })
  })

  it('rejects unknown locales, unknown options and missing values', () => {
    expect(() => parseArgs(['pt'])).toThrow(/unknown locale.*pt/)
    expect(() => parseArgs(['--bogus'])).toThrow(/unknown option.*--bogus/)
    expect(() => parseArgs(['--sas-exe'])).toThrow(/--sas-exe/)
  })
})

describe('SAS discovery', () => {
  const fromApps = win32.join('D:\\Apps', 'SASHome', 'SASFoundation', '9.4', 'sas.exe')

  it('looks under the Program Files env roots in order', () => {
    expect(findSasExe({ ProgramFiles: 'D:\\Apps' }, (path) => path === fromApps)).toBe(fromApps)
    expect(
      findSasExe(
        { ProgramW6432: 'C:\\Program Files', ProgramFiles: 'D:\\Apps' },
        (path) => path === fromApps,
      ),
    ).toBe(fromApps)
    expect(findSasExe({}, () => true)).toBeNull()
  })

  it('resolves an explicit path but refuses one inside the user profile', () => {
    const homeDir = 'C:\\Users\\demo'
    const sasExe = 'D:\\Tools\\SAS\\sas.exe'
    expect(resolveSasExe({ explicit: sasExe, exists: () => true, homeDir, env: {} })).toBe(sasExe)
    expect(
      resolveSasExe({
        env: { ProgramFiles: 'D:\\Apps' },
        exists: (path) => path === fromApps,
        homeDir,
      }),
    ).toBe(fromApps)
    expect(() =>
      resolveSasExe({
        explicit: win32.join(homeDir, 'SAS', 'sas.exe'),
        exists: () => true,
        homeDir,
        env: {},
      }),
    ).toThrow(/user profile/i)
    expect(() =>
      resolveSasExe({ explicit: sasExe, exists: () => false, homeDir, env: {} }),
    ).toThrow(/not found/i)
    expect(() => resolveSasExe({ env: {}, exists: () => false, homeDir })).toThrow(/not found/i)
  })
})

describe('childEnv', () => {
  it('overrides LOCALAPPDATA with the temp data root and enables CDP on the chosen port', () => {
    const env = childEnv({
      appData: 'C:\\Temp\\shots\\de',
      cdpPort: 45678,
      baseEnv: { LOCALAPPDATA: 'C:\\Users\\real\\AppData\\Local', PATH: 'x' },
    })
    expect(env.LOCALAPPDATA).toBe('C:\\Temp\\shots\\de')
    expect(env.PATH).toBe('x')
    expect(env.WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS).toContain('--remote-debugging-port=45678')
  })
})

describe('synthetic screenshot data', () => {
  const root = 'C:\\Temp\\sas-launcher-shots-test'
  const sasExe = 'D:\\Apps\\SASHome\\SASFoundation\\9.4\\sas.exe'

  it('puts every seed path inside the scratch root and never the real data directory', () => {
    const plan = buildSeed('de', { root, sasExe })
    expect(plan.appData).toBe(join(root, 'de'))
    for (const path of Object.keys(plan.files)) {
      expect(plan.files[path]).toBeTypeOf('string')
      const absolute = join(plan.root, ...path.split('/'))
      const relativePath = win32.relative(plan.root, absolute)
      expect(relativePath.startsWith('..')).toBe(false)
      expect(win32.isAbsolute(relativePath)).toBe(false)
    }
    const realData = join('C:\\Users\\real\\AppData\\Local', 'com.saslauncher.desktop')
    expect(win32.relative(realData, plan.appData).startsWith('..')).toBe(true)
  })

  it('keeps the dataset identical except for the localized project names', () => {
    const en = buildSeed('en', { root, sasExe })
    const de = buildSeed('de', { root, sasExe })
    const enSettings = JSON.parse(en.files['v4/settings.json'])
    expect(enSettings.language).toBe('en')
    expect(enSettings.exe).toBe(sasExe)
    expect(enSettings.theme).toBe('light')
    expect(enSettings.palette).toBe('indigo')

    const configurations = JSON.parse(de.files['v4/configurations.json'])
    expect(configurations[0].name).toBe(NAMES.de.config)
    expect(configurations[0].factory).toBe(
      win32.join('D:\\Apps', 'SASHome', 'SASFoundation', '9.4', 'nls', 'es', 'sasv9.cfg'),
    )
    const projects = JSON.parse(de.files['v4/projects.json'])
    expect(projects.map((project) => project.name)).toEqual([NAMES.de.p1, NAMES.de.p2, NAMES.de.p3])
    const manifests = Object.entries(de.files)
      .filter(([path]) => path.endsWith('/manifest.json'))
      .map(([, value]) => JSON.parse(value))
    expect(manifests.find((manifest) => manifest.status === 'running').name).toBe(NAMES.de.p1)
  })

  it('marks the current version as seen so update notes stay out of the shots', () => {
    const version = JSON.parse(
      readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8'),
    ).version
    const plan = buildSeed('en', { root, sasExe })
    expect(JSON.parse(plan.files['v4/settings.json']).last_seen_version).toBe(version)
  })

  it('writes to disk only inside the given temp root', () => {
    const temp = mkdtempSync(join(tmpdir(), 'sas-launcher-shots-test-'))
    try {
      const plan = writeSeed('ja', { root: temp, sasExe })
      expect(existsSync(join(plan.data, 'projects.json'))).toBe(true)
      expect(plan.appData.startsWith(temp)).toBe(true)
    } finally {
      rmSync(temp, { recursive: true, force: true })
    }
  })
})

describe('screenshot validation', () => {
  it('accepts a clean 2144x1520 frame', () => {
    expect(screenshotProblems({ width: 2144, height: 1520, pixel: () => [247, 247, 247] })).toEqual(
      [],
    )
  })

  it('reports an outer black border', () => {
    const problems = screenshotProblems({
      width: 2144,
      height: 1520,
      pixel: (x, y) => (x === 0 || y === 0 ? [0, 0, 0] : [247, 247, 247]),
    })
    expect(problems.join('\n')).toMatch(/black border/)
  })

  it('reports an overlay scrollbar on the right edge', () => {
    const problems = screenshotProblems({
      width: 2144,
      height: 1520,
      pixel: (x, y) =>
        x >= 2130 && x <= 2137 && y >= 100 && y <= 800 ? [76, 76, 76] : [247, 247, 247],
    })
    expect(problems.join('\n')).toMatch(/scrollbar/)
  })

  it('decodes and checks every committed screenshot', () => {
    for (const { tag, file } of LANGUAGES) {
      for (const page of PAGES) {
        const path = join('docs', 'images', tag, `overview-${page}.png`)
        const result = inspectScreenshot(readFileSync(path))
        expect(result.width, `${path} width`).toBe(2144)
        expect(result.height, `${path} height`).toBe(1520)
        expect(result.problems, `${file} ${page}`).toEqual([])
      }
    }
  })
})

describe('the committed shoot tooling', () => {
  const files = [
    'scripts/screenshots/index.mjs',
    'scripts/screenshots/seed.mjs',
    'scripts/screenshots/cdp.mjs',
    'scripts/screenshots/capture.ps1',
  ]

  it('has no user-profile paths, hardcoded SAS install root or secrets', () => {
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      expect(source, file).not.toMatch(/[A-Za-z]:\\Users\\/i)
      expect(source, file).not.toMatch(/\/(?:Users|home)\//i)
      expect(source, file).not.toMatch(/Program Files\\SASHome/i)
      expect(source, file).not.toMatch(
        /(?:password|secret|api[_-]?key|access[_-]?token|auth[_-]?token)/i,
      )
    }
  })

  it('exposes the npm entrypoint', () => {
    const manifest = JSON.parse(readFileSync('package.json', 'utf8'))
    expect(manifest.scripts.screenshots).toBe('node scripts/screenshots/index.mjs')
  })
})
