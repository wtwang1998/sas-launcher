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

it('hides_the_stage_once_a_running_session_has_started', () => {
  renderRow(makeSession({ id: 's3', status: 'running', stage: 'started' }))

  expect(screen.getByText('运行中')).toBeInTheDocument()
  expect(screen.queryByText('已启动')).toBeNull()
  expect(screen.queryByText(/阶段/)).toBeNull()
})

it('hides_the_started_stage_after_the_process_exits', () => {
  renderRow(makeSession({ id: 's4', status: 'exited', stage: 'started', exitCode: 0 }))

  expect(screen.getByText('已退出')).toBeInTheDocument()
  expect(screen.getByText('退出码 0')).toBeInTheDocument()
  expect(screen.queryByText(/已启动/)).toBeNull()
})

it.each(['setup', 'cleanupPending', 'unknown'] as const)(
  'hides_the_started_stage_for_%s_sessions',
  (status) => {
    renderRow(makeSession({ id: `s-${status}`, status, stage: 'started' }))

    expect(screen.queryByText(/已启动/)).toBeNull()
  },
)

it('shows_the_launch_failure_stage_on_an_exited_launch', () => {
  renderRow(makeSession({ id: 's5', status: 'exited', stage: 'spawn', exitCode: null }))

  expect(screen.getByText('已退出')).toBeInTheDocument()
  expect(screen.getByText('启动失败：创建进程')).toBeInTheDocument()
})

it('keeps_the_in_flight_stage_while_the_launch_is_still_running', () => {
  renderRow(makeSession({ id: 's6', status: 'running', stage: 'spawn', exitCode: null }))

  expect(screen.getByText('运行中')).toBeInTheDocument()
  expect(screen.getByText('阶段：创建进程')).toBeInTheDocument()
})
