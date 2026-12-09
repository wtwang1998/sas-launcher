use crate::hotkey;
use serde::{Deserialize, Serialize};

/// One shortcut the app owns. Adding a second one is a variant plus a settings
/// field; everything that decides what to register goes through here.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum ShortcutId {
    QuickSwitch,
}

impl ShortcutId {
    pub fn default_accelerator(self) -> &'static str {
        match self {
            Self::QuickSwitch => hotkey::DEFAULT,
        }
    }
}

/// The chord to register: nothing while the shortcut is switched off, the default
/// when the user never recorded one, and their chord otherwise.
pub fn chord_for(id: ShortcutId, enabled: bool, custom: Option<&str>) -> Option<String> {
    if !enabled {
        return None;
    }
    Some(
        custom
            .map(str::trim)
            .filter(|chord| !chord.is_empty())
            .unwrap_or_else(|| id.default_accelerator())
            .to_owned(),
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_shortcut_id_travels_as_camel_case() {
        // The frontend addresses shortcuts by this string; renaming the variant
        // without renaming the wire value would switch the wrong thing.
        assert_eq!(
            serde_json::to_value(ShortcutId::QuickSwitch).unwrap(),
            "quickSwitch"
        );
    }

    #[test]
    fn a_switched_off_shortcut_registers_nothing() {
        assert_eq!(chord_for(ShortcutId::QuickSwitch, false, None), None);
        assert_eq!(
            chord_for(ShortcutId::QuickSwitch, false, Some("Ctrl+Alt+K")),
            None
        );
    }

    #[test]
    fn a_shortcut_without_a_recorded_chord_falls_back_to_its_default() {
        assert_eq!(
            chord_for(ShortcutId::QuickSwitch, true, None),
            Some(hotkey::DEFAULT.to_owned())
        );
        // A blank string is what an emptied field leaves behind, not a chord.
        assert_eq!(
            chord_for(ShortcutId::QuickSwitch, true, Some("   ")),
            Some(hotkey::DEFAULT.to_owned())
        );
    }

    #[test]
    fn a_recorded_chord_wins_over_the_default() {
        assert_eq!(
            chord_for(ShortcutId::QuickSwitch, true, Some("Ctrl+Alt+K")),
            Some("Ctrl+Alt+K".to_owned())
        );
    }
}
