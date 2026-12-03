// The WebView2 shell is an Edge view, so a right click pops Edge's own page menu
// (Back / Reload / Save as / Print / More tools). Tauri exposes no setting for it,
// and the native switch would also kill the edit menu inside text fields, where
// cut/copy/paste is the one thing worth keeping. Cancelling the event on the page
// is the only layer that can tell an editable field apart from the rest.
const EDITABLE = 'input, textarea, [contenteditable]'

/** contract: Cancels the browser context menu everywhere except inside editable fields. */
export function installContextMenuGuard(target: EventTarget = document): () => void {
  const guard = (event: Event) => {
    if (event.target instanceof Element && event.target.closest(EDITABLE)) return
    event.preventDefault()
  }

  target.addEventListener('contextmenu', guard)
  return () => target.removeEventListener('contextmenu', guard)
}
