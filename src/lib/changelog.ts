import type { Language } from '../api'
import { compareVersions, isReleaseVersion } from './update'

/** contract: The three user-facing change kinds the in-app dialog lists. */
export type NoteCategory = 'added' | 'improved' | 'fixed'

const categories: NoteCategory[] = ['added', 'improved', 'fixed']

/** contract: All eight languages the simplified notes are written in. */
const languages: Language[] = ['en', 'ja', 'zh-Hans', 'zh-Hant', 'ko', 'de', 'es', 'fr']

/** contract: One version's simplified notes, per language and per category. */
export type VersionNotes = {
  version: string
  notes: Partial<Record<Language, Partial<Record<NoteCategory, string[]>>>>
}

/**
 * contract: The oldest version the bundled data carries. Jumps from further back
 * truncate here instead of failing; versions below the floor are simply absent.
 */
export const CHANGELOG_FLOOR = '0.8.0'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isBulletList(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === 'string' && item.trim() !== '')
  )
}

/**
 * contract: Reads the bundled simplified-notes payload. One malformed entry makes
 * the whole payload unusable rather than half-rendered: the dialog stays closed
 * and the seen version is left untouched for a later bundle to repair.
 */
export function parseChangelog(raw: unknown): VersionNotes[] | null {
  if (!isRecord(raw) || !Array.isArray(raw.versions)) return null
  const seen = new Set<string>()
  const entries: VersionNotes[] = []
  for (const item of raw.versions) {
    if (!isRecord(item) || typeof item.version !== 'string') return null
    if (!isReleaseVersion(item.version)) return null
    const version = item.version.trim().replace(/^v/i, '')
    if (compareVersions(version, CHANGELOG_FLOOR) < 0) return null
    if (seen.has(version)) return null
    seen.add(version)
    if (!isRecord(item.notes)) return null
    const notes: VersionNotes['notes'] = {}
    for (const language of languages) {
      const perLanguage = item.notes[language]
      if (!isRecord(perLanguage)) return null
      const cleaned: Partial<Record<NoteCategory, string[]>> = {}
      let bullets = 0
      for (const category of categories) {
        const list = perLanguage[category]
        if (list === undefined) {
          cleaned[category] = []
          continue
        }
        if (!isBulletList(list)) return null
        cleaned[category] = list
        bullets += list.length
      }
      if (bullets === 0) return null
      notes[language] = cleaned
    }
    entries.push({ version, notes })
  }
  return entries
}

/**
 * contract: One language's bullets for one version. A missing language falls back
 * to English, then to Simplified Chinese; the sync guard makes this unreachable
 * for shipped data, so the fallback is purely defensive.
 */
export function notesForLanguage(
  entry: VersionNotes,
  language: Language,
): Record<NoteCategory, string[]> {
  const source = entry.notes[language] ?? entry.notes.en ?? entry.notes['zh-Hans'] ?? {}
  return {
    added: source.added ?? [],
    improved: source.improved ?? [],
    fixed: source.fixed ?? [],
  }
}

/**
 * contract: The releases between two versions, newest first. The slice is derived
 * from what the bundle actually carries, so a jump from below the floor starts at
 * the oldest entry present instead of naming versions that have no notes.
 */
export function updateSlice(entries: VersionNotes[], from: string, to: string): VersionNotes[] {
  return entries
    .filter(
      (entry) =>
        compareVersions(entry.version, from) > 0 && compareVersions(entry.version, to) <= 0,
    )
    .sort((a, b) => compareVersions(b.version, a.version))
}
