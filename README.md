# WenPad

WenPad is a writing app for Markdown, notes, code and config files. Open a file or a whole folder, format with a toolbar
you already know, and save straight back to the file it came from. It has git built in and can sync with GitHub.

- On Windows, get it from the [Microsoft Store](https://apps.microsoft.com/detail/9N5TJDKJHTXD).
- On Linux, install it with Flatpak:

      flatpak install --user https://emersio.github.io/packages/flatpak/wenpad.flatpakref

- On a Mac with Apple Silicon and macOS 14 or later, install it with [Homebrew](https://brew.sh). The app isn't
  notarized by Apple, so the cask clears the flag that would make macOS block it:

      brew install --cask emersio/tap/wenpad

WenPad has no accounts of its own; it can sign in to GitHub to sync repositories.

## What it does

- **Every save, in git.** In a folder that's a git repository, WenPad commits each save with a message that says what
  changed, and Version history lists each file's commits.
- **Sync with GitHub.** Sign in to GitHub to clone, sync and publish your repositories. Your files go to GitHub only
  when you sync or publish.
- **Write, then preview.** Format Markdown from the toolbar, then switch to Preview to read the finished page, with
  tables, math, diagrams and emoji. Preview never changes your source.
- **More than Markdown.** Plain text, JSON, YAML, HTML, CSS, JavaScript and TypeScript open with their own syntax
  colors.
- **Bring the whole folder.** Open a folder, find the file you need and save each one back where it came from.
- **Nothing gets lost.** Unsaved changes wait on your device until you save. Diff shows what changed since your last
  save, and version history keeps your recent saves so you can compare or restore them.
- **Works offline.** Everything except GitHub sign-in, clone, sync and publish works without a connection.

Your documents stay ordinary files that open in any other app.

## Development

You need Node.js 22.22.2+ or 24.15+, stable Rust, and:

- **Windows:** the Visual Studio Build Tools with the "Desktop development with C++" workload.
- **Linux:** `sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev librsvg2-dev libssl-dev xdg-utils`
- **macOS:** the Xcode Command Line Tools. The app needs macOS 14 on Apple Silicon.

```
npm ci
npm run tauri dev
```

### Checks

```
npm run typecheck
npm test
npm run build
node tools/check-contract.mjs
node tools/check-permissions.mjs
node tools/check-notices.mjs
cargo fmt --check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml
```

`THIRD_PARTY_NOTICES.txt` is regenerated with `node tools/notices.mjs`, which needs
[cargo-about](https://github.com/EmbarkStudios/cargo-about), when `package-lock.json` or `src-tauri/Cargo.lock`
changes; `node tools/check-notices.mjs` fails on a library it neither credits nor lists as not built. Its
hand-written attributions are kept in `tools/notices-preface.txt`.

### Packages

- **Windows:** `npm run tauri build` builds the exe, and `tools/package-msix.ps1` packs it into the MSIX for the
  Microsoft Store.
- **Linux:** [flatpak/README.md](flatpak/README.md) covers building, running and linting the Flatpak.
- **macOS:** `npx tauri build --target aarch64-apple-darwin --bundles app` builds the app. GitHub signs it ad hoc,
  and its cask in [emersio/homebrew-tap](https://github.com/emersio/homebrew-tap) installs it.

The pull request that raises the version builds all three, in `windows.yml`, `flatpak.yml` and `macos.yml`, and opens
each one. A version tag then runs `.github/workflows/publish.yml`, which publishes the Flatpak built from the same code
on GitHub Releases, adds the macOS app as `WenPad_x.y.z_macos.zip`, and updates the cask. The version lives in
`package.json`, and each release needs a matching `<release>` entry in the Flatpak metainfo.

### Layout

| Folder | Contents |
|---|---|
| `src/` | The app, in TypeScript: `documents/`, `editor/` with its Markdown parser, `sources/` for files and folders, `screens/`, `ui/` and `styles/`, and `native/`, the desktop page that adds git and GitHub |
| `src-tauri/` | The [Tauri](https://tauri.app) app, in Rust: files on disk, git, GitHub and the saved state |
| `website/` | The site at [wenpad.com](https://wenpad.com/) |

[ARCHITECTURE.md](ARCHITECTURE.md) maps every module, follows a user action through the code, and names the rules
the code keeps.

## License

WenPad's own code is released under the MIT License; see [LICENSE](LICENSE).

## Attribution

WenPad's editor incorporates and adapts source from TOAST UI Editor and its parser, together with material from other
open-source projects. Required copyright, license and attribution notices are in
[THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt). Its sections for the desktop app's libraries are generated with
[cargo-about](https://github.com/EmbarkStudios/cargo-about).
