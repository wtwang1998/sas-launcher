import {
  CircleX,
  HardDrive,
  History,
  Keyboard,
  Languages,
  Minimize2,
  Palette,
  Power,
  RefreshCw,
  SunMoon,
  Terminal,
  ZoomIn,
} from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import type { PaletteId, Preference, ShortcutId, ThemePreference, View, Zoom } from '../api'
import { NoticeBanner } from '../components/Notice'
import { NoticeArea } from '../components/NoticeArea'
import { PalettePicker } from '../components/PalettePicker'
import { KeyCapture } from '../components/KeyCapture'
import { SelectMenu } from '../components/SelectMenu'
import { Switch } from '../components/Switch'
import { Tooltip } from '../components/Tooltip'
import { localeLanguageName } from '../lib/config'
import { formatBytes, formatStartedAt } from '../lib/format'
import type { Notice } from '../lib/notice'
import {
  KEEP_SESSION_BYTES_CHOICES,
  KEEP_SESSION_CHOICES,
  retentionChoice,
  retentionEstimate,
  retentionSizeLabel,
  retentionValue,
} from '../lib/retention'
import { startMinimizedActive, ZOOM_STEPS } from '../lib/settings'
import { languageNames, pluralKey } from '../i18n'
import { useI18n } from '../i18n/provider'

export type SettingsProps = {
  view: View
  busy: boolean
  notice: Notice | null
  onDismissNotice: () => void
  onTheme: (preference: ThemePreference) => void
  onPalette: (palette: PaletteId) => void
  onZoom: (zoom: Zoom) => void
  onLanguage: (preference: Preference) => void
  onSavePath: (path: string) => Promise<void>
  onBrowse: () => void
  onAutoDetect: () => Promise<void>
  onStartup: (enabled: boolean) => void
  onStartMinimized: (enabled: boolean) => void
  onCloseToTray: (enabled: boolean) => void
  onCheckUpdatesOnStart: (enabled: boolean) => void
  onSessionRetention: (keepSessions: number | null, keepSessionBytes: number | null) => void
  onClearRecords: () => void
  onShortcut: (id: ShortcutId, accelerator: string | null) => void
  onShortcutEnabled: (id: ShortcutId, enabled: boolean) => void
}

function RowIcon({ icon: Icon }: { icon: typeof SunMoon }) {
  return <Icon className="setting-icon" size={16} strokeWidth={1.8} aria-hidden="true" />
}

export function Settings({
  view,
  busy,
  notice,
  onDismissNotice,
  onTheme,
  onPalette,
  onZoom,
  onLanguage,
  onSavePath,
  onBrowse,
  onAutoDetect,
  onStartup,
  onStartMinimized,
  onCloseToTray,
  onCheckUpdatesOnStart,
  onSessionRetention,
  onClearRecords,
  onShortcut,
  onShortcutEnabled,
}: SettingsProps) {
  const { language, t } = useI18n()
  const id = useId()
  const [path, setPath] = useState(view.exe ?? '')
  const [dirty, setDirty] = useState(false)
  const storage = view.sessionStorage
  const retention = retentionEstimate(
    { keepSessions: view.keepSessions, keepSessionBytes: view.keepSessionBytes },
    storage,
  )
  const storageParts = [
    {
      key: 'log',
      name: t('settings.sessionStoragePartLog'),
      bytes: storage.logBytes,
    },
    {
      key: 'sasuser',
      name: t('settings.sessionStoragePartSasuser'),
      bytes: storage.sasuserBytes,
    },
    {
      key: 'info',
      name: t('settings.sessionStoragePartInfo'),
      bytes: storage.infoBytes,
    },
  ]
  const storageTotal = storageParts.reduce((sum, part) => sum + part.bytes, 0)
  const retentionHelp =
    retention?.kind === 'estimate'
      ? `${t('settings.sessionRetentionRule')} ${t(
          retention.bound === 'space'
            ? 'settings.sessionRetentionBySpace'
            : 'settings.sessionRetentionByCount',
        )}`
      : t('settings.sessionRetentionRule')
  const themeOptions = [
    { value: 'system', label: t('settings.system') },
    { value: 'dark', label: t('settings.themeDark') },
    { value: 'light', label: t('settings.themeLight') },
  ]
  const zoomOptions = ZOOM_STEPS.map((step) => ({ value: step, label: `${step}%` }))
  const languageOptions = [
    { value: 'system', label: t('settings.system') },
    { value: 'zh-Hans', label: languageNames['zh-Hans'], lang: 'zh-Hans' },
    { value: 'zh-Hant', label: languageNames['zh-Hant'], lang: 'zh-Hant' },
    { value: 'en', label: languageNames.en, lang: 'en' },
    { value: 'de', label: languageNames.de, lang: 'de' },
    { value: 'es', label: languageNames.es, lang: 'es' },
    { value: 'fr', label: languageNames.fr, lang: 'fr' },
    { value: 'ja', label: languageNames.ja, lang: 'ja' },
    { value: 'ko', label: languageNames.ko, lang: 'ko' },
  ]
  const countOptions = KEEP_SESSION_CHOICES.map((choice) => ({
    value: retentionValue(choice),
    label:
      choice === null
        ? t('settings.sessionKeepUnlimited')
        : t('settings.sessionKeepCountOption', { count: choice }),
  }))
  const sizeOptions = KEEP_SESSION_BYTES_CHOICES.map((choice) => ({
    value: retentionValue(choice),
    label: choice === null ? t('settings.sessionKeepUnlimited') : retentionSizeLabel(choice),
  }))

  useEffect(() => {
    if (!dirty) setPath(view.exe ?? '')
  }, [view.exe, dirty])

  const trimmed = path.trim()

  async function save() {
    if (!trimmed) return
    setDirty(false)
    await onSavePath(trimmed)
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{t('nav.settings')}</h1>
          <p>{t('nav.settingsHelp')}</p>
        </div>
      </header>

      <section className="settings-group panel" aria-labelledby={`${id}-interface`}>
        <h2 id={`${id}-interface`}>{t('settings.interfaceGroup')}</h2>
        <div className="setting-row">
          <span className="setting-label">
            <RowIcon icon={SunMoon} />
            <span className="setting-text">{t('settings.theme')}</span>
          </span>
          <div className="setting-control">
            <SelectMenu
              ariaLabel={t('settings.theme')}
              value={view.themePreference}
              options={themeOptions}
              disabled={busy}
              onChange={(value) => onTheme(value as ThemePreference)}
            />
          </div>
        </div>
        <div className="setting-row">
          <span className="setting-label">
            <RowIcon icon={Palette} />
            <span className="setting-text">{t('settings.palette')}</span>
          </span>
          <div className="setting-control">
            <PalettePicker
              value={view.palette}
              label={t('settings.palette')}
              disabled={busy}
              onChange={onPalette}
            />
          </div>
        </div>
        <div className="setting-row">
          <span className="setting-label">
            <RowIcon icon={ZoomIn} />
            <span className="setting-text">{t('settings.zoom')}</span>
          </span>
          <div className="setting-control">
            <SelectMenu
              ariaLabel={t('settings.zoom')}
              value={view.zoom}
              options={zoomOptions}
              disabled={busy}
              onChange={(value) => onZoom(value as Zoom)}
            />
          </div>
        </div>
        <div className="setting-row">
          <span className="setting-label">
            <RowIcon icon={Languages} />
            <span className="setting-text">{t('settings.language')}</span>
          </span>
          <div className="setting-control">
            <SelectMenu
              ariaLabel={t('settings.language')}
              value={view.languagePreference}
              options={languageOptions}
              disabled={busy}
              onChange={(value) => onLanguage(value as Preference)}
            />
          </div>
        </div>
        {view.languagePreference === 'system' && (
          <p className="setting-hint">
            {t('settings.systemResolved', {
              language: localeLanguageName(language, view.systemLanguage) ?? view.systemLanguage,
            })}
          </p>
        )}
        <NoticeArea open={notice?.target === 'interface'}>
          {notice?.target === 'interface' ? (
            <NoticeBanner notice={notice} onDismiss={onDismissNotice} className="section-notice" />
          ) : null}
        </NoticeArea>
      </section>

      <section className="settings-group panel" aria-labelledby={`${id}-sas`}>
        <h2 id={`${id}-sas`}>{t('settings.sasGroup')}</h2>
        <div className="setting-row wide">
          <span className="setting-label">
            <RowIcon icon={Terminal} />
            <span className="setting-text">{t('settings.sasPath')}</span>
          </span>
          <div className="setting-control path-control">
            <input
              aria-label={t('settings.sasPath')}
              value={path}
              disabled={busy}
              spellCheck={false}
              placeholder={'C:\\Program Files\\SASHome\\SASFoundation\\9.4\\sas.exe'}
              onChange={(event) => {
                setDirty(true)
                setPath(event.target.value)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && dirty) {
                  event.preventDefault()
                  void save()
                }
              }}
            />
            <button type="button" className="button small" disabled={busy} onClick={onBrowse}>
              {t('common.browse')}
            </button>
            <button
              type="button"
              className="button small primary"
              disabled={busy || !dirty || !trimmed}
              onClick={() => void save()}
            >
              {t('settings.savePath')}
            </button>
            <button
              type="button"
              className="button small"
              disabled={busy}
              onClick={() => void onAutoDetect()}
            >
              {t('common.autoDetect')}
            </button>
          </div>
        </div>
        <p className="setting-hint">{t('settings.sasPathHint')}</p>
        <NoticeArea open={notice?.target === 'sas'}>
          {notice?.target === 'sas' ? (
            <NoticeBanner notice={notice} onDismiss={onDismissNotice} className="section-notice" />
          ) : null}
        </NoticeArea>
      </section>

      <section className="settings-group panel" aria-labelledby={`${id}-window`}>
        <h2 id={`${id}-window`}>{t('settings.windowGroup')}</h2>
        <div className="setting-row">
          <span className="setting-label">
            <RowIcon icon={Power} />
            <span className="setting-text">
              <span id={`${id}-startup`}>{t('settings.startup')}</span>
              <span className="setting-state">{t('settings.startupHint')}</span>
            </span>
          </span>
          <div className="setting-control">
            <Switch
              labelledBy={`${id}-startup`}
              checked={view.autostart}
              disabled={busy}
              onChange={onStartup}
            />
          </div>
        </div>
        {view.autostart && (
          <div className="setting-row">
            <span className="setting-label">
              <RowIcon icon={Minimize2} />
              <span className="setting-text">
                <span id={`${id}-start-minimized`}>{t('settings.startMinimized')}</span>
                <span className="setting-state">
                  {startMinimizedActive(view.autostart, view.startMinimized)
                    ? t('settings.startMinimizedActive')
                    : t('settings.startMinimizedShown')}
                </span>
              </span>
            </span>
            <div className="setting-control">
              <Switch
                labelledBy={`${id}-start-minimized`}
                checked={view.startMinimized}
                disabled={busy}
                onChange={onStartMinimized}
              />
            </div>
          </div>
        )}
        <div className="setting-row">
          <span className="setting-label">
            <RowIcon icon={CircleX} />
            <span className="setting-text">
              <span id={`${id}-close-to-tray`}>{t('settings.closeToTray')}</span>
              <span className="setting-state">{t('settings.closeToTrayHint')}</span>
            </span>
          </span>
          <div className="setting-control">
            <Switch
              labelledBy={`${id}-close-to-tray`}
              checked={view.closeToTray}
              disabled={busy}
              onChange={onCloseToTray}
            />
          </div>
        </div>
        <NoticeArea open={notice?.target === 'window'}>
          {notice?.target === 'window' ? (
            <NoticeBanner notice={notice} onDismiss={onDismissNotice} className="section-notice" />
          ) : null}
        </NoticeArea>
      </section>

      <section className="settings-group panel" aria-labelledby={`${id}-sessions`}>
        <h2 id={`${id}-sessions`}>{t('settings.sessionsGroup')}</h2>
        <div className="setting-row session-setting-row">
          <span className="setting-label">
            <RowIcon icon={History} />
            <span className="setting-text">
              <span className="setting-title-row">
                <span>{t('settings.sessionRetention')}</span>
                <Tooltip
                  label={t('common.helpHint')}
                  title={t('settings.sessionRetention')}
                  text={retentionHelp}
                />
              </span>
              {retention?.kind === 'estimate' ? (
                <span className="setting-state">
                  {t(pluralKey(language, 'settings.sessionRetentionEstimate', retention.kept), {
                    count: retention.kept,
                    size: formatBytes(retention.bytes),
                  })}
                </span>
              ) : retention?.kind === 'unbounded' ? (
                <span className="setting-state field-error">
                  {t('settings.sessionRetentionUnbounded')}
                </span>
              ) : null}
            </span>
          </span>
          <div className="setting-control retention-controls">
            <span className="retention-field">
              <span id={`${id}-keep-count`} className="retention-caption">
                {t('settings.sessionKeepCount')}
              </span>
              <SelectMenu
                ariaLabelledBy={`${id}-keep-count`}
                value={retentionValue(view.keepSessions)}
                options={countOptions}
                disabled={busy}
                onChange={(value) =>
                  onSessionRetention(retentionChoice(value), view.keepSessionBytes)
                }
              />
            </span>
            <span className="retention-field">
              <span id={`${id}-keep-size`} className="retention-caption">
                {t('settings.sessionKeepSize')}
              </span>
              <SelectMenu
                ariaLabelledBy={`${id}-keep-size`}
                value={retentionValue(view.keepSessionBytes)}
                options={sizeOptions}
                disabled={busy}
                onChange={(value) => onSessionRetention(view.keepSessions, retentionChoice(value))}
              />
            </span>
          </div>
        </div>
        <div className="setting-row session-setting-row">
          <span className="setting-label">
            <RowIcon icon={HardDrive} />
            <span className="setting-text">
              <span>{t('settings.sessionStorage')}</span>
              <span className="setting-state">
                {storage.bytes <= 0
                  ? t('settings.sessionStorageEmpty')
                  : t('settings.sessionStorageSummary', {
                      size: formatBytes(storage.bytes),
                      time: formatStartedAt(storage.earliest ?? 0, language),
                    })}
              </span>
              {storage.bytes > 0 && (
                <>
                  <svg
                    className="storage-bar"
                    viewBox="0 0 100 6"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    focusable="false"
                  >
                    {storageParts.map((part, index) => {
                      if (part.bytes <= 0 || storageTotal <= 0) return null
                      const before = storageParts
                        .slice(0, index)
                        .reduce((sum, item) => sum + item.bytes, 0)
                      return (
                        <rect
                          key={part.key}
                          x={(before / storageTotal) * 100}
                          y="0"
                          width={(part.bytes / storageTotal) * 100}
                          height="6"
                          className={`storage-bar-part storage-bar-part-${part.key}`}
                        />
                      )
                    })}
                  </svg>
                  <span className="storage-legend">
                    {storageParts.map((part) => (
                      <span key={part.key} className="storage-legend-item">
                        <span
                          className={`storage-swatch storage-swatch-${part.key}`}
                          aria-hidden="true"
                        />
                        {t('settings.sessionStoragePart', {
                          name: part.name,
                          size: formatBytes(part.bytes),
                        })}
                      </span>
                    ))}
                  </span>
                </>
              )}
              {storage.prunePending && (
                <span className="setting-state field-error">
                  {t('settings.sessionStoragePrunePending')}
                </span>
              )}
            </span>
          </span>
          <div className="setting-control">
            <button
              type="button"
              className="button small"
              disabled={busy || storage.exitedRecords === 0}
              onClick={onClearRecords}
            >
              {t('sessions.clearRecords')}
            </button>
          </div>
        </div>
        <NoticeArea open={notice?.target === 'sessions'}>
          {notice?.target === 'sessions' ? (
            <NoticeBanner notice={notice} onDismiss={onDismissNotice} className="section-notice" />
          ) : null}
        </NoticeArea>
      </section>

      <section className="settings-group panel" aria-labelledby={`${id}-shortcuts`}>
        <h2 id={`${id}-shortcuts`}>{t('settings.hotkeyGroup')}</h2>
        {view.shortcuts.map((shortcut) => (
          <div className="setting-row shortcut-row" key={shortcut.id}>
            <span className="setting-label">
              <RowIcon icon={Keyboard} />
              <span className="setting-text">
                <span id={`${id}-${shortcut.id}`}>{t('settings.hotkey')}</span>
                <span className="setting-state">{t('settings.hotkeyHint')}</span>
              </span>
            </span>
            <div className="setting-control shortcut-control">
              {/* The chord stays on the row while the shortcut is off: turning it back on
                  must not move the keys, and the greying says which state the row is in. */}
              <KeyCapture
                accelerator={shortcut.accelerator}
                busy={busy || !shortcut.enabled}
                isDefault={shortcut.isDefault}
                onRecord={(chord) => onShortcut(shortcut.id, chord)}
                onReset={() => onShortcut(shortcut.id, null)}
              />
              <span className="visually-hidden" id={`${id}-${shortcut.id}-enabled`}>
                {t('settings.hotkeyEnable')}
              </span>
              <Switch
                labelledBy={`${id}-${shortcut.id}-enabled`}
                checked={shortcut.enabled}
                disabled={busy}
                onChange={(enabled) => onShortcutEnabled(shortcut.id, enabled)}
              />
            </div>
          </div>
        ))}
      </section>

      <section className="settings-group panel" aria-labelledby={`${id}-updates`}>
        <h2 id={`${id}-updates`}>{t('settings.updatesGroup')}</h2>
        <div className="setting-row">
          <span className="setting-label">
            <RowIcon icon={RefreshCw} />
            <span className="setting-text">
              <span id={`${id}-check-updates`}>{t('settings.checkUpdatesOnStart')}</span>
              <span className="setting-state">{t('settings.checkUpdatesOnStartHint')}</span>
            </span>
          </span>
          <div className="setting-control">
            <Switch
              labelledBy={`${id}-check-updates`}
              checked={view.checkUpdatesOnStart}
              disabled={busy}
              onChange={onCheckUpdatesOnStart}
            />
          </div>
        </div>
        <NoticeArea open={notice?.target === 'updates'}>
          {notice?.target === 'updates' ? (
            <NoticeBanner notice={notice} onDismiss={onDismissNotice} className="section-notice" />
          ) : null}
        </NoticeArea>
      </section>
    </>
  )
}
