import { Activity, Eraser } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import type { LogSeverity, SessionLog, View } from '../api'
import { NoticeBanner } from '../components/Notice'
import { NoticeArea } from '../components/NoticeArea'
import { PresenceRow } from '../components/PresenceRow'
import { SessionRow } from '../components/SessionRow'
import type { Notice } from '../lib/notice'
import { usePresenceRows, withoutMoved } from '../lib/presence'
import { groupSessions } from '../lib/sessions'
import { useT } from '../i18n/provider'

export type DiagnosticsProps = {
  view: View
  busy: boolean
  notice: Notice | null
  onDismissNotice: () => void
  onClear: () => Promise<void>
  onOpenLog: (id: string) => void
  onOpenSasuser: (id: string) => void
  onFocusSession: (id: string) => void
  onLoadLog: (id: string) => Promise<SessionLog>
}

export function Diagnostics({
  view,
  busy,
  notice,
  onDismissNotice,
  onClear,
  onOpenLog,
  onOpenSasuser,
  onFocusSession,
  onLoadLog,
}: DiagnosticsProps) {
  const t = useT()
  const groups = useMemo(() => groupSessions(view.sessions), [view.sessions])
  // Each group keeps its own presence state. When a session moves from one group to
  // the other, an exiting row is dropped as soon as the other group holds that id:
  // a move is not a departure and one card must not play its exit twice.
  const runningRows = usePresenceRows(groups.running)
  const exitedRows = usePresenceRows(groups.exited)
  const runningTitleId = useId()
  const exitedTitleId = useId()
  const shown = [
    {
      key: 'running',
      titleId: runningTitleId,
      label: t('session.statusRunning'),
      rows: withoutMoved(runningRows, new Set(groups.exited.map((session) => session.id))),
    },
    {
      key: 'exited',
      titleId: exitedTitleId,
      label: t('session.statusExited'),
      rows: withoutMoved(exitedRows, new Set(groups.running.map((session) => session.id))),
    },
  ]
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set())
  const [logs, setLogs] = useState<Readonly<Record<string, SessionLog | 'loading'>>>({})
  const [requested, setRequested] = useState<Readonly<Record<string, LogSeverity>>>({})

  // The chips are switches: pressing the open one closes the list.
  async function showLog(id: string, severity: LogSeverity) {
    if (requested[id] === severity) {
      closeLog(id)
      return
    }
    setRequested((current) => ({ ...current, [id]: severity }))
    if (logs[id] !== undefined && logs[id] !== 'loading') return
    setLogs((current) => ({ ...current, [id]: 'loading' }))
    try {
      const report = await onLoadLog(id)
      setLogs((current) => ({ ...current, [id]: report }))
    } catch {
      setLogs((current) => {
        const next = { ...current }
        delete next[id]
        return next
      })
    }
  }

  // Dropping the report is deliberate: it is a snapshot of when the chip was
  // pressed, and sas.log keeps growing underneath it.
  function closeLog(id: string) {
    setRequested((current) => {
      const next = { ...current }
      delete next[id]
      return next
    })
    setLogs((current) => {
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  function toggle(id: string) {
    if (expanded.has(id)) closeLog(id)
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{t('nav.sessions')}</h1>
          <p>{t('nav.sessionsHelp')}</p>
        </div>
        <button
          type="button"
          className="button"
          // clear() drops exited records only; with running sessions it does nothing.
          disabled={busy || !view.sessions.some((session) => session.status === 'exited')}
          onClick={() => void onClear()}
        >
          <Eraser size={16} aria-hidden="true" />
          {t('sessions.clearRecords')}
        </button>
      </header>

      <NoticeArea open={notice?.target === 'page'}>
        {notice?.target === 'page' ? (
          <NoticeBanner notice={notice} onDismiss={onDismissNotice} className="page-notice" />
        ) : null}
      </NoticeArea>

      {view.sessions.length === 0 ? (
        <div className="empty panel">
          <span className="empty-icon">
            <Activity size={30} aria-hidden="true" />
          </span>
          <h2>{t('sessions.diagnosticsEmpty')}</h2>
          <p>{t('sessions.diagnosticsEmptyHelp')}</p>
        </div>
      ) : (
        shown.map((group) =>
          group.rows.length === 0 ? null : (
            <section key={group.key} className="session-group" aria-labelledby={group.titleId}>
              <h2 id={group.titleId}>{`${group.label} · ${group.rows.length}`}</h2>
              <ul className="session-list">
                {group.rows.map(({ item: session, state }) => (
                  <PresenceRow key={session.id} as="li" state={state}>
                    <SessionRow
                      session={session}
                      expanded={expanded.has(session.id)}
                      log={logs[session.id]}
                      requested={requested[session.id] ?? null}
                      onToggle={() => toggle(session.id)}
                      onOpenLog={() => onOpenLog(session.id)}
                      onOpenSasuser={() => onOpenSasuser(session.id)}
                      onFocus={() => onFocusSession(session.id)}
                      onShowLog={(severity) => void showLog(session.id, severity)}
                    />
                  </PresenceRow>
                ))}
              </ul>
            </section>
          ),
        )
      )}
    </>
  )
}
