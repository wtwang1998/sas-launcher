import { expect, it } from 'vitest'
import {
  formatArgv,
  formatElapsed,
  formatBytes,
  formatModified,
  formatStartedAt,
  joinList,
  percentOf,
  quoteArgument,
} from './format'

it('argv_is_quoted_like_a_windows_command_line', () => {
  const argv = [
    'C:\\SAS\\sas.exe',
    '-CONFIG',
    'C:\\Program Files\\SASHome\\nls\\u8\\sasv9.cfg',
    '-AWSTITLE',
    '项目 A · UTF-8',
    '-NORSASUSER',
  ]
  expect(quoteArgument('sas.exe')).toBe('sas.exe')
  expect(quoteArgument('C:\\SAS 9.4\\sasv9.cfg')).toBe('"C:\\SAS 9.4\\sasv9.cfg"')
  expect(formatArgv(argv)).toBe(
    'C:\\SAS\\sas.exe -CONFIG "C:\\Program Files\\SASHome\\nls\\u8\\sasv9.cfg" -AWSTITLE "项目 A · UTF-8" -NORSASUSER',
  )
  expect(formatArgv([])).toBe('')
})

it('list_join_uses_the_separator_of_the_language', () => {
  expect(joinList('zh-Hans', ['界面设置', '环境设置'])).toBe('界面设置、环境设置')
  expect(joinList('zh-Hans', ['a', 'b', 'c'])).toBe('a、b、c')
  expect(joinList('en', ['Interface', 'Environment'])).toBe('Interface, Environment')
  expect(joinList('en', ['a', 'b', 'c'])).toBe('a, b, c')
  expect(joinList('zh-Hans', [])).toBe('')
  expect(joinList('zh-Hans', ['only'])).toBe('only')
})

it('stamps_render_in_24_hour_form_and_keep_their_missing_value', () => {
  const stamp = Date.UTC(2026, 0, 2, 9, 5)
  expect(formatStartedAt(stamp, 'zh-Hans')).toContain('2026')
  expect(formatStartedAt(stamp, 'en')).toContain('2026')
  // 24-hour form in both languages, so a diagnostic never says AM/PM in one UI and 14:42 in the other.
  expect(formatStartedAt(stamp, 'en')).not.toMatch(/AM|PM/)
  expect(formatModified('en', stamp)).not.toMatch(/AM|PM/)
  expect(formatStartedAt(0, 'zh-Hans')).toBe('—')
  expect(formatStartedAt(Number.NaN, 'en')).toBe('—')
  expect(formatModified('zh-Hans', 0)).toBe('')
})

it('a_size_is_shown_in_the_largest_unit_that_fits', () => {
  const cases: [number, string][] = [
    [0, '0 B'],
    [999, '999 B'],
    [1024, '1.0 KB'],
    [1536, '1.5 KB'],
    [1024 * 1024, '1.0 MB'],
    [9_000_000, '8.6 MB'],
    [1024 ** 3, '1.0 GB'],
    [1024 ** 4, '1024.0 GB'],
    [-5, '0 B'],
    [Number.NaN, '0 B'],
  ]

  for (const [bytes, text] of cases) expect(formatBytes(bytes), String(bytes)).toBe(text)
})

it('progress_never_claims_a_download_finished_before_it_did', () => {
  expect(percentOf(0, 100)).toBe(0)
  expect(percentOf(1, 3)).toBe(33)
  expect(percentOf(99, 100)).toBe(99)
  expect(percentOf(100, 100)).toBe(100)
  expect(percentOf(200, 100)).toBe(100)
  expect(percentOf(-1, 100)).toBe(0)
  // An unknown total is a bar without a value, not a finished download.
  expect(percentOf(5, 0)).toBe(0)
  expect(percentOf(0, 0)).toBe(0)
  expect(percentOf(Number.NaN, 100)).toBe(0)
})

it('a_running_time_is_reported_in_its_largest_filled_unit', () => {
  const startedAt = 1_000_000
  expect(formatElapsed(startedAt, startedAt + 45_000)).toBe('45s')
  expect(formatElapsed(startedAt, startedAt + 90_000)).toBe('1m')
  expect(formatElapsed(startedAt, startedAt + 3_700_000)).toBe('1h')
  expect(formatElapsed(startedAt, startedAt + 90_000_000)).toBe('1d')
  // A clock that went backwards must not print a negative age.
  expect(formatElapsed(startedAt, startedAt - 5_000)).toBe('0s')
})
