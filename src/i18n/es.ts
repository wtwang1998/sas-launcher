import type { MessageKey } from './en'

/** contract: Spanish copy. Every key is present; the source is English. */

export const messages: Partial<Record<MessageKey, string>> = {
  'app.title': 'SAS Launcher',

  'app.navigation': 'Navegación principal',

  'nav.projects': 'Proyectos',

  'nav.configurations': 'Configuraciones',

  'nav.sessions': 'Diagnóstico de sesiones',

  'nav.projectsHelp': 'Guarde una configuración para cada proyecto y abra SAS con un solo clic.',

  'nav.configurationsHelp':
    'Ajuste la codificación y la configuración regional de sus propias configuraciones. Las configuraciones integradas son de solo lectura.',

  'nav.sessionsHelp':
    'Revise el estado de las sesiones, las cadenas de resolución y los argumentos de inicio reales.',

  'settings.language': 'Idioma de la aplicación',

  'settings.hotkey': 'Atajo de cambio rápido',

  'settings.hotkeyEnable': 'Activar el atajo de cambio rápido',

  'settings.hotkeyGroup': 'Atajos',

  'settings.hotkeyPress': 'Pulsa la nueva combinación…',

  'settings.hotkeyReset': 'Restablecer el atajo predeterminado',

  'settings.hotkeyManual': 'Escribirlo',

  'settings.hotkeyHint': 'Una pulsación abre un panel que solo lista los proyectos en ejecución.',

  'settings.hotkeyInvalid': 'No vale: necesita un modificador y una letra, un dígito o F1–F24.',

  'settings.hotkeyTaken': 'Otro programa ya usa esa combinación.',

  'settings.system': 'Seguir el sistema',

  'nav.settings': 'Ajustes',

  'nav.settingsHelp': 'Tema, idioma, ruta del ejecutable de SAS y comportamiento de la ventana.',

  'settings.interfaceGroup': 'Interfaz',

  'settings.theme': 'Tema',

  'settings.themeDark': 'Oscuro',

  'settings.themeLight': 'Claro',

  'settings.palette': 'Paleta',

  'settings.paletteTeal': 'Verde azulado',

  'settings.paletteIndigo': 'Índigo',

  'settings.paletteViolet': 'Violeta',

  'settings.paletteRuby': 'Rubí',

  'settings.paletteAmber': 'Ámbar',

  'settings.paletteGraphite': 'Grafito',

  'settings.palettePaper': 'Papel',

  'settings.paletteContrast': 'Alto contraste',
  'settings.zoom': 'Escala de la interfaz',

  'settings.sasGroup': 'Programa SAS',

  'settings.sasPath': 'Ruta del ejecutable de SAS',

  'settings.sasPathHint':
    'Apunte directamente a sas.exe; Detección automática borra la ruta manual.',

  'settings.savePath': 'Ruta de guardado',

  'common.browse': 'Examinar',

  'common.autoDetect': 'Detección automática',

  'settings.installationAutoDetected': 'Detección automática restaurada.',

  'settings.systemResolved': 'Sigue el sistema — actualmente {language}',

  'settings.windowGroup': 'Inicio y ventana',

  'settings.startup': 'Iniciar al iniciar sesión',

  'settings.startupHint': 'Inicia el lanzador después de que inicie sesión en Windows.',

  'settings.startMinimized': 'Iniciar minimizado en la bandeja',

  'settings.startMinimizedActive': 'El inicio al iniciar sesión va directamente a la bandeja.',

  'settings.startMinimizedShown': 'El inicio al iniciar sesión muestra la ventana.',

  'settings.closeToTray': 'Minimizar en la bandeja al cerrar',

  'settings.closeToTrayHint': 'La aplicación sigue en la bandeja después de cerrarla.',

  'settings.updatesGroup': 'Actualizaciones',

  'settings.checkUpdatesOnStart': 'Buscar actualizaciones al iniciar',

  'settings.checkUpdatesOnStartHint':
    'Una consulta tras el arranque; la respuesta espera en la página Acerca de.',

  'quit.quitTitle': '¿Salir de SAS Launcher?',

  'quit.quitMessage.one':
    'Aún se está ejecutando {count} sesión de SAS. Seguirá ejecutándose después de salir, pero esta aplicación ya no la gestionará.',

  'quit.quitMessage.other':
    'Aún se están ejecutando {count} sesiones de SAS. Seguirán ejecutándose después de salir, pero esta aplicación ya no las gestionará.',

  'quit.quitAction': 'Salir',

  'app.discovering': 'Buscando configuraciones de SAS…',

  'notice.closeError': 'Descartar error',

  'notice.closeMessage': 'Descartar mensaje',

  'dialog.chooseExe': 'Elegir sas.exe',

  'dialog.pickSas': 'Seleccionar el ejecutable de SAS instalado',

  'dialog.windowsProgram': 'Programa de Windows',

  'notice.installationUpdated': 'Instalación de SAS actualizada.',

  'common.refresh': 'Actualizar configuraciones',

  'notice.refreshed': 'Configuraciones actualizadas.',

  'notice.archiveNotice': 'Los datos antiguos se guardaron en {path}',

  'common.openArchive': 'Abrir carpeta de copia de seguridad',

  'project.name': 'Nombre del proyecto',

  'project.example': 'p. ej., Proyecto A',

  'form.requiredField': 'Obligatorio',

  'form.requiredLegend': 'Los campos con * son obligatorios.',

  'project.nameRequired': 'Escriba un nombre de proyecto',

  'project.note': 'Notas',

  'project.noteHint': 'Añada un propósito u otros detalles',

  'project.folder': 'Carpeta del proyecto',

  'project.folderHint':
    'Carpeta en la que se inicia SAS y en la que comienzan los diálogos Abrir y Guardar como. Déjela vacía para usar la carpeta SASUSER',

  'common.clearFolder': 'Borrar',

  'project.startupFile': 'Archivo de código de inicio',

  'project.startupFileHint':
    'Archivo autoexec que SAS ejecuta al iniciar. Déjelo vacío para no ejecutar ninguno',

  'dialog.browseStartupFile': 'Elegir archivo',

  'common.clearStartupFile': 'Borrar',

  'dialog.pickStartupFile': 'Seleccionar el archivo de código de inicio',

  'project.sasProgram': 'Programa SAS',

  'project.startupExposesPath': 'Indicar a la sesión dónde está el archivo de inicio',

  'project.migrateStartup': 'Migrar el script de inicio',

  'project.startupProvidePath': 'Proporcionar la ruta a la sesión',

  'notice.startupMigrated': 'Script de inicio migrado; el original se conserva como .bak',

  'notice.expandToFix': 'Expanda ese proyecto para corregirlo',

  'project.startupExposesPathHint':
    'Si se activa, el script puede leer &SASLAUNCHER_STARTUP_FILE; actívelo cuando el script deduzca rutas desde su propia ubicación. Las rutas escritas a mano no necesitan ninguna de las dos cosas.',

  'common.cancel': 'Cancelar',

  'common.clear': 'Borrar',

  'common.save': 'Guardar',

  'common.launch': 'Abrir',

  'project.saveProject': 'Guardar proyecto',

  'project.newProject': 'Nuevo proyecto',

  'common.deleteAction': 'Eliminar',

  'project.deleteTitle': 'Eliminar proyecto',

  'project.deletePrompt': '¿Eliminar el proyecto «{name}»?',

  'project.deleteNamed': 'Eliminar {name}',

  'project.expandNamed': 'Expandir {name}',

  'project.collapseNamed': 'Contraer {name}',

  'project.focusWindow': 'Ir a la ventana',

  'project.selectNamed': 'Seleccionar el proyecto {name}',

  'project.dragHandle': 'Arrastra {name} para reordenar, posición {index} de {total}',

  'notice.projectSaved': 'Proyecto guardado.',

  'notice.projectDeleted': 'Proyecto eliminado.',

  'notice.launched': '«{name}» iniciado.',

  'notice.launchedMany': 'Se iniciaron {count} proyectos.',

  'project.noProjects': 'Aún no hay proyectos guardados',

  'project.noProjectsHelp':
    'Guarde un nombre de proyecto y una configuración para iniciarlo la próxima vez.',

  'project.firstProject': 'Añadir su primer proyecto',

  'project.checkAll': 'Seleccionar todo',

  'project.search': 'Buscar proyectos',

  'project.searchEmpty': 'Ningún proyecto coincide con {query}.',

  'project.launchSelected': 'Abrir seleccionados ({count})',

  'project.missingConfig':
    'La configuración no está disponible. Edite el proyecto para elegir otra.',

  'project.configSelection': 'Configuración',

  'profile.lockedWhileRunning':
    'SAS está en ejecución: la fuente y las capas de las preferencias de usuario aún no se pueden cambiar. Cierre la sesión primero.',

  'profile.userFolderGroup': 'Preferencias de usuario',

  'profile.inheritUserFolderOption': 'Usar mi carpeta de usuario de SAS',

  'profile.inheritUserFolderHint':
    'Trasladar a este proyecto el diseño, las teclas de función y los menús ajustados en Mis archivos SAS',

  'profile.inheritUserFolderMissing':
    'No hay carpeta de preferencias de usuario en Mis archivos SAS',

  'profile.inheritUserFolderSummary.one': 'Hereda {count} archivo · último cambio {when}',

  'profile.inheritUserFolderSummary.other': 'Hereda {count} archivos · último cambio {when}',

  'profile.inheritUserFolderEmpty': 'Esta carpeta no contiene archivos de ajustes de SAS',

  'profile.inheritConfigSnapshotOption': 'Usar los ajustes que guardó una configuración',

  'profile.inheritConfigSnapshotHint':
    'Reutilizar los ajustes guardados por la configuración, para que la codificación siempre coincida. Guarde antes una sesión',

  'profile.inheritConfigSnapshotEmpty':
    'Ninguna configuración ha guardado todavía ajustes de sesión',

  'profile.noPreferenceOption': 'Iniciar sin preferencias',

  'profile.noPreferenceHint':
    'Iniciar con un SASUSER vacío y sin heredar nada; la interfaz que ajuste aquí se conserva',

  'profile.profileLayersCarryOver':
    'Se trasladan el diseño de ventanas, las teclas de función, los menús y la vista del Explorador.',

  'profile.profileLayersAlso': 'Trasladar también:',

  'profile.profileLayersEnvironment':
    'Entorno (asignaciones de bibliotecas, opciones del Explorador, configuración de impresión)',

  'profile.profileLayersEnvironmentHint':
    'Traslada las bibliotecas, los accesos directos y la configuración de impresión registrados ahora, que pueden apuntar a otro proyecto',

  'profile.profileLayersTemplates': 'Plantillas y estilos ODS personalizados',

  'dialog.browseFolder': 'Elegir carpeta',

  'configChoice.followDefaultOption': 'Seguir la configuración predeterminada',

  'configChoice.followDefaultOptionHint':
    'Lee el valor predeterminado de la instalación de SAS al iniciar',

  'configChoice.followDefaultOptionHintWith':
    'Lee el valor predeterminado de la instalación de SAS al iniciar ({options})',

  'configChoice.followDefaultMissing': 'No se detectó una configuración predeterminada',

  'configChoice.builtInOption': 'Configuración integrada',

  'configChoice.builtInOptionHint':
    'Sigue una carpeta regional de SAS de fábrica; puede cambiar al actualizar SAS',

  'configChoice.userOption': 'Configuración de usuario',

  'configChoice.userOptionHint':
    'Sigue una configuración que usted mantiene, con sus propios ajustes de SAS guardados',

  'configChoice.createConfiguration': 'Crear una configuración',

  'configChoice.configurationPickerEmpty': 'No hay configuraciones disponibles',

  'common.helpHint': 'Ayuda',

  'configurations.userConfigurations': 'Configuraciones de usuario',

  'configurations.builtInConfigurations': 'Configuraciones integradas (solo lectura)',

  'configurations.noUserConfigurations': 'Aún no hay configuraciones de usuario',

  'configurations.noUserConfigurationsHelp':
    'Derive una de una configuración integrada para ajustar su codificación y su configuración regional.',

  'configurations.noBuiltInConfigurations': 'No se encontraron configuraciones integradas',

  'configurations.configActions': 'Acciones para {name}',

  'configurations.deriveAction': 'Derivar de esta configuración',

  'configurations.editSettings': 'Editar ajustes',

  'configurations.openSasSettings': 'Ajustar los ajustes en SAS',

  'configurations.deleteConfiguration': 'Eliminar configuración',

  'configurations.deleteConfigurationTitle': 'Eliminar configuración',

  'configurations.deleteConfigurationDetail':
    '¿Eliminar la configuración de usuario «{name}» y los ajustes que guardó?',

  'notice.configurationDeleted': 'Configuración eliminada.',

  'notice.configurationSaved': 'Configuración guardada.',

  'notice.configurationCreated': 'Configuración creada.',

  'configurations.setupSessionRunning': 'Sesión de ajustes en curso',

  'configurations.saveSessionSettings': 'Guardar estos ajustes',

  'common.discard': 'Descartar',

  'notice.setupStarted':
    'La sesión de ajustes de SAS está abierta. Cierre su ventana y vuelva para guardar.',

  'notice.setupSaved': 'Estos ajustes se guardaron.',

  'notice.setupDiscarded': 'Estos ajustes se descartaron.',

  'configurations.setupDialogTitle': 'Ajustar los ajustes en SAS: {name}',

  'configurations.setupDialogBody':
    'Esto abre una sesión de SAS aparte. Los ajustes modificados allí (preferencias, diseño de ventanas, atajos, pestañas de resultados, ajustes del Explorador y librefs de inicio) se pueden guardar en esta configuración cuando termine.',

  'configurations.setupDialogConfirm': 'Abrir SAS',

  'configurations.editSettingsTitle': 'Editar ajustes: {name}',

  'config.encoding': 'Codificación',

  'config.locale': 'Configuración regional',

  'config.encodingHint': 'p. ej., EUC-CN, UTF-8',

  'config.presetCombination': 'Combinación preestablecida',

  'config.presetCustom': 'Combinación personalizada',

  'config.localeHint': 'p. ej., zh_CN, en_US',

  'config.editorSettingsNotIncluded':
    'Las fuentes, los colores y las teclas del Enhanced Editor están en el registro de Windows y no se guardan con una configuración',

  'config.presetVerified': 'Verificada',

  'config.presetFailed': 'Falló el último inicio',

  'config.presetUnverified': 'Sin verificar',

  'config.presetUnverifiedHint':
    'Esta combinación de codificación y configuración regional no está verificada; puede abrir SAS igualmente.',

  'config.presetFailedHint': 'El último inicio con esta combinación falló.',

  'config.optionPairMissing': 'Escriba una codificación y una configuración regional',

  'config.includesSettings': 'Tiene ajustes',

  'config.derivedFrom': 'Derivada de {name}',

  'config.usedByProjects.one': 'Usada por {count} proyecto',

  'config.usedByProjects.other': 'Usada por {count} proyectos',

  'config.unnamedConfiguration': 'Configuración sin nombre',

  'config.deleteInUse': 'No se puede eliminar una configuración que usa un proyecto',

  'project.returnToDraft': '← Volver al proyecto sin terminar',

  'config.sasUiLanguage': 'Idioma de la interfaz de SAS: {language}',

  'sessions.diagnosticsEmpty': 'Aún no hay registros de sesión',

  'sessions.diagnosticsEmptyHelp':
    'Cuando abra un proyecto, aquí se registran su cadena de resolución y los argumentos de inicio reales.',

  'sessions.groupEnded': 'Finalizadas',

  'sessions.clearRecords': 'Borrar registros',

  'sessions.clearRecordsTitle': '¿Borrar los registros de sesión?',

  'sessions.clearRecordsDetail':
    'Esto elimina todos los registros de sesión y copias del registro. Las sesiones en curso se conservan.',

  'sessions.clearRecordsAction': 'Borrar registros',

  'notice.recordsCleared': 'Registros de sesión borrados.',

  'sessions.openFullLog': 'Abrir el registro completo',

  'sessions.openSasuser': 'Abrir SASUSER',

  'session.chainHeading': 'Cadena de resolución',

  'session.hintsHeading': 'Avisos previos al inicio',

  'session.argvHeading': 'Argumentos de inicio',

  'session.chainThinCfg': 'Configuración que sobrescribe',

  'session.chainFactoryCfg': 'Configuración base',

  'session.chainEncoding': 'Codificación',

  'session.chainLocale': 'Configuración regional',

  'common.retry': 'Reintentar',

  'session.profileIncomplete.one': 'Falta {count} archivo de ajustes; al guardar se completa',

  'session.profileIncomplete.other': 'Faltan {count} archivos de ajustes; al guardar se completan',

  'session.chainSasuser': 'SASUSER',

  'session.chainFolder': 'Carpeta del proyecto',

  'session.chainProfile': 'Preferencias',

  'session.layerInterface': 'Ajustes de interfaz',

  'session.layerEnvironment': 'Ajustes de entorno',

  'session.layerTemplates': 'Plantillas ODS',

  'session.profileSeedValue.one': '{layers} · {count} archivo',

  'session.profileSeedValue.other': '{layers} · {count} archivos',

  'session.chainLog': 'Copia del registro',

  'session.chainNone': 'No se usa',

  'session.statusRunning': 'En ejecución',

  'session.focusWindow': 'Ir a la ventana',

  'session.quickSwitchTitle': 'Cambiar de proyecto SAS',

  'session.quickSwitchSearch': 'Buscar proyectos en ejecución',

  'session.quickSwitchEmpty': 'No hay ningún proyecto SAS en ejecución.',

  'session.quickSwitchHint': '↑↓ elegir · Enter cambiar · Esc cerrar',

  'session.statusStarting': 'Iniciando',

  'session.statusNormalExit': 'Salida normal',

  'session.statusAbnormalExit': 'Salida anormal',

  'session.statusExitUnknown': 'Código de salida desconocido',

  'session.statusExitUnknownHint':
    'El lanzador no pudo leer el código de salida al terminar el proceso, por ejemplo tras reiniciarse.',

  'session.statusLaunchFailed': 'Falló el inicio',

  'session.statusSetup': 'Sesión de ajustes',

  'session.statusUnknown': 'Desconocido',

  'session.statusCleanupPending': 'Limpieza pendiente',

  'session.failedStepWith': 'Paso fallido: {stage}',

  'session.stageExe': 'iniciar el ejecutable',

  'session.stageCfg': 'leer la configuración',

  'session.stageProfile': 'cargar los ajustes',

  'session.stageSpawn': 'crear el proceso',

  'session.stageStarted': 'iniciado',

  'session.exitCodeValue': 'Código de salida {code}',

  'session.logHint': 'E{errors} · W{warnings}',

  'session.logErrors': 'ERROR {count}',

  'session.logWarnings': 'WARNING {count}',

  'session.logTruncated': 'solo los primeros {count}',

  'session.logCopyLine': 'Copiar la línea {line}',

  'session.logCopiedLine': 'Línea {line} copiada',

  'session.logCopyFailedLine': 'No se pudo copiar la línea {line}',

  'session.logNoLog': 'Esta sesión aún no tiene registro.',

  'session.logUnreadable': 'Este registro no se puede leer.',

  'session.sasuserWritable': 'SASUSER se puede escribir',

  'session.sasuserReadOnly': 'SASUSER no se puede escribir',

  'session.startedAt': 'Iniciada {time}',

  'session.sessionKindProject': 'Proyecto',

  'session.sessionKindSetup': 'Ajustes',

  'session.expandSession': 'Expandir los detalles de {name}',

  'session.noArgv': 'No hay argumentos de inicio registrados',

  'nav.about': 'Acerca de',

  'nav.aboutHelp': 'De dónde viene esta compilación, qué versión es y cómo actualizarla.',

  'about.versionGroup': 'Versión',

  'about.buildCommit': 'Commit de compilación',

  'about.copyVersion': 'Copiar la información de versión',

  'notice.copied': 'Copiado',

  'about.linksGroup': 'Enlaces',

  'about.repository': 'Repositorio de origen',

  'about.changelog': 'Notas de la versión',

  'about.reportIssue': 'Informar de un problema',

  'about.checkUpdate': 'Buscar actualizaciones',

  'about.updateChecking': 'Buscando actualizaciones…',

  'about.updateLatest': 'Tiene la última versión ({version}).',

  'about.updateAvailable': 'La versión {version} está disponible.',

  'about.updateDownload': 'Descargar actualización',

  'about.updateDownloading': 'Descargando {done} / {total}…',

  'about.updateReady': 'La versión {version} está lista para instalarse.',

  'about.updateInstall': 'Actualizar y reiniciar',

  'about.updateInstallTitle': '¿Instalar la actualización?',

  'about.updateInstallBody':
    'El lanzador se cerrará y volverá a abrir al terminar. Las sesiones de SAS en curso no se ven afectadas.',

  'about.updateInterrupted':
    'La última actualización ({version}) no terminó. Reinténtala desde «Acerca de».',

  'about.updateUnverified':
    'El instalador descargado no se puede verificar sin conexión. Vuelve a conectarte e inténtalo de nuevo.',

  'updateNotes.title': 'Actualizado a {version}',

  'updateNotes.since': 'Cambios desde {version}',

  'updateNotes.added': 'Agregado',

  'updateNotes.improved': 'Mejorado',

  'updateNotes.fixed': 'Corregido',

  'updateNotes.details': 'Detalles',

  'updateNotes.viewAll': 'Ver notas completas',

  'updateNotes.done': 'Entendido',

  'updateNotes.moreVersions.one': 'Mostrar {count} versión anterior',

  'updateNotes.moreVersions.other': 'Mostrar {count} versiones anteriores',

  'settings.sessionsGroup': 'Registros de sesión',

  'settings.sessionRetention': 'Límites de retención',

  'settings.sessionRetentionRule':
    'Si ambos límites están definidos, se aplica el que se alcance primero; los registros que excedan cualquiera de ellos se eliminan del más antiguo al más reciente.',

  'settings.sessionRetentionEstimate.one': 'Unos {count} registro · {size}',

  'settings.sessionRetentionEstimate.other': 'Unos {count} registros · {size}',

  'settings.sessionRetentionByCount': 'Actualmente limitado por el número de registros.',

  'settings.sessionRetentionBySpace': 'Actualmente limitado por el límite de espacio.',

  'settings.sessionRetentionUnbounded':
    'Si ambos límites están en Sin límite, los registros de sesión seguirán creciendo.',

  'settings.sessionKeepCount': 'Registros que conservar',

  'settings.sessionKeepCountOption': '{count} registros',

  'settings.sessionKeepSize': 'Límite de espacio',

  'settings.sessionKeepUnlimited': 'Sin límite',

  'settings.sessionRetentionConfirmTitle': '¿Reducir el límite de retención?',

  'settings.sessionRetentionConfirmBody.one':
    'Se eliminará de inmediato el registro de sesión más antiguo ({count}, unos {size}); no se puede deshacer.',

  'settings.sessionRetentionConfirmBody.other':
    'Se eliminarán de inmediato los {count} registros de sesión más antiguos (unos {size}); no se puede deshacer.',

  'settings.sessionRetentionConfirmAction': 'Eliminar y aplicar',

  'settings.sessionStorage': 'Espacio usado',

  'settings.sessionStorageSummary': 'Total {size}, registro más antiguo {time}',

  'settings.sessionStorageEmpty': 'Aún no hay registros de sesión.',

  'settings.sessionStoragePart': '{name} {size}',

  'settings.sessionStoragePartLog': 'Registros de sesión',

  'settings.sessionStoragePartSasuser': 'Carpetas SASUSER',

  'settings.sessionStoragePartInfo': 'Archivos de manifiesto e inicio',

  'settings.sessionStoragePrunePending':
    'Aún no se han podido eliminar algunos registros antiguos; se reintentará automáticamente.',
}
