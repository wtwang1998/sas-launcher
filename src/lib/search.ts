//! Syllable search: a query matches when some run of consecutive characters can
//! be typed as it, each character contributing a prefix of one of its readings.

// One character of the name and every way it can be typed.
export type Unit = { char: string; readings: readonly string[] }

// A name prepared for searching. The raw text answers name matches; the units
// answer pinyin matches and say where to highlight.
export type SearchKey = { raw: string; units: readonly Unit[] }

export type Rank = 'exact' | 'rawPrefix' | 'pinyinHead' | 'pinyinInner' | 'alternate'

// The unit range a pinyin match covers; `null` when the name itself matched.
export type Span = { from: number; to: number }

export type Hit = { rank: Rank; span: Span | null }

const RANKS: Rank[] = ['exact', 'rawPrefix', 'pinyinHead', 'pinyinInner', 'alternate']

const strip = (text: string) => text.replace(/[\s·]/gu, '')

type Run = { from: number; to: number; units: number; alternate: boolean }

// Every run that consumes the whole query, starting at each unit in turn.
function runs(units: readonly Unit[], query: string): Run[] {
  const found: Run[] = []
  const walk = (
    index: number,
    at: number,
    alternate: boolean,
  ): { to: number; alternate: boolean } | null => {
    if (at === query.length) return { to: index - 1, alternate }
    if (index >= units.length) return null
    const unit = units[index]
    // A Chinese character typed literally consumes itself; readings cover the
    // pinyin side, and latin or digits fall in here as a one-letter reading.
    if (query[at] === unit.char) {
      const ended = walk(index + 1, at + 1, alternate)
      if (ended !== null) return ended
    }
    for (const [position, reading] of unit.readings.entries()) {
      const longest = Math.min(reading.length, query.length - at)
      for (let length = 1; length <= longest; length++) {
        if (query.startsWith(reading.slice(0, length), at)) {
          const ended = walk(index + 1, at + length, alternate || position > 0)
          if (ended !== null) return ended
        }
      }
    }
    return null
  }
  for (let start = 0; start < units.length; start++) {
    const ended = walk(start, 0, false)
    if (ended !== null) {
      found.push({
        from: start,
        to: ended.to,
        units: ended.to - start + 1,
        alternate: ended.alternate,
      })
    }
  }
  return found
}

// How `query` matches `key`, or `null` when nothing fits.
// The rule is existential over runs: some consecutive characters, each taking a
// prefix of a reading, spelled out in order, equal the query. `xg` therefore
// matches the last two syllables of a three-syllable name — it never skips a
// syllable, it simply covers fewer of them. The run that covers the most
// syllables wins, and on a tie the earlier one does, so the rank and the
// highlight always describe the same characters.
export function match(key: SearchKey, query: string): Hit | null {
  const wanted = query.trim().toLowerCase()
  if (!wanted) return null
  const raw = strip(key.raw)
  const text = strip(wanted)
  if (text && raw === text) return { rank: 'exact', span: null }
  if (text && raw.startsWith(text)) return { rank: 'rawPrefix', span: null }
  const found = runs(key.units, wanted)
  if (found.length === 0) return null
  const best = found.reduce((left, right) => {
    if (right.units !== left.units) return right.units > left.units ? right : left
    return right.from < left.from ? right : left
  })
  const rank: Rank = best.alternate ? 'alternate' : best.from === 0 ? 'pinyinHead' : 'pinyinInner'
  return { rank, span: { from: best.from, to: best.to } }
}

export type Entry = { id: string; key: SearchKey; startedAt: number }

// The entries that match, best first. An empty query lists everything by the
// newest session, which is the order the panel shows before anything is typed.
export function rankSessions(
  entries: readonly Entry[],
  query: string,
): { id: string; hit: Hit | null }[] {
  if (!query.trim()) {
    return [...entries]
      .sort((left, right) => right.startedAt - left.startedAt)
      .map((entry) => ({ id: entry.id, hit: null }))
  }
  return entries
    .map((entry) => ({ id: entry.id, hit: match(entry.key, query), startedAt: entry.startedAt }))
    .filter((entry): entry is { id: string; hit: Hit; startedAt: number } => entry.hit !== null)
    .sort((left, right) => {
      const byRank = RANKS.indexOf(left.hit.rank) - RANKS.indexOf(right.hit.rank)
      return byRank !== 0 ? byRank : right.startedAt - left.startedAt
    })
    .map(({ id, hit }) => ({ id, hit }))
}
