import { pinyin } from 'pinyin-pro'
import type { SearchKey, Unit } from './search'

const HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/u
// Characters that carry no sound: a separator in a project name, not a syllable.
const SILENT = /[\s·]/u

function readings(char: string, preferred: string | undefined): string[] {
  if (!HAN.test(char)) return [char.toLowerCase()]
  const all = pinyin(char, { type: 'array', multiple: true, toneType: 'none' }).map((reading) =>
    reading.toLowerCase(),
  )
  // The context-free readings start with the most common one, which is wrong for
  // names such as 重庆. Putting the reading this name actually uses first keeps
  // the common case in the top rank and the others as accepted alternates.
  const ordered = preferred ? [preferred, ...all] : all
  return [...new Set(ordered)]
}

// Turn a project name into what the search reads: one unit per character, each
// carrying the readings that character can be typed as, with the readings this
// name actually uses first.
// The dictionary is the only reason this lives apart from `search.ts`: the query
// path must never pay for it.
export function buildKey(name: string): SearchKey {
  const lowered = name.toLowerCase()
  const chars = [...lowered]
  const contextual = pinyin(lowered, { type: 'array', toneType: 'none' })
  const units: Unit[] = []
  chars.forEach((char, index) => {
    if (SILENT.test(char)) return
    const preferred =
      contextual.length === chars.length ? contextual[index]?.toLowerCase() : undefined
    units.push({ char, readings: readings(char, preferred) })
  })
  return { raw: lowered, units }
}
