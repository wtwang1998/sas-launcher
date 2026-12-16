import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { makeView } from '../test/fixtures'
import { renderApp } from '../test/harness'

afterEach(() => {
  vi.unstubAllGlobals()
})

/** contract: The manifest the release workflow attaches, as the page receives it. */
const manifest = (version: string) =>
  JSON.stringify({
    version,
    tag: `v${version}`,
    asset: `SAS-Launcher-${version}-x64-Setup.exe`,
    sha256: '5114e44d5fbfb9d7b4db0f94ed30246d127706fadac25079ff347cf55bd2ef79',
    size: 52_428_800,
  })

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

it('the_version_card_shows_the_app_mark_instead_of_a_terminal_glyph', async () => {
  const user = userEvent.setup()
  renderApp(makeView())

  await openAbout(user)

  const section = (await screen.findByRole('heading', { name: '版本信息' })).closest('section')
  const identity = section?.querySelector('.about-identity')
  const mark = identity?.querySelector('svg.app-mark')
  // why: The mark leads the row bare, not inside the tinted tile a project card uses.
  expect(mark).toBeInTheDocument()
  expect(identity?.firstElementChild).toBe(mark)
  expect(identity?.querySelector('.card-icon')).toBeNull()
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
  expect(screen.queryByText(/explorer\.exe/)).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: '报告问题' })).toBeEnabled()
})

it('a_check_names_a_newer_release_and_the_links_card_opens_the_release_notes', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    release_manifest: () => manifest('0.4.0'),
  })

  await openAbout(user)

  // The row checks the moment the page opens, so nobody has to ask it to.
  expect(await screen.findByText('有新版本 v0.4.0。')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '更新日志' }))
  expect(backend.calls.map((call) => call.cmd)).toContain('open_releases')
})

it('a_check_that_finds_nothing_new_says_so', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ version: '0.3.0' }), {
    release_manifest: () => manifest('0.3.0'),
  })

  await openAbout(user)

  expect(await screen.findByText('已是最新版本（v0.3.0）。')).toBeInTheDocument()
  // Asking again stays available: the automatic check is a convenience, not the only way in.
  await user.click(screen.getByRole('button', { name: '检查更新' }))
  expect(screen.getByRole('button', { name: '检查更新' })).toBeEnabled()
})

it('a_check_that_cannot_read_the_manifest_says_so_and_leaves_the_way_out_in_the_links', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    release_manifest: () => Promise.reject({ code: 'updateMetadata', detail: '404' }),
  })

  await openAbout(user)

  expect(await screen.findByText(/无法检查更新/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '检查更新' })).toBeEnabled()
  await user.click(screen.getByRole('button', { name: '更新日志' }))
  expect(backend.calls.map((call) => call.cmd)).toContain('open_releases')
})

it('the_update_row_downloads_the_installer_the_manifest_names', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    release_manifest: () => manifest('0.4.0'),
  })

  await openAbout(user)
  await user.click(await screen.findByRole('button', { name: '下载更新' }))

  expect(backend.calls.find((call) => call.cmd === 'start_update_download')?.args).toEqual({
    tag: 'v0.4.0',
    version: '0.4.0',
    url: 'https://github.com/wtwang1998/sas-launcher/releases/download/v0.4.0/SAS-Launcher-0.4.0-x64-Setup.exe',
    size: 52_428_800,
    checksumsUrl:
      'https://github.com/wtwang1998/sas-launcher/releases/download/v0.4.0/SHA256SUMS.txt',
  })
})

/** contract: The shell reports what the download is doing through one event. */
async function report(detail: unknown) {
  await act(async () => {
    document.dispatchEvent(new CustomEvent('update-state', { detail }))
  })
}

it('a_failed_download_reads_as_advice_not_as_the_shells_own_words', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ version: '0.3.0' }))

  await openAbout(user)
  await report({
    kind: 'failed',
    code: 'updateDownload',
    detail: 'connection reset by peer while reading the body',
  })

  expect(await screen.findByText('无法下载更新文件，请检查网络后重试。')).toBeInTheDocument()
  expect(screen.queryByText(/connection reset/)).not.toBeInTheDocument()
})

it('the_check_button_steps_aside_while_an_update_is_in_hand', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ version: '0.3.0' }), { release_manifest: () => manifest('0.4.0') })

  await openAbout(user)

  expect(await screen.findByRole('button', { name: '下载更新' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '检查更新' })).not.toBeInTheDocument()

  await report({ kind: 'downloading', tag: 'v0.4.0', version: '0.4.0', done: 1, total: 2 })
  expect(screen.queryByRole('button', { name: '检查更新' })).not.toBeInTheDocument()

  await report({
    kind: 'ready',
    tag: 'v0.4.0',
    version: '0.4.0',
    total: 2,
    sha256: '5114e44d5fbfb9d7b4db0f94ed30246d127706fadac25079ff347cf55bd2ef79',
  })
  expect(screen.getByRole('button', { name: '更新并重启' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '检查更新' })).not.toBeInTheDocument()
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
  const hash = '5114e44d5fbfb9d7b4db0f94ed30246d127706fadac25079ff347cf55bd2ef79'
  await report({
    kind: 'ready',
    tag: 'v0.4.0',
    version: '0.4.0',
    total: 10_000_000,
    sha256: hash,
  })

  expect(await screen.findByText('版本 v0.4.0 已下载，可以安装。')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '更新并重启' }))

  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByText('安装更新？')).toBeInTheDocument()
  await user.click(within(dialog).getByRole('button', { name: '更新并重启' }))

  expect(backend.calls.find((call) => call.cmd === 'install_update')?.args).toEqual({
    sha256: hash,
  })
})

it('an_update_that_did_not_finish_is_reported_once_on_the_next_start', async () => {
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    pending_update: () => ({ version: '0.4.0' }),
    acknowledge_pending_update: () => null,
  })

  const message = await screen.findByText('上次更新（v0.4.0）没有完成，可在「关于」页直接重试。')
  // A one-off heads-up, not a banner that holds the top of the page.
  const toast = message.closest('.toast')
  expect(toast).not.toBeNull()
  expect(toast?.classList.contains('info')).toBe(true)
  expect(toast?.querySelector('svg')?.getAttribute('class')).toContain('lucide-info')
  expect(backend.calls.map((call) => call.cmd)).toContain('acknowledge_pending_update')
})

/** contract: The hash the release workflow puts in every manifest of this test. */
const MANIFEST_HASH = '5114e44d5fbfb9d7b4db0f94ed30246d127706fadac25079ff347cf55bd2ef79'

/** contract: A package an earlier run downloaded is offered again, verified by its manifest. */
it('a_package_a_previous_run_downloaded_is_verified_before_it_is_offered', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    downloaded_update: () => ({ tag: 'v0.4.0', version: '0.4.0', total: 5 }),
    release_manifest: () => manifest('0.4.0'),
    verify_downloaded: () => true,
  })

  await openAbout(user)

  expect(await screen.findByText('版本 v0.4.0 已下载，可以安装。')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '下载更新' })).not.toBeInTheDocument()
  expect(backend.calls.find((call) => call.cmd === 'verify_downloaded')?.args).toEqual({
    version: '0.4.0',
    sha256: MANIFEST_HASH,
  })

  await user.click(screen.getByRole('button', { name: '更新并重启' }))
  const dialog = await screen.findByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: '更新并重启' }))

  expect(backend.calls.find((call) => call.cmd === 'install_update')?.args).toEqual({
    sha256: MANIFEST_HASH,
  })
})

it('a_release_newer_than_the_downloaded_package_is_the_one_offered', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    downloaded_update: () => ({ tag: 'v0.4.0', version: '0.4.0', total: 5 }),
    release_manifest: () => manifest('0.5.0'),
  })

  await openAbout(user)

  expect(await screen.findByText('有新版本 v0.5.0。')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '更新并重启' })).not.toBeInTheDocument()
  expect(backend.calls.map((call) => call.cmd)).not.toContain('verify_downloaded')

  await user.click(screen.getByRole('button', { name: '下载更新' }))
  expect(backend.calls.find((call) => call.cmd === 'start_update_download')?.args).toMatchObject({
    version: '0.5.0',
  })
})

it('a_package_that_cannot_be_checked_stays_but_is_not_installable', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    downloaded_update: () => ({ tag: 'v0.4.0', version: '0.4.0', total: 5 }),
    release_manifest: () => Promise.reject({ code: 'updateMetadata', detail: 'offline' }),
  })

  await openAbout(user)

  expect(await screen.findByText('无法联网校验已下载的安装包，请联网后重试。')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '更新并重启' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: '检查更新' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '更新日志' })).toBeInTheDocument()
  expect(backend.calls.map((call) => call.cmd)).not.toContain('verify_downloaded')
})

it('a_package_whose_version_has_its_own_manifest_is_verified_against_it', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    downloaded_update: () => ({ tag: 'v0.4.0', version: '0.4.0', total: 5 }),
    release_manifest: () => manifest('0.3.0'),
    release_manifest_for: () => manifest('0.4.0'),
    verify_downloaded: () => true,
  })

  await openAbout(user)

  expect(await screen.findByText('版本 v0.4.0 已下载，可以安装。')).toBeInTheDocument()
  expect(backend.calls.find((call) => call.cmd === 'release_manifest_for')?.args).toEqual({
    version: '0.4.0',
  })
  expect(backend.calls.find((call) => call.cmd === 'verify_downloaded')?.args).toEqual({
    version: '0.4.0',
    sha256: MANIFEST_HASH,
  })
  expect(screen.getByRole('button', { name: '更新并重启' })).toBeInTheDocument()
})

it('a_package_no_release_claims_is_discarded', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    downloaded_update: () => ({ tag: 'v0.4.0', version: '0.4.0', total: 5 }),
    release_manifest: () => manifest('0.3.0'),
    release_manifest_for: () => null,
  })

  await openAbout(user)

  expect(
    await screen.findByText('已下载的安装包不属于任何已发布版本，已删除。'),
  ).toBeInTheDocument()
  expect(backend.calls.find((call) => call.cmd === 'discard_downloaded_update')?.args).toEqual({
    version: '0.4.0',
  })
  expect(screen.queryByRole('button', { name: '更新并重启' })).not.toBeInTheDocument()
  expect(screen.getByText('已是最新版本（v0.3.0）。')).toBeInTheDocument()
})

it('a_package_that_is_not_the_published_artifact_is_discarded', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    downloaded_update: () => ({ tag: 'v0.4.0', version: '0.4.0', total: 5 }),
    release_manifest: () => manifest('0.4.0'),
    verify_downloaded: () => false,
  })

  await openAbout(user)

  expect(await screen.findByText('下载的文件校验和不符，已删除。')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '下载更新' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '更新并重启' })).not.toBeInTheDocument()
  expect(backend.calls.map((call) => call.cmd)).toContain('verify_downloaded')
})

it('a_session_download_stays_installable_when_the_latest_check_fails', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    release_manifest: () => Promise.reject({ code: 'updateMetadata', detail: 'offline' }),
  })

  await openAbout(user)
  await report({
    kind: 'ready',
    tag: 'v0.4.0',
    version: '0.4.0',
    total: 5,
    sha256: MANIFEST_HASH,
  })

  expect(await screen.findByText('版本 v0.4.0 已下载，可以安装。')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '更新并重启' }))
  const dialog = await screen.findByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: '更新并重启' }))

  expect(backend.calls.find((call) => call.cmd === 'install_update')?.args).toEqual({
    sha256: MANIFEST_HASH,
  })
  expect(backend.calls.map((call) => call.cmd)).not.toContain('verify_downloaded')
})

it('an_install_the_shell_refuses_clears_the_ready_row', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    release_manifest: () => manifest('0.4.0'),
    verify_downloaded: () => true,
    install_update: () => Promise.reject({ code: 'updateChecksum', detail: 'changed' }),
  })

  await openAbout(user)
  await report({
    kind: 'ready',
    tag: 'v0.4.0',
    version: '0.4.0',
    total: 5,
    sha256: MANIFEST_HASH,
  })
  await user.click(screen.getByRole('button', { name: '更新并重启' }))
  const dialog = await screen.findByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: '更新并重启' }))

  expect(await within(dialog).findByText(/下载的文件校验和不符，已删除。/)).toBeInTheDocument()
  await user.click(within(dialog).getByRole('button', { name: '取消' }))

  const section = (await screen.findByRole('heading', { name: '版本信息' })).closest('section')
  expect(
    within(section as HTMLElement).getByRole('button', { name: '下载更新' }),
  ).toBeInTheDocument()
  expect(
    within(section as HTMLElement).queryByRole('button', { name: '更新并重启' }),
  ).not.toBeInTheDocument()
  expect(backend.calls.map((call) => call.cmd)).toContain('install_update')
})

it('the_version_and_the_update_share_one_card', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ version: '0.3.0' }), { release_manifest: () => manifest('0.3.0') })

  await openAbout(user)

  const section = (await screen.findByRole('heading', { name: '版本信息' })).closest('section')
  // contract: One concept per card: the version, its build and its update state.
  expect(
    within(section as HTMLElement).getByRole('button', { name: '检查更新' }),
  ).toBeInTheDocument()
  expect(within(section as HTMLElement).getByText('已是最新版本（v0.3.0）。')).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: '更新' })).not.toBeInTheDocument()
})

it('the_commit_sits_beside_the_version_as_a_chip', async () => {
  const user = userEvent.setup()
  const { container } = renderApp(makeView({ version: '9.9.9', commit: 'abc1234' }))

  await openAbout(user)

  const chips = container.querySelectorAll('.about-identity .chip')
  expect(chips).toHaveLength(2)
  expect(chips[0]).toHaveTextContent('v9.9.9')
  expect(chips[1]).toHaveTextContent('abc1234')
  expect(chips[1]).toHaveAttribute('title', '构建提交')
})

it('opening_the_about_page_checks_for_an_update_by_itself', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    release_manifest: () => manifest('0.3.0'),
  })

  await openAbout(user)

  expect(await screen.findByText('已是最新版本（v0.3.0）。')).toBeInTheDocument()
  expect(backend.calls.filter((call) => call.cmd === 'release_manifest')).toHaveLength(1)
})

it('coming_back_to_the_about_page_does_not_check_again', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ version: '0.3.0' }), {
    release_manifest: () => manifest('0.3.0'),
  })

  await openAbout(user)
  expect(await screen.findByText('已是最新版本（v0.3.0）。')).toBeInTheDocument()

  const navigation = await screen.findByRole('navigation', { name: '主导航' })
  await user.click(within(navigation).getByRole('button', { name: '项目' }))
  await user.click(within(navigation).getByRole('button', { name: '关于' }))

  expect(await screen.findByText('已是最新版本（v0.3.0）。')).toBeInTheDocument()
  expect(backend.calls.filter((call) => call.cmd === 'release_manifest')).toHaveLength(1)
})

it('the_links_card_carries_the_release_notes', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView())

  await openAbout(user)
  await user.click(await screen.findByRole('button', { name: '更新日志' }))

  expect(backend.calls.map((call) => call.cmd)).toContain('open_releases')
})
