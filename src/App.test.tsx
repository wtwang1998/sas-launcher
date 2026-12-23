import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { parseChangelog } from './lib/changelog'
import changelogData from './lib/changelog.json'
import { compareVersions } from './lib/update'
import { builtIn, makeView, userConfig } from './test/fixtures'
import { renderApp } from './test/harness'

it('switching_pages_moves_focus_into_the_content_so_the_new_page_is_announced', async () => {
  const user = userEvent.setup()
  renderApp(makeView(), { sasuser_candidates: () => [] })

  await user.click(await screen.findByRole('button', { name: '设置' }))

  // Focus lands on the content region, so a reader leaves the sidebar button it just
  // pressed and the heading inside is the next thing it reads.
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
})

// The main pane is its own scroller now, and focus() only scrolls the pane's
// ancestors into view, never the pane itself, so a page swap has to reset the
// pane's scroll explicitly or the new page inherits the old page's offset.
it('switching_pages_returns_the_content_to_the_top', async () => {
  const user = userEvent.setup()
  renderApp(makeView(), { sasuser_candidates: () => [] })

  await screen.findByRole('heading', { name: '项目' })
  const main = screen.getByRole('main')
  main.scrollTop = 600
  expect(main.scrollTop).toBe(600)

  await user.click(await screen.findByRole('button', { name: '设置' }))

  await waitFor(() => expect(main.scrollTop).toBe(0))
})

it('navigation_lists_every_page_and_keeps_settings_out_of_the_sidebar_footer', async () => {
  renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
  })

  const navigation = await screen.findByRole('navigation', { name: '主导航' })
  const items = within(navigation).getAllByRole('button')
  expect(items.map((item) => item.textContent)).toEqual([
    '项目',
    '配置管理',
    '会话诊断',
    '设置',
    '关于',
  ])
  expect(screen.queryByText('管理 SAS 程序路径')).not.toBeInTheDocument()
  expect(screen.queryByRole('combobox', { name: '应用语言' })).not.toBeInTheDocument()
})

it('the_sidebar_names_the_app_and_leaves_the_version_to_the_about_page', async () => {
  renderApp(makeView({ version: '9.9.9' }))

  await screen.findByRole('heading', { name: '项目' })

  const sidebar = screen.getByRole('complementary')
  expect(within(sidebar).getByText('SAS 启动管理器')).toBeInTheDocument()
  expect(within(sidebar).queryByText(/^v\d/)).toBeNull()
})

it('scan_error_shows_a_banner_with_the_exe_picker', async () => {
  renderApp(makeView({ exe: null, scanError: { code: 'sasMissing' } }))

  const message = await screen.findByText(/未找到 SAS 9.4/)
  const banner = message.closest('.banner')
  expect(banner).not.toBeNull()
  expect(
    within(banner as HTMLElement).getByRole('button', { name: '选择 sas.exe' }),
  ).toBeInTheDocument()
})

it('draft_survives_a_trip_to_configuration_management', async () => {
  const user = userEvent.setup()
  const created = userConfig('cfg-1', '用户配置（衍生自 u8）#1', 'UTF-8', 'zh_CN')
  const { backend } = renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
    create_configuration: (_args, current) => {
      const next = { ...current.view, configs: [...current.view.configs, created] }
      current.setView(next)
      return next
    },
  })

  await screen.findByRole('heading', { name: '项目' })
  await user.click(screen.getByRole('button', { name: '新建项目' }))
  await user.type(screen.getByLabelText(/项目名称/), '项目 A')
  await user.click(screen.getByRole('button', { name: '创建新配置' }))

  expect(await screen.findByRole('heading', { name: '配置管理' })).toBeInTheDocument()
  expect(screen.getByText('还没有用户配置')).toBeInTheDocument()

  const builtInRow = screen.getByText('u8').closest('li')
  expect(builtInRow).not.toBeNull()
  await user.click(within(builtInRow as HTMLElement).getByRole('button', { name: /配置操作/ }))
  await user.click(
    within(builtInRow as HTMLElement).getByRole('menuitem', { name: '从本配置衍生' }),
  )

  expect(backend.calls.find((call) => call.cmd === 'create_configuration')?.args).toMatchObject({
    base: { kind: 'builtIn', code: 'u8' },
    name: null,
  })
  expect(await screen.findByText('用户配置（衍生自 u8）#1')).toBeInTheDocument()

  await user.click(await screen.findByRole('button', { name: /返回未完成的新增项目/ }))

  expect(await screen.findByLabelText(/项目名称/)).toHaveValue('项目 A')
  const userOption = screen.getByRole('radio', { name: /用户配置/ })
  expect(userOption).toHaveAttribute('aria-checked', 'true')
  expect(within(userOption).getByRole('combobox')).toHaveTextContent('用户配置（衍生自 u8）#1')
})

it('a_project_delete_reports_in_a_toast_after_the_dialog_closes', async () => {
  const user = userEvent.setup()
  renderApp(
    makeView({
      projects: [
        {
          id: 'p1',
          name: '项目 A',
          note: null,
          config: null,
          profile: null,
          folder: null,
          startupFile: null,
          startupExposesPath: false,
        },
      ],
    }),
    {
      delete_project: (_args, current) => {
        current.setView({ ...current.view, projects: [] })
        return current.view
      },
    },
  )

  await user.click(await screen.findByRole('button', { name: '删除 项目 A' }))
  const dialog = await screen.findByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: '删除' }))

  // A successful receipt never reaches the top of the page: once the dialog
  // closes, all that is left is the toast in the bottom corner.
  const status = await screen.findByRole('status')
  expect(status).toHaveTextContent('项目已删除。')
  expect(status.classList.contains('toasts')).toBe(true)
  expect(document.querySelector('.banner')).toBeNull()
})

/** contract: The manifest the release workflow attaches, as the shell receives it. */
const manifest = (version: string) =>
  JSON.stringify({
    version,
    tag: `v${version}`,
    asset: `SAS-Launcher-${version}-x64-Setup.exe`,
    sha256: '5114e44d5fbfb9d7b4db0f94ed30246d127706fadac25079ff347cf55bd2ef79',
    size: 52_428_800,
  })

const releaseCalls = (backend: { calls: { cmd: string }[] }) =>
  backend.calls.filter((call) => call.cmd === 'release_manifest')

it('a_start_asks_the_release_manifest_once_so_the_about_page_has_the_answer_ready', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    release_manifest: () => manifest('0.3.0'),
  })

  await screen.findByRole('heading', { name: '项目' })
  // The check happens on its own, before anyone asks for the about page.
  await waitFor(() => expect(releaseCalls(backend)).toHaveLength(1))

  const navigation = await screen.findByRole('navigation', { name: '主导航' })
  await user.click(within(navigation).getByRole('button', { name: '关于' }))

  expect(await screen.findByText('已是最新版本（v0.3.0）。')).toBeInTheDocument()
  // Opening the page reads the answer the start already fetched.
  expect(releaseCalls(backend)).toHaveLength(1)
})

it('a_start_that_cannot_reach_the_release_says_nothing', async () => {
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    release_manifest: () => Promise.reject({ code: 'updateMetadata', detail: 'offline' }),
  })

  await screen.findByRole('heading', { name: '项目' })
  await waitFor(() => expect(releaseCalls(backend)).toHaveLength(1))

  // Nobody asked for this check, so its failure stays out of the way.
  expect(document.querySelector('.toast')).toBeNull()
  expect(document.querySelector('.banner')).toBeNull()
  expect(screen.queryByText(/无法检查更新/)).not.toBeInTheDocument()
})

it('the_startup_check_can_be_switched_off_without_silencing_the_about_page', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0', checkUpdatesOnStart: false }), {
    release_manifest: () => manifest('0.3.0'),
  })

  await screen.findByRole('heading', { name: '项目' })
  expect(releaseCalls(backend)).toHaveLength(0)

  const navigation = await screen.findByRole('navigation', { name: '主导航' })
  await user.click(within(navigation).getByRole('button', { name: '关于' }))

  expect(await screen.findByText('已是最新版本（v0.3.0）。')).toBeInTheDocument()
  expect(releaseCalls(backend)).toHaveLength(1)
})

function versionCalls(backend: { calls: { cmd: string }[] }) {
  return backend.calls.filter((call) => call.cmd === 'acknowledge_version')
}

it('an_upgraded_build_shows_its_notes_and_records_the_seen_version_on_dismiss', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.9.0', lastSeenVersion: '0.8.0' }))

  expect(await screen.findByText('已更新到 v0.9.0')).toBeInTheDocument()
  expect(screen.getByText('自 v0.8.0 以来的更新')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: '知道了' }))

  await waitFor(() => expect(versionCalls(backend)).toHaveLength(1))
})

it('a_fresh_install_records_the_seen_version_silently', async () => {
  const { backend } = renderApp(makeView({ version: '0.9.0', lastSeenVersion: '' }))

  await screen.findByRole('heading', { name: '项目' })
  await waitFor(() => expect(versionCalls(backend)).toHaveLength(1))
  expect(document.querySelector('dialog')).toBeNull()
})

it('a_hand_edited_seen_version_is_treated_as_fresh', async () => {
  const { backend } = renderApp(makeView({ version: '0.9.0', lastSeenVersion: 'garbage' }))

  await screen.findByRole('heading', { name: '项目' })
  await waitFor(() => expect(versionCalls(backend)).toHaveLength(1))
  expect(document.querySelector('dialog')).toBeNull()
})

it('a_seen_version_newer_than_this_build_neither_shows_nor_rewrites', async () => {
  const { backend } = renderApp(makeView({ version: '0.9.0', lastSeenVersion: '9.9.9' }), {
    release_manifest: () => Promise.reject({ code: 'updateMetadata' }),
  })

  await screen.findByRole('heading', { name: '项目' })
  await waitFor(() => expect(releaseCalls(backend)).toHaveLength(1))

  expect(versionCalls(backend)).toHaveLength(0)
  expect(document.querySelector('dialog')).toBeNull()
})

it('the_current_build_as_seen_version_shows_nothing', async () => {
  const { backend } = renderApp(makeView({ version: '0.9.0', lastSeenVersion: '0.9.0' }), {
    release_manifest: () => Promise.reject({ code: 'updateMetadata' }),
  })

  await screen.findByRole('heading', { name: '项目' })
  await waitFor(() => expect(releaseCalls(backend)).toHaveLength(1))

  expect(versionCalls(backend)).toHaveLength(0)
  expect(document.querySelector('dialog')).toBeNull()
})

// The next minor after the newest bundled notes has no entry in changelog.json yet, so
// deriving both versions keeps the no-notes fixture honest without a per-release edit.
const bundledNotes = parseChangelog(changelogData) ?? []
const newestReleased =
  bundledNotes
    .map((entry) => entry.version)
    .sort((left, right) => compareVersions(left, right))
    .at(-1) ?? '0.0.0'
const [releasedMajor, releasedMinor] = newestReleased.split('.').map(Number)
const nextUnreleased = `${releasedMajor}.${releasedMinor + 1}.0`

it('a_build_without_notes_yet_neither_shows_nor_marks_seen', async () => {
  const { backend } = renderApp(
    makeView({ version: nextUnreleased, lastSeenVersion: newestReleased }),
    {
      release_manifest: () => Promise.reject({ code: 'updateMetadata' }),
    },
  )

  await screen.findByRole('heading', { name: '项目' })
  await waitFor(() => expect(releaseCalls(backend)).toHaveLength(1))

  expect(versionCalls(backend)).toHaveLength(0)
  expect(document.querySelector('dialog')).toBeNull()
})

it('notes_wait_for_the_window_to_be_visible', async () => {
  let visible = false
  renderApp(makeView({ version: '0.9.0', lastSeenVersion: '0.8.0' }), {
    'plugin:window|is_visible': () => visible,
  })

  await screen.findByRole('heading', { name: '项目' })
  await waitFor(() =>
    expect(
      screen.queryByText('已更新到 v0.9.0'),
      'the dialog must not open inside a hidden window',
    ).not.toBeInTheDocument(),
  )

  visible = true
  fireEvent(window, new Event('focus'))

  expect(await screen.findByText('已更新到 v0.9.0')).toBeInTheDocument()
})

it('a_poll_after_dismissing_never_acknowledges_twice', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.9.0', lastSeenVersion: '0.8.0' }))

  await user.click(await screen.findByRole('button', { name: '知道了' }))
  await waitFor(() => expect(versionCalls(backend)).toHaveLength(1))

  vi.useFakeTimers()
  try {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })
  } finally {
    vi.useRealTimers()
  }

  expect(versionCalls(backend)).toHaveLength(1)
})

function visibilityCalls(backend: { calls: { cmd: string }[] }) {
  return backend.calls.filter((call) => call.cmd === 'plugin:window|is_visible')
}

// why: vi.waitFor advances fake timers outside act and floods the log; step the
// clock inside act until the condition lands (10ms steps stay clear of a poll).
async function advanceUntil(done: () => boolean) {
  for (let attempt = 0; attempt < 100 && !done(); attempt++) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10)
    })
  }
}

// The mount probe asks once on start; after that the poll probe may only ask
// while notes are pending behind a hidden window (App.tsx poll effect guard).
it('polls_make_no_visibility_calls_when_no_notes_are_pending', async () => {
  vi.useFakeTimers()
  try {
    const { backend } = renderApp(makeView({ version: '0.9.0', lastSeenVersion: '0.9.0' }), {
      snapshot: () => makeView({ version: '0.9.0', lastSeenVersion: '0.9.0' }),
      'plugin:window|is_visible': () => false,
      release_manifest: () => Promise.reject({ code: 'updateMetadata' }),
    })

    await advanceUntil(() => visibilityCalls(backend).length === 1)
    expect(visibilityCalls(backend)).toHaveLength(1)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000)
    })

    expect(visibilityCalls(backend)).toHaveLength(1)
    expect(document.querySelector('dialog')).toBeNull()
  } finally {
    vi.useRealTimers()
  }
})

// No focus event fires in this test: the poll snapshot alone must re-probe,
// see the window is back, and let the pending notes open.
it('pending_notes_open_on_a_poll_probe_without_a_focus_event', async () => {
  vi.useFakeTimers()
  try {
    let visible = false
    const { backend } = renderApp(makeView({ version: '0.9.0', lastSeenVersion: '0.8.0' }), {
      snapshot: () => makeView({ version: '0.9.0', lastSeenVersion: '0.8.0' }),
      'plugin:window|is_visible': () => visible,
    })

    // One mount probe, then the poll probe takes over while notes wait hidden.
    await advanceUntil(() => visibilityCalls(backend).length === 2)
    expect(visibilityCalls(backend)).toHaveLength(2)
    expect(screen.queryByText('已更新到 v0.9.0')).not.toBeInTheDocument()

    visible = true
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })

    expect(visibilityCalls(backend).length).toBeGreaterThan(2)
    expect(screen.getByText('已更新到 v0.9.0')).toBeInTheDocument()
  } finally {
    vi.useRealTimers()
  }
})
