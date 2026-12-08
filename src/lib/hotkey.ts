// contract: The accelerator rules the settings page applies before it asks the
// backend, mirroring `src-tauri/src/hotkey.rs`: a modifier plus one letter, digit
// or F1-F24, never Escape, Enter, Tab, Space or the Windows key.

const MODIFIERS: Record<string, string> = {
  ctrl: 'Ctrl',
  control: 'Ctrl',
  alt: 'Alt',
  shift: 'Shift',
}

const REFUSED_TEXT = ['esc', 'escape', 'enter', 'tab', 'space', ' ']

const MAIN = /^(?:[a-z]|[0-9]|f(?:[1-9]|1[0-9]|2[0-4]))$/i

/** contract: The key as the accelerator spells it, or `null` when it cannot be a main key. */
export function keyLabel(event: KeyboardEvent): string | null {
  const key = event.key
  const text = key === ' ' ? ' ' : key
  if (REFUSED_TEXT.includes(text.toLowerCase())) return null
  if (!MAIN.test(text)) return null
  return text.length === 1 ? text.toUpperCase() : text.toUpperCase()
}

/** contract: The accelerator a keypress describes, or `null` when the backend would
 * refuse it; `null` is also the honest answer for "still holding modifiers". */
export function acceleratorFrom(event: KeyboardEvent): string | null {
  // The Windows key belongs to the shell; a chord that includes it is refused.
  if (event.metaKey) return null
  const parts: string[] = []
  if (event.ctrlKey) parts.push('Ctrl')
  if (event.altKey) parts.push('Alt')
  if (event.shiftKey) parts.push('Shift')
  const key = keyLabel(event)
  if (parts.length === 0 || key === null) return null
  return [...parts, key].join('+')
}

/** contract: The same rules applied to a typed accelerator such as `Ctrl+Alt+K`. */
export function isValidAccelerator(text: string): boolean {
  const parts = text.split('+')
  if (parts.length < 2) return false
  const main = parts.at(-1)?.trim().toLowerCase() ?? ''
  if (!MAIN.test(main)) return false
  const modifiers = parts.slice(0, -1).map((part) => part.trim().toLowerCase())
  if (modifiers.length === 0) return false
  if (!modifiers.every((modifier) => modifier in MODIFIERS)) return false
  return new Set(modifiers).size === modifiers.length
}
