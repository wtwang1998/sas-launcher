import type { PaletteId, ThemePreference } from '../api'

/**
 * why: `data-theme` value for the stylesheet. `null` leaves the attribute off so the
 * `prefers-color-scheme` media query decides and keeps following Windows.
 */
export function themeAttribute(preference: ThemePreference): 'dark' | 'light' | null {
  return preference === 'system' ? null : preference
}

/**
 * why: `data-palette` value for the stylesheet. `teal` is the unmarked default, so
 * the attribute stays off and the `:root` block keeps winning.
 */
export function paletteAttribute(palette: PaletteId): Exclude<PaletteId, 'teal'> | null {
  return palette === 'teal' ? null : palette
}

/**
 * why: Starting minimized only happens when the login entry is registered: the flag
 * itself is kept, so re-enabling the login entry restores the old behaviour.
 */
export function startMinimizedActive(autostart: boolean, startMinimized: boolean): boolean {
  return autostart && startMinimized
}
