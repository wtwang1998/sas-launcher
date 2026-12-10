import { expect, it } from 'vitest'
import { buildKey } from './syllables'

it('turns each Chinese character into the readings it can be typed as', () => {
  const key = buildKey('心血管')

  expect(key.units.map((unit) => unit.char)).toEqual(['心', '血', '管'])
  expect(key.units[0].readings).toContain('xin')
  expect(key.units[1].readings).toContain('xue')
  expect(key.units[2].readings).toContain('guan')
})

it('keeps the other readings of a polyphonic character', () => {
  // `重` reads chong in `重庆` and zhong elsewhere; search must accept both.
  const first = buildKey('重庆').units[0].readings

  expect(first).toContain('chong')
  expect(first).toContain('zhong')
})

it('gives latin and digits their own unit and drops spaces', () => {
  const key = buildKey('05 项目')

  expect(key.units.map((unit) => unit.char)).toEqual(['0', '5', '项', '目'])
  expect(key.units[0].readings).toEqual(['0'])
})

it('lowercases the raw name so the query and the name compare the same way', () => {
  expect(buildKey('Report A').raw).toBe('report a')
})
