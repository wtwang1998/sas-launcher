use crate::{
    App,
    configuration::{self, PresetStatus},
    diagnostics,
    discovery::BuiltIn,
    issue::{FailureNote, Issue},
    language::LanguagePreference,
    palette::Palette,
    profile::Layers,
    session::{Purpose, Record, Stage, Status},
    shortcut::ShortcutId,
    store::{ConfigBase, ConfigRef, ProfileOrigin, Project, UserConfig},
    theme::ThemePreference,
    zoom::Zoom,
};
use serde::Serialize;
use std::path::{Path, PathBuf};
use uuid::Uuid;

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConfigView {
    pub reference: ConfigRef,
    pub name: String,
    pub encoding: Option<String>,
    pub locale: Option<String>,
    pub ui_language: Option<String>,
    pub preset: PresetStatus,
    pub derived_from: Option<String>,
    pub has_profile: bool,
    pub error: Option<Issue>,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectProfileView {
    /// Where the current snapshot came from. Display only.
    pub origin: Option<ProfileOrigin>,
    pub layers: Layers,
    /// Catalog files actually present in the snapshot, so the card can say
    /// "4 files" without another round trip.
    pub files: usize,
    /// Catalog files the declared layers need but the snapshot does not hold.
    pub missing: usize,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectView {
    pub id: Uuid,
    pub name: String,
    pub note: Option<String>,
    pub config: Option<ConfigRef>,
    /// Absent for projects that still follow their configuration.
    pub profile: Option<ProjectProfileView>,
    /// The project folder SAS starts in; `None` opens in its SASUSER folder.
    pub folder: Option<PathBuf>,
    /// The project's own autoexec file; `None` runs no project initialization.
    pub startup_file: Option<PathBuf>,
    /// Whether the launch tells the session where that file is.
    pub startup_exposes_path: bool,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChainView {
    pub label: String,
    pub thin_cfg: Option<PathBuf>,
    pub factory_cfg: Option<PathBuf>,
    pub encoding: Option<String>,
    pub locale: Option<String>,
    pub sasuser: PathBuf,
    /// The folder this session actually started in, so the page shows where the
    /// file dialogs opened instead of what the project asked for.
    pub folder: Option<PathBuf>,
    pub log: Option<PathBuf>,
    /// Which catalogs seeded `sasuser`, so the page can answer "whose settings
    /// did this launch get". `None` means a clean environment.
    pub profile: Option<ProfileSeedView>,
}

/// The preference layers a launch actually seeded, not the ones it asked for.
#[derive(Clone, Copy, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProfileSeedView {
    pub files: usize,
    pub layers: Layers,
}

/// One `ERROR:`/`WARNING:` line from a session log, its continuation lines
/// already folded in.
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LogEntryView {
    /// 1-based line number of the marker line, so the user can find it again.
    pub line: u32,
    pub severity: &'static str,
    pub text: String,
}

/// What a session card shows once its log is asked for. Counts and entries
/// come from one pass; `truncated` means the counts are a floor, not a total.
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionLogView {
    /// `ok`, `missing` or `unreadable` — a log that was never written and one
    /// that cannot be read are different answers, and neither is zero rows.
    pub state: &'static str,
    pub errors: u32,
    pub warnings: u32,
    pub entries: Vec<LogEntryView>,
    pub truncated: bool,
    pub scanned_bytes: u64,
}

impl From<&diagnostics::LogReport> for SessionLogView {
    fn from(report: &diagnostics::LogReport) -> Self {
        use diagnostics::{LogState, Severity};

        let state = match report.state {
            LogState::Ok => "ok",
            LogState::Missing => "missing",
            LogState::Unreadable => "unreadable",
        };
        let entries = report
            .entries
            .iter()
            .map(|entry| LogEntryView {
                line: entry.line,
                severity: match entry.severity {
                    Severity::Error => "error",
                    Severity::Warning => "warning",
                },
                text: entry.text.clone(),
            })
            .collect();
        Self {
            state,
            errors: report.errors,
            warnings: report.warnings,
            entries,
            truncated: report.truncated,
            scanned_bytes: report.scanned_bytes,
        }
    }
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionView {
    pub id: Uuid,
    pub name: String,
    pub kind: &'static str,
    pub config_id: Option<Uuid>,
    /// The project this session belongs to; `None` for a settings session.
    pub project_id: Option<Uuid>,
    pub status: Status,
    pub exit_code: Option<u32>,
    pub started_at: i64,
    pub stage: Stage,
    pub argv: Vec<String>,
    pub chain: ChainView,
    pub sasuser_writable: bool,
    pub errors: u32,
    pub warnings: u32,
    /// Read-only preflight hints for this session's chain.
    pub hints: Vec<Issue>,
    /// Why the launch failed, when it never reached a process.
    pub failure: Option<FailureNote>,
}

/// One row of the shortcut block: its own switch, the chord it shows, and whether
/// the OS actually holds it right now.
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ShortcutView {
    pub id: ShortcutId,
    pub enabled: bool,
    /// The chord the field shows: the recorded one, or the default.
    pub accelerator: String,
    /// Whether the shown chord is the built-in default: the reset arrow has nothing to restore then.
    pub is_default: bool,
    pub registered: bool,
}

/// Disk usage of the stored session records, split into the parts the usage
/// card names. `exited_records` and `exited_bytes` feed the retention estimate.
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionStorageView {
    pub bytes: u64,
    pub log_bytes: u64,
    pub sasuser_bytes: u64,
    pub info_bytes: u64,
    pub exited_records: usize,
    pub exited_bytes: u64,
    pub earliest: Option<i64>,
    /// True while an older record could not be deleted and will be retried.
    pub prune_pending: bool,
}

/// What applying a retention limit would delete right now.
#[derive(Clone, Copy, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RetentionPreviewView {
    pub removed: usize,
    pub freed_bytes: u64,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct View {
    pub exe: Option<PathBuf>,
    pub default_config: Option<ConfigView>,
    pub default_error: Option<Issue>,
    pub scan_error: Option<Issue>,
    pub configs: Vec<ConfigView>,
    pub projects: Vec<ProjectView>,
    pub sessions: Vec<SessionView>,
    pub archived: Option<PathBuf>,
    pub language_preference: LanguagePreference,
    pub language: &'static str,
    pub system_language: String,
    pub theme_preference: ThemePreference,
    pub palette: Palette,
    pub zoom: Zoom,
    pub close_to_tray: bool,
    /// Every shortcut the app owns; each carries its own switch.
    pub shortcuts: Vec<ShortcutView>,
    /// This launcher's own version, shown under the app name.
    pub version: String,
    /// The commit this build came from, `-dirty` when the tree was modified.
    pub commit: String,
    pub start_minimized: bool,
    /// Registry truth for the login entry.
    pub autostart: bool,
    /// Whether a start asks the release manifest for an answer the about page can show.
    pub check_updates_on_start: bool,
    /// The newest build whose notes were acknowledged; empty until one is.
    pub last_seen_version: String,
    /// How many exited session records to keep; `None` is no count limit.
    pub keep_sessions: Option<u32>,
    /// Bytes of stored session records to keep; `None` is no storage limit.
    pub keep_session_bytes: Option<u64>,
    pub session_storage: SessionStorageView,
}

pub fn build_view(app: &App) -> View {
    let mut configs = Vec::new();
    for built_in in factory_configs(app) {
        configs.push(configuration::built_in_view(
            built_in,
            &app.store.settings.presets,
        ));
    }
    for config in app.store.configurations() {
        configs.push(user_view(app, config));
    }
    let (default_config, default_error) = default_row(app);
    let projects = app
        .store
        .projects()
        .iter()
        .map(|project| project_view(app, project))
        .collect();
    let sessions = app
        .sessions
        .cached()
        .iter()
        .map(|record| build_session_view(app, record))
        .collect();
    let language = app.store.settings.language.resolve(&app.system_language);
    let usage = app.sessions.storage_usage();
    View {
        exe: exe(app),
        default_config,
        default_error,
        scan_error: app.scan_error.clone(),
        configs,
        projects,
        sessions,
        archived: app.store.archived().map(Path::to_path_buf),
        language_preference: app.store.settings.language,
        language,
        system_language: app.system_language.clone(),
        theme_preference: app.store.settings.theme,
        palette: app.store.settings.palette,
        zoom: app.store.settings.zoom,
        close_to_tray: app.store.settings.close_to_tray,
        shortcuts: app.shortcuts(),
        version: env!("CARGO_PKG_VERSION").into(),
        commit: env!("SAS_LAUNCHER_COMMIT").into(),
        start_minimized: app.store.settings.start_minimized,
        autostart: app.autostart,
        check_updates_on_start: app.store.settings.check_updates_on_start,
        last_seen_version: app.store.settings.last_seen_version.clone(),
        keep_sessions: app.store.settings.keep_sessions,
        keep_session_bytes: app.store.settings.keep_session_bytes,
        session_storage: SessionStorageView {
            bytes: usage.bytes,
            log_bytes: usage.log_bytes,
            sasuser_bytes: usage.sasuser_bytes,
            info_bytes: usage.info_bytes,
            exited_records: usage.exited_records,
            exited_bytes: usage.exited_bytes,
            earliest: usage.earliest,
            prune_pending: app.prune_failed,
        },
    }
}

fn exe(app: &App) -> Option<PathBuf> {
    app.installation
        .as_ref()
        .map(|installation| installation.exe.clone())
        .or_else(|| app.store.settings.exe.clone())
}

fn factory_configs(app: &App) -> &[BuiltIn] {
    app.installation
        .as_ref()
        .map(|installation| installation.configs.as_slice())
        .unwrap_or(&[])
}

fn default_row(app: &App) -> (Option<ConfigView>, Option<Issue>) {
    let Some(installation) = app.installation.as_ref() else {
        return (None, app.scan_error.clone());
    };
    if let Some(error) = &installation.default_error {
        return (None, Some(error.clone()));
    }
    let Some(code) = installation.default.clone() else {
        return (None, Some(Issue::new("defaultConfigPointerMissing")));
    };
    let Some(built_in) = installation
        .configs
        .iter()
        .find(|config| config.code == code)
    else {
        return (None, Some(Issue::new("defaultConfigUnavailable")));
    };
    (
        Some(configuration::built_in_view(
            built_in,
            &app.store.settings.presets,
        )),
        None,
    )
}

fn is_regular_file(path: &Path) -> bool {
    std::fs::symlink_metadata(path).is_ok_and(|metadata| metadata.is_file())
}

fn project_view(app: &App, project: &Project) -> ProjectView {
    ProjectView {
        id: project.id,
        name: project.name.clone(),
        note: project.note.clone(),
        config: project.config.clone(),
        folder: project.folder.clone(),
        startup_file: project.startup_file.clone(),
        startup_exposes_path: project.startup_exposes_path,
        profile: project.profile.as_ref().map(|profile| ProjectProfileView {
            origin: profile.origin.clone(),
            layers: profile.layers,
            files: match profile.revision {
                Some(revision) => crate::profile::FILES
                    .iter()
                    .filter(|name| {
                        app.store
                            .project_profile_dir(project.id, revision)
                            .join(name)
                            .is_file()
                    })
                    .count(),
                None => 0,
            },
            // Catalogs the declared layers need but the snapshot cannot seed.
            missing: match profile.revision {
                Some(revision) => crate::profile::unseeded_files(
                    &app.store.project_profile_dir(project.id, revision),
                    profile.layers,
                )
                .len(),
                None => 0,
            },
        }),
    }
}

fn user_view(app: &App, config: &UserConfig) -> ConfigView {
    let thin = app.store.thin_cfg_path(config);
    let mut error = None;
    if !is_regular_file(&thin) {
        error = Some(Issue::new("configurationFileMissing"));
    } else if !is_regular_file(&config.factory) {
        error = Some(Issue::new("configurationBaseMissing"));
    }
    let preset = if error.is_some() {
        PresetStatus::Unverified
    } else {
        configuration::preset_status(
            &app.store.settings.presets,
            factory_configs(app),
            &config.encoding,
            &config.locale,
        )
    };
    ConfigView {
        reference: ConfigRef::User { id: config.id },
        name: config.name.clone(),
        encoding: Some(config.encoding.clone()),
        locale: Some(config.locale.clone()),
        ui_language: ui_language_of(app, &config.base, 0),
        preset,
        derived_from: Some(base_label(app, &config.base)),
        has_profile: config.profile_revision.is_some(),
        error,
    }
}

fn base_label(app: &App, base: &ConfigBase) -> String {
    let language = app.store.settings.language.resolve(&app.system_language);
    match base {
        ConfigBase::Default => configuration::default_base_label(language),
        ConfigBase::BuiltIn { code } => code.clone(),
        ConfigBase::User { id } => app
            .store
            .configuration(*id)
            .map(|config| config.name.clone())
            .unwrap_or_else(|| configuration::default_base_label(language)),
    }
}

fn ui_language_of(app: &App, base: &ConfigBase, depth: u8) -> Option<String> {
    if depth > 8 {
        return None;
    }
    match base {
        ConfigBase::Default => default_row(app).0.and_then(|row| row.ui_language),
        ConfigBase::BuiltIn { code } => factory_configs(app)
            .iter()
            .find(|config| config.code == *code)
            .and_then(|config| config.ui_language.clone()),
        ConfigBase::User { id } => app
            .store
            .configuration(*id)
            .and_then(|config| ui_language_of(app, &config.base, depth + 1)),
    }
}

pub fn build_session_view(app: &App, record: &Record) -> SessionView {
    let log = app.sessions.log_path(record.id);
    let log = is_regular_file(&log).then_some(log);
    let (errors, warnings) = match log.as_deref() {
        Some(path) => diagnostics::scan_log(path),
        None => (0, 0),
    };
    let (kind, config_id, project_id) = match record.purpose {
        Purpose::Project { id } => ("project", None, id),
        Purpose::Setup { config } => ("setup", Some(config), None),
    };
    let chain = ChainView {
        label: record.name.clone(),
        thin_cfg: record.thin_cfg.clone(),
        factory_cfg: (!record.factory_cfg.as_os_str().is_empty())
            .then(|| record.factory_cfg.clone()),
        encoding: record.encoding.clone(),
        locale: record.locale.clone(),
        sasuser: record.sasuser.clone(),
        folder: record.folder.clone(),
        log,
        profile: (!record.profile_files.is_empty()).then(|| ProfileSeedView {
            files: record.profile_files.len(),
            layers: crate::profile::layers_of(&record.profile_files),
        }),
    };
    let mut hints = diagnostics::self_check(&chain);
    if let Some(folder) = &record.folder_unavailable {
        hints.push(Issue::with_detail(
            "folderUnavailable",
            folder.display().to_string(),
        ));
    }
    SessionView {
        id: record.id,
        name: record.name.clone(),
        kind,
        config_id,
        project_id,
        status: record.status,
        exit_code: record.exit_code,
        started_at: record.started_at,
        stage: record.stage,
        argv: record.argv.clone(),
        chain,
        sasuser_writable: record.sasuser_writable,
        errors,
        warnings,
        hints,
        failure: record.failure.clone(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::session::Sessions;
    use crate::store::Store;

    #[test]
    fn session_hints_expose_preflight_problems() {
        let temp = tempfile::tempdir().unwrap();
        let store = Store::open(temp.path().join("data")).unwrap();
        let sessions = Sessions::new(store.sessions_dir());
        let app = App {
            store,
            sessions,
            installation: None,
            scan_error: None,
            system_language: "en".into(),
            autostart: false,
            hotkey_status: "registered",
            prune_failed: false,
        };
        let sasuser = temp.path().join("sasuser-file");
        std::fs::write(&sasuser, b"not a directory").unwrap();
        let record = Record {
            id: Uuid::new_v4(),
            name: "p".into(),
            title: "p".into(),
            purpose: Purpose::Project { id: None },
            stage: Stage::Spawn,
            status: Status::Exited,
            exit_code: Some(1),
            started_at: 0,
            argv: vec!["sas.exe".into()],
            sasuser,
            sasuser_writable: false,
            profile_files: Vec::new(),
            profile_layers: None,
            thin_cfg: None,
            factory_cfg: temp.path().join("missing-sasv9.cfg"),
            encoding: Some("utf-8".into()),
            locale: Some("zh_CN".into()),
            folder: None,
            folder_unavailable: None,
            failure: None,
        };

        let view = build_session_view(&app, &record);
        let codes: Vec<&str> = view.hints.iter().map(|issue| issue.code).collect();
        assert!(codes.contains(&"configUnavailable"), "{codes:?}");
        assert!(codes.contains(&"profileNotWritable"), "{codes:?}");
        let json = serde_json::to_value(&view).unwrap();
        assert_eq!(json["hints"].as_array().map(Vec::len), Some(2));
    }

    #[test]
    fn a_session_shows_the_folder_it_started_in_and_why_it_fell_back() {
        let temp = tempfile::tempdir().unwrap();
        let store = Store::open(temp.path().join("data")).unwrap();
        let sessions = Sessions::new(store.sessions_dir());
        let app = App {
            store,
            sessions,
            installation: None,
            scan_error: None,
            system_language: "en".into(),
            autostart: false,
            hotkey_status: "registered",
            prune_failed: false,
        };
        let project = temp.path().join("project");
        std::fs::create_dir(&project).unwrap();
        let record = Record {
            id: Uuid::new_v4(),
            name: "p".into(),
            title: "p".into(),
            purpose: Purpose::Project { id: None },
            stage: Stage::Started,
            status: Status::Running,
            exit_code: None,
            started_at: 0,
            argv: vec!["sas.exe".into()],
            sasuser: temp.path().join("sasuser"),
            sasuser_writable: true,
            profile_files: Vec::new(),
            profile_layers: None,
            thin_cfg: None,
            factory_cfg: temp.path().join("sasv9.cfg"),
            encoding: Some("utf-8".into()),
            locale: Some("zh_CN".into()),
            folder: Some(project.clone()),
            folder_unavailable: None,
            failure: None,
        };
        let view = build_session_view(&app, &record);
        let json = serde_json::to_value(&view).unwrap();
        assert_eq!(
            json["chain"]["folder"].as_str(),
            Some(project.to_string_lossy().as_ref())
        );
        assert!(
            !view
                .hints
                .iter()
                .any(|issue| issue.code == "folderUnavailable")
        );

        // The launch that could not use the folder says so, and stops claiming a
        // folder it never started in.
        let missing = temp.path().join("moved");
        let record = Record {
            folder: None,
            folder_unavailable: Some(missing.clone()),
            ..record
        };
        let view = build_session_view(&app, &record);
        assert!(
            view.hints
                .iter()
                .any(|issue| issue.code == "folderUnavailable")
        );
        assert!(view.chain.folder.is_none());
    }

    #[test]
    fn a_session_reports_the_preference_layers_it_was_seeded_with() {
        let temp = tempfile::tempdir().unwrap();
        let store = Store::open(temp.path().join("data")).unwrap();
        let sessions = Sessions::new(store.sessions_dir());
        let app = App {
            store,
            sessions,
            installation: None,
            scan_error: None,
            system_language: "en".into(),
            autostart: false,
            hotkey_status: "registered",
            prune_failed: false,
        };
        let record = Record {
            id: Uuid::new_v4(),
            name: "p".into(),
            title: "p".into(),
            purpose: Purpose::Project { id: None },
            stage: Stage::Started,
            status: Status::Exited,
            exit_code: None,
            started_at: 0,
            argv: Vec::new(),
            sasuser: temp.path().join("sasuser"),
            sasuser_writable: true,
            thin_cfg: None,
            factory_cfg: temp.path().join("sasv9.cfg"),
            encoding: Some("utf-8".into()),
            locale: Some("zh_CN".into()),
            folder: None,
            folder_unavailable: None,
            failure: None,
            profile_files: vec!["profile.sas7bcat".into(), "regstry.sas7bitm".into()],
            profile_layers: None,
        };

        let json = serde_json::to_value(build_session_view(&app, &record)).unwrap();
        assert_eq!(json["chain"]["profile"]["files"], 2);
        assert_eq!(json["chain"]["profile"]["layers"]["interface"], true);
        assert_eq!(json["chain"]["profile"]["layers"]["environment"], true);
        assert_eq!(json["chain"]["profile"]["layers"]["templates"], false);

        let mut bare = record.clone();
        bare.profile_files.clear();
        let json = serde_json::to_value(build_session_view(&app, &bare)).unwrap();
        assert_eq!(json["chain"]["profile"], serde_json::Value::Null);
    }

    #[test]
    fn empty_installation_yields_actionable_view() {
        let temp = tempfile::tempdir().unwrap();
        let store = Store::open(temp.path().join("data")).unwrap();
        let sessions = Sessions::new(store.sessions_dir());
        let app = App {
            store,
            sessions,
            installation: None,
            scan_error: Some(Issue::new("sasMissing")),
            system_language: "en".into(),
            autostart: false,
            hotkey_status: "registered",
            prune_failed: false,
        };

        let view = build_view(&app);

        assert_eq!(view.exe, None);
        assert!(view.configs.is_empty());
        assert!(view.projects.is_empty());
        assert!(view.sessions.is_empty());
        assert_eq!(
            view.scan_error.as_ref().map(|error| error.code),
            Some("sasMissing")
        );
        assert!(view.default_config.is_none());
        assert_eq!(view.keep_sessions, Some(20));
        assert_eq!(view.keep_session_bytes, Some(256 * 1024 * 1024));
        assert_eq!(view.session_storage.bytes, 0);
        assert_eq!(view.session_storage.earliest, None);
        assert!(!view.session_storage.prune_pending);
        let json = serde_json::to_value(&view).unwrap();
        assert_eq!(json["keepSessions"], 20);
        assert_eq!(json["keepSessionBytes"], 256 * 1024 * 1024);
        assert_eq!(json["sessionStorage"]["exitedRecords"], 0);
        assert_eq!(
            view.default_error.as_ref().map(|error| error.code),
            Some("sasMissing")
        );
        assert_eq!(view.language, "en");
        let json = serde_json::to_value(&view).unwrap();
        assert_eq!(json["exe"], serde_json::Value::Null);
        assert_eq!(json["scanError"]["code"], "sasMissing");
        assert_eq!(json["themePreference"], "system");
        assert_eq!(json["palette"], "teal");
        assert_eq!(json["zoom"], "100");
        assert_eq!(json["closeToTray"], true);
        assert_eq!(json["version"], env!("CARGO_PKG_VERSION"));
        assert_eq!(json["commit"], env!("SAS_LAUNCHER_COMMIT"));
        assert_eq!(json["startMinimized"], false);
        assert_eq!(json["autostart"], false);
        assert_eq!(json["checkUpdatesOnStart"], true);
        assert_eq!(json["lastSeenVersion"], "");
        assert_eq!(json["configs"], serde_json::Value::Array(Vec::new()));
    }
}
