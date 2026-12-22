import { invoke } from '@tauri-apps/api/core'

export type Issue = { code: string; detail?: string }
/** contract: One in-app download, as the about page hands it to the shell. */
export type UpdateDownloadRequest = {
  tag: string
  version: string
  url: string
  size: number
  checksumsUrl: string
}
/** contract: A download that reached the installer but never came back as a newer app. */
export type PendingUpdate = { version: string }
/** contract: A package a previous run downloaded, still newer than the running app. */
export type DownloadedUpdate = { tag: string; version: string; total: number }
export type Language = 'en' | 'ja' | 'zh-Hans' | 'zh-Hant' | 'ko' | 'de' | 'es' | 'fr'
export type Preference = 'system' | Language
export type ThemePreference = 'system' | 'dark' | 'light'
export type PaletteId =
  | 'teal'
  | 'indigo'
  | 'violet'
  | 'ruby'
  | 'amber'
  | 'graphite'
  | 'paper'
  | 'contrast'
export type PresetStatus = 'verified' | 'failed' | 'unverified'
export type ConfigRef = { kind: 'builtIn'; code: string } | { kind: 'user'; id: string }
export type ConfigBase =
  | { kind: 'default' }
  | { kind: 'builtIn'; code: string }
  | { kind: 'user'; id: string }
export type Config = {
  reference: ConfigRef
  name: string
  encoding: string | null
  locale: string | null
  uiLanguage: string | null
  preset: PresetStatus
  derivedFrom: string | null
  hasProfile: boolean
  error: Issue | null
}
/** contract: Which layers of the user folder a project snapshot carries. */
export type ProfileLayers = { interface: boolean; environment: boolean; templates: boolean }
export type ProfileOrigin =
  | { kind: 'sasUser'; path: string }
  | { kind: 'configSnapshot'; config: string }
  | { kind: 'fresh' }
/** contract: What a project's snapshot holds now; `files: 0` means nothing captured yet. */
export type ProjectProfile = {
  origin: ProfileOrigin | null
  layers: ProfileLayers
  files: number
  /** contract: Catalogs the declared layers need but the snapshot does not hold. */
  missing: number
}
/** contract: What the form asks the backend to do with a project's snapshot. */
export type ProfileChoice =
  | { kind: 'keep' }
  | { kind: 'sasUser'; path: string; layers: ProfileLayers }
  | { kind: 'configSnapshot'; config: string; layers: ProfileLayers }
  | { kind: 'fresh'; layers: ProfileLayers }
/** contract: A version folder under `Documents\My SAS Files` that holds catalogs. */
/** contract: Per-layer count of the whitelisted catalogs a folder holds. */
export type LayerCounts = { interface: number; environment: number; templates: number }
export type SasuserCandidate = {
  path: string
  version: string
  files: number
  present: LayerCounts
  modified: number
}
export type Project = {
  id: string
  name: string
  note: string | null
  config: ConfigRef | null
  profile: ProjectProfile | null
  /** contract: The project folder SAS starts in; null opens in its own SASUSER folder. */
  folder: string | null
  /** contract: A project's own autoexec file SAS runs at launch; null when it has none. */
  startupFile: string | null
  /** contract: Whether the launch also tells the session where that file is. */
  startupExposesPath: boolean
}
export type SessionStage = 'exe' | 'cfg' | 'profile' | 'spawn' | 'started'
export type SessionStatus = 'running' | 'exited' | 'setup' | 'cleanupPending' | 'unknown'
/** contract: The preference layers a launch actually seeded, not the ones it asked for. */
export type ProfileSeed = { files: number; layers: ProfileLayers }
export type Chain = {
  label: string
  thinCfg: string | null
  factoryCfg: string | null
  encoding: string | null
  locale: string | null
  sasuser: string
  /** contract: The folder this session actually started in; null when it used SASUSER. */
  folder: string | null
  profile: ProfileSeed | null
  log: string | null
}
/** contract: The shortcuts this app owns. The wire id is what the commands take. */
export type ShortcutId = 'quickSwitch'

export type Shortcut = {
  id: ShortcutId
  enabled: boolean
  /** contract: The chord the field shows: the recorded one, or the built-in default. */
  accelerator: string
  /** contract: Whether the shown chord is the built-in default. */
  isDefault: boolean
  /** contract: False while the shortcut is off, or when the OS refused the chord. */
  registered: boolean
}

/** contract: One row of the hotkey panel, pushed with the `overlay:open` event. */
export type OverlayEntry = {
  id: string
  name: string
  startedAt: number
}

/** contract: One hotkey press: the rows plus the language and look the main window uses. */
export type OverlayPayload = {
  entries: OverlayEntry[]
  language: Language
  themePreference: ThemePreference
  palette: PaletteId
  /** contract: The press this payload belongs to; its width reply carries it back. */
  press: number
  /** contract: The target display's DPR; the renderer must adopt it before measuring. */
  scale: number
}

export type Session = {
  id: string
  name: string
  kind: 'project' | 'setup'
  configId: string | null
  /** contract: The project this session belongs to; null for a settings session. */
  projectId: string | null
  status: SessionStatus
  exitCode: number | null
  startedAt: number
  stage: SessionStage
  argv: string[]
  chain: Chain
  sasuserWritable: boolean
  errors: number
  warnings: number
  hints: Issue[]
  failure: Issue | null
}
export type LogSeverity = 'error' | 'warning'
/** contract: A log that was never written and one that cannot be read are different answers. */
export type LogState = 'ok' | 'missing' | 'unreadable'
export type LogEntry = {
  /** contract: 1-based line number of the marker line. */
  line: number
  severity: LogSeverity
  /** contract: The entry verbatim; SAS' continuation lines are already folded in. */
  text: string
}
export type SessionLog = {
  state: LogState
  errors: number
  warnings: number
  entries: LogEntry[]
  /** why: The scan hit its cap, so the counts are a floor: `2000+`. */
  truncated: boolean
  scannedBytes: number
}
/** contract: Mirrors `diagnostics::MAX_ENTRIES`: a truncated report lists only this many. */
export const LOG_ENTRY_CAP = 2000
export type BatchResult = {
  id: string
  name: string | null
  status: 'started' | 'skipped' | 'failed'
  reason: Issue | null
}
/** contract: The interface scales the app offers. The strings are percentages, so the stored
 *  setting, the select's value and the Rust enum's serde name are all the same text. */
export type Zoom = '100' | '125' | '150' | '175' | '200'

/** contract: What the stored session records take on disk, split for the usage card. */
export type SessionStorage = {
  bytes: number
  logBytes: number
  sasuserBytes: number
  infoBytes: number
  /** contract: Exited project records the retention limits may prune. */
  exitedRecords: number
  exitedBytes: number
  earliest: number | null
  /** contract: True while an older record could not be deleted and will be retried. */
  prunePending: boolean
}

/** contract: What applying retention limits would delete right now. */
export type RetentionPreview = { removed: number; freedBytes: number }

export type View = {
  exe: string | null
  defaultConfig: Config | null
  defaultError: Issue | null
  scanError: Issue | null
  configs: Config[]
  projects: Project[]
  sessions: Session[]
  archived: string | null
  languagePreference: Preference
  language: Language
  systemLanguage: string
  themePreference: ThemePreference
  palette: PaletteId
  zoom: Zoom
  closeToTray: boolean
  version: string
  /** contract: The commit this build came from, `-dirty` when the tree was modified. */
  commit: string
  startMinimized: boolean
  autostart: boolean
  /** contract: Whether a start asks the release manifest once, for the about page to show. */
  checkUpdatesOnStart: boolean
  /** contract: The newest build whose notes were acknowledged; empty until one is. */
  lastSeenVersion: string
  /** contract: Every shortcut the app owns; each row carries its own switch. */
  shortcuts: Shortcut[]
  /** contract: How many exited session records to keep; null is no count limit. */
  keepSessions: number | null
  /** contract: Bytes of stored session records to keep; null is no storage limit. */
  keepSessionBytes: number | null
  sessionStorage: SessionStorage
}

/** contract: Reference equality for the three-state project configuration pointer. */
export const sameRef = (a: ConfigRef | null | undefined, b: ConfigRef | null | undefined) =>
  a?.kind === b?.kind &&
  (a?.kind === 'user'
    ? a.id === (b as Extract<ConfigRef, { kind: 'user' }> | undefined)?.id
    : a?.kind === 'builtIn' &&
      a.code === (b as Extract<ConfigRef, { kind: 'builtIn' }> | undefined)?.code)

/** contract: Stable identity of a configuration reference, used as a React key. */
export const refKey = (ref: ConfigRef | null | undefined) =>
  ref ? (ref.kind === 'user' ? `user:${ref.id}` : `builtIn:${ref.code}`) : 'default'

export const api = {
  snapshot: () => invoke<View>('snapshot'),
  sasuserCandidates: (extra: string | null) =>
    invoke<SasuserCandidate[]>('sasuser_candidates', { extra }),
  refresh: () => invoke<View>('refresh_configs'),
  selectInstallation: (path: string) => invoke<View>('select_installation', { path }),
  setLanguage: (preference: Preference) => invoke<View>('set_language', { preference }),
  clearInstallation: () => invoke<View>('clear_installation'),
  setTheme: (preference: ThemePreference) => invoke<View>('set_theme', { preference }),
  setPalette: (palette: PaletteId) => invoke<View>('set_palette', { palette }),
  setZoom: (zoom: Zoom) => invoke<View>('set_zoom', { zoom }),
  setCloseToTray: (enabled: boolean) => invoke<View>('set_close_to_tray', { enabled }),
  setStartup: (enabled: boolean) => invoke<View>('set_startup', { enabled }),
  setStartMinimized: (enabled: boolean) => invoke<View>('set_start_minimized', { enabled }),
  setCheckUpdatesOnStart: (enabled: boolean) =>
    invoke<View>('set_check_updates_on_start', { enabled }),
  previewSessionRetention: (keepSessions: number | null, keepSessionBytes: number | null) =>
    invoke<RetentionPreview>('preview_session_retention', { keepSessions, keepSessionBytes }),
  setSessionRetention: (keepSessions: number | null, keepSessionBytes: number | null) =>
    invoke<View>('set_session_retention', { keepSessions, keepSessionBytes }),
  setShortcut: (id: ShortcutId, accelerator: string | null) =>
    invoke<View>('set_shortcut', { id, accelerator }),
  setShortcutEnabled: (id: ShortcutId, enabled: boolean) =>
    invoke<View>('set_shortcut_enabled', { id, enabled }),
  quit: () => invoke<void>('quit'),
  saveProject: (
    id: string | null,
    name: string,
    note: string | null,
    config: ConfigRef | null,
    profile: ProfileChoice | null,
    folder: string | null,
    startupFile: string | null,
    startupExposesPath: boolean,
  ) =>
    invoke<View>('save_project', {
      id,
      name,
      note,
      config,
      profile,
      folder,
      startupFile,
      startupExposesPath,
    }),
  deleteProject: (id: string) => invoke<View>('delete_project', { id }),
  /**
   * contract: The project order, sent as the page rendered it. A list that is no longer
   * the store's set changes nothing, so a stale window cannot drop a project.
   */
  reorderProjects: (ids: string[]) => invoke<View>('reorder_projects', { ids }),
  /**
   * contract: What saving or launching would say about this startup file, asked while the
   * form is still open: a path that cannot be saved, or a script that reads a
   * variable this project does not provide. `null` means nothing to report.
   */
  checkStartupFile: (path: string, exposed: boolean) =>
    invoke<Issue | null>('check_startup_file', { path, exposed }),
  /** contract: Rewrite the script at `path` and keep the original as `<name>.bak`. */
  migrateStartupFile: (path: string) => invoke<null>('migrate_startup_file', { path }),
  createConfiguration: (base: ConfigBase, name: string | null) =>
    invoke<View>('create_configuration', { base, name }),
  updateConfiguration: (id: string, encoding: string, locale: string) =>
    invoke<View>('update_configuration', { id, encoding, locale }),
  deleteConfiguration: (id: string) => invoke<View>('delete_configuration', { id }),
  startConfigSetup: (id: string) => invoke<View>('start_config_setup', { id }),
  finishConfigSetup: (id: string, save: boolean) =>
    invoke<View>('finish_config_setup', { id, save }),
  launchProject: (id: string) => invoke<Session>('launch_project', { id }),
  launchBatch: (ids: string[]) => invoke<BatchResult[]>('launch_batch', { ids }),
  clearDiagnostics: () => invoke<View>('clear_diagnostics'),
  openLog: (id: string) => invoke<void>('open_log', { id }),
  sessionLog: (id: string) => invoke<SessionLog>('session_log', { id }),
  focusSession: (id: string) => invoke<void>('focus_session', { id }),
  hideOverlay: () => invoke<void>('hide_overlay'),
  /** contract: The measured card width, unlocking the panel only after it is laid out. */
  revealOverlay: (press: number, width: number) => invoke<void>('reveal_overlay', { press, width }),
  openSasuser: (id: string) => invoke<void>('open_sasuser', { id }),
  openArchive: () => invoke<void>('open_archive'),
  openRepository: () => invoke<void>('open_repository'),
  openIssues: () => invoke<void>('open_issues'),
  openRelease: (tag: string) => invoke<void>('open_release', { tag }),
  openReleases: () => invoke<void>('open_releases'),
  releaseManifest: () => invoke<string>('release_manifest'),
  startUpdateDownload: (request: UpdateDownloadRequest) =>
    invoke<void>('start_update_download', { ...request }),
  cancelUpdateDownload: () => invoke<void>('cancel_update_download'),
  installUpdate: (sha256: string) => invoke<void>('install_update', { sha256 }),
  pendingUpdate: () => invoke<PendingUpdate | null>('pending_update'),
  acknowledgePendingUpdate: () => invoke<void>('acknowledge_pending_update'),
  /** contract: Record this build as seen; the backend writes its own version, never the page's. */
  acknowledgeVersion: () => invoke<View>('acknowledge_version'),
  downloadedUpdate: () => invoke<DownloadedUpdate | null>('downloaded_update'),
  verifyDownloaded: (version: string, sha256: string) =>
    invoke<boolean>('verify_downloaded', { version, sha256 }),
  releaseManifestFor: (version: string) =>
    invoke<string | null>('release_manifest_for', { version }),
  discardDownloadedUpdate: (version: string) =>
    invoke<void>('discard_downloaded_update', { version }),
}
