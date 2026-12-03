import { listen } from '@tauri-apps/api/event'

/**
 * contract: Subscribes to an event the Rust shell emits, with whatever payload it carries.
 *
 * The same name is also accepted as a plain DOM event, which keeps the shell
 * flows testable (and previewable in a browser) without a Tauri window.
 */
export function onHostEvent<T>(name: string, handler: (payload: T) => void): () => void {
  let stop: (() => void) | null = null
  let cancelled = false
  void (async () => {
    try {
      const unlisten = await listen<T>(name, (event) => handler(event.payload))
      if (cancelled) unlisten()
      else stop = unlisten
    } catch {
      // Not running inside a Tauri window (unit tests, browser preview).
    }
  })()

  const local = (event: Event) => handler((event as CustomEvent<T>).detail)
  document.addEventListener(name, local)

  return () => {
    cancelled = true
    stop?.()
    document.removeEventListener(name, local)
  }
}
