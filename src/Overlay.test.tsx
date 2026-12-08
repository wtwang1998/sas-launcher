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
  entries: [{ id: 'a', name: 'Cardio study', encoding: 'UTF-8', startedAt: 1_000, errors: 0 }],
  language: 'en',
  themePreference: 'dark',
  palette: 'ruby',
}

it('draws_a_press_in_the_language_and_look_it_carries', async () => {
  mockIPC(() => null, { shouldMockEvents: true })
  const { unmount } = render(<Overlay />)

  // The listener registers asynchronously, so the press is repeated until it lands.
  await waitFor(async () => {
    await emit('overlay:open', payload)
    expect(screen.getByRole('button', { name: /Cardio study/ })).toBeInTheDocument()
  })
  expect(screen.getByRole('textbox', { name: 'Search projects' })).toBeInTheDocument()
  expect(document.documentElement.lang).toBe('en')
  expect(document.documentElement.dataset.theme).toBe('dark')
  expect(document.documentElement.dataset.palette).toBe('ruby')

  // Unlistening is asynchronous: let it finish while the event mock still exists.
  unmount()
  await new Promise((resolve) => setTimeout(resolve, 0))
})
