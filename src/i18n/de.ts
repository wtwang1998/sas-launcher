import type { MessageKey } from './en'

/** contract: German copy. Every key is present; the source is English. */

export const messages: Partial<Record<MessageKey, string>> = {
  'app.title': 'SAS Launcher',

  'app.navigation': 'Hauptnavigation',

  'nav.projects': 'Projekte',

  'nav.configurations': 'Konfigurationen',

  'nav.sessions': 'Sitzungsdiagnose',

  'nav.projectsHelp':
    'Speichern Sie für jedes Projekt eine Konfiguration und starten Sie SAS mit einem Klick.',

  'nav.configurationsHelp':
    'Passen Sie Kodierung und Locale Ihrer eigenen Konfigurationen an. Mitgelieferte Konfigurationen sind schreibgeschützt.',

  'nav.sessionsHelp':
    'Prüfen Sie Sitzungsstatus, Auflösungsketten und die tatsächlichen Startargumente.',

  'settings.language': 'App-Sprache',

  'settings.hotkey': 'Schnellwechsel-Tastenkürzel',

  'settings.hotkeyEnable': 'Schnellwechsel-Hotkey aktivieren',

  'settings.hotkeyGroup': 'Tastenkürzel',

  'settings.hotkeyPress': 'Neue Kombination drücken…',

  'settings.hotkeyReset': 'Auf das Standardkürzel zurücksetzen',

  'settings.hotkeyManual': 'Eingeben',

  'settings.hotkeyHint': 'Ein Druck öffnet eine Liste, die nur laufende Projekte zeigt.',

  'settings.hotkeyInvalid':
    'Ungültig: nötig ist eine Zusatztaste plus Buchstabe, Ziffer oder F1–F24.',

  'settings.hotkeyTaken': 'Diese Kombination gehört bereits einem anderen Programm.',

  'settings.system': 'Systemeinstellung folgen',

  'nav.settings': 'Einstellungen',

  'nav.settingsHelp': 'Design, Sprache, Pfad zur SAS-Programmdatei und Fensterverhalten.',

  'settings.interfaceGroup': 'Oberfläche',

  'settings.theme': 'Design',

  'settings.themeDark': 'Dunkel',

  'settings.themeLight': 'Hell',

  'settings.palette': 'Farbpalette',

  'settings.paletteTeal': 'Petrol',

  'settings.paletteIndigo': 'Indigo',

  'settings.paletteViolet': 'Violett',

  'settings.paletteRuby': 'Rubin',

  'settings.paletteAmber': 'Bernstein',

  'settings.paletteGraphite': 'Graphit',

  'settings.palettePaper': 'Papier',

  'settings.paletteContrast': 'Hoher Kontrast',
  'settings.zoom': 'Skalierung',

  'settings.sasGroup': 'SAS-Programm',

  'settings.sasPath': 'Pfad zur SAS-Programmdatei',

  'settings.sasPathHint':
    'Direkt auf sas.exe zeigen; Automatisch erkennen hebt die manuelle Auswahl auf.',

  'settings.savePath': 'Speicherort',

  'common.browse': 'Durchsuchen',

  'common.autoDetect': 'Automatisch erkennen',

  'settings.installationAutoDetected': 'Automatische Erkennung wiederhergestellt.',

  'settings.systemResolved': 'Systemeinstellung folgen — aktuell {language}',

  'settings.windowGroup': 'Start und Fenster',

  'settings.startup': 'Bei Anmeldung starten',

  'settings.startupHint': 'Startet den Launcher, nachdem Sie sich bei Windows angemeldet haben.',

  'settings.startMinimized': 'Minimiert im Infobereich starten',

  'settings.startMinimizedActive': 'Der Start bei der Anmeldung geht direkt in den Infobereich.',

  'settings.startMinimizedShown': 'Der Start bei der Anmeldung zeigt das Fenster.',

  'settings.closeToTray': 'Beim Schließen in den Infobereich minimieren',

  'settings.closeToTrayHint':
    'Die App läuft im Infobereich weiter, nachdem Sie sie geschlossen haben.',

  'settings.updatesGroup': 'Aktualisierungen',

  'settings.checkUpdatesOnStart': 'Beim Start nach Aktualisierungen suchen',

  'settings.checkUpdatesOnStartHint':
    'Fragt nach dem Start einmal nach; die Antwort wartet auf der Über-Seite.',

  'quit.quitTitle': 'SAS Launcher beenden?',

  'quit.quitMessage.one':
    '{count} SAS-Sitzung läuft noch. Sie läuft nach dem Beenden weiter, wird aber nicht mehr von dieser App verwaltet.',

  'quit.quitMessage.other':
    '{count} SAS-Sitzungen laufen noch. Sie laufen nach dem Beenden weiter, werden aber nicht mehr von dieser App verwaltet.',

  'quit.quitAction': 'Beenden',

  'app.discovering': 'SAS-Konfigurationen werden gesucht…',

  'notice.closeError': 'Fehler schließen',

  'notice.closeMessage': 'Meldung schließen',

  'dialog.chooseExe': 'sas.exe auswählen',

  'dialog.pickSas': 'Installierte SAS-Programmdatei auswählen',

  'dialog.windowsProgram': 'Windows-Programm',

  'notice.installationUpdated': 'SAS-Installation aktualisiert.',

  'common.refresh': 'Konfigurationen neu laden',

  'notice.refreshed': 'Konfigurationen neu geladen.',

  'notice.archiveNotice': 'Alte Daten wurden gesichert nach {path}',

  'common.openArchive': 'Sicherungsordner öffnen',

  'project.name': 'Projektname',

  'project.example': 'z. B. Projekt A',

  'form.requiredField': 'Pflichtfeld',

  'form.requiredLegend': 'Mit * markierte Felder sind Pflichtfelder.',

  'project.nameRequired': 'Geben Sie einen Projektnamen ein',

  'project.note': 'Notizen',

  'project.noteHint': 'Zweck oder weitere Angaben ergänzen',

  'project.folder': 'Projektordner',

  'project.folderHint':
    'Ordner, in dem SAS startet und in dem seine Dialoge zum Öffnen und Speichern unter beginnen. Leer lassen, um den SASUSER-Ordner zu verwenden',

  'common.clearFolder': 'Leeren',

  'project.startupFile': 'Startcodedatei',

  'project.startupFileHint':
    'Autoexec-Datei, die SAS beim Start ausführt. Leer lassen, um keine auszuführen',

  'dialog.browseStartupFile': 'Datei auswählen',

  'common.clearStartupFile': 'Leeren',

  'dialog.pickStartupFile': 'Startcodedatei auswählen',

  'project.sasProgram': 'SAS-Programm',

  'project.startupExposesPath': 'Der Sitzung mitteilen, wo die Startdatei liegt',

  'project.migrateStartup': 'Startskript migrieren',

  'project.startupProvidePath': 'Pfad für die Sitzung bereitstellen',

  'notice.startupMigrated': 'Startskript migriert; das Original bleibt als .bak erhalten',

  'notice.expandToFix': 'Klappen Sie das Projekt auf, um es zu beheben',

  'project.startupExposesPathHint':
    'Wenn aktiv, kann das Skript &SASLAUNCHER_STARTUP_FILE lesen; aktivieren Sie es, wenn das Skript Pfade aus seinem eigenen Speicherort ableitet. Fest codierte Pfade brauchen beides nicht.',

  'common.cancel': 'Abbrechen',

  'common.clear': 'Löschen',

  'common.save': 'Speichern',

  'common.launch': 'Starten',

  'project.saveProject': 'Projekt speichern',

  'project.newProject': 'Neues Projekt',

  'common.deleteAction': 'Löschen',

  'project.deleteTitle': 'Projekt löschen',

  'project.deletePrompt': 'Projekt „{name}“ löschen?',

  'project.deleteNamed': '{name} löschen',

  'project.expandNamed': '{name} aufklappen',

  'project.collapseNamed': '{name} zuklappen',

  'project.focusWindow': 'Fenster holen',

  'project.selectNamed': 'Projekt {name} auswählen',

  'project.dragHandle': 'Ziehen, um {name} umzusortieren: Position {index} von {total}',

  'notice.projectSaved': 'Projekt gespeichert.',

  'notice.projectDeleted': 'Projekt gelöscht.',

  'notice.launched': '„{name}“ gestartet.',

  'notice.launchedMany': '{count} Projekte gestartet.',

  'project.noProjects': 'Noch keine gespeicherten Projekte',

  'project.noProjectsHelp':
    'Speichern Sie einen Projektnamen und eine Konfiguration, um es beim nächsten Mal zu starten.',

  'project.firstProject': 'Erstes Projekt hinzufügen',

  'project.checkAll': 'Alle auswählen',

  'project.search': 'Projekte suchen',

  'project.searchEmpty': 'Kein Projekt passt zu {query}.',

  'project.launchSelected': 'Ausgewählte starten ({count})',

  'project.missingConfig':
    'Die Konfiguration ist nicht verfügbar. Bearbeiten Sie das Projekt und wählen Sie eine andere.',

  'project.configSelection': 'Konfiguration',

  'profile.lockedWhileRunning':
    'SAS läuft, daher lassen sich Quelle und Ebenen der Benutzereinstellungen noch nicht ändern. Schließen Sie zuerst die Sitzung.',

  'profile.userFolderGroup': 'Benutzereinstellungen',

  'profile.inheritUserFolderOption': 'Eigenen SAS-Benutzerordner verwenden',

  'profile.inheritUserFolderHint':
    'Layout, Funktionstasten und Menüs aus „Eigene SAS-Dateien“ in dieses Projekt übernehmen',

  'profile.inheritUserFolderMissing': 'Kein Benutzereinstellungsordner unter „Eigene SAS-Dateien“',

  'profile.inheritUserFolderSummary.one': 'Übernimmt {count} Datei · zuletzt geändert {when}',

  'profile.inheritUserFolderSummary.other': 'Übernimmt {count} Dateien · zuletzt geändert {when}',

  'profile.inheritUserFolderEmpty': 'Dieser Ordner enthält keine SAS-Einstellungsdateien',

  'profile.inheritConfigSnapshotOption':
    'Die gespeicherten Einstellungen einer Konfiguration verwenden',

  'profile.inheritConfigSnapshotHint':
    'Die von der Konfiguration gespeicherten Einstellungen wiederverwenden, damit die Kodierung immer passt. Speichern Sie zuerst eine Sitzung',

  'profile.inheritConfigSnapshotEmpty':
    'Noch keine Konfiguration hat Sitzungseinstellungen gespeichert',

  'profile.noPreferenceOption': 'Ohne Einstellungen starten',

  'profile.noPreferenceHint':
    'Mit leerem SASUSER ohne übernommene Einstellungen starten; die hier eingestellte Oberfläche bleibt erhalten',

  'profile.profileLayersCarryOver':
    'Fensterlayout, Funktionstasten, Menüs und Explorer-Ansicht werden übernommen.',

  'profile.profileLayersAlso': 'Zusätzlich übernehmen:',

  'profile.profileLayersEnvironment':
    'Umgebung (Bibliothekszuordnungen, Explorer-Optionen, Druckeinstellungen)',

  'profile.profileLayersEnvironmentHint':
    'Übernimmt die jetzt registrierten Bibliotheken, Dateiverknüpfungen und Druckeinstellungen, die auf ein anderes Projekt zeigen können',

  'profile.profileLayersTemplates': 'Eigene ODS-Vorlagen und -Stile',

  'dialog.browseFolder': 'Ordner auswählen',

  'configChoice.followDefaultOption': 'Standardkonfiguration folgen',

  'configChoice.followDefaultOptionHint':
    'Liest beim Start die Standardeinstellung der SAS-Installation',

  'configChoice.followDefaultOptionHintWith':
    'Liest beim Start die Standardeinstellung der SAS-Installation ({options})',

  'configChoice.followDefaultMissing': 'Keine Standardkonfiguration erkannt',

  'configChoice.builtInOption': 'Mitgelieferte Konfiguration',

  'configChoice.builtInOptionHint':
    'Folgt einem werksseitigen SAS-Locale-Ordner; kann sich bei einer SAS-Aktualisierung ändern',

  'configChoice.userOption': 'Benutzerkonfiguration',

  'configChoice.userOptionHint':
    'Folgt einer von Ihnen gepflegten Konfiguration mit eigenen gespeicherten SAS-Einstellungen',

  'configChoice.createConfiguration': 'Konfiguration erstellen',

  'configChoice.configurationPickerEmpty': 'Keine Konfigurationen verfügbar',

  'common.helpHint': 'Hilfe',

  'configurations.userConfigurations': 'Benutzerkonfigurationen',

  'configurations.builtInConfigurations': 'Mitgelieferte Konfigurationen (schreibgeschützt)',

  'configurations.noUserConfigurations': 'Noch keine Benutzerkonfigurationen',

  'configurations.noUserConfigurationsHelp':
    'Leiten Sie eine aus einer mitgelieferten Konfiguration ab, um Kodierung und Locale anzupassen.',

  'configurations.noBuiltInConfigurations': 'Keine mitgelieferten Konfigurationen gefunden',

  'configurations.configActions': 'Aktionen für {name}',

  'configurations.deriveAction': 'Von dieser Konfiguration ableiten',

  'configurations.editSettings': 'Einstellungen bearbeiten',

  'configurations.openSasSettings': 'Einstellungen in SAS anpassen',

  'configurations.deleteConfiguration': 'Konfiguration löschen',

  'configurations.deleteConfigurationTitle': 'Konfiguration löschen',

  'configurations.deleteConfigurationDetail':
    'Benutzerkonfiguration „{name}“ und die gespeicherten Einstellungen löschen?',

  'notice.configurationDeleted': 'Konfiguration gelöscht.',

  'notice.configurationSaved': 'Konfiguration gespeichert.',

  'notice.configurationCreated': 'Konfiguration erstellt.',

  'configurations.setupSessionRunning': 'Einstellungssitzung läuft',

  'configurations.saveSessionSettings': 'Diese Einstellungen speichern',

  'common.discard': 'Verwerfen',

  'notice.setupStarted':
    'Die SAS-Einstellungssitzung ist offen. Schließen Sie ihr Fenster und kommen Sie zum Speichern zurück.',

  'notice.setupSaved': 'Diese Einstellungen wurden gespeichert.',

  'notice.setupDiscarded': 'Diese Einstellungen wurden verworfen.',

  'configurations.setupDialogTitle': 'Einstellungen in SAS anpassen: {name}',

  'configurations.setupDialogBody':
    'Hiermit wird eine separate SAS-Sitzung geöffnet. Dort geänderte Einstellungen (Voreinstellungen, Fensterlayout, Tastenkürzel, Ergebnisse-Register, Explorer-Einstellungen und Start-Librefs) können nach dem Beenden in dieser Konfiguration gespeichert werden.',

  'configurations.setupDialogConfirm': 'SAS öffnen',

  'configurations.editSettingsTitle': 'Einstellungen bearbeiten: {name}',

  'config.encoding': 'Kodierung',

  'config.locale': 'Locale',

  'config.encodingHint': 'z. B. EUC-CN, UTF-8',

  'config.presetCombination': 'Voreingestellte Kombination',

  'config.presetCustom': 'Eigene Kombination',

  'config.localeHint': 'z. B. zh_CN, en_US',

  'config.editorSettingsNotIncluded':
    'Schriftarten, Farben und Tasten des Enhanced Editor liegen in der Windows-Registrierung und werden nicht mit einer Konfiguration gespeichert',

  'config.presetVerified': 'Geprüft',

  'config.presetFailed': 'Letzter Start fehlgeschlagen',

  'config.presetUnverified': 'Ungeprüft',

  'config.presetUnverifiedHint':
    'Diese Kombination aus Kodierung und Locale ist ungeprüft; Sie können SAS trotzdem starten.',

  'config.presetFailedHint': 'Der letzte Start mit dieser Kombination ist fehlgeschlagen.',

  'config.optionPairMissing': 'Geben Sie eine Kodierung und eine Locale ein',

  'config.includesSettings': 'Hat Einstellungen',

  'config.derivedFrom': 'Abgeleitet von {name}',

  'config.usedByProjects.one': 'Von {count} Projekt verwendet',

  'config.usedByProjects.other': 'Von {count} Projekten verwendet',

  'config.unnamedConfiguration': 'Unbenannte Konfiguration',

  'config.deleteInUse':
    'Eine von einem Projekt verwendete Konfiguration kann nicht gelöscht werden',

  'project.returnToDraft': '← Zurück zum unfertigen Projekt',

  'config.sasUiLanguage': 'SAS-Oberflächensprache: {language}',

  'sessions.diagnosticsEmpty': 'Noch keine Sitzungsaufzeichnungen',

  'sessions.diagnosticsEmptyHelp':
    'Nach dem Start eines Projekts werden hier seine Auflösungskette und die tatsächlichen Startargumente aufgezeichnet.',

  'sessions.groupEnded': 'Beendet',

  'sessions.clearRecords': 'Aufzeichnungen löschen',

  'sessions.clearRecordsTitle': 'Sitzungsaufzeichnungen löschen?',

  'sessions.clearRecordsDetail':
    'Hiermit werden alle Sitzungsaufzeichnungen und Logkopien gelöscht. Laufende Sitzungen bleiben erhalten.',

  'sessions.clearRecordsAction': 'Aufzeichnungen löschen',

  'notice.recordsCleared': 'Sitzungsaufzeichnungen gelöscht.',

  'sessions.openFullLog': 'Vollständiges Log öffnen',

  'sessions.openSasuser': 'SASUSER öffnen',

  'session.chainHeading': 'Auflösungskette',

  'session.hintsHeading': 'Hinweise vor dem Start',

  'session.argvHeading': 'Startargumente',

  'session.chainThinCfg': 'Überschreibende Konfiguration',

  'session.chainFactoryCfg': 'Basiskonfiguration',

  'session.chainEncoding': 'Kodierung',

  'session.chainLocale': 'Locale',

  'common.retry': 'Wiederholen',

  'session.profileIncomplete.one': '{count} Einstellungsdatei fehlt; Speichern füllt sie auf',

  'session.profileIncomplete.other': '{count} Einstellungsdateien fehlen; Speichern füllt sie auf',

  'session.chainSasuser': 'SASUSER',

  'session.chainFolder': 'Projektordner',

  'session.chainProfile': 'Voreinstellungen',

  'session.layerInterface': 'Oberflächeneinstellungen',

  'session.layerEnvironment': 'Umgebungseinstellungen',

  'session.layerTemplates': 'ODS-Vorlagen',

  'session.profileSeedValue.one': '{layers} · {count} Datei',

  'session.profileSeedValue.other': '{layers} · {count} Dateien',

  'session.chainLog': 'Logkopie',

  'session.chainNone': 'Nicht verwendet',

  'session.statusRunning': 'Läuft',

  'session.focusWindow': 'Fenster holen',

  'session.quickSwitchTitle': 'SAS-Projekt wechseln',

  'session.quickSwitchSearch': 'Laufende Projekte suchen',

  'session.quickSwitchEmpty': 'Es läuft kein SAS-Projekt.',

  'session.quickSwitchHint': '↑↓ auswählen · Enter wechseln · Esc schließen',

  'session.statusStarting': 'Startet',

  'session.statusNormalExit': 'Normal beendet',

  'session.statusAbnormalExit': 'Fehlerhaft beendet',

  'session.statusExitUnknown': 'Exitcode unbekannt',

  'session.statusExitUnknownHint':
    'Beim Ende des Prozesses konnte der Launcher den Exitcode nicht lesen, etwa nach einem Neustart.',

  'session.statusLaunchFailed': 'Start fehlgeschlagen',

  'session.statusSetup': 'Einstellungssitzung',

  'session.statusUnknown': 'Unbekannt',

  'session.statusCleanupPending': 'Aufräumen ausstehend',

  'session.failedStepWith': 'Fehlgeschlagener Schritt: {stage}',

  'session.stageExe': 'Programmdatei starten',

  'session.stageCfg': 'Konfiguration lesen',

  'session.stageProfile': 'Einstellungen laden',

  'session.stageSpawn': 'Prozess erzeugen',

  'session.stageStarted': 'gestartet',

  'session.exitCodeValue': 'Exitcode {code}',

  'session.logHint': 'E{errors} · W{warnings}',

  'session.logErrors': 'ERROR {count}',

  'session.logWarnings': 'WARNING {count}',

  'session.logTruncated': 'nur die ersten {count}',

  'session.logCopyLine': 'Zeile {line} kopieren',

  'session.logCopiedLine': 'Zeile {line} kopiert',

  'session.logCopyFailedLine': 'Zeile {line} konnte nicht kopiert werden',

  'session.logNoLog': 'Für diese Sitzung gibt es noch kein Log.',

  'session.logUnreadable': 'Dieses Log kann nicht gelesen werden.',

  'session.sasuserWritable': 'SASUSER ist beschreibbar',

  'session.sasuserReadOnly': 'SASUSER ist nicht beschreibbar',

  'session.startedAt': 'Gestartet {time}',

  'session.sessionKindProject': 'Projekt',

  'session.sessionKindSetup': 'Einstellungen',

  'session.expandSession': 'Details für {name} ausklappen',

  'session.noArgv': 'Keine Startargumente aufgezeichnet',

  'nav.about': 'Über',

  'nav.aboutHelp': 'Woher dieser Build stammt, welche Version er hat und wie er aktualisiert wird.',

  'about.versionGroup': 'Version',

  'about.buildCommit': 'Build-Commit',

  'about.copyVersion': 'Versionsinfo kopieren',

  'notice.copied': 'Kopiert',

  'about.linksGroup': 'Links',

  'about.repository': 'Quell-Repository',

  'about.changelog': 'Versionshinweise',

  'about.reportIssue': 'Problem melden',

  'about.checkUpdate': 'Nach Aktualisierungen suchen',

  'about.updateChecking': 'Suche nach Aktualisierungen…',

  'about.updateLatest': 'Sie verwenden die aktuelle Version ({version}).',

  'about.updateAvailable': 'Version {version} ist verfügbar.',

  'about.updateDownload': 'Update herunterladen',

  'about.updateDownloading': 'Wird heruntergeladen: {done} / {total}…',

  'about.updateReady': 'Version {version} kann installiert werden.',

  'about.updateInstall': 'Aktualisieren und neu starten',

  'about.updateInstallTitle': 'Update installieren?',

  'about.updateInstallBody':
    'Nach der Installation startet der Launcher neu. Laufende SAS-Sitzungen sind nicht betroffen.',

  'about.updateInterrupted':
    'Das letzte Update ({version}) wurde nicht abgeschlossen. Versuchen Sie es erneut unter „Über“.',

  'about.updateUnverified':
    'Der heruntergeladene Installer kann offline nicht überprüft werden. Stellen Sie die Verbindung wieder her und versuchen Sie es erneut.',

  'updateNotes.title': 'Aktualisiert auf {version}',

  'updateNotes.since': 'Änderungen seit {version}',

  'updateNotes.added': 'Neu',

  'updateNotes.improved': 'Verbessert',

  'updateNotes.fixed': 'Behoben',

  'updateNotes.details': 'Details',

  'updateNotes.viewAll': 'Vollständige Versionshinweise',

  'updateNotes.done': 'Verstanden',

  'updateNotes.moreVersions.one': 'Noch {count} ältere Version anzeigen',

  'updateNotes.moreVersions.other': 'Noch {count} ältere Versionen anzeigen',

  'settings.sessionsGroup': 'Sitzungsaufzeichnungen',

  'settings.sessionRetention': 'Aufbewahrungsgrenzen',

  'settings.sessionRetentionRule':
    'Sind beide Grenzen gesetzt, wirkt die zuerst erreichte; darüber hinausgehende Aufzeichnungen werden ab der ältesten gelöscht.',

  'settings.sessionRetentionEstimate.one': 'Etwa {count} Aufzeichnung · {size}',

  'settings.sessionRetentionEstimate.other': 'Etwa {count} Aufzeichnungen · {size}',

  'settings.sessionRetentionByCount': 'Derzeit durch die Anzahl begrenzt.',

  'settings.sessionRetentionBySpace': 'Derzeit durch das Speicherlimit begrenzt.',

  'settings.sessionRetentionUnbounded':
    'Mit „Keine Grenze“ für beide wachsen die Sitzungsaufzeichnungen unbegrenzt weiter.',

  'settings.sessionKeepCount': 'Aufzubewahrende Aufzeichnungen',

  'settings.sessionKeepCountOption': '{count} Aufzeichnungen',

  'settings.sessionKeepSize': 'Speichergrenze',

  'settings.sessionKeepUnlimited': 'Keine Grenze',

  'settings.sessionRetentionConfirmTitle': 'Aufbewahrungsgrenze verkleinern?',

  'settings.sessionRetentionConfirmBody.one':
    'Die {count} älteste Sitzungsaufzeichnung (etwa {size}) wird sofort gelöscht; dies lässt sich nicht rückgängig machen.',

  'settings.sessionRetentionConfirmBody.other':
    'Die {count} ältesten Sitzungsaufzeichnungen (etwa {size}) werden sofort gelöscht; dies lässt sich nicht rückgängig machen.',

  'settings.sessionRetentionConfirmAction': 'Löschen und anwenden',

  'settings.sessionStorage': 'Belegter Speicher',

  'settings.sessionStorageSummary': 'Gesamt {size}, älteste Aufzeichnung {time}',

  'settings.sessionStorageEmpty': 'Noch keine Sitzungsaufzeichnungen.',

  'settings.sessionStoragePart': '{name} {size}',

  'settings.sessionStoragePartLog': 'Sitzungsprotokolle',

  'settings.sessionStoragePartSasuser': 'SASUSER-Ordner',

  'settings.sessionStoragePartInfo': 'Manifest- und Startdateien',

  'settings.sessionStoragePrunePending':
    'Einige ältere Sitzungsaufzeichnungen konnten noch nicht gelöscht werden; es wird automatisch erneut versucht.',
}
