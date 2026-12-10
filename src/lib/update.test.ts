import { expect, it } from 'vitest'
import versionOrder from '../../shared/version-order.json'
import {
  asDownloaded,
  asUpdateTask,
  checkManifest,
  classifySeenVersion,
  compareVersions,
  downloadRequest,
  isReleaseVersion,
  isUpdateBusy,
  packageCheck,
  parseManifest,
  updateOffer,
  type Manifest,
  type UpdateCheck,
  type UpdateTask,
} from './update'

it('a_ten_release_sorts_above_the_nine_before_it', () => {
  // contract: The spec both ends read; the JSON import widens `order` to number.
  const cases = versionOrder.cases as { left: string; right: string; order: -1 | 0 | 1 }[]

  for (const { left, right, order } of cases) {
    expect(Math.sign(compareVersions(left, right)), `${left} vs ${right}`).toBe(order)
    expect(Math.sign(compareVersions(right, left)), `${right} vs ${left}`).toBe(
      order === 0 ? 0 : -order,
    )
  }
})

/** contract: The manifest the release workflow writes, as a worked example. */
const manifest = {
  version: '0.4.0',
  tag: 'v0.4.0',
  asset: 'SAS-Launcher-0.4.0-x64-Setup.exe',
  sha256: '5114E44D5FBFB9D7B4DB0F94ED30246D127706FADAC25079FF347CF55BD2EF79',
  size: 2_989_010,
}

it('the_manifest_names_the_installer_its_hash_and_its_size', () => {
  expect(parseManifest(JSON.stringify(manifest))).toEqual<Manifest>({
    tag: 'v0.4.0',
    version: '0.4.0',
    asset: 'SAS-Launcher-0.4.0-x64-Setup.exe',
    sha256: '5114e44d5fbfb9d7b4db0f94ed30246d127706fadac25079ff347cf55bd2ef79',
    size: 2_989_010,
  })
})

it('a_manifest_the_workflow_could_not_have_written_is_not_an_update', () => {
  const cases: { name: string; text: string }[] = [
    { name: 'not json at all', text: '<html>not a manifest</html>' },
    { name: 'an empty body', text: '{}' },
    { name: 'no asset', text: JSON.stringify({ ...manifest, asset: '' }) },
    {
      name: 'an asset that is not an installer',
      text: JSON.stringify({ ...manifest, asset: 'notes.md' }),
    },
    { name: 'a short hash', text: JSON.stringify({ ...manifest, sha256: 'abc123' }) },
    {
      name: 'a hash with a stray letter',
      text: JSON.stringify({ ...manifest, sha256: `${manifest.sha256}g` }),
    },
    {
      name: 'a version that is not three numbers',
      text: JSON.stringify({ ...manifest, version: '0.4' }),
    },
    {
      name: 'a tag that disagrees with its version',
      text: JSON.stringify({ ...manifest, tag: 'v0.5.0' }),
    },
    { name: 'a zero size', text: JSON.stringify({ ...manifest, size: 0 }) },
    { name: 'a size that is not a number', text: JSON.stringify({ ...manifest, size: 'big' }) },
  ]

  for (const { name, text } of cases) {
    expect(parseManifest(text), name).toBeNull()
  }
})

it('a_manifest_above_the_running_version_is_an_update', () => {
  const parsed = parseManifest(JSON.stringify(manifest)) as Manifest
  expect(checkManifest('0.3.0', JSON.stringify(manifest))).toEqual<UpdateCheck>({
    kind: 'available',
    manifest: parsed,
  })
})

it('a_manifest_that_is_not_above_the_running_version_is_no_news', () => {
  expect(checkManifest('0.4.0', JSON.stringify(manifest))).toEqual<UpdateCheck>({ kind: 'latest' })
  expect(checkManifest('0.4.1', JSON.stringify(manifest))).toEqual<UpdateCheck>({ kind: 'latest' })
})

it('a_manifest_that_cannot_be_read_stops_with_a_code_the_page_can_show', () => {
  expect(checkManifest('0.3.0', 'not json')).toEqual<UpdateCheck>({
    kind: 'failed',
    code: 'updateMetadata',
  })
})

it('the_download_asks_for_the_two_files_under_the_manifest_tag', () => {
  const parsed = parseManifest(JSON.stringify(manifest)) as Manifest
  expect(downloadRequest(parsed)).toEqual({
    tag: 'v0.4.0',
    version: '0.4.0',
    url: 'https://github.com/wtwang1998/sas-launcher/releases/download/v0.4.0/SAS-Launcher-0.4.0-x64-Setup.exe',
    size: 2_989_010,
    checksumsUrl:
      'https://github.com/wtwang1998/sas-launcher/releases/download/v0.4.0/SHA256SUMS.txt',
  })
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

it('a_downloaded_package_names_its_tag_its_version_and_its_size', () => {
  expect(asDownloaded({ tag: 'v0.4.0', version: '0.4.0', total: 5 })).toEqual({
    tag: 'v0.4.0',
    version: '0.4.0',
    total: 5,
  })

  const cases: { name: string; value: unknown }[] = [
    { name: 'nothing', value: null },
    { name: 'a string', value: 'v0.4.0' },
    { name: 'an empty object', value: {} },
    { name: 'no tag', value: { version: '0.4.0', total: 5 } },
    {
      name: 'a tag that disagrees with the version',
      value: { tag: 'v0.5.0', version: '0.4.0', total: 5 },
    },
    { name: 'no size', value: { tag: 'v0.4.0', version: '0.4.0' } },
    { name: 'a negative size', value: { tag: 'v0.4.0', version: '0.4.0', total: -1 } },
    { name: 'a size that is not a number', value: { tag: 'v0.4.0', version: '0.4.0', total: '5' } },
  ]
  for (const { name, value } of cases) {
    expect(asDownloaded(value), name).toBeNull()
  }
})

it('a_ready_event_carries_the_hash_the_download_checked', () => {
  const hash = 'a'.repeat(64)

  expect(
    asUpdateTask({ kind: 'ready', tag: 'v0.4.0', version: '0.4.0', total: 8192, sha256: hash }),
  ).toEqual({ kind: 'ready', tag: 'v0.4.0', version: '0.4.0', total: 8192, sha256: hash })
  // A session anchor the event could not provide leaves the row to verify online.
  expect(asUpdateTask({ kind: 'ready', tag: 'v0.4.0', version: '0.4.0', total: 8192 })).toEqual({
    kind: 'ready',
    tag: 'v0.4.0',
    version: '0.4.0',
    total: 8192,
  })
  expect(
    asUpdateTask({ kind: 'ready', tag: 'v0.4.0', version: '0.4.0', total: 8192, sha256: 42 }),
  ).toEqual({ kind: 'ready', tag: 'v0.4.0', version: '0.4.0', total: 8192 })
})

it('the_package_check_names_which_manifest_must_verify_it', () => {
  const ready: UpdateTask = { kind: 'ready', tag: 'v0.4.0', version: '0.4.0', total: 5 }
  const cases: {
    name: string
    task: UpdateTask
    check: UpdateCheck
    kind: 'none' | 'download' | 'verify' | 'verify-release'
    version?: string
  }[] = [
    { name: 'no package in hand', task: { kind: 'idle' }, check: checked('0.5.0'), kind: 'none' },
    {
      name: 'a newer release outranks the package',
      task: ready,
      check: checked('0.5.0'),
      kind: 'download',
      version: '0.5.0',
    },
    {
      name: 'the package is the latest release',
      task: ready,
      check: checked('0.4.0'),
      kind: 'verify',
      version: '0.4.0',
    },
    {
      name: 'the latest release is older than the package',
      task: ready,
      check: checked('0.3.0'),
      kind: 'verify-release',
    },
    {
      name: 'the latest check says the running app is up to date',
      task: ready,
      check: { kind: 'latest' },
      kind: 'verify-release',
    },
    {
      name: 'the latest manifest cannot be read',
      task: ready,
      check: { kind: 'failed', code: 'updateMetadata' },
      kind: 'verify-release',
    },
  ]

  for (const { name, task, check, kind, version } of cases) {
    const step = packageCheck(task, check)
    expect(step.kind, name).toBe(kind)
    if (step.kind === 'download' || step.kind === 'verify') {
      expect(step.manifest.version, name).toBe(version)
    }
  }
})

/** contract: A check that found one release, and a task in the given shape. */
function checked(version: string): UpdateCheck {
  return { kind: 'available', manifest: { ...manifest, version, tag: `v${version}` } }
}

it('the_update_row_never_offers_an_older_package_than_the_release_it_knows', () => {
  const ready: UpdateTask = { kind: 'ready', tag: 'v0.4.0', version: '0.4.0', total: 5 }
  const idle: UpdateTask = { kind: 'idle' }
  const cases: {
    name: string
    task: UpdateTask
    check: UpdateCheck
    kind: 'none' | 'install' | 'download'
    version?: string
  }[] = [
    { name: 'nothing known', task: idle, check: { kind: 'idle' }, kind: 'none' },
    {
      name: 'a release to download',
      task: idle,
      check: checked('0.4.0'),
      kind: 'download',
      version: '0.4.0',
    },
    { name: 'already the latest', task: idle, check: { kind: 'latest' }, kind: 'none' },
    {
      name: 'a failed check',
      task: idle,
      check: { kind: 'failed', code: 'updateMetadata' },
      kind: 'none',
    },
    {
      name: 'a download still running',
      task: { kind: 'downloading', tag: 'v0.4.0', version: '0.4.0', done: 1, total: 2 },
      check: checked('0.5.0'),
      kind: 'none',
    },
    { name: 'a package in hand', task: ready, check: { kind: 'idle' }, kind: 'install' },
    { name: 'a check still running', task: ready, check: { kind: 'checking' }, kind: 'install' },
    {
      name: 'the release page says nothing newer',
      task: ready,
      check: { kind: 'latest' },
      kind: 'install',
    },
    {
      name: 'a failed check keeps the package usable',
      task: ready,
      check: { kind: 'failed', code: 'updateMetadata' },
      kind: 'install',
    },
    { name: 'the package is the release', task: ready, check: checked('0.4.0'), kind: 'install' },
    {
      name: 'the release is newer than the package',
      task: ready,
      check: checked('0.5.0'),
      kind: 'download',
      version: '0.5.0',
    },
    {
      name: 'the release is older than the package',
      task: ready,
      check: checked('0.3.0'),
      kind: 'install',
    },
    {
      name: 'a failed download can still offer the release',
      task: { kind: 'failed', code: 'updateDownload' },
      check: checked('0.4.0'),
      kind: 'download',
      version: '0.4.0',
    },
  ]

  for (const { name, task, check, kind, version } of cases) {
    const offer = updateOffer(task, check)
    expect(offer.kind, name).toBe(kind)
    if (offer.kind === 'download') expect(offer.manifest.version, name).toBe(version)
  }
})

it('only_a_bare_version_with_an_optional_v_is_a_version', () => {
  const cases: { name: string; text: string; valid: boolean }[] = [
    { name: 'plain', text: '0.10.0', valid: true },
    { name: 'with a tag prefix', text: 'v0.10.0', valid: true },
    { name: 'padded', text: ' 0.10.0 ', valid: true },
    { name: 'pre-release', text: '0.10.0-rc.1', valid: true },
    { name: 'two parts', text: '0.9', valid: false },
    { name: 'empty', text: '', valid: false },
    { name: 'words', text: 'garbage', valid: false },
    { name: 'prefixed words', text: 'x0.10.0', valid: false },
  ]

  for (const { name, text, valid } of cases) {
    expect(isReleaseVersion(text), name).toBe(valid)
  }
})

it('the_seen_version_classifies_against_the_running_build', () => {
  const cases: { name: string; lastSeen: string; current: string; kind: string }[] = [
    { name: 'never recorded', lastSeen: '', current: '0.10.0', kind: 'fresh' },
    { name: 'hand-edited garbage', lastSeen: 'garbage', current: '0.10.0', kind: 'fresh' },
    { name: 'two parts is not a version', lastSeen: '0.9', current: '0.10.0', kind: 'fresh' },
    { name: 'an older release', lastSeen: '0.9.0', current: '0.10.0', kind: 'show' },
    {
      name: 'a pre-release of the running build',
      lastSeen: '0.10.0-rc.1',
      current: '0.10.0',
      kind: 'show',
    },
    { name: 'the running build', lastSeen: '0.10.0', current: '0.10.0', kind: 'same' },
    { name: 'the running tag', lastSeen: 'v0.10.0', current: '0.10.0', kind: 'same' },
    { name: 'a newer build than this one', lastSeen: '0.11.0', current: '0.10.0', kind: 'future' },
  ]

  for (const { name, lastSeen, current, kind } of cases) {
    expect(classifySeenVersion(lastSeen, current), name).toBe(kind)
  }
})
