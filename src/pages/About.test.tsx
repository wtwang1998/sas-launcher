import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { makeView } from '../test/fixtures'
import { renderApp } from '../test/harness'

afterEach(() => {
  vi.unstubAllGlobals()
})

/** contract: A releases response, as the page would receive it from GitHub. */
const releases = (body: unknown) => {
  return async () =>
    ({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => body,
    }) as unknown as Response
}

async function openAbout(user: ReturnType<typeof userEvent.setup>) {
  const navigation = await screen.findByRole('navigation', { name: '主导航' })
  await user.click(within(navigation).getByRole('button', { name: '关于' }))
}

it('the_about_page_names_the_version_and_the_commit_it_was_built_from', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ version: '9.9.9', commit: 'abc1234-dirty' }))

  await openAbout(user)

  expect(await screen.findByRole('heading', { name: '关于' })).toBeInTheDocument()
  expect(screen.getByText('v9.9.9')).toBeInTheDocument()
  expect(screen.getByText('abc1234-dirty')).toBeInTheDocument()
  expect(screen.getByText('GPL-3.0-or-later')).toBeInTheDocument()
})

it('copying_the_version_writes_one_pasteable_line', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ version: '9.9.9', commit: 'abc1234' }))

  await openAbout(user)
  await user.click(await screen.findByRole('button', { name: '复制版本信息' }))

  expect(await navigator.clipboard.readText()).toBe('SAS Launcher 9.9.9 (abc1234)')
  expect(screen.getByRole('button', { name: '已复制' })).toBeInTheDocument()
})

it('a_link_that_will_not_open_says_so_where_it_was_clicked', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView(), {
    open_issues: () => Promise.reject({ code: 'openLinkFailed', detail: 'explorer.exe' }),
  })

  await openAbout(user)
  await user.click(await screen.findByRole('button', { name: '报告问题' }))

  expect(backend.calls.map((call) => call.cmd)).toContain('open_issues')
  expect(await screen.findByText(/无法在浏览器中打开链接/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '报告问题' })).toBeEnabled()
})

it('a_check_names_a_newer_release_and_opens_its_page', async () => {
  const user = userEvent.setup()
  vi.stubGlobal('fetch', releases([{ tag_name: 'v0.4.0', draft: false, prerelease: false }]))
  const { backend } = renderApp(makeView({ version: '0.3.0' }))

  await openAbout(user)
  await user.click(await screen.findByRole('button', { name: '检查更新' }))

  expect(await screen.findByText('有新版本 v0.4.0。')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '打开发布页' }))
  expect(backend.calls.find((call) => call.cmd === 'open_release')?.args).toEqual({
    tag: 'v0.4.0',
  })
})

it('a_pre_release_is_named_as_one', async () => {
  const user = userEvent.setup()
  vi.stubGlobal('fetch', releases([{ tag_name: 'v0.5.0-rc.1', draft: false, prerelease: true }]))
  renderApp(makeView({ version: '0.3.0' }))

  await openAbout(user)
  await user.click(await screen.findByRole('button', { name: '检查更新' }))

  expect(await screen.findByText('有预发布版 v0.5.0-rc.1。')).toBeInTheDocument()
})

it('a_check_that_finds_nothing_new_says_so', async () => {
  const user = userEvent.setup()
  vi.stubGlobal('fetch', releases([{ tag_name: 'v0.3.0', draft: false, prerelease: true }]))
  renderApp(makeView({ version: '0.3.0' }))

  await openAbout(user)
  await user.click(await screen.findByRole('button', { name: '检查更新' }))

  expect(await screen.findByText('已是最新版本（v0.3.0）。')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '检查更新' })).toBeEnabled()
})

it('a_check_that_cannot_reach_github_says_why_and_keeps_the_button', async () => {
  const user = userEvent.setup()
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('Failed to fetch')
  })
  renderApp(makeView({ version: '0.3.0' }))

  await openAbout(user)
  await user.click(await screen.findByRole('button', { name: '检查更新' }))

  expect(await screen.findByText('无法连接 GitHub，请检查网络后重试。')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '检查更新' })).toBeEnabled()
})

/** contract: The two assets the release workflow attaches to a publishable release. */
const installer = {
  name: 'SAS-Launcher-0.4.0-x64-Setup.exe',
  browser_download_url:
    'https://github.com/wtwang1998/sas-launcher/releases/download/v0.4.0/SAS-Launcher-0.4.0-x64-Setup.exe',
  size: 52_428_800,
}
const sums = {
  name: 'SHA256SUMS.txt',
  browser_download_url:
    'https://github.com/wtwang1998/sas-launcher/releases/download/v0.4.0/SHA256SUMS.txt',
  size: 96,
}

const release = (assets: unknown[]) => [
  { tag_name: 'v0.4.0', draft: false, prerelease: false, assets },
]

/** contract: The shell reports what the download is doing through one event. */
async function report(detail: unknown) {
  await act(async () => {
    document.dispatchEvent(new CustomEvent('update-state', { detail }))
  })
}

it('the_update_row_downloads_the_installer_it_found', async () => {
  const user = userEvent.setup()
  vi.stubGlobal('fetch', releases(release([installer, sums])))
  const { backend } = renderApp(makeView({ version: '0.3.0' }))

  await openAbout(user)
  await user.click(await screen.findByRole('button', { name: '检查更新' }))
  await user.click(await screen.findByRole('button', { name: '下载更新' }))

  expect(backend.calls.find((call) => call.cmd === 'start_update_download')?.args).toEqual({
    tag: 'v0.4.0',
    version: '0.4.0',
    url: installer.browser_download_url,
    size: 52_428_800,
    checksumsUrl: sums.browser_download_url,
  })
})

it('a_download_in_progress_shows_how_far_it_has_come_and_can_be_stopped', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }))

  await openAbout(user)
  await report({
    kind: 'downloading',
    tag: 'v0.4.0',
    version: '0.4.0',
    done: 5_000_000,
    total: 10_000_000,
  })

  expect(await screen.findByText('正在下载 4.8 MB / 9.5 MB…')).toBeInTheDocument()
  expect(screen.getByRole('progressbar')).toHaveValue(5_000_000)
  expect(screen.getByText('50%')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: '取消' }))
  expect(backend.calls.map((call) => call.cmd)).toContain('cancel_update_download')
})

it('a_download_that_does_not_know_its_size_shows_an_open_ended_bar', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ version: '0.3.0' }))

  await openAbout(user)
  await report({ kind: 'downloading', tag: 'v0.4.0', version: '0.4.0', done: 0, total: 0 })

  expect(await screen.findByText('正在下载 0 B / 0 B…')).toBeInTheDocument()
  // Without a total the bar must stay indeterminate instead of looking full.
  expect(screen.getByRole('progressbar')).not.toHaveAttribute('value')
})

it('a_cancel_that_lands_late_still_clears_the_row', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ version: '0.3.0' }))

  await openAbout(user)
  await report({
    kind: 'downloading',
    tag: 'v0.4.0',
    version: '0.4.0',
    done: 1024,
    total: 4096,
  })
  expect(screen.getByRole('progressbar')).toBeInTheDocument()

  await report({ kind: 'idle' })

  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  expect(screen.queryByText(/正在下载/)).not.toBeInTheDocument()
})

it('a_download_that_finished_offers_to_install_and_restart', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }))

  await openAbout(user)
  await report({ kind: 'ready', tag: 'v0.4.0', version: '0.4.0', total: 10_000_000 })

  expect(await screen.findByText('版本 v0.4.0 已下载，可以安装。')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '安装并重启' }))

  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByText('安装更新？')).toBeInTheDocument()
  await user.click(within(dialog).getByRole('button', { name: '安装并重启' }))

  expect(backend.calls.map((call) => call.cmd)).toContain('install_update')
})

it('an_update_that_did_not_finish_is_reported_once_on_the_next_start', async () => {
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    pending_update: () => ({ version: '0.4.0' }),
    acknowledge_pending_update: () => null,
  })

  expect(
    await screen.findByText('上次更新（v0.4.0）没有完成，请在这里重新下载。'),
  ).toBeInTheDocument()
  expect(backend.calls.map((call) => call.cmd)).toContain('acknowledge_pending_update')
})
