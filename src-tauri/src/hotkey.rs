use std::sync::{Arc, Mutex, mpsc};
use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
    MOD_ALT, MOD_CONTROL, MOD_NOREPEAT, MOD_SHIFT, RegisterHotKey, UnregisterHotKey, VK_0, VK_A,
    VK_ESCAPE, VK_F1, VK_RETURN, VK_SPACE, VK_TAB,
};
use windows_sys::Win32::UI::WindowsAndMessaging::{
    DispatchMessageW, GetMessageW, MSG, PostThreadMessageW, TranslateMessage, WM_APP, WM_HOTKEY,
    WM_QUIT,
};

/// The chord the panel answers to until the settings page says otherwise.
pub const DEFAULT: &str = "Ctrl+Shift+S";

/// A registered combination: Windows modifiers plus one virtual key.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Chord {
    pub modifiers: u32,
    pub key: u32,
}

fn register_modifiers(chord: Chord) -> u32 {
    chord.modifiers | MOD_NOREPEAT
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
    // A bare `f` is the letter F, not a malformed F-key: only digits count here.
    if let Some(rest) = name.strip_prefix('f')
        && !rest.is_empty()
        && rest.chars().all(|digit| digit.is_ascii_digit())
    {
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

/// Parse an accelerator such as `Ctrl+Shift+S`.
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
const SWITCH: u32 = WM_APP + 1;

/// What the OS answered, or what is held after an answer.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum State {
    Registered,
    Taken,
    Released,
    Failed,
}

/// A hotkey owned by a thread of its own, because `RegisterHotKey` delivers
/// `WM_HOTKEY` to the thread that registered it — and the UI thread is busy.
pub struct Registration {
    thread: std::thread::JoinHandle<()>,
    thread_id: u32,
    wanted: Arc<Mutex<Option<Chord>>>,
    pending: Arc<Mutex<Option<mpsc::Sender<State>>>>,
    initial: State,
}

impl Registration {
    /// Ask the owner thread to hold `chord` instead, and wait for its answer.
    ///
    /// Answering matters: a chord another program owns must leave the previous
    /// one in place, so the caller cannot persist the request before it knows.
    pub fn set(&self, chord: Chord) -> State {
        self.ask(Some(chord))
    }

    /// Let the chord go without forgetting it: only the registration is dropped.
    pub fn suspend(&self) -> State {
        self.ask(None)
    }

    fn ask(&self, chord: Option<Chord>) -> State {
        let (sender, receiver) = mpsc::channel();
        *self
            .pending
            .lock()
            .unwrap_or_else(|error| error.into_inner()) = Some(sender);
        *self
            .wanted
            .lock()
            .unwrap_or_else(|error| error.into_inner()) = chord;
        unsafe {
            PostThreadMessageW(self.thread_id, SWITCH, 0, 0);
        }
        receiver
            .recv_timeout(std::time::Duration::from_secs(2))
            .unwrap_or(State::Failed)
    }

    /// The answer to the first attempt, which is how a caller learns its chord was
    /// already owned by someone else.
    pub fn initial(&self) -> State {
        self.initial
    }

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
    let (ready_sender, ready) = mpsc::channel::<(u32, State)>();
    let wanted = Arc::new(Mutex::new(Some(chord)));
    let pending: Arc<Mutex<Option<mpsc::Sender<State>>>> = Arc::new(Mutex::new(None));
    let wanted_for_thread = Arc::clone(&wanted);
    let pending_for_thread = Arc::clone(&pending);
    let thread = std::thread::spawn(move || {
        let thread_id = unsafe { windows_sys::Win32::System::Threading::GetCurrentThreadId() };
        let mut held: Option<Chord> = None;
        // Hold whatever is wanted now and report the answer to whoever asked. A
        // refused chord puts the previous one back: the panel must never end up
        // with no hotkey at all because a switch was refused.
        let register = |held: &mut Option<Chord>| -> State {
            let previous = *held;
            if previous.is_some() {
                unsafe {
                    UnregisterHotKey(std::ptr::null_mut(), HOTKEY_ID);
                }
                *held = None;
            }
            let wanted = *wanted_for_thread
                .lock()
                .unwrap_or_else(|error| error.into_inner());
            let take = |chord: Chord| -> bool {
                let registered = unsafe {
                    RegisterHotKey(
                        std::ptr::null_mut(),
                        HOTKEY_ID,
                        register_modifiers(chord),
                        chord.key,
                    )
                };
                registered != 0
            };
            let answer = match wanted {
                None => State::Released,
                Some(chord) if take(chord) => {
                    *held = Some(chord);
                    State::Registered
                }
                Some(_) => {
                    if let Some(previous) = previous
                        && take(previous)
                    {
                        *held = Some(previous);
                    }
                    State::Taken
                }
            };
            if let Some(sender) = pending_for_thread
                .lock()
                .unwrap_or_else(|error| error.into_inner())
                .take()
            {
                let _ = sender.send(answer);
            }
            answer
        };
        let first = register(&mut held);
        let _ = ready_sender.send((thread_id, first));
        // Even a taken first chord keeps the thread alive: a later switch must be
        // able to register, or the chord could never be changed on this machine.
        let mut message = MSG::default();
        loop {
            let result = unsafe { GetMessageW(&mut message, std::ptr::null_mut(), 0, 0) };
            if result <= 0 {
                break;
            }
            if message.message == WM_HOTKEY {
                on_press();
            } else if message.message == SWITCH {
                register(&mut held);
            } else {
                unsafe {
                    TranslateMessage(&message);
                    DispatchMessageW(&message);
                }
            }
        }
    });
    let (thread_id, initial) = ready.recv().unwrap_or((0, State::Failed));
    Registration {
        thread,
        thread_id,
        wanted,
        pending,
        initial,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use windows_sys::Win32::UI::Input::KeyboardAndMouse::{VK_F5, VK_S};

    fn chord_of(accelerator: &str) -> Chord {
        parse(accelerator).expect("a valid accelerator")
    }

    #[test]
    fn parses_the_default_accelerator() {
        assert_eq!(
            parse("Ctrl+Shift+S"),
            Some(Chord {
                modifiers: MOD_CONTROL | MOD_SHIFT,
                key: u32::from(VK_S),
            })
        );
    }

    #[test]
    fn the_default_chord_is_the_one_the_panel_registers() {
        assert_eq!(
            parse(DEFAULT),
            Some(Chord {
                modifiers: MOD_CONTROL | MOD_SHIFT,
                key: u32::from(VK_S),
            })
        );
    }

    #[test]
    fn registration_ignores_keyboard_auto_repeat() {
        let chord = chord_of(DEFAULT);
        let modifiers = register_modifiers(chord);
        assert_ne!(modifiers & MOD_NOREPEAT, 0);
        assert_eq!(modifiers & !MOD_NOREPEAT, chord.modifiers);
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

    #[test]
    fn a_second_registration_of_the_same_chord_reports_taken() {
        // F24 is obscure on purpose: the test takes a real, process-wide hotkey.
        let first = spawn(chord_of("Ctrl+Alt+F24"), || {});
        assert_eq!(first.initial(), State::Registered);
        let second = spawn(chord_of("Ctrl+Alt+F24"), || {});
        assert_eq!(second.initial(), State::Taken);
        first.stop();
        second.stop();
    }

    #[test]
    fn switching_to_a_held_chord_keeps_the_previous_one() {
        // The hotkey tests run in parallel, so each owns its own chords.
        let held = spawn(chord_of("Ctrl+Alt+F23"), || {});
        let mine = spawn(chord_of("Ctrl+Alt+F22"), || {});
        assert_eq!(mine.initial(), State::Registered);

        assert_eq!(mine.set(chord_of("Ctrl+Alt+F23")), State::Taken);
        // The old chord must survive a refused switch, or the panel goes silent.
        let thief = spawn(chord_of("Ctrl+Alt+F22"), || {});
        assert_eq!(thief.initial(), State::Taken);
        assert_eq!(mine.set(chord_of("Ctrl+Alt+F21")), State::Registered);

        held.stop();
        thief.stop();
        mine.stop();
    }

    #[test]
    fn a_bare_f_is_the_letter_f() {
        assert_eq!(
            parse("Ctrl+F").map(|chord| chord.key),
            Some(u32::from(VK_A) + 5)
        );
    }

    #[test]
    fn a_chord_taken_at_startup_can_still_be_changed() {
        // F20 is held by someone else, so the first attempt fails; a later switch
        // must still work even though the very first registration was refused.
        let held = spawn(chord_of("Ctrl+Alt+F20"), || {});
        let mine = spawn(chord_of("Ctrl+Alt+F20"), || {});
        assert_eq!(mine.initial(), State::Taken);
        assert_eq!(mine.set(chord_of("Ctrl+Alt+F18")), State::Registered);
        held.stop();
        mine.stop();
    }

    #[test]
    fn suspending_releases_the_chord_for_someone_else() {
        let mine = spawn(chord_of("Ctrl+Alt+F19"), || {});
        assert_eq!(mine.initial(), State::Registered);

        assert_eq!(mine.suspend(), State::Released);

        // Released means the OS no longer holds it: another registration can take it.
        let other = spawn(chord_of("Ctrl+Alt+F19"), || {});
        assert_eq!(other.initial(), State::Registered);
        other.stop();
        mine.stop();
    }
}
