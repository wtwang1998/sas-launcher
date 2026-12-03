import { render } from '@testing-library/react'
import { expect, it } from 'vitest'
import { AppMark } from './AppMark'

it('draws_three_stacked_panes_and_only_the_front_one_carries_the_brand_fill', () => {
  const { container } = render(<AppMark />)

  const panes = [...container.querySelectorAll('rect[fill^="var(--mark-"]')]
  expect(panes).toHaveLength(3)
  expect(panes.map((pane) => pane.getAttribute('fill'))).toEqual([
    'var(--mark-back)',
    'var(--mark-back)',
    'var(--mark-front)',
  ])
  expect(panes.map((pane) => [pane.getAttribute('x'), pane.getAttribute('y')])).toEqual([
    ['36', '20'],
    ['21', '35'],
    ['6', '50'],
  ])
  for (const pane of panes) {
    expect(pane).toHaveAttribute('width', '60')
    expect(pane).toHaveAttribute('height', '46')
    expect(pane).toHaveAttribute('rx', '8.5')
  }
  expect(container.querySelector('svg')).toHaveAttribute('width', '30')
})

it('gives_a_mounted_pair_their_own_mask', () => {
  const { container } = render(
    <>
      <AppMark />
      <AppMark />
    </>,
  )

  const masks = [...container.querySelectorAll('mask')]
  expect(masks).toHaveLength(2)
  const ids = masks.map((mask) => mask.id)
  // A literal id would appear twice in the document, so the second mark would
  // render the first one's gap.
  expect(new Set(ids).size).toBe(2)
  expect(ids.join(' ')).not.toContain(':')
  const refs = [...container.querySelectorAll('g[mask]')].map((pane) => pane.getAttribute('mask'))
  expect(refs).toEqual(ids.map((id) => `url(#${id})`))
  expect(masks[0]?.closest('svg')).not.toBe(masks[1]?.closest('svg'))
})

it('stays_decorative_and_takes_its_size_from_the_caller', () => {
  const { container } = render(<AppMark size={34} className="about-mark" />)

  const svg = container.querySelector('svg')
  expect(svg).toHaveAttribute('aria-hidden', 'true')
  expect(svg).toHaveAttribute('viewBox', '0 0 100 100')
  expect(svg).toHaveAttribute('width', '34')
  expect(svg).toHaveAttribute('height', '34')
  expect(svg).toHaveClass('app-mark', 'about-mark')
})
