import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * The about page starts the installer it downloaded only after the download
 * matches a hash, so the release has to publish that hash next to the installer.
 * The workflow writes both names as text; the app looks them up by constant.
 * Renaming one side and not the other makes the update 404 in the field, which
 * no other test can see — hence this guard.
 */
const workflow = readFileSync('.github/workflows/release.yml', 'utf8')
const frontend = readFileSync('src/lib/update.ts', 'utf8')
const rust = readFileSync('src-tauri/src/update.rs', 'utf8')

/** Reads `NAME = 'value'` (TypeScript) or `NAME: &str = "value"` (Rust). */
function constant(source, name) {
  const match = source.match(new RegExp(`${name}\\s*(?::\\s*&str\\s*)?=\\s*['"]([^'"]+)['"]`))
  expect(match, `no ${name} constant`).not.toBeNull()
  return match[1]
}

describe('the release stages what the app downloads', () => {
  it('names the installer the way the app looks for it', () => {
    const suffix = constant(frontend, 'SETUP_SUFFIX')
    expect(suffix).toBe('-Setup.exe')
    // The Rust side refuses any other asset name, so it has to agree too.
    expect(constant(rust, 'SETUP_SUFFIX')).toBe(suffix)
    const staged = workflow.match(/SAS-Launcher-\$\{version\}-x64-Setup\.exe/g) ?? []
    expect(staged.length).toBeGreaterThan(0)
    for (const name of staged) expect(name.endsWith(suffix)).toBe(true)
  })

  it('names the checksum file the way the app looks for it', () => {
    // The about page finds the hash asset by this name, so the workflow has to
    // publish it under the same one.
    const name = constant(frontend, 'CHECKSUMS_NAME')
    const written = workflow.match(
      /sha256sum\s+"?SAS-Launcher-\$\{version\}-x64-Setup\.exe"?\s*>\s*([A-Za-z0-9._-]+)/,
    )
    expect(written?.[1], 'the workflow must hash the installer it staged').toBe(name)
  })

  it('ships everything it staged, not only the installer', () => {
    const upload = workflow.match(/gh release upload[^\n]*/)
    expect(upload, 'no upload step').not.toBeNull()
    expect(upload?.[0]).toContain('release-assets/*')
    expect(upload?.[0]).not.toContain('release-assets/*.exe')
  })
})
