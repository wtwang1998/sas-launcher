use serde::{Deserialize, Serialize};

/// Which palette the window draws with.
///
/// Orthogonal to [`crate::theme::ThemePreference`]: that one picks light or dark,
/// this one picks the accent family (and, for `paper` and `contrast`, the paper
/// itself). The two are independent, so the stylesheet keys off `data-theme` and
/// `data-palette` separately and never multiplies the two into a list of themes.
#[derive(Clone, Copy, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum Palette {
    #[default]
    Teal,
    Indigo,
    Violet,
    Ruby,
    Amber,
    Graphite,
    Paper,
    Contrast,
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The strings `src/style.css` and `src/lib/palette-data.ts` key off. Both
    /// sides are held to serde's kebab-case name here, so a rename cannot land
    /// in one place only.
    const CSS_IDS: [&str; 8] = [
        "teal", "indigo", "violet", "ruby", "amber", "graphite", "paper", "contrast",
    ];

    fn every_palette() -> [Palette; 8] {
        [
            Palette::Teal,
            Palette::Indigo,
            Palette::Violet,
            Palette::Ruby,
            Palette::Amber,
            Palette::Graphite,
            Palette::Paper,
            Palette::Contrast,
        ]
    }

    #[test]
    fn every_palette_round_trips_as_its_css_id() {
        for (palette, css_id) in every_palette().into_iter().zip(CSS_IDS) {
            let json = serde_json::to_string(&palette).unwrap();
            assert_eq!(json, format!("\"{css_id}\""));
            assert_eq!(serde_json::from_str::<Palette>(&json).unwrap(), palette);
        }
    }

    #[test]
    fn the_default_is_the_palette_the_app_ships_with() {
        assert_eq!(Palette::default(), Palette::Teal);
    }

    #[test]
    fn unknown_or_misspelled_palettes_are_rejected_not_silently_mapped() {
        // `Settings` deserialises this field leniently, so a value from another
        // build falls back to teal instead of picking a neighbouring colour.
        assert!(serde_json::from_str::<Palette>("\"tealbright\"").is_err());
        assert!(serde_json::from_str::<Palette>("\"Teal\"").is_err());
        assert!(serde_json::from_str::<Palette>("7").is_err());
    }
}
