import type { MessageKey } from './en'

/** contract: Traditional Chinese (Taiwan). A key missing here renders in English instead of blank. */

export const messages: Partial<Record<MessageKey, string>> = {
  'app.title': 'SAS 啟動管理器',

  'app.navigation': '主要導覽',

  'nav.projects': '專案',

  'nav.configurations': '組態管理',

  'nav.sessions': '工作階段診斷',

  'nav.projectsHelp': '儲存常用專案的組態，一鍵啟動 SAS。',

  'nav.configurationsHelp': '維護使用者組態的編碼與地區；內建組態為唯讀。',

  'nav.sessionsHelp': '檢視工作階段狀態、解析鏈與實際啟動參數。',

  'settings.language': '應用程式語言',

  'settings.hotkey': '快速切換快速鍵',

  'settings.hotkeyEnable': '啟用快速切換熱鍵',

  'settings.hotkeyGroup': '快速鍵',

  'settings.hotkeyPress': '請按下快速鍵…',

  'settings.hotkeyReset': '還原預設快速鍵',

  'settings.hotkeyManual': '手動輸入',

  'settings.hotkeyHint': '按一次就彈出只列出執行中專案的面板。',

  'settings.hotkeyInvalid': '組合無效：需要至少一個修飾鍵加一個字母、數字或 F1–F24。',

  'settings.hotkeyTaken': '這個組合已被其他程式占用。',

  'settings.system': '跟隨系統',

  'nav.settings': '設定',

  'nav.settingsHelp': '主題、語言、SAS 程式路徑與視窗行為。',

  'settings.interfaceGroup': '介面',

  'settings.theme': '主題',

  'settings.themeDark': '深色',

  'settings.themeLight': '淺色',

  'settings.palette': '配色',

  'settings.paletteTeal': '松石青',

  'settings.paletteIndigo': '靛藍',

  'settings.paletteViolet': '紫羅蘭',

  'settings.paletteRuby': '洋紅',

  'settings.paletteAmber': '琥珀',

  'settings.paletteGraphite': '石墨',

  'settings.palettePaper': '紙感',

  'settings.paletteContrast': '高對比度',
  'settings.zoom': '介面縮放',

  'settings.sasGroup': 'SAS 程式',

  'settings.sasPath': 'SAS 程式路徑',

  'settings.sasPathHint': '填寫 sas.exe 的完整路徑；「自動偵測」會清除手動指定的位置。',

  'settings.savePath': '儲存路徑',

  'common.browse': '瀏覽',

  'common.autoDetect': '自動偵測',

  'settings.installationAutoDetected': '已恢復自動偵測。',

  'settings.systemResolved': '跟隨系統（目前：{language}）',

  'settings.windowGroup': '啟動與視窗',

  'settings.startup': '登入時自動啟動',

  'settings.startupHint': '登入 Windows 後自動執行本程式。',

  'settings.startMinimized': '啟動時最小化到系統匣',

  'settings.startMinimizedActive': '登入後直接進入系統匣執行。',

  'settings.startMinimizedShown': '登入後正常顯示視窗。',

  'settings.closeToTray': '關閉時最小化到系統匣',

  'settings.closeToTrayHint': '視窗關閉後程式繼續在系統匣執行。',

  'settings.updatesGroup': '更新',

  'settings.checkUpdatesOnStart': '啟動時檢查更新',

  'settings.checkUpdatesOnStartHint': '啟動後查詢一次版本，結果留給「關於」頁。',

  'quit.quitTitle': '結束 SAS 啟動管理器？',

  'quit.quitMessage.one':
    '仍有 {count} 個 SAS 工作階段在執行。結束後它們會繼續執行，但不再由本程式管理。',

  'quit.quitMessage.other':
    '仍有 {count} 個 SAS 工作階段在執行。結束後它們會繼續執行，但不再由本程式管理。',

  'quit.quitAction': '結束',

  'app.discovering': '正在尋找 SAS 組態…',

  'notice.closeError': '關閉錯誤',

  'notice.closeMessage': '關閉提示',

  'dialog.chooseExe': '選擇 sas.exe',

  'dialog.pickSas': '選擇已安裝的 SAS 程式',

  'dialog.windowsProgram': 'Windows 程式',

  'notice.installationUpdated': '已更新 SAS 安裝位置。',

  'common.refresh': '重新整理組態',

  'notice.refreshed': '已重新整理組態。',

  'notice.archiveNotice': '舊資料已備份到 {path}',

  'common.openArchive': '開啟備份資料夾',

  'project.name': '專案名稱',

  'project.example': '例如：專案 A',

  'form.requiredField': '必填',

  'form.requiredLegend': '帶 * 的為必填項。',

  'project.nameRequired': '請填寫專案名稱',

  'project.note': '備註',

  'project.noteHint': '可補充專案用途或其他說明',

  'project.folder': '專案資料夾',

  'project.folderHint':
    'SAS 啟動時所在的資料夾，也是開啟與另存新檔對話框的起始位置；留空則使用 SASUSER 資料夾',

  'common.clearFolder': '清除',

  'project.startupFile': '啟動程式碼檔案',

  'project.startupFileHint': 'SAS 啟動時自動執行的 autoexec 檔案，可留空',

  'dialog.browseStartupFile': '選擇檔案',

  'common.clearStartupFile': '清除',

  'dialog.pickStartupFile': '選擇啟動程式碼檔案',

  'project.sasProgram': 'SAS 程式',

  'project.startupExposesPath': '向工作階段提供啟動檔案路徑',

  'project.migrateStartup': '移轉啟動檔案',

  'project.startupProvidePath': '向工作階段提供啟動檔案路徑',

  'notice.startupMigrated': '啟動檔案已移轉，原檔案保留為 .bak',

  'notice.expandToFix': '展開該專案後再處理',

  'project.startupExposesPathHint':
    '開啟後指令碼裡可以用 &SASLAUNCHER_STARTUP_FILE 取得本檔案的路徑；靠自身位置推導專案路徑時需要，路徑寫死的不需要。',

  'common.cancel': '取消',

  'common.clear': '清除',

  'common.save': '儲存',

  'common.launch': '啟動',

  'project.saveProject': '儲存專案',

  'project.newProject': '新增專案',

  'common.deleteAction': '刪除',

  'project.deleteTitle': '刪除專案',

  'project.deletePrompt': '刪除專案「{name}」？',

  'project.deleteNamed': '刪除 {name}',

  'project.expandNamed': '展開 {name}',

  'project.collapseNamed': '收合 {name}',

  'project.focusWindow': '切到視窗',

  'project.selectNamed': '選擇專案 {name}',

  'project.dragHandle': '拖曳 {name} 調整順序，目前第 {index} 項，共 {total} 項',

  'notice.projectSaved': '專案已儲存。',

  'notice.projectDeleted': '專案已刪除。',

  'notice.launched': '已啟動「{name}」。',

  'notice.launchedMany': '已啟動 {count} 個專案。',

  'project.noProjects': '還沒有儲存的專案',

  'project.noProjectsHelp': '儲存常用專案的名稱與組態，下次直接啟動。',

  'project.firstProject': '新增第一個專案',

  'project.checkAll': '全選',

  'project.search': '搜尋專案',

  'project.searchEmpty': '沒有符合「{query}」的專案。',

  'project.launchSelected': '啟動所選（{count}）',

  'project.missingConfig': '組態無法使用，請編輯專案重新選擇',

  'project.configSelection': '組態選擇',

  'profile.lockedWhileRunning':
    'SAS 執行中，使用者偏好來源與層級暫時無法修改；請關閉工作階段後再改。',

  'profile.userFolderGroup': '使用者偏好',

  'profile.inheritUserFolderOption': '沿用我的 SAS 使用者資料夾',

  'profile.inheritUserFolderHint': '把 My SAS Files 裡調好的視窗配置、功能鍵與功能表帶進這個專案',

  'profile.inheritUserFolderMissing': '未找到 My SAS Files 下的使用者偏好資料夾',

  'profile.inheritUserFolderSummary.one': '將沿用 {count} 個檔案 · 修改於 {when}',

  'profile.inheritUserFolderSummary.other': '將沿用 {count} 個檔案 · 修改於 {when}',

  'profile.inheritUserFolderEmpty': '這個資料夾裡沒有 SAS 設定檔',

  'profile.inheritConfigSnapshotOption': '沿用某個組態儲存的設定',

  'profile.inheritConfigSnapshotHint':
    '沿用該組態儲存過的工作階段設定，編碼一定一致；需要先在組態管理裡儲存過一次工作階段設定',

  'profile.inheritConfigSnapshotEmpty': '沒有已儲存過工作階段設定的組態',

  'profile.noPreferenceOption': '不使用既有偏好',

  'profile.noPreferenceHint':
    '從空的 SASUSER 開始，不沿用任何偏好；之後在這個專案裡調好的介面會留給下次',

  'profile.profileLayersCarryOver': '視窗配置、功能鍵、功能表與檔案總管檢視會沿用你目前的設定。',

  'profile.profileLayersAlso': '還可以帶上：',

  'profile.profileLayersEnvironment': '環境（程式庫指派、Explorer 選項、列印設定）',

  'profile.profileLayersEnvironmentHint':
    '會把你目前註冊的程式庫指派、檔案捷徑與列印設定一起帶過來，其中可能指向其他專案的路徑',

  'profile.profileLayersTemplates': 'ODS 範本與樣式',

  'dialog.browseFolder': '選擇資料夾',

  'configChoice.followDefaultOption': '跟隨預設組態',

  'configChoice.followDefaultOptionHint': '啟動時讀取 SAS 安裝的預設組態',

  'configChoice.followDefaultOptionHintWith': '啟動時讀取 SAS 安裝的預設組態（{options}）',

  'configChoice.followDefaultMissing': '目前未偵測到預設組態',

  'configChoice.builtInOption': '內建組態',

  'configChoice.builtInOptionHint': '跟隨某個 SAS 出廠資料夾，SAS 升級後可能變動',

  'configChoice.userOption': '使用者組態',

  'configChoice.userOptionHint': '跟隨你自己維護的組態，可單獨儲存 SAS 設定',

  'configChoice.createConfiguration': '建立新組態',

  'configChoice.configurationPickerEmpty': '沒有可選的組態',

  'common.helpHint': '說明',

  'configurations.userConfigurations': '使用者組態',

  'configurations.builtInConfigurations': '內建組態（唯讀）',

  'configurations.noUserConfigurations': '還沒有使用者組態',

  'configurations.noUserConfigurationsHelp': '從任一內建組態衍生一份，就能單獨調整編碼與地區。',

  'configurations.noBuiltInConfigurations': '沒有偵測到內建組態',

  'configurations.configActions': '組態操作：{name}',

  'configurations.deriveAction': '從本組態衍生',

  'configurations.editSettings': '編輯設定',

  'configurations.openSasSettings': '開啟 SAS 調整設定',

  'configurations.deleteConfiguration': '刪除組態',

  'configurations.deleteConfigurationTitle': '刪除組態',

  'configurations.deleteConfigurationDetail': '刪除使用者組態「{name}」及它儲存的設定？',

  'notice.configurationDeleted': '組態已刪除。',

  'notice.configurationSaved': '組態已儲存。',

  'notice.configurationCreated': '組態已建立。',

  'configurations.setupSessionRunning': '設定工作階段進行中',

  'configurations.saveSessionSettings': '儲存這次的設定',

  'common.discard': '捨棄',

  'notice.setupStarted': '已開啟 SAS 設定工作階段，修改完成後關閉 SAS 視窗再回來儲存。',

  'notice.setupSaved': '已儲存這次的設定。',

  'notice.setupDiscarded': '已捨棄這次的設定。',

  'configurations.setupDialogTitle': '開啟 SAS 調整設定：{name}',

  'configurations.setupDialogBody':
    '會開啟一個獨立的 SAS 工作階段。在 SAS 裡修改的設定（Preferences、視窗配置、快速鍵、Results 索引標籤、Explorer 設定、啟動時啟用的 libref）可以在結束後儲存到這個組態。',

  'configurations.setupDialogConfirm': '開啟 SAS',

  'configurations.editSettingsTitle': '編輯設定：{name}',

  'config.encoding': '編碼',

  'config.locale': '地區',

  'config.encodingHint': '例如 EUC-CN、UTF-8',

  'config.presetCombination': '預設組合',

  'config.presetCustom': '自訂組合',

  'config.localeHint': '例如 zh_CN、en_US',

  'config.editorSettingsNotIncluded':
    'SAS 的增強編輯器字型/顏色/按鍵存在 Windows 登錄檔，不隨組態儲存',

  'config.presetVerified': '已驗證',

  'config.presetFailed': '上次啟動失敗',

  'config.presetUnverified': '未驗證',

  'config.presetUnverifiedHint': '這個編碼與地區組合未經驗證，仍可啟動。',

  'config.presetFailedHint': '上次用這個組合啟動失敗。',

  'config.optionPairMissing': '請填寫編碼與地區',

  'config.includesSettings': '含設定',

  'config.derivedFrom': '衍生自 {name}',

  'config.usedByProjects.one': '被 {count} 個專案使用',

  'config.usedByProjects.other': '被 {count} 個專案使用',

  'config.unnamedConfiguration': '未命名組態',

  'config.deleteInUse': '被專案引用的組態不能刪除',

  'project.returnToDraft': '← 返回未完成的新增專案',

  'config.sasUiLanguage': 'SAS 介面語言：{language}',

  'sessions.diagnosticsEmpty': '還沒有工作階段記錄',

  'sessions.diagnosticsEmptyHelp': '啟動專案後，工作階段的解析鏈與實際啟動參數會記錄在這裡。',

  'sessions.groupEnded': '已結束',

  'sessions.clearRecords': '清除記錄',

  'sessions.clearRecordsTitle': '清除工作階段記錄？',

  'sessions.clearRecordsDetail': '將刪除全部工作階段記錄與記錄檔副本；執行中的工作階段保留。',

  'sessions.clearRecordsAction': '清除記錄',

  'notice.recordsCleared': '工作階段記錄已清除。',

  'sessions.openFullLog': '開啟完整記錄檔',

  'sessions.openSasuser': '開啟 SASUSER',

  'session.chainHeading': '解析鏈',

  'session.hintsHeading': '自我檢查提示',

  'session.argvHeading': '啟動參數',

  'session.chainThinCfg': '覆寫組態',

  'session.chainFactoryCfg': '基準組態',

  'session.chainEncoding': '編碼',

  'session.chainLocale': '地區',

  'common.retry': '重試',

  'session.profileIncomplete.one': '還有 {count} 個設定檔沒帶過來，儲存後會補齊',

  'session.profileIncomplete.other': '還有 {count} 個設定檔沒帶過來，儲存後會補齊',

  'session.chainSasuser': 'SASUSER',

  'session.chainFolder': '專案資料夾',

  'session.chainProfile': '偏好',

  'session.layerInterface': '介面設定',

  'session.layerEnvironment': '環境設定',

  'session.layerTemplates': 'ODS 範本',

  'session.profileSeedValue.one': '{layers} · {count} 個檔案',

  'session.profileSeedValue.other': '{layers} · {count} 個檔案',

  'session.chainLog': '記錄檔副本',

  'session.chainNone': '未使用',

  'session.statusRunning': '執行中',

  'session.focusWindow': '切到視窗',

  'session.quickSwitchTitle': '切換 SAS 專案',

  'session.quickSwitchSearch': '搜尋執行中的專案',

  'session.quickSwitchEmpty': '沒有正在執行的 SAS 專案。',

  'session.quickSwitchHint': '↑↓ 選擇 · Enter 切換 · Esc 關閉',

  'session.statusStarting': '啟動中',

  'session.statusNormalExit': '正常結束',

  'session.statusAbnormalExit': '異常結束',

  'session.statusExitUnknown': '結束碼未知',

  'session.statusExitUnknownHint': '啟動器在處理程序結束時未能讀取結束碼，例如中途重新啟動過。',

  'session.statusLaunchFailed': '啟動失敗',

  'session.statusSetup': '設定工作階段',

  'session.statusUnknown': '狀態未知',

  'session.statusCleanupPending': '等待回收',

  'session.failedStepWith': '失敗步驟：{stage}',

  'session.stageExe': '啟動程式',

  'session.stageCfg': '讀取組態',

  'session.stageProfile': '載入設定',

  'session.stageSpawn': '建立程序',

  'session.stageStarted': '已啟動',

  'session.exitCodeValue': '結束碼 {code}',

  'session.logHint': 'E{errors} · W{warnings}',

  'session.logErrors': 'ERROR {count}',

  'session.logWarnings': 'WARNING {count}',

  'session.logTruncated': '僅前 {count} 條',

  'session.logCopyLine': '複製第 {line} 行',

  'session.logCopiedLine': '已複製第 {line} 行',

  'session.logCopyFailedLine': '複製第 {line} 行失敗',

  'session.logNoLog': '這個會話還沒有日誌。',

  'session.logUnreadable': '這個日誌無法讀取。',

  'session.sasuserWritable': 'SASUSER 可寫入',

  'session.sasuserReadOnly': 'SASUSER 不可寫入',

  'session.startedAt': '啟動於 {time}',

  'session.sessionKindProject': '專案',

  'session.sessionKindSetup': '設定',

  'session.expandSession': '展開 {name} 的詳細資料',

  'session.noArgv': '沒有記錄啟動參數',

  'nav.about': '關於',

  'nav.aboutHelp': '安裝來源、目前版本與更新方式。',

  'about.versionGroup': '版本資訊',

  'about.buildCommit': '建置提交',

  'about.copyVersion': '複製版本資訊',

  'notice.copied': '已複製',

  'about.linksGroup': '連結',

  'about.repository': '原始碼儲存庫',

  'about.changelog': '更新日誌',

  'about.reportIssue': '回報問題',

  'about.checkUpdate': '檢查更新',

  'about.updateChecking': '正在檢查更新…',

  'about.updateLatest': '已是最新版本（{version}）。',

  'about.updateAvailable': '有新版本 {version}。',

  'about.updateDownload': '下載更新',

  'about.updateDownloading': '正在下載 {done} / {total}…',

  'about.updateReady': '版本 {version} 已下載，可以安裝。',

  'about.updateInstall': '更新並重新啟動',

  'about.updateInstallTitle': '安裝更新？',

  'about.updateInstallBody': '安裝完成後啟動器會重新開啟；執行中的 SAS 工作階段不受影響。',

  'about.updateInterrupted': '上次更新（{version}）沒有完成，可在「關於」頁直接重試。',

  'about.updateUnverified': '無法連線校驗已下載的安裝檔，請連線後重試。',

  'updateNotes.title': '已更新到 {version}',

  'updateNotes.since': '自 {version} 以來的更新',

  'updateNotes.added': '新增',

  'updateNotes.improved': '優化',

  'updateNotes.fixed': '修復',

  'updateNotes.details': '詳情',

  'updateNotes.viewAll': '查看完整更新內容',

  'updateNotes.done': '知道了',

  'updateNotes.moreVersions.one': '還有 {count} 個更早的版本',

  'updateNotes.moreVersions.other': '還有 {count} 個更早的版本',

  'settings.sessionsGroup': '工作階段記錄',

  'settings.sessionRetention': '保留上限',

  'settings.sessionRetentionRule': '兩項都設定時，先達到的上限生效；超出時按日期由早到晚刪除。',

  'settings.sessionRetentionEstimate.one': '約可保留 {count} 筆 · {size}',

  'settings.sessionRetentionEstimate.other': '約可保留 {count} 筆 · {size}',

  'settings.sessionRetentionByCount': '目前受筆數上限限制。',

  'settings.sessionRetentionBySpace': '目前受空間上限限制。',

  'settings.sessionRetentionUnbounded': '兩項都不限時，工作階段記錄會持續增長。',

  'settings.sessionKeepCount': '保留筆數',

  'settings.sessionKeepCountOption': '{count} 筆',

  'settings.sessionKeepSize': '空間上限',

  'settings.sessionKeepUnlimited': '不限',

  'settings.sessionRetentionConfirmTitle': '縮小保留上限？',

  'settings.sessionRetentionConfirmBody.one':
    '將立即刪除 {count} 筆最早的工作階段記錄（約 {size}），無法復原。',

  'settings.sessionRetentionConfirmBody.other':
    '將立即刪除 {count} 筆最早的工作階段記錄（約 {size}），無法復原。',

  'settings.sessionRetentionConfirmAction': '刪除並套用',

  'settings.sessionStorage': '工作階段佔用空間',

  'settings.sessionStorageSummary': '共 {size}，最早記錄於 {time}',

  'settings.sessionStorageEmpty': '尚無工作階段記錄。',

  'settings.sessionStoragePart': '{name} {size}',

  'settings.sessionStoragePartLog': '工作階段日誌',

  'settings.sessionStoragePartSasuser': 'SASUSER 目錄',

  'settings.sessionStoragePartInfo': '清單與啟動檔案',

  'settings.sessionStoragePrunePending': '部分舊工作階段記錄暫時無法刪除，將自動重試。',
}
