# Architecture

WenPad is a Tauri 2 desktop app for writing Markdown and other text files, with git and GitHub for folders that are
repositories. It has two halves that ship together in one binary:

- **`src/`**, the page, written in TypeScript and built by Vite from `src/native/index.html` into `dist-desktop/`.
  It draws the window, edits the text and keeps each open document's draft.
- **`src-tauri/`**, the Rust core. It owns the disk, the page's saved state, git (through libgit2), the GitHub
  sign-in and its token, the native dialogs, and all network traffic of git and GitHub.

The page reaches the core only through the commands registered in `src-tauri/src/main.rs`. Its capability file
(`src-tauri/capabilities/default.json`) grants `core:default` plus closing the window and full screen, and no
permission of the file, dialog or opener plugins, so every path the page names goes through WenPad's own commands.
The CSP in `tauri.conf.json` allows the app's own scripts, and connections only to itself and the IPC origins; images
may load from anywhere.

```mermaid
flowchart LR
  subgraph Page["Page · src/"]
    E["editor/ controller"] --> S["documents/session.ts"]
    S --> D["documents/drafts.ts autosave"]
    SV["saving.ts"] --> SRC["sources/ folder · single file"]
    N["native/*"] --> SV
    D --> ST["documents/store.ts"]
    SRC --> DK["sources/disk.ts"]
    N --> W["native/git.ts · github.ts"]
  end
  ST -->|"state_*"| STATE["state.rs"] --> SD[("app data: state/")]
  DK -->|"files_*"| FILES["main.rs path checks · files.rs"] --> FS[("writer's files")]
  W -->|"git_* · github_*"| GIT["git/*"] --> FS
  W -->|"github_*"| GH["github.rs"] --> API["github.com · api.github.com"]
  GIT --> REM["HTTPS remotes"]
  GH --> CRED[("system credential store")]
  FILES -. "event: open-files" .-> N
```

## Module map

### Rust core: `src-tauri/src/`

| File | What it owns |
|---|---|
| `main.rs` | Builds the app: plugins (single instance, dialog, file, persisted scope, opener), the command list, the window, and on macOS the menu, whose Quit closes the window so the page asks about unsaved changes. Every file and git command that takes a path resolves it against the file plugin's scope (`reach`, `reach_new`, `reach_written`); a dialog pick or a file handed to WenPad by the system widens that scope, and the persisted-scope plugin keeps it across restarts. The window gets the saved theme before it paints, has no browser accelerator keys, loads only WenPad's own pages, and opens other links in the system's browser. |
| `state.rs` | The page's saved state: five stores (`documents`, `preferences`, `sources`, `versions`, `version-bodies`), one JSON file per row under the app data folder's `state/`, named by the key in hex. `change` applies a set of row writes and deletions, unless an expectation on one row's field fails first. `rename_fields` runs at startup and rewrites saved rows whose fields still use British spellings (`favourite`, `capitalise`, `homeFavourites*`) to the names the page reads. `theme_script` hands the page its saved theme. |
| `files.rs` | A file's version (git's blob id of its bytes), `write_if`, which writes only when the file still has the expected version, folder listing (without `.git`), and preparing a Save As target. |
| `failure.rs` | Why a network command ended: `signIn`, `refused`, `offline` or a message. None carries the token. |
| `github.rs` | GitHub: the device-flow sign-in, the account, its repositories, and creating a repository. It keeps the token in memory and in the system's credential store: Credential Manager on Windows; the login Keychain on macOS; on Linux, a keyring file encrypted with the key the Secret portal gives, without which the sign-in lasts until WenPad quits. |
| `webview.rs` | Window settings: on Windows, the frame's dark mode and colors; on Linux, spellcheck in the user's languages. On macOS the title bar follows the system's appearance. |
| `git.rs` | The git module's root and its public names. |
| `git/repository.rs` | Finding repositories at a folder and directly inside it, opening one only when its working folder and git data lie where WenPad may reach, starting one (on `init.defaultBranch`, otherwise `main`, with `.gitignore` lines for what the writer leaves out), and detecting hooks and filters libgit2 doesn't run. |
| `git/commit.rs` | Committing exactly the paths WenPad saved. |
| `git/history.rs` | A file's commits, newest first, and its bytes at a commit. |
| `git/clone.rs` | Cloning an `https://` address into a new folder named after the repository, with progress and cancel. A failed or canceled clone removes the folder it made. |
| `git/remote.rs` | Credentials and redirects for git's HTTPS, and classifying a remote's failure. |
| `git/sync.rs` | Sync: the remote state, fetch and the plan it reports, the merge or fast-forward, the push, and Publish. |
| `git/testing.rs` | Test folders and repositories, with git's machine-wide and user-wide settings pointed at an empty folder. |

### Frontend: `src/`

| Path | What it owns |
|---|---|
| `native/index.html`, `native/main.ts` | The page's entry. `main.ts` hands the desktop additions to `start()` through `extensions.ts`, colors the window frame, asks before quitting, and takes the files the system asked WenPad to open. |
| `native/git.ts`, `native/github.ts` | One wrapper per git and GitHub command, each replaceable by a stand-in for tests. None hands the page the token. |
| `native/save.ts`, `save-dialog.ts`, `messages.ts` | Saving in a repository: the save dialog with a commit message per repository, built from the changed files and Markdown sections, then the commit. Renames, moves, deletions and first saves commit at once. |
| `native/sync.ts`, `conflicts.ts`, `publish.ts` | Sync and Publish to GitHub, and the choice of side for files both sides changed. |
| `native/clone.ts`, `sign-in.ts`, `account.ts` | Clone repository, the device-flow sign-in dialog, and the account button. |
| `native/history.ts`, `folder.ts`, `repositories.ts`, `files.ts`, `quit.ts` | A repository file's Version history from its commits, starting a repository, which repository holds a file, disk paths for display, and the quit prompt. |
| `documents/` | Open documents: `session.ts` (the source, its revision and undo history), `drafts.ts` (draft rows, autosave, backups), `versions.ts` (Version history kept in the app), `store.ts` (the only caller of the `state_*` commands), file types, save state and labels. |
| `editor/` | The editor: `controller.ts` and `markdown-editor.ts` (ProseMirror, one paragraph per source line), source commands and projection, the preview with its on-demand diagrams, math, emoji and front matter, find, and diff. `editor/parser/` is the CommonMark and GFM parser and HTML renderer adapted from TOAST UI Editor; `editor/sanitizer/` is the DOMPurify configuration every preview passes through. |
| `sources/` | Where documents come from: a folder (`folder.ts`) or a file opened on its own (`single-file.ts`), the registry of remembered sources, folder search, and `disk.ts`, the only caller of the `files_*` commands. `version.ts` computes the blob id in the page. |
| `screens/` | Home, the workspace with its commands and its folder wiring (Folder panel, images, relative links), the open-files list, and printing. |
| `ui/` | Shared view parts: DOM helpers, menus, the toolbar, dialogs, the folder panel, the find bar, Version history, the changed-on-disk choices, Help and Preferences, and a local Tabler icon subset. |
| `styles/`, `style.css`, `base.css` | The stylesheets: `style.css` imports `base.css` (palette and base elements, which the website copies) and one file per area. |
| `app.ts`, `saving.ts`, `open-documents.ts` | Starting and routing, file commands, and discarding drafts; writing a document to its file; the open documents and reconciling them with the disk. |
| `extensions.ts`, `preferences.ts`, `signal.ts` | The hooks the desktop page fills in, device preferences (one row in the `preferences` store), and a small listener set. |

### Around them

| Path | What it is |
|---|---|
| `tools/check-contract.mjs` | Checks that invoked commands, the `generate_handler!` list and the `#[tauri::command]` functions match, that each call passes the arguments its command takes, and that emitted and listened events match. |
| `tools/check-permissions.mjs` | After a build, checks that every Tauri API the page calls is allowed by `src-tauri/capabilities`. |
| `tools/notices.mjs`, `tools/check-notices.mjs`, `tools/notices-preface.txt`, `tools/notices-extra.mjs`, `src-tauri/about.toml` | `THIRD_PARTY_NOTICES.txt`: the script generates it, with cargo-about for the Rust libraries and `notices-extra.mjs` for the OpenSSL built into the macOS app; the check fails when `package-lock.json` or `Cargo.lock` holds a library it neither credits nor lists as not built. |
| `.github/workflows/ci.yml` | The tests. On every pull request, `check` runs the contract and notices checks, `cargo fmt --check`, the type checks and `npm test`. `test-linux`, `test-windows` and `test-macos` build the page and run `cargo test` on a pull request that changes the version or comes from outside the project, such as Dependabot's, and when started by hand; `test-linux` also runs the permissions check. |
| `.github/workflows/windows.yml` | On release pull requests, which add a `<release>` entry to the Flatpak metainfo, and when started by hand: builds the Windows exe and the MSIX (attached to the run), then opens the app from the MSIX and checks that it stays open. |
| `.github/workflows/macos.yml` | On release pull requests and when started by hand: builds the Apple Silicon app and checks its architecture, minimum macOS version and icon. The app is signed ad hoc on Linux with rcodesign, then checked, installed through its Homebrew cask and opened on macOS. |
| `.github/workflows/publish.yml` | On version tags: checks the tag against `package.json`, finds the pull request runs that built the same tree, through `tools/find-run.sh`, attaches their Flatpak bundle to the GitHub Release, and starts `publish.yml` in the packages repository. It refuses when the Flatpak or the MSIX is missing. A job of its own adds the macOS zip, then starts `bump.yml` in `emersio/homebrew-tap`, which points the Homebrew cask at it. |
| `.github/workflows/flatpak.yml` | Builds and lints the Flatpak bundle, then installs it and checks that it stays open, on release pull requests, on others that change the Flatpak's own files, and when started by hand. |
| `tools/package-msix.ps1`, `Package.appxmanifest`, `Assets/` | Microsoft Store packaging: an unsigned MSIX from the release build. |
| `flatpak/`, `tools/flatpak-cargo-sources.sh`, `tools/flatpak-node-sources.sh` | The Flatpak `com.wenpad.wenpad` on the GNOME runtime: manifest, desktop file, metainfo and lint exceptions, and the scripts that list every crate and npm package as a source for the offline build. Its only filesystem permission is `~/.gitconfig`, read-only; files come through the portals. |
| `website/` | The website, published by `pages.yml` with `THIRD_PARTY_NOTICES.txt` added. |

## From a keystroke to disk

**Typing.** The controller turns each accepted ProseMirror edit into a source edit and applies it to the document's
`DocumentSession`, which raises the revision and notifies its listeners. The document's `DraftAutosave` schedules a
store 500 ms after the last change, and at most 2 s after the first. It writes the whole draft row (source, revision,
title, type, and the saved baseline) through `store.change`, expecting the stored row's `storageRevision` to be the one
it last wrote. In Rust, `State::change` takes its lock, checks the expectation, and writes each row through a temporary
file, fsync and rename. A failed expectation writes nothing and leaves autosave in `conflict`, holding the text.

**Save.** `saving.ts` encodes the current source and writes it through its source to `files_write`, with the version
the page last read or saved as `expected`. `main.rs` checks the path, then holds the `Writing` lock across the check
and the write. `files::write_if` reads the file, compares its blob id with `expected`, and writes in place only when
they match; otherwise it returns `conflict` with the disk's version, and the page offers to compare, use the disk's
text, keep its own, save as, or overwrite. Save As and overwrite send no expected version. After a write, the page
records the new baseline in the draft and a version in the `versions` store. The draft row stays until the writer
discards its changes, removes it from Home, or deletes its file.

**In a repository.** The desktop page's `saveAll` groups the documents by repository and shows the save dialog with a
message for each. It writes each file as above, then calls `git_commit` with the written paths. `git::commit` refuses,
changing nothing, when git is set to sign commits, another tool left an operation part-way, the head is detached, or
git has no name and email (the page then asks once and keeps the answer). It commits only the given paths, leaving
anything else staged out of the commit, and leaves out files under Git LFS or another filter, ignored new files, and
workflow files the sign-in may not push.

## Events

These go from the core to the page. `tools/check-contract.mjs` checks that every emitted event is listened to, and
reports one.

| Event | Emitted by | Payload |
|---|---|---|
| `open-files` | `main.rs`, when a second launch hands files over (the single-instance plugin's callback) or, on macOS, when Finder opens files with WenPad (`RunEvent::Opened`) | None. The page then takes the waiting paths with `opened_files`. |

Clone progress does not use an event: `git_clone` sends each step over a Tauri `Channel`, once per percent per phase.

## Saving safely and GitHub

**Versions are git blob ids.** The page (`sources/version.ts`) and the core (`files::version`) both compute a file's
version as git's blob id of its bytes, so a write's check compares the same value the page took when it read.

**Drafts outlive saves.** Every open document's text lives in its draft row, which survives restarts and failed
saves. A document closes only once its draft is stored, and closing one with unsaved changes, or one that exists only
in the app, asks whether to save or discard. Closing the window asks about files with unsaved changes; documents only
in the app stay as drafts. The drafts can be exported as a zip and imported, never replacing a draft with the same id.

**Version history.** For a file in a repository, Version history lists its commits (`git_log`, `git_show`). For other
files it lists the versions the app recorded on opening and on saving, at most 20 per file and 50 MB in all, oldest
removed first.

**Sign-in.** `github_device_code` asks `github.com/login/device/code` for a code under WenPad's public client ID, with
the `repo` scope and `workflow` when asked; `github_device_wait` polls for the token at GitHub's interval. The token
goes into the credential store with the account's login, avatar and scopes; the page receives only the account.
Sign-out forgets it on this computer. When GitHub refuses the token, answering 401 to an API request or refusing it
during git's network work, the core forgets the sign-in.

**Clone, Sync and Publish.** Clone takes only `https://` addresses. Sync first saves the repository's unsaved files,
then `git_fetch` fetches the upstream branch and reports a plan without touching the folder: up to date, fast-forward,
merge with the conflicting paths, publish, or stopped. `git_sync` applies it with the writer's side for each conflict,
writes the result through a safe checkout, and pushes. Publish creates the repository through the API, adds it as
`origin`, pushes the branch and sets its upstream.

## Invariants

| Name | Rule | Enforced in |
|---|---|---|
| **PATHS-IN-SCOPE** | A file or git command acts only on a path whose real location lies in a file or folder the writer picked or the system handed over. A path that doesn't exist is refused unless its folder is reachable and its last part is a plain name. A repository opens only when its working folder is that folder and its git data is reachable. | `main.rs` `reach`, `reach_new`, `reach_written`, `repository_in`; `git::repository::open` |
| **WRITE-WHAT-WAS-READ** | A save overwrites a file only while it still holds the version the page read or last saved; two writes can't both pass the check. | `files::write_if`; `main.rs` `files_write` and `Writing`; `saving.ts` `writeFile` |
| **DRAFT-CHECKED-WRITE** | A draft is stored only over the row it last wrote; a failed expectation writes nothing. Rows are replaced through a temporary file, fsync and rename. | `State::change`, `State::write`; `drafts.ts` `saveDraft` |
| **DRAFT-UNTIL-DISCARDED** | Saving never deletes a draft. Only discarding, removing from Home, or deleting the file does. | `app.ts` (`deleteDraft`, `deleteDraftsAt`) |
| **TOKEN-IN-CORE** | The token never reaches the page. It goes only to `github.com` and `api.github.com` over HTTPS with no redirects followed, and git sends it only to addresses starting `https://github.com/`, also following no redirects. | `github.rs` `client`, `api`; `git::remote` `login_for`, `callbacks`, `fetch_options`; `git::sync` `push` |
| **PAGE-CONFINED** | The page connects to nothing but itself and IPC; only images load from elsewhere. The window loads no page but WenPad's own, and hands other links to the system. | CSP in `tauri.conf.json`; `main.rs` `own`, `on_navigation`, `on_new_window` |
| **SYNC-SETTLES-FIRST** | Sync stops, changing nothing, when another tool left an operation part-way, incoming files are under a filter or changed and uncommitted, or a merge would need a signed commit. The folder changes only through a safe checkout once the result is settled. | `git::sync` `plan`, `advance`, `sync` |
| **COMMIT-ONLY-SAVED** | A commit holds only the paths WenPad saved, each inside the repository. | `git::commit` |
| **SHARED-CODE-BOUNDARY** | Code outside `src/native/` imports nothing from it, and reaches Tauri only through `sources/disk.ts` and `documents/store.ts`. | `tests/boundary.test.ts` |
| **SANITIZED-PREVIEW** | Rendered Markdown passes through DOMPurify, without scripts, forms, frames, styles or `srcdoc`. | `editor/preview.ts`, `editor/sanitizer/htmlSanitizer.ts` |

## Testing

- **`npm test`** runs Vitest over `tests/`, in Node with jsdom where a test asks for it. The stand-ins replace the
  core: `tests/store-stand-in.ts` keeps rows through JSON and applies a change only when its expectation holds, as
  `state.rs` does; `tests/disk-stand-in.ts` holds files under a Windows-style root and answers dialogs in turn;
  `tests/native/stand-ins.ts` stands in for git and GitHub. The CommonMark parser keeps its own spec tests under
  `tests/editor/parser/`. `npm run typecheck` type-checks `src/` and `tests/`.
- **`cargo test`** covers the core: path checks in `main.rs`, `state.rs` (including `rename_fields`), `files.rs`, and
  `github.rs`'s parsing and redirect refusal. The git tests run against real repositories, with a bare repository
  standing in for GitHub, and against a local server that answers with a redirect.
- **`tools/check-contract.mjs`**, **`tools/check-permissions.mjs`** and **`tools/check-notices.mjs`** keep the two
  halves wired, the capabilities sufficient, and the notices complete.
