import { listen } from '@tauri-apps/api/event'
import { useEffect, useState } from 'react'
import type { OverlayPayload } from './api'
import { browserLanguage } from './i18n'
import { I18nProvider } from './i18n/provider'
import { paletteAttribute, themeAttribute } from './lib/settings'
import { QuickSwitch } from './QuickSwitch'

// Before the first press the panel is hidden, but it still mounts so the pinyin
// dictionary warms up in idle time instead of on the hotkey path.
const IDLE: OverlayPayload = {
  entries: [],
  language: browserLanguage(),
  themePreference: 'system',
  palette: 'teal',
}

/** contract: The panel window's root. It holds no app state of its own: each hotkey
 * press pushes the rows plus the language and look of the main window, which is why
 * the first frame is already drawn the way the user set the app up. */
export function Overlay() {
  const [current, setCurrent] = useState(IDLE)
  // Each press is a new panel: the query and the selection start over, or the
  // second press reopens whatever the first one filtered down to.
  const [press, setPress] = useState(0)
  useEffect(() => {
    const unlisten = listen<OverlayPayload>('overlay:open', (event) => {
      setCurrent(event.payload)
      setPress((count) => count + 1)
    })
    return () => {
      void unlisten.then((off) => off())
    }
  }, [])

  const { language, themePreference, palette } = current
  useEffect(() => {
    const root = document.documentElement
    root.lang = language
    const theme = themeAttribute(themePreference)
    if (theme) root.dataset.theme = theme
    else delete root.dataset.theme
    const accent = paletteAttribute(palette)
    if (accent) root.dataset.palette = accent
    else delete root.dataset.palette
  }, [language, themePreference, palette])

  return (
    <I18nProvider language={language}>
      <QuickSwitch key={press} entries={current.entries} />
    </I18nProvider>
  )
}
