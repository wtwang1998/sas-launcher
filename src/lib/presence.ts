import { useCallback, useEffect, useRef, useState } from 'react'
import { MOTION, MOTION_FALLBACK_MS, prefersReducedMotion } from './motion'

export type PresencePhase = 'closed' | 'opening' | 'open' | 'closing'

/**
 * contract: A phase machine that lets "disappearing" be seen: once open turns false
 * it parks in closing until the animation ends (transitionend / animationend) or a
 * fallback timer fires, and only then reaches closed.
 *
 * Every exiting shell shares the timing: collapsible forms, dialogs and modal layers.
 */
export function usePresence(open: boolean, duration: number = MOTION.dialog) {
  const [phase, setPhase] = useState<PresencePhase>(open ? 'opening' : 'closed')

  useEffect(() => {
    setPhase((current) => {
      if (open) return current === 'open' ? current : 'opening'
      return current === 'closed' ? current : 'closing'
    })
  }, [open])

  // opening lives for a single frame: paint the start state, then switch to the end
  // state, or the transition has no starting point.
  useEffect(() => {
    if (phase !== 'opening') return
    if (prefersReducedMotion()) {
      setPhase('open')
      return
    }
    const frame = window.requestAnimationFrame(() => setPhase('open'))
    return () => window.cancelAnimationFrame(frame)
  }, [phase])

  const finish = useCallback(() => setPhase('closed'), [])

  useEffect(() => {
    if (phase !== 'closing') return
    if (prefersReducedMotion()) {
      finish()
      return
    }
    const timer = window.setTimeout(finish, duration + MOTION_FALLBACK_MS)
    return () => window.clearTimeout(timer)
  }, [phase, duration, finish])

  return { phase, mounted: phase !== 'closed', closing: phase === 'closing', finish }
}

/** contract: Enter/leave state of a list row; the caller keeps a departing row for a moment. */
export type RowState = 'enter' | 'stable' | 'exit'
export type PresenceRow<T> = { item: T; state: RowState }

/**
 * contract: Keep rows that just disappeared so their exit animation can play; mark new
 * rows enter. The first screen does not animate in: what was already there should not
 * all float up together.
 */
export function usePresenceRows<T extends { id: string }>(
  rows: readonly T[],
  duration: number = MOTION.base,
): PresenceRow<T>[] {
  const seen = useRef<Set<string> | null>(null)
  const known = seen.current
  const entering =
    known === null
      ? new Set<string>()
      : new Set(rows.filter((row) => !known.has(row.id)).map((row) => row.id))
  const previous = useRef<readonly T[]>(rows)
  const [leaving, setLeaving] = useState<readonly T[]>([])

  useEffect(() => {
    const target = seen.current ?? new Set<string>()
    for (const row of rows) target.add(row.id)
    seen.current = target
  }, [rows])

  useEffect(() => {
    const before = previous.current
    previous.current = rows
    const ids = new Set(rows.map((row) => row.id))
    const gone = before.filter((row) => !ids.has(row.id))
    if (!gone.length || prefersReducedMotion()) return
    setLeaving((current) => [...current, ...gone])
  }, [rows])

  useEffect(() => {
    if (!leaving.length) return
    const timer = window.setTimeout(() => setLeaving([]), duration + MOTION_FALLBACK_MS)
    return () => window.clearTimeout(timer)
  }, [leaving, duration])

  const ids = new Set(rows.map((row) => row.id))
  return [
    ...rows.map((item) => ({
      item,
      state: (entering.has(item.id) ? 'enter' : 'stable') as RowState,
    })),
    // When the same id shows up in the list again, do not render two rows.
    ...leaving
      .filter((row) => !ids.has(row.id))
      .map((item) => ({ item, state: 'exit' as RowState })),
  ]
}

/**
 * contract: When a session moves from one group to another, the old group sees the
 * row leave first and the new one sees it arrive, so one record is drawn in both. An
 * exiting row is dropped outright once the other group already holds that id: a move
 * is not a departure and must not play the exit animation.
 */
export function withoutMoved<T extends { id: string }>(
  rows: readonly PresenceRow<T>[],
  otherGroupIds: ReadonlySet<string>,
): PresenceRow<T>[] {
  return rows.filter((row) => row.state !== 'exit' || !otherGroupIds.has(row.item.id))
}
