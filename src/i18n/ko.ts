import type { MessageKey } from './en'

/** contract: Korean. A key missing here renders in English instead of blank. */

export const messages: Partial<Record<MessageKey, string>> = {
  'app.title': 'SAS Launcher',

  'app.navigation': '기본 탐색',

  'nav.projects': '프로젝트',

  'nav.configurations': '구성',

  'nav.sessions': '세션 진단',

  'nav.projectsHelp': '자주 쓰는 프로젝트 구성을 저장하고 한 번의 클릭으로 SAS를 시작합니다.',

  'nav.configurationsHelp': '내 구성의 인코딩과 로캘을 조정합니다. 내장 구성은 읽기 전용입니다.',

  'nav.sessionsHelp': '세션 상태, 해석 체인, 실제 시작 인수를 확인합니다.',

  'settings.language': '앱 언어',

  'settings.hotkey': '빠른 전환 바로 가기',

  'settings.hotkeyEnable': '빠른 전환 단축키 사용',

  'settings.hotkeyGroup': '바로 가기',

  'settings.hotkeyPress': '바로 가기를 누르세요…',

  'settings.hotkeyReset': '기본 바로 가기로 되돌리기',

  'settings.hotkeyManual': '직접 입력',

  'settings.hotkeyHint': '한 번 누르면 실행 중인 프로젝트만 나열하는 패널이 열립니다.',

  'settings.hotkeyInvalid':
    '유효하지 않은 조합입니다. 보조키와 문자, 숫자 또는 F1–F24가 필요합니다.',

  'settings.hotkeyTaken': '이 조합은 다른 프로그램이 사용 중입니다.',

  'settings.system': '시스템 따르기',

  'nav.settings': '설정',

  'nav.settingsHelp': '테마, 언어, SAS 실행 파일 경로, 창 동작.',

  'settings.interfaceGroup': '인터페이스',

  'settings.theme': '테마',

  'settings.themeDark': '어둡게',

  'settings.themeLight': '밝게',

  'settings.palette': '색상 팔레트',

  'settings.paletteTeal': '청록',

  'settings.paletteIndigo': '인디고',

  'settings.paletteViolet': '바이올렛',

  'settings.paletteRuby': '루비',

  'settings.paletteAmber': '앰버',

  'settings.paletteGraphite': '그래파이트',

  'settings.palettePaper': '페이퍼',

  'settings.paletteContrast': '고대비',
  'settings.zoom': '인터페이스 크기',

  'settings.sasGroup': 'SAS 프로그램',

  'settings.sasPath': 'SAS 실행 파일 경로',

  'settings.sasPathHint': 'sas.exe를 직접 지정합니다. 자동 감지하면 수동 지정이 해제됩니다.',

  'settings.savePath': '저장 위치',

  'common.browse': '찾아보기',

  'common.autoDetect': '자동 감지',

  'settings.installationAutoDetected': '자동 감지로 되돌렸습니다.',

  'settings.systemResolved': '시스템을 따르는 중 — 현재: {language}',

  'settings.windowGroup': '시작 및 창',

  'settings.startup': '로그인 시 시작',

  'settings.startupHint': 'Windows에 로그인한 뒤 런처를 실행합니다.',

  'settings.startMinimized': '트레이로 최소화하여 시작',

  'settings.startMinimizedActive': '로그인 시 시작하면 트레이로 바로 들어갑니다.',

  'settings.startMinimizedShown': '로그인 시 시작하면 창을 표시합니다.',

  'settings.closeToTray': '닫을 때 트레이로 최소화',

  'settings.closeToTrayHint': '닫아도 앱은 트레이에서 계속 실행됩니다.',

  'settings.updatesGroup': '업데이트',

  'settings.checkUpdatesOnStart': '시작할 때 업데이트 확인',

  'settings.checkUpdatesOnStartHint': '시작 후 한 번만 확인하고 결과는 정보 페이지에 남깁니다.',

  'quit.quitTitle': 'SAS Launcher를 종료할까요?',

  'quit.quitMessage.one':
    '{count}개의 SAS 세션이 실행 중입니다. 종료해도 세션은 계속되지만 이 앱에서는 관리하지 않습니다.',

  'quit.quitMessage.other':
    '{count}개의 SAS 세션이 실행 중입니다. 종료해도 세션은 계속되지만 이 앱에서는 관리하지 않습니다.',

  'quit.quitAction': '종료',

  'app.discovering': 'SAS 구성을 찾는 중…',

  'notice.closeError': '오류 닫기',

  'notice.closeMessage': '메시지 닫기',

  'dialog.chooseExe': 'sas.exe 선택',

  'dialog.pickSas': '설치된 SAS 실행 파일 선택',

  'dialog.windowsProgram': 'Windows 실행 파일',

  'notice.installationUpdated': 'SAS 설치를 업데이트했습니다.',

  'common.refresh': '구성 새로 고침',

  'notice.refreshed': '구성을 새로 고쳤습니다.',

  'notice.archiveNotice': '이전 데이터를 {path}에 백업했습니다',

  'common.openArchive': '백업 폴더 열기',

  'project.name': '프로젝트 이름',

  'project.example': '예: 프로젝트 A',

  'form.requiredField': '필수',

  'form.requiredLegend': '* 표시는 필수 항목입니다.',

  'project.nameRequired': '프로젝트 이름을 입력하세요',

  'project.note': '메모',

  'project.noteHint': '용도나 추가 정보를 적습니다',

  'project.folder': '프로젝트 폴더',

  'project.folderHint':
    'SAS가 시작되는 폴더이며 열기 및 다른 이름으로 저장 대화 상자의 시작 위치이기도 합니다. 비워 두면 SASUSER 폴더를 사용합니다',

  'common.clearFolder': '지우기',

  'project.startupFile': '시작 코드 파일',

  'project.startupFileHint':
    'SAS가 시작할 때 실행하는 Autoexec 파일입니다. 비워 두면 아무것도 실행하지 않습니다',

  'dialog.browseStartupFile': '파일 선택',

  'common.clearStartupFile': '지우기',

  'dialog.pickStartupFile': '시작 코드 파일 선택',

  'project.sasProgram': 'SAS 프로그램',

  'project.startupExposesPath': '세션에 시작 파일 위치 알리기',

  'project.migrateStartup': '시작 스크립트 마이그레이션',

  'project.startupProvidePath': '세션에 경로 제공',

  'notice.startupMigrated': '시작 스크립트를 마이그레이션했습니다. 원본은 .bak 파일로 남습니다',

  'notice.expandToFix': '해당 프로젝트를 펼친 뒤 처리하세요',

  'project.startupExposesPathHint':
    '켜면 스크립트에서 &SASLAUNCHER_STARTUP_FILE을 읽을 수 있습니다. 스크립트가 자기 위치에서 경로를 만드는 경우에 켭니다. 고정 경로에는 둘 다 필요하지 않습니다.',

  'common.cancel': '취소',

  'common.clear': '지우기',

  'common.save': '저장',

  'common.launch': '시작',

  'project.saveProject': '프로젝트 저장',

  'project.newProject': '새 프로젝트',

  'common.deleteAction': '삭제',

  'project.deleteTitle': '프로젝트 삭제',

  'project.deletePrompt': '프로젝트 "{name}"을(를) 삭제할까요?',

  'project.deleteNamed': '{name} 삭제',

  'project.expandNamed': '{name} 펼치기',

  'project.collapseNamed': '{name} 접기',

  'project.focusWindow': '창으로 이동',

  'project.selectNamed': '프로젝트 {name} 선택',

  'project.dragHandle': '{name}을(를) 끌어 순서 변경, 현재 {index}번째, 전체 {total}개',

  'notice.projectSaved': '프로젝트를 저장했습니다.',

  'notice.projectDeleted': '프로젝트를 삭제했습니다.',

  'notice.launched': '"{name}"을(를) 시작했습니다.',

  'notice.launchedMany': '프로젝트 {count}개를 시작했습니다.',

  'project.noProjects': '저장된 프로젝트가 아직 없습니다',

  'project.noProjectsHelp': '프로젝트 이름과 구성을 저장하면 다음부터 바로 시작할 수 있습니다.',

  'project.firstProject': '첫 프로젝트 추가',

  'project.checkAll': '모두 선택',

  'project.search': '프로젝트 검색',

  'project.searchEmpty': '"{query}"에 일치하는 프로젝트가 없습니다.',

  'project.launchSelected': '선택 항목 시작 ({count})',

  'project.missingConfig':
    '이 구성을 사용할 수 없습니다. 프로젝트를 편집해 다른 구성을 선택하세요.',

  'project.configSelection': '구성',

  'profile.lockedWhileRunning':
    'SAS가 실행 중이라 사용자 기본 설정 원본과 계층을 아직 변경할 수 없습니다. 세션을 닫은 뒤 변경하세요.',

  'profile.userFolderGroup': '사용자 기본 설정',

  'profile.inheritUserFolderOption': '내 SAS 사용자 폴더 사용',

  'profile.inheritUserFolderHint':
    'My SAS Files에서 조정한 레이아웃, 기능 키, 메뉴를 이 프로젝트로 가져옵니다',

  'profile.inheritUserFolderMissing': 'My SAS Files에 사용자 기본 설정 폴더가 없습니다',

  'profile.inheritUserFolderSummary.one': '파일 {count}개 상속 · 마지막 변경 {when}',

  'profile.inheritUserFolderSummary.other': '파일 {count}개 상속 · 마지막 변경 {when}',

  'profile.inheritUserFolderEmpty': '이 폴더에는 SAS 설정 파일이 없습니다',

  'profile.inheritConfigSnapshotOption': '구성이 저장한 설정 사용',

  'profile.inheritConfigSnapshotHint':
    '해당 구성이 저장한 설정을 다시 사용해 인코딩이 항상 일치합니다. 먼저 세션을 저장하세요',

  'profile.inheritConfigSnapshotEmpty': '세션 설정을 저장한 구성이 아직 없습니다',

  'profile.noPreferenceOption': '기본 설정 없이 시작',

  'profile.noPreferenceHint':
    '아무것도 가져오지 않고 빈 SASUSER에서 시작합니다. 여기서 조정한 인터페이스는 유지됩니다',

  'profile.profileLayersCarryOver': '창 레이아웃, 기능 키, 메뉴, Explorer 보기가 함께 넘어옵니다.',

  'profile.profileLayersAlso': '함께 가져오기:',

  'profile.profileLayersEnvironment': '환경(라이브러리 할당, Explorer 옵션, 인쇄 설정)',

  'profile.profileLayersEnvironmentHint':
    '현재 등록된 라이브러리, 파일 바로 가기, 인쇄 설정을 가져옵니다. 다른 프로젝트를 가리킬 수 있습니다',

  'profile.profileLayersTemplates': '사용자 지정 ODS 템플릿과 스타일',

  'dialog.browseFolder': '폴더 선택',

  'configChoice.followDefaultOption': '기본 구성 따르기',

  'configChoice.followDefaultOptionHint': '시작할 때 SAS 설치 기본값을 읽습니다',

  'configChoice.followDefaultOptionHintWith': '시작할 때 SAS 설치 기본값({options})을 읽습니다',

  'configChoice.followDefaultMissing': '기본 구성을 찾지 못했습니다',

  'configChoice.builtInOption': '내장 구성',

  'configChoice.builtInOptionHint':
    'SAS 공장 로캘 폴더를 따릅니다. SAS 업데이트 시 바뀔 수 있습니다',

  'configChoice.userOption': '사용자 구성',

  'configChoice.userOptionHint':
    '직접 관리하는 구성을 따르며 그 구성이 저장한 SAS 설정을 사용합니다',

  'configChoice.createConfiguration': '구성 만들기',

  'configChoice.configurationPickerEmpty': '사용할 수 있는 구성이 없습니다',

  'common.helpHint': '도움말',

  'configurations.userConfigurations': '사용자 구성',

  'configurations.builtInConfigurations': '내장 구성(읽기 전용)',

  'configurations.noUserConfigurations': '사용자 구성이 아직 없습니다',

  'configurations.noUserConfigurationsHelp':
    '내장 구성에서 파생하면 인코딩과 로캘을 조정할 수 있습니다.',

  'configurations.noBuiltInConfigurations': '내장 구성을 찾지 못했습니다',

  'configurations.configActions': '{name} 작업',

  'configurations.deriveAction': '이 구성에서 파생',

  'configurations.editSettings': '설정 편집',

  'configurations.openSasSettings': 'SAS에서 설정 조정',

  'configurations.deleteConfiguration': '구성 삭제',

  'configurations.deleteConfigurationTitle': '구성 삭제',

  'configurations.deleteConfigurationDetail':
    '사용자 구성 "{name}"과(와) 저장된 설정을 삭제할까요?',

  'notice.configurationDeleted': '구성을 삭제했습니다.',

  'notice.configurationSaved': '구성을 저장했습니다.',

  'notice.configurationCreated': '구성을 만들었습니다.',

  'configurations.setupSessionRunning': '설정 세션 진행 중',

  'configurations.saveSessionSettings': '이 설정 저장',

  'common.discard': '버리기',

  'notice.setupStarted': 'SAS 설정 세션을 열었습니다. 창을 닫은 뒤 돌아와 저장하세요.',

  'notice.setupSaved': '이 설정을 저장했습니다.',

  'notice.setupDiscarded': '이 설정을 버렸습니다.',

  'configurations.setupDialogTitle': 'SAS에서 설정 조정: {name}',

  'configurations.setupDialogBody':
    '별도의 SAS 세션을 엽니다. 거기서 바꾼 설정(기본 설정, 창 레이아웃, 바로 가기, 결과 탭, Explorer 설정, 시작 시 libref)은 종료 후 이 구성에 저장할 수 있습니다.',

  'configurations.setupDialogConfirm': 'SAS 열기',

  'configurations.editSettingsTitle': '설정 편집: {name}',

  'config.encoding': '인코딩',

  'config.locale': '로캘',

  'config.encodingHint': '예: EUC-CN, UTF-8',

  'config.presetCombination': '프리셋 조합',

  'config.presetCustom': '사용자 지정 조합',

  'config.localeHint': '예: zh_CN, en_US',

  'config.editorSettingsNotIncluded':
    '확장 편집기의 글꼴, 색, 키는 Windows 레지스트리에 저장되며 구성에 저장되지 않습니다',

  'config.presetVerified': '검증됨',

  'config.presetFailed': '지난 시작 실패',

  'config.presetUnverified': '미검증',

  'config.presetUnverifiedHint':
    '이 인코딩과 로캘 조합은 아직 검증되지 않았습니다. SAS는 시작할 수 있습니다.',

  'config.presetFailedHint': '이 조합으로 지난 시작이 실패했습니다.',

  'config.optionPairMissing': '인코딩과 로캘을 입력하세요',

  'config.includesSettings': '설정 있음',

  'config.derivedFrom': '{name}에서 파생',

  'config.usedByProjects.one': '프로젝트 {count}개에서 사용 중',

  'config.usedByProjects.other': '프로젝트 {count}개에서 사용 중',

  'config.unnamedConfiguration': '이름 없는 구성',

  'config.deleteInUse': '프로젝트에서 사용하는 구성은 삭제할 수 없습니다',

  'project.returnToDraft': '← 미완성 프로젝트로 돌아가기',

  'config.sasUiLanguage': 'SAS 인터페이스 언어: {language}',

  'sessions.diagnosticsEmpty': '세션 기록이 아직 없습니다',

  'sessions.diagnosticsEmptyHelp':
    '프로젝트를 시작하면 해석 체인과 실제 시작 인수가 여기에 기록됩니다.',

  'sessions.groupEnded': '종료됨',

  'sessions.clearRecords': '기록 지우기',

  'sessions.clearRecordsTitle': '세션 기록을 지울까요?',

  'sessions.clearRecordsDetail':
    '모든 세션 기록과 로그 사본을 삭제합니다. 실행 중인 세션은 유지됩니다.',

  'sessions.clearRecordsAction': '기록 지우기',

  'notice.recordsCleared': '세션 기록을 지웠습니다.',

  'sessions.openFullLog': '전체 로그 열기',

  'sessions.openSasuser': 'SASUSER 열기',

  'session.chainHeading': '해석 체인',

  'session.hintsHeading': '시작 전 힌트',

  'session.argvHeading': '시작 인수',

  'session.chainThinCfg': '재정의 구성',

  'session.chainFactoryCfg': '기본 구성',

  'session.chainEncoding': '인코딩',

  'session.chainLocale': '로캘',

  'common.retry': '다시 시도',

  'session.profileIncomplete.one': '설정 파일 {count}개가 없습니다. 저장하면 채워집니다',

  'session.profileIncomplete.other': '설정 파일 {count}개가 없습니다. 저장하면 채워집니다',

  'session.chainSasuser': 'SASUSER',

  'session.chainFolder': '프로젝트 폴더',

  'session.chainProfile': '기본 설정',

  'session.layerInterface': '인터페이스 설정',

  'session.layerEnvironment': '환경 설정',

  'session.layerTemplates': 'ODS 템플릿',

  'session.profileSeedValue.one': '{layers} · 파일 {count}개',

  'session.profileSeedValue.other': '{layers} · 파일 {count}개',

  'session.chainLog': '로그 사본',

  'session.chainNone': '사용 안 함',

  'session.statusRunning': '실행 중',

  'session.focusWindow': '창으로 이동',

  'session.quickSwitchTitle': 'SAS 프로젝트 전환',

  'session.quickSwitchSearch': '실행 중인 프로젝트 검색',

  'session.quickSwitchEmpty': '실행 중인 SAS 프로젝트가 없습니다.',

  'session.quickSwitchHint': '↑↓ 선택 · Enter 전환 · Esc 닫기',

  'session.statusStarting': '시작 중',

  'session.statusNormalExit': '정상 종료',

  'session.statusAbnormalExit': '비정상 종료',

  'session.statusExitUnknown': '종료 코드 알 수 없음',

  'session.statusExitUnknownHint':
    '프로세스가 종료될 때 시작 관리자가 종료 코드를 읽지 못했습니다(예: 도중에 다시 시작한 경우).',

  'session.statusLaunchFailed': '시작 실패',

  'session.statusSetup': '설정 세션',

  'session.statusUnknown': '알 수 없음',

  'session.statusCleanupPending': '정리 대기',

  'session.failedStepWith': '실패한 단계: {stage}',

  'session.stageExe': '실행 파일 시작',

  'session.stageCfg': '구성 읽기',

  'session.stageProfile': '설정 불러오기',

  'session.stageSpawn': '프로세스 시작',

  'session.stageStarted': '시작됨',

  'session.exitCodeValue': '종료 코드 {code}',

  'session.logHint': 'E{errors} · W{warnings}',

  'session.logErrors': 'ERROR {count}',

  'session.logWarnings': 'WARNING {count}',

  'session.logTruncated': '처음 {count}개만',

  'session.logCopyLine': '{line}번째 줄 복사',

  'session.logCopiedLine': '{line}번째 줄을 복사했습니다',

  'session.logCopyFailedLine': '{line}번째 줄 복사 실패',

  'session.logNoLog': '이 세션의 로그가 아직 없습니다.',

  'session.logUnreadable': '이 로그를 읽을 수 없습니다.',

  'session.sasuserWritable': 'SASUSER에 쓸 수 있음',

  'session.sasuserReadOnly': 'SASUSER에 쓸 수 없음',

  'session.startedAt': '시작 {time}',

  'session.sessionKindProject': '프로젝트',

  'session.sessionKindSetup': '설정',

  'session.expandSession': '{name} 세부 정보 펼치기',

  'session.noArgv': '기록된 시작 인수가 없습니다',

  'nav.about': '정보',

  'nav.aboutHelp': '이 빌드의 출처, 현재 버전, 업데이트 방법.',

  'about.versionGroup': '버전',

  'about.buildCommit': '빌드 커밋',

  'about.copyVersion': '버전 정보 복사',

  'notice.copied': '복사했습니다',

  'about.linksGroup': '링크',

  'about.repository': '소스 리포지토리',

  'about.changelog': '릴리스 노트',

  'about.reportIssue': '문제 보고',

  'about.checkUpdate': '업데이트 확인',

  'about.updateChecking': '업데이트 확인 중…',

  'about.updateLatest': '최신 버전입니다({version}).',

  'about.updateAvailable': '버전 {version}을(를) 사용할 수 있습니다.',

  'about.updateDownload': '업데이트 다운로드',

  'about.updateDownloading': '다운로드 중 {done} / {total}…',

  'about.updateReady': '버전 {version}을(를) 설치할 수 있습니다.',

  'about.updateInstall': '업데이트하고 다시 시작',

  'about.updateInstallTitle': '업데이트를 설치할까요?',

  'about.updateInstallBody':
    '설치가 끝나면 런처가 다시 열립니다. 실행 중인 SAS 세션에는 영향이 없습니다.',

  'about.updateInterrupted':
    '지난 업데이트({version})가 완료되지 않았습니다. ‘정보’에서 다시 시도할 수 있습니다.',

  'about.updateUnverified':
    '오프라인에서는 내려받은 설치 파일을 확인할 수 없습니다. 연결한 후 다시 시도하세요.',

  'updateNotes.title': '{version}으로 업데이트했습니다',

  'updateNotes.since': '{version} 이후 업데이트',

  'updateNotes.added': '추가',

  'updateNotes.improved': '개선',

  'updateNotes.fixed': '수정',

  'updateNotes.details': '자세히',

  'updateNotes.viewAll': '전체 릴리스 노트 보기',

  'updateNotes.done': '확인했습니다',

  'updateNotes.moreVersions.one': '이전 버전 {count}개 더 보기',

  'updateNotes.moreVersions.other': '이전 버전 {count}개 더 보기',

  'settings.sessionsGroup': '세션 기록',

  'settings.sessionRetention': '보존 한도',

  'settings.sessionRetentionRule':
    '두 한도를 모두 설정하면 먼저 도달한 한도가 적용되고, 초과된 기록은 날짜가 오래된 순서로 삭제됩니다.',

  'settings.sessionRetentionEstimate.one': '약 {count}개 보존 · {size}',

  'settings.sessionRetentionEstimate.other': '약 {count}개 보존 · {size}',

  'settings.sessionRetentionByCount': '현재 기록 개수 한도가 적용됩니다.',

  'settings.sessionRetentionBySpace': '현재 공간 한도가 적용됩니다.',

  'settings.sessionRetentionUnbounded':
    '두 한도를 모두 "제한 없음"으로 두면 세션 기록이 계속 늘어납니다.',

  'settings.sessionKeepCount': '보존 개수',

  'settings.sessionKeepCountOption': '{count}개',

  'settings.sessionKeepSize': '공간 한도',

  'settings.sessionKeepUnlimited': '제한 없음',

  'settings.sessionRetentionConfirmTitle': '보존 한도를 줄일까요?',

  'settings.sessionRetentionConfirmBody.one':
    '가장 오래된 세션 기록 {count}개(약 {size})를 즉시 삭제하며 되돌릴 수 없습니다.',

  'settings.sessionRetentionConfirmBody.other':
    '가장 오래된 세션 기록 {count}개(약 {size})를 즉시 삭제하며 되돌릴 수 없습니다.',

  'settings.sessionRetentionConfirmAction': '삭제 및 적용',

  'settings.sessionStorage': '세션 사용 공간',

  'settings.sessionStorageSummary': '합계 {size}, 가장 오래된 기록 {time}',

  'settings.sessionStorageEmpty': '아직 세션 기록이 없습니다.',

  'settings.sessionStoragePart': '{name} {size}',

  'settings.sessionStoragePartLog': '세션 로그',

  'settings.sessionStoragePartSasuser': 'SASUSER 폴더',

  'settings.sessionStoragePartInfo': '매니페스트 및 시작 파일',

  'settings.sessionStoragePrunePending':
    '일부 오래된 세션 기록을 아직 삭제하지 못했습니다. 자동으로 다시 시도합니다.',
}
