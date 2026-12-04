import {
  Check,
  CircleAlert,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  MessageSquare,
  RefreshCw,
  Tag,
} from 'lucide-react'
import { useCallback, useId, useEffect, useRef, useState } from 'react'
import type { View } from '../api'
import { AppMark } from '../components/AppMark'
import { issueText, type Translator } from '../i18n'
import { copyVersion, LICENSE } from '../lib/about'
import { formatBytes, percentOf } from '../lib/format'
import {
  checkManifest,
  downloadRequest,
  type DownloadRequest,
  type Manifest,
  packageCheck,
  parseManifest,
  type UpdateCheck,
  type UpdateOffer,
  type UpdateTask,
  updateOffer,
} from '../lib/update'
import { useI18n } from '../i18n/provider'

export type AboutProps = {
  view: View
  /** why: What the shell's download is doing, kept outside this page so it survives a page switch. */
  task: UpdateTask
  /** why: The last check, kept outside this page so coming back does not ask the release again. */
  check: UpdateCheck
  onCheck: (check: UpdateCheck) => void
  onOpenRepository: () => Promise<void>
  onOpenIssues: () => Promise<void>
  onOpenReleases: () => Promise<void>
  onCheckUpdate: () => Promise<string>
  /** why: One release's own manifest, or null when no such release was published. */
  onCheckVersion: (version: string) => Promise<string | null>
  onVerifyDownloaded: (version: string, sha256: string) => Promise<boolean>
  onStartDownload: (request: DownloadRequest) => Promise<void>
  onCancelDownload: () => Promise<void>
  /** why: The package is only installed with the hash a remote manifest vouched for. */
  onInstall: (sha256: string) => void
  /** why: A package the released manifests do not name is gone from disk; the shell must forget it. */
  onDiscardUpdate: (version: string) => Promise<void>
  onUpdateInvalid: () => void
}

/** contract: A rejected command carries the code the page renders; anything else is unreadable. */
function issueCode(error: unknown) {
  if (error && typeof error === 'object' && 'code' in error) return String(error.code)
  return 'updateMetadata'
}

function statusIcon(offer: UpdateOffer, task: UpdateTask, check: UpdateCheck, unverified: boolean) {
  if (task.kind === 'failed') {
    return <CircleAlert size={16} aria-hidden="true" className="about-status-icon error" />
  }
  if (task.kind === 'downloading') {
    return <Download size={16} aria-hidden="true" className="about-status-icon info" />
  }
  if (offer.kind === 'download') {
    return <Download size={16} aria-hidden="true" className="about-status-icon info" />
  }
  if (unverified) {
    return <CircleAlert size={16} aria-hidden="true" className="about-status-icon error" />
  }
  if (offer.kind === 'install') {
    return <Check size={16} aria-hidden="true" className="about-status-icon ok" />
  }
  if (check.kind === 'latest') {
    return <Check size={16} aria-hidden="true" className="about-status-icon ok" />
  }
  if (check.kind === 'failed') {
    return <CircleAlert size={16} aria-hidden="true" className="about-status-icon error" />
  }
  return <RefreshCw size={16} aria-hidden="true" className="about-status-icon" />
}

function statusText(check: UpdateCheck, t: Translator, version: string) {
  switch (check.kind) {
    case 'checking':
      return t('about.updateChecking')
    case 'latest':
      return t('about.updateLatest', { version: `v${version}` })
    default:
      return ''
  }
}

/** contract: The download the shell is running outranks the last check: it is the newer news. */
function taskText(task: UpdateTask, t: Translator) {
  switch (task.kind) {
    case 'downloading':
      return t('about.updateDownloading', {
        done: formatBytes(task.done),
        total: formatBytes(task.total),
      })
    case 'ready':
      return t('about.updateReady', { version: `v${task.version}` })
    default:
      return ''
  }
}

export function About({
  view,
  task,
  check,
  onCheck,
  onOpenRepository,
  onOpenIssues,
  onOpenReleases,
  onCheckUpdate,
  onCheckVersion,
  onVerifyDownloaded,
  onStartDownload,
  onCancelDownload,
  onInstall,
  onDiscardUpdate,
  onUpdateInvalid,
}: AboutProps) {
  const { language, t } = useI18n()
  const id = useId()
  const [copied, setCopied] = useState(false)
  /** why: A link that would not open says so under the control that asked for it. */
  const [failure, setFailure] = useState<{ where: 'links' | 'update'; error: unknown } | null>(null)
  /** why: The hash a remote manifest vouched for; null until one does. */
  const [verified, setVerified] = useState<string | null>(null)
  /** why: No manifest could answer for this package; it stays on disk but is not installable. */
  const [unverified, setUnverified] = useState(false)
  const [verifying, setVerifying] = useState(false)
  /** contract: What the row offers once a check and the package in hand disagree. */
  const offer = updateOffer(task, check)

  async function copy() {
    setFailure(null)
    try {
      await navigator.clipboard.writeText(copyVersion(view.version, view.commit))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      setFailure({ where: 'links', error })
    }
  }

  async function open(where: 'links' | 'update', action: () => Promise<void>) {
    setFailure(null)
    try {
      await action()
    } catch (error) {
      setFailure({ where, error })
    }
  }

  /** contract: One check, whether the visitor asked for it or the visit itself did. */
  const startCheck = useCallback(async () => {
    onCheck({ kind: 'checking' })
    try {
      onCheck(checkManifest(view.version, await onCheckUpdate()))
    } catch (error) {
      onCheck({ kind: 'failed', code: issueCode(error) })
    }
  }, [view.version, onCheck, onCheckUpdate])

  async function runCheck() {
    setFailure(null)
    await startCheck()
  }

  async function download() {
    if (offer.kind !== 'download') return
    setFailure(null)
    try {
      await onStartDownload(downloadRequest(offer.manifest))
    } catch (error) {
      setFailure({ where: 'update', error })
    }
  }

  async function cancel() {
    setFailure(null)
    try {
      await onCancelDownload()
    } catch (error) {
      setFailure({ where: 'update', error })
    }
  }

  /**
   * why: A package on disk is only as trustworthy as a remote manifest for its own
   * version. The latest manifest settles it when it names that version; otherwise
   * the release's own manifest has to answer, and a release that never existed
   * takes the package down with it.
   */
  const inspectPackage = useCallback(
    async (version: string, sessionHash: string | null) => {
      setVerifying(true)
      const releaseManifest = async (): Promise<Manifest | null | 'unknown'> => {
        let text: string | null
        try {
          text = await onCheckVersion(version)
        } catch {
          return null
        }
        if (text === null) return 'unknown'
        const parsed = parseManifest(text)
        return parsed && parsed.version === version ? parsed : 'unknown'
      }
      try {
        let latest: UpdateCheck
        try {
          latest = checkManifest(view.version, await onCheckUpdate())
        } catch {
          // Offline: without a manifest from this session there is nothing to trust.
          if (!sessionHash) setUnverified(true)
          return
        }
        if (latest.kind === 'failed') {
          if (!sessionHash) setUnverified(true)
          return
        }
        onCheck(latest)
        const step = packageCheck(task, latest)
        if (step.kind === 'download') return
        const manifest = step.kind === 'verify' ? step.manifest : await releaseManifest()
        if (manifest === null) {
          // The manifest could not be fetched; the package stays but cannot be vouched for.
          if (!sessionHash) setUnverified(true)
          return
        }
        if (manifest === 'unknown') {
          // No release claims this version; the package is not an update.
          if (sessionHash) return
          await onDiscardUpdate(version).catch(() => undefined)
          setVerified(null)
          setFailure({ where: 'update', error: { code: 'updateUnknown' } })
          onUpdateInvalid()
          return
        }
        const matches = await onVerifyDownloaded(version, manifest.sha256).catch(() => false)
        if (!matches) {
          setVerified(null)
          setFailure({ where: 'update', error: { code: 'updateChecksum' } })
          onUpdateInvalid()
          return
        }
        setVerified(manifest.sha256)
        setUnverified(false)
      } finally {
        setVerifying(false)
      }
    },
    [
      task,
      view.version,
      onCheck,
      onCheckUpdate,
      onCheckVersion,
      onVerifyDownloaded,
      onDiscardUpdate,
      onUpdateInvalid,
    ],
  )

  /**
   * why: Opening the page is the moment someone cares about the version, so the check
   * happens then; the result lives in the shell, so a visit that already has an answer
   * neither asks again nor shows the row empty.
   */
  const autoCheckedOnce = useRef(false)
  useEffect(() => {
    if (autoCheckedOnce.current || task.kind === 'ready' || check.kind !== 'idle') return
    autoCheckedOnce.current = true
    void startCheck()
  }, [check.kind, task.kind, startCheck])

  /** why: The check runs once per package version; a retry is the same inspection. */
  const autoChecked = useRef<string | null>(null)
  useEffect(() => {
    if (task.kind !== 'ready' || autoChecked.current === task.version) return
    autoChecked.current = task.version
    setVerified(task.sha256 ?? null)
    setUnverified(false)
    void inspectPackage(task.version, task.sha256 ?? null)
  }, [task, inspectPackage])

  async function retryVerification() {
    if (task.kind !== 'ready') return
    setFailure(null)
    await inspectPackage(task.version, task.sha256 ?? null)
  }

  /** why: The release page is the way out when the download is blocked, so it stays quiet next to the update it backs up. */
  /** contract: What the row offers once a check and the package in hand disagree. */
  const busy = task.kind === 'downloading' || task.kind === 'ready'
  /** contract: The hash a remote manifest vouched for; the session's own download counts too. */
  const installHash = task.kind === 'ready' ? (verified ?? task.sha256 ?? null) : null
  /** why: The row names what the person can do; the shell's own words about why it failed stay in the payload. */
  const text =
    task.kind === 'failed'
      ? issueText(language, { code: task.code })
      : task.kind === 'downloading'
        ? taskText(task, t)
        : offer.kind === 'download'
          ? t('about.updateAvailable', { version: offer.manifest.tag })
          : task.kind === 'ready'
            ? unverified && installHash === null
              ? t('about.updateUnverified')
              : taskText(task, t)
            : check.kind === 'failed'
              ? issueText(language, { code: check.code })
              : statusText(check, t, view.version)

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{t('nav.about')}</h1>
          <p>{t('nav.aboutHelp')}</p>
        </div>
      </header>

      <section className="settings-group panel" aria-labelledby={`${id}-version`}>
        <h2 id={`${id}-version`}>{t('about.versionGroup')}</h2>
        <div className="about-identity">
          <AppMark size={34} />
          <span className="about-identity-name">
            {t('app.title')}
            <span className="chip chip-name about-version">v{view.version}</span>
            <span className="visually-hidden">{t('about.buildCommit')}</span>
            <span className="chip about-commit" title={t('about.buildCommit')}>
              {view.commit}
            </span>
          </span>
          <button type="button" className="button small about-copy" onClick={() => void copy()}>
            {copied ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <Copy size={15} aria-hidden="true" />
            )}
            {copied ? t('notice.copied') : t('about.copyVersion')}
          </button>
        </div>
        <div className="about-status">
          <span className="about-status-main">
            {text && statusIcon(offer, task, check, unverified && installHash === null)}
            <span className="about-status-text" id={`${id}-status`} role="status">
              {text}
            </span>
            {task.kind === 'downloading' && (
              <>
                <progress
                  className="about-progress"
                  {...(task.total > 0 ? { value: task.done, max: task.total } : {})}
                  aria-labelledby={`${id}-status`}
                />
                <span className="about-progress-percent">{percentOf(task.done, task.total)}%</span>
              </>
            )}
          </span>
          <span className="about-status-actions">
            {task.kind === 'downloading' && (
              <button type="button" className="button small" onClick={() => void cancel()}>
                {t('common.cancel')}
              </button>
            )}
            {offer.kind === 'install' && installHash !== null && (
              <button
                type="button"
                className="button small primary"
                onClick={() => onInstall(installHash)}
              >
                {t('about.updateInstall')}
              </button>
            )}
            {offer.kind === 'download' && (
              <button
                type="button"
                className="button small primary"
                onClick={() => void download()}
              >
                {t('about.updateDownload')}
              </button>
            )}
            {/* why: A package no manifest has vouched for can be checked again, but not installed. */}
            {task.kind === 'ready' && installHash === null && offer.kind !== 'download' && (
              <button
                type="button"
                className="button small"
                disabled={verifying}
                onClick={() => void retryVerification()}
              >
                <RefreshCw size={15} aria-hidden="true" />
                {t('about.checkUpdate')}
              </button>
            )}
            {/* why: The check steps aside while an update is in hand; looking again is not a question anyone asked. */}
            {!busy && offer.kind === 'none' && (
              <button
                type="button"
                className="button small"
                disabled={check.kind === 'checking'}
                onClick={() => void runCheck()}
              >
                <RefreshCw size={15} aria-hidden="true" />
                {t('about.checkUpdate')}
              </button>
            )}
          </span>
        </div>
        {failure?.where === 'update' && (
          <p className="about-error" role="status">
            {issueText(language, { code: issueCode(failure.error) })}
          </p>
        )}
      </section>

      <section className="settings-group panel" aria-labelledby={`${id}-links`}>
        <h2 id={`${id}-links`}>{t('about.linksGroup')}</h2>
        <button
          type="button"
          className="about-link"
          onClick={() => void open('links', onOpenRepository)}
        >
          <GitBranch size={16} aria-hidden="true" />
          <span>{t('about.repository')}</span>
          <ExternalLink className="about-link-arrow" size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="about-link"
          onClick={() => void open('links', onOpenReleases)}
        >
          <Tag size={16} aria-hidden="true" />
          <span>{t('about.changelog')}</span>
          <ExternalLink className="about-link-arrow" size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="about-link"
          onClick={() => void open('links', onOpenIssues)}
        >
          <MessageSquare size={16} aria-hidden="true" />
          <span>{t('about.reportIssue')}</span>
          <ExternalLink className="about-link-arrow" size={15} aria-hidden="true" />
        </button>
        {failure?.where === 'links' && (
          <p className="about-error" role="status">
            {issueText(language, { code: issueCode(failure.error) })}
          </p>
        )}
      </section>

      <p className="about-license">{LICENSE}</p>
    </>
  )
}
