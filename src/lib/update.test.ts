import { expect, it } from 'vitest'
import {
  asUpdateTask,
  bareVersion,
  checkForUpdate,
  compareVersions,
  installerAssets,
  isUpdateBusy,
  newestRelease,
  parseReleases,
  type Asset,
  type Release,
  type UpdateCheck,
} from './update'

/** contract: A fetch that answers once with a canned status and body. */
const reply = (status: number, body: unknown, headers: Record<string, string> = {}) => {
  return async () =>
    ({
      ok: status >= 200 && status < 300,
      status,
      headers: new Headers(headers),
      json: async () => body,
    }) as unknown as Response
}

const unreachable = async (): Promise<Response> => {
  throw new TypeError('Failed to fetch')
}

const timedOut = async (): Promise<Response> => {
  throw new DOMException('The operation was aborted.', 'AbortError')
}

it('a_ten_release_sorts_above_the_nine_before_it', () => {
  const cases: { left: string; right: string; order: -1 | 0 | 1 }[] = [
    { left: 'v0.3.10', right: 'v0.3.9', order: 1 },
    { left: 'v0.3.0', right: 'v0.2.9', order: 1 },
    { left: 'v0.3.0', right: '0.3.0', order: 0 },
    { left: 'v1.0.0-rc.1', right: 'v1.0.0', order: -1 },
    { left: 'v1.0.0', right: 'v1.0.0-rc.1', order: 1 },
    { left: 'v0.4.0-rc.1', right: 'v0.3.0', order: 1 },
    { left: 'v0.3.0-rc.2', right: 'v0.3.0-rc.10', order: -1 },
  ]

  for (const { left, right, order } of cases) {
    expect(Math.sign(compareVersions(left, right)), `${left} vs ${right}`).toBe(order)
    expect(Math.sign(compareVersions(right, left)), `${right} vs ${left}`).toBe(
      order === 0 ? 0 : -order,
    )
  }
})

it('a_draft_is_not_a_release_anyone_can_reach', () => {
  const releases = parseReleases([
    { tag_name: 'v0.5.0', draft: true, prerelease: true },
    { tag_name: 'v0.4.0', draft: false, prerelease: true },
    { tag_name: 'v0.3.9', prerelease: false },
    { name: 'no tag at all' },
    'not even an object',
  ])

  expect(releases).toEqual<Release[]>([
    { tag: 'v0.4.0', prerelease: true, assets: [] },
    { tag: 'v0.3.9', prerelease: false, assets: [] },
  ])
})

it('a_body_that_is_not_a_list_cannot_be_read', () => {
  expect(parseReleases({ message: 'API rate limit exceeded' })).toBeNull()
  expect(parseReleases(null)).toBeNull()
  expect(parseReleases([])).toEqual([])
})

it('the_newest_release_has_to_be_above_the_one_running', () => {
  const releases: Release[] = [
    { tag: 'v0.2.0', prerelease: true, assets: [] },
    { tag: 'v0.4.0-rc.2', prerelease: true, assets: [] },
    { tag: 'v0.4.0-rc.10', prerelease: true, assets: [] },
    { tag: 'v0.3.0', prerelease: true, assets: [] },
  ]

  expect(newestRelease(releases, '0.3.0')).toEqual<Release>({
    tag: 'v0.4.0-rc.10',
    prerelease: true,
    assets: [],
  })
  expect(newestRelease(releases, '0.4.0')).toBeNull()
  expect(newestRelease([], '0.3.0')).toBeNull()
})

it('the_check_reports_what_it_found_and_why_it_stopped', async () => {
  const cases: { name: string; fetch: () => Promise<Response>; expected: UpdateCheck }[] = [
    {
      name: 'newer',
      fetch: reply(200, [{ tag_name: 'v0.4.0', draft: false, prerelease: true }]),
      expected: { kind: 'available', tag: 'v0.4.0', prerelease: true, assets: [] },
    },
    {
      name: 'same',
      fetch: reply(200, [{ tag_name: 'v0.3.0', draft: false, prerelease: true }]),
      expected: { kind: 'latest' },
    },
    {
      name: 'rate limited',
      fetch: reply(403, { message: 'API rate limit exceeded' }, { 'x-ratelimit-remaining': '0' }),
      expected: { kind: 'failed', reason: 'rateLimited' },
    },
    {
      name: 'forbidden for another reason',
      fetch: reply(403, { message: 'nope' }, { 'x-ratelimit-remaining': '7' }),
      expected: { kind: 'failed', reason: 'unreadable' },
    },
    {
      name: 'an html login page',
      fetch: async () =>
        ({ ok: true, status: 200, headers: new Headers(), json: async () => '<html>' }) as never,
      expected: { kind: 'failed', reason: 'unreadable' },
    },
    { name: 'unreachable', fetch: unreachable, expected: { kind: 'failed', reason: 'offline' } },
    { name: 'timed out', fetch: timedOut, expected: { kind: 'failed', reason: 'timeout' } },
  ]

  for (const { name, fetch, expected } of cases) {
    expect(await checkForUpdate('0.3.0', fetch), name).toEqual(expected)
  }
})

it('a_release_carries_the_assets_that_can_be_downloaded', () => {
  const releases = parseReleases([
    {
      tag_name: 'v0.4.0',
      prerelease: false,
      assets: [
        {
          name: 'SAS-Launcher-0.4.0-x64-Setup.exe',
          browser_download_url: 'https://github.com/o/r/releases/download/v0.4.0/a.exe',
          size: 9_000_000,
        },
        {
          name: 'SHA256SUMS.txt',
          browser_download_url: 'https://github.com/o/r/releases/download/v0.4.0/SHA256SUMS.txt',
          size: 96,
        },
        {
          name: 'notes.md',
          browser_download_url: 'https://github.com/o/r/releases/download/v0.4.0/notes.md',
          size: 12,
        },
        { name: 'no url at all', size: 1 },
        'not even an object',
      ],
    },
    { tag_name: 'v0.3.9', prerelease: false, assets: 'nope' },
  ])

  expect(releases).toEqual<Release[]>([
    {
      tag: 'v0.4.0',
      prerelease: false,
      assets: [
        {
          name: 'SAS-Launcher-0.4.0-x64-Setup.exe',
          url: 'https://github.com/o/r/releases/download/v0.4.0/a.exe',
          size: 9_000_000,
        },
        {
          name: 'SHA256SUMS.txt',
          url: 'https://github.com/o/r/releases/download/v0.4.0/SHA256SUMS.txt',
          size: 96,
        },
        {
          name: 'notes.md',
          url: 'https://github.com/o/r/releases/download/v0.4.0/notes.md',
          size: 12,
        },
      ],
    },
    { tag: 'v0.3.9', prerelease: false, assets: [] },
  ])
})

it('the_installer_and_its_checksums_are_the_only_assets_that_matter', () => {
  const setup: Asset = {
    name: 'SAS-Launcher-0.4.0-x64-Setup.exe',
    url: 'https://github.com/o/r/releases/download/v0.4.0/a.exe',
    size: 9_000_000,
  }
  const sums: Asset = {
    name: 'SHA256SUMS.txt',
    url: 'https://github.com/o/r/releases/download/v0.4.0/SHA256SUMS.txt',
    size: 96,
  }
  const notes: Asset = {
    name: 'notes.md',
    url: 'https://github.com/o/r/releases/download/v0.4.0/notes.md',
    size: 12,
  }
  const release = (assets: Asset[]): Release => ({ tag: 'v0.4.0', prerelease: false, assets })

  expect(installerAssets(release([notes, setup, sums]))).toEqual({ setup, checksums: sums })
  expect(installerAssets(release([setup]))).toBeNull()
  expect(installerAssets(release([sums, notes]))).toBeNull()
  expect(installerAssets(release([]))).toBeNull()
})

it('a_tag_names_its_version_without_the_prefix', () => {
  expect(bareVersion('v0.4.0')).toBe('0.4.0')
  expect(bareVersion('v0.4.0-rc.1')).toBe('0.4.0-rc.1')
  expect(bareVersion('0.4.0')).toBe('0.4.0')
})

it('an_update_event_says_how_far_the_download_has_come', () => {
  expect(
    asUpdateTask({ kind: 'downloading', tag: 'v0.4.0', version: '0.4.0', done: 2048, total: 8192 }),
  ).toEqual({ kind: 'downloading', tag: 'v0.4.0', version: '0.4.0', done: 2048, total: 8192 })
  expect(asUpdateTask({ kind: 'ready', tag: 'v0.4.0', version: '0.4.0', total: 8192 })).toEqual({
    kind: 'ready',
    tag: 'v0.4.0',
    version: '0.4.0',
    total: 8192,
  })
  expect(asUpdateTask({ kind: 'failed', code: 'updateChecksum' })).toEqual({
    kind: 'failed',
    code: 'updateChecksum',
  })
  expect(asUpdateTask({ kind: 'failed', code: 'updateDisk', detail: 'os error 112' })).toEqual({
    kind: 'failed',
    code: 'updateDisk',
    detail: 'os error 112',
  })
})

it('an_idle_event_clears_the_row', () => {
  expect(asUpdateTask({ kind: 'idle' })).toEqual({ kind: 'idle' })
})

it('a_busy_download_is_told_apart_from_a_failure', () => {
  expect(isUpdateBusy({ code: 'updateBusy', message: 'busy' })).toBe(true)
  expect(isUpdateBusy({ code: 'updateDisk' })).toBe(false)
  expect(isUpdateBusy(null)).toBe(false)
})

it('an_update_event_that_makes_no_sense_is_ignored', () => {
  for (const value of [
    null,
    42,
    'downloading',
    {},
    { kind: 'finished' },
    { kind: 'ready', tag: 'v0.4.0' },
    { kind: 'downloading', tag: 'v0.4.0', version: '0.4.0', done: Number.NaN, total: 8192 },
    { kind: 'downloading', tag: 'v0.4.0', version: '0.4.0', done: -1, total: 8192 },
    { kind: 'downloading', tag: '', version: '0.4.0', done: 1, total: 2 },
    { kind: 'failed', code: '' },
  ]) {
    expect(asUpdateTask(value), JSON.stringify(value)).toBeNull()
  }
})
