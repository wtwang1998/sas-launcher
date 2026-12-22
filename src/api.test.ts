import { mockIPC } from '@tauri-apps/api/mocks'
import { beforeEach, expect, it } from 'vitest'
import { api } from './api'

type Call = { cmd: string; args?: Record<string, unknown> }
let calls: Call[] = []

beforeEach(() => {
  calls = []
  mockIPC((cmd, args) => {
    calls.push({ cmd, args: args as Record<string, unknown> | undefined })
  })
})

it('commands_match_the_rust_handler_names', async () => {
  const path = 'C:\\Program Files\\SASHome\\SASFoundation\\9.4\\sas.exe'
  const userRef = { kind: 'user', id: 'cfg-1' } as const
  const cases: {
    name: string
    run: () => Promise<unknown>
    cmd: string
    args: Record<string, unknown>
  }[] = [
    { name: 'snapshot', run: () => api.snapshot(), cmd: 'snapshot', args: {} },
    {
      name: 'sasuserCandidates',
      run: () => api.sasuserCandidates(null),
      cmd: 'sasuser_candidates',
      args: { extra: null },
    },
    { name: 'refresh', run: () => api.refresh(), cmd: 'refresh_configs', args: {} },
    {
      name: 'selectInstallation',
      run: () => api.selectInstallation(path),
      cmd: 'select_installation',
      args: { path },
    },
    {
      name: 'setLanguage',
      run: () => api.setLanguage('en'),
      cmd: 'set_language',
      args: { preference: 'en' },
    },
    {
      name: 'clearInstallation',
      run: () => api.clearInstallation(),
      cmd: 'clear_installation',
      args: {},
    },
    {
      name: 'setTheme',
      run: () => api.setTheme('dark'),
      cmd: 'set_theme',
      args: { preference: 'dark' },
    },
    {
      name: 'setPalette',
      run: () => api.setPalette('indigo'),
      cmd: 'set_palette',
      args: { palette: 'indigo' },
    },
    {
      name: 'setZoom',
      run: () => api.setZoom('150'),
      cmd: 'set_zoom',
      args: { zoom: '150' },
    },
    {
      name: 'setCloseToTray',
      run: () => api.setCloseToTray(false),
      cmd: 'set_close_to_tray',
      args: { enabled: false },
    },
    {
      name: 'setStartup',
      run: () => api.setStartup(true),
      cmd: 'set_startup',
      args: { enabled: true },
    },
    {
      name: 'setStartMinimized',
      run: () => api.setStartMinimized(true),
      cmd: 'set_start_minimized',
      args: { enabled: true },
    },
    {
      name: 'setCheckUpdatesOnStart',
      run: () => api.setCheckUpdatesOnStart(false),
      cmd: 'set_check_updates_on_start',
      args: { enabled: false },
    },
    {
      name: 'previewSessionRetention',
      run: () => api.previewSessionRetention(20, 256 * 1024 * 1024),
      cmd: 'preview_session_retention',
      args: { keepSessions: 20, keepSessionBytes: 256 * 1024 * 1024 },
    },
    {
      name: 'setSessionRetention',
      run: () => api.setSessionRetention(null, null),
      cmd: 'set_session_retention',
      args: { keepSessions: null, keepSessionBytes: null },
    },
    { name: 'quit', run: () => api.quit(), cmd: 'quit', args: {} },
    {
      name: 'saveProject',
      run: () =>
        api.saveProject(
          'p1',
          '项目 A',
          '备注',
          userRef,
          { kind: 'keep' },
          'D:/项目',
          'D:/项目/setup.sas',
          true,
        ),
      cmd: 'save_project',
      args: {
        id: 'p1',
        name: '项目 A',
        note: '备注',
        config: userRef,
        profile: { kind: 'keep' },
        folder: 'D:/项目',
        startupFile: 'D:/项目/setup.sas',
        startupExposesPath: true,
      },
    },
    {
      name: 'saveProject with defaults',
      run: () => api.saveProject(null, '项目 B', null, null, null, null, null, false),
      cmd: 'save_project',
      args: {
        id: null,
        name: '项目 B',
        note: null,
        config: null,
        profile: null,
        folder: null,
        startupFile: null,
        startupExposesPath: false,
      },
    },
    {
      name: 'deleteProject',
      run: () => api.deleteProject('p1'),
      cmd: 'delete_project',
      args: { id: 'p1' },
    },
    {
      name: 'reorderProjects',
      run: () => api.reorderProjects(['p2', 'p1']),
      cmd: 'reorder_projects',
      args: { ids: ['p2', 'p1'] },
    },
    {
      name: 'migrateStartupFile',
      run: () => api.migrateStartupFile('D:/项目/setup.sas'),
      cmd: 'migrate_startup_file',
      args: { path: 'D:/项目/setup.sas' },
    },
    {
      name: 'checkStartupFile',
      run: () => api.checkStartupFile('D:/项目/setup.sas', true),
      cmd: 'check_startup_file',
      args: { path: 'D:/项目/setup.sas', exposed: true },
    },
    {
      name: 'createConfiguration',
      run: () => api.createConfiguration({ kind: 'builtIn', code: 'u8' }, null),
      cmd: 'create_configuration',
      args: { base: { kind: 'builtIn', code: 'u8' }, name: null },
    },
    {
      name: 'updateConfiguration',
      run: () => api.updateConfiguration('cfg-1', 'UTF-8', 'zh_CN'),
      cmd: 'update_configuration',
      args: { id: 'cfg-1', encoding: 'UTF-8', locale: 'zh_CN' },
    },
    {
      name: 'deleteConfiguration',
      run: () => api.deleteConfiguration('cfg-1'),
      cmd: 'delete_configuration',
      args: { id: 'cfg-1' },
    },
    {
      name: 'startConfigSetup',
      run: () => api.startConfigSetup('cfg-1'),
      cmd: 'start_config_setup',
      args: { id: 'cfg-1' },
    },
    {
      name: 'finishConfigSetup',
      run: () => api.finishConfigSetup('cfg-1', true),
      cmd: 'finish_config_setup',
      args: { id: 'cfg-1', save: true },
    },
    {
      name: 'launchProject',
      run: () => api.launchProject('p1'),
      cmd: 'launch_project',
      args: { id: 'p1' },
    },
    {
      name: 'launchBatch',
      run: () => api.launchBatch(['p1', 'p2']),
      cmd: 'launch_batch',
      args: { ids: ['p1', 'p2'] },
    },
    {
      name: 'clearDiagnostics',
      run: () => api.clearDiagnostics(),
      cmd: 'clear_diagnostics',
      args: {},
    },
    { name: 'openLog', run: () => api.openLog('s1'), cmd: 'open_log', args: { id: 's1' } },
    { name: 'sessionLog', run: () => api.sessionLog('s1'), cmd: 'session_log', args: { id: 's1' } },
    {
      name: 'focusSession',
      run: () => api.focusSession('s1'),
      cmd: 'focus_session',
      args: { id: 's1' },
    },
    {
      name: 'revealOverlay',
      run: () => api.revealOverlay(7, 520),
      cmd: 'reveal_overlay',
      args: { press: 7, width: 520 },
    },
    {
      name: 'openSasuser',
      run: () => api.openSasuser('s1'),
      cmd: 'open_sasuser',
      args: { id: 's1' },
    },
    { name: 'openArchive', run: () => api.openArchive(), cmd: 'open_archive', args: {} },
    {
      name: 'openRepository',
      run: () => api.openRepository(),
      cmd: 'open_repository',
      args: {},
    },
    { name: 'openIssues', run: () => api.openIssues(), cmd: 'open_issues', args: {} },
    {
      name: 'openRelease',
      run: () => api.openRelease('v0.4.0'),
      cmd: 'open_release',
      args: { tag: 'v0.4.0' },
    },
    { name: 'openReleases', run: () => api.openReleases(), cmd: 'open_releases', args: {} },
    {
      name: 'releaseManifest',
      run: () => api.releaseManifest(),
      cmd: 'release_manifest',
      args: {},
    },
    {
      name: 'startUpdateDownload',
      run: () =>
        api.startUpdateDownload({
          tag: 'v0.4.0',
          version: '0.4.0',
          url: 'https://github.com/o/r/releases/download/v0.4.0/a.exe',
          size: 9_000_000,
          checksumsUrl: 'https://github.com/o/r/releases/download/v0.4.0/SHA256SUMS.txt',
        }),
      cmd: 'start_update_download',
      args: {
        tag: 'v0.4.0',
        version: '0.4.0',
        url: 'https://github.com/o/r/releases/download/v0.4.0/a.exe',
        size: 9_000_000,
        checksumsUrl: 'https://github.com/o/r/releases/download/v0.4.0/SHA256SUMS.txt',
      },
    },
    {
      name: 'cancelUpdateDownload',
      run: () => api.cancelUpdateDownload(),
      cmd: 'cancel_update_download',
      args: {},
    },
    {
      name: 'installUpdate',
      run: () => api.installUpdate('a'.repeat(64)),
      cmd: 'install_update',
      args: { sha256: 'a'.repeat(64) },
    },
    { name: 'pendingUpdate', run: () => api.pendingUpdate(), cmd: 'pending_update', args: {} },
    {
      name: 'acknowledgePendingUpdate',
      run: () => api.acknowledgePendingUpdate(),
      cmd: 'acknowledge_pending_update',
      args: {},
    },
    {
      name: 'acknowledgeVersion',
      run: () => api.acknowledgeVersion(),
      cmd: 'acknowledge_version',
      args: {},
    },
    {
      name: 'downloadedUpdate',
      run: () => api.downloadedUpdate(),
      cmd: 'downloaded_update',
      args: {},
    },
    {
      name: 'verifyDownloaded',
      run: () => api.verifyDownloaded('0.4.0', 'a'.repeat(64)),
      cmd: 'verify_downloaded',
      args: { version: '0.4.0', sha256: 'a'.repeat(64) },
    },
    {
      name: 'releaseManifestFor',
      run: () => api.releaseManifestFor('0.4.0'),
      cmd: 'release_manifest_for',
      args: { version: '0.4.0' },
    },
    {
      name: 'discardDownloadedUpdate',
      run: () => api.discardDownloadedUpdate('0.4.0'),
      cmd: 'discard_downloaded_update',
      args: { version: '0.4.0' },
    },
  ]

  const wrappers = [
    'snapshot',
    'sasuserCandidates',
    'refresh',
    'selectInstallation',
    'setLanguage',
    'clearInstallation',
    'setTheme',
    'setPalette',
    'setZoom',
    'setCloseToTray',
    'setStartup',
    'setStartMinimized',
    'setCheckUpdatesOnStart',
    'previewSessionRetention',
    'setSessionRetention',
    'quit',
    'saveProject',
    'deleteProject',
    'reorderProjects',
    'migrateStartupFile',
    'checkStartupFile',
    'createConfiguration',
    'updateConfiguration',
    'deleteConfiguration',
    'startConfigSetup',
    'finishConfigSetup',
    'launchProject',
    'launchBatch',
    'clearDiagnostics',
    'openLog',
    'sessionLog',
    'focusSession',
    'revealOverlay',
    'hideOverlay',
    'setShortcut',
    'setShortcutEnabled',
    'openSasuser',
    'openArchive',
    'openRepository',
    'openIssues',
    'openRelease',
    'openReleases',
    'releaseManifest',
    'startUpdateDownload',
    'cancelUpdateDownload',
    'installUpdate',
    'pendingUpdate',
    'acknowledgePendingUpdate',
    'acknowledgeVersion',
    'downloadedUpdate',
    'verifyDownloaded',
    'releaseManifestFor',
    'discardDownloadedUpdate',
  ]
  expect(Object.keys(api).sort()).toEqual([...wrappers].sort())

  for (const entry of cases) {
    calls = []
    await entry.run()
    expect(calls, entry.name).toHaveLength(1)
    expect(calls[0].cmd, entry.name).toBe(entry.cmd)
    expect(calls[0].args ?? {}, entry.name).toEqual(entry.args)
    expect(Object.keys(calls[0].args ?? {}).sort(), entry.name).toEqual(
      Object.keys(entry.args).sort(),
    )
  }
})
