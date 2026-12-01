import { afterEach, expect, it } from 'vitest'
import { installContextMenuGuard } from './context-menu'

let stop: (() => void) | null = null

afterEach(() => {
  stop?.()
  stop = null
  document.body.replaceChildren()
})

function mount(markup: string): HTMLElement {
  document.body.innerHTML = markup
  const root = document.body.firstElementChild
  if (!(root instanceof HTMLElement)) throw new Error('markup is missing a root element')
  return root
}

function rightClick(node: EventTarget): boolean {
  const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
  node.dispatchEvent(event)
  return event.defaultPrevented
}

it('a_right_click_outside_editable_fields_never_reaches_the_browser_menu', () => {
  stop = installContextMenuGuard()

  expect(rightClick(mount('<div class="card"><span>项目</span></div>'))).toBe(true)
})

it('a_right_click_inside_editable_fields_keeps_the_browser_edit_menu', () => {
  stop = installContextMenuGuard()

  const editable = [
    ['an input', '<input value="C:\\SASHome\\9.4\\sas.exe">', 'input'],
    ['a textarea', '<textarea></textarea>', 'textarea'],
    ['a contenteditable child', '<div contenteditable="true"><b>note</b></div>', 'b'],
  ] as const

  for (const [, markup, selector] of editable) {
    mount(markup)
    const node = document.body.querySelector(selector)
    expect(node).not.toBeNull()
    expect(rightClick(node as EventTarget)).toBe(false)
  }
})

it('unsubscribing_restores_the_browser_menu', () => {
  stop = installContextMenuGuard()
  const card = mount('<div class="card"></div>')

  expect(rightClick(card)).toBe(true)

  stop()
  stop = null
  expect(rightClick(card)).toBe(false)
})
