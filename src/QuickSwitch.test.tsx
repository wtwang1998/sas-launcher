import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { I18nProvider } from './i18n/provider'
import { QuickSwitch, type OverlayEntry } from './QuickSwitch'
import { makeView } from './test/fixtures'
import { installBackend } from './test/harness'

const entries: OverlayEntry[] = [
  { id: 'b', name: '临床数据清洗', encoding: 'UTF-8', startedAt: 2_000, errors: 0 },
  { id: 'a', name: '心血管分析', encoding: 'GBK', startedAt: 1_000, errors: 2 },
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

  const options = screen.getAllByRole('button')
  expect(options).toHaveLength(2)
  expect(options[0]).toHaveTextContent('临床数据清洗')
  expect(options[1]).toHaveTextContent('心血管分析')
  // The panel says how long each one has run, compact enough to fit the row.
  expect(options[0]).toHaveTextContent('1m')
})

it('filters_by_a_syllable_query', async () => {
  const user = userEvent.setup()
  panel()

  await user.type(screen.getByRole('textbox'), 'xinxg')

  await waitFor(() => expect(screen.getAllByRole('button')).toHaveLength(1))
  expect(screen.getByRole('button')).toHaveTextContent('心血管分析')
})

it('opens the selected session and closes the panel', async () => {
  const user = userEvent.setup()
  const { backend } = panel()

  await user.type(screen.getByRole('textbox'), '{Enter}')

  expect(backend.calls.filter((call) => call.cmd === 'focus_session')).toEqual([
    { cmd: 'focus_session', args: { id: 'b' } },
  ])
  expect(backend.calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1)
})

it('closes_on_escape', async () => {
  const user = userEvent.setup()
  const { backend } = panel()

  await user.type(screen.getByRole('textbox'), '{Escape}')

  expect(backend.calls.filter((call) => call.cmd === 'hide_overlay')).toHaveLength(1)
  expect(backend.calls.filter((call) => call.cmd === 'focus_session')).toHaveLength(0)
})

it('moves_the_selection_with_the_arrow_keys', async () => {
  const user = userEvent.setup()
  const { backend } = panel()

  await user.type(screen.getByRole('textbox'), '{ArrowDown}{Enter}')

  expect(backend.calls.filter((call) => call.cmd === 'focus_session')).toEqual([
    { cmd: 'focus_session', args: { id: 'a' } },
  ])
})

it('selects_the_nth_session_with_its_digit', async () => {
  const user = userEvent.setup()
  const { backend } = panel()

  await user.type(screen.getByRole('textbox'), '2')

  expect(backend.calls.filter((call) => call.cmd === 'focus_session')).toEqual([
    { cmd: 'focus_session', args: { id: 'a' } },
  ])
})

it('ignores_a_digit_beyond_the_list', async () => {
  const user = userEvent.setup()
  const { backend } = panel()

  await user.type(screen.getByRole('textbox'), '5')

  expect(backend.calls.filter((call) => call.cmd === 'focus_session')).toHaveLength(0)
})

it('says_so_when_nothing_is_running', () => {
  panel([])

  expect(screen.getByText('没有正在运行的 SAS 项目。')).toBeInTheDocument()
})

it('keeps_the_selection_valid_when_the_list_shrinks', async () => {
  const user = userEvent.setup()
  const { backend, rerender } = panel()

  await user.type(screen.getByRole('textbox'), '{ArrowDown}')
  rerender(
    <I18nProvider language="zh-Hans">
      <QuickSwitch entries={entries.slice(0, 1)} now={NOW} />
    </I18nProvider>,
  )
  await user.type(screen.getByRole('textbox'), '{Enter}')

  // The second row is gone, so the selection has to fall back to a row that exists.
  expect(backend.calls.filter((call) => call.cmd === 'focus_session')).toEqual([
    { cmd: 'focus_session', args: { id: 'b' } },
  ])
})

it('marks_the_characters_the_query_reached', async () => {
  const user = userEvent.setup()
  const { container } = panel()

  await user.type(screen.getByRole('textbox'), 'xxg')

  await waitFor(() => expect(container.querySelector('mark')).not.toBeNull())
  expect(container.querySelector('mark')).toHaveTextContent('血管')
})
