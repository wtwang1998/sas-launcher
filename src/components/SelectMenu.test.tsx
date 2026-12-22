import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { SelectMenu } from './SelectMenu'

const OPTIONS = [
  { value: '10', label: '10 条' },
  { value: '20', label: '20 条' },
  { value: '50', label: '50 条' },
]

function renderMenu(overrides: Partial<Parameters<typeof SelectMenu>[0]> = {}) {
  const onChange = vi.fn()
  const view = render(
    <SelectMenu
      ariaLabel="保留条数"
      value="20"
      options={OPTIONS}
      onChange={onChange}
      {...overrides}
    />,
  )
  return { onChange, ...view }
}

it('opens_a_listbox_and_reports_the_chosen_value', async () => {
  const user = userEvent.setup()
  const { onChange } = renderMenu()

  const trigger = screen.getByRole('combobox', { name: '保留条数' })
  expect(trigger).toHaveTextContent('20 条')
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()

  await user.click(trigger)

  const listbox = await screen.findByRole('listbox', { name: '保留条数' })
  expect(listbox).toHaveAttribute('id', trigger.getAttribute('aria-controls'))
  const options = within(listbox).getAllByRole('option')
  expect(options.map((option) => option.textContent)).toEqual(['10 条', '20 条', '50 条'])
  expect(options[1]).toHaveAttribute('aria-selected', 'true')
  expect(options[0]).toHaveAttribute('aria-selected', 'false')

  await user.click(options[2])
  expect(onChange).toHaveBeenCalledWith('50')
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
})

it('walks_the_options_with_the_keyboard_and_selects_with_enter', async () => {
  const user = userEvent.setup()
  const { onChange } = renderMenu()

  await user.tab()
  const trigger = screen.getByRole('combobox', { name: '保留条数' })
  expect(trigger).toHaveFocus()
  await user.keyboard('{ArrowDown}')

  const listbox = await screen.findByRole('listbox')
  const options = within(listbox).getAllByRole('option')
  expect(trigger).toHaveAttribute('aria-activedescendant', options[1].id)

  await user.keyboard('{ArrowDown}')
  expect(trigger).toHaveAttribute('aria-activedescendant', options[2].id)
  await user.keyboard('{Enter}')

  expect(onChange).toHaveBeenCalledWith('50')
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  expect(trigger).toHaveFocus()
})

it('jumps_to_the_ends_and_escape_closes_keeping_focus', async () => {
  const user = userEvent.setup()
  const { onChange } = renderMenu()
  const trigger = screen.getByRole('combobox', { name: '保留条数' })

  await user.click(trigger)
  const options = screen.getAllByRole('option')
  await user.keyboard('{End}')
  expect(trigger).toHaveAttribute('aria-activedescendant', options[2].id)
  await user.keyboard('{Home}')
  expect(trigger).toHaveAttribute('aria-activedescendant', options[0].id)
  await user.keyboard('{ArrowUp}')
  expect(trigger).toHaveAttribute('aria-activedescendant', options[0].id)

  await user.keyboard('{Escape}')
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  expect(trigger).toHaveFocus()
  expect(onChange).not.toHaveBeenCalled()
})

it('closes_when_clicking_outside_or_tabbing_away', async () => {
  const user = userEvent.setup()
  renderMenu()
  const trigger = screen.getByRole('combobox', { name: '保留条数' })

  await user.click(trigger)
  expect(await screen.findByRole('listbox')).toBeInTheDocument()
  await user.click(document.body)
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()

  await user.click(trigger)
  expect(await screen.findByRole('listbox')).toBeInTheDocument()
  await user.tab()
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
})

it('a_disabled_trigger_does_not_open', async () => {
  const user = userEvent.setup()
  renderMenu({ disabled: true })
  const trigger = screen.getByRole('combobox', { name: '保留条数' })
  expect(trigger).toBeDisabled()
  await user.click(trigger)
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
})

it('renders_the_menu_on_body_and_keeps_option_language_tags', async () => {
  const user = userEvent.setup()
  const { container } = renderMenu({
    options: [
      { value: 'zh-Hans', label: '简体中文', lang: 'zh-Hans' },
      { value: 'en', label: 'English', lang: 'en' },
    ],
    value: 'zh-Hans',
  })

  await user.click(screen.getByRole('combobox', { name: '保留条数' }))
  const listbox = await screen.findByRole('listbox')
  expect(container.contains(listbox)).toBe(false)
  expect(listbox.parentElement).toBe(document.body)
  expect(
    screen.getByRole('option', { name: '简体中文' }).querySelector('[lang="zh-Hans"]'),
  ).not.toBeNull()
})

it('uses_the_id_as_the_label_target_and_flips_up_near_the_bottom', async () => {
  const user = userEvent.setup()
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    x: 40,
    y: 728,
    top: 728,
    left: 40,
    bottom: 760,
    right: 140,
    width: 100,
    height: 32,
    toJSON: () => ({}),
  })
  try {
    render(
      <>
        <label htmlFor="preset-select">预设组合</label>
        <SelectMenu id="preset-select" value="20" options={OPTIONS} onChange={() => {}} />
      </>,
    )
    const trigger = screen.getByRole('combobox', { name: '预设组合' })
    await user.click(trigger)
    expect(await screen.findByRole('listbox')).toHaveAttribute('data-placement', 'up')
    expect(trigger).toHaveAttribute('id', 'preset-select')
  } finally {
    rect.mockRestore()
  }
})
