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

it('toggles_closed_from_a_fully_open_panel_after_the_close_motion', async () => {
  const calls: { cmd: string; args?: Record<string, unknown> }[] = []
  const { container, unmount } = await activePanel(calls, 1)
  const backdrop = container.querySelector('.quick-switch-backdrop')

  await act(async () => {
    await emit('overlay:toggle', 1)
  })
  expect(backdrop).toHaveAttribute('data-reveal', 'closing')
  expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(0)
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

it('reopens_from_the_current_frame_when_toggled_mid_close', async () => {
  const originalAnimate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
  const originalRect = HTMLElement.prototype.getBoundingClientRect
  const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts')
  let cardHeight = 180
  const bodyHeight = 154
  const animations: {
    frames: Keyframe[]
    options: KeyframeAnimationOptions | undefined
    playState: string
    finish(): void
    cancel(): void
  }[] = []
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value: (frames: Keyframe[], options?: KeyframeAnimationOptions) => {
      let resolveFinished = () => {}
      const finished = new Promise<void>((resolve) => {
        resolveFinished = resolve
      })
      const animation = {
        currentTime: 0,
        playState: 'running',
        finished,
        frames,
        options,
        finish() {
          this.playState = 'finished'
          resolveFinished()
        },
        play() {
          this.playState = 'running'
        },
        pause() {
          this.playState = 'paused'
        },
        cancel() {
          this.playState = 'idle'
        },
      }
      animations.push(animation)
      return animation
    },
  })
  HTMLElement.prototype.getBoundingClientRect = function () {
    const height = this.classList?.contains('quick-switch-body') ? bodyHeight : cardHeight
    const width = this.classList?.contains('quick-switch-body') ? 476 : 500
    return { width, height, top: 0, left: 0, right: width, bottom: height } as DOMRect
  }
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
  const { container, unmount } = render(<Overlay />)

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

    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
    await waitFor(() => expect(animations).toHaveLength(4))
    expect(animations[2].frames[0].height).toBe('180px')

    cardHeight = 170
    await act(async () => {
      await emit('overlay:toggle', 1)
    })
    await waitFor(() => expect(animations).toHaveLength(6))
    expect(animations[2].playState).toBe('idle')
    expect(animations[3].playState).toBe('idle')
    const [surfaceReopen, bodyReopen] = animations.slice(4)
    expect(surfaceReopen.frames[0].height).toBe('170px')
    expect(
      Number.parseFloat(String(bodyReopen.frames[0].transform).replace('translateY(', '')),
    ).toBeCloseTo(-10, 5)
    expect(surfaceReopen.frames.at(-1)?.height).toBe('180px')
    expect(bodyReopen.frames.at(-1)?.transform).toBe('translateY(0px)')
    expect(surfaceReopen.options?.duration).toBe(400)
    expect(surfaceReopen.options?.fill).toBe('none')
    expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(0)
    expect(container.querySelector('.quick-switch-backdrop')).toHaveAttribute(
      'data-reveal',
      'opening',
    )

    cardHeight = 180
    await act(async () => {
      surfaceReopen.finish()
      bodyReopen.finish()
      await Promise.resolve()
    })
    await waitFor(() =>
      expect(container.querySelector('.quick-switch-backdrop')).not.toHaveAttribute(
        'data-reveal',
        'opening',
      ),
    )
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
    await waitFor(() => expect(animations).toHaveLength(8))
    await waitFor(
      () => expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1),
      { timeout: 600 },
    )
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

it('ignores_a_toggle_belonging_to_an_older_press', async () => {
  const calls: { cmd: string; args?: Record<string, unknown> }[] = []
  const { container, unmount } = await activePanel(calls, 2)
  const backdrop = container.querySelector('.quick-switch-backdrop')

  await act(async () => {
    await emit('overlay:toggle', 1)
  })
  await new Promise((resolve) => setTimeout(resolve, 220))
  expect(backdrop).not.toHaveAttribute('data-reveal', 'closing')
  expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(0)

  unmount()
  await new Promise((resolve) => setTimeout(resolve, 0))
})

it('closes_mid_opening_from_the_current_bottom_aligned_frame', async () => {
  const originalAnimate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
  const originalRect = HTMLElement.prototype.getBoundingClientRect
  const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts')
  let cardHeight = 180
  const bodyHeight = 154
  const animations: { frames: Keyframe[]; playState: string; cancel(): void }[] = []
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value: (frames: Keyframe[]) => {
      const animation = {
        currentTime: 0,
        playState: 'running',
        finished: new Promise<void>(() => {}),
        frames,
        play() {
          this.playState = 'running'
        },
        pause() {
          this.playState = 'paused'
        },
        cancel() {
          this.playState = 'idle'
        },
      }
      animations.push(animation)
      return animation
    },
  })
  HTMLElement.prototype.getBoundingClientRect = function () {
    const height = this.classList?.contains('quick-switch-body') ? bodyHeight : cardHeight
    const width = this.classList?.contains('quick-switch-body') ? 476 : 500
    return { width, height, top: 0, left: 0, right: width, bottom: height } as DOMRect
  }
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
  const { unmount } = render(<Overlay />)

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

    cardHeight = 150
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
    await waitFor(() => expect(animations).toHaveLength(4))
    const [surfaceClose, bodyClose] = animations.slice(2)
    expect(surfaceClose.frames[0].height).toBe('150px')
    expect(
      Number.parseFloat(String(bodyClose.frames[0].transform).replace('translateY(', '')),
    ).toBeCloseTo(-30, 5)
    expect(surfaceClose.frames.at(-1)?.height).toBe('153px')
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

it('closes_from_the_current_filtered_height_and_keeps_the_fill_until_hidden', async () => {
  const originalAnimate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
  const originalRect = HTMLElement.prototype.getBoundingClientRect
  const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts')
  const originalObserver = Object.getOwnPropertyDescriptor(globalThis, 'ResizeObserver')
  let cardHeight = 180
  let bodyHeight = 154
  const observers: { callback: ResizeObserverCallback }[] = []
  class FakeResizeObserver {
    callback: ResizeObserverCallback
    constructor(callback: ResizeObserverCallback) {
      this.callback = callback
      observers.push(this)
    }
    observe() {}
    disconnect() {}
    unobserve() {}
  }
  Object.defineProperty(globalThis, 'ResizeObserver', {
    configurable: true,
    value: FakeResizeObserver,
  })
  const animations: {
    frames: Keyframe[]
    playState: string
    play(): void
    pause(): void
    cancel(): void
  }[] = []
  class FakeAnimation {
    currentTime = 0
    playState = 'running'
    finished = new Promise<void>(() => {})
    frames: Keyframe[]
    constructor(frames: Keyframe[]) {
      this.frames = frames
    }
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
    value: (frames: Keyframe[]) => {
      const animation = new FakeAnimation(frames)
      animations.push(animation)
      return animation
    },
  })
  HTMLElement.prototype.getBoundingClientRect = function () {
    const height = this.classList?.contains('quick-switch-body') ? bodyHeight : cardHeight
    const width = this.classList?.contains('quick-switch-body') ? 476 : 500
    return { width, height, top: 0, left: 0, right: width, bottom: height } as DOMRect
  }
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
  const { container, unmount } = render(<Overlay />)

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
    const openingCount = animations.length

    cardHeight = 120
    bodyHeight = 94
    const observer = observers.at(-1)
    act(() => observer?.callback([], observer as unknown as ResizeObserver))
    expect(animations[0].playState).toBe('idle')
    expect(animations[1].playState).toBe('idle')
    expect(container.querySelector('.quick-switch-backdrop')).not.toHaveAttribute(
      'data-reveal',
      'opening',
    )

    cardHeight = 80
    bodyHeight = 54
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
    await waitFor(() => expect(animations).toHaveLength(openingCount + 2))
    const [surfaceClose, bodyClose] = animations.slice(openingCount)
    expect(surfaceClose.frames[0].height).toBe('80px')
    expect(bodyClose.frames[0].transform).toBe('translateY(0px)')
    expect(surfaceClose.frames.at(-1)?.height).toBe('68px')

    await waitFor(
      () => expect(calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1),
      { timeout: 600 },
    )
    expect(surfaceClose.playState).not.toBe('idle')
    expect(bodyClose.playState).not.toBe('idle')
  } finally {
    unmount()
    if (originalAnimate) Object.defineProperty(Element.prototype, 'animate', originalAnimate)
    else delete (Element.prototype as { animate?: unknown }).animate
    HTMLElement.prototype.getBoundingClientRect = originalRect
    if (originalFonts) Object.defineProperty(document, 'fonts', originalFonts)
    else delete (document as { fonts?: unknown }).fonts
    if (originalObserver) Object.defineProperty(globalThis, 'ResizeObserver', originalObserver)
    else delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
})

it('starts_an_already_shown_drawer_as_soon_as_measurement_resolves', async () => {
  const originalAnimate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
  const originalRect = HTMLElement.prototype.getBoundingClientRect
  const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts')
  let resolveFonts = () => {}
  const fontsReady = new Promise<void>((resolve) => {
    resolveFonts = resolve
  })
  class FakeAnimation {
    currentTime = 0
    playState = 'running'
    finished = new Promise<void>(() => {})
    play() {}
    pause() {}
    cancel() {
      this.playState = 'idle'
    }
  }
  const animations: FakeAnimation[] = []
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
    value: { ready: fontsReady },
  })

  const calls: { cmd: string; args?: Record<string, unknown> }[] = []
  mockIPC(
    (cmd, args) => {
      calls.push({ cmd, args: args as Record<string, unknown> | undefined })
      return null
    },
    { shouldMockEvents: true },
  )
  const { unmount } = render(<Overlay />)

  try {
    await waitFor(async () => {
      await emit('overlay:open', { ...payload, press: 1 })
      expect(screen.getByRole('option', { name: /Cardio study/ })).toBeInTheDocument()
    })
    await act(async () => {
      await emit('overlay:shown', 1)
    })
    expect(calls.some((call) => call.cmd === 'reveal_overlay')).toBe(false)
    await act(async () => resolveFonts())
    await waitFor(
      () => {
        expect(calls.some((call) => call.cmd === 'reveal_overlay' && call.args?.press === 1)).toBe(
          true,
        )
      },
      { timeout: 200 },
    )
    await waitFor(() => expect(animations).toHaveLength(2), { timeout: 200 })
    expect(animations.every((animation) => animation.playState === 'running')).toBe(true)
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
