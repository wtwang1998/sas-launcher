import { expect, it } from 'vitest'
import type { Language } from '../api'
import bundled from './changelog.json'
import { notesForLanguage, parseChangelog, updateSlice, type VersionNotes } from './changelog'

const languages: Language[] = ['en', 'ja', 'zh-Hans', 'zh-Hant', 'ko', 'de', 'es', 'fr']

/** contract: One entry whose every language carries the same single bullet. */
function entry(version: string): VersionNotes {
  const notes: VersionNotes['notes'] = {}
  for (const language of languages) {
    notes[language] = { added: [`${version} added`], improved: [], fixed: [] }
  }
  return { version, notes }
}

/** contract: The bundled data as the validator reads it. */
function raw(entries: VersionNotes[]) {
  return { versions: entries }
}

it('a_changelog_with_every_language_and_one_bullet_each_parses', () => {
  expect(parseChangelog(raw([entry('0.9.0')]))).toEqual([entry('0.9.0')])
})

it('a_changelog_missing_any_language_is_rejected', () => {
  const broken = entry('0.9.0')
  delete broken.notes.fr
  expect(parseChangelog(raw([broken]))).toBeNull()
})

it('a_changelog_below_the_floor_is_rejected', () => {
  expect(parseChangelog(raw([entry('0.7.1')]))).toBeNull()
})

it('a_changelog_with_a_duplicate_version_is_rejected', () => {
  expect(parseChangelog(raw([entry('0.9.0'), entry('0.9.0')]))).toBeNull()
})

it('a_changelog_with_an_unwritten_language_is_rejected', () => {
  const broken = entry('0.9.0')
  broken.notes.de = { added: [], improved: [], fixed: [] }
  expect(parseChangelog(raw([broken]))).toBeNull()
})

it('a_changelog_whose_bullets_are_not_string_arrays_is_rejected', () => {
  const broken = raw([entry('0.9.0')]) as { versions: { notes: Record<string, unknown> }[] }
  broken.versions[0].notes.en = { added: 'not an array' }
  expect(parseChangelog(broken)).toBeNull()
})

it('anything_but_the_expected_shape_is_rejected', () => {
  for (const value of [null, undefined, 42, 'text', [], {}, { versions: 'nope' }]) {
    expect(parseChangelog(value), JSON.stringify(value)).toBeNull()
  }
})

it('notes_fall_back_through_english_to_simplified_chinese', () => {
  const both = entry('0.9.0')
  expect(notesForLanguage(both, 'fr')).toEqual({
    added: ['0.9.0 added'],
    improved: [],
    fixed: [],
  })

  const noFrench = entry('0.9.0')
  delete noFrench.notes.fr
  expect(notesForLanguage(noFrench, 'fr').added).toEqual(['0.9.0 added'])

  const noFrenchNoEnglish = entry('0.9.0')
  delete noFrenchNoEnglish.notes.fr
  delete noFrenchNoEnglish.notes.en
  expect(notesForLanguage(noFrenchNoEnglish, 'fr').added).toEqual(['0.9.0 added'])
})

it('the_slice_is_newest_first_between_the_bounds', () => {
  const entries = ['0.7.1', '0.8.0', '0.9.0', '0.10.0', '0.11.0'].map(entry)
  const versions = (slice: VersionNotes[]) => slice.map((item) => item.version)

  expect(versions(updateSlice(entries, '0.8.0', '0.10.0'))).toEqual(['0.10.0', '0.9.0'])
  expect(versions(updateSlice(entries, '0.9.0', '0.11.0'))).toEqual(['0.11.0', '0.10.0'])
  expect(updateSlice(entries, '0.9.0', '0.9.0')).toEqual([])
  expect(updateSlice([], '0.8.0', '0.10.0')).toEqual([])
})

it('the_slice_starts_at_the_oldest_entry_it_has', () => {
  const entries = [entry('0.8.0'), entry('0.9.0')]
  const versions = updateSlice(entries, '0.5.0', '0.9.0').map((item) => item.version)
  expect(versions).toEqual(['0.9.0', '0.8.0'])
})

it('the_bundled_changelog_parses_and_carries_the_backfilled_versions', () => {
  const parsed = parseChangelog(bundled)
  expect(parsed).not.toBeNull()
  expect(parsed?.map((item) => item.version)).toContain('0.8.0')
  expect(parsed?.map((item) => item.version)).toContain('0.9.0')
})
