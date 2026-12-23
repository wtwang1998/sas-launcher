/** why: The English source: every message key exists here, and every value is a literal so
 * the placeholder set of each key can be read off its type. */

export const messages = {
  'app.title': 'SAS Launcher',

  'app.navigation': 'Main navigation',

  'nav.projects': 'Projects',

  'nav.configurations': 'Configurations',

  'nav.sessions': 'Session Diagnostics',

  'nav.projectsHelp': 'Save a configuration for each project and start SAS in one click.',

  'nav.configurationsHelp':
    'Adjust the encoding and locale of your own configurations. Built-in configurations are read-only.',

  'nav.sessionsHelp': 'Review session status, resolution chains and real launch arguments.',

  'settings.language': 'App language',

  'settings.hotkey': 'Quick switch shortcut',

  'settings.hotkeyEnable': 'Enable the quick switch hotkey',

  'settings.hotkeyGroup': 'Shortcuts',

  'settings.hotkeyPress': 'Press the new combination, Esc to cancel',

  'settings.hotkeyReset': 'Reset to the default shortcut',

  'settings.hotkeyManual': 'Type it instead',

  'settings.hotkeyHint': 'One press opens a panel that lists only the running projects.',

  'settings.hotkeyInvalid': 'Not a shortcut: it needs a modifier plus a letter, a digit or F1–F24.',

  'settings.hotkeyTaken': 'Another program already uses that combination.',

  'settings.system': 'Follow System',

  'nav.settings': 'Settings',

  'nav.settingsHelp': 'Theme, language, the SAS executable path and window behaviour.',

  'settings.interfaceGroup': 'Interface',

  'settings.theme': 'Theme',

  'settings.themeDark': 'Dark',

  'settings.themeLight': 'Light',

  'settings.palette': 'Color palette',

  'settings.paletteTeal': 'Teal',

  'settings.paletteIndigo': 'Indigo',

  'settings.paletteViolet': 'Violet',

  'settings.paletteRuby': 'Ruby',

  'settings.paletteAmber': 'Amber',

  'settings.paletteGraphite': 'Graphite',

  'settings.palettePaper': 'Paper',

  'settings.paletteContrast': 'High contrast',
  'settings.zoom': 'Interface scale',

  'settings.sasGroup': 'SAS program',

  'settings.sasPath': 'SAS executable path',

  'settings.sasPathHint': 'Point at sas.exe directly; Auto-detect clears the manual override.',

  'settings.savePath': 'Save path',

  'common.browse': 'Browse',

  'common.autoDetect': 'Auto-detect',

  'settings.installationAutoDetected': 'Auto-detect restored.',

  'settings.systemResolved': 'Following the system — currently {language}',

  'settings.windowGroup': 'Startup and window',

  'settings.startup': 'Start at login',

  'settings.startupHint': 'Runs the launcher after you sign in to Windows.',

  'settings.startMinimized': 'Start minimized in the tray',

  'settings.startMinimizedActive': 'The login launch goes straight to the tray.',

  'settings.startMinimizedShown': 'The login launch shows the window.',

  'settings.closeToTray': 'Minimize to the tray on close',

  'settings.closeToTrayHint': 'The app keeps running in the tray after you close it.',

  'settings.updatesGroup': 'Updates',

  'settings.checkUpdatesOnStart': 'Check for updates on start',

  'settings.checkUpdatesOnStartHint':
    'Asks once after a start; the answer waits on the About page.',

  'quit.quitTitle': 'Quit SAS Launcher?',

  'quit.quitMessage.one':
    '{count} SAS session is still running. It keeps running after you quit, but this app no longer manages it.',

  'quit.quitMessage.other':
    '{count} SAS sessions are still running. They keep running after you quit, but this app no longer manages them.',

  'quit.quitAction': 'Quit',

  'app.discovering': 'Looking for SAS configurations…',

  'notice.closeError': 'Dismiss error',

  'notice.closeMessage': 'Dismiss message',

  'dialog.chooseExe': 'Choose sas.exe',

  'dialog.pickSas': 'Select the installed SAS executable',

  'dialog.windowsProgram': 'Windows executable',

  'notice.installationUpdated': 'SAS installation updated.',

  'common.refresh': 'Refresh configurations',

  'notice.refreshed': 'Configurations refreshed.',

  'notice.archiveNotice': 'Old data was backed up to {path}',

  'common.openArchive': 'Open backup folder',

  'project.name': 'Project name',

  'project.example': 'e.g. Project A',

  'form.requiredField': 'Required',

  'form.requiredLegend': 'Fields marked * are required.',

  'project.nameRequired': 'Enter a project name',

  'project.note': 'Notes',

  'project.noteHint': 'Add a purpose or other details',

  'project.folder': 'Project folder',

  'project.folderHint':
    'Folder SAS starts in and the one its Open and Save As dialogs open in. Leave it empty to use the SASUSER folder',

  'common.clearFolder': 'Clear',

  'project.startupFile': 'Startup code file',

  'project.startupFileHint': 'Autoexec file SAS runs at launch. Leave it empty to run none',

  'dialog.browseStartupFile': 'Choose file',

  'common.clearStartupFile': 'Clear',

  'dialog.pickStartupFile': 'Select the startup code file',

  'project.sasProgram': 'SAS program',

  'project.startupExposesPath': 'Tell the session where the startup file is',

  'project.migrateStartup': 'Migrate the startup script',

  'project.startupProvidePath': 'Provide the path to the session',

  'notice.startupMigrated': 'Startup script migrated; the original is kept as .bak',

  'notice.expandToFix': 'Expand that project to fix it',

  'project.startupExposesPathHint':
    'When on, the script can read &SASLAUNCHER_STARTUP_FILE; turn it on when the script derives paths from its own location. Hard-coded paths need neither.',

  'common.cancel': 'Cancel',

  'common.clear': 'Clear',

  'common.save': 'Save',

  'common.launch': 'Launch',

  'project.saveProject': 'Save project',

  'project.newProject': 'New project',

  'common.deleteAction': 'Delete',

  'project.deleteTitle': 'Delete project',

  'project.deletePrompt': 'Delete the project “{name}”?',

  'project.deleteNamed': 'Delete {name}',

  'project.expandNamed': 'Expand {name}',

  'project.collapseNamed': 'Collapse {name}',

  'project.focusWindow': 'Focus window',

  'project.selectNamed': 'Select project {name}',

  'project.dragHandle': 'Drag {name} to reorder, position {index} of {total}',

  'notice.projectSaved': 'Project saved.',

  'notice.projectDeleted': 'Project deleted.',

  'notice.launched': 'Started “{name}”.',

  'notice.launchedMany': 'Started {count} projects.',

  'project.noProjects': 'No saved projects yet',

  'project.noProjectsHelp': 'Save a project name and configuration to start it next time.',

  'project.firstProject': 'Add your first project',

  'project.checkAll': 'Select all',

  'project.search': 'Search projects',

  'project.searchEmpty': 'No project matches {query}.',

  'project.launchSelected': 'Launch selected ({count})',

  'project.missingConfig':
    'The configuration is unavailable. Edit the project to choose another one.',

  'project.configSelection': 'Configuration',

  'profile.lockedWhileRunning':
    'SAS is running, so the user preference source and layers cannot change yet. Close the session first.',

  'profile.userFolderGroup': 'User preference',

  'profile.inheritUserFolderOption': 'Use my SAS user folder',

  'profile.inheritUserFolderHint':
    'Carry the layout, function keys and menus tuned in My SAS Files into this project',

  'profile.inheritUserFolderMissing': 'No user preference folder under My SAS Files',

  'profile.inheritUserFolderSummary.one': 'Inherits {count} file · last changed {when}',

  'profile.inheritUserFolderSummary.other': 'Inherits {count} files · last changed {when}',

  'profile.inheritUserFolderEmpty': 'This folder holds no SAS settings files',

  'profile.inheritConfigSnapshotOption': 'Use the settings a configuration saved',

  'profile.inheritConfigSnapshotHint':
    'Reuse the settings that configuration saved, so the encoding always matches. Save a session first',

  'profile.inheritConfigSnapshotEmpty': 'No configuration has saved session settings yet',

  'profile.noPreferenceOption': 'Start without preferences',

  'profile.noPreferenceHint':
    'Start from an empty SASUSER with nothing inherited; the interface you tune here is kept',

  'profile.profileLayersCarryOver':
    'Your window layout, function keys, menus and Explorer view carry over.',

  'profile.profileLayersAlso': 'Also bring:',

  'profile.profileLayersEnvironment':
    'Environment (library assignments, Explorer options, print setup)',

  'profile.profileLayersEnvironmentHint':
    'Carries the libraries, file shortcuts and print setup registered now, which may point at another project',

  'profile.profileLayersTemplates': 'Custom ODS templates and styles',

  'dialog.browseFolder': 'Choose folder',

  'configChoice.followDefaultOption': 'Follow the default configuration',

  'configChoice.followDefaultOptionHint': 'Reads the SAS installation default when starting',

  'configChoice.followDefaultOptionHintWith':
    'Reads the SAS installation default when starting ({options})',

  'configChoice.followDefaultMissing': 'No default configuration detected',

  'configChoice.builtInOption': 'Built-in configuration',

  'configChoice.builtInOptionHint':
    'Follows a factory SAS locale folder; it may change when SAS is updated',

  'configChoice.userOption': 'User configuration',

  'configChoice.userOptionHint':
    'Follows a configuration you maintain, with its own saved SAS settings',

  'configChoice.createConfiguration': 'Create a configuration',

  'configChoice.configurationPickerEmpty': 'No configurations available',

  'common.helpHint': 'Help',

  'configurations.userConfigurations': 'User configurations',

  'configurations.builtInConfigurations': 'Built-in configurations (read-only)',

  'configurations.noUserConfigurations': 'No user configurations yet',

  'configurations.noUserConfigurationsHelp':
    'Derive one from a built-in configuration to adjust its encoding and locale.',

  'configurations.noBuiltInConfigurations': 'No built-in configurations found',

  'configurations.configActions': 'Actions for {name}',

  'configurations.deriveAction': 'Derive from this configuration',

  'configurations.editSettings': 'Edit settings',

  'configurations.openSasSettings': 'Adjust settings in SAS',

  'configurations.deleteConfiguration': 'Delete configuration',

  'configurations.deleteConfigurationTitle': 'Delete configuration',

  'configurations.deleteConfigurationDetail':
    'Delete the user configuration “{name}” and the settings it saved?',

  'notice.configurationDeleted': 'Configuration deleted.',

  'notice.configurationSaved': 'Configuration saved.',

  'notice.configurationCreated': 'Configuration created.',

  'configurations.setupSessionRunning': 'Settings session in progress',

  'configurations.saveSessionSettings': 'Save these settings',

  'common.discard': 'Discard',

  'notice.setupStarted':
    'The SAS settings session is open. Close its window, then come back to save.',

  'notice.setupSaved': 'These settings were saved.',

  'notice.setupDiscarded': 'These settings were discarded.',

  'configurations.setupDialogTitle': 'Adjust settings in SAS: {name}',

  'configurations.setupDialogBody':
    'This opens a separate SAS session. Settings changed there (Preferences, window layout, shortcuts, Results tabs, Explorer settings and start-up librefs) can be saved to this configuration after it exits.',

  'configurations.setupDialogConfirm': 'Open SAS',

  'configurations.editSettingsTitle': 'Edit settings: {name}',

  'config.encoding': 'Encoding',

  'config.locale': 'Locale',

  'config.encodingHint': 'e.g. EUC-CN, UTF-8',

  'config.presetCombination': 'Preset combination',

  'config.presetCustom': 'Custom combination',

  'config.localeHint': 'e.g. zh_CN, en_US',

  'config.editorSettingsNotIncluded':
    'Enhanced Editor fonts, colors and keys live in the Windows registry and are not saved with a configuration',

  'config.presetVerified': 'Verified',

  'config.presetFailed': 'Last start failed',

  'config.presetUnverified': 'Unverified',

  'config.presetUnverifiedHint':
    'This encoding and locale combination is unverified; you can still start SAS.',

  'config.presetFailedHint': 'The last start with this combination failed.',

  'config.optionPairMissing': 'Enter an encoding and a locale',

  'config.includesSettings': 'Has settings',

  'config.derivedFrom': 'Derived from {name}',

  'config.usedByProjects.one': 'Used by {count} project',

  'config.usedByProjects.other': 'Used by {count} projects',

  'config.unnamedConfiguration': 'Unnamed configuration',

  'config.deleteInUse': 'A configuration used by a project cannot be deleted',

  'project.returnToDraft': '← Back to the unfinished project',

  'config.sasUiLanguage': 'SAS interface language: {language}',

  'sessions.diagnosticsEmpty': 'No session records yet',

  'sessions.diagnosticsEmptyHelp':
    'After you start a project, its resolution chain and real launch arguments are recorded here.',

  'sessions.groupEnded': 'Ended',

  'sessions.clearRecords': 'Clear records',

  'sessions.clearRecordsTitle': 'Clear session records?',

  'sessions.clearRecordsDetail':
    'This deletes every session record and log copy. Running sessions are kept.',

  'sessions.clearRecordsAction': 'Clear records',

  'notice.recordsCleared': 'Session records cleared.',

  'sessions.openFullLog': 'Open full log',

  'sessions.openSasuser': 'Open SASUSER',

  'session.chainHeading': 'Resolution chain',

  'session.hintsHeading': 'Preflight hints',

  'session.argvHeading': 'Launch arguments',

  'session.chainThinCfg': 'Override config',

  'session.chainFactoryCfg': 'Baseline config',

  'session.chainEncoding': 'Encoding',

  'session.chainLocale': 'Locale',

  'common.retry': 'Retry',

  'session.profileIncomplete.one': 'Missing {count} settings file; saving fills it in',

  'session.profileIncomplete.other': 'Missing {count} settings files; saving fills them in',

  'session.chainSasuser': 'SASUSER',

  'session.chainFolder': 'Project folder',

  'session.chainProfile': 'Preference',

  'session.layerInterface': 'Interface settings',

  'session.layerEnvironment': 'Environment settings',

  'session.layerTemplates': 'ODS templates',

  'session.profileSeedValue.one': '{layers} · {count} file',

  'session.profileSeedValue.other': '{layers} · {count} files',

  'session.chainLog': 'Log copy',

  'session.chainNone': 'Not used',

  'session.statusRunning': 'Running',

  'session.focusWindow': 'Focus window',

  'session.quickSwitchTitle': 'Switch SAS project',

  'session.quickSwitchSearch': 'Search running projects',

  'session.quickSwitchEmpty': 'No SAS project is running.',

  'session.quickSwitchHint': '↑↓ to choose · Enter to switch · Esc to close',

  'session.statusStarting': 'Starting',

  'session.statusNormalExit': 'Exited normally',

  'session.statusAbnormalExit': 'Exited abnormally',

  'session.statusExitUnknown': 'Exit code unknown',

  'session.statusExitUnknownHint':
    'The launcher could not read the exit code when the process ended, for example after a restart.',

  'session.statusLaunchFailed': 'Launch failed',

  'session.statusSetup': 'Settings session',

  'session.statusUnknown': 'Unknown',

  'session.statusCleanupPending': 'Cleanup pending',

  'session.failedStepWith': 'Failed step: {stage}',

  'session.stageExe': 'launch executable',

  'session.stageCfg': 'read configuration',

  'session.stageProfile': 'load settings',

  'session.stageSpawn': 'spawn process',

  'session.stageStarted': 'started',

  'session.exitCodeValue': 'Exit code {code}',

  'session.logHint': 'E{errors} · W{warnings}',

  'session.logErrors': 'ERROR {count}',

  'session.logWarnings': 'WARNING {count}',

  'session.logTruncated': 'first {count} only',

  'session.logCopyLine': 'Copy line {line}',

  'session.logCopiedLine': 'Copied line {line}',

  'session.logCopyFailedLine': 'Copying line {line} failed',

  'session.logNoLog': 'No log yet for this session.',

  'session.logUnreadable': 'This log cannot be read.',

  'session.sasuserWritable': 'SASUSER is writable',

  'session.sasuserReadOnly': 'SASUSER is not writable',

  'session.startedAt': 'Started {time}',

  'session.sessionKindProject': 'Project',

  'session.sessionKindSetup': 'Settings',

  'session.expandSession': 'Expand details for {name}',

  'session.noArgv': 'No launch arguments recorded',

  'nav.about': 'About',

  'nav.aboutHelp': 'Where this build came from, which version it is, and how to update it.',

  'about.versionGroup': 'Version',

  'about.buildCommit': 'Build commit',

  'about.copyVersion': 'Copy version info',

  'notice.copied': 'Copied',

  'about.linksGroup': 'Links',

  'about.repository': 'Source repository',

  'about.changelog': 'Release notes',

  'about.reportIssue': 'Report an issue',

  'about.checkUpdate': 'Check for updates',

  'about.updateChecking': 'Checking for updates…',

  'about.updateLatest': 'You are on the latest version ({version}).',

  'about.updateAvailable': 'Version {version} is available.',

  'about.updateDownload': 'Download update',

  'about.updateDownloading': 'Downloading {done} / {total}…',

  'about.updateReady': 'Version {version} is ready to install.',

  'about.updateInstall': 'Update and restart',

  'about.updateInstallTitle': 'Install the update?',

  'about.updateInstallBody':
    'The launcher closes and reopens when the update is installed. Running SAS sessions are not affected.',

  'about.updateInterrupted': 'The last update ({version}) did not finish. Retry it from About.',

  'about.updateUnverified':
    'The downloaded installer cannot be verified offline. Reconnect and try again.',

  'updateNotes.title': 'Updated to {version}',

  'updateNotes.since': 'Updates since {version}',

  'updateNotes.added': 'Added',

  'updateNotes.improved': 'Improved',

  'updateNotes.fixed': 'Fixed',

  'updateNotes.details': 'Details',

  'updateNotes.viewAll': 'View full release notes',

  'updateNotes.done': 'Got it',

  'updateNotes.moreVersions.one': 'Show {count} earlier version',

  'updateNotes.moreVersions.other': 'Show {count} earlier versions',

  'settings.sessionsGroup': 'Session records',

  'settings.sessionRetention': 'Retention limits',

  'settings.sessionRetentionRule':
    'When both limits are set, whichever is reached first applies; records beyond either limit are deleted oldest first.',

  'settings.sessionRetentionEstimate.one': 'About {count} record · {size}',

  'settings.sessionRetentionEstimate.other': 'About {count} records · {size}',

  'settings.sessionRetentionByCount': 'Currently limited by record count.',

  'settings.sessionRetentionBySpace': 'Currently limited by storage limit.',

  'settings.sessionRetentionUnbounded':
    'With both limits set to No limit, session records will keep growing.',

  'settings.sessionKeepCount': 'Records to keep',

  'settings.sessionKeepCountOption': '{count} records',

  'settings.sessionKeepSize': 'Storage limit',

  'settings.sessionKeepUnlimited': 'No limit',

  'settings.sessionRetentionConfirmTitle': 'Shrink the retention limit?',

  'settings.sessionRetentionConfirmBody.one':
    'This will immediately delete the oldest {count} session record (about {size}); this cannot be undone.',

  'settings.sessionRetentionConfirmBody.other':
    'This will immediately delete the {count} oldest session records (about {size}); this cannot be undone.',

  'settings.sessionRetentionConfirmAction': 'Delete and apply',

  'settings.sessionStorage': 'Storage used',

  'settings.sessionStorageSummary': 'Total {size}, earliest record {time}',

  'settings.sessionStorageEmpty': 'No session records yet.',

  'settings.sessionStoragePart': '{name} {size}',

  'settings.sessionStoragePartLog': 'Session logs',

  'settings.sessionStoragePartSasuser': 'SASUSER folders',

  'settings.sessionStoragePartInfo': 'Manifest and startup files',

  'settings.sessionStoragePrunePending':
    'Some old session records could not be deleted yet; they will be retried automatically.',
} as const satisfies Record<string, string>

export type MessageKey = keyof typeof messages

/**
 * contract: Context for the keys a translator can misread. Not rendered: it keeps the ambiguity
 * next to the sentence instead of in someone's memory.
 */

export const notes: Partial<Record<MessageKey, string>> = {
  'config.derivedFrom': 'A configuration copied from another one; 衍生 means derived, not deleted.',

  'config.presetCombination':
    'The encoding/locale pair a configuration starts with, not a UI preset.',

  'config.unnamedConfiguration': 'A configuration the user created without a name yet.',

  'session.chainNone': 'Nothing was used here; it is not an error state.',

  'session.chainProfile': 'The SAS user-folder layers that were copied into this session.',

  'session.profileIncomplete.other':
    'Settings files the snapshot still lacks; saving fills them in.',

  'project.startupExposesPath': 'Exposes the startup file path through a SAS macro variable.',

  'settings.systemResolved':
    'The language Windows itself is set to; shown only for the system choice.',
}

/**
 * why: Context for the keys a translator can misread. Not rendered: it is here so the ambiguity
 * is written down next to the sentence instead of in someone's memory.
 */
