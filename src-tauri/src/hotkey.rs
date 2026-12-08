use std::sync::mpsc;
use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
    MOD_ALT, MOD_CONTROL, MOD_SHIFT, RegisterHotKey, VK_0, VK_A, VK_ESCAPE, VK_F1, VK_RETURN,
    VK_SPACE, VK_TAB,
};
use windows_sys::Win32::UI::WindowsAndMessaging::{
    DispatchMessageW, GetMessageW, MSG, PostThreadMessageW, TranslateMessage, WM_HOTKEY, WM_QUIT,
};

/// A registered combination: Windows modifiers plus one virtual key.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Chord {
    pub modifiers: u32,
    pub key: u32,
}

fn modifier(name: &str) -> Option<u32> {
    match name {
        "ctrl" | "control" => Some(MOD_CONTROL),
        "alt" => Some(MOD_ALT),
        "shift" => Some(MOD_SHIFT),
        // `win` is absent on purpose: the Windows key belongs to the shell.
        _ => None,
    }
}

fn virtual_key(name: &str) -> Option<u32> {
    if let Some(rest) = name.strip_prefix('f') {
        let number: u32 = rest.parse().ok()?;
        return (1..=24)
            .contains(&number)
            .then(|| u32::from(VK_F1) + (number - 1));
    }
    let bytes = name.as_bytes();
    if bytes.len() != 1 {
        return None;
    }
    let byte = bytes[0];
    if byte.is_ascii_digit() {
        return Some(u32::from(VK_0) + u32::from(byte - b'0'));
    }
    if byte.is_ascii_lowercase() {
        return Some(u32::from(VK_A) + u32::from(byte - b'a'));
    }
    None
}

/// Parse an accelerator such as `Ctrl+Alt+S`.
///
/// The refusals are the point: no modifier (a bare key would swallow ordinary
/// typing), modifiers only, the keys the panel already uses (Escape, Enter, Tab,
/// Space), the Windows key, and anything outside letters, digits and F1-F24.
pub fn parse(accelerator: &str) -> Option<Chord> {
    let mut modifiers = 0;
    let mut key: Option<u32> = None;
    for part in accelerator.split('+') {
        let name = part.trim().to_lowercase();
        if name.is_empty() {
            return None;
        }
        if let Some(bits) = modifier(&name) {
            if key.is_some() {
                return None;
            }
            modifiers |= bits;
            continue;
        }
        if key.is_some() {
            return None;
        }
        key = Some(virtual_key(&name)?);
    }
    let key = key?;
    if modifiers == 0 {
        return None;
    }
    let reserved = [VK_ESCAPE, VK_RETURN, VK_TAB, VK_SPACE]
        .iter()
        .any(|reserved| u32::from(*reserved) == key);
    (!reserved).then_some(Chord { modifiers, key })
}

const HOTKEY_ID: i32 = 1;

/// A hotkey owned by a thread of its own, because `RegisterHotKey` delivers
/// `WM_HOTKEY` to the thread that registered it — and the UI thread is busy.
pub struct Registration {
    thread: std::thread::JoinHandle<()>,
    thread_id: u32,
}

impl Registration {
    /// Release the hotkey. Called on the way out, because an OS-wide hotkey must
    /// not outlive the window that owns it.
    pub fn stop(self) {
        unsafe {
            PostThreadMessageW(self.thread_id, WM_QUIT, 0, 0);
        }
        let _ = self.thread.join();
    }
}

/// Register `chord` and run `on_press` on the owning thread every time it fires.
pub fn spawn(chord: Chord, on_press: impl Fn() + Send + 'static) -> Registration {
    let (ready_sender, ready) = mpsc::channel::<u32>();
    let thread = std::thread::spawn(move || {
        let thread_id = unsafe { windows_sys::Win32::System::Threading::GetCurrentThreadId() };
        let registered =
            unsafe { RegisterHotKey(std::ptr::null_mut(), HOTKEY_ID, chord.modifiers, chord.key) }
                != 0;
        let _ = ready_sender.send(thread_id);
        if !registered {
            return;
        }
        let mut message = MSG::default();
        loop {
            let result = unsafe { GetMessageW(&mut message, std::ptr::null_mut(), 0, 0) };
            if result <= 0 {
                break;
            }
            if message.message == WM_HOTKEY {
                on_press();
            } else {
                unsafe {
                    TranslateMessage(&message);
                    DispatchMessageW(&message);
                }
            }
        }
    });
    let thread_id = ready.recv().unwrap_or(0);
    Registration { thread, thread_id }
}

#[cfg(test)]
mod tests {
    use super::*;
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{VK_F5, VK_S};

    #[test]
    fn parses_the_default_accelerator() {
        assert_eq!(
            parse("Ctrl+Alt+S"),
            Some(Chord {
                modifiers: MOD_CONTROL | MOD_ALT,
                key: u32::from(VK_S),
            })
        );
    }

    #[test]
    fn ignores_order_and_case_in_the_accelerator() {
        assert_eq!(
            parse("shift+ctrl+f5"),
            Some(Chord {
                modifiers: MOD_CONTROL | MOD_SHIFT,
                key: u32::from(VK_F5),
            })
        );
    }

    #[test]
    fn refuses_what_windows_or_a_typing_finger_cannot_survive() {
        // No modifier: a bare key would swallow an ordinary keystroke.
        assert_eq!(parse("S"), None);
        // Modifiers alone: nothing to press after them.
        assert_eq!(parse("Ctrl+Alt"), None);
        // The keys the panel already owns must never become the registration.
        assert_eq!(parse("Ctrl+Alt+Esc"), None);
        assert_eq!(parse("Ctrl+Enter"), None);
        assert_eq!(parse("Ctrl+Tab"), None);
        assert_eq!(parse("Ctrl+Space"), None);
        // The Windows key belongs to the shell.
        assert_eq!(parse("Win+S"), None);
        // Out of range keys and empty input.
        assert_eq!(parse("Ctrl+F25"), None);
        assert_eq!(parse("Ctrl+"), None);
        assert_eq!(parse(""), None);
    }

    #[test]
    fn accepts_digits_and_all_twenty_four_function_keys() {
        assert!(parse("Ctrl+Alt+1").is_some());
        assert!(parse("Ctrl+Alt+F1").is_some());
        assert!(parse("Ctrl+Alt+F24").is_some());
        assert_eq!(
            parse("Ctrl+F1").map(|chord| chord.key),
            Some(u32::from(VK_F1))
        );
        assert_eq!(
            parse("Ctrl+0").map(|chord| chord.key),
            Some(u32::from(VK_0))
        );
    }
}
