import { expect, it } from 'vitest'
import { acceleratorFrom, isValidAccelerator, keyLabel } from './hotkey'

function press(init: KeyboardEventInit): KeyboardEvent {
  return new KeyboardEvent('keydown', init)
}

it('builds_the_accelerator_from_a_real_keypress', () => {
  expect(acceleratorFrom(press({ key: 'k', code: 'KeyK', ctrlKey: true, altKey: true }))).toBe(
    'Ctrl+Alt+K',
  )
  expect(acceleratorFrom(press({ key: 'F5', code: 'F5', ctrlKey: true, shiftKey: true }))).toBe(
    'Ctrl+Shift+F5',
  )
  // The order of the modifiers is fixed, whatever order they were held in.
  expect(acceleratorFrom(press({ key: '1', code: 'Digit1', altKey: true, ctrlKey: true }))).toBe(
    'Ctrl+Alt+1',
  )
})

it('refuses_a_press_that_could_not_be_a_global_shortcut', () => {
  // Modifiers alone, a bare key, and the keys the panel already owns.
  expect(acceleratorFrom(press({ key: 'Control', ctrlKey: true }))).toBeNull()
  expect(acceleratorFrom(press({ key: 'k', code: 'KeyK' }))).toBeNull()
  expect(acceleratorFrom(press({ key: 'Escape', code: 'Escape', ctrlKey: true }))).toBeNull()
  expect(acceleratorFrom(press({ key: 'Enter', code: 'Enter', ctrlKey: true }))).toBeNull()
  expect(acceleratorFrom(press({ key: 'Tab', code: 'Tab', ctrlKey: true }))).toBeNull()
  expect(acceleratorFrom(press({ key: ' ', code: 'Space', ctrlKey: true }))).toBeNull()
  expect(
    acceleratorFrom(press({ key: 'k', code: 'KeyK', metaKey: true, ctrlKey: true })),
  ).toBeNull()
})

it('validates_a_typed_accelerator_the_same_way_the_backend_does', () => {
  expect(isValidAccelerator('Ctrl+Alt+K')).toBe(true)
  expect(isValidAccelerator('ctrl+shift+f24')).toBe(true)
  expect(isValidAccelerator('K')).toBe(false)
  expect(isValidAccelerator('Ctrl')).toBe(false)
  expect(isValidAccelerator('Ctrl+Esc')).toBe(false)
  expect(isValidAccelerator('Win+K')).toBe(false)
  expect(isValidAccelerator('Ctrl+F25')).toBe(false)
  expect(isValidAccelerator('')).toBe(false)
})

it('spells_the_key_the_way_the_accelerator_does', () => {
  expect(keyLabel(press({ key: 'k', code: 'KeyK' }))).toBe('K')
  expect(keyLabel(press({ key: '5', code: 'Digit5' }))).toBe('5')
  expect(keyLabel(press({ key: 'F3', code: 'F3' }))).toBe('F3')
  expect(keyLabel(press({ key: 'ArrowUp', code: 'ArrowUp' }))).toBeNull()
})
