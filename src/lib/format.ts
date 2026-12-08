import type { Language } from '../api'
import { languageProfiles } from '../i18n/languages'

/** contract: Quote one OS argument the way Windows shows it in a command line. */
export function quoteArgument(value: string): string {
  return /[\s"]/.test(value) ? `"${value.replaceAll('"', '\\"')}"` : value
}

/** contract: Format the recorded argv as a readable, copyable command line. */
export function formatArgv(argv: readonly string[]): string {
  return argv.map(quoteArgument).join(' ')
}

/** constraint: `9.0 MB`, `512 B`: a download shows one unit, never a mixed number. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return unit === 0 ? `${Math.round(value)} B` : `${value.toFixed(1)} ${units[unit]}`
}

/** contract: Whole percent of a download; an unknown total stays 0 instead of a fake 100. */
export function percentOf(done: number, total: number): number {
  if (!Number.isFinite(done) || !Number.isFinite(total) || done <= 0 || total <= 0) return 0
  return Math.min(100, Math.floor((done / total) * 100))
}

/**
 * why: CLDR gives the zh `Intl.ListFormat` unit pattern no separator at all ("ABC"), and its
 * conjunction pattern inserts `和/及`. These labels are compact (`界面设置、环境设置`), so the
 * separator stays explicit per language, in `languageProfiles`.
 */

/** contract: Join a compact list of already translated labels. */
export function joinList(language: Language, items: readonly string[]): string {
  return items.join(languageProfiles[language].listSeparator)
}

/** contract: `2026/01/02 17:05`; a missing or out-of-range stamp renders as `—`. */
export function formatStartedAt(millis: number, language: Language): string {
  if (!Number.isFinite(millis) || millis <= 0) return '—'
  return dateTime(language, millis)
}

/** contract: How long a session has run, in the largest unit it fills; compact because the panel is narrow. */
export function formatElapsed(startedAt: number, now: number): string {
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000))
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.floor(hours / 24)}d`
}

/** contract: The form's "last changed": an absent stamp renders as nothing at all. */
export function formatModified(language: Language, millis: number): string {
  if (!Number.isFinite(millis) || millis <= 0) return ''
  return dateTime(language, millis)
}

/** constraint: One rendering for every timestamp: 24-hour in every language, never AM/PM. */
function dateTime(language: Language, millis: number): string {
  return new Intl.DateTimeFormat(languageProfiles[language].dateTag, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(millis))
}
