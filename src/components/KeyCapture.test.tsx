import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { I18nProvider } from '../i18n/provider'
import { KeyCapture } from './KeyCapture'

function capture() {
  const onRecord = vi.fn()
  const onReset = vi.fn()
  render(
    <I18nProvider language="zh-Hans">
      <KeyCapture accelerator="Ctrl+Shift+S" busy={false} onRecord={onRecord} onReset={onReset} />
    </I18nProvider>,
  )
  return { onRecord, onReset }
}

it('records_a_chord_by_pressing_it_on_the_chord_itself', () => {
  const { onRecord } = capture()

  fireEvent.click(screen.getByRole('button', { name: 'Ctrl+Shift+S' }))
  fireEvent.keyDown(screen.getByRole('button', { name: /请按下快捷键/ }), {
    key: 'k',
    ctrlKey: true,
    altKey: true,
  })

  expect(onRecord).toHaveBeenCalledWith('Ctrl+Alt+K')
})

it('cancels_with_escape_without_saving', () => {
  const { onRecord } = capture()

  fireEvent.click(screen.getByRole('button', { name: 'Ctrl+Shift+S' }))
  fireEvent.keyDown(screen.getByRole('button', { name: /请按下快捷键/ }), { key: 'Escape' })

  expect(onRecord).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: 'Ctrl+Shift+S' })).toBeInTheDocument()
})

it('ignores_a_press_that_could_not_be_a_shortcut_and_keeps_recording', () => {
  const { onRecord } = capture()

  fireEvent.click(screen.getByRole('button', { name: 'Ctrl+Shift+S' }))
  fireEvent.keyDown(screen.getByRole('button', { name: /请按下快捷键/ }), { key: 'k' })

  expect(onRecord).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: /请按下快捷键/ })).toBeInTheDocument()
})

it('resets_to_the_default_shortcut', async () => {
  const user = userEvent.setup()
  const { onReset } = capture()

  await user.click(screen.getByRole('button', { name: '恢复默认快捷键' }))

  expect(onReset).toHaveBeenCalledTimes(1)
})

it('accepts_a_typed_chord_through_the_manual_entry', async () => {
  const user = userEvent.setup()
  const { onRecord } = capture()

  await user.click(screen.getByRole('button', { name: '手动输入' }))
  const field = screen.getByRole('textbox', { name: '快捷切换热键' })
  await user.clear(field)
  await user.type(field, 'Ctrl+Alt+F2{Enter}')

  expect(onRecord).toHaveBeenCalledWith('Ctrl+Alt+F2')
})
