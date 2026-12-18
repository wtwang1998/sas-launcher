import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SCRIPT = resolve(ROOT, 'scripts/check-dev-deps.mjs')
const roots = []

const DEFAULT_NPM = {
  '@tauri-apps/api': '2.12.5',
  '@tauri-apps/plugin-dialog': '2.8.4',
}
const DEFAULT_CARGO = {
  tauri: '2.12.7',
  'tauri-plugin-dialog': '2.8.4',
}

function writeInstalled(root, installed) {
  for (const [name, version] of Object.entries(installed)) {
    const dir = join(root, 'node_modules', ...name.split('/'))
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name, version }))
  }
}

function writeCargoLock(root, versions) {
  const packages = Object.entries(versions)
    .map(([name, version]) => `[[package]]\nname = "${name}"\nversion = "${version}"\n`)
    .join('\n')
  mkdirSync(join(root, 'src-tauri'), { recursive: true })
  writeFileSync(join(root, 'src-tauri', 'Cargo.lock'), packages)
}

function makeRoot({
  npm = DEFAULT_NPM,
  cargo = DEFAULT_CARGO,
  installed = npm,
  pnpmFiles = [],
} = {}) {
  const root = mkdtempSync(join(tmpdir(), 'sas-launcher-predev-'))
  roots.push(root)
  const packages = Object.fromEntries(
    Object.entries(npm).map(([name, version]) => [`node_modules/${name}`, { version }]),
  )
  writeFileSync(join(root, 'package-lock.json'), JSON.stringify({ packages }))
  writeCargoLock(root, cargo)
  writeInstalled(root, installed)
  for (const file of pnpmFiles) writeFileSync(join(root, file), '')
  return root
}

function runPreflight(root) {
  return spawnSync(process.execPath, [SCRIPT], { cwd: root, encoding: 'utf8' })
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe('dev prerequisites check', () => {
  it('passes when npm lock, installed packages and Cargo lock agree', () => {
    const root = makeRoot()

    const result = runPreflight(root)

    expect(result.status).toBe(0)
  })

  it('rejects pnpm residue and tells the developer to restore the npm install', () => {
    const root = makeRoot({ pnpmFiles: ['pnpm-lock.yaml', 'pnpm-workspace.yaml'] })

    const result = runPreflight(root)

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('pnpm-lock.yaml')
    expect(result.stderr).toContain('pnpm-workspace.yaml')
    expect(result.stderr).toContain('npm ci')
  })

  it('rejects installed JS packages that drifted from the Rust crates', () => {
    const root = makeRoot({
      installed: {
        '@tauri-apps/api': '2.13.0',
        '@tauri-apps/plugin-dialog': '2.9.0',
      },
    })

    const result = runPreflight(root)

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('tauri')
    expect(result.stderr).toContain('2.13.0')
    expect(result.stderr).toContain('2.12.7')
    expect(result.stderr).toContain('npm ci')
  })

  it('rejects lockfile pairs that do not share a major/minor version', () => {
    const root = makeRoot({
      npm: {
        '@tauri-apps/api': '2.13.0',
        '@tauri-apps/plugin-dialog': '2.8.4',
      },
      installed: {
        '@tauri-apps/api': '2.12.5',
        '@tauri-apps/plugin-dialog': '2.8.4',
      },
      cargo: {
        tauri: '2.12.7',
        'tauri-plugin-dialog': '2.8.4',
      },
    })

    const result = runPreflight(root)

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('package-lock.json')
    expect(result.stderr).toContain('src-tauri/Cargo.lock')
  })

  it('tells the developer to run npm ci when node_modules is incomplete', () => {
    const root = makeRoot({
      installed: {
        '@tauri-apps/api': '2.12.5',
      },
      cargo: {
        tauri: '2.12.7',
        'tauri-plugin-dialog': '2.8.4',
      },
    })

    const result = runPreflight(root)

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('tauri-plugin-dialog')
    expect(result.stderr).toContain('JS missing')
    expect(result.stderr).toContain('npm ci')
  })
})

describe('package scripts', () => {
  it('runs the dev prerequisites check before vite starts', () => {
    const manifest = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'))

    expect(manifest.scripts.predev).toBe('node scripts/check-dev-deps.mjs')
  })
})
