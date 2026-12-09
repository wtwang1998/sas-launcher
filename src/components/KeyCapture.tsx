import { RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n/provider'
import { acceleratorFrom } from '../lib/hotkey'

/** contract: One shortcut's chord control. The chord itself is the button: a
 * press there starts recording, the next combination is saved at once, Escape
 * leaves it alone. Type-it-in stays available for a keyboard a capture cannot
 * serve, and the reset arrow goes back to the built-in default. */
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
  const [recording, setRecording] = useState(false)
  const [typing, setTyping] = useState(false)
  const [draft, setDraft] = useState(accelerator)
  const chord = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setDraft(accelerator)
  }, [accelerator])

  useEffect(() => {
    if (recording) chord.current?.focus()
  }, [recording])

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!recording) return
    event.preventDefault()
    if (event.key === 'Escape') {
      setRecording(false)
      return
    }
    const captured = acceleratorFrom(event.nativeEvent)
    if (!captured) return
    setRecording(false)
    onRecord(captured)
  }

  return (
    <div className="hotkey-capture">
      <div className="hotkey-line">
        <button
          ref={chord}
          type="button"
          className="hotkey-chord"
          aria-pressed={recording}
          disabled={busy}
          onClick={() => setRecording(true)}
          onKeyDown={onKeyDown}
        >
          {recording ? t('settings.hotkeyPress') : accelerator}
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label={t('settings.hotkeyReset')}
          title={t('settings.hotkeyReset')}
          disabled={busy}
          onClick={onReset}
        >
          <RotateCcw size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="button small"
          aria-expanded={typing}
          disabled={busy}
          onClick={() => setTyping((open) => !open)}
        >
          {t('settings.hotkeyManual')}
        </button>
      </div>
      {typing && (
        <input
          type="text"
          className="hotkey-text"
          aria-label={t('settings.hotkey')}
          placeholder={t('settings.hotkeyManual')}
          value={draft}
          disabled={busy}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setTyping(false)
              setDraft(accelerator)
            }
            if (event.key === 'Enter' && draft.trim()) {
              // The backend validates: one place decides what a chord may be.
              onRecord(draft.trim())
            }
          }}
        />
      )}
    </div>
  )
}
