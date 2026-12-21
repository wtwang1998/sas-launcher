import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import type { Config, ConfigRef, Issue, Project, SasuserCandidate } from '../api'
import { configReady } from '../lib/config'
import {
  emptyProfileDraft,
  profileDraftFrom,
  type ProfileDraft,
  profileReady,
} from '../lib/profile'
import { ConfigChoice } from './ConfigChoice'
import { FieldLabel } from './form-fields'
import { Switch } from './Switch'
import { Tooltip } from './Tooltip'
import { UserFolderChoice } from './UserFolderChoice'
import { useI18n } from '../i18n/provider'
import { issueText } from '../i18n'
import { NoticeArea } from './NoticeArea'

export type ProjectDraft = {
  id: string | null
  name: string
  note: string
  config: ConfigRef | null
  profile: ProfileDraft
  /** contract: The project folder SAS starts in; an empty string means "use SASUSER". */
  folder: string
  /** contract: The project's own autoexec file; an empty string means "run none". */
  startupFile: string
  /** contract: Whether the session is told where that file is (`SAS_EXECFILEPATH`). */
  startupExposesPath: boolean
}

export const emptyProjectDraft: ProjectDraft = {
  id: null,
  name: '',
  note: '',
  config: null,
  profile: emptyProfileDraft,
  folder: '',
  startupFile: '',
  startupExposesPath: false,
}

/** contract: The editable copy of a stored project; the one place the shapes meet. */
export function projectDraft(project: Project): ProjectDraft {
  return {
    id: project.id,
    name: project.name,
    note: project.note ?? '',
    config: project.config,
    profile: profileDraftFrom(project.profile),
    folder: project.folder ?? '',
    startupFile: project.startupFile ?? '',
    startupExposesPath: project.startupExposesPath,
  }
}

/**
 * contract: One form for new projects, project edits, and the collapsed temporary launch.
 * The submitted draft already has its name and note trimmed.
 */
export function ProjectForm({
  draft,
  configs,
  defaultConfig,
  profileCandidates,
  busy,
  running = false,
  submitLabel,
  onChange,
  onSubmit,
  onCancel,
  onCreateConfiguration,
  onBrowseProfile,
  onBrowseFolder,
  onBrowseStartupFile,
  onCheckStartupFile,
  onMigrateStartup,
  notice,
}: {
  draft: ProjectDraft
  configs: Config[]
  defaultConfig: Config | null
  profileCandidates: SasuserCandidate[]
  busy: boolean
  running?: boolean
  submitLabel: string
  onChange: (draft: ProjectDraft) => void
  onSubmit: (draft: ProjectDraft) => void
  onCancel?: () => void
  onCreateConfiguration?: () => void
  onBrowseProfile?: () => void
  onBrowseFolder?: () => void
  onBrowseStartupFile?: () => void
  /**
   * contract: Reports what saving or launching this path would say, before either is
   * asked: the field shows the refusal while the form is still open.
   */
  onCheckStartupFile?: (path: string, exposed: boolean) => Promise<Issue | null>
  /**
   * why: Rewrites the script at that path; resolves `true` when it now reads the
   * variable the session provides, so the switch has to be turned on.
   */
  onMigrateStartup?: (path: string) => Promise<boolean>
  /** contract: The last save's outcome, shown next to the buttons it belongs to. */
  notice?: ReactNode
}) {
  const { language, t } = useI18n()
  const nameId = useId()
  const noteId = useId()
  const startupId = useId()
  const folderId = useId()
  const exposeId = useId()
  const errorId = useId()
  const startupIssueId = useId()
  const [nameMissing, setNameMissing] = useState(false)
  const [startupIssue, setStartupIssue] = useState<Issue | null>(null)
  const startupField = useRef<HTMLInputElement>(null)
  const checkSequence = useRef(0)
  // The check is a function the page hands in; keeping the latest one in a ref
  // keeps a new identity every render from restarting the debounce.
  const check = useRef(onCheckStartupFile)
  check.current = onCheckStartupFile
  const ask = useCallback(async (path: string, exposed: boolean) => {
    const sequence = ++checkSequence.current
    try {
      const issue = (await check.current?.(path, exposed)) ?? null
      if (checkSequence.current === sequence) setStartupIssue(issue)
    } catch {
      // A check that cannot run reports nothing; the save says the truth.
    }
  }, [])

  // Ask about the path once typing pauses: the answer saving and launching would
  // give, shown while the form is still open instead of after a refused submit.
  useEffect(() => {
    const path = draft.startupFile.trim()
    if (!path) {
      setStartupIssue(null)
      return
    }
    const timer = window.setTimeout(() => void ask(path, draft.startupExposesPath), 400)
    return () => {
      window.clearTimeout(timer)
      checkSequence.current += 1
    }
  }, [draft.startupFile, draft.startupExposesPath, ask])

  /**
   * why: Codes that keep the save from succeeding, so they read as errors. Reading
   * the path variable with the switch off is the one that only blocks a launch.
   */
  const startupBlocking = startupIssue !== null && startupIssue.code !== 'startupNeedsPath'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = draft.name.trim()
    if (!name) {
      setNameMissing(true)
      return
    }
    setNameMissing(false)
    const path = draft.startupFile.trim()
    if (path && check.current) {
      // The debounced answer may be stale, and the backend would refuse anyway:
      // ask once more so the refusal lands beside the field, not in a toast.
      try {
        const issue = await check.current(path, draft.startupExposesPath)
        if (issue) {
          setStartupIssue(issue)
          startupField.current?.focus()
          return
        }
      } catch {
        // Fall through: the save reports its own failure.
      }
    }
    onSubmit({ ...draft, name, note: draft.note.trim() })
  }

  /**
   * why: Rewrite the script the field points at. A migrated script reads the macro
   * variable the session only provides when the project asks for it, so the
   * switch follows the rewrite instead of being a second thing to remember.
   */
  async function migrateScript() {
    if (!onMigrateStartup) return
    const migrated = await onMigrateStartup(draft.startupFile.trim())
    if (migrated) {
      setStartupIssue(null)
      onChange({ ...draft, startupExposesPath: true })
      // Rewriting changes neither the path nor necessarily the switch, so ask again explicitly.
      void ask(draft.startupFile.trim(), true)
    }
  }

  return (
    <form className="editor" noValidate onSubmit={submit}>
      <p className="form-legend">{t('form.requiredLegend')}</p>
      <div className="field">
        <label htmlFor={nameId}>
          <FieldLabel label={t('project.name')} required />
        </label>
        <input
          id={nameId}
          name="name"
          value={draft.name}
          maxLength={100}
          placeholder={t('project.example')}
          disabled={busy}
          aria-invalid={nameMissing || undefined}
          aria-describedby={nameMissing ? errorId : undefined}
          onChange={(event) => {
            setNameMissing(false)
            onChange({ ...draft, name: event.target.value })
          }}
        />
        {nameMissing && (
          <p className="field-error" id={errorId}>
            {t('project.nameRequired')}
          </p>
        )}
      </div>
      <div className="field">
        <span className="field-title">{t('project.configSelection')}</span>
        <ConfigChoice
          value={draft.config}
          configs={configs}
          defaultConfig={defaultConfig}
          busy={busy}
          onCreateConfiguration={onCreateConfiguration}
          onChange={(config) => onChange({ ...draft, config })}
        />
      </div>
      <div className="field">
        <span className="field-title">{t('profile.userFolderGroup')}</span>
        <UserFolderChoice
          value={draft.profile}
          candidates={profileCandidates}
          configs={configs}
          busy={busy || running}
          onBrowse={onBrowseProfile}
          onChange={(profile) => onChange({ ...draft, profile })}
        />
        {running && <p className="field-hint">{t('profile.lockedWhileRunning')}</p>}
      </div>
      <div className="field">
        <div className="field-label-with-help">
          <label htmlFor={folderId}>
            <FieldLabel label={t('project.folder')} />
          </label>
          <Tooltip
            label={t('common.helpHint')}
            title={t('project.folder')}
            text={t('project.folderHint')}
          />
        </div>
        <div className="field-path">
          <input
            id={folderId}
            name="folder"
            value={draft.folder}
            spellCheck={false}
            disabled={busy}
            onChange={(event) => onChange({ ...draft, folder: event.target.value })}
          />
          {onBrowseFolder && (
            <button type="button" className="button small" disabled={busy} onClick={onBrowseFolder}>
              {t('dialog.browseFolder')}
            </button>
          )}
          {draft.folder !== '' && (
            <button
              type="button"
              className="button small"
              disabled={busy}
              onClick={() => onChange({ ...draft, folder: '' })}
            >
              {t('common.clearFolder')}
            </button>
          )}
        </div>
      </div>
      <div className="field">
        <label htmlFor={startupId}>
          <FieldLabel label={t('project.startupFile')} />
        </label>
        <div className="field-path">
          <input
            ref={startupField}
            id={startupId}
            name="startupFile"
            value={draft.startupFile}
            placeholder={t('project.startupFileHint')}
            spellCheck={false}
            disabled={busy}
            aria-invalid={startupBlocking || undefined}
            aria-describedby={startupIssue ? startupIssueId : undefined}
            onChange={(event) => onChange({ ...draft, startupFile: event.target.value })}
          />
          {onBrowseStartupFile && (
            <button
              type="button"
              className="button small"
              disabled={busy}
              onClick={onBrowseStartupFile}
            >
              {t('dialog.browseStartupFile')}
            </button>
          )}
          {draft.startupFile !== '' && (
            <button
              type="button"
              className="button small"
              disabled={busy}
              onClick={() => onChange({ ...draft, startupFile: '' })}
            >
              {t('common.clearStartupFile')}
            </button>
          )}
        </div>
        <div className="field-switch">
          <span id={exposeId} className="field-switch-label">
            {t('project.startupExposesPath')}
          </span>
          <Tooltip
            label={t('common.helpHint')}
            title={t('project.startupExposesPath')}
            text={t('project.startupExposesPathHint')}
          />
          <Switch
            labelledBy={exposeId}
            checked={draft.startupExposesPath}
            disabled={busy || draft.startupFile === ''}
            onChange={(next) => onChange({ ...draft, startupExposesPath: next })}
          />
        </div>
        {startupIssue && (
          <div className="field-switch">
            <span
              id={startupIssueId}
              className={startupBlocking ? 'field-error' : 'field-hint'}
              role={startupBlocking ? 'alert' : 'status'}
            >
              {issueText(language, startupIssue)}
            </span>
            {startupIssue.code === 'startupNeedsMacro' && onMigrateStartup && (
              <button
                type="button"
                className="button small"
                disabled={busy}
                onClick={() => void migrateScript()}
              >
                {t('project.migrateStartup')}
              </button>
            )}
            {startupIssue.code === 'startupNeedsPath' && (
              <button
                type="button"
                className="button small"
                disabled={busy}
                onClick={() => onChange({ ...draft, startupExposesPath: true })}
              >
                {t('project.startupProvidePath')}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="field">
        <label htmlFor={noteId}>
          <FieldLabel label={t('project.note')} />
        </label>
        <textarea
          id={noteId}
          rows={3}
          maxLength={2000}
          value={draft.note}
          placeholder={t('project.noteHint')}
          disabled={busy}
          onChange={(event) => onChange({ ...draft, note: event.target.value })}
        />
      </div>
      <NoticeArea open={Boolean(notice)}>{notice}</NoticeArea>
      <div className="form-actions">
        {onCancel && (
          <button type="button" className="button" disabled={busy} onClick={onCancel}>
            {t('common.cancel')}
          </button>
        )}
        <button
          type="submit"
          className="button primary"
          disabled={busy || !configReady(draft.config) || !profileReady(draft.profile)}
        >
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
