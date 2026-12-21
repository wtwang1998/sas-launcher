# Release notes template

The release body is a committed file: `docs/release-notes/v<version>.md`. The
`Release` workflow uploads it verbatim with `gh release create --notes-file`.
When the file is missing at the tagged commit, the workflow fails before the
draft is created; it does not fall back to `--generate-notes`, because that flag
only lists pull requests and `main` receives none.

The template itself — the eight-language skeleton, the exact section titles per
language, the internal-changes block and the formatting rules — lives in
[`docs/release-notes/README.md`](release-notes/README.md). That file and
`scripts/release-notes.mjs` are the single source of truth. This page deliberately
keeps no second skeleton: the old bilingual copy here drifted from the guard and
from the workflow while CONTRIBUTING still pointed contributors at it.

## How to use

1. Copy the eight-language structure from
   [`docs/release-notes/README.md`](release-notes/README.md) into
   `docs/release-notes/v<version>.md`, replace every placeholder, and commit it
   with the version bump. The file name must match the tag exactly.
2. Write user-facing changes under 亮点 / 新增 / 优化 / 修复 / 已知限制
   (`Highlights` / `Added` / `Improved` / `Fixed` / `Known limitations` in the
   other languages), deleting any section that has no content. Put internal
   changes in the collapsed 内部改动 block. Do not add a commit list or a
   language switcher: the `Full Changelog` compare link replaces the list, and
   each of the seven other languages sits in its own `<details>` block behind its
   summary.
3. Do not write the installer size or its SHA-256. The release page prints both
   next to the asset, and a copied hash goes stale the moment the installer is
   rebuilt.
4. Add the matching simplified notes to `src/lib/changelog.json` in all eight
   languages (`added` / `improved` / `fixed` arrays). Since 0.8.0 every detailed
   release must have this entry; `scripts/changelog-sync.test.mjs` guards the pair.
5. Keep the unsigned-installer `> [!IMPORTANT]` block in every language while the
   build is unsigned. The workflow appends an English fallback only when the body
   lacks one; keep the warning where each reader will see it. Remove it from the
   notes on the day the installer is signed.
6. Keep the release as a draft until the real-machine check in
   `docs/release-notes/README.md` passes, then publish it as a regular release.
   `releases/latest` ignores pre-releases, so a pre-release would never reach the
   in-app updater.
7. Run the guards before tagging:
   `npm run test -- scripts/release-notes.test.mjs scripts/changelog-sync.test.mjs`
   and `npm run version:check -- v<version>`. On the published page, no switcher
   is expected; open each `<details>` summary to read that language.

The full pre-release checklist lives under 发布前 in
[`docs/release-notes/README.md`](release-notes/README.md).
