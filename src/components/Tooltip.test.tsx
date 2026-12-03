import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { Tooltip } from './Tooltip'

/**
 * why: jsdom 没有布局：`getBoundingClientRect` 全是 0，量不到像素。所以这里只锁
 * 「看得见什么」——气泡何时出现、出现在哪棵树、读屏拿到什么；落点算术在
 * `src/lib/tooltip.test.ts` 用手算数字锁。
 */

it('the_help_button_names_itself_and_points_at_its_bubble', async () => {
  const user = userEvent.setup()
  render(<Tooltip label="帮助" title="启动文件路径" text="打开后脚本里可以读到路径" />)

  const button = screen.getByRole('button', { name: '帮助' })
  const describedBy = button.getAttribute('aria-describedby')
  expect(describedBy).toBeTruthy()
  // 气泡还没渲染时不占任何位置，也不在文档里。
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

  await user.hover(button)
  const bubble = await screen.findByRole('tooltip')
  expect(bubble).toHaveAttribute('id', describedBy)
  expect(bubble).toHaveTextContent('启动文件路径')
  expect(bubble).toHaveTextContent('打开后脚本里可以读到路径')
})

it('leaving_takes_the_bubble_away', async () => {
  const user = userEvent.setup()
  render(<Tooltip label="帮助" title="标题" text="正文" />)

  await user.hover(screen.getByRole('button', { name: '帮助' }))
  expect(await screen.findByRole('tooltip')).toBeInTheDocument()

  await user.unhover(screen.getByRole('button', { name: '帮助' }))
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})

it('keyboard_focus_opens_it_as_well', async () => {
  const user = userEvent.setup()
  render(<Tooltip label="帮助" title="标题" text="正文" />)

  await user.tab()
  expect(await screen.findByRole('tooltip')).toBeInTheDocument()

  await user.tab()
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})

it('the_bubble_is_rendered_outside_the_field_that_owns_it', async () => {
  const user = userEvent.setup()
  const { container } = render(<Tooltip label="帮助" title="标题" text="正文" />)

  await user.hover(screen.getByRole('button', { name: '帮助' }))
  const bubble = await screen.findByRole('tooltip')
  // 挂在 body 上，才不会被卡片的 overflow: hidden 裁掉。
  expect(container.contains(bubble)).toBe(false)
  expect(bubble.parentElement).toBe(document.body)
})

it('wrapping_a_control_adds_no_second_tab_stop', async () => {
  const user = userEvent.setup()
  const { container } = render(
    <Tooltip title="松石青">
      <input type="radio" aria-label="松石青" readOnly />
    </Tooltip>,
  )

  const wrapper = container.querySelector('.tooltip')
  expect(wrapper).not.toBeNull()
  expect(within(wrapper as HTMLElement).queryByRole('button')).not.toBeInTheDocument()

  const radio = screen.getByRole('radio', { name: '松石青' })
  await user.hover(radio)
  expect(await screen.findByRole('tooltip')).toHaveTextContent('松石青')
})

it('a_title_without_a_description_is_one_line', async () => {
  const user = userEvent.setup()
  render(<Tooltip label="帮助" title="松石青" />)

  await user.hover(screen.getByRole('button', { name: '帮助' }))
  const bubble = await screen.findByRole('tooltip')
  expect(bubble).toHaveTextContent('松石青')
  expect(bubble.querySelectorAll('.tooltip-text')).toHaveLength(0)
})

it('scrolling_dismisses_it_so_it_never_floats_away_from_its_field', async () => {
  const user = userEvent.setup()
  render(<Tooltip label="帮助" title="标题" text="正文" />)

  await user.hover(screen.getByRole('button', { name: '帮助' }))
  expect(await screen.findByRole('tooltip')).toBeInTheDocument()

  act(() => {
    window.dispatchEvent(new Event('scroll'))
  })
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})
