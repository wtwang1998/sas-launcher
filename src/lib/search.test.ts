import { expect, it } from 'vitest'
import { type SearchKey, match, rankSessions } from './search'

// A key without the dictionary: the readings this test wants, nothing more.
function key(raw: string, readings: string[][]): SearchKey {
  return {
    raw: raw.toLowerCase(),
    units: [...raw].map((char, index) => ({ char, readings: readings[index] ?? [char] })),
  }
}

const heart = key('心血管', [['xin'], ['xue'], ['guan']])
const people = key('人口红利', [['ren'], ['kou'], ['hong'], ['li']])

it.each([
  ['XXG', true],
  ['xinxg', true],
  ['xxuegu', true],
  ['xixguan', true],
  ['xinxueguan', true],
  ['xg', true],
  ['xguan', true],
  ['xng', false],
])('matches %s against `心血管`', (query, expected) => {
  expect(match(heart, query) !== null).toBe(expected)
})

it('does not match a query that has to skip a middle syllable', () => {
  expect(match(people, 'rhl')).toBeNull()
  expect(match(people, 'rkhl')).not.toBeNull()
})

it('matches a Chinese and a latin field typed into one query', () => {
  const mixed = key('心x', [['xin'], ['x']])
  expect(match(mixed, '心x')).not.toBeNull()
  expect(match(heart, '心x')).not.toBeNull()
})

it('ranks an exact name above a raw prefix above a pinyin middle hit', () => {
  expect(match(key('心血管', [['xin'], ['xue'], ['guan']]), '心血管')?.rank).toBe('exact')
  expect(
    match(key('心血管分析', [['xin'], ['xue'], ['guan'], ['fen'], ['xi']]), '心血管')?.rank,
  ).toBe('rawPrefix')
  expect(match(heart, 'guan')?.rank).toBe('pinyinInner')
  expect(match(heart, 'xxg')?.rank).toBe('pinyinHead')
})

it('ranks a match that needs another reading of a character last', () => {
  const chongqing = key('重庆', [['chong', 'zhong'], ['qing']])
  expect(match(chongqing, 'zhongqing')?.rank).toBe('alternate')
  expect(match(chongqing, 'chongqing')?.rank).toBe('pinyinHead')
})

it('highlights the longest run, leftmost on a tie', () => {
  // A lone `x` fits both `心` and `血`; the run covering the most units wins, and
  // on a tie the earlier start does, so rank and highlight point at one run.
  expect(match(heart, 'x')?.span).toEqual({ from: 0, to: 0 })
  expect(match(heart, 'xg')?.span).toEqual({ from: 1, to: 2 })
})

it('leaves the span empty for a name match, which has no syllables to point at', () => {
  expect(match(heart, '心血管')?.span).toBeNull()
})

it('lists every session when the query is empty, newest first', () => {
  const entries = [
    { id: 'a', key: heart, startedAt: 1 },
    { id: 'b', key: people, startedAt: 2 },
  ]

  expect(rankSessions(entries, '').map((entry) => entry.id)).toEqual(['b', 'a'])
})

it('drops the sessions that do not match and orders the rest by rank', () => {
  const entries = [
    { id: 'inner', key: heart, startedAt: 3 },
    { id: 'prefix', key: key('guan报告', [['guan'], ['bao'], ['gao']]), startedAt: 1 },
    { id: 'none', key: people, startedAt: 2 },
  ]

  const ranked = rankSessions(entries, 'guan')

  // A name that starts with the query outranks one that only contains it, even
  // though the inner hit started later.
  expect(ranked.map((entry) => entry.id)).toEqual(['prefix', 'inner'])
  expect(ranked[1].hit?.rank).toBe('pinyinInner')
})
