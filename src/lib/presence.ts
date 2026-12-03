import { useCallback, useEffect, useRef, useState } from 'react'
import { MOTION, MOTION_FALLBACK_MS, prefersReducedMotion } from './motion'

export type PresencePhase = 'closed' | 'opening' | 'open' | 'closing'

/**
 * contract: 让“正在消失”也能被看见的相位机：open 变 false 后先停在 closing，等动画
 * 播完（transitionend / animationend 或兜底定时器）才真正 closed。
 *
 * 知道进去与出来的壳都用它：可折叠表单、对话框、模态层都是同一套时序。
 */
export function usePresence(open: boolean, duration: number = MOTION.dialog) {
  const [phase, setPhase] = useState<PresencePhase>(open ? 'opening' : 'closed')

  useEffect(() => {
    setPhase((current) => {
      if (open) return current === 'open' ? current : 'opening'
      return current === 'closed' ? current : 'closing'
    })
  }, [open])

  // opening 只活一帧：先以起点状态上屏，再切到终态，过渡才有起点。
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

/** contract: 列表行的进入/离开状态；离开的行由调用方保留一小段时间再摘掉。 */
export type RowState = 'enter' | 'stable' | 'exit'
export type PresenceRow<T> = { item: T; state: RowState }

/**
 * contract: 保留刚刚消失的行，让它们能播完退场动画；新出现的行标成 enter。
 * 首屏不播进入动画：一屏本来就在的东西不该一起往上飘。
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
    // 同一 id 又在列表里出现时不出两行。
    ...leaving
      .filter((row) => !ids.has(row.id))
      .map((item) => ({ item, state: 'exit' as RowState })),
  ]
}

/**
 * contract: 会话从一个分组搬到另一个分组时，旧分组先看见「行消失」、新分组再看见「行
 * 出现」，同一条记录会在两段里各画一次。退场行只要另一段已经有同一个 id 就
 * 直接摘掉：搬家不是离开，不该播退场动画。
 */
export function withoutMoved<T extends { id: string }>(
  rows: readonly PresenceRow<T>[],
  otherGroupIds: ReadonlySet<string>,
): PresenceRow<T>[] {
  return rows.filter((row) => row.state !== 'exit' || !otherGroupIds.has(row.item.id))
}
