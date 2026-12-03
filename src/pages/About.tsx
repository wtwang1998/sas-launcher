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
import { issueText, type MessageKey, type Translator } from '../i18n'
import { copyVersion, LICENSE } from '../lib/about'
import { formatBytes, percentOf } from '../lib/format'
import {
  bareVersion,
  checkForUpdate,
  installerAssets,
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
  onStartDownload: (request: DownloadRequest) => Promise<void>
  onCancelDownload: () => Promise<void>
  onInstall: () => void
}

const FAILED: Record<string, MessageKey> = {
  timeout: 'about.updateTimeout',
  offline: 'about.updateOffline',
  rateLimited: 'about.updateRateLimited',
  unreadable: 'about.updateUnreadable',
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
      return check.prerelease
        ? t('about.updatePreRelease', { version: check.tag })
        : t('about.updateAvailable', { version: check.tag })
    case 'failed':
      return t(FAILED[check.reason])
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
    setCheck(await checkForUpdate(view.version))
  }

  async function download() {
    if (check.kind !== 'available') return
    const chosen = installerAssets(check)
    if (!chosen) return
    setFailure(null)
    try {
      await onStartDownload({
        tag: check.tag,
        version: bareVersion(check.tag),
        url: chosen.setup.url,
        size: chosen.setup.size,
        checksumsUrl: chosen.checksums.url,
      })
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

  const chosen = check.kind === 'available' ? installerAssets(check) : null
  const shown = check.kind !== 'idle' || task.kind !== 'idle'
  const text =
    task.kind === 'failed'
      ? issueText(language, { code: task.code, detail: task.detail })
      : task.kind !== 'idle'
        ? taskText(task, t)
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
        <div className="about-head">
          <h2 id={`${id}-update`}>{t('about.updateGroup')}</h2>
          <button
            type="button"
            className="button small"
            disabled={check.kind === 'checking'}
            onClick={() => void runCheck()}
          >
            <RefreshCw size={15} aria-hidden="true" />
            {t('about.checkUpdate')}
          </button>
        </div>
        {shown && (
          <div className="about-status">
            <span className="about-status-main">
              {statusIcon(check, task)}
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
                  <span className="about-progress-percent">
                    {percentOf(task.done, task.total)}%
                  </span>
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
              {task.kind !== 'downloading' &&
                task.kind !== 'ready' &&
                check.kind === 'available' && (
                  <>
                    <button
                      type="button"
                      className="button small"
                      onClick={() => void open('update', () => onOpenRelease(check.tag))}
                    >
                      {t('common.openRelease')}
                    </button>
                    {chosen && (
                      <button
                        type="button"
                        className="button small primary"
                        onClick={() => void download()}
                      >
                        {t('about.updateDownload')}
                      </button>
                    )}
                  </>
                )}
            </span>
          </div>
        )}
        {failure?.where === 'update' && (
          <p className="about-error" role="status">
            {issueText(language, failure.error)}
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
            {issueText(language, failure.error)}
          </p>
        )}
      </section>

      <p className="about-license">{LICENSE}</p>
    </>
  )
}
