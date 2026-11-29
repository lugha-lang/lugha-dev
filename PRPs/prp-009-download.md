## FEATURE: A Download page for lughac's ready-to-run archives, with Download in the header.

## OBJECTIVE
A visitor opens `/download` from the header, sees the archive for their system already picked, and
downloads it from the GitHub release. They can switch system, copy the SHA256, copy each install
command, see what else lughac needs on that system and the caveats of unsigned downloads, see every
archive in one table, and copy the command that verifies a download. The page is the Download
artboard on the canvas (https://claude.ai/artifact/M6vsrSiDskXzH4sFSQkD3n#artboard-Download),
approved by the owner on 2026-11-29.

## CONTEXT
- Read first: `services/ui-web/src/components/Header.astro`, `src/layouts/Site.astro`,
  `src/lib/copy.ts`, `src/content/site.ts` and `load.ts`, `src/components/examples/` (Copy code),
  `test/e2e/phone.spec.ts`, `test/e2e/a11y.spec.ts`, `docs/DESIGN.md`, `docs/CODE_STYLE.md`.
- Creates: `content/download/release.toml` (the release's data), `services/ui-web/src/content/release.ts`
  (reads and checks it), `src/pages/download.astro`, `src/components/download/` (the system picker
  and the copyable command box), `scripts/release.sh` (fills `release.toml` from a GitHub release),
  unit tests and an e2e spec.
- Changes: `Header.astro` (a fourth link), `copy.ts` (the page's copy), `site.ts` (loads the
  release), `phone.spec.ts` and `a11y.spec.ts` (the new page), DECISIONS.md (O12 resolved, core
  decision 5 amended), CLAUDE.md's SCOPE (five pages), CHANGELOG.md.
- Sources: `../lugha/README.md`'s Download section at v0.18.24 (systems, minimum versions, install
  and verify commands, what else each system needs, the unsigned caveats); the v0.18.24 release on
  GitHub (file names, sizes, `SHA256SUMS`); `../lugha` PRP-308 and PRP-309.
- Decisions: O12 (this PRP resolves it). No other open decision applies.

## REQUIREMENTS

### Must Do
- `/download`, in the site's layout, with Download in the header after Playground on every page
  (`aria-current` on its own page).
- The release's data comes from `content/download/release.toml`: version, date, and per archive its
  system, file name, size in bytes and SHA256. The build fails, listing every problem, when a field is
  missing, a SHA256 isn't 64 hex digits, a file name doesn't name the version, or a system is
  missing or repeated.
- `scripts/release.sh v0.18.24` writes `release.toml` from that release with `gh` (file names and sizes
  from the release's assets, checksums from its `SHA256SUMS`), so moving to a new release is one
  command and a commit.
- The page is complete without JavaScript: it renders with Linux x86-64 picked, every link works and
  the table lists every archive. With JavaScript, the system is guessed from the browser
  (`navigator.userAgentData.platform`, then `navigator.platform` and the user agent) and the picker
  switches system; an unknown or unsupported system keeps Linux x86-64.
- Download links go straight to the files on the GitHub release; the page itself makes no request to
  GitHub or anywhere else.
- Every command is in a code box with a Copy button that copies exactly that command (Copy → Copied,
  as Examples' Copy code). The SHA256 has one too.
- Phone width (390 px, `phone.spec.ts`): nothing runs off the side, the header included with its
  fifth item; the table scrolls in its own box.
- Colours, fonts and sizes from `docs/DESIGN.md`'s tokens.

### Must NOT Do
- No copy beyond CONTENT below (owner, 2026-11-29: the least, only when needed).
- No Lugha program on the page: "Start learning" links to Learn instead (no unrun code).
- No download served from this site, no mirror, no request to GitHub's API at page load or in the build:
  `release.toml` is the only source, so the build stays offline and reproducible.
- No change to the pinned `lughac` (`LUGHAC_REF`, `API_LUGHAC_REF`): that is its own chore.
- No new dependency.

## DESIGN
- `release.toml`:
  ```toml
  version = "0.18.24"
  date = "2026-11-29"

  [[archive]]
  system = "linux-x86_64"            # one of the five ids below, each once
  file = "lughac-0.18.24-x86_64-unknown-linux-gnu.tar.gz"
  size = 29774943
  sha256 = "0f2dfe50adb594c58a7d874108119a703cfe0dd3789a2df006ad7f4215ddc298"
  ```
  Systems: `linux-x86_64`, `linux-aarch64`, `macos-aarch64`, `windows-x86_64`, `windows-aarch64`.
  What each system's name, minimum version, install commands, needs and caveats are lives in
  `copy.ts` and `release.ts` keyed by these ids, since it changes with the README, not each release.
  Sizes are shown in MB to one decimal (29.8 MB).
- `release.ts`: `parseRelease(text): Result<Release, string[]>` (the content loader's pattern), and
  `installFor(release, system)`, giving the blocks of text and commands for a system.
- The picker and command boxes are one Svelte island; the table and everything else is static.
- Copy uses `navigator.clipboard.writeText`; when it isn't there or fails, the button stays "Copy" and
  the command stays selectable.
- Security: nothing submitted, no secrets. The page links to binaries; their integrity rests on the
  SHA256 and the attestation command shown, both from the release.

## CONTENT
For the owner to approve word for word (as on the artboard, 2026-11-29):

- Header link: `Download`; on a phone, the menu button's name: `Menu`. Page title: `Download · Lugha`. Heading: `Download lughac`.
- Under it: `0.18.24` · `29 November 2026` · `Release notes` (a link to the release on GitHub).
- System buttons: `Linux x86-64`, `Linux ARM64`, `Mac`, `Windows x64`, `Windows ARM64`.
- Button: `Download for {system}`. Under it: `{file}` and `{size} · {runs on}`, where runs on is
  `glibc 2.35+` (both Linux), `Apple Silicon, macOS 14.4+`, `Windows 10+`, `Windows 11`.
- `SHA256` with `Copy` / `Copied`.
- `Install`. Linux and Mac: one box, no sentences:
  ```
  sha256sum --ignore-missing -c SHA256SUMS      (Mac: shasum -a 256 --ignore-missing -c SHA256SUMS)
  tar xzf lughac-0.18.24-{target}.tar.gz
  export PATH="$PWD/lughac-0.18.24-{target}:$PATH"
  lughac --version
  ```
  Windows: `Unzip it and add the folder to PATH.`, then `Get-ChildItem -Recurse | Unblock-File`.
- `Also needed` (Linux and Mac only). Linux: `build-essential, and libssl-dev for std.tls and
  std.crypto.` Mac: `Xcode's command-line tools, and for TLS:` then `brew install openssl@3`.
- `Not signed yet` (Mac and Windows only). Mac: `If macOS won't open it:` then
  `xattr -dr com.apple.quarantine lughac-0.18.24-aarch64-apple-darwin`. Windows: `If Smart App Control
  is on, lughac won't run at all.`
- `All downloads`: a table, `System`, `File`, `Size`, `SHA256` (first 16 digits and …).
- `Verify`: `gh attestation verify {picked file} -R lugha-lang/lugha`, then a `SHA256SUMS` link.
- `Start learning` (to Learn).

## ANSWERS (owner, 2026-11-29)
Approved with the recommended answer to each question below. Question 3's fallback wasn't enough:
with smaller links the header was still about 35 px too wide at 390 px, so the owner chose a menu.
On a phone the four page links sit behind a `Menu` button (`aria-expanded`, closes on Escape or a
click elsewhere); without JavaScript they stay in the header. Long commands wrap rather than scroll,
so nothing in a command box needs the keyboard to reach it.

## OPEN QUESTIONS (each with the recommended answer)
1. **Where the release's data comes from:** `content/download/release.toml`, written by
   `scripts/release.sh` from the release you choose and committed. *(Recommended. The alternative,
   reading GitHub in every build, makes builds depend on the network.)*
2. **Which release the page offers:** the newest one, set by you with `scripts/release.sh`, even while
   lessons are checked against the pinned 0.18.2. *(Recommended; moving the pin forward is the
   separate chore discussed on 2026-11-29. Until then a learner's local lughac is newer than the
   site's.)*
3. **The header at phone width:** five items may not fit 390 px. If they don't, the nav's gap and size
   shrink on phones first (14 → 12 px, 16 → 15 px); if it still doesn't fit, I stop and bring you
   options rather than pick one. *(Recommended.)*
4. **The `/content/v1/` bundle:** leave the release out until `services/ui-rk` needs it.
   *(Recommended.)*

## TESTS
- [ ] `parseRelease`: a good file; each error (missing field, bad SHA256, file not naming the version,
  a missing or repeated system, a size that isn't a positive whole number), all listed at once.
- [ ] `installFor`: each system's blocks and commands, with the version and target filled in.
- [ ] Size formatting: 29774943 → `29.8 MB`, 143969075 → `144.0 MB`.
- [ ] The system guess: each platform string to its system, and unknown to Linux x86-64.
- [ ] e2e: the header's Download link reaches `/download` from every page; switching system changes the
  button, file, install and side box; Copy copies the command (clipboard permission granted);
  without JavaScript the page shows Linux x86-64 and the table.
- [ ] e2e: `/download` fits 390 px and passes axe; every page's header still fits 390 px.

## ACCEPTANCE
- [ ] `/download` matches the artboard, with the copy above and the data from `release.toml`.
- [ ] `npm test`, `npm run check`, `npm run build` and `npm run e2e` pass in `services/ui-web`; the API's
  tests and the content suite still pass (untouched, run per "done").
- [ ] For the owner, by eye: `/download` on a computer and a phone, each system, each Copy button, the
  header on every page at phone width.
