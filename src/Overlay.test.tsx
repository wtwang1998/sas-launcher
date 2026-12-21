import { emit } from '@tauri-apps/api/event'
import { mockIPC } from '@tauri-apps/api/mocks'
import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import type { OverlayPayload } from './api'
import { Overlay } from './Overlay'

afterEach(() => {
  delete document.documentElement.dataset.theme
  delete document.documentElement.dataset.palette
})

const payload: OverlayPayload = {
  entries: [{ id: 'a', name: 'Cardio study', startedAt: 1_000 }],
  language: 'en',
  themePreference: 'dark',
  palette: 'ruby',
  press: 1,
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
