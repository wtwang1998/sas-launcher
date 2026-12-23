<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/design/logo/svg/sas-launcher-horizontal-reverse.svg">
  <img src="docs/design/logo/svg/sas-launcher-horizontal.svg" alt="SAS Launcher" width="380">
</picture>

Mehrere SAS-9.4-Projekte gleichzeitig auf einem Rechner ausführen – jedes mit seiner eigenen Sitzungsumgebung.

![Plattform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011%20x64-0078D4)
![Neueste Version](https://img.shields.io/github/v/release/wtwang1998/sas-launcher?include_prereleases)
![Downloads](https://img.shields.io/github/downloads/wtwang1998/sas-launcher/total)
![Lizenz](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)
[![CI](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml/badge.svg)](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml)

[English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-Hant.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | **Deutsch** | [Français](./README.fr.md) | [Español](./README.es.md)

</div>

## Was es ist

Ein Launcher für SAS 9.4 unter Windows. Jedes Projekt hat seine eigene Konfiguration, und jeder Start bekommt ein eigenes, beschreibbares `SASUSER`-Verzeichnis, das am Ende der Sitzung gelöscht wird. Mehrere Projekte laufen gleichzeitig und erzeugen ihre Tabellen, ohne die Einstellungen der anderen anzutasten.

![Projektseite: drei Projekte mit ihren Konfigurations-Chips](docs/images/de/overview-projects.png)

## Warum

SAS kann durchaus mehrere Fenster öffnen. Das Problem ist nicht die Mehrfachausführung, sondern dass alle Fenster dasselbe Benutzereinstellungsverzeichnis (`SASUSER`) teilen. Schriften, Farben, Fensterzustand und der Standardvorlagenspeicher von `PROC TEMPLATE` liegen in diesem einen Verzeichnis, und SAS verlangt für schreibende Zugriffe Exklusivität ([Systemoption RSASUSER](https://support.sas.com/documentation/cdl/en/hostwin/69955/HTML/default/n0npwfu9o7rvtun1f8f4ztpug83z.htm)).

Das zweite Fenster fällt deshalb auf eine Kopie in der Work-Bibliothek zurück, sieht überall nach Standard aus, und Änderungen sind beim Beenden verloren:

> `NOTE: SASUSER.PROFILE kann nicht geöffnet werden. WORK.PROFILE wird geöffnet.`

Beim Berichtsexport wird es direkter: Das projektspezifische ODS-RTF-Template lässt sich nicht in dieses Verzeichnis schreiben, `PROC TEMPLATE` meldet sofort einen Fehler, und danach bleibt nur der Standardstil – das Fenster führt Programme aus, erzeugt aber nicht die gewünschte Tabelle. Das offizielle `ODS PATH` hilft nur bei Templates, nicht bei Präferenzen; „pro Projekt eine Verknüpfung“ funktioniert zwar, wird aber bei vielen Projekten zu einem Haufen Symbole.

## Installation

Windows 10 oder 11 (x64), SAS Foundation 9.4 auf dem Rechner installiert und lizenziert (geprüft mit TS1M7), dazu die WebView2-Runtime. SAS Launcher startet SAS nur; es bringt SAS weder mit noch lizenziert es. Windows 11 enthält die Runtime, unter Windows 10 kann die Evergreen-Runtime nötig sein, und native Overlay-Scrollbalken gibt es ab Version 125 (ältere Versionen fallen auf klassische Scrollbalken zurück).

1. Den neuesten Installer von den [Releases](https://github.com/wtwang1998/sas-launcher/releases) herunterladen.
2. Das Setup installiert nur für den aktuellen Benutzer nach `%LOCALAPPDATA%\\SAS Launcher`; Administratorrechte sind nicht nötig.
3. Upgrade und Deinstallation nutzen dieses Verzeichnis weiter.

> [!NOTE]
> Das Setup ist nicht codesigniert, deshalb meldet Windows SmartScreen „Windows hat den PC geschützt“. Das ist bei unsignierten Builds normal: **Weitere Informationen** → **Trotzdem ausführen**. Bitte nur von der Releases-Seite dieses Repositorys herunterladen.

Projekte, Konfigurationen und Diagnosedatensätze liegen unter `%LOCALAPPDATA%\\com.saslauncher.desktop`, unabhängig davon, wo das Programm installiert ist. Die Deinstallation entfernt nur die Programmdateien, die Daten bleiben. Wer sauber beginnen will, löscht dieses Verzeichnis von Hand.

## Funktionen

**Eine Konfiguration pro Projekt.** Der mitgelieferten Standardkonfiguration folgen, eine der ausgelieferten NLS-Konfigurationen wählen (`zh`, `u8`, `en` … – je eine pro `nls\<code>\sasv9.cfg`, meist über 20), oder daraus eine Benutzerkonfiguration ableiten. Eine Benutzerkonfiguration ist eine dünne `sasv9.cfg` mit drei Zeilen (`-CONFIG` zeigt auf die ausgelieferte Datei, dazu Kodierung und Locale) und führt optional die vier gespeicherten SAS-Einstellungsdateien mit. Der Inhalt der ausgelieferten Datei wird nicht kopiert, ein SAS-Upgrade wird also automatisch übernommen statt einzeln nachgepflegt. Kodierung und Locale lassen sich im Formular ändern, oder man öffnet eine eigene SAS-Sitzung und speichert den Katalog beim Beenden zurück.

![Konfigurationsseite: eine aus `es` abgeleitete Benutzerkonfiguration über den ausgelieferten Konfigurationen](docs/images/de/overview-configurations.png)

**Eine Umgebung pro Fenster.** Jeder Start erhält ein eigenes, beschreibbares `-SASUSER`-Verzeichnis. Projekte nehmen standardmäßig Oberflächen- und Umgebungseinstellungen mit (Fensterlayout, Funktionstasten, Menüs, Explorer-Optionen, Bibliothekszuordnungen) und holen Änderungen beim Beenden zurück, unabhängig vom Exit-Code; ODS-Templates bleiben opt-in. Häufig genutzte Projekte lassen sich gesammelt starten, bereits laufende werden übersprungen.

**Startcode pro Projekt.** Ein Projekt kann seine eigene autoexec-Datei angeben, und SAS führt sie bei jedem Start vor jeder Eingabe aus. Die Datei hängt an der Site-autoexec-Kette, eine fehlende Datei lehnt den Start ab, und ein Skript kann `&SASLAUNCHER_STARTUP_FILE` lesen, statt seinen Pfad zu erraten. „Startdatei migrieren“ schreibt ein Skript um, das auf `%sysget(SAS_EXECFILEPATH)` baut. Einzelheiten: [die Startdatei des Projekts](docs/startup-script.md).

**Diagnose.** Jeder Datensatz behält die Auflösungskette (dünne cfg → ausgelieferte cfg → wirksame Kodierung, Locale und `SASUSER`), die echten Startargumente, die fehlgeschlagene Phase und den Exit-Code. Das SAS-Log wird über `-ALTLOG` als Kopie mitgeschrieben, das Log-Fenster bleibt also nutzbar; standardmäßig werden die letzten 20 Einträge aufbewahrt, und in den Einstellungen lassen sich Anzahl und Speichergrenze ändern.

![Sitzungsdiagnose: laufende Sitzungen zuerst, dann die beendeten mit der erreichten Phase](docs/images/de/overview-diagnostics.png)

## Einstellungen

Die Einstellungen wirken sofort, es gibt keinen Speichern-Knopf.

| Einstellung | Wirkung |
| --- | --- |
| **Design** | dem System folgen oder dunkel/hell erzwingen. Jeder Farbwert ist ein `light-dark()`-Paar, Titelleiste, native Dropdowns und Scrollbalken folgen mit; dafür ist eine neuere WebView2-Runtime nötig. |
| **Farbschema** | acht Varianten: Petrol, Indigo, Violett, Rubin, Bernstein, Graphit, Papier, Hoher Kontrast. Ein Farbschema tauscht den Akzent und das Papier darunter; die Statusfarben (ok, Warnung, Fehler, Info) behalten in jedem Schema ihre Bedeutung. |
| **App-Sprache** | 简体中文, 繁體中文, English, 日本語, 한국어, Deutsch, Français, Español oder dem System folgen. Das Setup hat davon unabhängig 23 Oberflächensprachen und merkt sich die Auswahl. |
| **Pfad zum SAS-Programm** | zeigt das gefundene `sas.exe`; Eingabe von Hand, Durchsuchen oder „Automatisch erkennen“, um die manuelle Angabe aufzugeben und neu zu suchen. |
| **Beim Anmelden automatisch starten** | schreibt in `HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run` des aktuellen Benutzers; Pfade mit Leerzeichen starten ebenfalls korrekt. |
| **Beim Start in den Infobereich minimieren** | nur der Autostart bei der Anmeldung startet still; die Zeile erscheint erst mit „Beim Anmelden automatisch starten“, ihr Wert bleibt beim Ausschalten des Autostarts erhalten und wirkt beim Wiedereinschalten wieder. |
| **Beim Schließen in den Infobereich minimieren** | standardmäßig an: Schließen blendet nur aus, das Symbol im Infobereich bietet „Fenster anzeigen“ und „Beenden“. Ausgeschaltet beendet Schließen die Anwendung, laufen noch SAS-Sitzungen, wird vorher nachgefragt; ein erneuter Start holt das ausgeblendete Fenster zurück. |
| **Sitzungsaufzeichnungen** | **Aufbewahrungsgrenzen** behalten bei einer Neuinstallation standardmäßig die neuesten 20 beendeten Aufzeichnungen und 256 MB; eine aus einer älteren Version aktualisierte Installation behält nur die Grenze von 20 Aufzeichnungen und hat kein Speicherlimit, bis eines gewählt wird. Ist beides gesetzt, wirkt die zuerst erreichte Grenze, und ältere Aufzeichnungen werden zuerst gelöscht. **Belegter Speicher** zeigt die Aufteilung nach Sitzungsprotokollen, SASUSER-Ordnern sowie Manifest- und Startdateien und kann beendete Aufzeichnungen nach Bestätigung löschen. |

![Einstellungsseite: Thema, Farbschema und Sprache über dem SAS-Pfad und den Fenster-Schaltern](docs/images/de/overview-settings.png)

## Bekannte Einschränkungen

- Schrift, Farben und Tastenzuordnungen des SAS **Enhanced Editor** liegen in der Windows-Registrierung (`HKCU`). SAS bietet keine Option, das zu verlegen, deshalb lässt sich dieser Teil nicht pro Konfiguration trennen oder speichern. Das ist eine Einschränkung von SAS, kein fehlendes Feature.
- Daten aus Versionen vor 0.2 werden nicht migriert: Das alte Verzeichnis wird als `_old-<Datum>` im Datenverzeichnis der Anwendung archiviert, die Anwendung beginnt sauber.

## Aus dem Quellcode bauen

Nötig sind die Rust-MSVC-Toolchain (Edition 2024), Visual Studio C++ Build Tools, Node.js und die WebView2-Runtime. Das Repository legt Rust 1.99.1 über `rust-toolchain.toml` und Node 24.22.3 über `.nvmrc` fest; `rustup` und `nvm` wählen sie automatisch.

```powershell
winget install --id Rustlang.Rustup
winget install --id Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"

git clone https://github.com/wtwang1998/sas-launcher.git
cd sas-launcher
npm ci
npm run tauri dev
```

Der erste Build der Rust-Abhängigkeiten dauert etwa 3–10 Minuten. Änderungen an `src/**` laufen per Hot Reload; Änderungen an `src-tauri/**` kompilieren neu und starten das Fenster erneut.

| Befehl | Zweck |
| --- | --- |
| `npm run check` | alle Prüfungen: Format, Lint, Clippy, Typen, beide Testsuiten (etwa 12 Sekunden) |
| `npm run test` / `npm run test:rust` | Frontend (vitest) / Backend (cargo test) |
| `npm run build` | Typprüfung, dann Frontend bauen |
| `npm run tauri build` | Anwendung kompilieren und NSIS-Setup nach `src-tauri/target/release/bundle/nsis/` schreiben |

Mit einem KI-Agenten entwickeln? Zuerst [AGENTS.md](AGENTS.md) lesen: Dort stehen die Invarianten, die Tests nicht abdecken.

## Kontinuierliche Integration

Jeder Pull Request und jeder Push auf `main` führt auf `windows-latest` dieselben Prüfungen wie lokal aus, in drei parallelen Jobs: `web` (Format, Lint, Typen, Frontend-Tests, Build), `rust` (cargo fmt, Clippy, Backend-Tests und ob `Cargo.lock` zum Manifest passt) und `commitlint`.

Ein Push eines `v<version>`-Tags startet die Veröffentlichung: Weicht der Tag von den drei Versionsangaben in `package.json`, `src-tauri/Cargo.toml` und `src-tauri/tauri.conf.json` ab, wird der Build abgelehnt; sonst entsteht ein unsigniertes Setup in einem Draft-Release, das auf menschliche Prüfung wartet.

Beiträge sind willkommen – siehe [CONTRIBUTING.md](CONTRIBUTING.md).

## Lizenz

Veröffentlicht unter [GPL-3.0-or-later](LICENSE).
