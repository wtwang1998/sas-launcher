// Resolved-version helpers for the Tauri pair guard in tauri-versions.test.mjs.
// The CLI compares the installed NPM packages against the Rust crates, so the
// lockfiles are the only place the two sides can be checked before install.

export function majorMinor(version) {
  if (typeof version !== 'string') return null
  const parts = version.split('.')
  if (parts.length < 2 || !parts[0] || !parts[1]) return null
  return `${parts[0]}.${parts[1]}`
}

export function findVersionMismatches(pairs) {
  return pairs.filter(
    ({ js, rust }) => majorMinor(js) === null || majorMinor(js) !== majorMinor(rust),
  )
}

export function readNpmLockVersion(lock, packageName) {
  return lock?.packages?.[`node_modules/${packageName}`]?.version ?? null
}

export function readCargoLockCrateVersion(lock, crate) {
  let packageName = null
  for (const raw of lock.split(/\r?\n/)) {
    const line = raw.trim()
    if (line.startsWith('[')) {
      packageName = null
      continue
    }
    const name = /^name\s*=\s*"([^"]+)"/.exec(line)
    if (name) {
      packageName = name[1]
      continue
    }
    const version = /^version\s*=\s*"([^"]+)"/.exec(line)
    if (version && packageName === crate) return version[1]
  }
  return null
}
