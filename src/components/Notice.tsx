import { Check, CircleAlert, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { issueText } from '../i18n'
import type { Notice } from '../lib/notice'
import { useI18n } from '../i18n/provider'

/**
 * A message that has to stay on the page: an instruction waiting for the user,
 * or a failure that names something to repair. Errors are alerts so assistive
 * tech announces them; a receipt never lands here, it is a toast.
 */
export function NoticeBanner({
  notice,
  onDismiss,
  onRetry,
  onMigrateStartup,
  compact = false,
  className = '',
}: {
  notice: Notice
  onDismiss: () => void
  /** Offered when the action can simply be run again, e.g. after closing SAS. */
  onRetry?: () => void
  /** Offered when the failure has a repair the launcher can run itself. */
  onMigrateStartup?: (projectId: string) => void
  /** Denser layout for a message that sits inside a row. */
  compact?: boolean
  className?: string
}) {
  const { language, t } = useI18n()
  const failed = notice.tone === 'error'
  const migrate = notice.tone === 'error' ? notice.action : undefined
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // A long form can leave the message below the fold; every new result
    // scrolls itself into view.
    if (!notice) return
    ref.current?.scrollIntoView?.({ block: 'nearest' })
  }, [notice])

  return (
    <div
      ref={ref}
      className={`banner ${failed ? 'error' : 'instruction'} notice-block ${compact ? 'notice-compact' : ''} ${className}`.trim()}
      role={failed ? 'alert' : 'status'}
    >
      {failed ? (
        <CircleAlert size={18} aria-hidden="true" />
      ) : (
        <Check size={18} aria-hidden="true" />
      )}
      <span>{failed ? issueText(language, notice.error) : t(notice.key, notice.values)}</span>
      <div className="notice-actions">
        {failed && onRetry && (
          <button type="button" className="button small" onClick={onRetry}>
            {t('common.retry')}
          </button>
        )}
        {onMigrateStartup && migrate?.kind === 'migrateStartup' && (
          <button
            type="button"
            className="button small"
            onClick={() => onMigrateStartup(migrate.projectId)}
          >
            {t('project.migrateStartup')}
          </button>
        )}
        <button
          type="button"
          className="icon-button"
          aria-label={t(failed ? 'notice.closeError' : 'notice.closeMessage')}
          onClick={onDismiss}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  )
}
