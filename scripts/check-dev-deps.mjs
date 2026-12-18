import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  findVersionMismatches,
  readCargoLockCrateVersion,
  readNpmLockVersion,
} from './tauri-versions.mjs'

const PNPM_RESIDUE = ['pnpm-lock.yaml', 'pnpm-workspace.yaml']
const TAURI_PAIRS = [
  { label: 'tauri', npmPackage: '@tauri-apps/api', crate: 'tauri' },
  {
    label: 'tauri-plugin-dialog',
    npmPackage: '@tauri-apps/plugin-dialog',
    crate: 'tauri-plugin-dialog',
  },
]

function readText(path) {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return null
  }
}

function readJson(path) {
  const text = readText(path)
  if (text === null) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function readInstalledVersion(root, packageName) {
  const packageJson = readJson(
    join(root, 'node_modules', ...packageName.split('/'), 'package.json'),
  )
  return typeof packageJson?.version === 'string' ? packageJson.version : null
}

function describeMismatches(pairs) {
  return pairs
    .map(({ label, js, rust }) => `${label}: JS ${js ?? 'missing'}, Rust ${rust ?? 'missing'}`)
    .join('; ')
}

function collectProblems(root) {
  const problems = []
  const residue = PNPM_RESIDUE.filter((file) => existsSync(join(root, file)))
  if (residue.length > 0) {
    problems.push(
      `pnpm residue found (${residue.join(', ')}). This repository uses npm: delete those files and run \`npm ci\`.`,
    )
  }

  const npmLock = readJson(join(root, 'package-lock.json'))
  const cargoLock = readText(join(root, 'src-tauri', 'Cargo.lock'))
  if (!npmLock || cargoLock === null) {
    problems.push(
      'Cannot verify Tauri versions: package-lock.json or src-tauri/Cargo.lock is missing or unreadable.',
    )
    return problems
  }

  const lockPairs = TAURI_PAIRS.map(({ label, npmPackage, crate }) => ({
    label,
    js: readNpmLockVersion(npmLock, npmPackage),
    rust: readCargoLockCrateVersion(cargoLock, crate),
  }))
  const lockMismatches = findVersionMismatches(lockPairs)
  if (lockMismatches.length > 0) {
    problems.push(
      `Tauri versions in package-lock.json and src-tauri/Cargo.lock must share major.minor (${describeMismatches(lockMismatches)}). Align both lockfiles before starting dev.`,
    )
  }

  const installedPairs = TAURI_PAIRS.map(({ label, npmPackage, crate }) => ({
    label,
    js: readInstalledVersion(root, npmPackage),
    rust: readCargoLockCrateVersion(cargoLock, crate),
  }))
  const installedMismatches = findVersionMismatches(installedPairs)
  if (installedMismatches.length > 0) {
    problems.push(
      `Installed Tauri packages do not match src-tauri/Cargo.lock (${describeMismatches(installedMismatches)}). Run \`npm ci\` to restore dependencies from package-lock.json.`,
    )
  }

  return problems
}

const problems = collectProblems(process.cwd())
if (problems.length > 0) {
  console.error('Dev prerequisites check failed:')
  for (const problem of problems) console.error(`- ${problem}`)
  process.exit(1)
}
