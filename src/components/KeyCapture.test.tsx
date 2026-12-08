import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { I18nProvider } from '../i18n/provider'
import { KeyCapture } from './KeyCapture'

function capture(status: 'registered' | 'taken' | 'disabled' = 'registered') {
  const onCommit = vi.fn()
  render(
    <I18nProvider language="zh-Hans">
      <KeyCapture value="Ctrl+Alt+S" status={status} busy={false} onCommit={onCommit} />
    </I18nProvider>,
  )
  return onCommit
}

it('records_a_chord_by_pressing_it', () => {
  const onCommit = capture()

  fireEvent.click(screen.getByRole('button', { name: '录制' }))
  fireEvent.keyDown(screen.getByRole('button', { name: /按下新的组合键/ }), {
    key: 'k',
    ctrlKey: true,
    altKey: true,
  })

  expect(onCommit).toHaveBeenCalledWith('Ctrl+Alt+K')
})

it('cancels_with_escape_without_committing', () => {
  const onCommit = capture()

  fireEvent.click(screen.getByRole('button', { name: '录制' }))
  fireEvent.keyDown(screen.getByRole('button', { name: /按下新的组合键/ }), { key: 'Escape' })

  expect(onCommit).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: '录制' })).toBeInTheDocument()
})

it('ignores_a_bare_key_and_stays_in_recording', () => {
  const onCommit = capture()

  fireEvent.click(screen.getByRole('button', { name: '录制' }))
  fireEvent.keyDown(screen.getByRole('button', { name: /按下新的组合键/ }), { key: 'k' })

  expect(onCommit).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: /按下新的组合键/ })).toBeInTheDocument()
})

it('accepts_a_typed_accelerator_and_refuses_an_impossible_one', async () => {
  const user = userEvent.setup()
  const onCommit = capture()
  const field = screen.getByLabelText('快捷切换热键')

  await user.clear(field)
  await user.type(field, 'K')
  await user.click(screen.getByRole('button', { name: '保存' }))
  expect(onCommit).not.toHaveBeenCalled()
  expect(screen.getByRole('status')).toHaveTextContent('组合无效')

  await user.clear(field)
  await user.type(field, 'Ctrl+Alt+F2')
  await user.click(screen.getByRole('button', { name: '保存' }))
  expect(onCommit).toHaveBeenCalledWith('Ctrl+Alt+F2')
})

it('says_when_the_chord_is_taken_or_the_panel_is_off', () => {
  capture('taken')
  expect(screen.getByRole('status')).toHaveTextContent('已被其他程序占用')
})

it('says_when_the_panel_is_off', () => {
  capture('disabled')
  expect(screen.getByText(/已关闭/)).toBeInTheDocument()
})
