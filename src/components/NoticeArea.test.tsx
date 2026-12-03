import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { NoticeArea } from './NoticeArea'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('renders_nothing_while_there_is_no_notice', () => {
  const { container } = render(<NoticeArea open={false}>一条提示</NoticeArea>)

  expect(container).toBeEmptyDOMElement()
})

it('keeps_the_last_notice_while_it_collapses', () => {
  const { container, rerender } = render(<NoticeArea open>一条提示</NoticeArea>)
  expect(screen.getByText('一条提示')).toBeInTheDocument()

  rerender(<NoticeArea open={false}>一条提示</NoticeArea>)

  // While collapsed the content is still there, it is simply out of reach.
  const slot = container.querySelector('.notice-slot')
  expect(slot).toHaveAttribute('data-state', 'closing')
  expect(slot).toHaveAttribute('aria-hidden', 'true')
  expect(slot).toHaveAttribute('inert')
  expect(screen.getByText('一条提示')).toBeInTheDocument()

  if (slot) fireEvent.transitionEnd(slot)

  expect(container).toBeEmptyDOMElement()
})

it('a_new_notice_during_the_exit_replaces_the_old_one', async () => {
  const { container, rerender } = render(<NoticeArea open>旧的提示</NoticeArea>)
  rerender(<NoticeArea open={false}>旧的提示</NoticeArea>)
  expect(container.querySelector('.notice-slot')).toHaveAttribute('inert')

  rerender(<NoticeArea open>新的提示</NoticeArea>)

  const slot = container.querySelector('.notice-slot')
  expect(slot).not.toHaveAttribute('inert')
  await waitFor(() => expect(slot).toHaveAttribute('data-state', 'open'))
  expect(screen.getByText('新的提示')).toBeInTheDocument()
  expect(screen.queryByText('旧的提示')).not.toBeInTheDocument()
})

it('drops_the_notice_at_once_when_motion_is_reduced', () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: () => {},
    removeEventListener: () => {},
  }))

  const { container, rerender } = render(<NoticeArea open>一条提示</NoticeArea>)
  rerender(<NoticeArea open={false}>一条提示</NoticeArea>)

  expect(container).toBeEmptyDOMElement()
})
