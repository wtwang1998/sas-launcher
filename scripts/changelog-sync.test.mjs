import { readFileSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'

/** contract: The simplified in-app notes start at this version; below it nothing is bundled. */
const FLOOR = '0.8.0'

const languages = ['zh-Hans', 'en', 'zh-Hant', 'ja', 'ko', 'de', 'es', 'fr']
const categories = ['added', 'improved', 'fixed']

/** contract: One line in the 560 px dialog: a full-width glyph fills about two
 *  Latin cells, and the longest chip leaves the same ~457 px for the text. */
const lengthBudget = {
  'zh-Hans': 26,
  'zh-Hant': 26,
  ja: 26,
  ko: 26,
  en: 56,
  de: 56,
  es: 56,
  fr: 56,
}

/** contract: The detailed versions at or above the floor, from the notes directory. */
function detailedVersions() {
  return readdirSync('docs/release-notes')
    .map((name) => /^v(\d+\.\d+\.\d+)\.md$/.exec(name)?.[1])
    .filter((version) => version !== undefined)
    .filter((version) => version.localeCompare(FLOOR, undefined, { numeric: true }) >= 0)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
}

it('every_detailed_version_from_the_floor_has_simplified_notes', () => {
  const bundled = JSON.parse(readFileSync('src/lib/changelog.json', 'utf8'))
  const bundledVersions = bundled.versions.map((entry) => entry.version)
  expect(
    [...bundledVersions].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
  ).toEqual(detailedVersions())
})

it('every_bundled_version_carries_all_languages_with_bullets', () => {
  const bundled = JSON.parse(readFileSync('src/lib/changelog.json', 'utf8'))
  for (const entry of bundled.versions) {
    for (const language of languages) {
      const notes = entry.notes?.[language]
      expect(notes, `${entry.version} ${language}`).toBeTypeOf('object')
      let bullets = 0
      for (const category of categories) {
        const list = notes[category] ?? []
        expect(Array.isArray(list), `${entry.version} ${language} ${category}`).toBe(true)
        for (const bullet of list) {
          expect(typeof bullet, `${entry.version} ${language} ${category}`).toBe('string')
          expect(bullet.trim(), `${entry.version} ${language} ${category}`).not.toBe('')
        }
        bullets += list.length
      }
      expect(bullets, `${entry.version} ${language} has no bullet`).toBeGreaterThan(0)
    }
  }
})

it('every_simplified_bullet_fits_one_line_in_the_dialog', () => {
  const bundled = JSON.parse(readFileSync('src/lib/changelog.json', 'utf8'))
  const tooLong = []
  for (const entry of bundled.versions) {
    for (const [language, limit] of Object.entries(lengthBudget)) {
      for (const category of categories) {
        for (const bullet of entry.notes[language]?.[category] ?? []) {
          const length = [...bullet].length
          if (length > limit) {
            tooLong.push(`${entry.version} ${language} ${category}: ${length} > ${limit} ${bullet}`)
          }
        }
      }
    }
  }
  expect(tooLong).toEqual([])
})
