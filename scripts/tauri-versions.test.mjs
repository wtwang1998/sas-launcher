import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  findVersionMismatches,
  majorMinor,
  readCargoLockCrateVersion,
  readNpmLockVersion,
} from './tauri-versions.mjs'

// The Tauri CLI refuses mismatched pairs at dev/build time: the NPM package and
// the Rust crate must be on the same major/minor release. The declared specs
// here ("^2" in package.json, "2" in Cargo.toml) permit any 2.x, so only the
// resolved lockfiles can drift apart - this guards the resolved versions.

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

describe('majorMinor', () => {
  it.each([
    ['2.12.7', '2.12'],
    ['2.8.4', '2.8'],
    ['0.10.0', '0.10'],
    [null, null],
    ['2', null],
    ['', null],
  ])('%s -> %s', (version, expected) => {
    expect(majorMinor(version)).toBe(expected)
  })
})

describe('findVersionMismatches', () => {
  it('flags the pairs from the mismatched dev run', () => {
    const mismatches = findVersionMismatches([
      { label: 'tauri', js: '2.13.0', rust: '2.12.7' },
      { label: 'tauri-plugin-dialog', js: '2.9.0', rust: '2.8.4' },
    ])
    expect(mismatches.map((m) => m.label)).toEqual(['tauri', 'tauri-plugin-dialog'])
  })

  it('allows patch-only differences within the same major/minor', () => {
    const mismatches = findVersionMismatches([
      { label: 'tauri', js: '2.12.5', rust: '2.12.7' },
      { label: 'tauri-plugin-dialog', js: '2.8.4', rust: '2.8.4' },
    ])
    expect(mismatches).toEqual([])
  })

  it('flags a missing version on either side', () => {
    const mismatches = findVersionMismatches([
      { label: 'tauri', js: null, rust: '2.12.7' },
      { label: 'tauri-plugin-dialog', js: '2.8.4', rust: null },
    ])
    expect(mismatches.map((m) => m.label)).toEqual(['tauri', 'tauri-plugin-dialog'])
  })
})

describe('readCargoLockCrateVersion', () => {
  const lock = [
    '[[package]]',
    'name = "tauri-build"',
    'version = "2.7.6"',
    '',
    '[[package]]',
    'name = "tauri"',
    'version = "2.12.7"',
    '',
    '[[package]]',
    'name = "tauri-plugin-dialog"',
    'version = "2.8.4"',
    '',
  ].join('\n')

  it('reads the exact crate, not a name with the same prefix', () => {
    expect(readCargoLockCrateVersion(lock, 'tauri')).toBe('2.12.7')
    expect(readCargoLockCrateVersion(lock, 'tauri-plugin-dialog')).toBe('2.8.4')
    expect(readCargoLockCrateVersion(lock, 'tauri-plugin-single-instance')).toBeNull()
  })
})

describe('readNpmLockVersion', () => {
  it('reads the resolved version from the packages map', () => {
    const lock = {
      packages: {
        'node_modules/@tauri-apps/api': { version: '2.12.5' },
        'node_modules/@tauri-apps/plugin-dialog': { version: '2.8.4' },
      },
    }
    expect(readNpmLockVersion(lock, '@tauri-apps/api')).toBe('2.12.5')
    expect(readNpmLockVersion(lock, '@tauri-apps/cli')).toBeNull()
  })
})

describe('repository lockfiles', () => {
  const npmLock = JSON.parse(readFileSync(resolve(ROOT, 'package-lock.json'), 'utf8'))
  const cargoLock = readFileSync(resolve(ROOT, 'src-tauri/Cargo.lock'), 'utf8')
  const pairs = [
    {
      label: 'tauri',
      js: readNpmLockVersion(npmLock, '@tauri-apps/api'),
      rust: readCargoLockCrateVersion(cargoLock, 'tauri'),
    },
    {
      label: 'tauri-plugin-dialog',
      js: readNpmLockVersion(npmLock, '@tauri-apps/plugin-dialog'),
      rust: readCargoLockCrateVersion(cargoLock, 'tauri-plugin-dialog'),
    },
  ]

  it('keeps NPM and Rust Tauri versions on the same major/minor', () => {
    expect(findVersionMismatches(pairs)).toEqual([])
  })

  it('keeps a single lockfile: no pnpm residue beside package-lock.json', () => {
    expect(existsSync(resolve(ROOT, 'pnpm-lock.yaml'))).toBe(false)
    expect(existsSync(resolve(ROOT, 'pnpm-workspace.yaml'))).toBe(false)
  })
})
