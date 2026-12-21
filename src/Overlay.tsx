import { listen } from '@tauri-apps/api/event'
import { useCallback, useEffect, useState } from 'react'
import { api, type OverlayPayload } from './api'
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
  press: 0,
  scale: 1,
}

/** contract: The panel window's root. It holds no app state of its own: each hotkey
 * press pushes the rows plus the language and look of the main window, which is why
 * the first frame is already drawn the way the user set the app up. */
export function Overlay() {
  const [current, setCurrent] = useState(IDLE)
  const [shownPress, setShownPress] = useState(0)
  useEffect(() => {
    const unlisten = listen<OverlayPayload>('overlay:open', (event) => {
      setCurrent(event.payload)
    })
    return () => {
      void unlisten.then((off) => off())
    }
  }, [])
  useEffect(() => {
    const unlisten = listen<number>('overlay:shown', (event) => {
      setShownPress(event.payload)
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

  const reportWidth = useCallback(
    (width: number) => {
      void api.revealOverlay(current.press, width)
    },
    [current.press],
  )

  return (
    <I18nProvider language={language}>
      {/* Each press is a new panel: the query and selection start over, and an idle
          mount warms the dictionary without reporting a measurement of its own. */}
      <QuickSwitch
        key={current.press}
        entries={current.entries}
        onMeasured={current.press === 0 ? undefined : reportWidth}
        targetScale={current.press === 0 ? undefined : current.scale}
        press={current.press === 0 ? undefined : current.press}
        shownPress={current.press === 0 ? undefined : shownPress}
      />
    </I18nProvider>
  )
}
