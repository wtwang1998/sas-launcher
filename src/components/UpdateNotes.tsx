import { ChevronRight, ExternalLink, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { Language } from '../api'
import { pluralKey, type Translator } from '../i18n'
import { notesForLanguage, type NoteCategory, type VersionNotes } from '../lib/changelog'
import { MOTION } from '../lib/motion'
import { usePresence } from '../lib/presence'
import { closeModal, showModal } from './confirmation'

export type UpdateNotesProps = {
  t: Translator
  language: Language
  currentVersion: string
  lastSeenVersion: string
  slice: VersionNotes[]
  onOpenRelease: (tag: string) => void
  /** contract: The user has seen the notes; the shell records the version exactly once. */
  onDismiss: () => void
  /** contract: The exit animation finished; the shell may unmount this dialog. */
  onGone: () => void
}

const categories: NoteCategory[] = ['added', 'improved', 'fixed']

/** contract: The dialog is a glance; versions beyond the newest three wait behind
 *  one counted expand button, the way cc-switch folds its older releases. */
const VISIBLE_VERSIONS = 3

/**
 * contract: The one-shot notes shown after an upgrade the user has not seen yet.
 * Dismissing reports once and starts the exit; the shell keeps this mounted until
 * `onGone`, so the closing animation is never cut short by its own callback.
 */
export function UpdateNotes({
  t,
  language,
  currentVersion,
  lastSeenVersion,
  slice,
  onOpenRelease,
  onDismiss,
  onGone,
}: UpdateNotesProps) {
  const [active, setActive] = useState(true)
  const [showAllVersions, setShowAllVersions] = useState(false)
  const { mounted, closing, finish } = usePresence(active, MOTION.dialog)
  const dialog = useRef<HTMLDialogElement>(null)
  const doneButton = useRef<HTMLButtonElement>(null)
  const dismissed = useRef(false)
  const gone = useRef(false)
  const titleId = useId()
  const sinceId = useId()

  useLayoutEffect(() => {
    if (!mounted || !dialog.current) return
    showModal(dialog.current)
    doneButton.current?.focus({ preventScroll: true })
  }, [mounted])

  useEffect(() => {
    if (mounted || gone.current) return
    gone.current = true
    onGone()
  }, [mounted, onGone])

  function categoryLabel(category: NoteCategory): string {
    if (category === 'added') return t('updateNotes.added')
    if (category === 'improved') return t('updateNotes.improved')
    return t('updateNotes.fixed')
  }

  const dismiss = useCallback(() => {
    if (dismissed.current) return
    dismissed.current = true
    setActive(false)
    onDismiss()
  }, [onDismiss])

  // A click on the backdrop targets the dialog itself; listening natively keeps
  // the mouse-only shortcut out of the JSX (the keyboard path is Esc and the
  // buttons, which native dialogs already provide).
  useEffect(() => {
    const element = dialog.current
    if (!mounted || !element) return
    const onBackdropClick = (event: MouseEvent) => {
      if (event.target === element) dismiss()
    }
    element.addEventListener('click', onBackdropClick)
    return () => element.removeEventListener('click', onBackdropClick)
  }, [mounted, dismiss])

  if (slice.length === 0 || !mounted) return null

  const olderVersions = Math.max(0, slice.length - VISIBLE_VERSIONS)
  const visibleVersions = showAllVersions ? slice : slice.slice(0, VISIBLE_VERSIONS)

  return (
    <dialog
      className={closing ? 'app-dialog update-notes is-closing' : 'app-dialog update-notes'}
      ref={dialog}
      inert={closing}
      aria-labelledby={titleId}
      aria-describedby={sinceId}
      onCancel={(event) => {
        event.preventDefault()
        if (!closing) dismiss()
      }}
      onAnimationEnd={(event) => {
        if (event.target !== event.currentTarget || !closing) return
        if (dialog.current) closeModal(dialog.current)
        finish()
      }}
    >
      <div className="app-dialog-content update-notes-content">
        <div className="app-dialog-heading update-notes-heading">
          <Sparkles size={20} aria-hidden="true" />
          <h2 id={titleId}>{t('updateNotes.title', { version: `v${currentVersion}` })}</h2>
        </div>
        <p id={sinceId} className="update-notes-since">
          {t('updateNotes.since', { version: `v${lastSeenVersion}` })}
        </p>
        <div className="update-notes-body">
          {visibleVersions.map((entry) => {
            const notes = notesForLanguage(entry, language)
            return (
              <section className="update-notes-version" key={entry.version}>
                <div className="update-notes-version-head">
                  <h3>{`v${entry.version}`}</h3>
                  <button
                    type="button"
                    className="update-notes-detail"
                    aria-label={`${t('updateNotes.details')} v${entry.version}`}
                    onClick={() => onOpenRelease(`v${entry.version}`)}
                  >
                    {t('updateNotes.details')}
                    <ExternalLink size={13} aria-hidden="true" />
                  </button>
                </div>
                <ul className="update-notes-list">
                  {categories.flatMap((category) =>
                    notes[category].map((bullet) => (
                      <li key={`${category}:${bullet}`}>
                        <span className="notes-chip" data-category={category}>
                          {categoryLabel(category)}
                        </span>
                        {bullet}
                      </li>
                    )),
                  )}
                </ul>
              </section>
            )
          })}
          {!showAllVersions && olderVersions > 0 ? (
            <button
              type="button"
              className="update-notes-more"
              onClick={() => setShowAllVersions(true)}
            >
              <ChevronRight size={14} aria-hidden="true" />
              {t(pluralKey(language, 'updateNotes.moreVersions', olderVersions), {
                count: olderVersions,
              })}
            </button>
          ) : null}
        </div>
        <div className="form-actions">
          <button
            type="button"
            className="button"
            onClick={() => onOpenRelease(`v${currentVersion}`)}
          >
            {t('updateNotes.viewAll')}
          </button>
          <button type="button" className="button primary" ref={doneButton} onClick={dismiss}>
            {t('updateNotes.done')}
          </button>
        </div>
      </div>
    </dialog>
  )
}
