import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { usePresence, usePresenceRows } from './presence'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('starts_closed_and_stays_that_way_while_shut', () => {
  const { result } = renderHook(() => usePresence(false))

  expect(result.current.phase).toBe('closed')
  expect(result.current.mounted).toBe(false)
})

it('opens_after_a_frame_so_the_start_state_paints_first', () => {
  vi.useFakeTimers()
  const { result, rerender } = renderHook(({ open }) => usePresence(open), {
    initialProps: { open: false },
  })

  rerender({ open: true })
  expect(result.current.phase).toBe('opening')
  expect(result.current.mounted).toBe(true)

  act(() => {
    vi.advanceTimersToNextFrame()
  })
  expect(result.current.phase).toBe('open')
})

it('stays_mounted_and_closing_until_the_animation_settles', () => {
  vi.useFakeTimers()
  const { result, rerender } = renderHook(({ open }) => usePresence(open), {
    initialProps: { open: true },
  })
  act(() => {
    vi.advanceTimersToNextFrame()
  })

  rerender({ open: false })
  expect(result.current.phase).toBe('closing')
  expect(result.current.mounted).toBe(true)
  expect(result.current.closing).toBe(true)

  act(() => result.current.finish())
  expect(result.current.phase).toBe('closed')
  expect(result.current.mounted).toBe(false)
})

it('closes_itself_when_the_animation_never_reports_back', () => {
  vi.useFakeTimers()
  const { result, rerender } = renderHook(({ open }) => usePresence(open, 140), {
    initialProps: { open: true },
  })
  rerender({ open: false })

  act(() => {
    vi.advanceTimersByTime(1000)
  })

  expect(result.current.phase).toBe('closed')
})

it('shuts_at_once_when_motion_is_reduced', () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  const { result, rerender } = renderHook(({ open }) => usePresence(open), {
    initialProps: { open: true },
  })

  rerender({ open: false })

  expect(result.current.phase).toBe('closed')
})

const row = (id: string) => ({ id })

it('marks_rows_that_appear_later_but_not_the_first_load', () => {
  const { result, rerender } = renderHook(({ rows }) => usePresenceRows(rows), {
    initialProps: { rows: [row('a'), row('b')] },
  })

  expect(result.current.map((entry) => entry.state)).toEqual(['stable', 'stable'])

  rerender({ rows: [row('a'), row('b'), row('c')] })
  expect(result.current.map((entry) => [entry.item.id, entry.state])).toEqual([
    ['a', 'stable'],
    ['b', 'stable'],
    ['c', 'enter'],
  ])
})

it('keeps_a_removed_row_until_the_exit_animation_is_over', () => {
  vi.useFakeTimers()
  const { result, rerender } = renderHook(({ rows }) => usePresenceRows(rows), {
    initialProps: { rows: [row('a'), row('b')] },
  })

  rerender({ rows: [row('a')] })
  expect(result.current.map((entry) => [entry.item.id, entry.state])).toEqual([
    ['a', 'stable'],
    ['b', 'exit'],
  ])

  act(() => {
    vi.advanceTimersByTime(1000)
  })
  expect(result.current.map((entry) => entry.item.id)).toEqual(['a'])
})

it('does_not_draw_a_row_twice_when_it_comes_back_during_the_exit', () => {
  vi.useFakeTimers()
  const { result, rerender } = renderHook(({ rows }) => usePresenceRows(rows), {
    initialProps: { rows: [row('a'), row('b')] },
  })

  rerender({ rows: [row('a')] })
  rerender({ rows: [row('a'), row('b')] })

  expect(result.current.filter((entry) => entry.item.id === 'b')).toHaveLength(1)
  expect(result.current.find((entry) => entry.item.id === 'b')?.state).toBe('stable')
})

it('drops_a_removed_row_at_once_with_reduced_motion', () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    media: '',
    addEventListener() {},
    removeEventListener() {},
  }))
  const { result, rerender } = renderHook(({ rows }) => usePresenceRows(rows), {
    initialProps: { rows: [row('a'), row('b')] },
  })

  rerender({ rows: [row('a')] })
  expect(result.current.map((entry) => entry.item.id)).toEqual(['a'])
})
