import type { MessageKey } from './en'

/** contract: Simplified Chinese. A key missing here renders in English instead of blank. */

export const messages: Partial<Record<MessageKey, string>> = {
  'app.title': 'SAS 启动管理器',

  'app.navigation': '主导航',

  'nav.projects': '项目',

  'nav.configurations': '配置管理',

  'nav.sessions': '会话诊断',

  'nav.projectsHelp': '保存常用项目的配置，一键启动 SAS。',

  'nav.configurationsHelp': '维护用户配置的编码与区域；内置配置只读。',

  'nav.sessionsHelp': '查看会话状态、解析链与真实启动参数。',

  'settings.language': '应用语言',

  'settings.hotkey': '快捷切换热键',

  'settings.hotkeyEnable': '启用快捷切换热键',

  'settings.hotkeyGroup': '快捷键',

  'settings.hotkeyPress': '请按下快捷键…',

  'settings.hotkeyReset': '恢复默认快捷键',

  'settings.hotkeyManual': '手动输入',

  'settings.hotkeyHint': '按一次就弹出只列出运行中项目的面板。',

  'settings.hotkeyInvalid': '组合无效：需要至少一个修饰键加一个字母、数字或 F1–F24。',

  'settings.hotkeyTaken': '这个组合已被其他程序占用。',

  'settings.system': '跟随系统',

  'nav.settings': '设置',

  'nav.settingsHelp': '主题、语言、SAS 程序路径与窗口行为。',

  'settings.interfaceGroup': '界面',

  'settings.theme': '主题',

  'settings.themeDark': '深色',

  'settings.themeLight': '浅色',

  'settings.palette': '配色',

  'settings.paletteTeal': '松石青',

  'settings.paletteIndigo': '靛蓝',

  'settings.paletteViolet': '紫罗兰',

  'settings.paletteRuby': '洋红',

  'settings.paletteAmber': '琥珀',

  'settings.paletteGraphite': '石墨',

  'settings.palettePaper': '纸感',

  'settings.paletteContrast': '高对比度',
  'settings.zoom': '界面缩放',

  'settings.sasGroup': 'SAS 程序',

  'settings.sasPath': 'SAS 程序路径',

  'settings.sasPathHint': '填写 sas.exe 的完整路径；「自动检测」会清除手动指定的位置。',

  'settings.savePath': '保存路径',

  'common.browse': '浏览',

  'common.autoDetect': '自动检测',

  'settings.installationAutoDetected': '已恢复自动检测。',

  'settings.systemResolved': '跟随系统（当前：{language}）',

  'settings.windowGroup': '启动与窗口',

  'settings.startup': '开机时自动启动',

  'settings.startupHint': '登录 Windows 后自动运行本程序。',

  'settings.startMinimized': '启动时最小化到托盘',

  'settings.startMinimizedActive': '登录后直接进入托盘运行。',

  'settings.startMinimizedShown': '登录后正常显示窗口。',

  'settings.closeToTray': '关闭时最小化到托盘',

  'settings.closeToTrayHint': '窗口关闭后程序继续在托盘运行。',

  'settings.updatesGroup': '更新',

  'settings.checkUpdatesOnStart': '启动时检查更新',

  'settings.checkUpdatesOnStartHint': '启动后查询一次版本，结果留给「关于」页。',

  'quit.quitTitle': '退出 SAS 启动管理器？',

  'quit.quitMessage.one':
    '仍有 {count} 个 SAS 会话在运行。退出后它们会继续运行，但不再由本程序管理。',

  'quit.quitMessage.other':
    '仍有 {count} 个 SAS 会话在运行。退出后它们会继续运行，但不再由本程序管理。',

  'quit.quitAction': '退出',

  'app.discovering': '正在查找 SAS 配置…',

  'notice.closeError': '关闭错误',

  'notice.closeMessage': '关闭提示',

  'dialog.chooseExe': '选择 sas.exe',

  'dialog.pickSas': '选择已安装的 SAS 程序',

  'dialog.windowsProgram': 'Windows 程序',

  'notice.installationUpdated': '已更新 SAS 安装位置。',

  'common.refresh': '刷新配置',

  'notice.refreshed': '已刷新配置。',

  'notice.archiveNotice': '旧数据已备份到 {path}',

  'common.openArchive': '打开备份目录',

  'project.name': '项目名称',

  'project.example': '例如：项目 A',

  'form.requiredField': '必填',

  'form.requiredLegend': '带 * 的为必填项。',

  'project.nameRequired': '请填写项目名称',

  'project.note': '备注',

  'project.noteHint': '可补充项目用途或其他说明',

  'project.folder': '项目文件夹',

  'project.folderHint':
    'SAS 启动时所在的文件夹，也是打开与另存为对话框的起始位置；留空则使用 SASUSER 文件夹',

  'common.clearFolder': '清除',

  'project.startupFile': '启动代码文件',

  'project.startupFileHint': 'SAS 启动时自动执行的 autoexec 文件，可留空',

  'dialog.browseStartupFile': '选择文件',

  'common.clearStartupFile': '清除',

  'dialog.pickStartupFile': '选择启动代码文件',

  'project.sasProgram': 'SAS 程序',

  'project.startupExposesPath': '向会话提供启动文件路径',

  'project.migrateStartup': '迁移启动文件',

  'project.startupProvidePath': '向会话提供启动文件路径',

  'notice.startupMigrated': '启动文件已迁移，原文件保留为 .bak',

  'notice.expandToFix': '展开该项目后再处理',

  'project.startupExposesPathHint':
    '打开后脚本里可以用 &SASLAUNCHER_STARTUP_FILE 拿到本文件的路径；靠自身位置推导项目路径时需要，路径写死的不用。',

  'common.cancel': '取消',

  'common.clear': '清除',

  'common.save': '保存',

  'common.launch': '启动',

  'project.saveProject': '保存项目',

  'project.newProject': '新建项目',

  'common.deleteAction': '删除',

  'project.deleteTitle': '删除项目',

  'project.deletePrompt': '删除项目「{name}」？',

  'project.deleteNamed': '删除 {name}',

  'project.expandNamed': '展开 {name}',

  'project.collapseNamed': '收起 {name}',

  'project.focusWindow': '切到窗口',

  'project.selectNamed': '选择项目 {name}',

  'project.dragHandle': '拖动 {name} 调整顺序，当前第 {index} 项，共 {total} 项',

  'notice.projectSaved': '项目已保存。',

  'notice.projectDeleted': '项目已删除。',

  'notice.launched': '已启动「{name}」。',

  'notice.launchedMany': '已启动 {count} 个项目。',

  'project.noProjects': '还没有保存的项目',

  'project.noProjectsHelp': '保存常用项目的名称和配置，下次直接启动。',

  'project.firstProject': '添加第一个项目',

  'project.checkAll': '全选',

  'project.search': '搜索项目',

  'project.searchEmpty': '没有匹配「{query}」的项目。',

  'project.launchSelected': '启动所选（{count}）',

  'project.missingConfig': '配置不可用，请编辑项目重新选择',

  'project.configSelection': '配置选择',

  'profile.lockedWhileRunning': 'SAS 运行中，用户设置来源与层暂不能修改；关闭会话后再改。',

  'profile.userFolderGroup': '用户偏好',

  'profile.inheritUserFolderOption': '继承我的 SAS 用户目录',

  'profile.inheritUserFolderHint': '把 My SAS Files 里调好的窗口布局、功能键与菜单带进这个项目',

  'profile.inheritUserFolderMissing': '未找到 My SAS Files 下的用户偏好目录',

  'profile.inheritUserFolderSummary.one': '将继承 {count} 个文件 · 修改于 {when}',

  'profile.inheritUserFolderSummary.other': '将继承 {count} 个文件 · 修改于 {when}',

  'profile.inheritUserFolderEmpty': '这个文件夹里没有 SAS 设置文件',

  'profile.inheritConfigSnapshotOption': '继承某个配置保存的设置',

  'profile.inheritConfigSnapshotHint':
    '沿用该配置保存过的会话设置，编码一定一致；需要先在配置管理里保存过一次会话设置',

  'profile.inheritConfigSnapshotEmpty': '没有已保存过会话设置的配置',

  'profile.noPreferenceOption': '不使用已有偏好',

  'profile.noPreferenceHint':
    '从空的 SASUSER 开始，不继承任何偏好；之后在这个项目里调好的界面会留给下次',

  'profile.profileLayersCarryOver': '窗口布局、功能键、菜单与资源管理器视图会沿用你现在的设置。',

  'profile.profileLayersAlso': '还可以带上：',

  'profile.profileLayersEnvironment': '环境（库分配、Explorer 选项、打印设置）',

  'profile.profileLayersEnvironmentHint':
    '会把你现在注册的库分配、文件快捷方式与打印设置一起带过来，其中可能指向别的项目的路径',

  'profile.profileLayersTemplates': 'ODS 模板与样式',

  'dialog.browseFolder': '选择文件夹',

  'configChoice.followDefaultOption': '跟随默认配置',

  'configChoice.followDefaultOptionHint': '启动时读取 SAS 安装的默认配置',

  'configChoice.followDefaultOptionHintWith': '启动时读取 SAS 安装的默认配置（{options}）',

  'configChoice.followDefaultMissing': '当前未检测到默认配置',

  'configChoice.builtInOption': '内置配置',

  'configChoice.builtInOptionHint': '跟到某个 SAS 出厂目录，SAS 升级后可能变化',

  'configChoice.userOption': '用户配置',

  'configChoice.userOptionHint': '跟到你自己维护的配置，可单独保存 SAS 设置',

  'configChoice.createConfiguration': '创建新配置',

  'configChoice.configurationPickerEmpty': '没有可选的配置',

  'common.helpHint': '说明',

  'configurations.userConfigurations': '用户配置',

  'configurations.builtInConfigurations': '内置配置（只读）',

  'configurations.noUserConfigurations': '还没有用户配置',

  'configurations.noUserConfigurationsHelp': '从任一内置配置衍生一份，就能单独调整编码与区域。',

  'configurations.noBuiltInConfigurations': '没有检测到内置配置',

  'configurations.configActions': '配置操作：{name}',

  'configurations.deriveAction': '从本配置衍生',

  'configurations.editSettings': '编辑设置',

  'configurations.openSasSettings': '打开 SAS 调整设置',

  'configurations.deleteConfiguration': '删除配置',

  'configurations.deleteConfigurationTitle': '删除配置',

  'configurations.deleteConfigurationDetail': '删除用户配置「{name}」及它保存的设置？',

  'notice.configurationDeleted': '配置已删除。',

  'notice.configurationSaved': '配置已保存。',

  'notice.configurationCreated': '配置已创建。',

  'configurations.setupSessionRunning': '设置会话进行中',

  'configurations.saveSessionSettings': '保存这次的设置',

  'common.discard': '丢弃',

  'notice.setupStarted': '已打开 SAS 设置会话，改完关闭 SAS 窗口再回来保存。',

  'notice.setupSaved': '已保存这次的设置。',

  'notice.setupDiscarded': '已丢弃这次的设置。',

  'configurations.setupDialogTitle': '打开 SAS 调整设置：{name}',

  'configurations.setupDialogBody':
    '会打开一个独立的 SAS 会话。在 SAS 里修改的设置（Preferences、窗口布局、快捷键、Results 选项卡、Explorer 配置、启动时启用的 libref）可以在退出后保存到这个配置。',

  'configurations.setupDialogConfirm': '打开 SAS',

  'configurations.editSettingsTitle': '编辑设置：{name}',

  'config.encoding': '编码',

  'config.locale': '区域',

  'config.encodingHint': '例如 EUC-CN、UTF-8',

  'config.presetCombination': '预设组合',

  'config.presetCustom': '自定义组合',

  'config.localeHint': '例如 zh_CN、en_US',

  'config.editorSettingsNotIncluded':
    'SAS 的增强编辑器字体/颜色/按键存在 Windows 注册表，不随配置保存',

  'config.presetVerified': '已验证',

  'config.presetFailed': '上次启动失败',

  'config.presetUnverified': '未验证',

  'config.presetUnverifiedHint': '这个编码与区域组合未经验证，仍可启动。',

  'config.presetFailedHint': '上次用这个组合启动失败。',

  'config.optionPairMissing': '请填写编码与区域',

  'config.includesSettings': '含设置',

  'config.derivedFrom': '衍生自 {name}',

  'config.usedByProjects.one': '被 {count} 个项目使用',

  'config.usedByProjects.other': '被 {count} 个项目使用',

  'config.unnamedConfiguration': '未命名配置',

  'config.deleteInUse': '被项目引用的配置不能删除',

  'project.returnToDraft': '← 返回未完成的新增项目',

  'config.sasUiLanguage': 'SAS 界面语言：{language}',

  'sessions.diagnosticsEmpty': '还没有会话记录',

  'sessions.diagnosticsEmptyHelp': '启动项目后，会话的解析链与真实启动参数会记录在这里。',

  'sessions.groupEnded': '已结束',

  'sessions.clearRecords': '清空记录',

  'sessions.clearRecordsTitle': '清空会话记录？',

  'sessions.clearRecordsDetail': '将删除全部会话记录与日志副本；运行中的会话保留。',

  'sessions.clearRecordsAction': '清空记录',

  'notice.recordsCleared': '会话记录已清空。',

  'sessions.openFullLog': '打开完整日志',

  'sessions.openSasuser': '打开 SASUSER',

  'session.chainHeading': '解析链',

  'session.hintsHeading': '自检提示',

  'session.argvHeading': '启动参数',

  'session.chainThinCfg': '覆盖配置',

  'session.chainFactoryCfg': '基线配置',

  'session.chainEncoding': '编码',

  'session.chainLocale': '区域',

  'common.retry': '重试',

  'session.profileIncomplete.one': '还有 {count} 个设置文件没带过来，保存后会补齐',

  'session.profileIncomplete.other': '还有 {count} 个设置文件没带过来，保存后会补齐',

  'session.chainSasuser': 'SASUSER',

  'session.chainFolder': '项目文件夹',

  'session.chainProfile': '偏好',

  'session.layerInterface': '界面设置',

  'session.layerEnvironment': '环境设置',

  'session.layerTemplates': 'ODS 模板',

  'session.profileSeedValue.one': '{layers} · {count} 个文件',

  'session.profileSeedValue.other': '{layers} · {count} 个文件',

  'session.chainLog': '日志副本',

  'session.chainNone': '未使用',

  'session.statusRunning': '运行中',

  'session.focusWindow': '切到窗口',

  'session.quickSwitchTitle': '切换 SAS 项目',

  'session.quickSwitchSearch': '搜索运行中的项目',

  'session.quickSwitchEmpty': '没有正在运行的 SAS 项目。',

  'session.quickSwitchHint': '↑↓ 选择 · Enter 切换 · Esc 关闭',

  'session.statusStarting': '启动中',

  'session.statusNormalExit': '正常退出',

  'session.statusAbnormalExit': '异常退出',

  'session.statusExitUnknown': '退出码未知',

  'session.statusExitUnknownHint': '启动器在进程结束时未能读取退出码，例如中途重启过。',

  'session.statusLaunchFailed': '启动失败',

  'session.statusSetup': '设置会话',

  'session.statusUnknown': '状态未知',

  'session.statusCleanupPending': '等待回收',

  'session.failedStepWith': '失败步骤：{stage}',

  'session.stageExe': '启动程序',

  'session.stageCfg': '读取配置',

  'session.stageProfile': '加载设置',

  'session.stageSpawn': '创建进程',

  'session.stageStarted': '已启动',

  'session.exitCodeValue': '退出码 {code}',

  'session.logHint': 'E{errors} · W{warnings}',

  'session.logErrors': 'ERROR {count}',

  'session.logWarnings': 'WARNING {count}',

  'session.logTruncated': '仅前 {count} 条',

  'session.logCopyLine': '复制第 {line} 行',

  'session.logCopiedLine': '已复制第 {line} 行',

  'session.logCopyFailedLine': '复制第 {line} 行失败',

  'session.logNoLog': '这个会话还没有日志。',

  'session.logUnreadable': '这个日志无法读取。',

  'session.sasuserWritable': 'SASUSER 可写',

  'session.sasuserReadOnly': 'SASUSER 不可写',

  'session.startedAt': '启动于 {time}',

  'session.sessionKindProject': '项目',

  'session.sessionKindSetup': '设置',

  'session.expandSession': '展开 {name} 的详情',

  'session.noArgv': '没有记录启动参数',

  'nav.about': '关于',

  'nav.aboutHelp': '安装来源、当前版本与更新方式。',

  'about.versionGroup': '版本信息',

  'about.buildCommit': '构建提交',

  'about.copyVersion': '复制版本信息',

  'notice.copied': '已复制',

  'about.linksGroup': '链接',

  'about.repository': '源码仓库',

  'about.changelog': '更新日志',

  'about.reportIssue': '报告问题',

  'about.checkUpdate': '检查更新',

  'about.updateChecking': '正在检查更新…',

  'about.updateLatest': '已是最新版本（{version}）。',

  'about.updateAvailable': '有新版本 {version}。',

  'about.updateDownload': '下载更新',

  'about.updateDownloading': '正在下载 {done} / {total}…',

  'about.updateReady': '版本 {version} 已下载，可以安装。',

  'about.updateInstall': '更新并重启',

  'about.updateInstallTitle': '安装更新？',

  'about.updateInstallBody': '安装完成后启动器会重新打开；正在运行的 SAS 会话不受影响。',

  'about.updateInterrupted': '上次更新（{version}）没有完成，可在「关于」页直接重试。',

  'about.updateUnverified': '无法联网校验已下载的安装包，请联网后重试。',

  'updateNotes.title': '已更新到 {version}',

  'updateNotes.since': '自 {version} 以来的更新',

  'updateNotes.added': '新增',

  'updateNotes.improved': '优化',

  'updateNotes.fixed': '修复',

  'updateNotes.details': '详情',

  'updateNotes.viewAll': '查看完整更新内容',

  'updateNotes.done': '知道了',

  'updateNotes.moreVersions.one': '还有 {count} 个更早的版本',

  'updateNotes.moreVersions.other': '还有 {count} 个更早的版本',

  'settings.sessionsGroup': '会话记录',

  'settings.sessionRetention': '保留上限',

  'settings.sessionRetentionRule': '两项都设置时，先达到的上限生效；超出时按日期从早到晚删除。',

  'settings.sessionRetentionEstimate.one': '约可保留 {count} 条 · {size}',

  'settings.sessionRetentionEstimate.other': '约可保留 {count} 条 · {size}',

  'settings.sessionRetentionByCount': '当前受条数上限限制。',

  'settings.sessionRetentionBySpace': '当前受空间上限限制。',

  'settings.sessionRetentionUnbounded': '两项都不限时，会话记录会持续增长。',

  'settings.sessionKeepCount': '保留条数',

  'settings.sessionKeepCountOption': '{count} 条',

  'settings.sessionKeepSize': '空间上限',

  'settings.sessionKeepUnlimited': '不限',

  'settings.sessionRetentionConfirmTitle': '缩小保留上限？',

  'settings.sessionRetentionConfirmBody.one':
    '将立即删除 {count} 条最早的会话记录（约 {size}），无法恢复。',

  'settings.sessionRetentionConfirmBody.other':
    '将立即删除 {count} 条最早的会话记录（约 {size}），无法恢复。',

  'settings.sessionRetentionConfirmAction': '删除并应用',

  'settings.sessionStorage': '会话占用空间',

  'settings.sessionStorageSummary': '共 {size}，最早记录于 {time}',

  'settings.sessionStorageEmpty': '暂无会话记录。',

  'settings.sessionStoragePart': '{name} {size}',

  'settings.sessionStoragePartLog': '会话日志',

  'settings.sessionStoragePartSasuser': 'SASUSER 目录',

  'settings.sessionStoragePartInfo': '清单与启动文件',

  'settings.sessionStoragePrunePending': '部分旧会话记录暂时无法删除，将自动重试。',
}
