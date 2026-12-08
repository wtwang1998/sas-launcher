import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { I18nProvider } from '../i18n/provider'
import { makeSession } from '../test/fixtures'
import { SessionRow } from './SessionRow'

function renderRow(session = makeSession({ id: 's1' })) {
  const onFocus = vi.fn()
  render(
    <I18nProvider language="zh-Hans">
      <SessionRow
        session={session}
        expanded={false}
        log={undefined}
        requested={null}
        onToggle={() => {}}
        onOpenLog={() => {}}
        onOpenSasuser={() => {}}
        onShowLog={() => {}}
        onFocus={onFocus}
      />
    </I18nProvider>,
  )
  return onFocus
}

it('offers_the_window_button_only_while_the_session_runs', () => {
  renderRow()

  expect(screen.getByRole('button', { name: '切到窗口' })).toBeInTheDocument()
})

it('hides_the_window_button_once_the_session_exits', () => {
  renderRow(makeSession({ id: 's2', status: 'exited', exitCode: 0 }))

  // An exited session still owns no window, so offering the jump would lie.
  expect(screen.queryByRole('button', { name: '切到窗口' })).toBeNull()
})

it('asks_for_the_window_of_this_session', () => {
  const onFocus = renderRow()

  fireEvent.click(screen.getByRole('button', { name: '切到窗口' }))

  expect(onFocus).toHaveBeenCalledTimes(1)
})
