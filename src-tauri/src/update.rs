//! In-app update downloads: what may come over the wire, where a download lands,
//! and the installer arguments used to replace the running app.

use std::cmp::Ordering;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering as AtomicOrdering};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tauri::{AppHandle, Emitter};

use crate::issue::Issue;

/// The only hosts a download may come from: GitHub's release pages and the CDN
/// its asset downloads redirect to.
const ALLOWED_HOSTS: [&str; 2] = ["github.com", "objects.githubusercontent.com"];

/// Passive NSIS run: keep the progress window, keep shortcuts and the autostart
/// entry, and relaunch the app once the installer finishes.
pub const INSTALLER_ARGS: [&str; 3] = ["/P", "/UPDATE", "/R"];

/// Whether the release asset URL is one this app is willing to fetch.
pub fn download_allowed(url: &str) -> bool {
    let Ok(parsed) = reqwest::Url::parse(url) else {
        return false;
    };
    if parsed.scheme() != "https" {
        return false;
    }
    match parsed.host_str() {
        Some(host) => {
            let host = host.to_ascii_lowercase();
            ALLOWED_HOSTS.contains(&host.as_str())
        }
        None => false,
    }
}

/// The file name an asset URL ends in, or nothing when it is not a plain name.
pub fn download_name(url: &str) -> Option<String> {
    let parsed = reqwest::Url::parse(url).ok()?;
    let name = parsed.path_segments()?.next_back()?;
    if name.is_empty() || name.len() > 128 || name.starts_with('.') || name.ends_with(['.', ' ']) {
        return None;
    }
    let plain = name
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_'));
    plain.then(|| name.to_string())
}

/// The hash `SHA256SUMS.txt` lists for one file, lowercased, when the file is there.
pub fn checksum_for(sums: &str, name: &str) -> Option<String> {
    for line in sums.lines() {
        let line = line.trim_start_matches('\u{feff}').trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        let mut parts = line.split_whitespace();
        let (Some(hash), Some(file)) = (parts.next(), parts.next()) else {
            continue;
        };
        let file = file.trim_start_matches('*');
        let hex = hash.len() == 64 && hash.chars().all(|c| c.is_ascii_hexdigit());
        if hex && file == name {
            return Some(hash.to_ascii_lowercase());
        }
    }
    None
}

/// The SHA-256 of a file, read in chunks so a large installer stays out of memory.
pub fn sha256_file(path: &Path) -> std::io::Result<String> {
    let mut file = std::fs::File::open(path)?;
    let mut hasher = Sha256::new();
    std::io::copy(&mut file, &mut hasher)?;
    Ok(format!("{:x}", hasher.finalize()))
}

/// The version part of a tag, when it is safe to use as one folder name.
pub fn safe_version(tag: &str) -> Option<&str> {
    let trimmed = tag.trim();
    let bare = trimmed.strip_prefix(['v', 'V']).unwrap_or(trimmed);
    // A trailing dot or space is dropped by Windows when the folder is created,
    // so the folder would no longer match the version and pruning would remove
    // the installer it had just written.
    if bare.is_empty() || bare.len() > 32 || bare.contains("..") || bare.ends_with(['.', ' ']) {
        return None;
    }
    let plain = bare
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_'));
    let named = bare.chars().any(|c| c.is_ascii_alphanumeric());
    (plain && named).then_some(bare)
}

/// Where every download lives: one folder per version under the app data folder.
pub fn updates_root(base: &Path) -> PathBuf {
    base.join("updates")
}

/// Removes the folders of versions other than the one just downloaded.
pub fn prune_other_versions(root: &Path, keep: &str) -> std::io::Result<()> {
    let Ok(entries) = std::fs::read_dir(root) else {
        return Ok(());
    };
    for entry in entries.flatten() {
        if entry.file_name().to_string_lossy() == keep || !entry.path().is_dir() {
            continue;
        }
        std::fs::remove_dir_all(entry.path())?;
    }
    Ok(())
}

/// A package a previous run downloaded and left on disk, while the running app
/// is still older than it.
#[derive(Serialize)]
pub struct Downloaded {
    pub tag: String,
    pub version: String,
    pub total: u64,
}

/// The installer name the release workflow publishes for one version.
fn setup_name(version: &str) -> String {
    format!("SAS-Launcher-{version}-x64-Setup.exe")
}

/// The newest installer already on disk, so a restart does not lose the update.
pub fn downloaded(base: &Path, current: &str) -> Option<Downloaded> {
    let entries = std::fs::read_dir(updates_root(base)).ok()?;
    let mut newest: Option<(String, u64)> = None;
    for entry in entries.flatten() {
        if !entry.path().is_dir() {
            continue;
        }
        let name = entry.file_name().to_string_lossy().into_owned();
        // The app writes the bare version as the folder name: a `v` prefix or a
        // name `safe_version` would shorten is not a folder it wrote.
        let Some(version) = safe_version(&name).filter(|version| *version == name.as_str()) else {
            continue;
        };
        if !is_newer(version, current) {
            continue;
        }
        if newest
            .as_ref()
            .is_some_and(|(newest, _)| !is_newer(version, newest))
        {
            continue;
        }
        let Ok(meta) = std::fs::metadata(entry.path().join(setup_name(version))) else {
            continue;
        };
        if meta.is_file() {
            newest = Some((version.to_owned(), meta.len()));
        }
    }
    newest.map(|(version, total)| Downloaded {
        tag: format!("v{version}"),
        version,
        total,
    })
}

/// Whether the package on disk is the one the release published. A mismatch
/// means the file is not the artifact the manifest names, so it is removed
/// rather than offered again; an unreadable expected hash is a caller bug and
/// leaves the package alone.
pub fn verify_downloaded(base: &Path, version: &str, expected: &str) -> bool {
    let Some(version) = safe_version(version) else {
        return false;
    };
    let hex = expected.len() == 64 && expected.chars().all(|c| c.is_ascii_hexdigit());
    if !hex {
        return false;
    }
    let folder = updates_root(base).join(version);
    let matched = sha256_file(&folder.join(setup_name(version)))
        .map(|actual| actual == expected.to_ascii_lowercase())
        .unwrap_or(false);
    if !matched {
        let _ = std::fs::remove_dir_all(&folder);
    }
    matched
}

/// Removes the package of one version; a version that could not name a folder
/// inside `updates/` removes nothing.
pub fn discard(base: &Path, version: &str) {
    let Some(version) = safe_version(version) else {
        return;
    };
    let _ = std::fs::remove_dir_all(updates_root(base).join(version));
}

/// The release's own manifest, beside the installer it describes.
pub fn manifest_url_for(version: &str) -> Option<String> {
    let version = safe_version(version)?;
    Some(format!("{RELEASE_DOWNLOAD_ROOT}/v{version}/latest.json"))
}

/// Reads one release's own manifest. A release that never published the asset
/// answers 404, which is not a network failure: it means no such release
/// exists, so the package that claimed this version can be thrown away.
pub fn fetch_manifest_for(version: &str) -> Result<Option<String>, Issue> {
    let Some(url) = manifest_url_for(version) else {
        return Err(Issue::new("updateHost"));
    };
    let response = metadata_client()?
        .get(url)
        .send()
        .map_err(|error| Issue::with_detail("updateMetadata", error))?;
    if response.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(None);
    }
    response
        .error_for_status()
        .and_then(reqwest::blocking::Response::text)
        .map(Some)
        .map_err(|error| Issue::with_detail("updateMetadata", error))
}

/// `v0.4.0-rc.2` splits into its numbers and its pre-release tail.
fn split_version(version: &str) -> (Vec<u64>, Option<&str>) {
    let trimmed = version.trim();
    let bare = trimmed.strip_prefix(['v', 'V']).unwrap_or(trimmed);
    let (core, pre) = match bare.split_once('-') {
        Some((core, pre)) => (core, Some(pre).filter(|pre| !pre.is_empty())),
        None => (bare, None),
    };
    let mut numbers: Vec<u64> = core
        .split('.')
        .map(|part| part.parse().unwrap_or(0))
        .collect();
    while numbers.len() < 3 {
        numbers.push(0);
    }
    (numbers, pre)
}

/// Orders two pre-release tails segment by segment, numeric parts as numbers.
fn compare_pre(left: &str, right: &str) -> Ordering {
    let left: Vec<&str> = left.split('.').collect();
    let right: Vec<&str> = right.split('.').collect();
    for index in 0..left.len().max(right.len()) {
        let (Some(a), Some(b)) = (left.get(index), right.get(index)) else {
            return left.len().cmp(&right.len());
        };
        let order = match (a.parse::<u64>(), b.parse::<u64>()) {
            (Ok(a), Ok(b)) => a.cmp(&b),
            _ => a.cmp(b),
        };
        if order != Ordering::Equal {
            return order;
        }
    }
    Ordering::Equal
}

/// The same ordering the about page uses, so both ends agree on "newer".
pub fn compare_versions(left: &str, right: &str) -> Ordering {
    let (left_numbers, left_pre) = split_version(left);
    let (right_numbers, right_pre) = split_version(right);
    for index in 0..3 {
        let order = left_numbers[index].cmp(&right_numbers[index]);
        if order != Ordering::Equal {
            return order;
        }
    }
    match (left_pre, right_pre) {
        (None, None) => Ordering::Equal,
        (None, Some(_)) => Ordering::Greater,
        (Some(_), None) => Ordering::Less,
        (Some(left), Some(right)) => compare_pre(left, right),
    }
}

/// Whether `candidate` is a release newer than the one running.
pub fn is_newer(candidate: &str, current: &str) -> bool {
    compare_versions(candidate, current).is_gt()
}

/// The asset the release workflow publishes; a URL that does not end in it is
/// not an installer, whatever the release page says.
const SETUP_SUFFIX: &str = "-Setup.exe";

/// What the download thread reports back; the about page renders these three.
#[derive(Clone, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum Progress {
    Downloading {
        tag: String,
        version: String,
        done: u64,
        total: u64,
    },
    Ready {
        tag: String,
        version: String,
        total: u64,
        sha256: String,
    },
    Failed {
        code: &'static str,
        #[serde(skip_serializing_if = "Option::is_none")]
        detail: Option<String>,
    },
    /// Nothing is running: sent once a cancel has really stopped the thread, so
    /// a chunk that was already on its way cannot leave the row downloading.
    Idle,
}

/// The event name the about page subscribes to.
pub const EVENT: &str = "update-state";

/// Where the release workflow publishes the manifest every check reads. The URL
/// is pinned here rather than taken from the page: the webview may ask for this
/// one file and nothing else, so a compromised renderer cannot borrow the
/// command to reach another host.
pub const MANIFEST_URL: &str =
    "https://github.com/wtwang1998/sas-launcher/releases/latest/download/latest.json";

/// Where each tag publishes its own manifest, beside the installer it describes.
const RELEASE_DOWNLOAD_ROOT: &str = "https://github.com/wtwang1998/sas-launcher/releases/download";

/// The small client both manifest reads share: a connect timeout for a dead
/// host and a generous cap for a small JSON over a slow link, not an installer.
fn metadata_client() -> Result<reqwest::blocking::Client, Issue> {
    reqwest::blocking::Client::builder()
        .connect_timeout(Duration::from_secs(15))
        .timeout(Duration::from_secs(30))
        .build()
        .map_err(|error| Issue::with_detail("updateMetadata", error))
}

/// Reads the static manifest. This is a release asset on the download host, not
/// an `api.github.com` request, so a check costs nothing against the REST quota
/// that sixty requests an hour share between every unauthenticated user of one
/// address.
pub fn fetch_manifest() -> Result<String, Issue> {
    metadata_client()?
        .get(MANIFEST_URL)
        .send()
        .and_then(reqwest::blocking::Response::error_for_status)
        .and_then(reqwest::blocking::Response::text)
        .map_err(|error| Issue::with_detail("updateMetadata", error))
}

/// One download, already picked from the release assets by the about page.
pub struct Request {
    pub tag: String,
    pub version: String,
    pub url: String,
    pub size: u64,
    pub checksums_url: String,
}

/// What a finished download left on disk.
pub struct Ready {
    pub tag: String,
    pub version: String,
    pub path: PathBuf,
    pub total: u64,
    /// The hash the download thread verified the package with; what the about
    /// page hands back to the installer so it can check the file again.
    pub sha256: String,
}

/// Why a body could not be written: the socket failed, or the disk did. The two
/// are reported as different issues, so the socket case is not blamed on the disk.
pub enum SaveError {
    Read(std::io::Error),
    Write(std::io::Error),
}

impl SaveError {
    fn into_issue(self) -> Issue {
        match self {
            Self::Read(error) => Issue::with_detail("updateDownload", error),
            Self::Write(error) => Issue::with_detail("updateDisk", error),
        }
    }
}

/// Copies a body into `dest`, reporting the running total as it goes. A cancelled
/// download, or a body that stops short of its declared length, leaves no file.
pub fn save_body<R: Read>(
    reader: &mut R,
    dest: &Path,
    total: u64,
    cancelled: &AtomicBool,
    on_progress: &mut dyn FnMut(u64),
) -> Result<bool, SaveError> {
    let mut file = std::fs::File::create(dest).map_err(SaveError::Write)?;
    let mut buffer = vec![0u8; 64 * 1024];
    let mut done = 0u64;
    loop {
        if cancelled.load(AtomicOrdering::SeqCst) {
            drop(file);
            let _ = std::fs::remove_file(dest);
            return Ok(false);
        }
        let read = match reader.read(&mut buffer) {
            Ok(0) => break,
            Ok(read) => read,
            Err(error) => {
                drop(file);
                let _ = std::fs::remove_file(dest);
                return Err(SaveError::Read(error));
            }
        };
        if let Err(error) = file.write_all(&buffer[..read]) {
            drop(file);
            let _ = std::fs::remove_file(dest);
            return Err(SaveError::Write(error));
        }
        done += read as u64;
        on_progress(done);
    }
    if let Err(error) = file.flush() {
        drop(file);
        let _ = std::fs::remove_file(dest);
        return Err(SaveError::Write(error));
    }
    drop(file);
    if total > 0 && done != total {
        let _ = std::fs::remove_file(dest);
        return Err(SaveError::Read(std::io::Error::other(format!(
            "expected {total} bytes, received {done}"
        ))));
    }
    Ok(true)
}

/// Checks the hash of the part file and only then gives it the installer's name.
pub fn finish_download(part: &Path, dest: &Path, expected: &str) -> std::io::Result<bool> {
    let actual = sha256_file(part)?;
    if actual != expected.to_ascii_lowercase() {
        let _ = std::fs::remove_file(part);
        return Ok(false);
    }
    std::fs::rename(part, dest)?;
    Ok(true)
}

/// A download that reached the installer but never came back as a newer app.
#[derive(Serialize)]
pub struct PendingUpdate {
    pub version: String,
}

#[derive(Deserialize, Serialize)]
struct PendingFile {
    version: String,
    installer: String,
}

fn pending_marker(base: &Path) -> PathBuf {
    updates_root(base).join("pending.json")
}

/// Records the install that is about to start, so a failed one is reported later.
pub fn write_pending(base: &Path, version: &str, installer: &Path) -> std::io::Result<()> {
    let marker = pending_marker(base);
    if let Some(parent) = marker.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let file = PendingFile {
        version: version.to_owned(),
        installer: installer.to_string_lossy().into_owned(),
    };
    let bytes = serde_json::to_vec(&file).map_err(std::io::Error::other)?;
    std::fs::write(marker, bytes)
}

/// The install that never finished, while the running app is still older than it.
pub fn pending(base: &Path, current: &str) -> Option<PendingUpdate> {
    let text = std::fs::read_to_string(pending_marker(base)).ok()?;
    let file: PendingFile = serde_json::from_str(&text).ok()?;
    if !is_newer(&file.version, current) || !Path::new(&file.installer).is_file() {
        // The marker describes a package that can no longer become an update,
        // so the marker and the package it points at are both spent.
        let _ = std::fs::remove_file(pending_marker(base));
        let _ = std::fs::remove_dir_all(updates_root(base));
        return None;
    }
    Some(PendingUpdate {
        version: file.version,
    })
}

/// Forgets the interrupted install; the package stays, so the next attempt can
/// reuse it instead of downloading it again.
pub fn acknowledge(base: &Path) {
    let _ = std::fs::remove_file(pending_marker(base));
}

#[derive(Default)]
pub struct Downloads {
    cancelled: AtomicBool,
    busy: AtomicBool,
    ready: Mutex<Option<Ready>>,
}

impl Downloads {
    fn begin(&self) -> Result<(), Issue> {
        if self.busy.swap(true, AtomicOrdering::SeqCst) {
            return Err(Issue::new("updateBusy"));
        }
        self.cancelled.store(false, AtomicOrdering::SeqCst);
        Ok(())
    }

    /// Asks the running thread to stop; its next chunk check drops the part file.
    pub fn cancel(&self) {
        self.cancelled.store(true, AtomicOrdering::SeqCst);
    }

    pub fn is_busy(&self) -> bool {
        self.busy.load(AtomicOrdering::SeqCst)
    }

    pub fn is_cancelled(&self) -> bool {
        self.cancelled.load(AtomicOrdering::SeqCst)
    }
}

/// Holds the "a download is running" claim for as long as it lives.
struct Claim(Arc<Downloads>);

impl Drop for Claim {
    fn drop(&mut self) {
        self.0.busy.store(false, AtomicOrdering::SeqCst);
    }
}

/// Waits for the running download to let go, so a cancel can be followed by
/// another attempt at once; false when it is still running at the deadline.
pub fn settle(downloads: &Downloads, timeout: Duration) -> bool {
    let deadline = Instant::now() + timeout;
    while downloads.is_busy() {
        if Instant::now() >= deadline {
            return false;
        }
        thread::sleep(Duration::from_millis(20));
    }
    true
}

/// Starts one download on its own thread and reports it through [`EVENT`].
/// What a download is allowed to be: a github host, a plain version, and the
/// installer asset of the release — refused before any thread is started.
fn accept(request: &Request) -> Result<(String, String), Issue> {
    if !download_allowed(&request.url) || !download_allowed(&request.checksums_url) {
        return Err(Issue::new("updateHost"));
    }
    let Some(version) = safe_version(&request.version).map(str::to_owned) else {
        return Err(Issue::new("updateHost"));
    };
    let Some(name) = download_name(&request.url) else {
        return Err(Issue::new("updateHost"));
    };
    if !name.ends_with(SETUP_SUFFIX) {
        return Err(Issue::new("updateHost"));
    }
    Ok((version, name))
}

pub fn start(
    app: &AppHandle,
    downloads: &Arc<Downloads>,
    base: &Path,
    request: Request,
) -> Result<(), Issue> {
    let (version, name) = accept(&request)?;
    downloads.begin()?;
    let app = app.clone();
    let downloads = Arc::clone(downloads);
    let base = base.to_path_buf();
    thread::spawn(move || {
        // Whatever ends this thread — success, failure, even a panic — it lets go
        // of the claim, or the next download would be refused as busy forever.
        let _claim = Claim(Arc::clone(&downloads));
        match run(&app, &downloads, &base, &request, &version, &name) {
            Ok(ready) => {
                let payload = Progress::Ready {
                    tag: ready.tag.clone(),
                    version: ready.version.clone(),
                    total: ready.total,
                    sha256: ready.sha256.clone(),
                };
                if let Ok(mut slot) = downloads.ready.lock() {
                    *slot = Some(ready);
                }
                let _ = app.emit(EVENT, payload);
            }
            // A cancel is the page's own doing; it already went back to "available".
            Err(issue) if issue.code == "updateCancelled" => {}
            Err(issue) => {
                let _ = app.emit(
                    EVENT,
                    Progress::Failed {
                        code: issue.code,
                        detail: issue.detail,
                    },
                );
            }
        }
    });
    Ok(())
}

fn run(
    app: &AppHandle,
    downloads: &Downloads,
    base: &Path,
    request: &Request,
    version: &str,
    name: &str,
) -> Result<Ready, Issue> {
    let client = reqwest::blocking::Client::builder()
        .connect_timeout(Duration::from_secs(30))
        // Large installers take time; this bounds a stall, not a slow link.
        .timeout(Duration::from_secs(3_600))
        .build()
        .map_err(|error| Issue::with_detail("updateDownload", error))?;

    let sums = client
        .get(&request.checksums_url)
        .send()
        .and_then(reqwest::blocking::Response::error_for_status)
        .and_then(reqwest::blocking::Response::text)
        .map_err(|error| Issue::with_detail("updateDownload", error))?;
    let expected = checksum_for(&sums, name).ok_or_else(|| Issue::new("updateChecksum"))?;

    let folder = updates_root(base).join(version);
    std::fs::create_dir_all(&folder).map_err(|error| Issue::with_detail("updateDisk", error))?;
    let dest = folder.join(name);
    let part = dest.with_extension("part");

    let response = client
        .get(&request.url)
        .send()
        .and_then(reqwest::blocking::Response::error_for_status)
        .map_err(|error| Issue::with_detail("updateDownload", error))?;
    let total = response.content_length().unwrap_or(request.size);
    let mut body = response;

    let tag = request.tag.clone();
    let version_label = version.to_owned();
    // `None` until the first chunk: a machine up for less than a second cannot
    // subtract a second from its monotonic clock, and that must not panic.
    let mut last: Option<Instant> = None;
    let mut on_progress = |done: u64| {
        if done < total && last.is_some_and(|last| last.elapsed() < Duration::from_millis(100)) {
            return;
        }
        last = Some(Instant::now());
        let _ = app.emit(
            EVENT,
            Progress::Downloading {
                tag: tag.clone(),
                version: version_label.clone(),
                done,
                total,
            },
        );
    };

    let finished = match save_body(
        &mut body,
        &part,
        total,
        &downloads.cancelled,
        &mut on_progress,
    ) {
        Ok(finished) => finished,
        // A read that dies because the user pulled the plug is not a failure.
        Err(_) if downloads.is_cancelled() => return Err(Issue::new("updateCancelled")),
        Err(error) => return Err(error.into_issue()),
    };
    if !finished {
        return Err(Issue::new("updateCancelled"));
    }
    let matches = finish_download(&part, &dest, &expected)
        .map_err(|error| Issue::with_detail("updateDisk", error))?;
    if !matches {
        return Err(Issue::new("updateChecksum"));
    }
    // The installer is already in place by now; a folder that will not go away
    // is not worth failing an update that can be installed.
    let _ = prune_other_versions(&updates_root(base), version);

    Ok(Ready {
        tag: request.tag.clone(),
        version: version.to_owned(),
        path: dest,
        total,
        sha256: expected,
    })
}

/// The installer to run: the download this session took, or the one a previous
/// run left on disk, so a restart does not force a second download.
fn resolve_installer(ready: Option<&Ready>, base: &Path, current: &str) -> Result<Ready, Issue> {
    // Everything that can still fail is checked while the installer is kept, so
    // a failure leaves the button live instead of a hole where the update was.
    if let Some(ready) = ready {
        if !ready.path.is_file() || !is_newer(&ready.version, current) {
            return Err(Issue::new("updateInstall"));
        }
        return Ok(Ready {
            tag: ready.tag.clone(),
            version: ready.version.clone(),
            path: ready.path.clone(),
            total: ready.total,
            sha256: ready.sha256.clone(),
        });
    }
    let Some(found) = downloaded(base, current) else {
        return Err(Issue::new("updateInstall"));
    };
    Ok(Ready {
        tag: found.tag,
        version: found.version.clone(),
        path: updates_root(base)
            .join(&found.version)
            .join(setup_name(&found.version)),
        total: found.total,
        // A package a previous run left has no session hash; the about page
        // carries the verified hash it fetched and install compares against it.
        sha256: String::new(),
    })
}

/// Starts the installer for the download that is ready, then leaves the way clear
/// for it: the app exits, and the installer's `/R` brings the new one back.
pub fn install(
    downloads: &Downloads,
    base: &Path,
    current: &str,
    expected: &str,
    before_exit: impl FnOnce(),
) -> Result<(), Issue> {
    let mut slot = downloads
        .ready
        .lock()
        .map_err(|_| Issue::new("updateInstall"))?;
    let ready = resolve_installer(slot.as_ref(), base, current)?;
    let hex = expected.len() == 64 && expected.chars().all(|c| c.is_ascii_hexdigit());
    if !hex {
        return Err(Issue::new("updateInstall"));
    }
    let actual =
        sha256_file(&ready.path).map_err(|error| Issue::with_detail("updateInstall", error))?;
    if actual != expected.to_ascii_lowercase() {
        // The file is no longer the artifact the page verified: the package is
        // spent, and a retry has to start from a fresh download.
        *slot = None;
        drop(slot);
        let _ = std::fs::remove_dir_all(updates_root(base).join(&ready.version));
        return Err(Issue::new("updateChecksum"));
    }
    std::process::Command::new(&ready.path)
        .args(INSTALLER_ARGS)
        .spawn()
        .map_err(|error| Issue::with_detail("updateInstall", error))?;
    // The marker says an install started. Writing it before the process exists
    // would turn a failed start into "the last update did not finish", whose
    // cleanup deletes the very installer this button still needs.
    let _ = write_pending(base, &ready.version, &ready.path);
    // Nothing may start a second installer while this one runs.
    *slot = None;
    drop(slot);
    // The process leaves without unwinding, so the caller takes down whatever
    // only exists while the app lives — now that the installer is really up.
    before_exit();
    // Give the installer its first moments before the app's files become free.
    thread::sleep(Duration::from_millis(150));
    std::process::exit(0);
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::{Path, PathBuf};

    #[test]
    fn only_github_https_urls_are_downloaded() {
        assert!(download_allowed(
            "https://github.com/wtwang1998/sas-launcher/releases/download/v0.4.0/a.exe"
        ));
        assert!(download_allowed(
            "https://objects.githubusercontent.com/github-production-release-asset/x?a=1"
        ));
        assert!(!download_allowed(
            "http://github.com/wtwang1998/sas-launcher/releases/download/v0.4.0/a.exe"
        ));
        assert!(!download_allowed("https://raw.githubusercontent.com/a"));
        assert!(!download_allowed("https://evil.example.com/a.exe"));
        assert!(!download_allowed(
            "https://github.com.evil.example.com/a.exe"
        ));
        assert!(!download_allowed("file:///C:/a.exe"));
        assert!(!download_allowed("not a url"));
        assert!(!download_allowed(""));
    }

    #[test]
    fn the_manifest_is_one_pinned_asset_of_this_repository() {
        assert!(MANIFEST_URL.starts_with("https://github.com/wtwang1998/sas-launcher/"));
        assert!(MANIFEST_URL.ends_with("/releases/latest/download/latest.json"));
    }

    #[test]
    fn the_download_keeps_the_asset_name_and_nothing_else() {
        let name = download_name(
            "https://github.com/o/r/releases/download/v0.4.0/SAS-Launcher-0.4.0-x64-Setup.exe",
        );
        assert_eq!(name.as_deref(), Some("SAS-Launcher-0.4.0-x64-Setup.exe"));
        // A trailing slash has no file to name.
        assert_eq!(
            download_name("https://github.com/o/r/releases/download/v0.4.0/"),
            None
        );
        // Only the last segment becomes a file name; an encoded parent never does.
        assert_eq!(
            download_name("https://github.com/o/%2e%2e/a.exe").as_deref(),
            Some("a.exe")
        );
        assert_eq!(download_name("https://github.com/o/%2e%2e"), None);
        assert_eq!(download_name("https://github.com/o/.hidden"), None);
        assert_eq!(
            download_name(&format!("https://github.com/o/{}", "a".repeat(129))),
            None
        );
    }

    #[test]
    fn a_checksum_line_names_its_file() {
        let setup = "d".repeat(64);
        let notes = "e".repeat(64);
        let sums = format!(
            "\u{feff}# generated by the release workflow\n\n{setup}  SAS-Launcher-0.4.0-x64-Setup.exe\n{notes} *notes.md\n{}  short line\n",
            "1234"
        );

        assert_eq!(
            checksum_for(&sums, "SAS-Launcher-0.4.0-x64-Setup.exe"),
            Some(setup)
        );
        assert_eq!(checksum_for(&sums, "notes.md"), Some(notes));
        assert_eq!(checksum_for(&sums, "missing.exe"), None);
        assert_eq!(checksum_for("", "missing.exe"), None);

        let upper = format!("{}  UP.EXE", "AB".repeat(32));
        assert_eq!(checksum_for(&upper, "UP.EXE"), Some("ab".repeat(32)));
    }

    #[test]
    fn a_file_hash_matches_sha256sum() {
        let temp = tempfile::tempdir().unwrap();
        let file = temp.path().join("a.bin");
        std::fs::write(&file, b"abc").unwrap();

        assert_eq!(
            sha256_file(&file).unwrap(),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
        assert!(sha256_file(&temp.path().join("missing.bin")).is_err());
    }

    #[test]
    fn the_installer_runs_passively_and_relaunches() {
        // /P keeps the progress window, /UPDATE keeps shortcuts and autostart, /R relaunches.
        assert_eq!(INSTALLER_ARGS, ["/P", "/UPDATE", "/R"]);
        // A silent run would hide the progress window, and /D= would skip the restored folder.
        assert!(!INSTALLER_ARGS.iter().any(|arg| arg.starts_with("/S")));
        assert!(!INSTALLER_ARGS.iter().any(|arg| arg.starts_with("/D=")));
    }

    #[test]
    fn a_version_cannot_escape_the_updates_folder() {
        assert_eq!(safe_version("v0.4.0"), Some("0.4.0"));
        assert_eq!(safe_version("V1.0.0-rc.1"), Some("1.0.0-rc.1"));
        assert_eq!(safe_version("0.4.0"), Some("0.4.0"));
        assert_eq!(safe_version("  v0.4.0  "), Some("0.4.0"));

        for bad in [
            "", "  ", ".", "..", "0.4.0/..", "0.4.0\\x", "0.4.0:x", "0.4.0|x", "0.4.0*",
        ] {
            assert_eq!(safe_version(bad), None, "{bad:?}");
        }
        assert_eq!(safe_version(&"9".repeat(33)), None);
    }

    /// contract: One spec, two runtimes. The about page and the install gate cannot
    /// share code, so they share `shared/version-order.json` and this test fails first
    /// if either side drifts.
    #[test]
    fn the_shared_version_order_holds_on_this_side_too() {
        let raw = include_str!("../../shared/version-order.json");
        let spec: serde_json::Value = serde_json::from_str(raw).expect("the spec is valid json");
        let cases = spec["cases"].as_array().expect("the spec lists cases");
        assert!(!cases.is_empty(), "the spec has cases");

        for case in cases {
            let left = case["left"].as_str().expect("left");
            let right = case["right"].as_str().expect("right");
            let expected = case["order"].as_i64().expect("order");
            let forward = match compare_versions(left, right) {
                Ordering::Less => -1,
                Ordering::Equal => 0,
                Ordering::Greater => 1,
            };
            assert_eq!(forward, expected, "{left} vs {right}");
            let backward = match compare_versions(right, left) {
                Ordering::Less => -1,
                Ordering::Equal => 0,
                Ordering::Greater => 1,
            };
            assert_eq!(backward, -expected, "{right} vs {left}");
        }

        // The one question the vectors cannot express: whatever order means here, a
        // candidate must only be spent when it is strictly newer.
        assert!(is_newer("0.4.0", "0.4.0-rc.1"));
        assert!(!is_newer("0.4.0", "0.4.0"));
    }

    #[test]
    fn downloads_live_under_the_app_data_folder() {
        let base = Path::new(r"C:\Users\me\AppData\Local\com.saslauncher.desktop");
        assert_eq!(updates_root(base), PathBuf::from(base).join("updates"));
    }

    #[test]
    fn only_the_downloaded_version_survives_pruning() {
        let temp = tempfile::tempdir().unwrap();
        for version in ["0.3.0", "0.4.0"] {
            std::fs::create_dir(temp.path().join(version)).unwrap();
        }
        std::fs::write(temp.path().join("notes.txt"), b"keep me").unwrap();

        prune_other_versions(temp.path(), "0.4.0").unwrap();

        assert!(temp.path().join("0.4.0").is_dir());
        assert!(!temp.path().join("0.3.0").exists());
        assert!(temp.path().join("notes.txt").is_file());
    }

    /// A reader that hands out one small piece per call, like a slow socket does.
    struct Pieces<'a> {
        parts: &'a [&'a [u8]],
        index: usize,
    }

    impl Read for Pieces<'_> {
        fn read(&mut self, buffer: &mut [u8]) -> std::io::Result<usize> {
            let Some(part) = self.parts.get(self.index) else {
                return Ok(0);
            };
            self.index += 1;
            let length = part.len().min(buffer.len());
            buffer[..length].copy_from_slice(&part[..length]);
            Ok(length)
        }
    }

    #[test]
    fn a_download_reports_its_progress_and_keeps_a_part_file() {
        let temp = tempfile::tempdir().unwrap();
        let part = temp.path().join("a.exe.part");
        let mut reader = Pieces {
            parts: &[b"abcd", b"efghi", b"j"],
            index: 0,
        };
        let mut seen = Vec::new();
        let cancelled = AtomicBool::new(false);

        let finished = save_body(&mut reader, &part, 10, &cancelled, &mut |done| {
            seen.push(done)
        })
        .unwrap_or_else(|_| panic!("a readable body should write"));

        assert!(finished);
        assert_eq!(seen, [4, 9, 10]);
        assert_eq!(std::fs::read(&part).unwrap(), b"abcdefghij");
    }

    #[test]
    fn a_cancelled_download_leaves_nothing_behind() {
        let temp = tempfile::tempdir().unwrap();
        let part = temp.path().join("a.exe.part");
        let mut reader = Pieces {
            parts: &[b"abcd"],
            index: 0,
        };
        let cancelled = AtomicBool::new(true);

        let finished = save_body(&mut reader, &part, 4, &cancelled, &mut |_| {}).ok();

        assert_eq!(finished, Some(false));
        assert!(!part.exists());
    }

    #[test]
    fn a_body_that_stops_short_is_not_kept() {
        let temp = tempfile::tempdir().unwrap();
        let part = temp.path().join("a.exe.part");
        let mut reader = Pieces {
            parts: &[b"abc"],
            index: 0,
        };
        let cancelled = AtomicBool::new(false);

        let outcome = save_body(&mut reader, &part, 10, &cancelled, &mut |_| {});

        assert!(outcome.is_err());
        assert!(!part.exists());
    }

    #[test]
    fn only_a_matching_hash_becomes_the_installer() {
        let temp = tempfile::tempdir().unwrap();
        let part = temp.path().join("a.exe.part");
        let dest = temp.path().join("a.exe");
        std::fs::write(&part, b"abc").unwrap();
        let expected = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

        assert_eq!(finish_download(&part, &dest, expected).ok(), Some(true));
        assert!(dest.is_file());
        assert!(!part.exists());

        std::fs::write(&part, b"abc").unwrap();
        let wrong = "0".repeat(64);
        assert_eq!(finish_download(&part, &dest, &wrong).ok(), Some(false));
        assert!(!part.exists());
        assert_eq!(std::fs::read(&dest).unwrap(), b"abc");
    }

    #[test]
    fn a_pending_install_is_reported_once_and_then_cleared() {
        let temp = tempfile::tempdir().unwrap();
        let installer = temp
            .path()
            .join("updates")
            .join("0.4.0")
            .join("SAS-Launcher-0.4.0-x64-Setup.exe");
        std::fs::create_dir_all(installer.parent().unwrap()).unwrap();
        std::fs::write(&installer, b"setup").unwrap();
        write_pending(temp.path(), "0.4.0", &installer).unwrap();

        let pending_version = pending(temp.path(), "0.3.9").map(|pending| pending.version);
        assert_eq!(pending_version, Some("0.4.0".to_owned()));

        // Once the running app is that version the marker and the package are stale.
        assert!(pending(temp.path(), "0.4.0").is_none());
        assert!(!temp.path().join("updates").exists());
    }

    fn ready_for(version: &str, path: PathBuf, total: u64) -> Ready {
        Ready {
            tag: format!("v{version}"),
            version: version.to_owned(),
            path,
            total,
            sha256: ABC_HASH.to_owned(),
        }
    }

    #[test]
    fn an_installer_that_is_gone_is_not_spent() {
        let temp = tempfile::tempdir().unwrap();
        let downloads = Downloads::default();
        let gone = ready_for("9.9.9", temp.path().join("gone.exe"), 1);
        *downloads.ready.lock().unwrap() = Some(gone);

        let result = install(&downloads, temp.path(), "0.6.0", &"0".repeat(64), || {
            panic!("a failed install must not tear anything down")
        });

        assert_eq!(result.unwrap_err().code, "updateInstall");
        assert!(
            downloads.ready.lock().unwrap().is_some(),
            "an installer that is gone must stay retryable, not be taken"
        );
    }

    #[test]
    fn an_installer_that_is_not_newer_is_not_spent() {
        let temp = tempfile::tempdir().unwrap();
        let path = temp.path().join("SAS-Launcher-0.6.0-x64-Setup.exe");
        std::fs::write(&path, b"setup").unwrap();
        let downloads = Downloads::default();
        let same = ready_for("0.6.0", path, 5);
        *downloads.ready.lock().unwrap() = Some(same);

        let result = install(&downloads, temp.path(), "0.6.0", &"0".repeat(64), || {
            panic!("an install that does not start must not tear anything down")
        });

        assert_eq!(result.unwrap_err().code, "updateInstall");
        assert!(downloads.ready.lock().unwrap().is_some());
    }

    #[test]
    fn waiting_for_a_stopped_download_returns_at_once() {
        assert!(settle(&Downloads::default(), Duration::ZERO));
    }

    #[test]
    fn waiting_gives_up_rather_than_hanging() {
        let downloads = Downloads::default();
        downloads.begin().unwrap();
        assert!(!settle(&downloads, Duration::ZERO));
    }

    #[test]
    fn a_second_download_is_refused_while_one_runs() {
        let downloads = Downloads::default();
        downloads.begin().unwrap();
        assert_eq!(downloads.begin().unwrap_err().code, "updateBusy");
    }

    fn request_for(url: &str, version: &str) -> Request {
        Request {
            tag: format!("v{version}"),
            version: version.to_owned(),
            url: url.to_owned(),
            size: 1,
            checksums_url: "https://github.com/o/r/releases/download/v1/SHA256SUMS.txt".to_owned(),
        }
    }

    #[test]
    fn only_the_setup_asset_of_a_github_release_is_accepted() {
        let installer =
            "https://github.com/o/r/releases/download/v0.4.0/SAS-Launcher-0.4.0-x64-Setup.exe";
        assert_eq!(
            accept(&request_for(installer, "0.4.0")).ok(),
            Some((
                "0.4.0".to_owned(),
                "SAS-Launcher-0.4.0-x64-Setup.exe".to_owned()
            ))
        );

        let notes = "https://github.com/o/r/releases/download/v0.4.0/SAS-Launcher-0.4.0-x64.zip";
        assert_eq!(
            accept(&request_for(notes, "0.4.0")).unwrap_err().code,
            "updateHost"
        );
        let elsewhere = "https://example.com/SAS-Launcher-0.4.0-x64-Setup.exe";
        assert_eq!(
            accept(&request_for(elsewhere, "0.4.0")).unwrap_err().code,
            "updateHost"
        );
    }

    #[test]
    fn a_version_windows_would_shorten_is_refused() {
        // Windows drops the trailing dot when the folder is made, so the folder
        // would not match the version and pruning would delete the installer.
        assert_eq!(safe_version("v0.4.0."), None);
        assert_eq!(safe_version("0.4.0"), Some("0.4.0"));
    }

    #[test]
    fn an_installer_that_cannot_start_leaves_no_marker() {
        let temp = tempfile::tempdir().unwrap();
        let path = temp.path().join("SAS-Launcher-0.4.0-x64-Setup.exe");
        // Not an executable: the spawn fails the way a quarantined download does.
        std::fs::write(&path, b"not an installer").unwrap();
        let downloads = Downloads::default();
        let ready = ready_for("0.4.0", path.clone(), 5);
        *downloads.ready.lock().unwrap() = Some(ready);
        let expected = sha256_file(&path).unwrap();

        let result = install(&downloads, temp.path(), "0.3.0", &expected, || {
            panic!("a failed start must not tear anything down")
        });

        assert_eq!(result.unwrap_err().code, "updateInstall");
        assert!(!temp.path().join("updates").join("pending.json").exists());
        assert!(path.is_file(), "the installer must survive a failed start");
        assert!(downloads.ready.lock().unwrap().is_some());
    }

    #[test]
    fn a_package_whose_hash_changed_is_removed_before_the_installer_starts() {
        let temp = tempfile::tempdir().unwrap();
        let path = write_package(temp.path(), "0.4.0");
        let downloads = Downloads::default();
        *downloads.ready.lock().unwrap() = Some(ready_for("0.4.0", path.clone(), 5));

        let result = install(&downloads, temp.path(), "0.3.0", &"0".repeat(64), || {
            panic!("a mismatched package must not tear anything down")
        });

        assert_eq!(result.unwrap_err().code, "updateChecksum");
        assert!(!updates_root(temp.path()).join("0.4.0").exists());
        assert!(!temp.path().join("updates").join("pending.json").exists());
        assert!(
            downloads.ready.lock().unwrap().is_none(),
            "a package that failed its hash is spent"
        );
    }

    #[test]
    fn a_package_whose_hash_matches_still_reaches_the_installer() {
        let temp = tempfile::tempdir().unwrap();
        let path = write_package(temp.path(), "0.4.0");
        let expected = sha256_file(&path).unwrap();
        let downloads = Downloads::default();
        *downloads.ready.lock().unwrap() = Some(ready_for("0.4.0", path.clone(), 5));

        let result = install(&downloads, temp.path(), "0.3.0", &expected, || {
            panic!("a failed start must not tear anything down")
        });

        // The bytes are not an executable, so the hash gate lets the file through
        // and the spawn is what fails; the package stays for a retry.
        assert_eq!(result.unwrap_err().code, "updateInstall");
        assert!(path.is_file());
        assert!(!temp.path().join("updates").join("pending.json").exists());
        assert!(downloads.ready.lock().unwrap().is_some());
    }

    #[test]
    fn an_unreadable_expected_hash_is_a_caller_error_not_evidence() {
        let temp = tempfile::tempdir().unwrap();
        let path = write_package(temp.path(), "0.4.0");
        let downloads = Downloads::default();
        *downloads.ready.lock().unwrap() = Some(ready_for("0.4.0", path.clone(), 5));

        let result = install(&downloads, temp.path(), "0.3.0", "not-a-hash", || {
            panic!("an unreadable hash must not tear anything down")
        });

        assert_eq!(result.unwrap_err().code, "updateInstall");
        assert!(path.is_file());
        assert!(downloads.ready.lock().unwrap().is_some());
    }

    #[test]
    fn a_downloaded_package_can_be_discarded_by_version() {
        let temp = tempfile::tempdir().unwrap();
        write_package(temp.path(), "0.4.0");

        discard(temp.path(), "0.4.0");

        assert!(!updates_root(temp.path()).join("0.4.0").exists());
    }

    #[test]
    fn discarding_refuses_a_version_that_could_escape_the_folder() {
        let temp = tempfile::tempdir().unwrap();
        write_package(temp.path(), "0.4.0");

        discard(temp.path(), "../0.4.0");
        discard(temp.path(), "..");

        assert!(updates_root(temp.path()).join("0.4.0").is_dir());
    }

    #[test]
    fn each_release_carries_its_own_manifest_beside_the_installer() {
        assert_eq!(
            manifest_url_for("0.4.0").as_deref(),
            Some("https://github.com/wtwang1998/sas-launcher/releases/download/v0.4.0/latest.json")
        );
        assert_eq!(
            manifest_url_for("v0.4.0").as_deref(),
            Some("https://github.com/wtwang1998/sas-launcher/releases/download/v0.4.0/latest.json")
        );
        assert_eq!(manifest_url_for("0.4.0/.."), None);
    }

    #[test]
    fn a_ready_event_carries_the_hash_the_package_was_checked_with() {
        let payload = serde_json::to_value(Progress::Ready {
            tag: "v0.4.0".to_owned(),
            version: "0.4.0".to_owned(),
            total: 5,
            sha256: ABC_HASH.to_owned(),
        })
        .unwrap();

        assert_eq!(payload["kind"], "ready");
        assert_eq!(payload["sha256"], ABC_HASH);
    }

    #[test]
    fn waiting_returns_once_the_download_thread_lets_go() {
        let downloads = Arc::new(Downloads::default());
        downloads.begin().unwrap();
        let worker = Arc::clone(&downloads);
        let handle = std::thread::spawn(move || {
            std::thread::sleep(Duration::from_millis(30));
            worker.busy.store(false, AtomicOrdering::SeqCst);
        });

        assert!(settle(&downloads, Duration::from_secs(2)));
        handle.join().unwrap();
    }

    fn write_package(base: &Path, version: &str) -> PathBuf {
        let folder = updates_root(base).join(version);
        std::fs::create_dir_all(&folder).unwrap();
        let path = folder.join(format!("SAS-Launcher-{version}-x64-Setup.exe"));
        std::fs::write(&path, b"setup").unwrap();
        path
    }

    #[test]
    fn a_package_a_previous_run_downloaded_is_still_offered() {
        let temp = tempfile::tempdir().unwrap();
        write_package(temp.path(), "0.4.0");

        let found = downloaded(temp.path(), "0.3.9").unwrap();
        assert_eq!(found.tag, "v0.4.0");
        assert_eq!(found.version, "0.4.0");
        assert_eq!(found.total, 5);
        // Equal to or older than the running app is no longer an update.
        assert!(downloaded(temp.path(), "0.4.0").is_none());
        assert!(downloaded(temp.path(), "0.5.0").is_none());
    }

    #[test]
    fn the_newest_package_on_disk_wins() {
        let temp = tempfile::tempdir().unwrap();
        write_package(temp.path(), "0.4.0");
        write_package(temp.path(), "0.5.0");

        assert_eq!(downloaded(temp.path(), "0.3.9").unwrap().version, "0.5.0");
    }

    #[test]
    fn a_folder_without_the_published_installer_is_ignored() {
        let temp = tempfile::tempdir().unwrap();
        let folder = updates_root(temp.path()).join("0.4.0");
        std::fs::create_dir_all(&folder).unwrap();
        std::fs::write(
            folder.join("SAS-Launcher-0.4.0-x64-Setup.exe.part"),
            b"part",
        )
        .unwrap();
        std::fs::write(folder.join("notes.txt"), b"notes").unwrap();
        std::fs::write(updates_root(temp.path()).join("pending.json"), b"{}").unwrap();

        assert!(downloaded(temp.path(), "0.3.9").is_none());
        // The same folder is read once the installer is really there.
        write_package(temp.path(), "0.4.0");
        assert_eq!(downloaded(temp.path(), "0.3.9").unwrap().version, "0.4.0");
    }

    #[test]
    fn a_folder_the_app_would_not_have_written_is_ignored() {
        let temp = tempfile::tempdir().unwrap();
        // `safe_version` trims a leading `v`, so this folder would otherwise be
        // read as 0.4.0 although the app writes bare versions.
        write_package(temp.path(), "v0.4.0");
        // Characters `safe_version` refuses: no such folder can be a download.
        write_package(temp.path(), "0.4.0 x");

        assert!(downloaded(temp.path(), "0.3.9").is_none());
        write_package(temp.path(), "0.4.0");
        assert_eq!(downloaded(temp.path(), "0.3.9").unwrap().version, "0.4.0");
    }

    const ABC_HASH: &str = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

    #[test]
    fn a_matching_hash_keeps_the_installer() {
        let temp = tempfile::tempdir().unwrap();
        std::fs::write(write_package(temp.path(), "0.4.0"), b"abc").unwrap();

        assert!(verify_downloaded(temp.path(), "0.4.0", ABC_HASH));
        assert!(updates_root(temp.path()).join("0.4.0").is_dir());
    }

    #[test]
    fn a_package_that_does_not_match_its_published_hash_is_discarded() {
        let temp = tempfile::tempdir().unwrap();
        std::fs::write(write_package(temp.path(), "0.4.0"), b"abc").unwrap();

        assert!(!verify_downloaded(temp.path(), "0.4.0", &"0".repeat(64)));
        assert!(!updates_root(temp.path()).join("0.4.0").exists());
    }

    #[test]
    fn a_missing_package_cannot_be_verified() {
        let temp = tempfile::tempdir().unwrap();

        assert!(!verify_downloaded(temp.path(), "0.4.0", ABC_HASH));
        // A version that could escape the updates folder is refused the same way.
        assert!(!verify_downloaded(temp.path(), "0.4.0/..", ABC_HASH));
    }

    #[test]
    fn an_unreadable_expected_hash_does_not_discard_the_package() {
        let temp = tempfile::tempdir().unwrap();
        std::fs::write(write_package(temp.path(), "0.4.0"), b"abc").unwrap();

        // A malformed hash is a caller bug, not evidence against the package.
        assert!(!verify_downloaded(temp.path(), "0.4.0", "not-a-hash"));
        assert!(updates_root(temp.path()).join("0.4.0").is_dir());
    }

    #[test]
    fn a_package_a_previous_run_left_on_disk_can_be_resolved_again() {
        let temp = tempfile::tempdir().unwrap();
        let path = write_package(temp.path(), "0.4.0");

        let ready = resolve_installer(None, temp.path(), "0.3.0").unwrap();

        assert_eq!(ready.tag, "v0.4.0");
        assert_eq!(ready.version, "0.4.0");
        assert_eq!(ready.path, path);
        assert_eq!(ready.total, 5);
    }

    #[test]
    fn a_resolved_installer_must_still_be_an_update() {
        let temp = tempfile::tempdir().unwrap();
        write_package(temp.path(), "0.4.0");

        for current in ["0.4.0", "0.5.0"] {
            assert_eq!(
                resolve_installer(None, temp.path(), current)
                    .map(|_| ())
                    .unwrap_err()
                    .code,
                "updateInstall"
            );
        }
    }

    #[test]
    fn the_download_this_session_took_is_preferred_over_the_disk() {
        let temp = tempfile::tempdir().unwrap();
        write_package(temp.path(), "0.4.0");
        let session = temp.path().join("from-memory.exe");
        std::fs::write(&session, b"setup").unwrap();
        let ready = ready_for("0.4.0", session.clone(), 5);

        let resolved = resolve_installer(Some(&ready), temp.path(), "0.3.0").unwrap();

        assert_eq!(resolved.path, session);
    }

    #[test]
    fn an_interrupted_install_keeps_its_package_for_a_retry() {
        let temp = tempfile::tempdir().unwrap();
        let installer = write_package(temp.path(), "0.4.0");
        write_pending(temp.path(), "0.4.0", &installer).unwrap();

        assert_eq!(
            pending(temp.path(), "0.3.9").map(|update| update.version),
            Some("0.4.0".to_owned())
        );

        acknowledge(temp.path());

        // Forgetting the marker must not throw away the package a retry needs.
        assert!(!pending_marker(temp.path()).exists());
        assert!(installer.is_file());
        assert!(pending(temp.path(), "0.3.9").is_none());
    }
}
