/** contract: One downloadable file attached to a release. */
export type Asset = { name: string; url: string; size: number }

/** contract: One published release, as far as the about page cares. */
export type Release = { tag: string; prerelease: boolean; assets: Asset[] }

/** contract: Where a check landed, including the reasons it can stop early. */
export type UpdateCheck =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'latest' }
  | { kind: 'available'; tag: string; prerelease: boolean; assets: Asset[] }
  | { kind: 'failed'; reason: 'timeout' | 'offline' | 'rateLimited' | 'unreadable' }

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>

/** contract: What the shell needs to fetch one asset, and what the row needs to name it. */
export type DownloadRequest = {
  tag: string
  version: string
  url: string
  size: number
  checksumsUrl: string
}

/** contract: The download the shell is running, as the about row shows it. */
export type UpdateTask =
  | { kind: 'idle' }
  | { kind: 'downloading'; tag: string; version: string; done: number; total: number }
  | { kind: 'ready'; tag: string; version: string; total: number }
  | { kind: 'failed'; code: string; detail?: string }

/** contract: The event the shell emits every time the download moves. */
export const UPDATE_EVENT = 'update-state'

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

/**
 * contract: Reads one `update-state` payload. Anything that does not describe a real
 * download is dropped rather than rendered as a half-empty row.
 */
/**
 * contract: Tells a refused second download apart from a real failure: the row already
 * shows the running download and must keep it.
 */
export function isUpdateBusy(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  return (value as Record<string, unknown>).code === 'updateBusy'
}

export function asUpdateTask(value: unknown): UpdateTask | null {
  if (!value || typeof value !== 'object') return null
  const payload = value as Record<string, unknown>
  const tag = payload.tag
  const version = payload.version
  switch (payload.kind) {
    case 'idle':
      return { kind: 'idle' }
    case 'downloading':
      if (!isText(tag) || !isText(version)) return null
      if (!isCount(payload.done) || !isCount(payload.total)) return null
      return { kind: 'downloading', tag, version, done: payload.done, total: payload.total }
    case 'ready':
      if (!isText(tag) || !isText(version) || !isCount(payload.total)) return null
      return { kind: 'ready', tag, version, total: payload.total }
    case 'failed':
      if (!isText(payload.code)) return null
      return isText(payload.detail)
        ? { kind: 'failed', code: payload.code, detail: payload.detail }
        : { kind: 'failed', code: payload.code }
    default:
      return null
  }
}

const RELEASES = 'https://api.github.com/repos/wtwang1998/sas-launcher/releases?per_page=10'
const TIMEOUT_MS = 30_000

/** contract: What the release workflow attaches besides the installer itself. */
const SETUP_SUFFIX = '-Setup.exe'
const CHECKSUMS_NAME = 'SHA256SUMS.txt'

/** contract: `v0.4.0-rc.1` is release `0.4.0-rc.1`; the tag prefix is not part of the version. */
export function bareVersion(tag: string) {
  return tag.trim().replace(/^v/i, '')
}

/** contract: Splits `v1.2.3-rc.1` into its numbers and its pre-release tail. */
function splitVersion(version: string) {
  const bare = bareVersion(version)
  const dash = bare.indexOf('-')
  const core = dash === -1 ? bare : bare.slice(0, dash)
  const pre = dash === -1 ? '' : bare.slice(dash + 1)
  const numbers = core.split('.').map((part) => Number.parseInt(part, 10) || 0)
  while (numbers.length < 3) numbers.push(0)
  return { numbers, pre }
}

function comparePre(left: string, right: string) {
  const a = left.split('.')
  const b = right.split('.')
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    if (a[index] === undefined) return -1
    if (b[index] === undefined) return 1
    if (/^\d+$/.test(a[index]) && /^\d+$/.test(b[index])) {
      const difference = Number(a[index]) - Number(b[index])
      if (difference !== 0) return difference
    } else if (a[index] !== b[index]) {
      return a[index] < b[index] ? -1 : 1
    }
  }
  return 0
}

/** contract: `v0.3.10` sorts above `v0.3.9`, and a pre-release below its own release. */
export function compareVersions(left: string, right: string) {
  const a = splitVersion(left)
  const b = splitVersion(right)
  for (let index = 0; index < 3; index += 1) {
    if (a.numbers[index] !== b.numbers[index]) return a.numbers[index] - b.numbers[index]
  }
  if (a.pre === b.pre) return 0
  if (!a.pre) return 1
  if (!b.pre) return -1
  return comparePre(a.pre, b.pre)
}

/** contract: The assets on one release entry, with the fields the page needs and no others. */
function parseAssets(value: unknown): Asset[] {
  if (!Array.isArray(value)) return []
  const assets: Asset[] = []
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue
    const record = entry as Record<string, unknown>
    if (typeof record.name !== 'string' || typeof record.browser_download_url !== 'string') continue
    const size = typeof record.size === 'number' && record.size > 0 ? record.size : 0
    assets.push({ name: record.name, url: record.browser_download_url, size })
  }
  return assets
}

/** contract: The releases the API lists, minus the drafts only a maintainer can see. */
export function parseReleases(body: unknown): Release[] | null {
  if (!Array.isArray(body)) return null
  const releases: Release[] = []
  for (const entry of body) {
    if (!entry || typeof entry !== 'object') continue
    const record = entry as Record<string, unknown>
    if (record.draft === true || typeof record.tag_name !== 'string') continue
    releases.push({
      tag: record.tag_name,
      prerelease: record.prerelease === true,
      assets: parseAssets(record.assets),
    })
  }
  return releases
}

/**
 * why: The installer and the checksum file the release workflow attaches. A release
 * that carries neither cannot be installed from inside the app, so the page
 * falls back to the release link instead.
 */
export function installerAssets(release: Release) {
  const setup = release.assets.find((asset) => asset.name.endsWith(SETUP_SUFFIX))
  const checksums = release.assets.find((asset) => asset.name === CHECKSUMS_NAME)
  if (!setup || !checksums) return null
  return { setup, checksums }
}

/** contract: The highest listed release that is newer than the one running. */
export function newestRelease(releases: Release[], current: string): Release | null {
  let newest: Release | null = null
  for (const release of releases) {
    if (compareVersions(release.tag, current) <= 0) continue
    if (!newest || compareVersions(release.tag, newest.tag) > 0) newest = release
  }
  return newest
}

/**
 * why: One unauthenticated request to the releases list. Its rate limit is sixty an
 * hour per origin address, so this only ever runs on a click, never on a timer.
 */
export async function checkForUpdate(
  current: string,
  fetcher: Fetch = (url, init) => fetch(url, init),
  timeout = TIMEOUT_MS,
): Promise<UpdateCheck> {
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), timeout)
  try {
    const response = await fetcher(RELEASES, {
      signal: abort.signal,
      headers: { accept: 'application/vnd.github+json' },
    })
    if (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0') {
      return { kind: 'failed', reason: 'rateLimited' }
    }
    if (!response.ok) return { kind: 'failed', reason: 'unreadable' }
    let body: unknown
    try {
      body = await response.json()
    } catch {
      return { kind: 'failed', reason: 'unreadable' }
    }
    const releases = parseReleases(body)
    if (!releases) return { kind: 'failed', reason: 'unreadable' }
    const newest = newestRelease(releases, current)
    return newest ? { kind: 'available', ...newest } : { kind: 'latest' }
  } catch (error) {
    const name =
      error && typeof error === 'object' && 'name' in error ? String(error.name) : 'unknown'
    return { kind: 'failed', reason: name === 'AbortError' ? 'timeout' : 'offline' }
  } finally {
    clearTimeout(timer)
  }
}
