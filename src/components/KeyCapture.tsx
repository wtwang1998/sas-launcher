import { Pencil, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n/provider'
import { acceleratorFrom } from '../lib/hotkey'

type Mode = 'idle' | 'recording' | 'typing'

/** contract: One shortcut's chord control, shaped like a keycap. Pressing it
 * records the next combination: the chord is saved at once and Escape leaves it
 * alone. The pencil turns the same slot into a field for a chord a key capture
 * cannot serve, and the arrow goes back to the built-in default. */
export function KeyCapture({
  accelerator,
  busy,
  onRecord,
  onReset,
}: {
  accelerator: string
  busy: boolean
  onRecord: (accelerator: string) => void
  onReset: () => void
}) {
  const t = useT()
  const [mode, setMode] = useState<Mode>('idle')
  const [draft, setDraft] = useState(accelerator)
  // The arrow sits between the chord and the pencil, so one press arms it and a second
  // within the window restores the default: a mis-click costs nothing.
  const [armed, setArmed] = useState(false)
  const chord = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setDraft(accelerator)
  }, [accelerator])

  useEffect(() => {
    if (mode === 'recording') chord.current?.focus()
    if (mode === 'typing') field.current?.focus()
  }, [mode])

  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 2000)
    return () => clearTimeout(timer)
  }, [armed])

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (mode !== 'recording') return
    event.preventDefault()
    if (event.key === 'Escape') {
      setMode('idle')
      return
    }
    const captured = acceleratorFrom(event.nativeEvent)
    if (!captured) return
    setMode('idle')
    onRecord(captured)
  }

  return (
    <div className="hotkey-capture">
      <div className="hotkey-line">
        {mode === 'typing' ? (
          <input
            ref={field}
            type="text"
            className="hotkey-text"
            aria-label={t('settings.hotkey')}
            value={draft}
            disabled={busy}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setDraft(accelerator)
                setMode('idle')
              }
              if (event.key === 'Enter' && draft.trim()) {
                // The backend validates: one place decides what a chord may be.
                onRecord(draft.trim())
                setMode('idle')
              }
            }}
            onBlur={() => {
              // A refused chord must never be saved by simply clicking away.
              setDraft(accelerator)
              setMode('idle')
            }}
          />
        ) : (
          <button
            ref={chord}
            type="button"
            className="hotkey-chord"
            aria-pressed={mode === 'recording'}
            disabled={busy}
            onClick={() => setMode('recording')}
            onKeyDown={onKeyDown}
          >
            {mode === 'recording' ? t('settings.hotkeyPress') : accelerator}
          </button>
        )}
        <button
          type="button"
          className={`icon-button${armed ? ' is-armed' : ''}`}
          aria-label={armed ? t('settings.hotkeyResetArmed') : t('settings.hotkeyReset')}
          title={armed ? t('settings.hotkeyResetArmed') : t('settings.hotkeyReset')}
          aria-pressed={armed}
          disabled={busy}
          onClick={() => {
            if (armed) {
              setArmed(false)
              onReset()
              return
            }
            setArmed(true)
          }}
        >
          <RotateCcw size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label={t('settings.hotkeyManual')}
          title={t('settings.hotkeyManual')}
          disabled={busy || mode === 'recording'}
          onClick={() => {
            setDraft(accelerator)
            setMode('typing')
          }}
        >
          <Pencil size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
