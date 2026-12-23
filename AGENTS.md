# AGENTS.md

For AI coding agents in this repository; humans read `README.md`.

**This file is always-loaded context: every line added here crowds another constraint out of the model's attention. Write only what code and tests cannot express; anything a test can lock does not belong here.**

Facts: Windows 10/11 x64, SAS Foundation 9.4, Tauri 2 + React 19 + TypeScript (strict) + Rust edition 2024. Stored as **CRLF**, except the four paths `.gitattributes` pins to LF because a tool owns them: `package.json` and `package-lock.json` (npm rebuilds them), `src-tauri/Cargo.lock` (cargo writes it), and `.husky/**` (sh runs it); every formatter must keep CRLF.

## Commands

```bash
npm ci                    # first install; use ci, not install — install rewrites the lock
npm run check             # every gate (format, lint, clippy, types, both test suites), ~40s
npm run test              # vitest, ~25s         npm run test:rust   # cargo test, ~1s incremental
npm run version:check -- v0.2.0   # pre-release: tag matches all six version fields
npm run i18n:coverage             # per-language coverage; `-- --update` accepts a drop
npm run screenshots               # README images; Windows + SAS 9.4 + built debug exe; docs/design/screenshots.md
```

- Rust and Node are pinned (`rust-toolchain.toml` 1.99.1 + clippy/rustfmt, `.nvmrc` 24.22.3, `engines`); bumping either is its own commit.
- One test: `npm run test -- src/api.test.ts` or `npm run test:rust -- <name>`. Every `cargo` command needs `--manifest-path src-tauri/Cargo.toml`: the root is not a workspace.
- `npm run tauri dev` may run as-is: it shares the real data directory (`%LOCALAPPDATA%\com.saslauncher.desktop`) and the single-instance lock, so close an installed build first. `npm run tauri build` **only when explicitly asked** — it writes `src-tauri/target/release/`.

## Layout

```text
src/                    React shell: App.tsx (routing + 2.8s poll), api.ts (only invoke wrapper), i18n/, pages/, components/, lib/, test/
src/lib/                pure functions: labels, sorting, default names, argv quoting — table-testable
src-tauri/src/          Rust: main.rs commands / store.rs persistence / session.rs / view.rs; capabilities/ and windows/ beside it
scripts/                version check, i18n coverage, README and comment guards (Node + vitest)
docs/                   images/ screenshots, i18n.md language rules, design/ notes on why it is this way
```

## Hard constraints (violations leave the tests green)

| Forbidden | Why |
|---|---|
| inline style (`style={{…}}`) | the CSP is `style-src 'self'`; it fails silently once packaged — use `src/style.css` |
| `std::fs::canonicalize` written into a cfg | it prefixes `\\?\`, which SAS cannot open; use `dunce::canonicalize` |
| an NSIS language name Tauri has no translation for | the build stays green and the installer shows raw `$(createDesktop)`; only the 23 names Tauri 2.12 ships are allowed (`src/lib/installer.test.ts` guards it) |
| storing `preserve-install-location.nsh` with a BOM or as non-UTF-8 | makensis reads it with `-INPUTCHARSET UTF8`; BOM or GBK garbles the Chinese |
| `LangString` inside the install hook | the macro expands inside a Section and makensis errors; the hook picks copy from `$LANGUAGE` at run time, English as fallback |
| changing a Rust DTO without `src/api.ts` | the contract test checks command names and argument keys only; field drift is unguarded |
| importing `api` from `src/pages/` | pages must render against the fake backend |
| changing `identifier` / `installerHooks` / the NSIS install scope | it strands user data and the upgrade path |
| launching a real SAS or touching the real data directory | tests always use a `tempfile` directory; real data lives in `%LOCALAPPDATA%\com.saslauncher.desktop` |
| adding a styling or component library | the look belongs to `src/style.css` + `lucide-react`; a behaviour library (drag, virtual list) is allowed when it owns no styling, has no dangling React peer, and its paths stay covered by page tests |
| widening `capabilities/default.json` | add only what the feature needs; never `fs`/`shell` globs |
| letting a formatter change CRLF | `lineEnding: "crlf"` in `biome.json`, `newline_style = "Windows"` in `rustfmt.toml` |
| adding `profbak` / `folder` / `gng` / `parms` to the profile allowlist | the first three are SAS fallback copies and ASSIST / Graph-N-Go assets, `parms` is another machine's ASSIST parameters; none is a user preference, and `profile.rs` carries the reasoning |

Already locked by tests, so not repeated here: the thin-shell cfg is exactly 3 lines, argument order and the absence of `-ENCODING`/`-LOCALE`, the 4-file profile allowlist across three layers, project preference snapshots keep 2 versions, diagnostics keep 20 entries, running and unsaved settings sessions cannot be cleared, every issue code Rust emits has copy in all eight languages and none is unreachable, no unknown or unused dictionary keys, placeholders match the English source, coverage never drops below `src/i18n/coverage-baseline.json`, and the eight READMEs keep one structure, block shape and switcher.

## Tests

- Six seams — pure functions, pages, the IPC contract, Rust, release guards, browser hit contract. What each catches and misses, and where a change belongs: `docs/design/testing-seams.md`.
- Test data carries no real client, project or configuration name: fixtures use the placeholder names already in `src/test/fixtures.ts`, and a name that must stay out is registered as a hash with `npm run anonymise:add -- <name>` (`scripts/anonymised.test.mjs` scans every tracked text file).
- New behaviour starts as a failing test. **Never** add a trait or a mock filesystem: tests build a real `tempfile::tempdir()` and spawn a real `powershell.exe`.
- When you do create an issue through `gh` or the API: `--template` does not support issue forms, so assemble the body by hand from the template labels in order (an empty optional section is `_No response_`), pass the template labels with `--label`, and self-check with `node scripts/check-issue-body.mjs --body-file <file>` before creating; the issue workflow re-checks the posted body and reminds on a mismatch.
- A test that can reach `launch` must pin the exe with `app_with_install(temp, &exe)`, or `App::new` falls back to `discovery::find_installed()` and starts the real SAS; the helper asserts the path stays inside the temp directory.
- A real SAS launch, the installer, visuals: **green commands are not done**. Walk it on a real machine and report what you ran and what happened. Do not assume a clippy warning or a failing test is pre-existing; confirm before concluding.
- Comments carry the reason, a constraint no test can hold, or a pointer — never a restatement of what the code already says. `scripts/comments.test.mjs` fails on glyphs, dead references and Chinese prose; the reasoning and its withdrawal condition live in `docs/design/comment-policy.md`. Comments and test titles are English; design notes are Chinese with one `> Summary:` line in English.

## Commits

- Conventional commits, English imperative; `body-max-line-length` is 100 and commitlint enforces it. No AI attribution, no `Co-authored-by` trailer. One logical change per commit; formatting and behaviour stay separate. commitlint runs in CI too, so bypassing the local hook (see Known gaps) is not a pass.
- Design notes go to `docs/design/`, written for whoever changes that code later; plans and review notes are process artefacts and stay in `.agents/` (gitignored).
- The eight READMEs (`README.md` plus `.zh-CN`/`.zh-Hant`/`.ja`/`.ko`/`.de`/`.fr`/`.es`) are guarded by `scripts/readme-languages.test.mjs`: identical top block (both logo variants, one line under 380px, 5 shields, 8-way switcher), identical section block shapes, identical code blocks. Edit prose in the same batch; the English file wins conflicts.

## CI

- Three jobs, required by the `main` ruleset (see Workflow), so renaming one blocks merging until the ruleset is updated: `web` (biome / knip / tsc / vitest / vite build), `rust` (cargo fmt / clippy / cargo test / doc links / `Cargo.lock` matches the manifest), `commitlint` (PR title + commit range).
- Reproduce web: `npm run format:check:web && npm run lint && npm run typecheck && npm run test && npm run build`; rust: `npm run format:check:rust && npm run lint:rust && npm run test:rust && cargo doc --no-deps --manifest-path src-tauri/Cargo.toml`.
- No `[skip ci]`, no merging past a failing check, and never rename a job or delete a step to go green. Release: push a `v<version>` tag; `npm run version:check -- v<version>` must pass (all six version fields across the manifests and both lockfiles) or `Release` fails; artifacts are unsigned installers in a draft release, published by hand after review.

## Workflow

- One task runs in its own worktree and branch, created from `origin/main` after a fetch with `git worktree add ../<name> -b <name> origin/main`. The branch name only needs to be short, descriptive and unique (for example `fix-edge-scroll`, or `fix-7-edge-scroll` when an issue exists); an issue number is not required. Every change, test and build happens inside it. Bootstrap once per worktree: run `npm ci`, then write an untracked `.cargo/config.toml` in its root setting `[build]` `target-dir = "<main-checkout>/src-tauri/target"` (the main checkout is the first entry of `git worktree list`), so every cargo command, `npm run tauri dev` included, reuses the main checkout's Rust artifacts with no environment variable to remember. Run builds sequentially: cargo locks the target directory.
- Never push to `main` directly. Push the branch instead, open a pull request whose title is a conventional commit, fill the PR template with the verification evidence, then stop at the pull request: real-machine acceptance and merging are the maintainer's. Issues are optional: don't create one unless the maintainer asks or one already exists; only when the PR resolves an existing issue add `Closes #<issue>` to the body. Answer review feedback with further commits on the same branch.
- Squash-merge title and body become the `main` commit: keep body lines within 100 columns and run the exact subject and body through commitlint before merging; this includes a `gh pr merge --body` override.
- Release prep is one pull request: the release notes, the bundled changelog entry and the version bump land together; unrelated changes found along the way get their own pull request.
- The only exception is an explicit instruction from the maintainer in the session to push `main` itself.
- After the maintainer merges, remove the worktree and its branch, then fast-forward the main checkout (`git pull`).
- Why this flow, the bootstrap details and the ruleset setup: `docs/design/2026-12-16-agent-workflow.md`.

## Known gaps (current state, not an example)

- `unexpected` has copy but no producer: it is the fallback title for unknown frontend codes (`src/i18n/index.ts`); on purpose, do not delete.
- Default config names are generated in both `configuration.rs` and `src/lib/config.ts`: the template is unified in `shared/labels.json`, but two implementations remain; the frontend `defaultConfigName` has no caller.
- `biome.json` disables `noDescendingSpecificity`, `noImportantStyles` on `src/style.css`, and 4 a11y rules on 4 files: the first two need a human on the visuals, the a11y four a human on the keyboard; reasons sit in `overrides`, and `!important` only covers the reduced-motion block.
- Under MSYS, git cannot exec the husky hook: commit with `git -c core.hooksPath=` then run `npx commitlint --from HEAD~1 --to HEAD`.

Code and tests are the single source of truth: when this file disagrees with them, fix this file first.
