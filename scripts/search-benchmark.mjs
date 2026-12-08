#!/usr/bin/env node
// Manual benchmark, not a test: the search budget in the design note is ≤ 1 ms
// per keystroke over a realistic list, and this prints what the current code
// actually spends so a change that makes it slower has a number to answer to.
//
// Run: node scripts/search-benchmark.mjs
import { performance } from 'node:perf_hooks'
import { match, rankSessions } from '../src/lib/search.ts'
import { buildKey } from '../src/lib/syllables.ts'

const names = [
  '心血管分析',
  '临床数据清洗',
  '报表模板',
  '财务分析',
  '统计分平台',
  '市场影响',
  '企业经营管理',
  '医疗设备分析',
  '纳入标准',
  '生产报告',
  '决策支持模型',
  '风险评分',
  '客户满意度',
  '产品定价',
  '采购计划',
  '维护记录',
  '安全检查',
  '数据清理',
  '报告生成',
  '项目管理',
]

const queries = ['XXG', 'xinxg', 'xxuegu', 'xixguan', 'xinxueguan', 'xueguan', 'fx', 'bgsc', 'zzz']
const rounds = 2000

const started = performance.now()
const keys = names.map((name) => buildKey(name))
const built = performance.now()
const entries = keys.map((key, index) => ({ id: String(index), key, startedAt: index }))

let hits = 0
for (let round = 0; round < rounds; round++) {
  for (const query of queries) {
    hits += rankSessions(entries, query).length
  }
}
const done = performance.now()

const keystrokes = rounds * queries.length
console.log(
  JSON.stringify(
    {
      entries: names.length,
      keystrokes,
      hits,
      buildKeysMs: +(built - started).toFixed(2),
      perKeystrokeUs: +(((done - built) * 1000) / keystrokes).toFixed(3),
      perItemUs: +(((done - built) * 1000) / (keystrokes * names.length)).toFixed(4),
      sample: queries.map((query) => [
        query,
        keys.filter((key) => match(key, query) !== null).length,
      ]),
    },
    null,
    1,
  ),
)
