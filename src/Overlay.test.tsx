import { emit } from '@tauri-apps/api/event'
import { mockIPC } from '@tauri-apps/api/mocks'
import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import type { OverlayPayload } from './api'
import { Overlay } from './Overlay'

const originalDpr = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio')

afterEach(() => {
  delete document.documentElement.dataset.theme
  delete document.documentElement.dataset.palette
  if (originalDpr) Object.defineProperty(window, 'devicePixelRatio', originalDpr)
  else delete (window as { devicePixelRatio?: number }).devicePixelRatio
})

const payload: OverlayPayload = {
  entries: [{ id: 'a', name: 'Cardio study', startedAt: 1_000 }],
  language: 'en',
  themePreference: 'dark',
  palette: 'ruby',
  press: 1,
  scale: 1,
}

it('draws_a_press_in_the_language_and_look_it_carries', async () => {
  const calls: { cmd: string; args?: Record<string, unknown> }[] = []
  mockIPC(
    (cmd, args) => {
      calls.push({ cmd, args: args as Record<string, unknown> | undefined })
      return null
    },
    { shouldMockEvents: true },
  )
  const { unmount } = render(<Overlay />)

  // The listener registers asynchronously, so the press is repeated until it lands.
  await waitFor(async () => {
    await emit('overlay:open', payload)
    expect(screen.getByRole('option', { name: /Cardio study/ })).toBeInTheDocument()
  })
  expect(screen.getByRole('combobox', { name: 'Search running projects' })).toBeInTheDocument()
  // The look lands in a passive effect after the payload renders, so poll for
  // it like the press itself instead of assuming it has already flushed.
  await waitFor(() => {
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.dataset.palette).toBe('ruby')
  })
  // The hidden panel reports its measured card width with the press token, never
  // resizing the visible window on its own.
  await waitFor(() => {
    expect(calls.filter((call) => call.cmd === 'reveal_overlay')).toEqual([
      { cmd: 'reveal_overlay', args: { press: 1, width: 0 } },
    ])
  })

  // Unlistening is asynchronous: let it finish while the event mock still exists.
  unmount()
  await new Promise((resolve) => setTimeout(resolve, 0))
})

it('waits_for_the_target_display_scale_before_reporting_the_width', async () => {
  const calls: { cmd: string; args?: Record<string, unknown> }[] = []
  mockIPC(
    (cmd, args) => {
      calls.push({ cmd, args: args as Record<string, unknown> | undefined })
      return null
    },
    { shouldMockEvents: true },
  )
  Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 1 })
  const { unmount } = render(<Overlay />)

  await waitFor(async () => {
    await emit('overlay:open', { ...payload, press: 2, scale: 2 })
    expect(screen.getByRole('option', { name: /Cardio study/ })).toBeInTheDocument()
  })
  await new Promise((resolve) => setTimeout(resolve, 40))
  expect(calls.filter((call) => call.cmd === 'reveal_overlay')).toEqual([])

  Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 2 })
  await waitFor(() => {
    expect(calls.filter((call) => call.cmd === 'reveal_overlay')).toEqual([
      { cmd: 'reveal_overlay', args: { press: 2, width: 0 } },
    ])
  })

  unmount()
  await new Promise((resolve) => setTimeout(resolve, 0))
})
