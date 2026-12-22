import { getCurrentWindow } from '@tauri-apps/api/window'
import { getCurrentWebview } from '@tauri-apps/api/webview'
import { open } from '@tauri-apps/plugin-dialog'
import {
  Activity,
  Archive,
  BadgeInfo,
  CircleAlert,
  FolderOpen,
  Folders,
  Layers3,
  RefreshCw,
  Settings as SettingsIcon,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  api,
  type ShortcutId,
  type ConfigBase,
  type Issue,
  type Language,
  refKey,
  type SasuserCandidate,
  type Session,
  sameRef,
  type View,
} from './api'
import { AppMark } from './components/AppMark'
import { useConfirmation } from './components/confirmation'
import { UpdateNotes } from './components/UpdateNotes'
import { emptyProjectDraft, projectDraft, type ProjectDraft } from './components/ProjectForm'
import { Toasts } from './components/Toasts'
import { browserLanguage, issueText, type MessageKey, pluralKey, translate } from './i18n'
import { I18nProvider } from './i18n/provider'
import type { Notice, NoticeTarget } from './lib/notice'
import { orderBy } from './lib/order'
import { onHostEvent } from './lib/host'
import {
  asDownloaded,
  asUpdateTask,
  checkManifest,
  classifySeenVersion,
  type DownloadRequest,
  isUpdateBusy,
  UPDATE_EVENT,
  type UpdateCheck,
  type UpdateTask,
} from './lib/update'
import { parseChangelog, updateSlice, type VersionNotes } from './lib/changelog'
import changelogData from './lib/changelog.json'
import { formatBytes } from './lib/format'
import { profileChoiceFor } from './lib/profile'
import { paletteAttribute, themeAttribute, zoomFactor } from './lib/settings'
import {
  expireToasts,
  pauseToast,
  pushToast,
  resumeToast,
  TOAST_LIFETIME_MS,
  type Toast,
  type ToastTone,
} from './lib/toast'
import { About } from './pages/About'
import { Configurations } from './pages/Configurations'
import { Diagnostics } from './pages/Diagnostics'
import { Projects } from './pages/Projects'
import { Settings as SettingsPage } from './pages/Settings'

type Page = 'projects' | 'configurations' | 'diagnostics' | 'settings' | 'about'

/**
 * why: Startup-script failures name a field in the project's form, and the form
 * both reports and repairs them; a row message would point at nothing the user
 * can see, so the launch opens the form instead.
 */
function isFormRepairable(failure: unknown): boolean {
  if (typeof failure !== 'object' || failure === null || !('code' in failure)) return false
  const code = (failure as Partial<Issue>).code
  return (
    code === 'startupNeedsMacro' ||
    code === 'startupNeedsPath' ||
    code === 'startupFileMissing' ||
    code === 'startupFileNotAbsolute'
  )
}

const navigation = [
  { id: 'projects', label: 'nav.projects', icon: Folders },
  { id: 'configurations', label: 'nav.configurations', icon: Layers3 },
  { id: 'diagnostics', label: 'nav.sessions', icon: Activity },
  { id: 'settings', label: 'nav.settings', icon: SettingsIcon },
  { id: 'about', label: 'nav.about', icon: BadgeInfo },
] as const

export function App() {
  const [view, setView] = useState<View | null>(null)
  const [page, setPage] = useState<Page>('projects')
  const mainRef = useRef<HTMLElement>(null)
  const [draft, setDraft] = useState<ProjectDraft | null>(null)
  const [profileCandidates, setProfileCandidates] = useState<SasuserCandidate[]>([])
  /** why: Which project's folders were loaded, so a keystroke never reloads them. */
  const [candidatesFor, setCandidatesFor] = useState<string | null>(null)
  const [pendingDraft, setPendingDraft] = useState<ProjectDraft | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  /**
   * why: Results about one project, keyed by that project, so a failure stays on its
   * own row instead of at the top of the page. A batch can fail several at once.
   */
  const [projectNotices, setProjectNotices] = useState<Record<string, Notice>>({})
  const [toasts, setToasts] = useState<Toast[]>([])
  /** why: The shell owns the download, so it keeps running while another page is open. */
  const [update, setUpdate] = useState<UpdateTask>({ kind: 'idle' })
  /** why: The last check outlives the About page, so coming back does not ask the release again. */
  const [updateCheck, setUpdateCheck] = useState<UpdateCheck>({ kind: 'idle' })
  /**
   * why: The upgrade notes still owed to the user. Kept mounted until the dialog's
   * exit reports gone, so acknowledging never cuts its own closing animation short.
   */
  const [notesRequest, setNotesRequest] = useState<{ from: string; slice: VersionNotes[] } | null>(
    null,
  )
  /** why: A modal opened into a tray-hidden window would block an unseen app; notes wait for first show. */
  const [windowVisible, setWindowVisible] = useState(true)
  const toastId = useRef(0)
  const [fallbackLanguage] = useState<Language>(browserLanguage)
  const saving = useRef(false)
  const revision = useRef(0)
  /**
   * why: A reorder is drawn before the store answers, so the poll must stay out of that
   * window or it repaints the order the write is about to replace.
   */
  const reorders = useRef(0)
  const reorderSeq = useRef(0)
  /** contract: The view as of the last handler, optimistic updates included. */
  const latestView = useRef<View | null>(null)
  latestView.current = view
  const language = view?.language ?? fallbackLanguage
  const t = translate(language)
  const dismissNotice = () => setNotice(null)
  const dropExpiredToasts = useCallback(
    () => setToasts((current) => expireToasts(current, Date.now())),
    [],
  )
  const pauseToastById = useCallback(
    (id: string) => setToasts((current) => pauseToast(current, id, Date.now())),
    [],
  )
  const resumeToastById = useCallback(
    (id: string) => setToasts((current) => resumeToast(current, id, Date.now())),
    [],
  )

  /** contract: A receipt that leaves on its own: the control that produced it already shows the result. */
  const showToast = useCallback(
    (key: MessageKey, values?: Record<string, string | number>, tone: ToastTone = 'receipt') => {
      const now = Date.now()
      toastId.current += 1
      setToasts((current) =>
        pushToast(current, {
          id: String(toastId.current),
          key,
          values,
          tone,
          expiresAt: now + TOAST_LIFETIME_MS,
          pausedAt: null,
        }),
      )
    },
    [],
  )
  const { confirm, confirmation } = useConfirmation({
    t,
    notice,
    onDismissNotice: dismissNotice,
  })

  useEffect(() => {
    const title = translate(language)('app.title')
    document.documentElement.lang = language
    document.title = title
    try {
      void getCurrentWindow()
        .setTitle(title)
        .catch(() => undefined)
    } catch {
      // Not running inside a Tauri window (unit tests, plain browser preview).
    }
  }, [language])

  useEffect(() => {
    const theme = themeAttribute(view?.themePreference ?? 'system')
    if (theme) document.documentElement.dataset.theme = theme
    else delete document.documentElement.dataset.theme
  }, [view?.themePreference])

  useEffect(() => {
    const palette = paletteAttribute(view?.palette ?? 'teal')
    if (palette) document.documentElement.dataset.palette = palette
    else delete document.documentElement.dataset.palette
  }, [view?.palette])

  useEffect(() => {
    // why: The scale is a webview factor, not a stylesheet value, so it has to be pushed
    // after every start as well as on change; nothing persists inside the webview itself.
    // It waits for the first view: zooming to 1 and then to the stored factor would be a
    // visible jump on every start.
    const zoom = view?.zoom
    if (!zoom) return
    try {
      void getCurrentWebview()
        .setZoom(zoomFactor(zoom))
        .catch(() => undefined)
    } catch {
      // Not running inside a Tauri webview (unit tests, plain browser preview).
    }
  }, [view?.zoom])

  const shownPage = useRef<Page>(page)
  useEffect(() => {
    // why: A page swap replaces everything under <main>. Without this the reader stays on
    // the sidebar button it just pressed and never hears the page it asked for; the heading
    // inside the region is the next thing read. Compared against the page already shown
    // rather than listed as a dependency, because the effect moves focus and reads no value
    // out of `page` — and the first render must not move focus on its own. The scroll
    // reset is explicit because <main> is the scroller now: focus() scrolls only its
    // ancestors, so it no longer carries the pane back to the top on its own.
    if (shownPage.current === page) return
    shownPage.current = page
    if (mainRef.current) mainRef.current.scrollTop = 0
    mainRef.current?.focus()
  })

  useEffect(() => {
    let alive = true
    async function poll() {
      if (saving.current) return
      const current = revision.current
      try {
        const next = await api.snapshot()
        if (alive && next && current === revision.current && !saving.current && !reorders.current)
          setView(next)
      } catch (failure) {
        if (alive && current === revision.current)
          setNotice({ tone: 'error', target: 'page', error: failure })
      }
    }
    void poll()
    const timer = window.setInterval(() => void poll(), 2800)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [])

  /**
   * why: One backend write. A success is a receipt — the surface already shows the
   * new state — so it never takes the page banner; only a failure stays on
   * screen, in the place that caused it.
   */
  async function mutate(
    action: () => Promise<View>,
    success?: MessageKey,
    target: NoticeTarget = 'page',
  ): Promise<View | null> {
    if (saving.current) return null
    saving.current = true
    revision.current += 1
    setBusy(true)
    setNotice(null)
    try {
      const next = await action()
      if (next) setView(next)
      if (success) showToast(success)
      return next ?? null
    } catch (failure) {
      setNotice({ tone: 'error', target, error: failure })
      return null
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  /** contract: A failure that belongs to one project; its row carries the message. */
  function reportProjectFailure(projectId: string, failure: unknown) {
    setProjectNotices((current) => ({
      ...current,
      [projectId]: { tone: 'error', target: 'project', projectId, error: failure },
    }))
  }

  function clearProjectFailure(projectId: string) {
    setProjectNotices((current) => {
      if (!(projectId in current)) return current
      const next = { ...current }
      delete next[projectId]
      return next
    })
  }

  async function launch(action: () => Promise<Session>, success: MessageKey, projectId?: string) {
    if (saving.current) return
    saving.current = true
    revision.current += 1
    setBusy(true)
    setNotice(null)
    try {
      const session = await action()
      if (projectId) clearProjectFailure(projectId)
      showToast(success, { name: session.name })
      const next = await api.snapshot()
      if (next) setView(next)
    } catch (failure) {
      // These name a field in the project's form, and the form can repair them;
      // a row message would only point at a field the user cannot see.
      const project = projectId
        ? view?.projects.find((project) => project.id === projectId)
        : undefined
      if (projectId && project && isFormRepairable(failure)) {
        await editProject(projectDraft(project))
      } else if (projectId) {
        reportProjectFailure(projectId, failure)
      } else {
        setNotice({ tone: 'error', target: 'page', error: failure })
      }
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  function navigate(next: Page) {
    setPage(next)
    setDraft(null)
    setPendingDraft(null)
    setNotice(null)
  }

  function beginConfigurationTrip(next: ProjectDraft) {
    setPendingDraft(next)
    setPage('configurations')
    setNotice(null)
  }

  function returnToDraft() {
    if (!pendingDraft) return
    // The parked draft may point at a configuration deleted while the trip was
    // in progress; never restore a dead reference.
    const alive =
      !pendingDraft.config ||
      (view?.configs ?? []).some((config) => sameRef(config.reference, pendingDraft.config))
    setDraft(alive ? pendingDraft : { ...pendingDraft, config: null })
    setPendingDraft(null)
    setPage('projects')
    setNotice(null)
  }

  async function saveProject(next: ProjectDraft) {
    const project = view?.projects.find((entry) => entry.id === next.id) ?? null
    const updated = await mutate(
      () =>
        api.saveProject(
          next.id,
          next.name.trim(),
          next.note.trim() || null,
          next.config,
          profileChoiceFor(project, next.profile),
          next.folder.trim() || null,
          next.startupFile.trim() || null,
          next.startupExposesPath,
        ),
      'notice.projectSaved',
      'form',
    )
    if (updated) setDraft(null)
  }

  /**
   * why: Open an empty form and load the folders SAS wrote before, so the first card
   * can already point at the layout the user tuned. Editing a draft afterwards
   * must not re-run this: it would reload the list on every keystroke and undo a
   * choice the user just made.
   */
  async function startNewProject() {
    setDraft({ ...emptyProjectDraft })
    let found: SasuserCandidate[] = []
    try {
      found = await api.sasuserCandidates(null)
    } catch (failure) {
      setNotice({ tone: 'error', target: 'form', error: failure })
    }
    setProfileCandidates(found)
    setDraft((current) => {
      // Only fill a draft that is still the untouched empty selection.
      if (!current || current.id !== null) return current
      if (current.profile.kind !== 'sasUser' || current.profile.path) return current
      const first = found[0]
      return {
        ...current,
        profile: first
          ? { kind: 'sasUser', path: first.path, layers: current.profile.layers }
          : { kind: 'fresh', layers: current.profile.layers },
      }
    })
  }

  /**
   * why: The edit form needs the folder list too: without it the card can only say
   * "no folder found" while the stored path sits unused in the draft. Loaded
   * once per project, so typing in the form never re-runs the scan.
   */
  async function editProject(next: ProjectDraft | null) {
    setDraft(next)
    const id = next?.id ?? null
    if (!id || next?.profile.kind !== 'sasUser' || candidatesFor === id) return
    setCandidatesFor(id)
    try {
      setProfileCandidates(await api.sasuserCandidates(next.profile.path || null))
    } catch (failure) {
      setNotice({ tone: 'error', target: 'form', error: failure })
    }
  }

  /** constraint: A folder outside `My SAS Files` is still a valid source, but must be picked. */
  async function browseProfile() {
    try {
      const picked = await open({ directory: true, title: t('dialog.browseFolder') })
      if (typeof picked !== 'string' || !picked) return
      const found = await api.sasuserCandidates(picked)
      setProfileCandidates(found)
      setDraft((current) =>
        current
          ? {
              ...current,
              profile: { kind: 'sasUser', path: picked, layers: current.profile.layers },
            }
          : current,
      )
    } catch (failure) {
      setNotice({ tone: 'error', target: 'page', error: failure })
    }
  }

  /** contract: The startup file stays typeable; picking one only fills the field in. */
  async function browseStartupFile() {
    try {
      const picked = await open({
        multiple: false,
        title: t('dialog.pickStartupFile'),
        filters: [{ name: t('project.sasProgram'), extensions: ['sas'] }],
      })
      if (typeof picked !== 'string' || !picked) return
      setDraft((current) => (current ? { ...current, startupFile: picked } : current))
    } catch (failure) {
      setNotice({ tone: 'error', target: 'form', error: failure })
    }
  }

  /** contract: The project folder stays typeable; picking one only fills the field in. */
  async function browseProjectFolder() {
    try {
      const picked = await open({ directory: true, title: t('dialog.browseFolder') })
      if (typeof picked !== 'string' || !picked) return
      setDraft((current) => (current ? { ...current, folder: picked } : current))
    } catch (failure) {
      setNotice({ tone: 'error', target: 'form', error: failure })
    }
  }

  async function deleteProject(id: string) {
    const name = view?.projects.find((project) => project.id === id)?.name
    confirm(
      t('project.deleteTitle'),
      t('project.deletePrompt', { name: name ?? '' }),
      t('common.deleteAction'),
      async () => {
        const next = await mutate(() => api.deleteProject(id), 'notice.projectDeleted', 'dialog')
        return next !== null
      },
    )
  }

  async function launchProject(id: string) {
    await launch(() => api.launchProject(id), 'notice.launched', id)
  }

  /**
   * why: The new order is drawn before the store answers, and in the same commit that drops
   * the drag styling. Waiting for the write is what made a dropped row snap back and swap
   * again once the answer landed: the order and the styling have to change in one frame.
   */
  async function reorderProjects(ids: string[]) {
    const before = latestView.current
    if (!before) return
    const seq = reorderSeq.current + 1
    reorderSeq.current = seq
    reorders.current += 1
    // A poll that started before this point carries the order we are replacing.
    revision.current += 1
    const optimistic = { ...before, projects: orderBy(before.projects, ids) }
    latestView.current = optimistic
    setView(optimistic)
    try {
      const next = await api.reorderProjects(ids)
      // Two quick moves can answer out of order; only the last request settles the view.
      if (seq === reorderSeq.current) setView(next)
    } catch (failure) {
      if (seq === reorderSeq.current) {
        setView(before)
        setNotice({ tone: 'error', target: 'page', error: failure })
      }
    } finally {
      reorders.current -= 1
    }
  }

  /**
   * why: Rewrite the script the form points at. The command renders nothing — the
   * form re-checks the file itself — so this never refreshes the view; it only
   * says `true` when the script was rewritten, which turns the switch on.
   */
  async function migrateStartup(path: string): Promise<boolean> {
    if (saving.current) return false
    saving.current = true
    setBusy(true)
    try {
      await api.migrateStartupFile(path)
      showToast('notice.startupMigrated')
      return true
    } catch (failure) {
      setNotice({ tone: 'error', target: 'form', error: failure })
      return false
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  async function launchBatch(ids: string[]): Promise<void> {
    if (saving.current) return
    saving.current = true
    revision.current += 1
    setBusy(true)
    setNotice(null)
    try {
      const results = await api.launchBatch(ids)
      // A batch reports on each project where the user was looking: its row.
      for (const result of results) {
        if (result.status === 'started') clearProjectFailure(result.id)
        else if (result.reason) reportProjectFailure(result.id, result.reason)
      }
      const started = results.filter((result) => result.status === 'started')
      const [firstStarted] = started
      if (started.length === 1 && firstStarted?.name)
        showToast('notice.launched', { name: firstStarted.name })
      else if (started.length > 0) showToast('notice.launchedMany', { count: started.length })
      const next = await api.snapshot()
      if (next) setView(next)
    } catch (failure) {
      setNotice({ tone: 'error', target: 'page', error: failure })
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  async function createConfiguration(base: ConfigBase, name: string | null) {
    const known = new Set((view?.configs ?? []).map((config) => refKey(config.reference)))
    const next = await mutate(
      () => api.createConfiguration(base, name),
      'notice.configurationCreated',
    )
    if (!next) return
    const created = next.configs.find((config) => !known.has(refKey(config.reference)))
    const createdId = created?.reference.kind === 'user' ? created.reference.id : null
    if (createdId) {
      setPendingDraft((pending) =>
        pending ? { ...pending, config: { kind: 'user', id: createdId } } : pending,
      )
    }
  }

  async function updateConfiguration(id: string, encoding: string, locale: string) {
    const next = await mutate(
      () => api.updateConfiguration(id, encoding, locale),
      'notice.configurationSaved',
      'dialog',
    )
    return next !== null
  }

  async function deleteConfiguration(id: string) {
    const name = view?.configs.find((config) => refKey(config.reference) === `user:${id}`)?.name
    confirm(
      t('configurations.deleteConfigurationTitle'),
      t('configurations.deleteConfigurationDetail', { name: name ?? '' }),
      t('common.deleteAction'),
      async () => {
        const next = await mutate(
          () => api.deleteConfiguration(id),
          'notice.configurationDeleted',
          'dialog',
        )
        return next !== null
      },
    )
  }

  /** why: The next step is the user's own, so this one is an instruction: it stays on the page. */
  async function startConfigSetup(id: string) {
    const next = await mutate(() => api.startConfigSetup(id), undefined, 'page')
    if (next) setNotice({ tone: 'instruction', target: 'page', key: 'notice.setupStarted' })
  }

  async function finishConfigSetup(id: string, save: boolean) {
    await mutate(
      () => api.finishConfigSetup(id, save),
      save ? 'notice.setupSaved' : 'notice.setupDiscarded',
      'page',
    )
  }

  async function clearDiagnostics() {
    confirm(
      t('sessions.clearRecordsTitle'),
      t('sessions.clearRecordsDetail'),
      t('sessions.clearRecordsAction'),
      async () => {
        const next = await mutate(() => api.clearDiagnostics(), 'notice.recordsCleared', 'dialog')
        return next !== null
      },
    )
  }

  async function changeSessionRetention(
    keepSessions: number | null,
    keepSessionBytes: number | null,
  ) {
    if (saving.current) return
    saving.current = true
    revision.current += 1
    setBusy(true)
    setNotice(null)
    try {
      const preview = await api.previewSessionRetention(keepSessions, keepSessionBytes)
      if (preview.removed > 0) {
        confirm(
          t('settings.sessionRetentionConfirmTitle'),
          t(pluralKey(language, 'settings.sessionRetentionConfirmBody', preview.removed), {
            count: preview.removed,
            size: formatBytes(preview.freedBytes),
          }),
          t('settings.sessionRetentionConfirmAction'),
          async () => {
            const next = await mutate(
              () => api.setSessionRetention(keepSessions, keepSessionBytes),
              undefined,
              'sessions',
            )
            return next !== null
          },
        )
      } else {
        const next = await api.setSessionRetention(keepSessions, keepSessionBytes)
        if (next) setView(next)
      }
    } catch (failure) {
      setNotice({ tone: 'error', target: 'sessions', error: failure })
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  async function saveSasPath(path: string) {
    await mutate(() => api.selectInstallation(path), 'notice.installationUpdated', 'sas')
  }

  async function autoDetectSas() {
    await mutate(() => api.clearInstallation(), 'settings.installationAutoDetected', 'sas')
  }

  /**
   * why: Rust decides what a close means; only the "leave SAS running behind" answer
   * comes back here, so the confirmation copy stays in the dictionary.
   */
  const quitRequested = useRef<() => void>(() => undefined)
  useEffect(() => {
    quitRequested.current = () => {
      const count = view?.sessions.filter((session) => session.status === 'running').length ?? 0
      confirm(
        t('quit.quitTitle'),
        t(pluralKey(language, 'quit.quitMessage', count), { count }),
        t('quit.quitAction'),
        async () => {
          await api.quit()
          return true
        },
      )
    }
  })
  useEffect(() => onHostEvent('quit-requested', () => quitRequested.current()), [])

  useEffect(
    () =>
      onHostEvent<unknown>(UPDATE_EVENT, (payload) => {
        const next = asUpdateTask(payload)
        if (next) setUpdate(next)
      }),
    [],
  )

  // An update that never finished left a marker behind; it is echoed once, and
  // the package stays so the about page can retry it instead of re-downloading.
  useEffect(() => {
    let alive = true
    void (async () => {
      const pending = await api.pendingUpdate().catch(() => null)
      if (!alive || !pending) return
      showToast('about.updateInterrupted', { version: `v${pending.version}` }, 'info')
      await api.acknowledgePendingUpdate().catch(() => undefined)
    })()
    return () => {
      alive = false
    }
  }, [showToast])

  // A package an earlier run downloaded is still an update; the about page can
  // offer it without asking for the same download again.
  useEffect(() => {
    let alive = true
    void (async () => {
      const found = await api.downloadedUpdate().catch(() => null)
      if (!alive) return
      const packageUpdate = asDownloaded(found)
      if (!packageUpdate) return
      setUpdate({ kind: 'ready', ...packageUpdate })
    })()
    return () => {
      alive = false
    }
  }, [])

  // A start asks the manifest once, so the about page has an answer instead of
  // starting a request of its own. Waiting for the first view keeps the request
  // off the first paint; a failure leaves the question for the page to ask again.
  const startupCheck = useRef(false)
  useEffect(() => {
    if (startupCheck.current || !view) return
    startupCheck.current = true
    if (!view.checkUpdatesOnStart || updateCheck.kind !== 'idle') return
    setUpdateCheck({ kind: 'checking' })
    void (async () => {
      try {
        setUpdateCheck(checkManifest(view.version, await api.releaseManifest()))
      } catch {
        setUpdateCheck({ kind: 'idle' })
      }
    })()
  }, [view, updateCheck.kind])

  /** contract: Recording the seen version never interrupts; a failure re-decides next launch. */
  const acknowledgeNotes = useCallback(() => {
    void api
      .acknowledgeVersion()
      .then((next) => setView(next))
      .catch(() => undefined)
  }, [])

  // An upgrade's notes are decided once, from the first snapshot: fresh installs
  // adopt this build silently, a seen older build owes its slice, and anything
  // else (same build, a newer seen version, missing bundled notes) stays quiet.
  const notesDecided = useRef(false)
  useEffect(() => {
    if (notesDecided.current || !view) return
    notesDecided.current = true
    const kind = classifySeenVersion(view.lastSeenVersion, view.version)
    if (kind === 'fresh') {
      acknowledgeNotes()
      return
    }
    if (kind !== 'show') return
    const from = view.lastSeenVersion.trim().replace(/^v/i, '')
    const slice = updateSlice(parseChangelog(changelogData) ?? [], from, view.version)
    if (slice.length > 0) setNotesRequest({ from, slice })
  }, [view, acknowledgeNotes])

  // Whether the main window is on screen at all. Probed on start and again on
  // every poll snapshot, and raised at once by a window focus (a tray restore
  // focuses the window), so hidden starts defer without a timer of our own.
  useEffect(() => {
    let alive = true
    try {
      void getCurrentWindow()
        .isVisible()
        .then((visible) => {
          if (alive) setWindowVisible(visible)
        })
        .catch(() => undefined)
    } catch {
      // Not inside a Tauri window (plain browser preview): treated as visible.
    }
    const onFocus = () => {
      if (alive) setWindowVisible(true)
    }
    window.addEventListener('focus', onFocus)
    return () => {
      alive = false
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  // While notes are pending behind a hidden window, each poll snapshot is a
  // chance the window came back without a focus event. Outside that wait the
  // shell makes no visibility calls at all.
  useEffect(() => {
    if (!view || !notesRequest || windowVisible) return
    let alive = true
    try {
      void getCurrentWindow()
        .isVisible()
        .then((visible) => {
          if (alive) setWindowVisible(visible)
        })
        .catch(() => undefined)
    } catch {
      // See the mount probe above.
    }
    return () => {
      alive = false
    }
  }, [view, notesRequest, windowVisible])

  async function startDownload(request: DownloadRequest) {
    // The row shows the download at once; the first event corrects the numbers.
    setUpdate({
      kind: 'downloading',
      tag: request.tag,
      version: request.version,
      done: 0,
      total: request.size,
    })
    try {
      await api.startUpdateDownload(request)
    } catch (failure) {
      // A download already running owns the row; erasing it would lose its progress.
      if (!isUpdateBusy(failure)) setUpdate({ kind: 'idle' })
      throw failure
    }
  }

  async function cancelDownload() {
    await api.cancelUpdateDownload()
    setUpdate({ kind: 'idle' })
  }

  function installDownloaded(sha256: string) {
    confirm(
      t('about.updateInstallTitle'),
      t('about.updateInstallBody'),
      t('about.updateInstall'),
      async () => {
        try {
          await api.installUpdate(sha256)
          return true
        } catch (failure) {
          // A package that failed its hash is gone from disk; the row must go back
          // to offering a download. The dialog stays up to explain the refusal.
          if (
            failure &&
            typeof failure === 'object' &&
            'code' in failure &&
            failure.code === 'updateChecksum'
          ) {
            setUpdate({ kind: 'idle' })
          }
          setNotice({ tone: 'error', target: 'dialog', error: failure })
          return false
        }
      },
    )
  }

  function report(failure: unknown) {
    setNotice({ tone: 'error', target: 'page', error: failure })
  }

  function openLog(id: string) {
    void api.openLog(id).catch(report)
  }

  function openSasuser(id: string) {
    void api.openSasuser(id).catch(report)
  }

  // focus_session answers with nothing, so it cannot ride `mutate`; the failure
  // (windowGone / noWindow / foregroundRefused) becomes the page notice.
  function focusSession(id: string) {
    void api.focusSession(id).catch(report)
  }

  // A refused chord reports where the control is: a toast, because a page banner
  // would shift the settings page for something the row already explains.
  function shortcutFailure(failure: unknown) {
    const code =
      failure && typeof failure === 'object' && 'code' in failure ? String(failure.code) : ''
    showToast(
      code === 'hotkeyTaken' ? 'settings.hotkeyTaken' : 'settings.hotkeyInvalid',
      undefined,
      'error',
    )
  }

  function setShortcut(id: ShortcutId, accelerator: string | null) {
    void api.setShortcut(id, accelerator).then(setView, shortcutFailure)
  }

  function setShortcutEnabled(id: ShortcutId, enabled: boolean) {
    void api.setShortcutEnabled(id, enabled).then(setView, shortcutFailure)
  }

  function openArchive() {
    void api.openArchive().catch(report)
  }

  function pickExe() {
    void (async () => {
      try {
        const selected = await open({
          title: t('dialog.pickSas'),
          filters: [{ name: t('dialog.windowsProgram'), extensions: ['exe'] }],
        })
        if (typeof selected === 'string' && selected) {
          await mutate(() => api.selectInstallation(selected), 'notice.installationUpdated', 'sas')
        }
      } catch (failure) {
        report(failure)
      }
    })()
  }

  return (
    <I18nProvider language={language}>
      <div className="app">
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-icon">
              <AppMark />
            </span>
            <span>{t('app.title')}</span>
          </div>
          <nav aria-label={t('app.navigation')}>
            {navigation.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`nav-item ${page === id ? 'selected' : ''}`}
                aria-current={page === id ? 'page' : undefined}
                onClick={() => navigate(id)}
              >
                <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                {t(label)}
              </button>
            ))}
          </nav>
        </aside>

        <main ref={mainRef} tabIndex={-1}>
          <div className="content">
            {view?.scanError && (
              <div className="banner warning">
                <CircleAlert size={18} aria-hidden="true" />
                <span>{issueText(language, view.scanError)}</span>
                <button type="button" className="button small" disabled={busy} onClick={pickExe}>
                  <FolderOpen size={15} aria-hidden="true" />
                  {t('dialog.chooseExe')}
                </button>
              </div>
            )}
            {view?.defaultError && !view.scanError && (
              <div className="banner warning">
                <CircleAlert size={18} aria-hidden="true" />
                <span>{issueText(language, view.defaultError)}</span>
                <button
                  type="button"
                  className="button small"
                  disabled={busy}
                  onClick={() => void mutate(() => api.refresh(), 'notice.refreshed')}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  {t('common.refresh')}
                </button>
              </div>
            )}
            {view?.archived && (
              <div className="banner info">
                <Archive size={18} aria-hidden="true" />
                <span>{t('notice.archiveNotice', { path: view.archived })}</span>
                <button
                  type="button"
                  className="button small"
                  disabled={busy}
                  onClick={openArchive}
                >
                  {t('common.openArchive')}
                </button>
              </div>
            )}
            {!view && (
              <p className="muted" role="status">
                {t('app.discovering')}
              </p>
            )}

            <div className="page-view" key={page}>
              {view && page === 'projects' && (
                <Projects
                  view={view}
                  draft={draft}
                  profileCandidates={profileCandidates}
                  notice={notice}
                  onDismissNotice={dismissNotice}
                  onBrowseProfile={() => void browseProfile()}
                  onBrowseFolder={() => void browseProjectFolder()}
                  onBrowseStartupFile={() => void browseStartupFile()}
                  onCheckStartupFile={(path, exposed) => api.checkStartupFile(path, exposed)}
                  onMigrateStartup={migrateStartup}
                  busy={busy}
                  onNewProject={() => void startNewProject()}
                  onDraft={(next) => void editProject(next)}
                  onCreateConfiguration={beginConfigurationTrip}
                  onSaveProject={saveProject}
                  onDeleteProject={deleteProject}
                  onLaunchProject={launchProject}
                  onReorderProjects={reorderProjects}
                  onFocusSession={focusSession}
                  onLaunchBatch={launchBatch}
                  projectNotices={projectNotices}
                  onDismissProjectNotice={(projectId) => clearProjectFailure(projectId)}
                />
              )}

              {view && page === 'configurations' && (
                <Configurations
                  view={view}
                  busy={busy}
                  notice={notice}
                  onDismissNotice={dismissNotice}
                  returnDraft={pendingDraft ? returnToDraft : null}
                  onCreate={createConfiguration}
                  onUpdate={updateConfiguration}
                  onDelete={deleteConfiguration}
                  onStartSetup={startConfigSetup}
                  onFinishSetup={finishConfigSetup}
                />
              )}

              {view && page === 'diagnostics' && (
                <Diagnostics
                  view={view}
                  busy={busy}
                  notice={notice}
                  onDismissNotice={dismissNotice}
                  onClear={clearDiagnostics}
                  onOpenLog={openLog}
                  onOpenSasuser={openSasuser}
                  onFocusSession={focusSession}
                  onLoadLog={api.sessionLog}
                />
              )}

              {view && page === 'settings' && (
                <SettingsPage
                  view={view}
                  busy={busy}
                  notice={notice}
                  onDismissNotice={dismissNotice}
                  onPalette={(palette) =>
                    void mutate(() => api.setPalette(palette), undefined, 'interface')
                  }
                  onZoom={(zoom) => void mutate(() => api.setZoom(zoom), undefined, 'interface')}
                  onTheme={(preference) =>
                    void mutate(() => api.setTheme(preference), undefined, 'interface')
                  }
                  onLanguage={(preference) =>
                    void mutate(() => api.setLanguage(preference), undefined, 'interface')
                  }
                  onSavePath={saveSasPath}
                  onBrowse={pickExe}
                  onAutoDetect={autoDetectSas}
                  onStartup={(enabled) =>
                    void mutate(() => api.setStartup(enabled), undefined, 'window')
                  }
                  onStartMinimized={(enabled) =>
                    void mutate(() => api.setStartMinimized(enabled), undefined, 'window')
                  }
                  onCloseToTray={(enabled) =>
                    void mutate(() => api.setCloseToTray(enabled), undefined, 'window')
                  }
                  onCheckUpdatesOnStart={(enabled) =>
                    void mutate(() => api.setCheckUpdatesOnStart(enabled), undefined, 'updates')
                  }
                  onSessionRetention={(keepSessions, keepSessionBytes) =>
                    void changeSessionRetention(keepSessions, keepSessionBytes)
                  }
                  onClearRecords={clearDiagnostics}
                  onShortcut={setShortcut}
                  onShortcutEnabled={setShortcutEnabled}
                />
              )}

              {view && page === 'about' && (
                <About
                  view={view}
                  task={update}
                  check={updateCheck}
                  onCheck={setUpdateCheck}
                  onOpenRepository={() => api.openRepository()}
                  onOpenIssues={() => api.openIssues()}
                  onOpenReleases={() => api.openReleases()}
                  onCheckUpdate={() => api.releaseManifest()}
                  onCheckVersion={(version) => api.releaseManifestFor(version)}
                  onVerifyDownloaded={(version, sha256) => api.verifyDownloaded(version, sha256)}
                  onStartDownload={startDownload}
                  onCancelDownload={cancelDownload}
                  onInstall={(sha256) => installDownloaded(sha256)}
                  onDiscardUpdate={(version) => api.discardDownloadedUpdate(version)}
                  onUpdateInvalid={() => setUpdate({ kind: 'idle' })}
                />
              )}
            </div>
          </div>
        </main>
        {confirmation}
        {notesRequest && windowVisible && !confirmation && view && (
          <UpdateNotes
            t={t}
            language={language}
            currentVersion={view.version}
            lastSeenVersion={notesRequest.from}
            slice={notesRequest.slice}
            onOpenRelease={(tag) => void api.openRelease(tag).catch(() => undefined)}
            onDismiss={acknowledgeNotes}
            onGone={() => setNotesRequest(null)}
          />
        )}
        <Toasts
          toasts={toasts}
          onExpire={dropExpiredToasts}
          onPause={pauseToastById}
          onResume={resumeToastById}
        />
      </div>
    </I18nProvider>
  )
}
