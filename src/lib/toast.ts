import type { MessageKey } from '../i18n'

/** contract: How long a toast stays on screen unless the user is reading it. */
export const TOAST_LIFETIME_MS = 5000

/** contract: Beyond this the oldest toast nobody is reading makes way for the new one. */
export const TOAST_LIMIT = 3

/** contract: What the toast is telling the user, which picks its icon and colour. */
export type ToastTone = 'receipt' | 'info' | 'error'

export type Toast = {
  id: string
  key: MessageKey
  values?: Record<string, string | number>
  tone: ToastTone
  expiresAt: number
  /** contract: When the pointer rests on this toast, `expiresAt` stands still. */
  pausedAt: number | null
}

const sameValues = (
  left: Record<string, string | number> | undefined,
  right: Record<string, string | number> | undefined,
): boolean => {
  if (left === undefined || right === undefined) return left === right
  const leftKeys = Object.keys(left)
  const rightKeys = Object.keys(right)
  return leftKeys.length === rightKeys.length && leftKeys.every((key) => left[key] === right[key])
}

/**
 * contract: Adds one toast, refreshing an identical message in place instead of stacking a
 * second copy of the same sentence.
 */
export const pushToast = (queue: Toast[], incoming: Toast): Toast[] => {
  const duplicate = queue.find(
    (item) => item.key === incoming.key && sameValues(item.values, incoming.values),
  )
  const next = queue.filter((item) => item !== duplicate)
  next.push(duplicate ? { ...duplicate, expiresAt: incoming.expiresAt } : incoming)
  while (next.length > TOAST_LIMIT) {
    const oldest = next.findIndex((item) => item.pausedAt === null)
    next.splice(oldest === -1 ? 0 : oldest, 1)
  }
  return next
}

export const expireToasts = (queue: Toast[], now: number): Toast[] =>
  queue.filter((item) => item.pausedAt !== null || now < item.expiresAt)

export const pauseToast = (queue: Toast[], id: string, now: number): Toast[] =>
  queue.map((item) =>
    item.id === id && item.pausedAt === null ? { ...item, pausedAt: now } : item,
  )

export const resumeToast = (queue: Toast[], id: string, now: number): Toast[] =>
  queue.map((item) =>
    item.id === id && item.pausedAt !== null
      ? { ...item, expiresAt: item.expiresAt + (now - item.pausedAt), pausedAt: null }
      : item,
  )

/** contract: The earliest deadline the host must arm a timer for, if any toast is running. */
export const nextExpiry = (queue: Toast[]): number | null => {
  let earliest: number | null = null
  for (const item of queue) {
    if (item.pausedAt !== null) continue
    if (earliest === null || item.expiresAt < earliest) earliest = item.expiresAt
  }
  return earliest
}
