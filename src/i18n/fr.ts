import type { MessageKey } from './en'

/** contract: French copy. Every key is present; the source is English. */

export const messages: Partial<Record<MessageKey, string>> = {
  'app.title': 'SAS Launcher',

  'app.navigation': 'Navigation principale',

  'nav.projects': 'Projets',

  'nav.configurations': 'Configurations',

  'nav.sessions': 'Diagnostic des sessions',

  'nav.projectsHelp': 'Enregistrez une configuration par projet et lancez SAS en un clic.',

  'nav.configurationsHelp':
    'Ajustez l’encodage et la locale de vos propres configurations. Les configurations intégrées sont en lecture seule.',

  'nav.sessionsHelp':
    'Examinez l’état des sessions, les chaînes de résolution et les arguments de lancement réels.',

  'settings.language': 'Langue de l’application',

  'settings.hotkey': 'Raccourci de changement rapide',

  'settings.hotkeyEnable': 'Activer le raccourci de bascule rapide',

  'settings.hotkeyGroup': 'Raccourcis',

  'settings.hotkeyPress': 'Appuyez sur la nouvelle combinaison…',

  'settings.hotkeyReset': 'Revenir au raccourci par défaut',

  'settings.hotkeyManual': 'Le saisir',

  'settings.hotkeyHint': 'Une pression ouvre un panneau qui ne liste que les projets en cours.',

  'settings.hotkeyInvalid':
    'Invalide : il faut une touche de modification et une lettre, un chiffre ou F1–F24.',

  'settings.hotkeyTaken': 'Un autre programme utilise déjà cette combinaison.',

  'settings.system': 'Suivre le système',

  'nav.settings': 'Paramètres',

  'nav.settingsHelp': 'Thème, langue, chemin de l’exécutable SAS et comportement de la fenêtre.',

  'settings.interfaceGroup': 'Interface',

  'settings.theme': 'Thème',

  'settings.themeDark': 'Sombre',

  'settings.themeLight': 'Clair',

  'settings.palette': 'Palette',

  'settings.paletteTeal': 'Sarcelle',

  'settings.paletteIndigo': 'Indigo',

  'settings.paletteViolet': 'Violet',

  'settings.paletteRuby': 'Rubis',

  'settings.paletteAmber': 'Ambre',

  'settings.paletteGraphite': 'Graphite',

  'settings.palettePaper': 'Papier',

  'settings.paletteContrast': 'Fort contraste',
  'settings.zoom': "Échelle de l'interface",

  'settings.sasGroup': 'Programme SAS',

  'settings.sasPath': 'Chemin de l’exécutable SAS',

  'settings.sasPathHint':
    'Pointez directement sur sas.exe ; Détection automatique annule la saisie manuelle.',

  'settings.savePath': 'Emplacement d’enregistrement',

  'common.browse': 'Parcourir',

  'common.autoDetect': 'Détection automatique',

  'settings.installationAutoDetected': 'Détection automatique rétablie.',

  'settings.systemResolved': 'Suit le système — actuellement {language}',

  'settings.windowGroup': 'Démarrage et fenêtre',

  'settings.startup': 'Lancer à l’ouverture de session',

  'settings.startupHint': 'Lance le lanceur après votre ouverture de session Windows.',

  'settings.startMinimized': 'Démarrer réduit dans la zone de notification',

  'settings.startMinimizedActive':
    'Le lancement à l’ouverture de session va directement dans la zone de notification.',

  'settings.startMinimizedShown': 'Le lancement à l’ouverture de session affiche la fenêtre.',

  'settings.closeToTray': 'Réduire dans la zone de notification à la fermeture',

  'settings.closeToTrayHint':
    'L’application continue dans la zone de notification après sa fermeture.',

  'settings.updatesGroup': 'Mises à jour',

  'settings.checkUpdatesOnStart': 'Rechercher les mises à jour au démarrage',

  'settings.checkUpdatesOnStartHint':
    'Une requête après le démarrage ; la réponse attend sur la page À propos.',

  'quit.quitTitle': 'Quitter SAS Launcher ?',

  'quit.quitMessage.one':
    '{count} session SAS est encore en cours. Elle continue après la fermeture, mais cette application ne la gère plus.',

  'quit.quitMessage.other':
    '{count} sessions SAS sont encore en cours. Elles continuent après la fermeture, mais cette application ne les gère plus.',

  'quit.quitAction': 'Quitter',

  'app.discovering': 'Recherche des configurations SAS…',

  'notice.closeError': 'Fermer l’erreur',

  'notice.closeMessage': 'Fermer le message',

  'dialog.chooseExe': 'Choisir sas.exe',

  'dialog.pickSas': 'Sélectionner l’exécutable SAS installé',

  'dialog.windowsProgram': 'Programme Windows',

  'notice.installationUpdated': 'Installation SAS mise à jour.',

  'common.refresh': 'Actualiser les configurations',

  'notice.refreshed': 'Configurations actualisées.',

  'notice.archiveNotice': 'Les anciennes données ont été sauvegardées dans {path}',

  'common.openArchive': 'Ouvrir le dossier de sauvegarde',

  'project.name': 'Nom du projet',

  'project.example': 'ex. Projet A',

  'form.requiredField': 'Obligatoire',

  'form.requiredLegend': 'Les champs marqués d’un * sont obligatoires.',

  'project.nameRequired': 'Saisissez un nom de projet',

  'project.note': 'Notes',

  'project.noteHint': 'Ajoutez un objectif ou d’autres précisions',

  'project.folder': 'Dossier du projet',

  'project.folderHint':
    'Dossier dans lequel SAS démarre et dans lequel s’ouvrent les boîtes Ouvrir et Enregistrer sous. Laissez-le vide pour utiliser le dossier SASUSER',

  'common.clearFolder': 'Effacer',

  'project.startupFile': 'Fichier de code de démarrage',

  'project.startupFileHint':
    'Fichier autoexec que SAS exécute au lancement. Laissez vide pour n’en exécuter aucun',

  'dialog.browseStartupFile': 'Choisir un fichier',

  'common.clearStartupFile': 'Effacer',

  'dialog.pickStartupFile': 'Sélectionner le fichier de code de démarrage',

  'project.sasProgram': 'Programme SAS',

  'project.startupExposesPath': 'Indiquer à la session où se trouve le fichier de démarrage',

  'project.migrateStartup': 'Migrer le script de démarrage',

  'project.startupProvidePath': 'Fournir le chemin à la session',

  'notice.startupMigrated': 'Script de démarrage migré ; l’original est conservé en .bak',

  'notice.expandToFix': 'Dépliez ce projet pour le corriger',

  'project.startupExposesPathHint':
    'Activé, le script peut lire &SASLAUNCHER_STARTUP_FILE ; activez-le si le script déduit des chemins de son propre emplacement. Les chemins codés en dur n’ont besoin ni de l’un ni de l’autre.',

  'common.cancel': 'Annuler',

  'common.clear': 'Effacer',

  'common.save': 'Enregistrer',

  'common.launch': 'Lancer',

  'project.saveProject': 'Enregistrer le projet',

  'project.newProject': 'Nouveau projet',

  'common.deleteAction': 'Supprimer',

  'project.deleteTitle': 'Supprimer le projet',

  'project.deletePrompt': 'Supprimer le projet « {name} » ?',

  'project.deleteNamed': 'Supprimer {name}',

  'project.expandNamed': 'Développer {name}',

  'project.collapseNamed': 'Réduire {name}',

  'project.focusWindow': 'Aller à la fenêtre',

  'project.selectNamed': 'Sélectionner le projet {name}',

  'project.dragHandle': 'Faire glisser {name} pour réordonner, position {index} sur {total}',

  'notice.projectSaved': 'Projet enregistré.',

  'notice.projectDeleted': 'Projet supprimé.',

  'notice.launched': '« {name} » démarré.',

  'notice.launchedMany': '{count} projets démarrés.',

  'project.noProjects': 'Aucun projet enregistré',

  'project.noProjectsHelp':
    'Enregistrez un nom de projet et une configuration pour le lancer la prochaine fois.',

  'project.firstProject': 'Ajouter votre premier projet',

  'project.checkAll': 'Tout sélectionner',

  'project.search': 'Rechercher des projets',

  'project.searchEmpty': 'Aucun projet ne correspond à {query}.',

  'project.launchSelected': 'Lancer la sélection ({count})',

  'project.missingConfig':
    'La configuration est indisponible. Modifiez le projet pour en choisir une autre.',

  'project.configSelection': 'Configuration',

  'profile.lockedWhileRunning':
    'SAS est en cours d’exécution : la source et les couches des préférences utilisateur ne peuvent pas encore être modifiées. Fermez d’abord la session.',

  'profile.userFolderGroup': 'Préférences utilisateur',

  'profile.inheritUserFolderOption': 'Utiliser mon dossier utilisateur SAS',

  'profile.inheritUserFolderHint':
    'Reprendre dans ce projet la disposition, les touches de fonction et les menus réglés dans Mes fichiers SAS',

  'profile.inheritUserFolderMissing':
    'Aucun dossier de préférences utilisateur dans Mes fichiers SAS',

  'profile.inheritUserFolderSummary.one': 'Reprend {count} fichier · modifié le {when}',

  'profile.inheritUserFolderSummary.other': 'Reprend {count} fichiers · modifiés le {when}',

  'profile.inheritUserFolderEmpty': 'Ce dossier ne contient aucun fichier de réglages SAS',

  'profile.inheritConfigSnapshotOption': 'Utiliser les réglages enregistrés par une configuration',

  'profile.inheritConfigSnapshotHint':
    'Réutiliser les réglages enregistrés par la configuration, pour que l’encodage corresponde toujours. Enregistrez d’abord une session',

  'profile.inheritConfigSnapshotEmpty':
    'Aucune configuration n’a encore enregistré de réglages de session',

  'profile.noPreferenceOption': 'Démarrer sans préférences',

  'profile.noPreferenceHint':
    'Démarrer avec un SASUSER vide et rien d’hérité ; l’interface réglée ici est conservée',

  'profile.profileLayersCarryOver':
    'La disposition des fenêtres, les touches de fonction, les menus et la vue Explorateur sont repris.',

  'profile.profileLayersAlso': 'Reprendre aussi :',

  'profile.profileLayersEnvironment':
    'Environnement (affectations de bibliothèques, options de l’Explorateur, configuration d’impression)',

  'profile.profileLayersEnvironmentHint':
    'Reprend les bibliothèques, raccourcis de fichiers et réglages d’impression enregistrés, qui peuvent pointer vers un autre projet',

  'profile.profileLayersTemplates': 'Modèles et styles ODS personnalisés',

  'dialog.browseFolder': 'Choisir un dossier',

  'configChoice.followDefaultOption': 'Suivre la configuration par défaut',

  'configChoice.followDefaultOptionHint':
    'Lit la valeur par défaut de l’installation SAS au démarrage',

  'configChoice.followDefaultOptionHintWith':
    'Lit la valeur par défaut de l’installation SAS au démarrage ({options})',

  'configChoice.followDefaultMissing': 'Aucune configuration par défaut détectée',

  'configChoice.builtInOption': 'Configuration intégrée',

  'configChoice.builtInOptionHint':
    'Suit un dossier de locale fourni par SAS ; il peut changer lors d’une mise à jour de SAS',

  'configChoice.userOption': 'Configuration utilisateur',

  'configChoice.userOptionHint':
    'Suit une configuration que vous tenez à jour, avec ses propres réglages SAS enregistrés',

  'configChoice.createConfiguration': 'Créer une configuration',

  'configChoice.configurationPickerEmpty': 'Aucune configuration disponible',

  'common.helpHint': 'Aide',

  'configurations.userConfigurations': 'Configurations utilisateur',

  'configurations.builtInConfigurations': 'Configurations intégrées (lecture seule)',

  'configurations.noUserConfigurations': 'Aucune configuration utilisateur',

  'configurations.noUserConfigurationsHelp':
    'Dérivez-en une d’une configuration intégrée pour ajuster son encodage et sa locale.',

  'configurations.noBuiltInConfigurations': 'Aucune configuration intégrée trouvée',

  'configurations.configActions': 'Actions pour {name}',

  'configurations.deriveAction': 'Dériver de cette configuration',

  'configurations.editSettings': 'Modifier les réglages',

  'configurations.openSasSettings': 'Ajuster les réglages dans SAS',

  'configurations.deleteConfiguration': 'Supprimer la configuration',

  'configurations.deleteConfigurationTitle': 'Supprimer la configuration',

  'configurations.deleteConfigurationDetail':
    'Supprimer la configuration utilisateur « {name} » et les réglages qu’elle a enregistrés ?',

  'notice.configurationDeleted': 'Configuration supprimée.',

  'notice.configurationSaved': 'Configuration enregistrée.',

  'notice.configurationCreated': 'Configuration créée.',

  'configurations.setupSessionRunning': 'Session de réglages en cours',

  'configurations.saveSessionSettings': 'Enregistrer ces réglages',

  'common.discard': 'Abandonner',

  'notice.setupStarted':
    'La session de réglages SAS est ouverte. Fermez sa fenêtre, puis revenez pour enregistrer.',

  'notice.setupSaved': 'Ces réglages ont été enregistrés.',

  'notice.setupDiscarded': 'Ces réglages ont été abandonnés.',

  'configurations.setupDialogTitle': 'Ajuster les réglages dans SAS : {name}',

  'configurations.setupDialogBody':
    'Cela ouvre une session SAS distincte. Les réglages qui y sont modifiés (préférences, disposition des fenêtres, raccourcis, onglets Résultats, réglages de l’Explorateur et librefs de démarrage) peuvent être enregistrés dans cette configuration après sa fermeture.',

  'configurations.setupDialogConfirm': 'Ouvrir SAS',

  'configurations.editSettingsTitle': 'Modifier les réglages : {name}',

  'config.encoding': 'Encodage',

  'config.locale': 'Locale',

  'config.encodingHint': 'ex. EUC-CN, UTF-8',

  'config.presetCombination': 'Combinaison prédéfinie',

  'config.presetCustom': 'Combinaison personnalisée',

  'config.localeHint': 'ex. zh_CN, en_US',

  'config.editorSettingsNotIncluded':
    'Les polices, couleurs et touches de l’Enhanced Editor résident dans le registre Windows et ne sont pas enregistrées avec une configuration',

  'config.presetVerified': 'Vérifiée',

  'config.presetFailed': 'Dernier démarrage échoué',

  'config.presetUnverified': 'Non vérifiée',

  'config.presetUnverifiedHint':
    'Cette combinaison d’encodage et de locale n’est pas vérifiée ; vous pouvez tout de même lancer SAS.',

  'config.presetFailedHint': 'Le dernier démarrage avec cette combinaison a échoué.',

  'config.optionPairMissing': 'Saisissez un encodage et une locale',

  'config.includesSettings': 'A des réglages',

  'config.derivedFrom': 'Dérivée de {name}',

  'config.usedByProjects.one': 'Utilisée par {count} projet',

  'config.usedByProjects.other': 'Utilisée par {count} projets',

  'config.unnamedConfiguration': 'Configuration sans nom',

  'config.deleteInUse': 'Une configuration utilisée par un projet ne peut pas être supprimée',

  'project.returnToDraft': '← Revenir au projet inachevé',

  'config.sasUiLanguage': 'Langue de l’interface SAS : {language}',

  'sessions.diagnosticsEmpty': 'Aucun enregistrement de session',

  'sessions.diagnosticsEmptyHelp':
    'Après le démarrage d’un projet, sa chaîne de résolution et les arguments de lancement réels sont consignés ici.',

  'sessions.groupEnded': 'Terminées',

  'sessions.clearRecords': 'Effacer les enregistrements',

  'sessions.clearRecordsTitle': 'Effacer les enregistrements de session ?',

  'sessions.clearRecordsDetail':
    'Cela supprime tous les enregistrements de session et copies de journal. Les sessions en cours sont conservées.',

  'sessions.clearRecordsAction': 'Effacer les enregistrements',

  'notice.recordsCleared': 'Enregistrements de session effacés.',

  'sessions.openFullLog': 'Ouvrir le journal complet',

  'sessions.openSasuser': 'Ouvrir SASUSER',

  'session.chainHeading': 'Chaîne de résolution',

  'session.hintsHeading': 'Aides avant lancement',

  'session.argvHeading': 'Arguments de lancement',

  'session.chainThinCfg': 'Configuration prioritaire',

  'session.chainFactoryCfg': 'Configuration de base',

  'session.chainEncoding': 'Encodage',

  'session.chainLocale': 'Locale',

  'common.retry': 'Réessayer',

  'session.profileIncomplete.one':
    '{count} fichier de réglages manque ; l’enregistrement le complète',

  'session.profileIncomplete.other':
    '{count} fichiers de réglages manquent ; l’enregistrement les complète',

  'session.chainSasuser': 'SASUSER',

  'session.chainFolder': 'Dossier du projet',

  'session.chainProfile': 'Préférences',

  'session.layerInterface': 'Réglages d’interface',

  'session.layerEnvironment': 'Réglages d’environnement',

  'session.layerTemplates': 'Modèles ODS',

  'session.profileSeedValue.one': '{layers} · {count} fichier',

  'session.profileSeedValue.other': '{layers} · {count} fichiers',

  'session.chainLog': 'Copie du journal',

  'session.chainNone': 'Non utilisée',

  'session.statusRunning': 'En cours',

  'session.focusWindow': 'Aller à la fenêtre',

  'session.quickSwitchTitle': 'Changer de projet SAS',

  'session.quickSwitchSearch': 'Rechercher des projets en cours',

  'session.quickSwitchEmpty': 'Aucun projet SAS en cours.',

  'session.quickSwitchHint': '↑↓ choisir · Entrée changer · Échap fermer',

  'session.statusStarting': 'Démarrage',

  'session.statusNormalExit': 'Arrêt normal',

  'session.statusAbnormalExit': 'Arrêt anormal',

  'session.statusExitUnknown': 'Code de sortie inconnu',

  'session.statusExitUnknownHint':
    'Le lanceur n’a pas pu lire le code de sortie à la fin du processus, par exemple après un redémarrage.',

  'session.statusLaunchFailed': 'Échec du démarrage',

  'session.statusSetup': 'Session de réglages',

  'session.statusUnknown': 'Inconnu',

  'session.statusCleanupPending': 'Nettoyage en attente',

  'session.failedStepWith': 'Étape en échec : {stage}',

  'session.stageExe': 'lancement de l’exécutable',

  'session.stageCfg': 'lecture de la configuration',

  'session.stageProfile': 'chargement des réglages',

  'session.stageSpawn': 'création du processus',

  'session.stageStarted': 'démarré',

  'session.exitCodeValue': 'Code de sortie {code}',

  'session.logHint': 'E{errors} · W{warnings}',

  'session.logErrors': 'ERROR {count}',

  'session.logWarnings': 'WARNING {count}',

  'session.logTruncated': 'les {count} premiers seulement',

  'session.logCopyLine': 'Copier la ligne {line}',

  'session.logCopiedLine': 'Ligne {line} copiée',

  'session.logCopyFailedLine': 'Échec de la copie de la ligne {line}',

  'session.logNoLog': 'Aucun journal pour cette session pour l’instant.',

  'session.logUnreadable': 'Ce journal ne peut pas être lu.',

  'session.sasuserWritable': 'SASUSER est accessible en écriture',

  'session.sasuserReadOnly': 'SASUSER n’est pas accessible en écriture',

  'session.startedAt': 'Démarré {time}',

  'session.sessionKindProject': 'Projet',

  'session.sessionKindSetup': 'Réglages',

  'session.expandSession': 'Développer les détails de {name}',

  'session.noArgv': 'Aucun argument de lancement enregistré',

  'nav.about': 'À propos',

  'nav.aboutHelp': 'D’où vient cette version, son numéro et comment la mettre à jour.',

  'about.versionGroup': 'Version',

  'about.buildCommit': 'Commit de compilation',

  'about.copyVersion': 'Copier les informations de version',

  'notice.copied': 'Copié',

  'about.linksGroup': 'Liens',

  'about.repository': 'Dépôt source',

  'about.changelog': 'Notes de version',

  'about.reportIssue': 'Signaler un problème',

  'about.checkUpdate': 'Rechercher des mises à jour',

  'about.updateChecking': 'Recherche de mises à jour…',

  'about.updateLatest': 'Vous avez la dernière version ({version}).',

  'about.updateAvailable': 'La version {version} est disponible.',

  'about.updateDownload': 'Télécharger la mise à jour',

  'about.updateDownloading': 'Téléchargement {done} / {total}…',

  'about.updateReady': 'La version {version} est prête à être installée.',

  'about.updateInstall': 'Mettre à jour et redémarrer',

  'about.updateInstallTitle': 'Installer la mise à jour ?',

  'about.updateInstallBody':
    'Le lanceur se ferme puis se rouvre une fois l’installation terminée. Les sessions SAS en cours ne sont pas concernées.',

  'about.updateInterrupted':
    'La dernière mise à jour ({version}) ne s’est pas terminée. Réessayez depuis « À propos ».',

  'about.updateUnverified':
    'L’installateur téléchargé ne peut pas être vérifié hors ligne. Reconnectez-vous et réessayez.',

  'updateNotes.title': 'Mis à jour vers {version}',

  'updateNotes.since': 'Nouveautés depuis {version}',

  'updateNotes.added': 'Ajout',

  'updateNotes.improved': 'Amélioré',

  'updateNotes.fixed': 'Corrigé',

  'updateNotes.details': 'Détails',

  'updateNotes.viewAll': 'Voir les notes complètes',

  'updateNotes.done': 'Compris',

  'updateNotes.moreVersions.one': 'Afficher {count} version antérieure',

  'updateNotes.moreVersions.other': 'Afficher {count} versions antérieures',

  'settings.sessionsGroup': 'Enregistrements de session',

  'settings.sessionRetention': 'Limites de conservation',

  'settings.sessionRetentionRule':
    'Lorsque les deux limites sont définies, celle atteinte en premier s’applique ; les enregistrements au-delà sont supprimés du plus ancien au plus récent.',

  'settings.sessionRetentionEstimate.one': 'Environ {count} enregistrement · {size}',

  'settings.sessionRetentionEstimate.other': 'Environ {count} enregistrements · {size}',

  'settings.sessionRetentionByCount': 'Actuellement limité par le nombre d’enregistrements.',

  'settings.sessionRetentionBySpace': 'Actuellement limité par la limite d’espace.',

  'settings.sessionRetentionUnbounded':
    'Avec les deux limites sur Aucune limite, les enregistrements de session continueront de croître.',

  'settings.sessionKeepCount': 'Enregistrements à conserver',

  'settings.sessionKeepCountOption': '{count} enregistrements',

  'settings.sessionKeepSize': 'Limite d’espace',

  'settings.sessionKeepUnlimited': 'Aucune limite',

  'settings.sessionRetentionConfirmTitle': 'Réduire la limite de conservation ?',

  'settings.sessionRetentionConfirmBody.one':
    'Le plus ancien enregistrement de session ({count}, environ {size}) sera immédiatement supprimé ; cette action est irréversible.',

  'settings.sessionRetentionConfirmBody.other':
    'Les {count} enregistrements de session les plus anciens (environ {size}) seront immédiatement supprimés ; cette action est irréversible.',

  'settings.sessionRetentionConfirmAction': 'Supprimer et appliquer',

  'settings.sessionStorage': 'Espace utilisé',

  'settings.sessionStorageSummary': 'Total {size}, enregistrement le plus ancien {time}',

  'settings.sessionStorageEmpty': 'Aucun enregistrement de session pour le moment.',

  'settings.sessionStoragePart': '{name} {size}',

  'settings.sessionStoragePartLog': 'Journaux de session',

  'settings.sessionStoragePartSasuser': 'Dossiers SASUSER',

  'settings.sessionStoragePartInfo': 'Fichiers manifeste et de démarrage',

  'settings.sessionStoragePrunePending':
    'Certains anciens enregistrements de session n’ont pas encore pu être supprimés ; ils seront réessayés automatiquement.',
}
