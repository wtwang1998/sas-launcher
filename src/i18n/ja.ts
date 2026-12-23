import type { MessageKey } from './en'

/** contract: Japanese. A key missing here renders in English instead of blank. */

export const messages: Partial<Record<MessageKey, string>> = {
  'app.title': 'SAS Launcher',

  'app.navigation': 'メインナビゲーション',

  'nav.projects': 'プロジェクト',

  'nav.configurations': '構成',

  'nav.sessions': 'セッション診断',

  'nav.projectsHelp': 'よく使うプロジェクトの構成を保存し、ワンクリックで SAS を起動します。',

  'nav.configurationsHelp':
    '自分の構成のエンコーディングとロケールを調整します。組み込み構成は読み取り専用です。',

  'nav.sessionsHelp': 'セッションの状態、解決チェーン、実際の起動引数を確認します。',

  'settings.language': '表示言語',

  'settings.hotkey': 'クイック切り替えショートカット',

  'settings.hotkeyEnable': 'クイック切り替えホットキーを有効にする',

  'settings.hotkeyGroup': 'ショートカット',

  'settings.hotkeyPress': 'ショートカットを押してください…',

  'settings.hotkeyReset': '既定のショートカットに戻す',

  'settings.hotkeyManual': '手入力',

  'settings.hotkeyHint': '1 回押すと、実行中のプロジェクトだけを並べたパネルが開きます。',

  'settings.hotkeyInvalid': '無効な組み合わせです。修飾キーと英数字または F1–F24 が必要です。',

  'settings.hotkeyTaken': 'この組み合わせは他のプログラムが使用中です。',

  'settings.system': 'システムに従う',

  'nav.settings': '設定',

  'nav.settingsHelp': 'テーマ、言語、SAS 実行ファイルのパス、ウィンドウの動作。',

  'settings.interfaceGroup': 'インターフェース',

  'settings.theme': 'テーマ',

  'settings.themeDark': 'ダーク',

  'settings.themeLight': 'ライト',

  'settings.palette': 'カラーパレット',

  'settings.paletteTeal': 'ティール',

  'settings.paletteIndigo': 'インディゴ',

  'settings.paletteViolet': 'バイオレット',

  'settings.paletteRuby': 'ルビー',

  'settings.paletteAmber': 'アンバー',

  'settings.paletteGraphite': 'グラファイト',

  'settings.palettePaper': 'ペーパー',

  'settings.paletteContrast': 'ハイコントラスト',
  'settings.zoom': 'インターフェースの拡大率',

  'settings.sasGroup': 'SAS プログラム',

  'settings.sasPath': 'SAS 実行ファイルのパス',

  'settings.sasPathHint': 'sas.exe を直接指定します。自動検出すると手動指定が解除されます。',

  'settings.savePath': '保存場所',

  'common.browse': '参照',

  'common.autoDetect': '自動検出',

  'settings.installationAutoDetected': '自動検出に戻しました。',

  'settings.systemResolved': 'システムに従っています — 現在: {language}',

  'settings.windowGroup': '起動とウィンドウ',

  'settings.startup': 'ログイン時に起動',

  'settings.startupHint': 'Windows へのサインイン後にランチャーを起動します。',

  'settings.startMinimized': 'トレイで最小化して起動',

  'settings.startMinimizedActive': 'ログイン時の起動はトレイに直接入ります。',

  'settings.startMinimizedShown': 'ログイン時の起動でウィンドウを表示します。',

  'settings.closeToTray': '閉じるときトレイに最小化',

  'settings.closeToTrayHint': '閉じた後もアプリはトレイで動作を続けます。',

  'settings.updatesGroup': '更新',

  'settings.checkUpdatesOnStart': '起動時に更新を確認',

  'settings.checkUpdatesOnStartHint':
    '起動後に一度だけ確認し、結果は「このアプリについて」に残します。',

  'quit.quitTitle': 'SAS Launcher を終了しますか？',

  'quit.quitMessage.one':
    '{count} 件の SAS セッションが実行中です。終了後もセッションは続きますが、このアプリでは管理されなくなります。',

  'quit.quitMessage.other':
    '{count} 件の SAS セッションが実行中です。終了後もセッションは続きますが、このアプリでは管理されなくなります。',

  'quit.quitAction': '終了',

  'app.discovering': 'SAS 構成を探しています…',

  'notice.closeError': 'エラーを閉じる',

  'notice.closeMessage': 'メッセージを閉じる',

  'dialog.chooseExe': 'sas.exe を選択',

  'dialog.pickSas': 'インストール済みの SAS 実行ファイルを選択',

  'dialog.windowsProgram': 'Windows 実行ファイル',

  'notice.installationUpdated': 'SAS インストールを更新しました。',

  'common.refresh': '構成を更新',

  'notice.refreshed': '構成を更新しました。',

  'notice.archiveNotice': '古いデータを {path} にバックアップしました',

  'common.openArchive': 'バックアップフォルダーを開く',

  'project.name': 'プロジェクト名',

  'project.example': '例: プロジェクト A',

  'form.requiredField': '必須',

  'form.requiredLegend': '* は必須項目です。',

  'project.nameRequired': 'プロジェクト名を入力してください',

  'project.note': 'メモ',

  'project.noteHint': '用途や補足を記入します',

  'project.folder': 'プロジェクトフォルダ',

  'project.folderHint':
    'SAS の開始フォルダであり、開く／名前を付けて保存ダイアログの開始位置です。空欄の場合は SASUSER フォルダを使用します',

  'common.clearFolder': 'クリア',

  'project.startupFile': '起動コードファイル',

  'project.startupFileHint': 'SAS が起動時に実行する Autoexec ファイル。空の場合は何も実行しません',

  'dialog.browseStartupFile': 'ファイルを選択',

  'common.clearStartupFile': 'クリア',

  'dialog.pickStartupFile': '起動コードファイルを選択',

  'project.sasProgram': 'SAS プログラム',

  'project.startupExposesPath': 'セッションに起動ファイルの場所を伝える',

  'project.migrateStartup': '起動スクリプトを移行',

  'project.startupProvidePath': 'セッションにパスを提供する',

  'notice.startupMigrated': '起動スクリプトを移行しました。元のファイルは .bak として残ります',

  'notice.expandToFix': 'そのプロジェクトを展開してから対処してください',

  'project.startupExposesPathHint':
    'オンにすると、スクリプトから &SASLAUNCHER_STARTUP_FILE を参照できます。スクリプトが自身の場所からパスを求める場合にオンにします。固定パスならどちらでも不要です。',

  'common.cancel': 'キャンセル',

  'common.clear': 'クリア',

  'common.save': '保存',

  'common.launch': '起動',

  'project.saveProject': 'プロジェクトを保存',

  'project.newProject': '新規プロジェクト',

  'common.deleteAction': '削除',

  'project.deleteTitle': 'プロジェクトを削除',

  'project.deletePrompt': 'プロジェクト「{name}」を削除しますか？',

  'project.deleteNamed': '{name} を削除',

  'project.expandNamed': '{name} を展開',

  'project.collapseNamed': '{name} を折りたたむ',

  'project.focusWindow': 'ウィンドウを前面に',

  'project.selectNamed': 'プロジェクト {name} を選択',

  'project.dragHandle': '{name} をドラッグして並べ替え、現在 {index} 番目、全 {total} 件',

  'notice.projectSaved': 'プロジェクトを保存しました。',

  'notice.projectDeleted': 'プロジェクトを削除しました。',

  'notice.launched': '「{name}」を起動しました。',

  'notice.launchedMany': 'プロジェクトを{count}件起動しました。',

  'project.noProjects': '保存されたプロジェクトはまだありません',

  'project.noProjectsHelp': 'プロジェクト名と構成を保存すると、次回から起動できます。',

  'project.firstProject': '最初のプロジェクトを追加',

  'project.checkAll': 'すべて選択',

  'project.search': 'プロジェクトを検索',

  'project.searchEmpty': '「{query}」に一致するプロジェクトはありません。',

  'project.launchSelected': '選択項目を起動 ({count})',

  'project.missingConfig':
    'この構成は利用できません。プロジェクトを編集して別の構成を選んでください。',

  'project.configSelection': '構成',

  'profile.lockedWhileRunning':
    'SAS の実行中はユーザー設定の取得元とレイヤーを変更できません。セッションを閉じてから変更してください。',

  'profile.userFolderGroup': 'ユーザー設定',

  'profile.inheritUserFolderOption': '自分の SAS ユーザーフォルダーを使う',

  'profile.inheritUserFolderHint':
    'My SAS Files で調整したレイアウト、ファンクションキー、メニューをこのプロジェクトに引き継ぎます',

  'profile.inheritUserFolderMissing': 'My SAS Files にユーザー設定フォルダーがありません',

  'profile.inheritUserFolderSummary.one': '{count} ファイルを引き継ぎ · 最終更新 {when}',

  'profile.inheritUserFolderSummary.other': '{count} ファイルを引き継ぎ · 最終更新 {when}',

  'profile.inheritUserFolderEmpty': 'このフォルダーには SAS 設定ファイルがありません',

  'profile.inheritConfigSnapshotOption': '構成が保存した設定を使う',

  'profile.inheritConfigSnapshotHint':
    'その構成が保存した設定を再利用し、エンコーディングを常に一致させます。先にセッションを保存してください',

  'profile.inheritConfigSnapshotEmpty': 'セッション設定を保存した構成はまだありません',

  'profile.noPreferenceOption': '設定なしで起動',

  'profile.noPreferenceHint':
    '何も引き継がず空の SASUSER から起動します。ここで調整したインターフェースは保持されます',

  'profile.profileLayersCarryOver':
    'ウィンドウレイアウト、ファンクションキー、メニュー、Explorer の表示が引き継がれます。',

  'profile.profileLayersAlso': 'あわせて引き継ぐ:',

  'profile.profileLayersEnvironment': '環境 (ライブラリ割り当て、Explorer オプション、印刷設定)',

  'profile.profileLayersEnvironmentHint':
    '現在登録されているライブラリ、ファイルショートカット、印刷設定を引き継ぎます。別のプロジェクトを指している場合があります',

  'profile.profileLayersTemplates': 'カスタム ODS テンプレートとスタイル',

  'dialog.browseFolder': 'フォルダを選択',

  'configChoice.followDefaultOption': '既定の構成に従う',

  'configChoice.followDefaultOptionHint': '起動時に SAS インストールの既定値を読み取ります',

  'configChoice.followDefaultOptionHintWith':
    '起動時に SAS インストールの既定値 ({options}) を読み取ります',

  'configChoice.followDefaultMissing': '既定の構成が見つかりません',

  'configChoice.builtInOption': '組み込み構成',

  'configChoice.builtInOptionHint':
    'SAS の工場出荷ロケールフォルダーに従います。SAS の更新で変わる場合があります',

  'configChoice.userOption': 'ユーザー構成',

  'configChoice.userOptionHint': '自分で管理する構成に従い、その構成が保存した SAS 設定を使います',

  'configChoice.createConfiguration': '構成を作成',

  'configChoice.configurationPickerEmpty': '利用できる構成がありません',

  'common.helpHint': 'ヘルプ',

  'configurations.userConfigurations': 'ユーザー構成',

  'configurations.builtInConfigurations': '組み込み構成 (読み取り専用)',

  'configurations.noUserConfigurations': 'ユーザー構成はまだありません',

  'configurations.noUserConfigurationsHelp':
    '組み込み構成から派生させると、エンコーディングとロケールを調整できます。',

  'configurations.noBuiltInConfigurations': '組み込み構成が見つかりません',

  'configurations.configActions': '{name} の操作',

  'configurations.deriveAction': 'この構成から派生',

  'configurations.editSettings': '設定を編集',

  'configurations.openSasSettings': 'SAS で設定を調整',

  'configurations.deleteConfiguration': '構成を削除',

  'configurations.deleteConfigurationTitle': '構成を削除',

  'configurations.deleteConfigurationDetail':
    'ユーザー構成「{name}」と、それが保存した設定を削除しますか？',

  'notice.configurationDeleted': '構成を削除しました。',

  'notice.configurationSaved': '構成を保存しました。',

  'notice.configurationCreated': '構成を作成しました。',

  'configurations.setupSessionRunning': '設定セッションを実行中',

  'configurations.saveSessionSettings': 'この設定を保存',

  'common.discard': '破棄',

  'notice.setupStarted':
    'SAS 設定セッションを開きました。ウィンドウを閉じてから戻り、保存してください。',

  'notice.setupSaved': 'この設定を保存しました。',

  'notice.setupDiscarded': 'この設定を破棄しました。',

  'configurations.setupDialogTitle': 'SAS で設定を調整: {name}',

  'configurations.setupDialogBody':
    '別の SAS セッションを開きます。そこで変更した設定 (環境設定、ウィンドウレイアウト、ショートカット、結果タブ、Explorer 設定、起動時 libref) は、終了後にこの構成へ保存できます。',

  'configurations.setupDialogConfirm': 'SAS を開く',

  'configurations.editSettingsTitle': '設定を編集: {name}',

  'config.encoding': 'エンコーディング',

  'config.locale': 'ロケール',

  'config.encodingHint': '例: EUC-CN、UTF-8',

  'config.presetCombination': 'プリセットの組み合わせ',

  'config.presetCustom': 'カスタムの組み合わせ',

  'config.localeHint': '例: zh_CN、en_US',

  'config.editorSettingsNotIncluded':
    '拡張エディターのフォント、色、キーは Windows レジストリに保存され、構成には保存されません',

  'config.presetVerified': '検証済み',

  'config.presetFailed': '前回の起動に失敗',

  'config.presetUnverified': '未検証',

  'config.presetUnverifiedHint':
    'このエンコーディングとロケールの組み合わせは未検証です。SAS は起動できます。',

  'config.presetFailedHint': 'この組み合わせでの前回の起動は失敗しました。',

  'config.optionPairMissing': 'エンコーディングとロケールを入力してください',

  'config.includesSettings': '設定あり',

  'config.derivedFrom': '{name} から派生',

  'config.usedByProjects.one': '{count} プロジェクトで使用中',

  'config.usedByProjects.other': '{count} プロジェクトで使用中',

  'config.unnamedConfiguration': '名前のない構成',

  'config.deleteInUse': 'プロジェクトで使用中の構成は削除できません',

  'project.returnToDraft': '← 未完了のプロジェクトに戻る',

  'config.sasUiLanguage': 'SAS 表示言語: {language}',

  'sessions.diagnosticsEmpty': 'セッション記録はまだありません',

  'sessions.diagnosticsEmptyHelp':
    'プロジェクトを起動すると、その解決チェーンと実際の起動引数がここに記録されます。',

  'sessions.groupEnded': '終了済み',

  'sessions.clearRecords': '記録を消去',

  'sessions.clearRecordsTitle': 'セッション記録を消去しますか？',

  'sessions.clearRecordsDetail':
    'すべてのセッション記録とログのコピーを削除します。実行中のセッションは残ります。',

  'sessions.clearRecordsAction': '記録を消去',

  'notice.recordsCleared': 'セッション記録を消去しました。',

  'sessions.openFullLog': 'ログ全体を開く',

  'sessions.openSasuser': 'SASUSER を開く',

  'session.chainHeading': '解決チェーン',

  'session.hintsHeading': '起動前のヒント',

  'session.argvHeading': '起動引数',

  'session.chainThinCfg': '上書き構成',

  'session.chainFactoryCfg': '基本構成',

  'session.chainEncoding': 'エンコーディング',

  'session.chainLocale': 'ロケール',

  'common.retry': '再試行',

  'session.profileIncomplete.one': '{count} 個の設定ファイルが不足しています。保存すると補われます',

  'session.profileIncomplete.other':
    '{count} 個の設定ファイルが不足しています。保存すると補われます',

  'session.chainSasuser': 'SASUSER',

  'session.chainFolder': 'プロジェクトフォルダ',

  'session.chainProfile': 'ユーザー設定',

  'session.layerInterface': 'インターフェース設定',

  'session.layerEnvironment': '環境設定',

  'session.layerTemplates': 'ODS テンプレート',

  'session.profileSeedValue.one': '{layers} · {count} ファイル',

  'session.profileSeedValue.other': '{layers} · {count} ファイル',

  'session.chainLog': 'ログのコピー',

  'session.chainNone': '未使用',

  'session.statusRunning': '実行中',

  'session.focusWindow': 'ウィンドウを前面に',

  'session.quickSwitchTitle': 'SAS プロジェクトを切り替え',

  'session.quickSwitchSearch': '実行中のプロジェクトを検索',

  'session.quickSwitchEmpty': '実行中の SAS プロジェクトはありません。',

  'session.quickSwitchHint': '↑↓ 選択 · Enter 切り替え · Esc 閉じる',

  'session.statusStarting': '起動中',

  'session.statusNormalExit': '正常終了',

  'session.statusAbnormalExit': '異常終了',

  'session.statusExitUnknown': '終了コード不明',

  'session.statusExitUnknownHint':
    'プロセス終了時に起動ツールが終了コードを取得できませんでした（途中で再起動した場合など）。',

  'session.statusLaunchFailed': '起動失敗',

  'session.statusSetup': '設定セッション',

  'session.statusUnknown': '不明',

  'session.statusCleanupPending': 'クリーンアップ待ち',

  'session.failedStepWith': '失敗した段階: {stage}',

  'session.stageExe': '実行ファイルの起動',

  'session.stageCfg': '構成の読み取り',

  'session.stageProfile': '設定の読み込み',

  'session.stageSpawn': 'プロセスの起動',

  'session.stageStarted': '起動済み',

  'session.exitCodeValue': '終了コード {code}',

  'session.logHint': 'E{errors} · W{warnings}',

  'session.logErrors': 'ERROR {count}',

  'session.logWarnings': 'WARNING {count}',

  'session.logTruncated': '先頭 {count} 件のみ',

  'session.logCopyLine': '{line} 行目をコピー',

  'session.logCopiedLine': '{line} 行目をコピーしました',

  'session.logCopyFailedLine': '{line} 行目のコピーに失敗しました',

  'session.logNoLog': 'このセッションのログはまだありません。',

  'session.logUnreadable': 'このログは読み取れません。',

  'session.sasuserWritable': 'SASUSER は書き込み可能',

  'session.sasuserReadOnly': 'SASUSER は書き込みできません',

  'session.startedAt': '開始 {time}',

  'session.sessionKindProject': 'プロジェクト',

  'session.sessionKindSetup': '設定',

  'session.expandSession': '{name} の詳細を展開',

  'session.noArgv': '起動引数の記録はありません',

  'nav.about': 'このアプリについて',

  'nav.aboutHelp': 'このビルドの出所、現在のバージョン、更新方法。',

  'about.versionGroup': 'バージョン',

  'about.buildCommit': 'ビルドのコミット',

  'about.copyVersion': 'バージョン情報をコピー',

  'notice.copied': 'コピーしました',

  'about.linksGroup': 'リンク',

  'about.repository': 'ソースリポジトリ',

  'about.changelog': 'リリースノート',

  'about.reportIssue': '問題を報告',

  'about.checkUpdate': '更新を確認',

  'about.updateChecking': '更新を確認しています…',

  'about.updateLatest': '最新バージョンです ({version})。',

  'about.updateAvailable': 'バージョン {version} が利用可能です。',

  'about.updateDownload': 'アップデートをダウンロード',

  'about.updateDownloading': 'ダウンロード中 {done} / {total}…',

  'about.updateReady': 'バージョン {version} をインストールできます。',

  'about.updateInstall': '更新して再起動',

  'about.updateInstallTitle': 'アップデートをインストールしますか？',

  'about.updateInstallBody':
    'インストールが終わるとランチャーが再起動します。実行中の SAS セッションには影響しません。',

  'about.updateInterrupted':
    '前回のアップデート（{version}）は完了していません。「このアプリについて」から再試行できます。',

  'about.updateUnverified':
    'ダウンロード済みのインストーラーをオフラインで検証できません。接続してから再試行してください。',

  'updateNotes.title': '{version} に更新しました',

  'updateNotes.since': '{version} 以降の更新',

  'updateNotes.added': '追加',

  'updateNotes.improved': '改善',

  'updateNotes.fixed': '修正',

  'updateNotes.details': '詳細',

  'updateNotes.viewAll': '完全なリリースノートを見る',

  'updateNotes.done': '了解しました',

  'updateNotes.moreVersions.one': 'さらに {count} 個の古いバージョンを表示',

  'updateNotes.moreVersions.other': 'さらに {count} 個の古いバージョンを表示',

  'settings.sessionsGroup': 'セッション記録',

  'settings.sessionRetention': '保持上限',

  'settings.sessionRetentionRule':
    '両方の上限を設定した場合、先に達した上限が適用されます。超過分は日時の古い順に削除されます。',

  'settings.sessionRetentionEstimate.one': '約 {count} 件を保持 · {size}',

  'settings.sessionRetentionEstimate.other': '約 {count} 件を保持 · {size}',

  'settings.sessionRetentionByCount': '現在は件数上限で制限されています。',

  'settings.sessionRetentionBySpace': '現在は容量上限で制限されています。',

  'settings.sessionRetentionUnbounded':
    '両方とも「上限なし」の場合、セッション記録は増え続けます。',

  'settings.sessionKeepCount': '保持件数',

  'settings.sessionKeepCountOption': '{count} 件',

  'settings.sessionKeepSize': '容量上限',

  'settings.sessionKeepUnlimited': '上限なし',

  'settings.sessionRetentionConfirmTitle': '保持上限を減らしますか？',

  'settings.sessionRetentionConfirmBody.one':
    '{count} 件の最も古いセッション記録（約 {size}）を今すぐ削除します。元に戻せません。',

  'settings.sessionRetentionConfirmBody.other':
    '{count} 件の最も古いセッション記録（約 {size}）を今すぐ削除します。元に戻せません。',

  'settings.sessionRetentionConfirmAction': '削除して適用',

  'settings.sessionStorage': 'セッションの使用容量',

  'settings.sessionStorageSummary': '合計 {size}、最も古い記録 {time}',

  'settings.sessionStorageEmpty': 'セッション記録はまだありません。',

  'settings.sessionStoragePart': '{name} {size}',

  'settings.sessionStoragePartLog': 'セッションログ',

  'settings.sessionStoragePartSasuser': 'SASUSER フォルダー',

  'settings.sessionStoragePartInfo': 'マニフェストと起動ファイル',

  'settings.sessionStoragePrunePending':
    '一部の古いセッション記録はまだ削除できませんでした。自動的に再試行します。',
}
