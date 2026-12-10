import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { I18nProvider } from '../i18n/provider'
import { KeyCapture } from './KeyCapture'

function capture() {
  const onRecord = vi.fn()
  const onReset = vi.fn()
  const view = render(
    <I18nProvider language="zh-Hans">
      <KeyCapture accelerator="Ctrl+Shift+S" busy={false} onRecord={onRecord} onReset={onReset} />
    </I18nProvider>,
  )
  return { onRecord, onReset, ...view }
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

it('arms_the_reset_before_it_restores_the_default', async () => {
  const user = userEvent.setup()
  const { onReset } = capture()

  // The arrow sits between the chord and the pencil, so one press only arms it.
  await user.click(screen.getByRole('button', { name: '恢复默认快捷键' }))
  expect(onReset).not.toHaveBeenCalled()

  await user.click(screen.getByRole('button', { name: '再按一次恢复默认' }))
  expect(onReset).toHaveBeenCalledTimes(1)
})

it('turns_the_same_slot_into_a_field_when_the_pencil_is_pressed', async () => {
  const user = userEvent.setup()
  const { container } = capture()

  await user.click(screen.getByRole('button', { name: '手动输入' }))

  // One line, not two: the field replaces the keycap where it stood.
  expect(container.querySelectorAll('.hotkey-line')).toHaveLength(1)
  expect(screen.getByRole('textbox', { name: '快捷切换热键' })).toHaveValue('Ctrl+Shift+S')
  expect(screen.queryByRole('button', { name: 'Ctrl+Shift+S' })).toBeNull()
})

it('saves_a_typed_chord_with_enter', async () => {
  const user = userEvent.setup()
  const { onRecord } = capture()

  await user.click(screen.getByRole('button', { name: '手动输入' }))
  const field = screen.getByRole('textbox', { name: '快捷切换热键' })
  await user.clear(field)
  await user.type(field, 'Ctrl+Alt+F2{Enter}')

  expect(onRecord).toHaveBeenCalledWith('Ctrl+Alt+F2')
})

it('leaves_a_typed_chord_alone_on_escape', async () => {
  const user = userEvent.setup()
  const { onRecord } = capture()

  await user.click(screen.getByRole('button', { name: '手动输入' }))
  const field = screen.getByRole('textbox', { name: '快捷切换热键' })
  await user.clear(field)
  await user.type(field, 'Ctrl+Alt+F2{Escape}')

  expect(onRecord).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: 'Ctrl+Shift+S' })).toBeInTheDocument()
})

it('discards_a_typed_chord_when_the_field_loses_focus', async () => {
  const user = userEvent.setup()
  const { onRecord } = capture()

  await user.click(screen.getByRole('button', { name: '手动输入' }))
  const field = screen.getByRole('textbox', { name: '快捷切换热键' })
  await user.clear(field)
  await user.type(field, 'Ctrl+Alt+F2')
  fireEvent.blur(field)

  expect(onRecord).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: 'Ctrl+Shift+S' })).toBeInTheDocument()
})

it('keeps_the_pencil_out_of_reach_while_recording', () => {
  capture()

  fireEvent.click(screen.getByRole('button', { name: 'Ctrl+Shift+S' }))

  expect(screen.getByRole('button', { name: '手动输入' })).toBeDisabled()
})
