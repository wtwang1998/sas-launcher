import { Layers3 } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { Config, ConfigBase, ConfigRef, View } from '../api'
import { ConfigRow } from '../components/ConfigRow'
import { NoticeBanner } from '../components/Notice'
import { NoticeArea } from '../components/NoticeArea'
import { SelectMenu } from '../components/SelectMenu'
import {
  configLabel,
  factoryPresets,
  groupConfigs,
  localeLanguageName,
  matchPreset,
  optionsWarning,
  usageCount,
} from '../lib/config'
import { MOTION } from '../lib/motion'
import type { Notice } from '../lib/notice'
import { usePresence } from '../lib/presence'
import { useI18n } from '../i18n/provider'

export type ConfigurationsProps = {
  view: View
  busy: boolean
  notice: Notice | null
  onDismissNotice: () => void
  /** contract: Set while a half-written project is parked: renders the return affordance. */
  returnDraft: (() => void) | null
  onCreate: (base: ConfigBase, name: string | null) => Promise<void>
  onUpdate: (id: string, encoding: string, locale: string) => Promise<boolean>
  onDelete: (id: string) => Promise<void>
  onStartSetup: (id: string) => Promise<void>
  onFinishSetup: (id: string, save: boolean) => Promise<void>
}

type Editing = { config: Config; encoding: string; locale: string }

export function Configurations({
  view,
  busy,
  notice,
  onDismissNotice,
  returnDraft,
  onCreate,
  onUpdate,
  onDelete,
  onStartSetup,
  onFinishSetup,
}: ConfigurationsProps) {
  const { language, t } = useI18n()
  const { users, builtIns } = groupConfigs(view.configs, language)
  const presets = factoryPresets(view.configs)
  const [editing, setEditing] = useState<Editing | null>(null)
  const [setupPrompt, setSetupPrompt] = useState<Config | null>(null)
  const editPresence = usePresence(editing !== null, MOTION.dialog)
  const setupPresence = usePresence(setupPrompt !== null, MOTION.dialog)
  // The state is already cleared while the collapse animates, but the frame still
  // needs something to draw, so the last value is kept.
  const editShown = useRef<Editing | null>(null)
  if (editing) editShown.current = editing
  const edit = editing ?? editShown.current
  const setupShown = useRef<Config | null>(null)
  if (setupPrompt) setupShown.current = setupPrompt
  const setup = setupPrompt ?? setupShown.current
  const dialogTitleId = useId()
  const fieldId = useId()

  const setupOf = (id: string) =>
    view.sessions.find((session) => session.kind === 'setup' && session.configId === id) ?? null

  function baseRef(config: Config): ConfigBase {
    return config.reference.kind === 'user'
      ? { kind: 'user', id: config.reference.id }
      : { kind: 'builtIn', code: config.reference.code }
  }

  function idOf(reference: ConfigRef): string {
    return reference.kind === 'user' ? reference.id : reference.code
  }

  async function saveEditing() {
    if (!editing) return
    const { config, encoding, locale } = editing
    // Stay open on failure: the dialog carries the reason next to the button.
    const saved = await onUpdate(idOf(config.reference), encoding.trim(), locale.trim())
    if (saved) setEditing(null)
  }

  const changedOptions = edit
    ? edit.encoding.trim() !== (edit.config.encoding ?? '') ||
      edit.locale.trim() !== (edit.config.locale ?? '')
    : false
  const check = edit
    ? optionsWarning(edit.encoding, edit.locale, changedOptions ? 'unverified' : edit.config.preset)
    : null
  const currentPreset = edit ? matchPreset(presets, edit.encoding, edit.locale) : null

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{t('nav.configurations')}</h1>
          <p>{t('nav.configurationsHelp')}</p>
        </div>
        {returnDraft && (
          <button type="button" className="button" onClick={returnDraft}>
            {t('project.returnToDraft')}
          </button>
        )}
      </header>

      <NoticeArea open={notice?.target === 'page'}>
        {notice?.target === 'page' ? (
          <NoticeBanner notice={notice} onDismiss={onDismissNotice} className="page-notice" />
        ) : null}
      </NoticeArea>

      <section className="config-group" aria-labelledby={`${fieldId}-users`}>
        <h2 id={`${fieldId}-users`}>{t('configurations.userConfigurations')}</h2>
        {users.length === 0 ? (
          <div className="empty panel config-empty">
            <span className="empty-icon">
              <Layers3 size={28} strokeWidth={1.5} aria-hidden="true" />
            </span>
            <h3>{t('configurations.noUserConfigurations')}</h3>
            <p>{t('configurations.noUserConfigurationsHelp')}</p>
          </div>
        ) : (
          <ul className="config-list">
            {users.map((config) => (
              <ConfigRow
                key={idOf(config.reference)}
                config={config}
                busy={busy}
                usage={usageCount(view.projects, config.reference)}
                setupSession={setupOf(idOf(config.reference))}
                onDerive={() => void onCreate(baseRef(config), null)}
                onEdit={() =>
                  setEditing({
                    config,
                    encoding: config.encoding ?? '',
                    locale: config.locale ?? '',
                  })
                }
                onOpenSetup={() => setSetupPrompt(config)}
                onDelete={() => void onDelete(idOf(config.reference))}
                onFinishSetup={(save) => void onFinishSetup(idOf(config.reference), save)}
              />
            ))}
          </ul>
        )}
      </section>

      <section className="config-group" aria-labelledby={`${fieldId}-builtins`}>
        <h2 id={`${fieldId}-builtins`}>{t('configurations.builtInConfigurations')}</h2>
        {builtIns.length === 0 ? (
          <p className="muted config-empty-note">{t('configurations.noBuiltInConfigurations')}</p>
        ) : (
          <ul className="config-list tiles">
            {builtIns.map((config) => (
              <ConfigRow
                key={idOf(config.reference)}
                config={config}
                busy={busy}
                layout="tile"
                usage={usageCount(view.projects, config.reference)}
                setupSession={null}
                onDerive={() => void onCreate(baseRef(config), null)}
                onEdit={() => undefined}
                onOpenSetup={() => undefined}
                onDelete={() => undefined}
                onFinishSetup={() => undefined}
              />
            ))}
          </ul>
        )}
      </section>

      {editPresence.mounted && edit && (
        <div
          className={`modal-backdrop${editPresence.closing ? ' is-closing' : ''}`}
          inert={editPresence.closing}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !editPresence.closing) setEditing(null)
          }}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && editPresence.closing) editPresence.finish()
          }}
        >
          <div
            className="modal panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogTitleId}
          >
            <h2 id={dialogTitleId}>
              {t('configurations.editSettingsTitle', { name: configLabel(t, edit.config) })}
            </h2>
            <div className="field">
              <label htmlFor={`${fieldId}-preset`}>{t('config.presetCombination')}</label>
              <SelectMenu
                id={`${fieldId}-preset`}
                ariaLabel={t('config.presetCombination')}
                value={currentPreset?.key ?? ''}
                options={[
                  ...(!currentPreset ? [{ value: '', label: t('config.presetCustom') }] : []),
                  ...presets.map((preset) => ({
                    value: preset.key,
                    label:
                      (localeLanguageName(language, preset.locale) ?? preset.locale) +
                      ' · ' +
                      preset.encoding.toUpperCase(),
                  })),
                ]}
                disabled={busy}
                onChange={(value) => {
                  const preset = presets.find((item) => item.key === value)
                  if (preset)
                    setEditing((current) =>
                      current
                        ? { ...current, encoding: preset.encoding, locale: preset.locale }
                        : current,
                    )
                }}
              />
            </div>
            <div className="field">
              <label htmlFor={`${fieldId}-encoding`}>{t('config.encoding')}</label>
              <input
                id={`${fieldId}-encoding`}
                value={edit.encoding}
                disabled={busy}
                placeholder={t('config.encodingHint')}
                onChange={(event) =>
                  setEditing((current) =>
                    current ? { ...current, encoding: event.target.value } : current,
                  )
                }
              />
            </div>
            <div className="field">
              <label htmlFor={`${fieldId}-locale`}>{t('config.locale')}</label>
              <input
                id={`${fieldId}-locale`}
                value={edit.locale}
                disabled={busy}
                placeholder={t('config.localeHint')}
                onChange={(event) =>
                  setEditing((current) =>
                    current ? { ...current, locale: event.target.value } : current,
                  )
                }
              />
            </div>
            {check?.warning && <p className="option-warning">{t(check.warning)}</p>}
            <p className="field-hint">{t('config.editorSettingsNotIncluded')}</p>
            <NoticeArea open={notice?.target === 'dialog'}>
              {notice?.target === 'dialog' ? (
                <NoticeBanner notice={notice} onDismiss={onDismissNotice} className="form-notice" />
              ) : null}
            </NoticeArea>
            <div className="form-actions">
              <button
                type="button"
                className="button"
                disabled={busy}
                onClick={() => setEditing(null)}
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                className="button primary"
                disabled={busy}
                onClick={() => void saveEditing()}
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {setupPresence.mounted && setup && (
        <div
          className={`modal-backdrop${setupPresence.closing ? ' is-closing' : ''}`}
          inert={setupPresence.closing}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !setupPresence.closing) setSetupPrompt(null)
          }}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && setupPresence.closing)
              setupPresence.finish()
          }}
        >
          <div
            className="modal panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${dialogTitleId}-setup`}
          >
            <h2 id={`${dialogTitleId}-setup`}>
              {t('configurations.setupDialogTitle', { name: configLabel(t, setup) })}
            </h2>
            <p className="modal-body">{t('configurations.setupDialogBody')}</p>
            <p className="field-hint">{t('config.editorSettingsNotIncluded')}</p>
            <div className="form-actions">
              <button
                type="button"
                className="button"
                disabled={busy}
                onClick={() => setSetupPrompt(null)}
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                className="button primary"
                disabled={busy}
                onClick={() => {
                  const id = idOf(setup.reference)
                  setSetupPrompt(null)
                  void onStartSetup(id)
                }}
              >
                {t('configurations.setupDialogConfirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
