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
function showModal(dialog: HTMLDialogElement) {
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

function closeModal(dialog: HTMLDialogElement) {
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
  // 取消、确认、Esc 都只是让它进入 closing：对话框再盖一小会儿才真的关掉。
  const { mounted, closing, finish } = usePresence(active !== null, MOTION.dialog)
  const shown = useRef<Request | null>(null)
  if (active) shown.current = active
  const shownRequest = shown.current
  const closingTrigger = useRef<HTMLElement | null>(null)
  const labelId = useId()
  const detailId = useId()

  useLayoutEffect(() => {
    // mounted 才是对话框第一次真正上屏的那一刻：active 先到，元素后到。
    if (!mounted || !dialog.current) return
    showModal(dialog.current)
    cancel.current?.focus({ preventScroll: true })
  }, [mounted])

  // 关到底之后再交代焦点：淡出期间对话框还盖着画面，这时抢焦点等于把光标
  // 拖进一块正在消失的地方。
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
          // 先把对话框从顶层关掉，再让它被卸载：退出动画已经播完，剩下的只是
          // 一个看不见的空壳，不该继续占着顶层。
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
