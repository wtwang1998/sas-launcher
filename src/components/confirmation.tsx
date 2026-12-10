import { CircleAlert } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { MOTION } from '../lib/motion'
import type { Notice } from '../lib/notice'
import { usePresence } from '../lib/presence'
import type { Translator } from '../i18n'
import { NoticeBanner } from './Notice'
import { NoticeArea } from './NoticeArea'

/**
 * contract: `true` dismisses the dialog; `false` keeps it open, which is what an action
 * that reports into the dialog's own notice needs.
 */
export type ConfirmAction = () => boolean | Promise<boolean>

export type Confirm = (title: string, message: string, label: string, action: ConfirmAction) => void
type Request = {
  title: string
  message: string
  label: string
  action: ConfirmAction
  trigger: HTMLElement | null
}

/** contract: jsdom does not always implement the native dialog methods; fall back to the attribute. */
export function showModal(dialog: HTMLDialogElement) {
  try {
    if (typeof dialog.showModal === 'function') {
      dialog.showModal()
      return
    }
  } catch {
    // fall through to the attribute form
  }
  dialog.setAttribute('open', '')
}

export function closeModal(dialog: HTMLDialogElement) {
  try {
    if (typeof dialog.close === 'function') {
      dialog.close()
      return
    }
  } catch {
    // fall through to the attribute form
  }
  dialog.removeAttribute('open')
}

/** contract: Native-<dialog> confirmation, salvaged from v0.1 and hardened for the test renderer. */
export function useConfirmation({
  t,
  notice,
  onDismissNotice,
}: {
  t: Translator
  notice: Notice | null
  onDismissNotice: () => void
}) {
  const request = useRef<Request | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const [active, setActive] = useState<Request | null>(null)
  const [running, setRunning] = useState(false)
  // Cancel, confirm and Esc only switch it to closing: it stays on top a moment longer.
  const { mounted, closing, finish } = usePresence(active !== null, MOTION.dialog)
  const shown = useRef<Request | null>(null)
  if (active) shown.current = active
  const shownRequest = shown.current
  const closingTrigger = useRef<HTMLElement | null>(null)
  const labelId = useId()
  const detailId = useId()

  useLayoutEffect(() => {
    // mounted is when the dialog first paints: active arrives before the element does.
    if (!mounted || !dialog.current) return
    showModal(dialog.current)
    cancel.current?.focus({ preventScroll: true })
  }, [mounted])

  // Hand focus back only once it is fully closed: while it fades the dialog still
  // covers the page, and taking focus there moves the caret into a dying surface.
  useEffect(() => {
    if (mounted) return
    const trigger = closingTrigger.current
    closingTrigger.current = null
    trigger?.focus({ preventScroll: true })
  }, [mounted])

  const confirm: Confirm = (title, message, label, action) => {
    if (request.current) return
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const pending = { title, message, label, action, trigger }
    request.current = pending
    setActive(pending)
  }

  function dismiss() {
    const pending = request.current
    request.current = null
    closingTrigger.current = pending?.trigger ?? null
    // A dialog's own error is about this dialog; it must not greet the next one.
    if (notice?.target === 'dialog') onDismissNotice()
    setActive(null)
  }

  async function accept() {
    const pending = request.current
    if (!pending || running) return
    setRunning(true)
    let keep = false
    try {
      keep = (await pending.action()) === false
    } finally {
      setRunning(false)
    }
    if (keep) return
    dismiss()
  }

  return {
    confirm,
    confirmation: mounted && shownRequest !== null && (
      <dialog
        className={closing ? 'app-dialog is-closing' : 'app-dialog'}
        ref={dialog}
        inert={closing}
        aria-labelledby={labelId}
        aria-describedby={detailId}
        onCancel={(event) => {
          event.preventDefault()
          if (!running && !closing) dismiss()
        }}
        onAnimationEnd={(event) => {
          if (event.target !== event.currentTarget || !closing) return
          // Close it off the top layer before letting it unmount: the exit animation
          // has played, so what is left is an invisible shell that should not stay on
          // top.
          if (dialog.current) closeModal(dialog.current)
          finish()
        }}
      >
        <div className="app-dialog-content">
          <div className="app-dialog-heading">
            <CircleAlert size={20} aria-hidden="true" />
            <h2 id={labelId}>{shownRequest.title}</h2>
          </div>
          <p id={detailId}>{shownRequest.message}</p>
          <NoticeArea open={notice?.target === 'dialog'}>
            {notice?.target === 'dialog' ? (
              <NoticeBanner notice={notice} onDismiss={onDismissNotice} />
            ) : null}
          </NoticeArea>
          <div className="form-actions">
            <button
              type="button"
              className="button"
              ref={cancel}
              disabled={running}
              onClick={dismiss}
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="button danger-primary"
              disabled={running}
              onClick={() => void accept()}
            >
              {shownRequest.label}
            </button>
          </div>
        </div>
      </dialog>
    ),
  }
}
