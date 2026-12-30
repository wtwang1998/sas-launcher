import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import type { View } from '../api'
import { builtIn, makeView } from '../test/fixtures'
import { renderApp } from '../test/harness'

it('settings_page_owns_the_language_switch_and_the_sas_path', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ configs: [builtIn('u8', 'UTF-8', 'zh_CN')] }))

  const navigation = await screen.findByRole('navigation', { name: '主导航' })
  expect(within(navigation).queryByRole('combobox')).not.toBeInTheDocument()
  expect(screen.queryByText('已找到 SAS 程序')).not.toBeInTheDocument()

  await user.click(within(navigation).getByRole('button', { name: '设置' }))

  expect(await screen.findByRole('heading', { name: '设置' })).toBeInTheDocument()
  expect(screen.getByRole('combobox', { name: '应用语言' })).toHaveTextContent('简体中文')
  expect(screen.getByRole('textbox', { name: 'SAS 程序路径' })).toHaveValue('C:\\SAS\\sas.exe')
  expect(screen.queryByText('已找到 SAS 程序')).not.toBeInTheDocument()
})

it('the_palette_row_is_one_radio_group_whose_names_are_tooltips', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView())

  await user.click(await screen.findByRole('button', { name: '设置' }))
  const group = screen.getByRole('radiogroup', { name: '配色' })
  // Radio inputs, not a native <select>: the choice is colour, so it has to be
  // visible without opening anything.
  expect(within(group).getAllByRole('radio')).toHaveLength(8)
  const teal = within(group).getByRole('radio', { name: '松石青' })
  expect(teal).toBeChecked()
  // The name is a tooltip, not a label: written out it moved the whole row
  // every time the selection changed width, and a help button per swatch would
  // add eight tab stops. So the bubble hangs on the swatch itself.
  expect(teal).not.toHaveAttribute('title')
  expect(screen.queryByText('松石青')).not.toBeInTheDocument()
  await user.hover(teal)
  expect(await screen.findByRole('tooltip')).toHaveTextContent('松石青')

  await user.click(within(group).getByRole('radio', { name: '靛蓝' }))
  expect(backend.calls.find((call) => call.cmd === 'set_palette')?.args).toMatchObject({
    palette: 'indigo',
  })
})

it('every_setting_row_leads_with_its_own_decorative_icon', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ autostart: true }))

  await user.click(await screen.findByRole('button', { name: '设置' }))

  const expected: [string, string][] = [
    ['主题', 'lucide-sun-moon'],
    ['配色', 'lucide-palette'],
    ['界面缩放', 'lucide-zoom-in'],
    ['应用语言', 'lucide-languages'],
    ['SAS 程序路径', 'lucide-terminal'],
    ['开机时自动启动', 'lucide-power'],
    ['启动时最小化到托盘', 'lucide-minimize-2'],
    ['关闭时最小化到托盘', 'lucide-circle-x'],
    ['保留上限', 'lucide-history'],
    ['会话占用空间', 'lucide-hard-drive'],
    ['快捷切换热键', 'lucide-keyboard'],
    ['启动时检查更新', 'lucide-refresh-cw'],
  ]
  const rows = document.querySelectorAll('.setting-row')
  expect(rows).toHaveLength(expected.length)
  rows.forEach((row, index) => {
    const [label, symbol] = expected[index]
    const cell = row.querySelector('.setting-label')
    expect(cell?.textContent, label).toContain(label)
    const icon = cell?.firstElementChild
    expect(icon?.tagName.toLowerCase(), label).toBe('svg')
    expect(icon?.getAttribute('class')).toContain(symbol)
    expect(icon?.getAttribute('width')).toBe('20')
    expect(icon?.getAttribute('height')).toBe('20')
    expect(icon?.getAttribute('stroke-width')).toBe('1.7')
    expect(icon?.getAttribute('aria-hidden')).toBe('true')
    expect(icon?.getAttribute('role')).toBeNull()
    expect(icon?.querySelector('title')).toBeNull()
  })
})

it('the_shell_puts_the_saved_palette_on_the_document', async () => {
  renderApp(makeView({ palette: 'contrast' }))
  await screen.findByRole('button', { name: '设置' })
  // The stylesheet resolves every token from this attribute, so the shell has
  // to mirror the saved value, not just remember it in React state. The write
  // happens in an effect, so it lands one commit after the paint: retrying is
  // the assertion, not a workaround.
  await waitFor(() => expect(document.documentElement.dataset.palette).toBe('contrast'))
})

it('changing_the_language_from_settings_calls_set_language', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView())

  await user.click(await screen.findByRole('button', { name: '设置' }))
  await user.click(screen.getByRole('combobox', { name: '应用语言' }))
  await user.click(await screen.findByRole('option', { name: 'English' }))

  expect(backend.calls.find((call) => call.cmd === 'set_language')?.args).toMatchObject({
    preference: 'en',
  })
})

it('traditional_chinese_is_offered_and_sent_to_the_backend', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView())

  await user.click(await screen.findByRole('button', { name: '设置' }))
  const languagePicker = screen.getByRole('combobox', { name: '应用语言' })
  await user.click(languagePicker)
  const listbox = await screen.findByRole('listbox', { name: '应用语言' })
  expect(within(listbox).getByRole('option', { name: '繁體中文' })).toBeInTheDocument()
  await user.click(within(listbox).getByRole('option', { name: '繁體中文' }))

  expect(backend.calls.find((call) => call.cmd === 'set_language')?.args).toMatchObject({
    preference: 'zh-Hant',
  })
})

it('a_traditional_interface_renders_its_own_copy', async () => {
  renderApp(makeView({ language: 'zh-Hant' }))

  expect(await screen.findByRole('heading', { name: '專案' })).toBeInTheDocument()
  expect(screen.getByRole('navigation', { name: '主要導覽' })).toBeInTheDocument()
})

it('an_english_interface_renders_its_own_copy', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ language: 'en', languagePreference: 'en' }))

  const navigation = await screen.findByRole('navigation', { name: 'Main navigation' })
  await user.click(within(navigation).getByRole('button', { name: 'Settings' }))

  expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument()
  expect(screen.getByRole('combobox', { name: 'App language' })).toHaveTextContent('English')
  expect(screen.getByRole('textbox', { name: 'SAS executable path' })).toHaveValue(
    'C:\\SAS\\sas.exe',
  )
})

it('following_windows_shows_which_language_it_resolves_to', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ languagePreference: 'system', systemLanguage: 'zh-TW' }))

  await user.click(await screen.findByRole('button', { name: '设置' }))
  expect(screen.getByText('跟随系统（当前：繁体中文）')).toBeInTheDocument()
})

it('an_explicit_language_hides_the_resolved_system_language', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ languagePreference: 'zh-Hans', systemLanguage: 'zh-TW' }))

  await user.click(await screen.findByRole('button', { name: '设置' }))
  expect(screen.queryByText(/跟随系统（当前/)).not.toBeInTheDocument()
})

it('saving_an_edited_path_pins_the_installation', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView(), {
    select_installation: (args, current) => {
      const next = { ...current.view, exe: String(args?.path) }
      current.setView(next)
      return next
    },
  })

  await user.click(await screen.findByRole('button', { name: '设置' }))
  const field = screen.getByRole('textbox', { name: 'SAS 程序路径' })
  await user.clear(field)
  await user.type(field, 'D:\\SASHome\\sas.exe')
  await user.click(screen.getByRole('button', { name: '保存路径' }))

  expect(backend.calls.find((call) => call.cmd === 'select_installation')?.args).toMatchObject({
    path: 'D:\\SASHome\\sas.exe',
  })
})

it('auto_detect_drops_a_manual_override', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView())

  await user.click(await screen.findByRole('button', { name: '设置' }))
  await user.click(screen.getByRole('button', { name: '自动检测' }))

  expect(backend.calls.some((call) => call.cmd === 'clear_installation')).toBe(true)
})

it('the_theme_choice_is_persisted_through_set_theme', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ themePreference: 'system' }))

  await user.click(await screen.findByRole('button', { name: '设置' }))
  const theme = screen.getByRole('combobox', { name: '主题' })
  expect(theme).toHaveTextContent('跟随系统')
  await user.click(theme)
  await user.click(await screen.findByRole('option', { name: '深色' }))

  expect(backend.calls.find((call) => call.cmd === 'set_theme')?.args).toMatchObject({
    preference: 'dark',
  })
})

it('the_interface_scale_is_a_named_step_sent_once_chosen', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ zoom: '100' }))

  await user.click(await screen.findByRole('button', { name: '设置' }))
  const zoom = screen.getByRole('combobox', { name: '界面缩放' })
  expect(zoom).toHaveTextContent('100%')
  // Named steps, not a free number: five sizes a test can assert and a person can name.
  await user.click(zoom)
  const listbox = await screen.findByRole('listbox', { name: '界面缩放' })
  expect(
    within(listbox)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['100%', '125%', '150%', '175%', '200%'])

  await user.click(within(listbox).getByRole('option', { name: '150%' }))
  expect(backend.calls.find((call) => call.cmd === 'set_zoom')?.args).toMatchObject({
    zoom: '150',
  })
})

it('the_chosen_scale_reaches_the_webview_as_a_factor', async () => {
  // 1.0 is the size the stylesheet was drawn at, so a 150% choice travels as 1.5 — once,
  // and only after the stored view arrives: a first zoom to 1 would be a visible jump.
  const { backend } = renderApp(makeView({ zoom: '150' }))
  await screen.findByRole('heading', { name: '项目' })
  const zooms = () => backend.calls.filter((call) => call.cmd === 'plugin:webview|set_webview_zoom')
  await waitFor(() => expect(zooms()).toHaveLength(1))
  expect(zooms()[0].args).toMatchObject({ value: 1.5 })
})

it('an_explicit_theme_marks_the_document_and_following_system_does_not', async () => {
  // The attribute is written from an effect, so it can land a tick after the
  // heading does; assert through waitFor instead of reading it straight away.
  const explicit = renderApp(makeView({ themePreference: 'dark' }))
  await screen.findByRole('heading', { name: '项目' })
  await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'))
  explicit.unmount()

  renderApp(makeView({ themePreference: 'system' }))
  await screen.findByRole('heading', { name: '项目' })
  await waitFor(() => expect(document.documentElement.dataset.theme).toBeUndefined())
})

it('the_close_to_tray_switch_reflects_and_updates_the_setting', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ closeToTray: true }))

  await user.click(await screen.findByRole('button', { name: '设置' }))
  const toggle = screen.getByRole('switch', { name: '关闭时最小化到托盘' })
  expect(toggle).toHaveAttribute('aria-checked', 'true')

  await user.click(toggle)

  expect(backend.calls.find((call) => call.cmd === 'set_close_to_tray')?.args).toMatchObject({
    enabled: false,
  })
})

it('the_login_switch_is_persisted_through_set_startup', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ autostart: false }))

  await user.click(await screen.findByRole('button', { name: '设置' }))
  const toggle = screen.getByRole('switch', { name: '开机时自动启动' })
  expect(toggle).toHaveAttribute('aria-checked', 'false')
  await user.click(toggle)

  expect(backend.calls.find((call) => call.cmd === 'set_startup')?.args).toMatchObject({
    enabled: true,
  })
})

it('starting_minimized_only_exists_once_the_login_entry_is_on', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ autostart: false, startMinimized: true }))

  await user.click(await screen.findByRole('button', { name: '设置' }))

  expect(screen.queryByRole('switch', { name: '启动时最小化到托盘' })).not.toBeInTheDocument()
  expect(screen.queryByText('需先开启「开机时自动启动」')).not.toBeInTheDocument()
})

it('the_startup_check_switch_reflects_and_updates_the_setting', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ checkUpdatesOnStart: true }))

  await user.click(await screen.findByRole('button', { name: '设置' }))
  const toggle = screen.getByRole('switch', { name: '启动时检查更新' })
  expect(toggle).toHaveAttribute('aria-checked', 'true')
  expect(screen.getByText('启动后查询一次版本，结果留给「关于」页。')).toBeInTheDocument()

  await user.click(toggle)

  expect(
    backend.calls.find((call) => call.cmd === 'set_check_updates_on_start')?.args,
  ).toMatchObject({ enabled: false })
})

it('starting_minimized_is_editable_once_the_login_entry_exists', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView({ autostart: true, startMinimized: false }))

  await user.click(await screen.findByRole('button', { name: '设置' }))
  const toggle = screen.getByRole('switch', { name: '启动时最小化到托盘' })
  expect(toggle).toBeEnabled()
  await user.click(toggle)

  expect(backend.calls.find((call) => call.cmd === 'set_start_minimized')?.args).toMatchObject({
    enabled: true,
  })
})

it('a_failed_switch_reports_inside_its_own_group', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ closeToTray: true }), {
    set_close_to_tray: () => {
      throw { code: 'unexpected', detail: 'registry locked' }
    },
  })

  await user.click(await screen.findByRole('button', { name: '设置' }))
  await user.click(screen.getByRole('switch', { name: '关闭时最小化到托盘' }))

  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent('registry locked')
  expect(alert.closest('.settings-group')).not.toBeNull()
  expect(alert.closest('.panel')?.textContent).toContain('关闭时最小化到托盘')
  expect(document.querySelector('.content > .banner')).toBeNull()
})

it('a_dismissed_notice_collapses_before_it_leaves_the_document', async () => {
  const user = userEvent.setup()
  renderApp(makeView({ closeToTray: true }), {
    set_close_to_tray: () => {
      throw { code: 'unexpected', detail: 'registry locked' }
    },
  })

  await user.click(await screen.findByRole('button', { name: '设置' }))
  await user.click(screen.getByRole('switch', { name: '关闭时最小化到托盘' }))
  const alert = await screen.findByRole('alert')

  await user.click(within(alert).getByRole('button', { name: '关闭错误' }))

  // The banner is still collapsing its height, out of reach of the reader and keyboard.
  const slot = document.querySelector('.notice-slot')
  expect(slot).toHaveAttribute('data-state', 'closing')
  expect(slot?.querySelector('.banner')).not.toBeNull()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  await waitFor(() => expect(document.querySelector('.notice-slot')).toBeNull())
})

it('names_each_language_in_its_own_words', async () => {
  const cases = [
    {
      language: 'zh-Hans',
      navigation: '主导航',
      settings: '设置',
      picker: '应用语言',
      system: '跟随系统',
    },
    {
      language: 'zh-Hant',
      navigation: '主要導覽',
      settings: '設定',
      picker: '應用程式語言',
      system: '跟隨系統',
    },
    {
      language: 'en',
      navigation: 'Main navigation',
      settings: 'Settings',
      picker: 'App language',
      system: 'Follow System',
    },
    {
      language: 'ja',
      navigation: 'メインナビゲーション',
      settings: '設定',
      picker: '表示言語',
      system: 'システムに従う',
    },
    {
      language: 'ko',
      navigation: '기본 탐색',
      settings: '설정',
      picker: '앱 언어',
      system: '시스템 따르기',
    },
    {
      language: 'de',
      navigation: 'Hauptnavigation',
      settings: 'Einstellungen',
      picker: 'App-Sprache',
      system: 'Systemeinstellung folgen',
    },
    {
      language: 'es',
      navigation: 'Navegación principal',
      settings: 'Ajustes',
      picker: 'Idioma de la aplicación',
      system: 'Seguir el sistema',
    },
    {
      language: 'fr',
      navigation: 'Navigation principale',
      settings: 'Paramètres',
      picker: 'Langue de l’application',
      system: 'Suivre le système',
    },
  ] as const

  for (const one of cases) {
    const user = userEvent.setup()
    const { unmount } = renderApp(
      makeView({ language: one.language, languagePreference: one.language }),
    )

    const navigation = await screen.findByRole('navigation', { name: one.navigation })
    await user.click(within(navigation).getByRole('button', { name: one.settings }))

    const picker = await screen.findByRole('combobox', { name: one.picker })
    await user.click(picker)
    const listbox = await screen.findByRole('listbox', { name: one.picker })
    const labels = within(listbox)
      .getAllByRole('option')
      .map((option) => option.textContent)
    expect(labels, `language options in a ${one.language} interface`).toEqual([
      one.system,
      '简体中文',
      '繁體中文',
      'English',
      'Deutsch',
      'Español',
      'Français',
      '日本語',
      '한국어',
    ])
    const langOf = (option: HTMLElement) => option.querySelector('[lang]')?.getAttribute('lang')
    const traditional = within(listbox).getByRole('option', { name: '繁體中文' })
    expect(langOf(traditional), 'a name should carry its own language').toBe('zh-Hant')
    const frName = within(listbox).getByRole('option', { name: 'Français' })
    expect(langOf(frName), 'a name should carry its own language').toBe('fr')
    const esName = within(listbox).getByRole('option', { name: 'Español' })
    expect(langOf(esName), 'a name should carry its own language').toBe('es')
    const deName = within(listbox).getByRole('option', { name: 'Deutsch' })
    expect(langOf(deName), 'a name should carry its own language').toBe('de')
    const koName = within(listbox).getByRole('option', { name: '한국어' })
    expect(langOf(koName), 'a name should carry its own language').toBe('ko')
    const japanese = within(listbox).getByRole('option', { name: '日本語' })
    expect(langOf(japanese), 'a name should carry its own language').toBe('ja')

    unmount()
  }
})

it('a_shortcut_has_its_own_switch_and_chord_row', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView())

  await user.click(await screen.findByRole('button', { name: '设置' }))

  // The shortcut lives in its own block, with the switch on the row it belongs to.
  expect(screen.getByRole('heading', { name: '快捷键' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Ctrl+Shift+S' })).toBeInTheDocument()

  await user.click(screen.getByRole('switch', { name: '启用快捷切换热键' }))

  expect(backend.calls.filter((call) => call.cmd === 'set_shortcut_enabled')).toEqual([
    { cmd: 'set_shortcut_enabled', args: { id: 'quickSwitch', enabled: false } },
  ])
})

/** why: The app ships one shortcut today, and the id type has one member. The row count
 *  has to follow the array rather than the type, so this helper casts the id on purpose. */
function shortcut(id: string, accelerator: string, enabled = true) {
  return {
    id: id as View['shortcuts'][number]['id'],
    accelerator,
    isDefault: accelerator === 'Ctrl+Shift+S',
    enabled,
    registered: enabled,
  }
}

it('restores_the_default_in_one_press_and_then_offers_no_second_reset', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(
    makeView({
      shortcuts: [
        {
          id: 'quickSwitch',
          enabled: true,
          accelerator: 'Ctrl+Alt+K',
          isDefault: false,
          registered: true,
        },
      ],
    }),
    {
      // The fake backend answers like the real one: resetting shows the default chord.
      set_shortcut: (_args, backend) => {
        backend.setView({
          ...backend.view,
          shortcuts: backend.view.shortcuts.map((shortcut) => ({
            ...shortcut,
            accelerator: 'Ctrl+Shift+S',
            isDefault: true,
          })),
        })
      },
    },
  )

  await user.click(await screen.findByRole('button', { name: '设置' }))

  const reset = screen.getByRole('button', { name: '恢复默认快捷键' })
  expect(reset).not.toBeDisabled()
  expect(screen.getByRole('button', { name: 'Ctrl+Alt+K' })).toBeInTheDocument()

  await user.click(reset)
  expect(backend.calls.filter((call) => call.cmd === 'set_shortcut')).toEqual([
    { cmd: 'set_shortcut', args: { id: 'quickSwitch', accelerator: null } },
  ])

  expect(await screen.findByRole('button', { name: 'Ctrl+Shift+S' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '恢复默认快捷键' })).toBeDisabled()
})

it('keeps_one_row_per_shortcut_however_many_there_are', async () => {
  const user = userEvent.setup()
  // Three shortcuts now, more later: the count of rows has to follow the count of
  // shortcuts, or a settings page grows a second row per shortcut and never stops.
  renderApp(
    makeView({
      shortcuts: [
        shortcut('quickSwitch', 'Ctrl+Shift+S'),
        shortcut('secondAction', 'Ctrl+Shift+K'),
        shortcut('thirdAction', 'Ctrl+Shift+L', false),
      ],
    }),
  )

  await user.click(await screen.findByRole('button', { name: '设置' }))

  const rows = document.querySelectorAll('.shortcut-row')
  expect(rows).toHaveLength(3)
  for (const row of rows) {
    const capture = row.querySelector('.hotkey-capture')
    const toggle = row.querySelector('.switch')
    expect(capture).not.toBeNull()
    expect(toggle).not.toBeNull()
    expect(row.querySelector('.setting-label')).not.toBeNull()
    const icon = row.querySelector('.setting-label > svg')
    expect(icon).not.toBeNull()
    expect(icon?.getAttribute('aria-hidden')).toBe('true')
    expect(icon?.getAttribute('class')).toContain('lucide-keyboard')
    // The switch closes the row: the chord group comes first, the state last.
    expect(
      (capture as Element).compareDocumentPosition(toggle as Element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  }
})

it('a_chord_another_program_owns_becomes_a_toast_and_is_not_saved', async () => {
  const user = userEvent.setup()
  const { backend } = renderApp(makeView(), {
    set_shortcut: () => {
      throw { code: 'hotkeyTaken' }
    },
  })

  await user.click(await screen.findByRole('button', { name: '设置' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ctrl+Shift+S' }))
  fireEvent.keyDown(screen.getByRole('button', { name: /请按下快捷键/ }), {
    key: 'k',
    ctrlKey: true,
    altKey: true,
  })

  expect(await screen.findByText(/已被其他程序占用/)).toBeInTheDocument()
  // A refusal is an error, not a receipt: danger class and alert icon.
  const toast = screen.getByText(/已被其他程序占用/).closest('.toast')
  expect(toast?.classList.contains('error')).toBe(true)
  expect(toast?.querySelector('svg')?.getAttribute('class')).toContain('lucide-circle-alert')
  // The row keeps the chord it had: a refused chord is not saved.
  expect(screen.getByRole('button', { name: 'Ctrl+Shift+S' })).toBeInTheDocument()
  expect(backend.calls.filter((call) => call.cmd === 'set_shortcut')).toHaveLength(1)
})

const MB = 1024 * 1024

async function openSettings() {
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: '设置' }))
  return user
}

it('session_retention_controls_offer_project_choices_and_an_estimate', async () => {
  renderApp(
    makeView({
      keepSessions: 20,
      keepSessionBytes: 256 * MB,
      sessionStorage: {
        bytes: 20 * MB,
        logBytes: 18 * MB,
        sasuserBytes: MB,
        infoBytes: MB,
        exitedRecords: 20,
        exitedBytes: 20 * MB,
        earliest: Date.UTC(2026, 11, 9, 1, 34),
        prunePending: false,
      },
    }),
  )
  const user = await openSettings()

  expect(await screen.findByRole('heading', { name: '会话记录' })).toBeInTheDocument()
  const count = screen.getByRole('combobox', { name: '保留条数' })
  const size = screen.getByRole('combobox', { name: '空间上限' })
  expect(count).toHaveTextContent('20 条')
  await user.click(count)
  let listbox = await screen.findByRole('listbox', { name: '保留条数' })
  expect(
    within(listbox)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['10 条', '20 条', '50 条', '100 条', '200 条', '不限'])
  await user.keyboard('{Escape}')

  expect(size).toHaveTextContent('256 MB')
  await user.click(size)
  listbox = await screen.findByRole('listbox', { name: '空间上限' })
  expect(
    within(listbox)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['32 MB', '64 MB', '128 MB', '256 MB', '512 MB', '1 GB', '不限'])
  await user.keyboard('{Escape}')
  expect(
    screen.queryByText('两项都设置时，先达到的上限生效；超出时按日期从早到晚删除。'),
  ).not.toBeInTheDocument()
  expect(screen.getByText('约可保留 20 条 · 20.0 MB')).toBeInTheDocument()

  await user.hover(screen.getByRole('button', { name: '说明' }))
  const tooltip = await screen.findByRole('tooltip')
  expect(tooltip).toHaveTextContent('两项都设置时，先达到的上限生效；超出时按日期从早到晚删除。')
  expect(tooltip).toHaveTextContent('当前受条数上限限制。')
})

it('warns_when_both_session_retention_limits_are_unlimited', async () => {
  renderApp(makeView({ keepSessions: null, keepSessionBytes: null }))
  await openSettings()
  expect(await screen.findByText('两项都不限时，会话记录会持续增长。')).toBeInTheDocument()
})

it('narrowing_a_limit_that_would_delete_records_asks_before_saving', async () => {
  const { backend } = renderApp(
    makeView({
      keepSessions: 20,
      keepSessionBytes: 256 * MB,
      sessionStorage: {
        bytes: 20 * MB,
        logBytes: 20 * MB,
        sasuserBytes: 0,
        infoBytes: 0,
        exitedRecords: 20,
        exitedBytes: 20 * MB,
        earliest: Date.UTC(2026, 11, 9, 1, 34),
        prunePending: false,
      },
    }),
    {
      preview_session_retention: () => ({ removed: 8, freedBytes: 3 * MB }),
    },
  )
  const user = await openSettings()
  const count = screen.getByRole('combobox', { name: '保留条数' })
  await user.click(count)
  await user.click(await screen.findByRole('option', { name: '10 条' }))

  const dialog = await screen.findByRole('dialog')
  expect(dialog).toHaveTextContent('缩小保留上限？')
  expect(dialog).toHaveTextContent('将立即删除 8 条最早的会话记录（约 3.0 MB），无法恢复。')
  expect(backend.calls.find((call) => call.cmd === 'preview_session_retention')?.args).toEqual({
    keepSessions: 10,
    keepSessionBytes: 256 * MB,
  })
  expect(backend.calls.some((call) => call.cmd === 'set_session_retention')).toBe(false)

  await user.click(within(dialog).getByRole('button', { name: '取消' }))
  expect(backend.calls.some((call) => call.cmd === 'set_session_retention')).toBe(false)
  expect(count).toHaveTextContent('20 条')
})

it('confirming_the_shrunk_limit_deletes_and_applies', async () => {
  const { backend } = renderApp(
    makeView({
      keepSessions: 20,
      keepSessionBytes: 256 * MB,
      sessionStorage: {
        bytes: 20 * MB,
        logBytes: 20 * MB,
        sasuserBytes: 0,
        infoBytes: 0,
        exitedRecords: 20,
        exitedBytes: 20 * MB,
        earliest: Date.UTC(2026, 11, 9, 1, 34),
        prunePending: false,
      },
    }),
    {
      preview_session_retention: () => ({ removed: 8, freedBytes: 3 * MB }),
      set_session_retention: (args, current) => {
        const next = {
          ...current.view,
          keepSessions: (args?.keepSessions as number | null) ?? null,
          keepSessionBytes: (args?.keepSessionBytes as number | null) ?? null,
        }
        current.setView(next)
        return next
      },
    },
  )
  const user = await openSettings()
  await user.click(screen.getByRole('combobox', { name: '保留条数' }))
  await user.click(await screen.findByRole('option', { name: '10 条' }))
  await user.click(
    within(await screen.findByRole('dialog')).getByRole('button', { name: '删除并应用' }),
  )

  await waitFor(() =>
    expect(backend.calls.find((call) => call.cmd === 'set_session_retention')?.args).toEqual({
      keepSessions: 10,
      keepSessionBytes: 256 * MB,
    }),
  )
  expect(await screen.findByRole('combobox', { name: '保留条数' })).toHaveTextContent('10 条')
})

it('a_limit_change_that_deletes_nothing_applies_immediately', async () => {
  const { backend } = renderApp(makeView({ keepSessions: 20, keepSessionBytes: 256 * MB }), {
    set_session_retention: (args, current) => {
      const next = {
        ...current.view,
        keepSessions: (args?.keepSessions as number | null) ?? null,
        keepSessionBytes: (args?.keepSessionBytes as number | null) ?? null,
      }
      current.setView(next)
      return next
    },
  })
  const user = await openSettings()
  await user.click(screen.getByRole('combobox', { name: '空间上限' }))
  await user.click(await screen.findByRole('option', { name: '512 MB' }))

  await waitFor(() =>
    expect(backend.calls.find((call) => call.cmd === 'set_session_retention')?.args).toEqual({
      keepSessions: 20,
      keepSessionBytes: 512 * MB,
    }),
  )
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(await screen.findByRole('combobox', { name: '空间上限' })).toHaveTextContent('512 MB')
})

it('session_storage_card_shows_total_breakdown_and_clears_after_confirmation', async () => {
  const { backend } = renderApp(
    makeView({
      sessionStorage: {
        bytes: 30.5 * MB,
        logBytes: 26 * MB,
        sasuserBytes: 4 * MB,
        infoBytes: 0.5 * MB,
        exitedRecords: 20,
        exitedBytes: 12 * MB,
        earliest: Date.UTC(2026, 11, 9, 1, 34),
        prunePending: true,
      },
    }),
    {
      clear_diagnostics: (_args, current) => {
        const next = {
          ...current.view,
          sessionStorage: {
            ...current.view.sessionStorage,
            bytes: 0,
            logBytes: 0,
            sasuserBytes: 0,
            infoBytes: 0,
            exitedRecords: 0,
            exitedBytes: 0,
            earliest: null,
            prunePending: false,
          },
        }
        current.setView(next)
        return next
      },
    },
  )
  const user = await openSettings()

  expect(screen.getByText(/共 30\.5 MB，最早记录于/)).toBeInTheDocument()
  expect(screen.getByText('会话日志 26.0 MB')).toBeInTheDocument()
  expect(screen.getByText('SASUSER 目录 4.0 MB')).toBeInTheDocument()
  expect(screen.getByText('清单与启动文件 512.0 KB')).toBeInTheDocument()
  expect(screen.getByText('部分旧会话记录暂时无法删除，将自动重试。')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: '清空记录' }))
  const dialog = await screen.findByRole('dialog')
  expect(dialog).toHaveTextContent('清空会话记录？')
  await user.click(within(dialog).getByRole('button', { name: '清空记录' }))
  await waitFor(() =>
    expect(backend.calls.filter((call) => call.cmd === 'clear_diagnostics')).toHaveLength(1),
  )
  expect(await screen.findByText('暂无会话记录。')).toBeInTheDocument()
  const group = screen.getByRole('heading', { name: '会话记录' }).closest('section')
  expect(within(group as HTMLElement).getByRole('button', { name: '清空记录' })).toBeDisabled()
})
