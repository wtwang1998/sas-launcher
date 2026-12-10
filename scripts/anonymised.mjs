// contract: A client or project name must never reach this repository. The list holds a
// SHA-256 of each name instead of the name, so the guard can fail a build without the file
// itself carrying what it is protecting. The salt only keeps the list from being a plain
// dictionary of short names; it is not a secret, and it is why a hash from another tool
// will not match.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SALT = 'sas-launcher/anonymised/v1 '
const LIST = join(ROOT, 'shared/anonymised-hashes.json')

/** contract: How long a name can be. Client names are short; the cap keeps a sentence from
 *  being hashed a thousand times. */
const MAX_NAME = 12

export function hashName(name) {
  return createHash('sha256')
    .update(SALT + name.normalize('NFC'))
    .digest('hex')
}

/** contract: Every run that mixes letters, digits and CJK. A name can start in one script
 *  and end in another ("IBA 质子…"), so the token has to keep both halves together; a run
 *  with no CJK in it is not a name and would only cost hashing. */
export function runs(text) {
  return (text.match(/[A-Za-z0-9\u3400-\u4dbf\u4e00-\u9fff]+/gu) ?? []).filter(
    (run) => run.length >= 2 && /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(run),
  )
}

/** contract: Every window of a run, because a name is caught inside a longer phrase too:
 *  the configuration called "X 配置" still contains X. */
export function windows(run) {
  const found = []
  for (let size = 2; size <= Math.min(run.length, MAX_NAME); size += 1) {
    for (let start = 0; start + size <= run.length; start += 1) {
      found.push(run.slice(start, start + size))
    }
  }
  return found
}

export function trackedTextFiles(root = ROOT) {
  const listed = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
  return listed
    .split('\0')
    .filter(Boolean)
    .filter((path) => !/\.(png|jpe?g|gif|ico|icns|webp|exe|zip|gz|woff2?|ttf)$/i.test(path))
}

export function loadHashes() {
  return new Set(JSON.parse(readFileSync(LIST, 'utf8')).sha256)
}

/** contract: The files that carry a listed name. The name itself is never returned, so a
 *  failure report cannot re-publish what the guard exists to keep out. */
export function findLeaks(root = ROOT) {
  const hashes = loadHashes()
  const leaks = []
  for (const path of trackedTextFiles(root)) {
    const text = readFileSync(join(root, path), 'utf8')
    const hit = runs(text).find((run) =>
      windows(run).some((candidate) => hashes.has(hashName(candidate))),
    )
    if (hit) leaks.push({ path, sample: hashName(hit).slice(0, 12) })
  }
  return leaks
}

function addName(name) {
  const hashes = JSON.parse(readFileSync(LIST, 'utf8'))
  const hash = hashName(name)
  if (!hashes.sha256.includes(hash)) hashes.sha256.push(hash)
  hashes.sha256.sort()
  writeFileSync(LIST, `${JSON.stringify(hashes, null, 2)}\n`)
  console.log(`added ${hash.slice(0, 12)}`)
}

if (process.argv[1]?.endsWith('anonymised.mjs') && process.argv[2] === '--add') {
  const name = process.argv[3]
  if (!name) throw new Error('usage: npm run anonymise:add -- <name>')
  addName(name)
}
