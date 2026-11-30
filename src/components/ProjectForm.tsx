import { type FormEvent, type ReactNode, useId, useState } from 'react'
import type { Config, ConfigRef, SasuserCandidate } from '../api'
import { configReady } from '../lib/config'
import { emptyProfileDraft, type ProfileDraft, profileReady } from '../lib/profile'
import { ConfigChoice } from './ConfigChoice'
import { FieldLabel } from './form-fields'
import { Switch } from './Switch'
import { Tooltip } from './Tooltip'
import { UserFolderChoice } from './UserFolderChoice'
import { useT } from '../i18n/provider'
import { NoticeArea } from './NoticeArea'

export type ProjectDraft = {
  id: string | null
  name: string
  note: string
  config: ConfigRef | null
  profile: ProfileDraft
  /** The project folder SAS starts in; an empty string means "use SASUSER". */
  folder: string
  /** The project's own autoexec file; an empty string means "run none". */
  startupFile: string
  /** Whether the session is told where that file is (`SAS_EXECFILEPATH`). */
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

/**
 * One form for new projects, project edits, and the collapsed temporary launch.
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
  startupNeedsMigration = false,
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
  /** The stored script still reads the variable the session cannot fill. */
  startupNeedsMigration?: boolean
  onMigrateStartup?: () => void
  /** The last save's outcome, shown next to the buttons it belongs to. */
  notice?: ReactNode
}) {
  const t = useT()
  const nameId = useId()
  const noteId = useId()
  const startupId = useId()
  const folderId = useId()
  const exposeId = useId()
  const errorId = useId()
  const [nameMissing, setNameMissing] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = draft.name.trim()
    if (!name) {
      setNameMissing(true)
      return
    }
    setNameMissing(false)
    onSubmit({ ...draft, name, note: draft.note.trim() })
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
          <Tooltip label={t('common.helpHint')} text={t('project.folderHint')} />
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
            id={startupId}
            name="startupFile"
            value={draft.startupFile}
            placeholder={t('project.startupFileHint')}
            spellCheck={false}
            disabled={busy}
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
          <Tooltip label={t('common.helpHint')} text={t('project.startupExposesPathHint')} />
          <Switch
            labelledBy={exposeId}
            checked={draft.startupExposesPath}
            disabled={busy || draft.startupFile === ''}
            onChange={(next) => onChange({ ...draft, startupExposesPath: next })}
          />
        </div>
        {startupNeedsMigration && (
          <div className="field-switch">
            <span className="field-hint">{t('project.startupNeedsMigrationHint')}</span>
            {onMigrateStartup && (
              <button type="button" className="button small" onClick={onMigrateStartup}>
                {t('project.migrateStartup')}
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
