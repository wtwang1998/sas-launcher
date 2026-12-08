import { useEffect, useRef, useState } from 'react'
import type { View } from '../api'
import { useT } from '../i18n/provider'
import { acceleratorFrom, isValidAccelerator } from '../lib/hotkey'

/** contract: Records a chord by pressing it, and accepts a typed one for anyone a
 * key capture cannot serve (screen readers, a keyboard without the keys). */
export function KeyCapture({
  value,
  status,
  busy,
  onCommit,
}: {
  value: string
  status: View['hotkeyStatus']
  busy: boolean
  onCommit: (accelerator: string) => void
}) {
  const t = useT()
  const [recording, setRecording] = useState(false)
  const [draft, setDraft] = useState(value)
  const [invalid, setInvalid] = useState(false)
  const record = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setDraft(value)
    setInvalid(false)
  }, [value])

  useEffect(() => {
    if (recording) record.current?.focus()
  }, [recording])

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!recording) return
    event.preventDefault()
    if (event.key === 'Escape') {
      setRecording(false)
      return
    }
    const accelerator = acceleratorFrom(event.nativeEvent)
    if (!accelerator) return
    setRecording(false)
    onCommit(accelerator)
  }

  function save() {
    if (!isValidAccelerator(draft)) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    onCommit(draft.trim())
  }

  return (
    <div className="hotkey-capture">
      <div className="hotkey-line">
        <button
          ref={record}
          type="button"
          className="hotkey-record"
          aria-pressed={recording}
          disabled={busy}
          onClick={() => setRecording(true)}
          onKeyDown={onKeyDown}
        >
          {recording ? t('settings.hotkeyRecording') : t('settings.hotkeyRecord')}
        </button>
        <input
          type="text"
          className="hotkey-text"
          aria-label={t('settings.hotkey')}
          value={draft}
          disabled={busy || recording}
          onChange={(event) => {
            setDraft(event.target.value)
            setInvalid(false)
          }}
        />
        <button type="button" className="button small" disabled={busy || recording} onClick={save}>
          {t('settings.hotkeySave')}
        </button>
      </div>
      {invalid && (
        <p className="hotkey-state" role="status">
          {t('settings.hotkeyInvalid')}
        </p>
      )}
      {!invalid && status === 'taken' && (
        <p className="hotkey-state" role="status">
          {t('settings.hotkeyTaken')}
        </p>
      )}
      {!invalid && status === 'disabled' && (
        <p className="hotkey-state">{t('settings.hotkeyOff')}</p>
      )}
    </div>
  )
}
