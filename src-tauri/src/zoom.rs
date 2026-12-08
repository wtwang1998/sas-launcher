use serde::{Deserialize, Serialize};

/// How much the whole interface is scaled.
///
/// Discrete on purpose: the webview takes any factor, but the settings page offers five
/// named sizes, so a value that can reach it is one a test can assert and a person can
/// name. The serde names are the percentages — the same text the frontend stores, shows
/// and sends — so `settings.json` reads as what the page offered.
#[derive(Clone, Copy, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
pub enum Zoom {
    #[default]
    #[serde(rename = "100")]
    P100,
    #[serde(rename = "125")]
    P125,
    #[serde(rename = "150")]
    P150,
    #[serde(rename = "175")]
    P175,
    #[serde(rename = "200")]
    P200,
}

/// Only the tests need these: the app stores the enum and the frontend turns it into the
/// webview factor (`src/lib/settings.ts`), so a copy here would be dead weight in the
/// binary. The invariants they hold — the five names, the default, the arithmetic — are
/// the ones the frontend is held to from the other side.
#[cfg(test)]
impl Zoom {
    /// Every size the settings page offers, smallest first.
    pub const ALL: [Zoom; 5] = [Zoom::P100, Zoom::P125, Zoom::P150, Zoom::P175, Zoom::P200];

    pub fn percent(self) -> u16 {
        match self {
            Zoom::P100 => 100,
            Zoom::P125 => 125,
            Zoom::P150 => 150,
            Zoom::P175 => 175,
            Zoom::P200 => 200,
        }
    }

    /// WebView2's zoom factor: `1.0` is the size the stylesheet was drawn at.
    pub fn factor(self) -> f64 {
        f64::from(self.percent()) / 100.0
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The strings `src/api.ts` and the settings select key off.
    const PERCENTS: [&str; 5] = ["100", "125", "150", "175", "200"];

    #[test]
    fn every_size_round_trips_as_the_percentage_text_the_frontend_sends() {
        for (zoom, percent) in Zoom::ALL.into_iter().zip(PERCENTS) {
            let json = serde_json::to_string(&zoom).unwrap();
            assert_eq!(json, format!("\"{percent}\""));
            assert_eq!(serde_json::from_str::<Zoom>(&json).unwrap(), zoom);
            assert_eq!(zoom.percent().to_string(), percent);
        }
    }

    #[test]
    fn the_default_is_the_size_the_stylesheet_was_drawn_at() {
        assert_eq!(Zoom::default(), Zoom::P100);
        assert_eq!(Zoom::default().factor(), 1.0);
        assert_eq!(Zoom::default().percent(), 100);
    }

    #[test]
    fn the_factor_is_the_percentage_over_one_hundred() {
        assert_eq!(Zoom::P125.factor(), 1.25);
        assert_eq!(Zoom::P150.factor(), 1.5);
        assert_eq!(Zoom::P200.factor(), 2.0);
    }

    #[test]
    fn a_size_the_page_does_not_offer_is_rejected_not_silently_mapped() {
        assert!(serde_json::from_str::<Zoom>("\"120\"").is_err());
        assert!(serde_json::from_str::<Zoom>("\"90\"").is_err());
    }
}
