import { AppWindow, ChevronDown, Folders, GripVertical, Play, Trash2 } from 'lucide-react'
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from 'react'
import type { Config, Project } from '../api'
import { configLabel } from '../lib/config'
import { Chips } from './Chips'
import { Collapsible } from './Collapsible'
import { NoticeArea } from './NoticeArea'
import { pluralKey } from '../i18n'
import { useI18n } from '../i18n/provider'

export function ProjectCard({
  project,
  config,
  busy,
  running,
  drag,
  checked,
  editing,
  onCheck,
  onToggle,
  onDelete,
  onLaunch,
  onFocus,
  notice,
  children,
}: {
  project: Project
  config: Config | null
  busy: boolean
  /** why: A session for this project is still running, so it cannot start again. */
  running: boolean
  /**
   * contract: The reorder handle. Absent when the page has nothing to reorder, and its
   * name carries the row's position, so the handle alone tells a screen reader where the
   * row sits after a move.
   */
  drag?: {
    label: string
    dragging?: boolean
    onPointerDown?: (event: PointerEvent<HTMLButtonElement>) => void
    onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void
  }

  /** why: A running project cannot start again; its button opens the window instead. */
  onFocus: () => void
  checked: boolean
  editing: boolean
  onCheck: () => void
  /** contract: Opens the form under this card, or closes it when it is already open. */
  onToggle: () => void
  onDelete: () => void
  onLaunch: () => void
  /** contract: A result about this project, shown under its summary either way. */
  notice?: ReactNode
  children?: ReactNode
}) {
  const { language, t } = useI18n()
  const editorId = useId()
  const cardRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(editing)

  // Collapsing unmounts the form that holds focus (cancel and a successful save
  // both go this way), so focus returns to the row toggle. When something else has
  // already taken it, stay out: switching cards left focus on that row.
  useEffect(() => {
    if (wasEditing.current && !editing) {
      const active = document.activeElement
      if (!active || active === document.body || cardRef.current?.contains(active)) {
        toggleRef.current?.focus({ preventScroll: true })
      }
    }
    wasEditing.current = editing
  }, [editing])

  return (
    <article
      ref={cardRef}
      className={`panel project-card${editing ? ' is-open' : ''}`.trim()}
      data-editing={editing}
    >
      <div className="project-summary">
        {drag && (
          <button
            type="button"
            className="drag-handle"
            aria-label={drag.label}
            data-dragging={drag.dragging ? 'true' : undefined}
            onPointerDown={drag.onPointerDown}
            onKeyDown={drag.onKeyDown}
          >
            <GripVertical size={16} aria-hidden="true" />
          </button>
        )}
        <input
          type="checkbox"
          className="project-checkbox"
          aria-label={t('project.selectNamed', { name: project.name })}
          checked={checked}
          disabled={busy}
          onChange={onCheck}
        />
        <span className="card-icon">
          <Folders size={20} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <div className="card-info">
          <h2 className="card-title">
            <button
              ref={toggleRef}
              type="button"
              className="project-toggle"
              aria-expanded={editing}
              aria-controls={editing ? editorId : undefined}
              aria-label={t(editing ? 'project.collapseNamed' : 'project.expandNamed', {
                name: project.name,
              })}
              onClick={onToggle}
            >
              {project.name}
            </button>{' '}
            {/* why: On the title line, not with the configuration facts: whether this project
                is running is what the list is scanned for, and the heading carries it to the
                screen reader in the same breath as the name. */}
            {running && (
              <span className="project-status running">{t('session.statusRunning')}</span>
            )}
          </h2>
          <div className="card-meta">
            {config ? (
              <>
                <span className="chip chip-name">{configLabel(t, config)}</span>
                <Chips config={config} />
              </>
            ) : (
              <span className="missing">{t('project.missingConfig')}</span>
            )}
          </div>
          {project.note && <p className="project-note">{project.note}</p>}
          {project.profile && project.profile.missing > 0 && (
            <p className="project-note missing">
              {t(pluralKey(language, 'session.profileIncomplete', project.profile.missing), {
                count: project.profile.missing,
              })}
            </p>
          )}
        </div>
        <ChevronDown
          size={16}
          className={`project-chevron${editing ? ' expanded' : ''}`}
          aria-hidden="true"
        />
        <div className="card-actions">
          {/* why: No pencil. The title discloses the same editor, so a second control with
              its own name ("edit") gave one action two names and an extra tab stop. */}
          <button
            type="button"
            className="icon-button delete"
            aria-label={t('project.deleteNamed', { name: project.name })}
            disabled={busy || running}
            onClick={onDelete}
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="button small launch"
            disabled={busy}
            onClick={running ? onFocus : onLaunch}
          >
            {running ? (
              <AppWindow size={14} aria-hidden="true" />
            ) : (
              <Play size={14} aria-hidden="true" />
            )}
            {t(running ? 'project.focusWindow' : 'common.launch')}
          </button>
        </div>
      </div>
      <NoticeArea open={Boolean(notice)}>{notice}</NoticeArea>
      <Collapsible open={editing} id={editorId} className="inline-project-editor">
        {children ? <div className="inline-project-editor-content">{children}</div> : null}
      </Collapsible>
    </article>
  )
}
