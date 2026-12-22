import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import type { BatchResult } from '../api'
import { builtIn, makeSession, makeView } from '../test/fixtures'
import { type Backend, renderApp } from '../test/harness'

it('an empty user folder says so instead of promising files', async () => {
  const user = userEvent.setup()
  const folder = 'C:/Users/wtwang/Desktop'
  renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [
      {
        path: folder,
        version: 'Desktop',
        files: 0,
        present: { interface: 0, environment: 0, templates: 0 },
        modified: 0,
      },
    ],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))

  expect(await screen.findByText('这个文件夹里没有 SAS 设置文件')).toBeInTheDocument()
  expect(screen.queryByText(/将继承 0 个文件/)).not.toBeInTheDocument()
})

it('a project card says when its snapshot misses a declared layer', async () => {
  const folder = 'C:/Users/me/Documents/My SAS Files/9.4'
  renderApp(
    makeView({
      projects: [
        {
          folder: null,
          startupFile: null,
          startupExposesPath: false,
          id: 'p1',
          name: '项目 A',
          note: null,
          config: null,
          profile: {
            origin: { kind: 'sasUser', path: folder },
            layers: { interface: true, environment: true, templates: false },
            files: 2,
            missing: 1,
          },
        },
      ],
    }),
    { sasuser_candidates: () => [] },
  )

  expect(await screen.findByText(/还有 1 个设置文件没带过来/)).toBeInTheDocument()
})

it('a failed save can be retried from the form', async () => {
  const user = userEvent.setup()
  const view = makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] })
  let attempts = 0
  const { backend } = renderApp(view, {
    sasuser_candidates: () => [],
    save_project: () => {
      attempts += 1
      if (attempts === 1) throw { code: 'profileLocked', detail: 'profile.sas7bcat: locked' }
      return view
    },
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))
  await user.type(screen.getByLabelText(/项目名称/), '项目 A')
  await user.click(screen.getByRole('button', { name: '保存项目' }))
  await user.click(await screen.findByRole('button', { name: '重试' }))

  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'save_project')).toHaveLength(2),
  )
})

it('editing a project shows where its preference comes from', async () => {
  const user = userEvent.setup()
  const folder = 'C:/Users/me/Documents/My SAS Files/9.4'
  renderApp(
    makeView({
      configs: [builtIn('u8', 'UTF-8', 'zh_CN')],
      projects: [
        {
          folder: null,
          startupFile: null,
          startupExposesPath: false,
          id: 'p1',
          name: '项目 A',
          note: null,
          config: null,
          profile: {
            origin: { kind: 'sasUser', path: folder },
            layers: { interface: true, environment: false, templates: false },
            files: 2,
            missing: 0,
          },
        },
      ],
    }),
    {
      sasuser_candidates: () => [
        {
          path: folder,
          version: '9.4',
          files: 3,
          present: { interface: 2, environment: 1, templates: 0 },
          modified: 0,
        },
      ],
    },
  )

  await user.click(await screen.findByLabelText('展开 项目 A'))

  expect(await screen.findByRole('combobox', { name: '继承我的 SAS 用户目录' })).toHaveTextContent(
    folder,
  )
  expect(screen.queryByText(/未找到 My SAS Files 下的用户偏好目录/)).not.toBeInTheDocument()
})

it('editing a project can turn the environment layer on', async () => {
  const user = userEvent.setup()
  const folder = 'C:/Users/me/Documents/My SAS Files/9.4'
  const { backend } = renderApp(
    makeView({
      configs: [builtIn('u8', 'UTF-8', 'zh_CN')],
      projects: [
        {
          folder: null,
          startupFile: null,
          startupExposesPath: false,
          id: 'p1',
          name: '项目 A',
          note: null,
          config: null,
          profile: {
            origin: { kind: 'sasUser', path: folder },
            layers: { interface: true, environment: false, templates: false },
            files: 2,
            missing: 0,
          },
        },
      ],
    }),
    { sasuser_candidates: () => [] },
  )

  await user.click(await screen.findByLabelText('展开 项目 A'))
  await user.click(await screen.findByRole('checkbox', { name: /环境（库分配/ }))
  await user.click(screen.getByRole('button', { name: '保存项目' }))

  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'save_project')).toHaveLength(1),
  )
  expect(backend.calls.find((call) => call.cmd === 'save_project')?.args).toMatchObject({
    id: 'p1',
    profile: {
      kind: 'sasUser',
      path: folder,
      layers: { interface: true, environment: true, templates: false },
    },
  })
})

it('a failed save while editing the card explains itself there', async () => {
  const user = userEvent.setup()
  const folder = 'C:/Users/me/Documents/My SAS Files/9.4'
  const { backend } = renderApp(
    makeView({
      configs: [builtIn('u8', 'UTF-8', 'zh_CN')],
      projects: [
        {
          folder: null,
          startupFile: null,
          startupExposesPath: false,
          id: 'p1',
          name: '项目 A',
          note: null,
          config: null,
          profile: {
            origin: { kind: 'sasUser', path: folder },
            layers: { interface: true, environment: false, templates: false },
            files: 2,
            missing: 0,
          },
        },
      ],
    }),
    {
      sasuser_candidates: () => [],
      save_project: () => {
        throw { code: 'profileLocked', detail: 'profile.sas7bcat: 另一个程序正在使用此文件' }
      },
    },
  )

  await user.click(await screen.findByLabelText('展开 项目 A'))
  await user.click(await screen.findByRole('checkbox', { name: /环境（库分配/ }))
  await user.click(screen.getByRole('button', { name: '保存项目' }))

  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent('请关闭正在使用该目录的 SAS')
  expect(alert.closest('.inline-project-editor')).not.toBeNull()
  expect(document.querySelector('.content > .banner')).toBeNull()

  // The inline editor offers the same retry as the new-project panel.
  await user.click(within(alert).getByRole('button', { name: '重试' }))
  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'save_project')).toHaveLength(2),
  )
})

it('submitting_default_following_project_sends_null_config', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))
  await user.type(screen.getByLabelText(/项目名称/), '项目 A')
  await user.click(screen.getByRole('button', { name: '保存项目' }))

  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'save_project')).toHaveLength(1),
  )
  expect(backend.calls.find((call) => call.cmd === 'save_project')?.args).toEqual({
    id: null,
    name: '项目 A',
    note: null,
    config: null,
    profile: { kind: 'fresh', layers: { interface: true, environment: true, templates: false } },
    folder: null,
    startupFile: null,
    startupExposesPath: false,
  })
})

it('a_typed_startup_file_is_sent_with_the_project', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))
  await user.type(screen.getByLabelText(/项目名称/), '项目 A')
  await user.type(screen.getByLabelText(/启动代码文件/), 'D:/项目/setup.sas')
  await user.click(screen.getByRole('button', { name: '保存项目' }))

  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'save_project')).toHaveLength(1),
  )
  expect(backend.calls.find((call) => call.cmd === 'save_project')?.args).toEqual({
    id: null,
    name: '项目 A',
    note: null,
    config: null,
    profile: { kind: 'fresh', layers: { interface: true, environment: true, templates: false } },
    folder: null,
    startupFile: 'D:/项目/setup.sas',
    startupExposesPath: false,
  })
})

it('exposing_the_startup_path_is_opt_in_and_travels_with_the_project', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))
  await user.type(screen.getByLabelText(/项目名称/), '项目 A')

  const toggle = screen.getByRole('switch', { name: '向会话提供启动文件路径' })
  expect(toggle).toBeDisabled()
  expect(toggle).toHaveAttribute('aria-checked', 'false')

  await user.type(screen.getByLabelText(/启动代码文件/), 'D:/项目/setup.sas')
  expect(toggle).toBeEnabled()
  await user.click(toggle)
  expect(toggle).toHaveAttribute('aria-checked', 'true')

  await user.click(screen.getByRole('button', { name: '保存项目' }))
  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'save_project')).toHaveLength(1),
  )
  expect(backend.calls.find((call) => call.cmd === 'save_project')?.args).toMatchObject({
    folder: null,
    startupFile: 'D:/项目/setup.sas',
    startupExposesPath: true,
  })
})

it('marks_the_required_field_and_drops_the_optional_labels', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))

  expect(screen.getByText(/带 \* 的为必填项/)).toBeInTheDocument()
  expect(screen.getAllByText('*')).toHaveLength(1)
  expect(screen.getByLabelText(/项目名称/)).toHaveAccessibleName(/项目名称.*必填/)
  expect(screen.queryByText('选填')).toBeNull()
})

it('explains_the_project_folder_beside_its_label_instead_of_in_the_field', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))

  const folder = screen.getByLabelText(/项目文件夹/)
  expect(folder).not.toHaveAttribute('placeholder')

  const field = folder.closest('.field') as HTMLElement
  const help = within(field).getByRole('button', { name: '说明' })
  // The bubble only exists while it is shown, so open it the way a person does.
  await user.hover(help)
  const bubble = document.getElementById(help.getAttribute('aria-describedby') ?? '')
  expect(bubble?.textContent).toMatch(/SASUSER 文件夹/)
})

it('a_typed_project_folder_is_sent_and_clears_back_to_sasuser', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))
  await user.type(screen.getByLabelText(/项目名称/), '项目 A')

  const folder = screen.getByLabelText(/项目文件夹/)
  expect(folder).toHaveValue('')
  await user.type(folder, 'D:/项目/分析')
  expect(folder).toHaveValue('D:/项目/分析')

  await user.click(screen.getByRole('button', { name: '清除' }))
  expect(screen.getByLabelText(/项目文件夹/)).toHaveValue('')

  await user.type(screen.getByLabelText(/项目文件夹/), 'D:/项目/分析')
  await user.click(screen.getByRole('button', { name: '保存项目' }))
  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'save_project')).toHaveLength(1),
  )
  expect(backend.calls.find((call) => call.cmd === 'save_project')?.args).toMatchObject({
    folder: 'D:/项目/分析',
  })
})

it('a_refused_launch_opens_the_form_and_points_at_the_startup_field', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(
    makeView({
      projects: [
        {
          id: 'p1',
          name: '项目 A',
          note: null,
          config: null,
          profile: null,
          folder: null,
          startupFile: 'D:/项目/setup.sas',
          startupExposesPath: false,
        },
      ],
    }),
    {
      sasuser_candidates: () => [],
      launch_project: () => {
        throw { code: 'startupNeedsMacro', detail: 'D:/项目/setup.sas' }
      },
      check_startup_file: () => ({ code: 'startupNeedsMacro', detail: 'D:/项目/setup.sas' }),
    },
  )

  await user.click(await screen.findByRole('button', { name: '启动' }))

  // The form opens on the file the refusal was about, and the reason sits beside
  // that field: one place says it, not a banner and a field at once.
  const startup = await screen.findByLabelText(/启动代码文件/)
  expect(startup).toHaveValue('D:/项目/setup.sas')
  const alerts = await screen.findAllByRole('alert')
  expect(alerts).toHaveLength(1)
  expect(alerts[0]).toHaveTextContent('SASLAUNCHER_STARTUP_FILE')
  expect(backend.calls.filter((call) => call.cmd === 'save_project')).toHaveLength(0)
})

it('migrating_the_startup_script_asks_about_the_path_and_turns_the_switch_on', async () => {
  const user = userEvent.setup()
  let migrated = false
  const { backend } = renderApp(
    makeView({
      projects: [
        {
          id: 'p1',
          name: '项目 A',
          note: null,
          config: null,
          profile: null,
          folder: null,
          startupFile: 'D:/项目/setup.sas',
          startupExposesPath: false,
        },
      ],
    }),
    {
      sasuser_candidates: () => [],
      check_startup_file: () =>
        migrated ? null : { code: 'startupNeedsMacro', detail: 'D:/项目/setup.sas' },
      migrate_startup_file: () => {
        migrated = true
        return null
      },
    },
  )

  await user.click(await screen.findByLabelText('展开 项目 A'))
  const alert = await screen.findByRole('alert')
  const field = alert.closest('.field') as HTMLElement
  await user.click(within(field).getByRole('button', { name: '迁移启动文件' }))

  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'migrate_startup_file')).toHaveLength(1),
  )
  // The migrated script reads the variable the session only provides when the
  // project says so, so the form turns that on by itself.
  expect(backend.calls.find((call) => call.cmd === 'migrate_startup_file')?.args).toEqual({
    path: 'D:/项目/setup.sas',
  })
  const toggle = screen.getByRole('switch', { name: '向会话提供启动文件路径' })
  await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'true'))
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
})

it('migrating_clears_the_warning_when_the_path_switch_is_already_on', async () => {
  const user = userEvent.setup()
  let migrated = false
  const { backend } = renderApp(
    makeView({
      projects: [
        {
          id: 'p1',
          name: '项目 A',
          note: null,
          config: null,
          profile: null,
          folder: null,
          startupFile: 'D:/项目/setup.sas',
          startupExposesPath: true,
        },
      ],
    }),
    {
      sasuser_candidates: () => [],
      check_startup_file: () =>
        migrated ? null : { code: 'startupNeedsMacro', detail: 'D:/项目/setup.sas' },
      migrate_startup_file: () => {
        migrated = true
        return null
      },
    },
  )

  await user.click(await screen.findByLabelText('展开 项目 A'))
  const alert = await screen.findByRole('alert')
  const field = alert.closest('.field') as HTMLElement
  await user.click(within(field).getByRole('button', { name: '迁移启动文件' }))

  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'migrate_startup_file')).toHaveLength(1),
  )
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  expect(screen.getByRole('switch', { name: '向会话提供启动文件路径' })).toHaveAttribute(
    'aria-checked',
    'true',
  )
})

it('migration_rechecks_the_script_instead_of_only_hiding_the_warning', async () => {
  const user = userEvent.setup()
  let migrated = false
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
          startupFile: 'D:/项目/setup.sas',
          startupExposesPath: true,
        },
      ],
    }),
    {
      sasuser_candidates: () => [],
      check_startup_file: () =>
        migrated
          ? { code: 'startupFileMissing', detail: 'D:/项目/setup.sas' }
          : { code: 'startupNeedsMacro', detail: 'D:/项目/setup.sas' },
      migrate_startup_file: () => {
        migrated = true
        return null
      },
    },
  )

  await user.click(await screen.findByLabelText('展开 项目 A'))
  const alert = await screen.findByRole('alert')
  const field = alert.closest('.field') as HTMLElement
  await user.click(within(field).getByRole('button', { name: '迁移启动文件' }))

  await waitFor(() =>
    expect(screen.getByRole('alert')).toHaveTextContent('项目的启动代码文件不存在'),
  )
})

it('a_startup_file_that_locates_itself_is_reported_beside_the_field', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
    check_startup_file: (args) =>
      args?.path === 'D:/项目/setup.sas'
        ? { code: 'startupNeedsMacro', detail: 'D:/项目/setup.sas' }
        : null,
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))
  await user.type(screen.getByLabelText(/项目名称/), '项目 A')
  const startup = screen.getByLabelText(/启动代码文件/)
  await user.type(startup, 'D:/项目/setup.sas')

  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent('SASLAUNCHER_STARTUP_FILE')

  await user.click(screen.getByRole('button', { name: '保存项目' }))

  expect(backend.calls.filter((call) => call.cmd === 'save_project')).toHaveLength(0)
  expect(startup).toHaveFocus()
})

it('a_new_project_inherits_the_detected_user_folder_by_default', async () => {
  const user = userEvent.setup()
  const folder = 'C:\\Users\\me\\Documents\\My SAS Files\\9.4'
  const { backend } = renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [
      {
        path: folder,
        version: '9.4',
        files: 2,
        present: { interface: 2, environment: 0, templates: 0 },
        modified: 0,
      },
    ],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))
  await user.type(screen.getByLabelText(/项目名称/), '项目 A')
  expect(await screen.findByText(/将继承 2 个文件/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '保存项目' }))

  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'save_project')).toHaveLength(1),
  )
  expect(backend.calls.find((call) => call.cmd === 'save_project')?.args).toEqual({
    id: null,
    name: '项目 A',
    note: null,
    config: null,
    profile: {
      kind: 'sasUser',
      path: folder,
      layers: { interface: true, environment: true, templates: false },
    },
    folder: null,
    startupFile: null,
    startupExposesPath: false,
  })
})

it('a_missing_user_folder_still_creates_the_project_in_a_clean_environment', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))
  await user.type(screen.getByLabelText(/项目名称/), '项目 A')
  await user.click(screen.getByRole('button', { name: '保存项目' }))

  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'save_project')).toHaveLength(1),
  )
  const sent = backend.calls.find((call) => call.cmd === 'save_project')?.args?.profile
  expect((sent as { kind: string } | undefined)?.kind).toBe('fresh')
})

it('the_user_folder_group_is_named_without_the_sasuser_suffix', async () => {
  const user = userEvent.setup()
  const folder = 'C:\\Users\\me\\Documents\\My SAS Files\\9.4'
  renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [
      {
        path: folder,
        version: '9.4',
        files: 4,
        present: { interface: 2, environment: 1, templates: 1 },
        modified: 1_700_000_000_000,
      },
    ],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))

  expect(await screen.findByText('用户偏好')).toBeInTheDocument()
  expect(screen.queryByText('用户偏好（SASUSER）')).not.toBeInTheDocument()
  expect(screen.getByRole('combobox', { name: '继承我的 SAS 用户目录' })).toHaveTextContent(folder)
  expect(screen.queryByText(/来自/)).not.toBeInTheDocument()
  // Four catalogs exist, but the ODS templates stay behind: the count must
  // promise what the snapshot will really hold, not what the folder holds.
  expect(
    await screen.findByText(/^将继承 3 个文件 · 修改于 /),
    'the copy names the files the chosen layers carry',
  ).toBeInTheDocument()
})

it('a_disabled_snapshot_card_says_why_it_cannot_be_used', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))

  expect(await screen.findByText('没有已保存过会话设置的配置')).toBeInTheDocument()
})

it('a_user_folder_card_without_candidates_offers_browsing_inside_the_card', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))

  // With nothing detected the card stays selectable, because browsing can still
  // supply the folder; the link then lives inside the card that owns the path.
  const card = await screen.findByRole('radio', { name: /继承我的 SAS 用户目录/ })
  expect(card).not.toHaveAttribute('aria-disabled', 'true')

  await user.click(card)

  expect(within(card).getByText('未找到 My SAS Files 下的用户偏好目录')).toBeInTheDocument()
  expect(within(card).getByRole('button', { name: '选择文件夹' })).toBeInTheDocument()
})

it('the_layer_choices_belong_to_the_inheriting_card_only', async () => {
  const user = userEvent.setup()
  const folder = 'C:\\Users\\me\\Documents\\My SAS Files\\9.4'
  renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [
      {
        path: folder,
        version: '9.4',
        files: 4,
        present: { interface: 2, environment: 1, templates: 1 },
        modified: 1_700_000_000_000,
      },
    ],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))

  // The interface layer cannot be turned off, so it is a sentence, not a tick:
  // exactly the two optional layers have a tick box.
  expect(
    await screen.findByText(/窗口布局、功能键、菜单与资源管理器视图会沿用/),
  ).toBeInTheDocument()
  expect(screen.getByText('还可以带上：')).toBeInTheDocument()
  expect(
    screen.getByRole('checkbox', { name: '环境（库分配、Explorer 选项、打印设置）' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: 'ODS 模板与样式' })).toBeInTheDocument()
  expect(screen.getAllByRole('checkbox')).toHaveLength(2)

  await user.click(screen.getByRole('radio', { name: /不使用已有偏好/ }))

  expect(screen.queryByText(/窗口布局、功能键、菜单与资源管理器视图会沿用/)).not.toBeInTheDocument()
  expect(screen.queryByRole('checkbox', { name: /环境/ })).not.toBeInTheDocument()
  expect(screen.queryByRole('checkbox', { name: 'ODS 模板与样式' })).not.toBeInTheDocument()
})

it('name_is_required_and_trimmed', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))
  const name = screen.getByLabelText(/项目名称/)
  await user.type(name, '   ')
  await user.click(screen.getByRole('button', { name: '保存项目' }))

  expect(screen.getByText('请填写项目名称')).toBeInTheDocument()
  expect(backend.calls.some((call) => call.cmd === 'save_project')).toBe(false)

  await user.clear(name)
  await user.type(name, '  项目 A  ')
  await user.click(screen.getByRole('button', { name: '保存项目' }))

  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'save_project')).toHaveLength(1),
  )
  expect(backend.calls.find((call) => call.cmd === 'save_project')?.args).toEqual({
    id: null,
    name: '项目 A',
    note: null,
    config: null,
    profile: { kind: 'fresh', layers: { interface: true, environment: true, templates: false } },
    folder: null,
    startupFile: null,
    startupExposesPath: false,
  })
})

it('batch_launch_sends_selected_ids', async () => {
  const user = userEvent.setup()
  const view = makeView({
    configs: [builtIn('u8', 'UTF-8', 'zh_CN')],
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
      {
        folder: null,
        startupFile: null,
        startupExposesPath: false,
        id: 'p2',
        name: '项目 B',
        note: null,
        config: { kind: 'builtIn', code: 'u8' },
        profile: null,
      },
    ],
  })
  const { backend } = renderApp(view, { launch_batch: () => [] as BatchResult[] })

  await user.click(await screen.findByRole('checkbox', { name: '选择项目 项目 A' }))
  await user.click(screen.getByRole('checkbox', { name: '选择项目 项目 B' }))
  await user.click(screen.getByRole('button', { name: /启动所选/ }))

  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'launch_batch')).toHaveLength(1),
  )
  expect(backend.calls.find((call) => call.cmd === 'launch_batch')?.args).toEqual({
    ids: ['p1', 'p2'],
  })
})

it('a_running_project_is_marked_and_offers_its_window_instead_of_a_launch', async () => {
  const user = userEvent.setup()
  const view = makeView({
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
    sessions: [makeSession({ id: 's1', name: '项目 A', projectId: 'p1', status: 'running' })],
  })
  const { backend } = renderApp(view)

  const heading = await screen.findByRole('heading', { name: /项目 A\s+运行中/ })
  expect(within(heading).getByText('运行中')).toHaveClass('project-status')
  expect(screen.queryByRole('button', { name: '运行中' })).not.toBeInTheDocument()

  // A running project cannot be launched again, so the button it already has
  // becomes the way to its window.
  await user.click(screen.getByRole('button', { name: '切到窗口' }))

  expect(backend.calls.filter((call) => call.cmd === 'launch_project')).toHaveLength(0)
  expect(backend.calls.filter((call) => call.cmd === 'focus_session')).toEqual([
    { cmd: 'focus_session', args: { id: 's1' } },
  ])
  expect(screen.getByRole('checkbox', { name: '选择项目 项目 A' })).toBeEnabled()
})

it('an_idle_project_still_launches_from_its_row', async () => {
  const user = userEvent.setup()
  const view = makeView({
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
  })
  const { backend } = renderApp(view, {
    launch_project: () => makeSession({ id: 's1', projectId: 'p1' }),
  })

  await user.click(await screen.findByRole('button', { name: '启动' }))

  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'launch_project')).toHaveLength(1),
  )
  expect(backend.calls.find((call) => call.cmd === 'launch_project')?.args).toEqual({ id: 'p1' })
})

it('a_failed_save_explains_itself_next_to_the_buttons', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
    save_project: () => {
      throw { code: 'unexpected', detail: 'profile busy' }
    },
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))
  await user.type(screen.getByLabelText(/项目名称/), '项目 A')
  await user.click(screen.getByRole('button', { name: '保存项目' }))

  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent('profile busy')
  // It belongs to the form, not to a banner above the page.
  expect(alert.closest('.edit-panel')).not.toBeNull()
  expect(document.querySelector('.content > .banner')).toBeNull()
})

it('a_failed_launch_explains_itself_on_the_project_row', async () => {
  const user = userEvent.setup()
  const project = {
    id: 'p1',
    name: '项目 A',
    note: null,
    config: null,
    profile: null,
    folder: null,
    startupFile: null,
    startupExposesPath: false,
  }
  renderApp(makeView({ projects: [project] }), {
    launch_project: () => {
      throw { code: 'unexpected', detail: 'exe missing' }
    },
  })

  await user.click(await screen.findByRole('button', { name: '启动' }))

  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent('exe missing')
  // The failure belongs to that row, not to the top of the page.
  expect(alert.classList.contains('card-notice')).toBe(true)
  expect(alert.closest('.project-card')).not.toBeNull()
})

it('a_failed_batch_marks_each_row_and_leaves_the_page_clear', async () => {
  const user = userEvent.setup()
  const view = makeView({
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
      {
        id: 'p2',
        name: '项目 B',
        note: null,
        config: null,
        profile: null,
        folder: null,
        startupFile: null,
        startupExposesPath: false,
      },
    ],
  })
  const { backend } = renderApp(view, {
    launch_batch: () =>
      [
        { id: 'p1', name: '项目 A', status: 'failed', reason: { code: 'projectRunning' } },
        { id: 'p2', name: '项目 B', status: 'started', reason: null },
      ] as BatchResult[],
  })

  await user.click(await screen.findByRole('checkbox', { name: '选择项目 项目 A' }))
  await user.click(screen.getByRole('checkbox', { name: '选择项目 项目 B' }))
  await user.click(screen.getByRole('button', { name: /启动所选/ }))

  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'launch_batch')).toHaveLength(1),
  )
  const failedRow = (await screen.findByText('项目 A')).closest('.project-card') as HTMLElement
  expect(within(failedRow).getByRole('alert')).toHaveTextContent('仍在运行')
  // The batch cannot open the form for every refused project, so the row has
  // to say where the repair starts.
  expect(failedRow).toHaveTextContent('展开该项目后再处理')
  const cleanRow = (await screen.findByText('项目 B')).closest('.project-card') as HTMLElement
  expect(within(cleanRow).queryByRole('alert')).toBeNull()
})

it('another_projects_success_keeps_a_rows_error', async () => {
  const user = userEvent.setup()
  const view = makeView({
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
      {
        id: 'p2',
        name: '项目 B',
        note: null,
        config: null,
        profile: null,
        folder: null,
        startupFile: null,
        startupExposesPath: false,
      },
    ],
  })
  let calls = 0
  renderApp(view, {
    launch_project: (args) => {
      calls += 1
      if (args?.id === 'p1') throw { code: 'unexpected', detail: 'exe missing' }
      return makeSession({ id: 's2', projectId: 'p2' })
    },
  })

  const rowA = (await screen.findByText('项目 A')).closest('.project-card') as HTMLElement
  await user.click(within(rowA).getByRole('button', { name: '启动' }))
  expect(await within(rowA).findByRole('alert')).toHaveTextContent('exe missing')

  const rowB = (await screen.findByText('项目 B')).closest('.project-card') as HTMLElement
  await user.click(within(rowB).getByRole('button', { name: '启动' }))

  await waitFor(() => expect(calls).toBe(2))
  // Launching B must not wipe the message that belongs to A.
  expect(within(rowA).getByRole('alert')).toHaveTextContent('exe missing')
})

it('a_failed_delete_keeps_the_confirmation_open_and_says_why', async () => {
  const user = userEvent.setup()
  const project = {
    id: 'p1',
    name: '项目 A',
    note: null,
    config: null,
    profile: null,
    folder: null,
    startupFile: null,
    startupExposesPath: false,
  }
  renderApp(makeView({ projects: [project] }), {
    delete_project: () => {
      throw { code: 'unexpected', detail: 'still running' }
    },
  })

  await user.click(await screen.findByRole('button', { name: '删除 项目 A' }))
  const dialog = await screen.findByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: '删除' }))

  const alert = await within(dialog).findByRole('alert')
  expect(alert).toHaveTextContent('still running')
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

it('a_notice_brings_itself_into_view', async () => {
  const user = userEvent.setup()
  const scrolled = vi.fn()
  Element.prototype.scrollIntoView = scrolled
  renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
    save_project: () => {
      throw { code: 'unexpected', detail: 'still busy' }
    },
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))
  await user.type(screen.getByLabelText(/项目名称/), '项目 A')
  await user.click(screen.getByRole('button', { name: '保存项目' }))

  await screen.findByRole('alert')
  expect(scrolled).toHaveBeenCalled()
})

it('a_saved_project_reports_in_a_toast_once_the_form_closes', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }), {
    sasuser_candidates: () => [],
  })

  await user.click(await screen.findByRole('button', { name: '新建项目' }))
  await user.type(screen.getByLabelText(/项目名称/), '项目 A')
  await user.click(screen.getByRole('button', { name: '保存项目' }))

  const status = await screen.findByRole('status')
  expect(status).toHaveTextContent('项目已保存')
  // The receipt does not sit at the top of the page: the form has closed and the list
  // itself shows the result.
  expect(status.classList.contains('toasts')).toBe(true)
  expect(document.querySelector('.page-notice')).toBeNull()
  // The form unmounts only after the collapse animation, so "not visible" is async.
  await waitFor(() => expect(screen.queryByLabelText(/项目名称/)).not.toBeInTheDocument())
})

const projectRow = (id: string, name: string) => ({
  id,
  name,
  note: null,
  config: null,
  profile: null,
  folder: null,
  startupFile: null,
  startupExposesPath: false,
})

it('reports a launch in a toast, not in the page banner', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ projects: [projectRow('p1', '项目 A')] }), {
    launch_project: () => makeSession({ id: 's1', projectId: 'p1', name: '项目 A' }),
  })

  await user.click(await screen.findByRole('button', { name: '启动' }))

  const status = await screen.findByRole('status')
  expect(status).toHaveTextContent('已启动「项目 A」。')
  expect(status.classList.contains('toasts')).toBe(true)
  // A receipt keeps the unmarked toast with its check icon.
  const toast = status.querySelector('.toast')
  expect(toast?.getAttribute('class')).toBe('toast')
  expect(toast?.querySelector('svg')?.getAttribute('class')).toContain('lucide-check')
  expect(document.querySelector('.page-notice')).toBeNull()
})

it('a_toast_folds_away_after_five_seconds', async () => {
  renderApp(makeView({ projects: [projectRow('p1', '项目 A')] }), {
    launch_project: () => makeSession({ id: 's1', projectId: 'p1', name: '项目 A' }),
  })
  const launch = await screen.findByRole('button', { name: '启动' })

  vi.useFakeTimers()
  try {
    await act(async () => launch.click())
    expect(screen.getByText('已启动「项目 A」。')).toBeInTheDocument()

    await act(async () => vi.advanceTimersByTime(4999))
    expect(screen.getByText('已启动「项目 A」。')).toBeInTheDocument()

    // It collapses its height before unmounting, out of reach of keyboard and reader.
    await act(async () => vi.advanceTimersByTime(1))
    const slot = document.querySelector('.toasts .row-slot[data-state="exit"]')
    expect(slot).not.toBeNull()
    expect(slot).toHaveAttribute('aria-hidden', 'true')
    expect(slot).toHaveTextContent('已启动「项目 A」。')

    await act(async () => vi.advanceTimersByTime(300))
    expect(screen.queryByText('已启动「项目 A」。')).toBeNull()
  } finally {
    vi.useRealTimers()
  }
})

it('keeps_a_toast_on_screen_while_it_is_hovered', async () => {
  renderApp(makeView({ projects: [projectRow('p1', '项目 A')] }), {
    launch_project: () => makeSession({ id: 's1', projectId: 'p1', name: '项目 A' }),
  })
  const launch = await screen.findByRole('button', { name: '启动' })

  vi.useFakeTimers()
  try {
    await act(async () => launch.click())
    const toast = screen.getByText('已启动「项目 A」。').closest('.toast')
    expect(toast).not.toBeNull()

    await act(async () => fireEvent.mouseEnter(toast as Element))
    await act(async () => vi.advanceTimersByTime(6000))
    expect(screen.getByText('已启动「项目 A」。')).toBeInTheDocument()

    await act(async () => fireEvent.mouseLeave(toast as Element))
    await act(async () => vi.advanceTimersByTime(5000))
    await act(async () => vi.advanceTimersByTime(300))
    expect(screen.queryByText('已启动「项目 A」。')).toBeNull()
  } finally {
    vi.useRealTimers()
  }
})

it('a_toast_offers_nothing_to_click', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ projects: [projectRow('p1', '项目 A')] }), {
    launch_project: () => makeSession({ id: 's1', projectId: 'p1', name: '项目 A' }),
  })

  await user.click(await screen.findByRole('button', { name: '启动' }))
  const toast = (await screen.findByText('已启动「项目 A」。')).closest('.toast')
  expect(toast).not.toBeNull()

  expect(within(toast as HTMLElement).queryByRole('button')).toBeNull()
})

it('one_batch_launch_sums_up_how_many_projects_started', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ projects: [projectRow('p1', '项目 A'), projectRow('p2', '项目 B')] }), {
    launch_batch: () =>
      [
        { id: 'p1', name: '项目 A', status: 'started', reason: null },
        { id: 'p2', name: '项目 B', status: 'started', reason: null },
      ] as BatchResult[],
  })

  await user.click(await screen.findByRole('checkbox', { name: '选择项目 项目 A' }))
  await user.click(screen.getByRole('checkbox', { name: '选择项目 项目 B' }))
  await user.click(screen.getByRole('button', { name: /启动所选/ }))

  expect(await screen.findByText('已启动 2 个项目。')).toBeInTheDocument()
  expect(document.querySelectorAll('.toast')).toHaveLength(1)
})

it('a_batch_that_started_one_project_names_it', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ projects: [projectRow('p1', '项目 A')] }), {
    launch_batch: () =>
      [{ id: 'p1', name: '项目 A', status: 'started', reason: null }] as BatchResult[],
  })

  await user.click(await screen.findByRole('checkbox', { name: '选择项目 项目 A' }))
  await user.click(screen.getByRole('button', { name: /启动所选/ }))

  expect(await screen.findByText('已启动「项目 A」。')).toBeInTheDocument()
})

it('a_failed_launch_stays_on_its_row_and_raises_no_toast', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ projects: [projectRow('p1', '项目 A')] }), {
    launch_project: () => {
      throw { code: 'unexpected', detail: 'exe missing' }
    },
  })

  await user.click(await screen.findByRole('button', { name: '启动' }))

  const alert = await screen.findByRole('alert')
  expect(alert.classList.contains('card-notice')).toBe(true)
  expect(document.querySelectorAll('.toast')).toHaveLength(0)
})

it('a_running_project_cannot_be_deleted', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(
    makeView({
      projects: [projectRow('p1', '项目 A')],
      sessions: [makeSession({ id: 's1', name: '项目 A', projectId: 'p1', status: 'running' })],
    }),
  )

  const remove = await screen.findByRole('button', { name: '删除 项目 A' })
  expect(remove).toBeDisabled()
  await user.click(remove)
  expect(backend.calls.filter((call) => call.cmd === 'delete_project')).toHaveLength(0)
  // A running session blocks deleting, not opening the form.
  expect(screen.getByRole('button', { name: '展开 项目 A' })).toBeEnabled()
})

it('an_idle_project_deletes_from_its_row', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ projects: [projectRow('p1', '项目 A')] }), {
    delete_project: (_args, current) => {
      current.setView({ ...current.view, projects: [] })
      return current.view
    },
  })

  await user.click(await screen.findByRole('button', { name: '删除 项目 A' }))
  const dialog = await screen.findByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: '删除' }))

  await waitFor(() => expect(screen.queryByRole('button', { name: '删除 项目 A' })).toBeNull())
  expect(backend.calls.find((call) => call.cmd === 'delete_project')?.args).toEqual({ id: 'p1' })
})

it('a_deleted_row_fades_out_before_it_leaves_the_list', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ projects: [projectRow('p1', '项目 A')] }), {
    delete_project: (_args, current) => {
      current.setView({ ...current.view, projects: [] })
      return current.view
    },
  })

  await user.click(await screen.findByRole('button', { name: '删除 项目 A' }))
  const dialog = await screen.findByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: '删除' }))

  const leaving = await waitFor(() => {
    const slot = document.querySelector('.row-slot[data-state="exit"]')
    expect(slot).not.toBeNull()
    return slot as HTMLElement
  })
  // An exiting row still paints, but it is already closed to keyboard and screen reader.
  expect(leaving).toHaveAttribute('aria-hidden', 'true')
  expect(leaving.textContent).toContain('项目 A')
  expect(screen.queryByRole('button', { name: '删除 项目 A' })).toBeNull()

  await waitFor(() => expect(document.querySelector('.row-slot[data-state="exit"]')).toBeNull())
})

it('a_running_project_locks_the_profile_choice_but_not_the_name', async () => {
  const user = userEvent.setup()
  const folder = 'C:/Users/me/Documents/My SAS Files/9.4'
  const view = makeView({
    projects: [
      {
        id: 'p1',
        name: '项目 A',
        note: null,
        config: null,
        profile: {
          origin: { kind: 'sasUser', path: folder },
          layers: { interface: true, environment: true, templates: false },
          files: 2,
          missing: 0,
        },
        folder: null,
        startupFile: null,
        startupExposesPath: false,
      },
    ],
    sessions: [makeSession({ id: 's1', name: '项目 A', projectId: 'p1', status: 'running' })],
  })
  renderApp(view, {
    sasuser_candidates: () => [
      {
        path: folder,
        version: '9.4',
        files: 2,
        present: { interface: 1, environment: 1, templates: 0 },
        modified: 0,
      },
    ],
  })

  await user.click(await screen.findByRole('button', { name: '展开 项目 A' }))

  expect(await screen.findByText(/用户设置来源与层暂不能修改/)).toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: /^环境/ })).toBeDisabled()
  expect(screen.getByRole('checkbox', { name: /^ODS 模板/ })).toBeDisabled()
  expect(screen.getByLabelText(/项目名称/)).toBeEnabled()
  expect(screen.getByRole('button', { name: '保存项目' })).toBeEnabled()
})

function nameFields() {
  return document.querySelectorAll('.inline-project-editor-content input[name="name"]')
}

it('clicking_a_project_row_opens_its_form_and_clicking_it_again_closes_it', async () => {
  const user = userEvent.setup()
  renderApp(
    makeView({
      configs: [builtIn('u8', 'UTF-8', 'zh_CN')],
      projects: [projectRow('p1', '项目 A')],
    }),
    { sasuser_candidates: () => [] },
  )

  const open = await screen.findByRole('button', { name: '展开 项目 A' })
  expect(open).toHaveAttribute('aria-expanded', 'false')

  await user.click(open)

  expect(await screen.findByLabelText(/项目名称/)).toHaveDisplayValue('项目 A')
  // One entry into the toggle now: the row's title carries the disclosure, and a second
  // control would give the same action a second name.
  const collapse = screen.getByRole('button', { name: '收起 项目 A' })
  expect(collapse).toHaveAttribute('aria-expanded', 'true')
  expect(screen.queryByRole('button', { name: '编辑 项目 A' })).not.toBeInTheDocument()

  await user.click(collapse)

  expect(collapse).toHaveAttribute('aria-expanded', 'false')
  await waitFor(() => expect(screen.queryByLabelText(/项目名称/)).not.toBeInTheDocument())
  expect(screen.getByRole('button', { name: '展开 项目 A' })).toHaveFocus()
})

it('opening_another_project_closes_the_one_before_it', async () => {
  const user = userEvent.setup()
  renderApp(
    makeView({
      configs: [builtIn('u8', 'UTF-8', 'zh_CN')],
      projects: [projectRow('p1', '项目 A'), projectRow('p2', '项目 B')],
    }),
    { sasuser_candidates: () => [] },
  )

  await user.click(await screen.findByRole('button', { name: '展开 项目 A' }))
  expect(await screen.findByLabelText(/项目名称/)).toHaveDisplayValue('项目 A')

  await user.click(screen.getByRole('button', { name: '展开 项目 B' }))

  // One-at-a-time accordion: the closing card animates out, so two forms briefly coexist.
  await waitFor(() => expect(nameFields()).toHaveLength(1))
  expect(screen.getByLabelText(/项目名称/)).toHaveDisplayValue('项目 B')
  expect(screen.getByRole('button', { name: '展开 项目 A' })).toHaveAttribute(
    'aria-expanded',
    'false',
  )
})

it('collapsing_a_row_throws_away_the_unsaved_edits', async () => {
  const user = userEvent.setup()
  renderApp(
    makeView({
      configs: [builtIn('u8', 'UTF-8', 'zh_CN')],
      projects: [projectRow('p1', '项目 A')],
    }),
    { sasuser_candidates: () => [] },
  )

  await user.click(await screen.findByRole('button', { name: '展开 项目 A' }))
  const name = await screen.findByLabelText(/项目名称/)
  await user.clear(name)
  await user.type(name, '改过的名字')
  expect(name).toHaveDisplayValue('改过的名字')

  await user.click(screen.getByRole('button', { name: '收起 项目 A' }))
  await waitFor(() => expect(screen.queryByLabelText(/项目名称/)).not.toBeInTheDocument())

  await user.click(screen.getByRole('button', { name: '展开 项目 A' }))
  expect(await screen.findByLabelText(/项目名称/)).toHaveDisplayValue('项目 A')
})

it('cancelling_from_the_form_returns_focus_to_the_row_toggle', async () => {
  const user = userEvent.setup()
  renderApp(
    makeView({
      configs: [builtIn('u8', 'UTF-8', 'zh_CN')],
      projects: [projectRow('p1', '项目 A')],
    }),
    { sasuser_candidates: () => [] },
  )

  await user.click(await screen.findByRole('button', { name: '展开 项目 A' }))
  await screen.findByLabelText(/项目名称/)

  await user.click(screen.getByRole('button', { name: '取消' }))

  await waitFor(() => expect(screen.queryByLabelText(/项目名称/)).not.toBeInTheDocument())
  expect(screen.getByRole('button', { name: '展开 项目 A' })).toHaveFocus()
})

it('the_row_checkbox_selects_without_opening_the_form', async () => {
  const user = userEvent.setup()
  renderApp(
    makeView({
      configs: [builtIn('u8', 'UTF-8', 'zh_CN')],
      projects: [projectRow('p1', '项目 A')],
    }),
    { sasuser_candidates: () => [] },
  )

  await user.click(await screen.findByRole('checkbox', { name: '选择项目 项目 A' }))

  expect(screen.queryByLabelText(/项目名称/)).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: '展开 项目 A' })).toHaveAttribute(
    'aria-expanded',
    'false',
  )
})

/** contract: A backend that applies the order it was handed, the way the real command does. */
function applyingReorder(args: Record<string, unknown> | undefined, backend: Backend) {
  const ids = (args?.ids ?? []) as string[]
  const byId = new Map(backend.view.projects.map((project) => [project.id, project]))
  const next = { ...backend.view, projects: ids.map((id) => byId.get(id)!) }
  backend.setView(next)
  return next
}

function gripNames() {
  return screen
    .getAllByRole('button', { name: /调整顺序/ })
    .map((grip) => grip.getAttribute('aria-label'))
}

/**
 * contract: jsdom has no layout, so the rows, the list and the shell scroller are
 * given the geometry the stylesheet would produce: 40px rows on a 50px pitch
 * (one index may be taller, pushing the rows below it down) inside a 300px
 * viewport over the given content height. Returns the restore.
 */
function stubDragGeometry(scrollHeight: number, tall?: { index: number; height: number }) {
  const plainRect = (top: number, height: number) =>
    ({
      x: 0,
      y: top,
      width: 300,
      height,
      top,
      bottom: top + height,
      left: 0,
      right: 300,
    }) as unknown as DOMRect
  const originalRect = HTMLElement.prototype.getBoundingClientRect
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    if (this.classList.contains('cards') || this.tagName === 'MAIN') return plainRect(0, 300)
    const parent = this.parentElement
    if (parent?.classList.contains('cards')) {
      const index = [...parent.children].indexOf(this)
      const top = tall && index > tall.index ? index * 50 + (tall.height - 40) : index * 50
      return plainRect(top, index === tall?.index ? tall.height : 40)
    }
    return plainRect(0, 0)
  }
  const originalCapture = HTMLElement.prototype.setPointerCapture
  HTMLElement.prototype.setPointerCapture = () => {}
  const originalAnimate = Element.prototype.animate
  Element.prototype.animate = (() => ({
    cancel: () => {},
  })) as unknown as typeof Element.prototype.animate
  const originalGetAnimations = Element.prototype.getAnimations
  Element.prototype.getAnimations = () => []
  const main = document.querySelector('main') as HTMLElement
  Object.defineProperty(main, 'clientHeight', { configurable: true, value: 300 })
  Object.defineProperty(main, 'scrollHeight', { configurable: true, value: scrollHeight })
  return () => {
    HTMLElement.prototype.getBoundingClientRect = originalRect
    HTMLElement.prototype.setPointerCapture = originalCapture
    Element.prototype.animate = originalAnimate
    Element.prototype.getAnimations = originalGetAnimations
    Reflect.deleteProperty(main, 'clientHeight')
    Reflect.deleteProperty(main, 'scrollHeight')
  }
}

it('holding a drag at the bottom edge scrolls the list and drops past the first screen', async () => {
  const { backend } = renderApp(
    makeView({
      projects: Array.from({ length: 20 }, (_, i) => projectRow(`p${i + 1}`, `项目 ${i + 1}`)),
    }),
    { reorder_projects: applyingReorder },
  )
  const grips = await screen.findAllByRole('button', { name: /调整顺序/ })
  expect(grips).toHaveLength(20)

  const restoreGeometry = stubDragGeometry(1000)
  const container = document.querySelector('.cards') as HTMLElement
  const main = document.querySelector('main') as HTMLElement

  vi.useFakeTimers()
  try {
    fireEvent.pointerDown(grips[0], { pointerId: 1, button: 0, clientY: 10 })
    fireEvent.pointerMove(container, { pointerId: 1, clientY: 290 })
    await act(async () => {
      vi.advanceTimersByTime(250)
    })
    expect(main.scrollTop).toBeGreaterThan(60)

    fireEvent.pointerUp(container, { pointerId: 1, clientY: 290 })
    await act(async () => {})
    const reorder = backend.calls.filter((call) => call.cmd === 'reorder_projects')
    expect(reorder).toHaveLength(1)
    const ids = reorder[0].args?.ids as string[]
    // The first screenful holds six rows; the drop lands past it.
    expect(ids.indexOf('p1')).toBeGreaterThan(5)
  } finally {
    vi.useRealTimers()
    restoreGeometry()
  }
})

it('holding a drag at the bottom edge stops at the true bottom of the list', async () => {
  const { backend } = renderApp(
    makeView({
      projects: Array.from({ length: 20 }, (_, i) => projectRow(`p${i + 1}`, `项目 ${i + 1}`)),
    }),
    { reorder_projects: applyingReorder },
  )
  const grips = await screen.findAllByRole('button', { name: /调整顺序/ })
  expect(grips).toHaveLength(20)

  // A scrollHeight far beyond the content stands in for the range the dragged
  // row's own transform keeps extending in a real browser: the stop has to
  // come from the frozen geometry, not from the live scrollable size.
  const restoreGeometry = stubDragGeometry(100000)
  const container = document.querySelector('.cards') as HTMLElement
  const main = document.querySelector('main') as HTMLElement

  vi.useFakeTimers()
  try {
    fireEvent.pointerDown(grips[0], { pointerId: 1, button: 0, clientY: 10 })
    fireEvent.pointerMove(container, { pointerId: 1, clientY: 290 })
    await act(async () => {
      vi.advanceTimersByTime(3000)
    })
    // The last row ends at 990px of content in a 300px viewport: 690px of travel.
    expect(main.scrollTop).toBe(690)
    const stopped = main.scrollTop
    await act(async () => {
      vi.advanceTimersByTime(500)
    })
    expect(main.scrollTop).toBe(stopped)

    fireEvent.pointerUp(container, { pointerId: 1, clientY: 290 })
    await act(async () => {})
    expect(backend.calls.filter((call) => call.cmd === 'reorder_projects')).toHaveLength(1)
  } finally {
    vi.useRealTimers()
    restoreGeometry()
  }
})

it('the drop line moves below the last card when the pointer passes the bottom of the list', async () => {
  const { backend } = renderApp(
    makeView({
      projects: Array.from({ length: 20 }, (_, i) => projectRow(`p${i + 1}`, `项目 ${i + 1}`)),
    }),
    { reorder_projects: applyingReorder },
  )
  const grips = await screen.findAllByRole('button', { name: /调整顺序/ })
  expect(grips).toHaveLength(20)

  const restoreGeometry = stubDragGeometry(1000)
  const container = document.querySelector('.cards') as HTMLElement

  vi.useFakeTimers()
  try {
    fireEvent.pointerDown(grips[0], { pointerId: 1, button: 0, clientY: 10 })
    fireEvent.pointerMove(container, { pointerId: 1, clientY: 1000 })
    // Past the last row bottom (990px): the line sits below the shifted last card.
    expect(container.querySelector('.drop-line')).not.toBeNull()
    expect(container.style.getPropertyValue('--drop-y')).toBe('950px')
    fireEvent.pointerUp(container, { pointerId: 1, clientY: 1000 })
    await act(async () => {})
    expect(backend.calls.filter((call) => call.cmd === 'reorder_projects')).toHaveLength(1)

    // Dragging the last row itself past the end still shows the end line.
    const lastGrips = screen.getAllByRole('button', { name: /调整顺序/ })
    fireEvent.pointerDown(lastGrips[19], { pointerId: 1, button: 0, clientY: 960 })
    fireEvent.pointerMove(container, { pointerId: 1, clientY: 1000 })
    expect(container.querySelector('.drop-line')).not.toBeNull()
    expect(container.style.getPropertyValue('--drop-y')).toBe('1000px')
    fireEvent.pointerUp(container, { pointerId: 1, clientY: 1000 })
    await act(async () => {})
    expect(backend.calls.filter((call) => call.cmd === 'reorder_projects')).toHaveLength(1)
  } finally {
    vi.useRealTimers()
    restoreGeometry()
  }
})

it('the drop line sits below a tall card when a drag crosses it', async () => {
  const { backend } = renderApp(
    makeView({
      projects: Array.from({ length: 20 }, (_, i) => projectRow(`p${i + 1}`, `项目 ${i + 1}`)),
    }),
    { reorder_projects: applyingReorder },
  )
  const grips = await screen.findAllByRole('button', { name: /调整顺序/ })
  expect(grips).toHaveLength(20)

  // Row 6 (index 5) is 100px tall against the 50px pitch the drag shifts by:
  // crossing its middle must put the line below its shifted bottom, not inside it.
  const restoreGeometry = stubDragGeometry(2000, { index: 5, height: 100 })
  const container = document.querySelector('.cards') as HTMLElement

  vi.useFakeTimers()
  try {
    fireEvent.pointerDown(grips[0], { pointerId: 1, button: 0, clientY: 10 })
    // The tall row spans 250..350; past its middle (300) the target is that row.
    fireEvent.pointerMove(container, { pointerId: 1, clientY: 310 })
    expect(container.querySelector('.drop-line')).not.toBeNull()
    // Shifted bottom (300) plus the 10px row gap, in list-local coordinates.
    expect(container.style.getPropertyValue('--drop-y')).toBe('310px')
    fireEvent.pointerUp(container, { pointerId: 1, clientY: 310 })
    await act(async () => {})
    expect(backend.calls.filter((call) => call.cmd === 'reorder_projects')).toHaveLength(1)
  } finally {
    vi.useRealTimers()
    restoreGeometry()
  }
})

it('the grip moves its project one row at a time and names where it now sits', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(
    makeView({
      projects: [
        projectRow('p1', '项目 A'),
        projectRow('p2', '项目 B'),
        projectRow('p3', '项目 C'),
      ],
    }),
    { reorder_projects: applyingReorder },
  )

  const grips = await screen.findAllByRole('button', { name: /调整顺序/ })
  expect(grips).toHaveLength(3)
  // The position lives in the name, so a screen reader hears where the row sits without
  // a live region announcing every keypress.
  expect(grips[0]).toHaveAccessibleName('拖动 项目 A 调整顺序，当前第 1 项，共 3 项')

  grips[0].focus()
  await user.keyboard('{ArrowDown}')

  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'reorder_projects')).toHaveLength(1),
  )
  expect(backend.calls.at(-1)?.args).toEqual({ ids: ['p2', 'p1', 'p3'] })
  await waitFor(() =>
    expect(gripNames()).toEqual([
      '拖动 项目 B 调整顺序，当前第 1 项，共 3 项',
      '拖动 项目 A 调整顺序，当前第 2 项，共 3 项',
      '拖动 项目 C 调整顺序，当前第 3 项，共 3 项',
    ]),
  )
  // Focus rides along with the row it moved, or the next arrow press would hit nothing.
  expect(screen.getAllByRole('button', { name: /调整顺序/ })[1]).toHaveFocus()
})

it('home and end take a project to the ends of the list', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(
    makeView({
      projects: [
        projectRow('p1', '项目 A'),
        projectRow('p2', '项目 B'),
        projectRow('p3', '项目 C'),
      ],
    }),
    { reorder_projects: applyingReorder },
  )

  const grips = await screen.findAllByRole('button', { name: /调整顺序/ })
  grips[2].focus()
  await user.keyboard('{Home}')
  await waitFor(() => expect(backend.calls.at(-1)?.args).toEqual({ ids: ['p3', 'p1', 'p2'] }))
  await waitFor(() => expect(gripNames()[0]).toContain('项目 C'))

  await user.keyboard('{End}')
  await waitFor(() => expect(backend.calls.at(-1)?.args).toEqual({ ids: ['p1', 'p2', 'p3'] }))
  await waitFor(() => expect(gripNames()[2]).toContain('项目 C'))
})

it('an arrow press at the edge asks the backend for nothing', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(
    makeView({ projects: [projectRow('p1', '项目 A'), projectRow('p2', '项目 B')] }),
    { reorder_projects: applyingReorder },
  )

  const grips = await screen.findAllByRole('button', { name: /调整顺序/ })
  grips[0].focus()
  await user.keyboard('{ArrowUp}')
  await user.keyboard('{Home}')
  expect(backend.calls.filter((call) => call.cmd === 'reorder_projects')).toHaveLength(0)
})

it('a move shows the new order while the store is still answering', async () => {
  const user = userEvent.setup()
  let release: () => void = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  const { backend } = renderApp(
    makeView({ projects: [projectRow('p1', '项目 A'), projectRow('p2', '项目 B')] }),
    {
      reorder_projects: async (args, backend) => {
        await gate
        return applyingReorder(args, backend)
      },
    },
  )

  const grips = await screen.findAllByRole('button', { name: /调整顺序/ })
  grips[0].focus()
  await user.keyboard('{ArrowDown}')

  // The write has not answered yet. Waiting for it is what made a dropped row snap back to
  // where it started and swap again once the answer landed: the order and the drag styling
  // have to change in one frame, or the eye sees two.
  await waitFor(() => expect(gripNames()[0]).toContain('项目 B'))
  expect(backend.calls.filter((call) => call.cmd === 'reorder_projects')).toHaveLength(1)

  release()
  await waitFor(() => expect(backend.view.projects[0].id).toBe('p2'))
  expect(gripNames()[0]).toContain('项目 B')
})
it('narrows_the_list_with_a_search_and_says_so_when_nothing_matches', async () => {
  const user = userEvent.setup()
  renderApp(
    makeView({
      configs: [builtIn('u8', 'UTF-8', 'zh_CN')],
      projects: [projectRow('p1', '项目 A'), projectRow('p2', '项目 B')],
    }),
  )

  expect(await screen.findByText('项目 A')).toBeInTheDocument()
  const search = screen.getByRole('searchbox', { name: '搜索项目' })

  await user.type(search, '项目 B')

  await waitFor(() => expect(screen.queryByText('项目 A')).not.toBeInTheDocument())
  expect(screen.getByText('项目 B')).toBeInTheDocument()

  await user.clear(search)
  await user.type(search, 'zzz')

  expect(await screen.findByText('没有匹配「zzz」的项目。')).toBeInTheDocument()
})

it('selects_only_the_rows_the_filter_leaves_on_screen', async () => {
  const user = userEvent.setup()
  renderApp(
    makeView({
      configs: [builtIn('u8', 'UTF-8', 'zh_CN')],
      projects: [projectRow('p1', '项目 A'), projectRow('p2', '项目 B')],
    }),
  )

  const search = await screen.findByRole('searchbox', { name: '搜索项目' })
  await user.type(search, '项目 B')
  await waitFor(() => expect(screen.queryByText('项目 A')).not.toBeInTheDocument())

  await user.click(screen.getByRole('checkbox', { name: '全选' }))

  // Checking everything must not reach past the filter: the launch count would then
  // argue with the list the reader is looking at.
  expect(screen.getByRole('button', { name: /启动所选（1）/ })).toBeEnabled()
})

it('clearing_the_search_returns_focus_to_the_field', async () => {
  const user = userEvent.setup()
  renderApp(
    makeView({
      configs: [builtIn('u8', 'UTF-8', 'zh_CN')],
      projects: [projectRow('p1', '项目 A')],
    }),
  )
  const search = await screen.findByRole('searchbox', { name: '搜索项目' })
  await user.type(search, 'yd')
  const clear = await screen.findByRole('button', { name: '清除' })

  await user.click(clear)

  expect(search).toHaveFocus()
  expect(screen.queryByRole('button', { name: '清除' })).not.toBeInTheDocument()
})
