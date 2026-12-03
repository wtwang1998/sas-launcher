import { expect, it } from 'vitest'
import {
  asUpdateTask,
  checkManifest,
  compareVersions,
  downloadRequest,
  isUpdateBusy,
  parseManifest,
  type Manifest,
  type UpdateCheck,
} from './update'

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
