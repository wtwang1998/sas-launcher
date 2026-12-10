/** contract: The static manifest the release workflow attaches beside the installer. */
export type Manifest = {
  tag: string
  version: string
  asset: string
  sha256: string
  size: number
}

/** contract: Where a check landed, including the code it stops with. */
export type UpdateCheck =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'latest' }
  | { kind: 'available'; manifest: Manifest }
  | { kind: 'failed'; code: string }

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
  | {
      kind: 'ready'
      tag: string
      version: string
      total: number
      /** contract: The hash the download verified; absent for a package from an earlier run. */
      sha256?: string
    }
  | { kind: 'failed'; code: string; detail?: string }

/** contract: The event the shell emits every time the download moves. */
export const UPDATE_EVENT = 'update-state'

/** contract: Where every release asset of this repository is published. */
const RELEASE_ASSETS = 'https://github.com/wtwang1998/sas-launcher/releases/download'

/** contract: What the release workflow attaches besides the installer itself. */
const SETUP_SUFFIX = '-Setup.exe'
const CHECKSUMS_NAME = 'SHA256SUMS.txt'

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

/**
 * contract: Tells a refused second download apart from a real failure: the row already
 * shows the running download and must keep it.
 */
export function isUpdateBusy(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  return (value as Record<string, unknown>).code === 'updateBusy'
}

/** contract: The installer a previous run downloaded and left on disk. */
export type DownloadedUpdate = { tag: string; version: string; total: number }

/**
 * contract: Reads one downloaded-package payload. A shape the shell could not have
 * written is not a package: the row keeps offering a download instead.
 */
export function asDownloaded(value: unknown): DownloadedUpdate | null {
  if (!value || typeof value !== 'object') return null
  const payload = value as Record<string, unknown>
  const tag = payload.tag
  const version = payload.version
  if (!isText(tag) || !isText(version) || tag !== `v${version}`) return null
  if (!isCount(payload.total)) return null
  return { tag, version, total: payload.total }
}

/**
 * contract: Reads one `update-state` payload. Anything that does not describe a real
 * download is dropped rather than rendered as a half-empty row.
 */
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
      return isText(payload.sha256)
        ? { kind: 'ready', tag, version, total: payload.total, sha256: payload.sha256 }
        : { kind: 'ready', tag, version, total: payload.total }
    case 'failed':
      if (!isText(payload.code)) return null
      return isText(payload.detail)
        ? { kind: 'failed', code: payload.code, detail: payload.detail }
        : { kind: 'failed', code: payload.code }
    default:
      return null
  }
}

/** contract: Splits `v1.2.3-rc.1` into its numbers and its pre-release tail. */
function splitVersion(version: string) {
  const bare = version.trim().replace(/^v/i, '')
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

/** contract: The version shape the release workflow writes, tag prefix aside. */
const VERSION_TEXT = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/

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

/**
 * contract: Whether the text names a release at all. The seen-version record is
 * user-editable settings JSON, so anything that is not a version is not evidence
 * the user skipped releases; it is read as never recorded.
 */
export function isReleaseVersion(text: string): boolean {
  return VERSION_TEXT.test(text.trim().replace(/^v/i, ''))
}

/** contract: What the seen version says about this launch, against the running build. */
export type SeenClassification = 'fresh' | 'same' | 'show' | 'future'

/**
 * contract: `fresh` silently adopts the running build, `show` owes the user the
 * releases in between, `same` has nothing to say, and `future` (a newer build
 * already recorded this seen version) is left untouched rather than rewritten.
 */
export function classifySeenVersion(lastSeen: string, current: string): SeenClassification {
  if (!isReleaseVersion(lastSeen)) return 'fresh'
  const order = compareVersions(lastSeen, current)
  if (order < 0) return 'show'
  if (order > 0) return 'future'
  return 'same'
}

/**
 * contract: The manifest fields the page can rely on. A field the release workflow
 * could not have written, such as a hash that is not 64 hex digits, is not an update:
 * the row falls back to the release page instead of downloading the wrong file.
 */
export function parseManifest(text: string): Manifest | null {
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return null
  }
  if (!body || typeof body !== 'object') return null
  const record = body as Record<string, unknown>
  const { tag, version, asset, sha256, size } = record
  if (!isText(tag) || !isText(version) || !isText(asset) || !isText(sha256)) return null
  if (tag !== `v${version}`) return null
  if (!VERSION_TEXT.test(version)) return null
  if (!asset.endsWith(SETUP_SUFFIX)) return null
  if (!/^[0-9a-f]{64}$/i.test(sha256)) return null
  if (!isCount(size) || size <= 0) return null
  return { tag, version, asset, sha256: sha256.toLowerCase(), size }
}

/**
 * contract: One read of the manifest, compared with the version that is running.
 * `releases/latest` only ever points at a published release, so a pre-release is
 * never offered as an update here.
 */
export function checkManifest(current: string, text: string): UpdateCheck {
  const manifest = parseManifest(text)
  if (!manifest) return { kind: 'failed', code: 'updateMetadata' }
  return compareVersions(manifest.tag, current) > 0
    ? { kind: 'available', manifest }
    : { kind: 'latest' }
}

/** contract: The two files the shell downloads for one manifest. */
export function downloadRequest(manifest: Manifest): DownloadRequest {
  const base = `${RELEASE_ASSETS}/${manifest.tag}`
  return {
    tag: manifest.tag,
    version: manifest.version,
    url: `${base}/${manifest.asset}`,
    size: manifest.size,
    checksumsUrl: `${base}/${CHECKSUMS_NAME}`,
  }
}

/** contract: What the update row offers once a check and a package in hand disagree. */
export type UpdateOffer =
  | { kind: 'none' }
  | { kind: 'install' }
  | { kind: 'download'; manifest: Manifest }

/**
 * contract: Installing a package older than the release the check just named would
 * only leave the newer one for the next visit, so the newer release wins the row.
 */
export function updateOffer(task: UpdateTask, check: UpdateCheck): UpdateOffer {
  const manifest = check.kind === 'available' ? check.manifest : null
  if (task.kind === 'ready') {
    return manifest && compareVersions(manifest.version, task.version) > 0
      ? { kind: 'download', manifest }
      : { kind: 'install' }
  }
  if (task.kind === 'idle' || task.kind === 'failed') {
    return manifest ? { kind: 'download', manifest } : { kind: 'none' }
  }
  return { kind: 'none' }
}

/** contract: Which manifest, if any, can vouch for the package in hand. */
export type PackageCheck =
  | { kind: 'none' }
  | { kind: 'download'; manifest: Manifest }
  | { kind: 'verify'; manifest: Manifest }
  | { kind: 'verify-release' }

/**
 * contract: A package is only as good as a remote manifest for its own version.
 * The latest manifest settles the package when it names that version; when it
 * cannot (older, unreadable), the package still has its own release manifest to
 * answer to.
 */
export function packageCheck(task: UpdateTask, check: UpdateCheck): PackageCheck {
  if (task.kind !== 'ready') return { kind: 'none' }
  if (check.kind === 'available') {
    const order = compareVersions(check.manifest.version, task.version)
    if (order > 0) return { kind: 'download', manifest: check.manifest }
    if (order === 0) return { kind: 'verify', manifest: check.manifest }
  }
  return { kind: 'verify-release' }
}
