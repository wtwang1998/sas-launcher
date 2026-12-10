import { expect, it } from 'vitest'
import { findLeaks, hashName, loadHashes, runs, windows } from './anonymised.mjs'

it('a_client_name_never_reaches_the_repository', () => {
  // The list is hashes, so a failure names the file and a hash prefix, never the name.
  expect(findLeaks()).toEqual([])
})

it('a_name_is_caught_inside_a_longer_phrase', () => {
  // A configuration called "X 配置" still carries X: the scanner slides a window over every
  // run instead of hashing whole runs, which would miss it.
  expect(runs('配置 甲乙丙丁 配置')).toEqual(['配置', '甲乙丙丁', '配置'])
  expect(windows('甲乙丙丁')).toContain('乙丙')
})

it('a_name_that_mixes_scripts_stays_one_token', () => {
  // "IBA" and the Chinese that follows it are one name, not two runs: splitting them would
  // leave the half that carries the client out of reach of the list.
  expect(runs('见 XY质子系统 一节')).toEqual(['XY质子系统', '一节'])
  expect(runs('project 05 setup')).toEqual([])
  expect(windows('XY质子系统')).toContain('Y质')
  expect(windows('XY质子系统')).toContain('XY质子系统')
})

it('the_list_holds_hashes_and_nothing_else', () => {
  const hashes = loadHashes()
  expect(hashes.size).toBeGreaterThan(0)
  for (const hash of hashes) expect(hash).toMatch(/^[0-9a-f]{64}$/)
  // Same input, same hash: the guard and the addition command agree on the derivation.
  expect(hashName('甲乙丙')).toBe(hashName('甲乙丙'))
  expect(hashName('甲乙丙')).not.toBe(hashName('甲乙丙丁'))
})
