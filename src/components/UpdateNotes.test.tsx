import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { translate } from '../i18n'
import type { VersionNotes } from '../lib/changelog'
import { MOTION, MOTION_FALLBACK_MS } from '../lib/motion'
import { UpdateNotes, type UpdateNotesProps } from './UpdateNotes'

/** contract: Two versions whose bullets must render newest first, grouped by kind. */
const slice: VersionNotes[] = [
  {
    version: '0.10.0',
    notes: {
      'zh-Hans': { added: ['甲'], improved: ['乙'], fixed: ['丙'] },
      en: { added: ['A'], improved: ['B'], fixed: ['C'] },
    },
  },
  {
    version: '0.9.0',
    notes: {
      'zh-Hans': { added: ['丁'] },
      en: { added: ['D'] },
    },
  },
]

function renderNotes(overrides: Partial<UpdateNotesProps> = {}) {
  const props: UpdateNotesProps = {
    t: translate('zh-Hans'),
    language: 'zh-Hans',
    currentVersion: '0.10.0',
    lastSeenVersion: '0.8.0',
    slice,
    onOpenRelease: vi.fn(),
    onDismiss: vi.fn(),
    onGone: vi.fn(),
    ...overrides,
  }
  const utils = render(<UpdateNotes {...props} />)
  return { ...utils, props }
}

function dialog() {
  return document.querySelector('dialog')
}

it('lists_each_version_newest_first_with_its_kind_chips', () => {
  renderNotes()

  expect(screen.getByText('已更新到 v0.10.0')).toBeInTheDocument()
  expect(screen.getByText('自 v0.8.0 以来的更新')).toBeInTheDocument()

  const body = dialog()?.textContent ?? ''
  expect(body.indexOf('v0.10.0')).toBeLessThan(body.indexOf('v0.9.0'))
  expect(body.indexOf('甲')).toBeLessThan(body.indexOf('乙'))
  expect(body.indexOf('乙')).toBeLessThan(body.indexOf('丙'))
  expect(screen.getAllByText('新增')).toHaveLength(2)
  expect(screen.getByText('优化')).toBeInTheDocument()
  expect(screen.getByText('修复')).toBeInTheDocument()
})

it('the_done_button_takes_initial_focus', () => {
  renderNotes()

  expect(screen.getByRole('button', { name: '知道了' })).toHaveFocus()
})

it('detail_and_full_notes_buttons_open_releases_without_dismissing', () => {
  const { props } = renderNotes()

  fireEvent.click(screen.getByRole('button', { name: '详情 v0.9.0' }))
  expect(props.onOpenRelease).toHaveBeenCalledWith('v0.9.0')

  fireEvent.click(screen.getByRole('button', { name: '查看完整更新内容' }))
  expect(props.onOpenRelease).toHaveBeenCalledWith('v0.10.0')
  expect(props.onDismiss).not.toHaveBeenCalled()
})

it('the_done_button_dismisses_exactly_once', () => {
  const { props } = renderNotes()
  const done = screen.getByRole('button', { name: '知道了' })

  fireEvent.click(done)
  fireEvent.click(done)

  expect(props.onDismiss).toHaveBeenCalledTimes(1)
})

it('escape_dismisses', () => {
  const { props } = renderNotes()

  fireEvent(dialog() as Element, new Event('cancel', { bubbles: true, cancelable: true }))

  expect(props.onDismiss).toHaveBeenCalledTimes(1)
})

it('a_backdrop_click_dismisses_but_a_content_click_does_not', () => {
  const { props } = renderNotes()

  fireEvent.click(screen.getByText('甲'))
  expect(props.onDismiss).not.toHaveBeenCalled()

  fireEvent.click(dialog() as Element)
  expect(props.onDismiss).toHaveBeenCalledTimes(1)
})

it('finishing_the_exit_reports_gone', () => {
  // jsdom runs no CSS animations, so the presence fallback timer is the exit path here.
  vi.useFakeTimers()
  try {
    const { props } = renderNotes()

    fireEvent.click(screen.getByRole('button', { name: '知道了' }))
    act(() => {
      vi.advanceTimersByTime(MOTION.dialog + MOTION_FALLBACK_MS + 50)
    })

    expect(props.onGone).toHaveBeenCalledTimes(1)
  } finally {
    vi.useRealTimers()
  }
})

it('an_empty_slice_renders_no_dialog', () => {
  renderNotes({ slice: [] })

  expect(dialog()).toBeNull()
})
