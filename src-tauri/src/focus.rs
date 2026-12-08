//! Finds the top-level window a session owns and brings it back to the front.
//!
//! `pick_main_window` is the whole decision, pure and testable; the Win32 calls
//! around it only enumerate candidates and perform the activation the decision
//! asked for.

use crate::issue::Issue;
use crate::process::{ProcessIdentity, Status};
use windows_sys::Win32::Foundation::{HWND, LPARAM, RECT};
use windows_sys::Win32::UI::WindowsAndMessaging::{
    EnumWindows, FLASHW_ALL, FLASHW_TIMERNOFG, FLASHWINFO, FlashWindowEx, GW_OWNER,
    GetForegroundWindow, GetWindow, GetWindowRect, GetWindowTextLengthW, GetWindowTextW,
    GetWindowThreadProcessId, IsIconic, IsWindowVisible, SW_RESTORE, SW_SHOW, SetForegroundWindow,
    ShowWindow,
};

/// One top-level window owned by the session's process, reduced to the facts the
/// choice needs. `area` is computed by the caller so the choice stays pure.
#[derive(Clone, Debug)]
pub struct Candidate {
    pub handle: isize,
    pub visible: bool,
    pub owned: bool,
    pub title: String,
    pub area: u64,
}

/// The session's main window: visible, unowned, titled, and the largest of the
/// windows that qualify. Ties go to the smallest handle so two candidates with
/// the same size cannot make the answer depend on enumeration order.
pub fn pick_main_window(candidates: &[Candidate]) -> Option<isize> {
    candidates
        .iter()
        .filter(|candidate| {
            candidate.visible && !candidate.owned && !candidate.title.trim().is_empty()
        })
        .max_by(|left, right| {
            left.area
                .cmp(&right.area)
                .then(right.handle.cmp(&left.handle))
        })
        .map(|candidate| candidate.handle)
}

/// Restore a minimized window, show a hidden one, and ask the shell to bring it
/// forward. When the shell refuses (another program holds the foreground) the
/// window still comes back, so the flash tells the user it is ready behind.
pub fn focus(identity: ProcessIdentity) -> Result<(), Issue> {
    if !matches!(identity.status(), Status::Running) {
        return Err(Issue::new("windowGone"));
    }
    let candidates = window_candidates(identity.pid);
    let Some(handle) = pick_main_window(&candidates) else {
        return Err(Issue::new("noWindow"));
    };
    activate(handle)
}

fn activate(handle: isize) -> Result<(), Issue> {
    let window = handle as HWND;
    unsafe {
        if IsIconic(window) != 0 {
            restore(handle);
        } else if IsWindowVisible(window) == 0 {
            ShowWindow(window, SW_SHOW);
        }
        SetForegroundWindow(window);
        if GetForegroundWindow() == window {
            return Ok(());
        }
        // The window is back but another program kept the foreground. Flashing the
        // taskbar entry is the honest fallback: fighting for the foreground steals
        // the caret from whatever the user is typing into.
        let info = FLASHWINFO {
            cbSize: std::mem::size_of::<FLASHWINFO>() as u32,
            hwnd: window,
            dwFlags: FLASHW_ALL | FLASHW_TIMERNOFG,
            uCount: 3,
            dwTimeout: 0,
        };
        FlashWindowEx(&info);
    }
    Err(Issue::new("foregroundRefused"))
}

/// Bring a minimized window back. Separate from `activate` so a test can prove the
/// restore without ever asking for the foreground.
pub fn restore(handle: isize) {
    unsafe { ShowWindow(handle as HWND, SW_RESTORE) };
}

/// The minimized state of a window, as the integration test observes it.
///
/// # Safety
/// `handle` must be a window handle that is still alive.
#[cfg(test)]
pub unsafe fn is_iconic(handle: isize) -> bool {
    unsafe { IsIconic(handle as HWND) != 0 }
}

struct Collection {
    pid: u32,
    found: Vec<Candidate>,
}

fn window_candidates(pid: u32) -> Vec<Candidate> {
    let mut collection = Collection {
        pid,
        found: Vec::new(),
    };
    unsafe {
        EnumWindows(
            Some(collect_window),
            &mut collection as *mut Collection as LPARAM,
        );
    }
    collection.found
}

unsafe extern "system" fn collect_window(window: HWND, lparam: LPARAM) -> i32 {
    let collection = unsafe { &mut *(lparam as *mut Collection) };
    let mut owner = 0u32;
    unsafe {
        GetWindowThreadProcessId(window, &mut owner);
    }
    if owner != collection.pid {
        return 1;
    }
    let visible = unsafe { IsWindowVisible(window) != 0 };
    let owned = !unsafe { GetWindow(window, GW_OWNER) }.is_null();
    let length = unsafe { GetWindowTextLengthW(window) };
    let mut buffer = vec![0u16; length.max(0) as usize + 1];
    let written = unsafe { GetWindowTextW(window, buffer.as_mut_ptr(), buffer.len() as i32) };
    let title = String::from_utf16_lossy(&buffer[..written.max(0) as usize]);
    let mut rect = RECT::default();
    let area = if unsafe { GetWindowRect(window, &mut rect) } == 0 {
        0
    } else {
        let width = (i64::from(rect.right) - i64::from(rect.left)).max(0);
        let height = (i64::from(rect.bottom) - i64::from(rect.top)).max(0);
        (width * height) as u64
    };
    collection.found.push(Candidate {
        handle: window as isize,
        visible,
        owned,
        title,
        area,
    });
    1
}

#[cfg(test)]
mod tests {
    use super::*;

    fn candidate(handle: isize, visible: bool, owned: bool, title: &str, area: u64) -> Candidate {
        Candidate {
            handle,
            visible,
            owned,
            title: title.to_owned(),
            area,
        }
    }

    #[test]
    fn picks_the_largest_visible_unowned_window() {
        let candidates = [
            candidate(1, true, false, "项目一 · UTF-8", 640 * 480),
            candidate(2, true, true, "被拥有的大窗口", 1920 * 1080),
            candidate(3, false, false, "不可见的大窗口", 1920 * 1080),
            candidate(4, true, false, "项目二", 1280 * 1024),
        ];
        assert_eq!(pick_main_window(&candidates), Some(4));
    }

    #[test]
    fn skips_invisible_owned_and_untitled_windows() {
        assert_eq!(pick_main_window(&[]), None);
        assert_eq!(
            pick_main_window(&[
                candidate(1, false, false, "不可见", 100),
                candidate(2, true, true, "有 owner", 100),
                candidate(3, true, false, "   ", 100),
            ]),
            None
        );
        assert_eq!(
            pick_main_window(&[candidate(7, true, false, "唯一合格", 100)]),
            Some(7)
        );
    }

    #[test]
    fn the_window_title_does_not_decide_which_window_is_picked() {
        // Two sessions of the same project and encoding carry identical titles,
        // so the choice must come from each candidate's own flags, never the text.
        let same_title = "项目一 · UTF-8";
        let candidates = [
            candidate(21, true, false, same_title, 100),
            candidate(22, true, false, same_title, 200),
        ];
        assert_eq!(pick_main_window(&candidates), Some(22));
    }

    #[test]
    fn restoring_a_minimized_window_clears_the_iconic_state() {
        use std::io::{BufRead, BufReader};
        use std::os::windows::process::CommandExt;
        use std::process::{Command, Stdio};

        // A real window without a real SAS: WinForms, drawn off-screen so it never
        // flashes, minimized before its handle is printed.
        let script = concat!(
            "Add-Type -AssemblyName System.Windows.Forms;",
            "Add-Type 'using System;using System.Runtime.InteropServices;",
            "public static class W{[DllImport(\"user32.dll\")]",
            "public static extern bool ShowWindow(IntPtr h,int c);}';",
            "$f=New-Object System.Windows.Forms.Form;",
            "$f.Text='saslauncher-focus-test';$f.StartPosition='Manual';",
            "$f.Location=New-Object System.Drawing.Point(-8000,-8000);",
            "$f.Size=New-Object System.Drawing.Size(320,200);",
            "$f.ShowInTaskbar=$false;$f.Show();",
            "[System.Windows.Forms.Application]::DoEvents();",
            "[void][W]::ShowWindow($f.Handle,6);",
            "Write-Output $f.Handle.ToInt64();",
            "Start-Sleep -Seconds 60"
        );
        let mut child = Command::new("powershell.exe")
            .args([
                "-NoProfile",
                "-NonInteractive",
                "-ExecutionPolicy",
                "Bypass",
                "-Command",
                script,
            ])
            .stdout(Stdio::piped())
            .creation_flags(0x0800_0000)
            .spawn()
            .unwrap();
        let mut line = String::new();
        let read = BufReader::new(child.stdout.take().unwrap()).read_line(&mut line);
        let handle = if read.is_ok_and(|bytes| bytes > 0) {
            line.trim().parse::<i64>().ok()
        } else {
            None
        };
        // A machine without an interactive desktop (CI session 0) cannot show a
        // window at all; say so instead of failing for the wrong reason.
        let Some(handle) = handle else {
            let _ = child.kill();
            let _ = child.wait();
            eprintln!("skipping: no interactive desktop, the probe window never appeared");
            return;
        };
        let handle = handle as isize;
        let iconic_before = unsafe { is_iconic(handle) };
        restore(handle);
        let iconic_after = unsafe { is_iconic(handle) };
        let _ = child.kill();
        let _ = child.wait();
        assert!(iconic_before, "the probe window should start minimized");
        assert!(!iconic_after, "restore should clear the minimized state");
    }

    #[test]
    fn a_process_that_already_exited_reports_window_gone() {
        use std::os::windows::process::CommandExt;
        use std::process::Command;

        let mut child = Command::new("powershell.exe")
            .args([
                "-NoProfile",
                "-NonInteractive",
                "-Command",
                "Start-Sleep -Seconds 30",
            ])
            .creation_flags(0x0800_0000)
            .spawn()
            .unwrap();
        let identity = ProcessIdentity::from_child(&child).unwrap();
        child.kill().unwrap();
        child.wait().unwrap();
        let error = focus(identity).unwrap_err();
        assert_eq!(error.code, "windowGone");
    }
}
