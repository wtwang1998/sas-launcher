import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { PresenceRow } from './PresenceRow'

it('renders_the_tag_the_list_needs', () => {
  const { unmount } = render(
    <ul>
      <PresenceRow as="li" state="stable">
        <span>会话</span>
      </PresenceRow>
    </ul>,
  )

  const item = screen.getByRole('listitem')
  expect(item.tagName).toBe('LI')
  expect(item).toHaveAttribute('data-state', 'stable')

  unmount()
  render(
    <PresenceRow state="enter">
      <span>项目</span>
    </PresenceRow>,
  )
  expect(screen.getByText('项目').parentElement?.parentElement?.tagName).toBe('DIV')
})

it('shuts_a_leaving_row_to_pointer_and_screen_reader_but_keeps_it_painted', () => {
  render(
    <PresenceRow state="exit">
      <button type="button">删除</button>
    </PresenceRow>,
  )

  const slot = screen.getByText('删除').closest('.row-slot')
  expect(slot).toHaveAttribute('data-state', 'exit')
  expect(slot).toHaveAttribute('inert')
  expect(slot).toHaveAttribute('aria-hidden', 'true')
})
