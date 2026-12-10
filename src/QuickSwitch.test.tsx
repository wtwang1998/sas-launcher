import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { I18nProvider } from './i18n/provider'
import { QuickSwitch, type OverlayEntry } from './QuickSwitch'
import { makeView } from './test/fixtures'
import { installBackend } from './test/harness'

const entries: OverlayEntry[] = [
  { id: 'b', name: '临床数据清洗', startedAt: 2_000 },
  { id: 'a', name: '心血管分析', startedAt: 1_000 },
]

const NOW = 92_000

function panel(list: readonly OverlayEntry[] = entries) {
  const backend = installBackend(makeView())
  const view = render(
    <I18nProvider language="zh-Hans">
      <QuickSwitch entries={list} now={NOW} />
    </I18nProvider>,
  )
  return { backend, ...view }
}

it('lists_the_running_sessions_newest_first', () => {
  panel()

  const options = screen.getAllByRole('option')
  expect(options).toHaveLength(2)
  expect(options[0]).toHaveTextContent('临床数据清洗')
  expect(options[1]).toHaveTextContent('心血管分析')
  // The panel says how long each one has run, compact enough to fit the row.
  expect(options[0]).toHaveTextContent('1m')
})

it('shows_only_the_project_and_its_age', () => {
  const { container } = panel()
  const row = container.querySelector('.quick-switch-row')

  // The encoding is in the SAS window title and the error count is the diagnostics
  // page's job: repeating them here competes with the one thing this list is for.
  expect(row).toHaveTextContent('临床数据清洗')
  expect(row).toHaveTextContent('1m')
  expect(row).not.toHaveTextContent('UTF-8')
  expect(row?.querySelector('.quick-switch-error')).toBeNull()
})

it('filters_by_a_syllable_query', async () => {
  const user = userEvent.setup()
  panel()

  await user.type(screen.getByRole('combobox'), 'xinxg')

  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1))
  expect(screen.getByRole('option')).toHaveTextContent('心血管分析')
})

it('opens the selected session and closes the panel', async () => {
  const user = userEvent.setup()
  const { backend } = panel()

  await user.type(screen.getByRole('combobox'), '{Enter}')

  expect(backend.calls.filter((call) => call.cmd === 'focus_session')).toEqual([
    { cmd: 'focus_session', args: { id: 'b' } },
  ])
  expect(backend.calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1)
})

it('closes_when_the_click_lands_outside_the_card', async () => {
  const user = userEvent.setup()
  const { backend, container } = panel()

  // The shadow needs a transparent band around the card; a click there must close
  // the panel like a click anywhere outside a floating panel would.
  const backdrop = container.querySelector('.quick-switch-backdrop')
  expect(backdrop).not.toBeNull()
  await user.click(backdrop as Element)

  expect(backend.calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1)
  expect(backend.calls.filter((call) => call.cmd === 'focus_session')).toHaveLength(0)
})

it('closes_on_escape', async () => {
  const user = userEvent.setup()
  const { backend } = panel()

  await user.type(screen.getByRole('combobox'), '{Escape}')

  expect(backend.calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1)
  expect(backend.calls.filter((call) => call.cmd === 'focus_session')).toHaveLength(0)
})

it('moves_the_selection_with_the_arrow_keys', async () => {
  const user = userEvent.setup()
  const { backend } = panel()

  await user.type(screen.getByRole('combobox'), '{ArrowDown}{Enter}')

  expect(backend.calls.filter((call) => call.cmd === 'focus_session')).toEqual([
    { cmd: 'focus_session', args: { id: 'a' } },
  ])
})

it('treats_a_digit_as_part_of_the_query', async () => {
  const user = userEvent.setup()
  // Seven rows, so `7` addresses one of them; one name contains a 7. Project
  // names carry digits (`05 项目 A`, `V7`, `CD20`), so a digit has to filter:
  // a press that jumps instead lands on the wrong window, not on no window.
  const many: OverlayEntry[] = Array.from({ length: 7 }, (_, index) => ({
    id: `s${index}`,
    name: index === 5 ? 'V7 项目' : index === 0 ? 'CD20 检测试剂盒' : `项目 ${index}`,
    startedAt: 1_000 + index,
  }))
  const { backend } = panel(many)

  await user.type(screen.getByRole('combobox'), '7')

  expect(backend.calls.filter((call) => call.cmd === 'focus_session')).toHaveLength(0)
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1))
  expect(screen.getByRole('option')).toHaveTextContent('V7 项目')
})

it('says_so_when_nothing_is_running', () => {
  panel([])

  expect(screen.getByText('没有正在运行的 SAS 项目。')).toBeInTheDocument()
})

it('keeps_the_selection_valid_when_the_list_shrinks', async () => {
  const user = userEvent.setup()
  const { backend, rerender } = panel()

  await user.type(screen.getByRole('combobox'), '{ArrowDown}')
  rerender(
    <I18nProvider language="zh-Hans">
      <QuickSwitch entries={entries.slice(0, 1)} now={NOW} />
    </I18nProvider>,
  )
  await user.type(screen.getByRole('combobox'), '{Enter}')

  // The second row is gone, so the selection has to fall back to a row that exists.
  expect(backend.calls.filter((call) => call.cmd === 'focus_session')).toEqual([
    { cmd: 'focus_session', args: { id: 'b' } },
  ])
})

it('marks_the_characters_the_query_reached', async () => {
  const user = userEvent.setup()
  const { container } = panel()

  await user.type(screen.getByRole('combobox'), 'xxg')

  await waitFor(() => expect(container.querySelector('mark')).not.toBeNull())
  expect(container.querySelector('mark')).toHaveTextContent('血管')
})
it('announces_which_row_the_field_points_at', async () => {
  const user = userEvent.setup()
  panel()

  const field = screen.getByRole('combobox')
  const options = screen.getAllByRole('option')
  // The listbox is named, the field points at the row Enter would open, and that row
  // says it is the selected one: focus never leaves the field, so this pair is all a
  // screen reader has to follow the highlight.
  expect(screen.getByRole('listbox')).toBeInTheDocument()
  expect(field).toHaveAttribute('aria-activedescendant', options[0].id)
  expect(options[0]).toHaveAttribute('aria-selected', 'true')

  await user.keyboard('{ArrowDown}')

  expect(field).toHaveAttribute('aria-activedescendant', options[1].id)
  expect(options[1]).toHaveAttribute('aria-selected', 'true')
  expect(options[0]).toHaveAttribute('aria-selected', 'false')
})

it('clears_the_query_and_keeps_the_caret_in_the_field', async () => {
  const user = userEvent.setup()
  panel()

  const field = screen.getByRole('combobox')
  await user.type(field, 'xxg')
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1))

  await user.click(screen.getByRole('button', { name: '清除' }))

  expect(field).toHaveValue('')
  expect(field).toHaveFocus()
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(2))
})
