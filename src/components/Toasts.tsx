import { Check, CircleAlert, Info, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import { useI18n } from '../i18n/provider'
import { MOTION } from '../lib/motion'
import { usePresenceRows } from '../lib/presence'
import { nextExpiry, type Toast, type ToastTone } from '../lib/toast'
import { PresenceRow } from './PresenceRow'

/**
 * contract: One presentation per tone, keyed by the tone itself, so a new
 * tone cannot silently fall through to the receipt styling.
 */
const TONE_PRESENTATION: Record<ToastTone, { className: string; Icon: LucideIcon }> = {
  receipt: { className: 'toast', Icon: Check },
  info: { className: 'toast info', Icon: Info },
  error: { className: 'toast error', Icon: CircleAlert },
}

/**
 * contract: The receipt for an action whose own control already shows the result. It
 * leaves on its own instead of holding the top of the page.
 */
export function Toasts({
  toasts,
  onExpire,
  onPause,
  onResume,
}: {
  toasts: Toast[]
  onExpire: () => void
  onPause: (id: string) => void
  onResume: (id: string) => void
}) {
  const { t } = useI18n()
  // An expired toast collapses its height before unmounting, like notices and rows.
  const rows = usePresenceRows(toasts, MOTION.dialog)

  // One timer for the whole stack, aimed at the first toast that is still
  // counting down; paused toasts leave no timer behind.
  useEffect(() => {
    const deadline = nextExpiry(toasts)
    if (deadline === null) return
    const timer = window.setTimeout(onExpire, Math.max(0, deadline - Date.now()))
    return () => window.clearTimeout(timer)
  }, [toasts, onExpire])

  if (rows.length === 0) return null

  return (
    <div className="toasts" role="status">
      {rows.map(({ item: toast, state }) => {
        const { className, Icon } = TONE_PRESENTATION[toast.tone]
        return (
          <PresenceRow key={toast.id} state={state}>
            {/* biome-ignore lint/a11y/noStaticElementInteractions: pausing the countdown is not an action the toast offers */}
            <div
              className={className}
              onMouseEnter={() => onPause(toast.id)}
              onMouseLeave={() => onResume(toast.id)}
            >
              <Icon size={16} className="toast-icon" aria-hidden="true" />
              <span>{t(toast.key, toast.values)}</span>
            </div>
          </PresenceRow>
        )
      })}
    </div>
  )
}
