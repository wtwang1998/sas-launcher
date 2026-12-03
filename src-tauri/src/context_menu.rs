//! Trims WebView2's default context menu down to the items a desktop app needs.
//!
//! The menu comes from Edge: inside a text field it also offers `表情符号` / `导入密码` /
//! `书写方向` / `粘贴为纯文本`, and debug builds add the devtools submenu. Removing
//! entries from the `ContextMenuRequested` collection trims the native menu, so
//! `撤销` / `剪切` / `复制` / `粘贴` keep their system behaviour. A self-drawn menu would
//! have to reimplement paste, which the clipboard APIs do not allow without
//! another plugin.

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Kind {
    Command,
    CheckBox,
    Radio,
    Separator,
    Submenu,
}

pub(crate) struct Entry {
    pub name: String,
    pub kind: Kind,
    pub label: String,
    /// Whether WebView2 would offer the item right now. Only used for logs.
    pub enabled: bool,
}

/// WebView2 built-in item names, case sensitive, as observed in the running app.
///
/// No "redo": WebView2 reports it in the collection but Edge leaves it out of the
/// rendered menu even when it reports `enabled=true`, so keeping the name buys
/// nothing. See `docs/design/context-menu.md`.
const EDITING: &[&str] = &["undo", "cut", "copy", "paste", "selectAll"];

/// Built-in item names kept only in debug builds, where devtools stay reachable.
const DEVTOOLS: &[&str] = &["inspectElement"];

/// Set `SAS_LAUNCHER_CONTEXT_MENU_DEBUG` to watch what WebView2 offers and what
/// survives the trim. Off by default: it prints on every right click.
fn debug_enabled() -> bool {
    std::env::var_os("SAS_LAUNCHER_CONTEXT_MENU_DEBUG").is_some()
}

fn wanted(entry: &Entry, devtools: bool) -> bool {
    entry.kind != Kind::Separator
        && (EDITING.contains(&entry.name.as_str())
            || (devtools && DEVTOOLS.contains(&entry.name.as_str())))
}

/// Whether anything worth keeping sits above `index`.
fn wanted_before(entries: &[Entry], index: u32, devtools: bool) -> bool {
    entries[..index as usize]
        .iter()
        .any(|entry| wanted(entry, devtools))
}

/// Whether anything worth keeping sits below `index`.
fn wanted_after(entries: &[Entry], index: u32, devtools: bool) -> bool {
    entries[index as usize + 1..]
        .iter()
        .any(|entry| wanted(entry, devtools))
}

/// Indices to remove so that only [`wanted`] entries survive, with the separators
/// that lose a neighbour collapsed away.
pub(crate) fn removals(entries: &[Entry], devtools: bool) -> Vec<u32> {
    let kept: Vec<u32> = (0..entries.len() as u32)
        .filter(|index| {
            let entry = &entries[*index as usize];
            entry.kind == Kind::Separator || wanted(entry, devtools)
        })
        .filter(|index| {
            let entry = &entries[*index as usize];
            entry.kind != Kind::Separator
                || (wanted_before(entries, *index, devtools)
                    && wanted_after(entries, *index, devtools))
        })
        .collect();

    let mut deduped: Vec<u32> = Vec::with_capacity(kept.len());
    for index in kept {
        let separator = entries[index as usize].kind == Kind::Separator;
        let previous_is_separator = deduped
            .last()
            .is_some_and(|last| entries[*last as usize].kind == Kind::Separator);
        if !(separator && previous_is_separator) {
            deduped.push(index);
        }
    }

    (0..entries.len() as u32)
        .filter(|index| !deduped.contains(index))
        .collect()
}

#[cfg(windows)]
mod platform {
    use super::{Entry, Kind, debug_enabled, removals};
    use webview2_com::{
        ContextMenuRequestedEventHandler,
        Microsoft::Web::WebView2::Win32::{
            COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND, COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_CHECK_BOX,
            COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_RADIO,
            COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_SEPARATOR,
            COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_SUBMENU, ICoreWebView2_11,
            ICoreWebView2ContextMenuItem, ICoreWebView2ContextMenuRequestedEventArgs,
            ICoreWebView2Controller,
        },
        take_pwstr,
    };
    use windows_core::{BOOL, Interface, PWSTR};

    /// Hooks the window's WebView2 so every context menu is trimmed before it shows.
    pub(crate) fn install(window: &tauri::WebviewWindow) -> tauri::Result<()> {
        window.with_webview(|webview| {
            if let Err(error) = unsafe { attach(&webview.controller()) } {
                eprintln!("context menu: {error}");
            }
        })
    }

    unsafe fn attach(controller: &ICoreWebView2Controller) -> windows_core::Result<()> {
        let core = unsafe { controller.CoreWebView2()? };
        let events = core.cast::<ICoreWebView2_11>()?;
        let handler = ContextMenuRequestedEventHandler::create(Box::new(|_, args| {
            if let Some(args) = args
                && let Err(error) = unsafe { trim(&args) }
            {
                eprintln!("context menu: {error}");
            }
            Ok(())
        }));
        let mut token = 0i64;
        unsafe { events.add_ContextMenuRequested(&handler, &mut token) }
    }

    unsafe fn trim(args: &ICoreWebView2ContextMenuRequestedEventArgs) -> windows_core::Result<()> {
        let items = unsafe { args.MenuItems()? };
        let mut count = 0u32;
        unsafe { items.Count(&mut count)? };
        let mut entries = Vec::with_capacity(count as usize);
        for index in 0..count {
            let item = unsafe { items.GetValueAtIndex(index)? };
            entries.push(unsafe { entry(&item)? });
        }

        let devtools = cfg!(debug_assertions);
        let dump = devtools && debug_enabled();
        if dump {
            for (index, entry) in entries.iter().enumerate() {
                eprintln!(
                    "context menu {index}: {:?} {:?} enabled={} {:?}",
                    entry.name, entry.kind, entry.enabled, entry.label
                );
            }
        }

        for index in removals(&entries, devtools).into_iter().rev() {
            unsafe { items.RemoveValueAtIndex(index)? };
        }

        if dump {
            let mut kept = 0u32;
            unsafe { items.Count(&mut kept)? };
            let mut labels = Vec::with_capacity(kept as usize);
            for index in 0..kept {
                let item = unsafe { items.GetValueAtIndex(index)? };
                labels.push(unsafe { entry(&item)? }.label);
            }
            eprintln!("context menu kept: {}", labels.join(" | "));
        }
        Ok(())
    }

    unsafe fn entry(item: &ICoreWebView2ContextMenuItem) -> windows_core::Result<Entry> {
        let mut name = PWSTR::null();
        let mut label = PWSTR::null();
        let mut kind = COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND::default();
        let mut enabled = BOOL(0);
        unsafe {
            item.Name(&mut name)?;
            item.Label(&mut label)?;
            item.Kind(&mut kind)?;
            item.IsEnabled(&mut enabled)?;
        }
        Ok(Entry {
            name: take_pwstr(name),
            label: take_pwstr(label),
            enabled: enabled.as_bool(),
            kind: match kind {
                COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_CHECK_BOX => Kind::CheckBox,
                COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_RADIO => Kind::Radio,
                COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_SEPARATOR => Kind::Separator,
                COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_SUBMENU => Kind::Submenu,
                _ => Kind::Command,
            },
        })
    }
}

#[cfg(windows)]
pub(crate) use platform::install;

#[cfg(test)]
mod tests {
    use super::*;

    fn entry(name: &str) -> Entry {
        Entry {
            name: name.to_owned(),
            kind: Kind::Command,
            label: String::new(),
            enabled: true,
        }
    }

    fn separator() -> Entry {
        Entry {
            name: String::new(),
            kind: Kind::Separator,
            label: String::new(),
            enabled: false,
        }
    }

    #[test]
    fn removes_browser_items_and_keeps_the_editing_items() {
        let entries = [
            entry("undo"),
            entry("cut"),
            entry("copy"),
            entry("paste"),
            entry("selectAll"),
            entry("emoji"),
            entry("autofill"),
            entry("writingDirection"),
        ];
        assert_eq!(removals(&entries, false), vec![5, 6, 7]);
    }

    #[test]
    fn removes_redo_because_edge_never_renders_the_item_it_reports() {
        // Observed on the real app: redo is in the collection, reports
        // enabled=true, and still never shows up. Keeping it would be a
        // whitelist entry that cannot affect the screen.
        let entries = [entry("undo"), entry("redo"), entry("cut")];
        assert_eq!(removals(&entries, false), vec![1]);
    }

    #[test]
    fn keeps_the_devtools_item_only_in_debug_builds() {
        let entries = [entry("cut"), entry("inspectElement")];
        assert_eq!(removals(&entries, true), Vec::<u32>::new());
        assert_eq!(removals(&entries, false), vec![1]);
    }

    #[test]
    fn removes_names_it_does_not_know_so_future_edge_items_stay_out() {
        let entries = [entry("cut"), entry("someFutureBrowserItem")];
        assert_eq!(removals(&entries, false), vec![1]);
    }

    #[test]
    fn drops_separators_that_are_left_without_a_neighbour() {
        let entries = [entry("emoji"), separator(), entry("cut"), separator()];
        assert_eq!(removals(&entries, false), vec![0, 1, 3]);
    }

    #[test]
    fn collapses_separators_that_end_up_next_to_each_other() {
        let entries = [
            entry("cut"),
            separator(),
            entry("emoji"),
            separator(),
            entry("autofill"),
            separator(),
            entry("copy"),
        ];
        assert_eq!(removals(&entries, false), vec![2, 3, 4, 5]);
    }
}
