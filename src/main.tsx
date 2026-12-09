import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { installContextMenuGuard } from './lib/context-menu'
import { Overlay } from './Overlay'
import './style.css'

installContextMenuGuard()

const container = document.getElementById('root')
if (!container) throw new Error('index.html is missing the #root element')

// One bundle serves both windows: the hash decides which of the two mounts, so
// the panel never boots the shell and the shell never boots the panel.
const panel = location.hash === '#overlay'
if (panel) {
  // Both elements paint: `:root` fills the window with the app canvas, so the
  // transparent window would still show a grey page behind the panel.
  document.documentElement.dataset.view = 'overlay'
  document.body.dataset.view = 'overlay'
}

createRoot(container).render(<StrictMode>{panel ? <Overlay /> : <App />}</StrictMode>)
