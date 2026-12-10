import { execFileSync } from 'node:child_process'
import { expect, it } from 'vitest'

// npm rebuilds package.json and package-lock.json from parsed data and emits LF, cargo writes
// Cargo.lock with LF, and sh runs the husky hook. `.gitattributes` pins exactly
// those paths so a writer that disagrees with the rest of the repository
// cannot turn a two-line change into a whole-file diff; this keeps the pin from
// quietly reverting to CRLF storage.

const PINNED = ['package.json', 'package-lock.json', 'src-tauri/Cargo.lock', '.husky/commit-msg']

const stored = execFileSync('git', ['ls-files', '--eol', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean)
  .map((entry) => {
    const [info, path] = entry.split('\t')
    return { path, storage: info.trim().split(/\s+/)[0] }
  })

it('stores the pinned files without CRLF in the index', () => {
  const crlf = PINNED.filter((path) => {
    const file = stored.find((entry) => entry.path === path)
    return file !== undefined && file.storage === 'i/crlf'
  })
  expect(crlf).toEqual([])
})
