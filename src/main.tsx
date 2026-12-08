import { listen } from '@tauri-apps/api/event'
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { QuickSwitch, type OverlayEntry } from './QuickSwitch'
import { installContextMenuGuard } from './lib/context-menu'
import './style.css'

installContextMenuGuard()

const container = document.getElementById('root')
if (!container) throw new Error('index.html is missing the #root element')

// One bundle serves both windows: the hash decides which of the two mounts, so
// the panel never boots the shell and the shell never boots the panel.
const panel = location.hash === '#overlay'
if (panel) document.body.dataset.view = 'overlay'

// The panel holds no app state of its own. Each hotkey press pushes the list it
// must draw, which is why the first frame already has rows.
function Overlay() {
  const [entries, setEntries] = useState<OverlayEntry[]>([])
  useEffect(() => {
    const unlisten = listen<{ entries: OverlayEntry[] }>('overlay:open', (event) => {
      setEntries(event.payload.entries)
    })
    return () => {
      void unlisten.then((off) => off())
    }
  }, [])
  return <QuickSwitch entries={entries} />
}

createRoot(container).render(<StrictMode>{panel ? <Overlay /> : <App />}</StrictMode>)
