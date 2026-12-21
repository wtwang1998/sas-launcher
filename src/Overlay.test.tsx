import { emit } from '@tauri-apps/api/event'
import { mockIPC } from '@tauri-apps/api/mocks'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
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

async function activePanel(calls: { cmd: string; args?: Record<string, unknown> }[], press = 1) {
  mockIPC(
    (cmd, args) => {
      calls.push({ cmd, args: args as Record<string, unknown> | undefined })
      return cmd === 'focus_session' ? Promise.resolve() : null
    },
    { shouldMockEvents: true },
  )
  const view = render(<Overlay />)
  await waitFor(async () => {
    await emit('overlay:open', { ...payload, press })
    expect(screen.getByRole('option', { name: /Cardio study/ })).toBeInTheDocument()
  })
  await waitFor(() => {
    expect(calls.some((call) => call.cmd === 'reveal_overlay' && call.args?.press === press)).toBe(
      true,
    )
  })
  return view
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

it('waits_for_the_close_motion_before_hiding_and_ignores_a_second_escape', async () => {
  const calls: { cmd: string; args?: Record<string, unknown> }[] = []
  const { container, unmount } = await activePanel(calls)
  const backdrop = container.querySelector('.quick-switch-backdrop')
  const field = screen.getByRole('combobox')

  fireEvent.keyDown(field, { key: 'Escape' })
  expect(backdrop).toHaveAttribute('data-reveal', 'closing')
  expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(0)
  fireEvent.keyDown(field, { key: 'Escape' })
  expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(0)

  await waitFor(() => expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1), {
    timeout: 600,
  })
  unmount()
  await new Promise((resolve) => setTimeout(resolve, 0))
})

it('lets_escape_own_the_close_once_the_panel_is_already_closing', async () => {
  const calls: { cmd: string; args?: Record<string, unknown> }[] = []
  const { unmount } = await activePanel(calls)

  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
  await waitFor(() => expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1), {
    timeout: 600,
  })
  await new Promise((resolve) => setTimeout(resolve, 90))
  expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1)

  unmount()
  await new Promise((resolve) => setTimeout(resolve, 0))
})

it('waits_for_the_close_motion_after_picking_a_session', async () => {
  const calls: { cmd: string; args?: Record<string, unknown> }[] = []
  const { container, unmount } = await activePanel(calls)
  const backdrop = container.querySelector('.quick-switch-backdrop')

  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' })
  expect(calls.filter((call) => call.cmd === 'focus_session')).toHaveLength(1)
  await waitFor(() => expect(backdrop).toHaveAttribute('data-reveal', 'closing'))
  expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(0)
  await waitFor(() => expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1), {
    timeout: 600,
  })

  unmount()
  await new Promise((resolve) => setTimeout(resolve, 0))
})

it('starts_the_close_motion_when_the_click_lands_outside_the_card', async () => {
  const calls: { cmd: string; args?: Record<string, unknown> }[] = []
  const { container, unmount } = await activePanel(calls)
  const backdrop = container.querySelector('.quick-switch-backdrop')

  fireEvent.mouseDown(backdrop as Element)
  expect(backdrop).toHaveAttribute('data-reveal', 'closing')
  expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(0)
  await waitFor(() => expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1), {
    timeout: 600,
  })

  unmount()
  await new Promise((resolve) => setTimeout(resolve, 0))
})

it('cancels_a_pending_close_when_a_new_press_reopens_the_panel', async () => {
  const calls: { cmd: string; args?: Record<string, unknown> }[] = []
  const { container, unmount } = await activePanel(calls, 1)
  const backdrop = container.querySelector('.quick-switch-backdrop')

  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
  expect(backdrop).toHaveAttribute('data-reveal', 'closing')
  await emit('overlay:open', { ...payload, press: 2 })
  await waitFor(() => {
    expect(calls.some((call) => call.cmd === 'reveal_overlay' && call.args?.press === 2)).toBe(true)
  })
  await new Promise((resolve) => setTimeout(resolve, 280))
  expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(0)

  unmount()
  await new Promise((resolve) => setTimeout(resolve, 0))
})

it('ignores_a_dismiss_belonging_to_an_older_press', async () => {
  const calls: { cmd: string; args?: Record<string, unknown> }[] = []
  const { container, unmount } = await activePanel(calls, 2)
  const backdrop = container.querySelector('.quick-switch-backdrop')

  await act(async () => {
    await emit('overlay:dismiss', 1)
  })
  await new Promise((resolve) => setTimeout(resolve, 220))
  expect(backdrop).not.toHaveAttribute('data-reveal', 'closing')
  expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(0)

  await act(async () => {
    await emit('overlay:dismiss', 2)
  })
  expect(backdrop).toHaveAttribute('data-reveal', 'closing')
  await waitFor(() => expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1), {
    timeout: 600,
  })

  unmount()
  await new Promise((resolve) => setTimeout(resolve, 0))
})

it('starts_the_drawer_again_after_a_strict_mode_effect_replay', async () => {
  const originalAnimate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
  const originalRect = HTMLElement.prototype.getBoundingClientRect
  const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts')
  const animations: { playState: string; play: () => void }[] = []
  class FakeAnimation {
    currentTime = 0
    playState = 'running'
    finished = new Promise<void>(() => {})
    play() {
      this.playState = 'running'
    }
    pause() {
      this.playState = 'paused'
    }
    cancel() {
      this.playState = 'idle'
    }
  }
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value: () => {
      const animation = new FakeAnimation()
      animations.push(animation)
      return animation
    },
  })
  HTMLElement.prototype.getBoundingClientRect = () =>
    ({ width: 500, height: 180, top: 0, left: 0, right: 500, bottom: 180 }) as DOMRect
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { ready: Promise.resolve() },
  })

  const calls: { cmd: string; args?: Record<string, unknown> }[] = []
  mockIPC(
    (cmd, args) => {
      calls.push({ cmd, args: args as Record<string, unknown> | undefined })
      return null
    },
    { shouldMockEvents: true },
  )
  const { unmount } = render(
    <StrictMode>
      <Overlay />
    </StrictMode>,
  )

  try {
    await waitFor(async () => {
      await emit('overlay:open', { ...payload, press: 1 })
      expect(screen.getByRole('option', { name: /Cardio study/ })).toBeInTheDocument()
    })
    await waitFor(() => {
      expect(calls.some((call) => call.cmd === 'reveal_overlay' && call.args?.press === 1)).toBe(
        true,
      )
    })
    await act(async () => {
      await emit('overlay:shown', 1)
    })
    await waitFor(() => expect(animations).toHaveLength(2))
    expect(animations.every((animation) => animation.playState === 'running')).toBe(true)

    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
    await waitFor(
      () => expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1),
      { timeout: 700 },
    )
    const afterFirstClose = animations.length

    await act(async () => {
      await emit('overlay:open', { ...payload, press: 2 })
    })
    await waitFor(() => {
      expect(calls.some((call) => call.cmd === 'reveal_overlay' && call.args?.press === 2)).toBe(
        true,
      )
    })
    await act(async () => {
      await emit('overlay:shown', 2)
    })
    await waitFor(() => expect(animations.length).toBe(afterFirstClose + 2))
    expect(
      animations.slice(afterFirstClose).every((animation) => animation.playState === 'running'),
    ).toBe(true)
  } finally {
    unmount()
    if (originalAnimate) Object.defineProperty(Element.prototype, 'animate', originalAnimate)
    else delete (Element.prototype as { animate?: unknown }).animate
    HTMLElement.prototype.getBoundingClientRect = originalRect
    if (originalFonts) Object.defineProperty(document, 'fonts', originalFonts)
    else delete (document as { fonts?: unknown }).fonts
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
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
