import type { SessionStorage } from '../api'
import { formatBytes } from './format'

/** contract: The record-count choices the settings page offers, in menu order. */
export const KEEP_SESSION_CHOICES: readonly (number | null)[] = [10, 20, 50, 100, 200, null]

/** contract: The storage-limit choices in bytes; `null` is no limit. */
export const KEEP_SESSION_BYTES_CHOICES: readonly (number | null)[] = [
  32 * 1024 * 1024,
  64 * 1024 * 1024,
  128 * 1024 * 1024,
  256 * 1024 * 1024,
  512 * 1024 * 1024,
  1024 * 1024 * 1024,
  null,
]

export const UNLIMITED_VALUE = 'unlimited'

/** contract: A number-or-null choice as the `<option>` value both selects use. */
export function retentionValue(choice: number | null): string {
  return choice === null ? UNLIMITED_VALUE : String(choice)
}

/** contract: The inverse of `retentionValue`; unknown text falls back to no limit. */
export function retentionChoice(value: string): number | null {
  if (value === UNLIMITED_VALUE) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/** contract: A whole-unit limit reads `256 MB` / `1 GB`; fractional sizes keep one decimal. */
export function retentionSizeLabel(bytes: number): string {
  return formatBytes(bytes).replace(/\.0(?= (?:KB|MB|GB)$)/, '')
}

export type RetentionEstimate =
  | { kind: 'unbounded' }
  | { kind: 'estimate'; kept: number; bound: 'count' | 'space'; bytes: number }
  | null

/** contract: What the current limits would retain at the current average exited-record
 *  size; null when there is no exited record to average yet. */
export function retentionEstimate(
  limits: { keepSessions: number | null; keepSessionBytes: number | null },
  storage: Pick<SessionStorage, 'exitedRecords' | 'exitedBytes'>,
): RetentionEstimate {
  if (limits.keepSessions === null && limits.keepSessionBytes === null) {
    return { kind: 'unbounded' }
  }
  if (storage.exitedRecords <= 0 || storage.exitedBytes <= 0) return null
  const average = storage.exitedBytes / storage.exitedRecords
  const byCount = limits.keepSessions === null ? null : Math.max(1, Math.floor(limits.keepSessions))
  const bySpace =
    limits.keepSessionBytes === null
      ? null
      : Math.max(1, Math.floor(limits.keepSessionBytes / average))
  if (bySpace !== null && (byCount === null || bySpace < byCount)) {
    return { kind: 'estimate', kept: bySpace, bound: 'space', bytes: bySpace * average }
  }
  if (byCount === null) return { kind: 'unbounded' }
  return { kind: 'estimate', kept: byCount, bound: 'count', bytes: byCount * average }
}
