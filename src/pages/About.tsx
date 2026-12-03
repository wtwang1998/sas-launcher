import {
  Check,
  CircleAlert,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  MessageSquare,
  RefreshCw,
  SquareTerminal,
} from 'lucide-react'
import { useId, useState } from 'react'
import type { View } from '../api'
import { issueText, type Translator } from '../i18n'
import { copyVersion, LICENSE } from '../lib/about'
import { formatBytes, percentOf } from '../lib/format'
import {
  checkManifest,
  downloadRequest,
  type DownloadRequest,
  type UpdateCheck,
  type UpdateTask,
} from '../lib/update'
import { useI18n } from '../i18n/provider'

export type AboutProps = {
  view: View
  /** why: What the shell's download is doing, kept outside this page so it survives a page switch. */
  task: UpdateTask
  onOpenRepository: () => Promise<void>
  onOpenIssues: () => Promise<void>
  onOpenRelease: (tag: string) => Promise<void>
  onOpenReleases: () => Promise<void>
  onCheckUpdate: () => Promise<string>
  onStartDownload: (request: DownloadRequest) => Promise<void>
  onCancelDownload: () => Promise<void>
  onInstall: () => void
}

/** contract: A rejected command carries the code the page renders; anything else is unreadable. */
function issueCode(error: unknown) {
  if (error && typeof error === 'object' && 'code' in error) return String(error.code)
  return 'updateMetadata'
}

function statusIcon(check: UpdateCheck, task: UpdateTask) {
  if (task.kind === 'failed') {
    return <CircleAlert size={16} aria-hidden="true" className="about-status-icon error" />
  }
  if (task.kind === 'downloading') {
    return <Download size={16} aria-hidden="true" className="about-status-icon info" />
  }
  if (task.kind === 'ready') {
    return <Check size={16} aria-hidden="true" className="about-status-icon ok" />
  }
  if (check.kind === 'latest') {
    return <Check size={16} aria-hidden="true" className="about-status-icon ok" />
  }
  if (check.kind === 'available') {
    return <Download size={16} aria-hidden="true" className="about-status-icon info" />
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
    case 'available':
      return t('about.updateAvailable', { version: check.manifest.tag })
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
  onOpenRepository,
  onOpenIssues,
  onOpenRelease,
  onOpenReleases,
  onCheckUpdate,
  onStartDownload,
  onCancelDownload,
  onInstall,
}: AboutProps) {
  const { language, t } = useI18n()
  const id = useId()
  const [copied, setCopied] = useState(false)
  const [check, setCheck] = useState<UpdateCheck>({ kind: 'idle' })
  /** why: A link that would not open says so under the control that asked for it. */
  const [failure, setFailure] = useState<{ where: 'links' | 'update'; error: unknown } | null>(null)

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

  async function runCheck() {
    setFailure(null)
    setCheck({ kind: 'checking' })
    try {
      setCheck(checkManifest(view.version, await onCheckUpdate()))
    } catch (error) {
      setCheck({ kind: 'failed', code: issueCode(error) })
    }
  }

  async function download() {
    if (check.kind !== 'available') return
    setFailure(null)
    try {
      await onStartDownload(downloadRequest(check.manifest))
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

  /** why: The release page is the way out when the download is blocked, so it stays quiet next to the update it backs up. */
  function releasePage(action: () => Promise<void>) {
    return (
      <button
        type="button"
        className="button small quiet"
        onClick={() => void open('update', action)}
      >
        {t('common.openRelease')}
        <ExternalLink className="about-action-arrow" size={14} aria-hidden="true" />
      </button>
    )
  }

  const busy = task.kind === 'downloading' || task.kind === 'ready'
  /** why: The row names what the person can do; the shell's own words about why it failed stay in the payload. */
  const text =
    task.kind === 'failed'
      ? issueText(language, { code: task.code })
      : task.kind !== 'idle'
        ? taskText(task, t)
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
          <span className="card-icon">
            <SquareTerminal size={22} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span className="about-identity-name">
            {t('app.title')}
            <span className="chip chip-name about-version">v{view.version}</span>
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
        <dl className="diagnostic about-facts">
          <dt>{t('about.buildCommit')}</dt>
          <dd className="config-code">{view.commit}</dd>
        </dl>
      </section>

      <section className="settings-group panel" aria-labelledby={`${id}-update`}>
        <h2 id={`${id}-update`}>{t('about.updateGroup')}</h2>
        <div className="about-status">
          <span className="about-status-main">
            {text && statusIcon(check, task)}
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
            {task.kind === 'ready' && (
              <button type="button" className="button small primary" onClick={onInstall}>
                {t('about.updateInstall')}
              </button>
            )}
            {!busy && check.kind === 'failed' && releasePage(onOpenReleases)}
            {!busy && check.kind === 'available' && (
              <>
                {releasePage(() => onOpenRelease(check.manifest.tag))}
                <button
                  type="button"
                  className="button small primary"
                  onClick={() => void download()}
                >
                  {t('about.updateDownload')}
                </button>
              </>
            )}
            {/* why: The check steps aside while an update is in hand; looking again is not a question anyone asked. */}
            {!busy && check.kind !== 'available' && (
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
