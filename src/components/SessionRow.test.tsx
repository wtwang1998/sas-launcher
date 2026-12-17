import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { I18nProvider } from '../i18n/provider'
import { makeSession } from '../test/fixtures'
import { SessionRow } from './SessionRow'

function renderRow(session = makeSession({ id: 's1' }), { expanded = false } = {}) {
  const onFocus = vi.fn()
  render(
    <I18nProvider language="zh-Hans">
      <SessionRow
        session={session}
        expanded={expanded}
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

it('shows_only_the_running_chip_once_a_session_has_started', () => {
  renderRow(makeSession({ id: 's3', status: 'running', stage: 'started' }))

  expect(screen.getByText('运行中')).toBeInTheDocument()
  expect(screen.queryByText('启动中')).toBeNull()
  expect(screen.queryByText(/阶段/)).toBeNull()
  expect(screen.queryByText(/退出码/)).toBeNull()
})

it('shows_starting_while_the_launch_has_not_reached_started', () => {
  renderRow(makeSession({ id: 's4', status: 'running', stage: 'spawn', exitCode: null }))

  expect(screen.getByText('启动中')).toBeInTheDocument()
  expect(screen.queryByText('运行中')).toBeNull()
  expect(screen.queryByText(/阶段/)).toBeNull()
})

it('shows_a_normal_exit_without_reporting_exit_code_zero', () => {
  renderRow(makeSession({ id: 's5', status: 'exited', stage: 'started', exitCode: 0 }))

  expect(screen.getByText('正常退出')).toBeInTheDocument()
  expect(screen.queryByText(/退出码/)).toBeNull()
  expect(screen.queryByText(/阶段/)).toBeNull()
})

it('shows_an_abnormal_exit_beside_its_numeric_exit_code', () => {
  renderRow(makeSession({ id: 's6', status: 'exited', stage: 'started', exitCode: 1 }))

  expect(screen.getByText('异常退出')).toBeInTheDocument()
  expect(screen.getByText('退出码 1')).toBeInTheDocument()
})

it('labels_an_unobserved_exit_code_and_explains_it_on_hover', () => {
  renderRow(makeSession({ id: 's7', status: 'exited', stage: 'started', exitCode: null }))

  const chip = screen.getByText('退出码未知')
  expect(chip).toBeInTheDocument()
  expect(chip).toHaveAttribute('title', '启动器在进程结束时未能读取退出码，例如中途重启过。')
  expect(screen.queryByText(/未记录/)).toBeNull()
  expect(screen.queryByText(/阶段/)).toBeNull()
})

it('labels_a_launch_that_never_reached_started_as_failed', () => {
  renderRow(makeSession({ id: 's8', status: 'exited', stage: 'cfg', exitCode: null }))

  expect(screen.getByText('启动失败')).toBeInTheDocument()
  expect(screen.queryByText(/阶段|失败步骤|启动失败：/)).toBeNull()
})

it('lists_the_failed_step_with_the_expanded_detail', () => {
  renderRow(
    makeSession({
      id: 's9',
      status: 'exited',
      stage: 'cfg',
      exitCode: null,
      failure: { code: 'configurationFileMissing' },
    }),
    { expanded: true },
  )

  expect(screen.getByText('启动失败')).toBeInTheDocument()
  expect(screen.getByText('失败步骤：读取配置')).toBeInTheDocument()
  expect(screen.getByText(/启动配置文件不可用/)).toBeInTheDocument()
})

it.each([
  ['setup', '设置会话'],
  ['cleanupPending', '等待回收'],
  ['unknown', '状态未知'],
] as const)('shows_only_the_%s_chip_for_a_special_status', (status, label) => {
  renderRow(makeSession({ id: `s-${status}`, status, stage: 'started', exitCode: 0 }))

  const chip = screen.getByText(label)
  expect(chip).toBeInTheDocument()
  expect(chip).not.toHaveAttribute('title')
  expect(screen.queryByText(/退出码|阶段|正常退出|异常退出/)).toBeNull()
})

it('keeps_a_nonzero_exit_code_as_plain_detail_for_a_setup_session', () => {
  renderRow(makeSession({ id: 's-setup-3', status: 'setup', stage: 'started', exitCode: 3 }))

  expect(screen.getByText('设置会话')).toBeInTheDocument()
  expect(screen.getByText('退出码 3')).toBeInTheDocument()
})

it('does_not_append_a_progress_stage_to_an_unknown_session', () => {
  renderRow(makeSession({ id: 's-unknown', status: 'unknown', stage: 'spawn', exitCode: null }))

  expect(screen.getByText('状态未知')).toBeInTheDocument()
  expect(screen.queryByText(/阶段/)).toBeNull()
})
