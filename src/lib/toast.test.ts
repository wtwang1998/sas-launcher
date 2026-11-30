import { expect, it } from 'vitest'
import type { Toast } from './toast'
import { dismissToast, expireToasts, nextExpiry, pauseToast, pushToast, resumeToast } from './toast'

const toast = (id: string, expiresAt: number, pausedAt: number | null = null): Toast => ({
  id,
  key: 'notice.launched',
  values: { name: id },
  expiresAt,
  pausedAt,
})

it('keeps a toast until its deadline and drops it exactly there', () => {
  const queue = [toast('a', 5000)]

  expect(expireToasts(queue, 4999)).toHaveLength(1)
  expect(expireToasts(queue, 5000)).toHaveLength(0)
})

it('does not expire a toast while it is paused', () => {
  const queue = [toast('a', 5000, 1000)]

  expect(expireToasts(queue, 9999)).toHaveLength(1)
})

it('gives a resumed toast the time it lost', () => {
  const paused = pauseToast([toast('a', 5000)], 'a', 1000)
  expect(paused[0].pausedAt).toBe(1000)
  expect(pauseToast(paused, 'a', 2000)[0].pausedAt).toBe(1000)

  const resumed = resumeToast(paused, 'a', 3000)
  expect(resumed[0].expiresAt).toBe(7000)
  expect(resumed[0].pausedAt).toBeNull()
})

it('refreshes an identical message instead of stacking it', () => {
  const queue = [toast('a', 5000), { ...toast('b', 5000), values: { name: 'B' } }]

  const next = pushToast(queue, { ...toast('c', 9000), values: { name: 'a' } })

  expect(next).toHaveLength(2)
  expect(next.map((item) => item.id)).toEqual(['b', 'a'])
  expect(next[1].expiresAt).toBe(9000)
})

it('keeps a different message with the same id apart', () => {
  const queue = [toast('a', 5000)]

  const next = pushToast(queue, { ...toast('b', 5000), values: { name: 'a', extra: 1 } })

  expect(next).toHaveLength(2)
})

it('keeps at most three and drops the oldest one that is not paused', () => {
  const allRunning = pushToast([toast('a', 100), toast('b', 100), toast('c', 100)], toast('d', 100))
  expect(allRunning.map((item) => item.id)).toEqual(['b', 'c', 'd'])

  const firstPaused = pushToast(
    [toast('a', 100, 10), toast('b', 100), toast('c', 100)],
    toast('d', 100),
  )
  expect(firstPaused.map((item) => item.id)).toEqual(['a', 'c', 'd'])
})

it('dismisses one toast by id', () => {
  const queue = [toast('a', 100), toast('b', 100)]

  expect(dismissToast(queue, 'a').map((item) => item.id)).toEqual(['b'])
})

it('points the timer at the earliest deadline that is not paused', () => {
  expect(nextExpiry([toast('a', 5000), toast('b', 3000), toast('c', 1000, 5)])).toBe(3000)
  expect(nextExpiry([toast('a', 5000, 1)])).toBeNull()
})
