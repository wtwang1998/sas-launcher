import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { expect, it, vi } from 'vitest'
import { Collapsible } from './Collapsible'

function Host({ initial = false, id }: { initial?: boolean; id?: string }) {
  const [open, setOpen] = useState(initial)
  return (
    <>
      <button type="button" onClick={() => setOpen((value) => !value)}>
        toggle
      </button>
      <Collapsible open={open} id={id} contentClassName="host-body">
        {open && <p>面板内容</p>}
      </Collapsible>
      <span>页尾</span>
    </>
  )
}

function panel() {
  return document.querySelector('.collapsible')
}

function toggle() {
  return screen.getByRole('button', { name: 'toggle' })
}

it('a_closed_panel_renders_nothing', () => {
  render(<Host />)

  expect(screen.queryByText('面板内容')).not.toBeInTheDocument()
  expect(panel()).toBeNull()
})

it('opening_mounts_the_children_and_the_panel_is_not_hidden', () => {
  render(<Host id="panel-1" />)

  fireEvent.click(toggle())

  expect(screen.getByText('面板内容')).toBeInTheDocument()
  const wrapper = panel()
  expect(wrapper).toHaveAttribute('id', 'panel-1')
  expect(wrapper).toHaveAttribute('data-state', 'opening')
  expect(wrapper).not.toHaveAttribute('inert')
  expect(wrapper).not.toHaveAttribute('aria-hidden')
  expect(wrapper?.querySelector('.host-body')).not.toBeNull()
})

it('closing_keeps_the_last_children_until_the_transition_ends', () => {
  render(<Host />)

  fireEvent.click(toggle())
  fireEvent.click(toggle())

  const wrapper = panel()
  expect(wrapper).not.toBeNull()
  expect(wrapper).toHaveAttribute('data-state', 'closing')
  expect(wrapper).toHaveAttribute('inert')
  expect(wrapper).toHaveAttribute('aria-hidden', 'true')
  // The parent no longer renders children, so the kept copy is the pre-collapse one.
  expect(screen.getByText('面板内容')).toBeInTheDocument()

  fireEvent.transitionEnd(wrapper!)

  expect(screen.queryByText('面板内容')).not.toBeInTheDocument()
})

it('a_transition_end_from_a_descendant_is_ignored', () => {
  render(<Host />)

  fireEvent.click(toggle())
  fireEvent.click(toggle())
  fireEvent.transitionEnd(screen.getByText('面板内容'))

  expect(screen.getByText('面板内容')).toBeInTheDocument()
})

it('reopening_during_the_exit_cancels_the_removal', () => {
  vi.useFakeTimers()
  try {
    render(<Host />)

    fireEvent.click(toggle())
    fireEvent.click(toggle())
    expect(panel()).toHaveAttribute('data-state', 'closing')

    fireEvent.click(toggle())
    act(() => {
      vi.advanceTimersByTime(1_000)
    })

    expect(screen.getByText('面板内容')).toBeInTheDocument()
    expect(panel()).not.toHaveAttribute('inert')
  } finally {
    vi.useRealTimers()
  }
})

it('a_lost_transition_event_still_removes_the_panel', () => {
  vi.useFakeTimers()
  try {
    render(<Host />)

    fireEvent.click(toggle())
    fireEvent.click(toggle())
    act(() => {
      vi.advanceTimersByTime(1_000)
    })

    expect(screen.queryByText('面板内容')).not.toBeInTheDocument()
    expect(panel()).toBeNull()
  } finally {
    vi.useRealTimers()
  }
})

it('reduced_motion_unmounts_without_waiting_for_a_transition', () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    media: '',
    addEventListener() {},
    removeEventListener() {},
  }))
  try {
    render(<Host />)

    fireEvent.click(toggle())
    expect(screen.getByText('面板内容')).toBeInTheDocument()

    fireEvent.click(toggle())

    expect(screen.queryByText('面板内容')).not.toBeInTheDocument()
    expect(panel()).toBeNull()
  } finally {
    vi.unstubAllGlobals()
  }
})
