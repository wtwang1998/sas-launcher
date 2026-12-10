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
