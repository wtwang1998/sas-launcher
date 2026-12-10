/**
 * contract: Move one entry to another index, inserting it there and shifting whatever
 * sat between. An index outside the list, a fractional index, or a move onto the entry's
 * own position returns the list unchanged: the callers upstream compute an index from
 * row geometry and from a keyboard step, and both clamp before asking, so an out-of-range
 * index here means a bug rather than an intended "move to the end".
 */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const copy = [...list]
  if (!Number.isInteger(from) || !Number.isInteger(to)) return copy
  if (from === to) return copy
  if (from < 0 || from >= list.length || to < 0 || to >= list.length) return copy
  const [moved] = copy.splice(from, 1)
  copy.splice(to, 0, moved)
  return copy
}

/**
 * contract: The list in the order `ids` names. An id the list does not hold is ignored, a
 * repeated one is placed once, and an entry the ids leave out keeps its relative position
 * at the end — so a partial or stale answer reorders what it knows and never drops the rest.
 */
export function orderBy<T extends { id: string }>(list: readonly T[], ids: readonly string[]): T[] {
  const byId = new Map(list.map((item) => [item.id, item]))
  const ordered: T[] = []
  const taken = new Set<string>()
  for (const id of ids) {
    const item = byId.get(id)
    if (!item || taken.has(id)) continue
    taken.add(id)
    ordered.push(item)
  }
  for (const item of list) {
    if (!taken.has(item.id)) ordered.push(item)
  }
  return ordered
}
