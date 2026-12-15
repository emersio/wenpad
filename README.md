# WenPad

WenPad is a writing app for Markdown, notes, code and config files. Open a file or a whole folder, format with a toolbar you already know, and save straight back to the file it came from. It has git built in and can sync with GitHub.

- On Windows, get it from the [Microsoft Store](https://apps.microsoft.com/detail/9N5TJDKJHTXD).
- On Linux, install it with Flatpak:

      flatpak install --user https://emersio.github.io/packages/flatpak/wenpad.flatpakref

WenPad has no accounts of its own; it can sign in to GitHub to sync repositories.

## What it does

- **Every save, in git.** In a folder that's a git repository, WenPad commits each save with a message that says what changed, and Version history lists each file's commits.
- **Sync with GitHub.** Sign in to GitHub to clone, sync and publish your repositories. Your files go to GitHub only when you sync or publish.
- **Write, then preview.** Format Markdown from the toolbar, then switch to Preview to read the finished page, with tables, maths, diagrams and emoji. Preview never changes your source.
- **More than Markdown.** Plain text, JSON, YAML, HTML, CSS, JavaScript and TypeScript open with their own syntax colours.
- **Bring the whole folder.** Open a folder, find the file you need and save each one back where it came from.
- **Nothing gets lost.** Unsaved changes wait on your device until you save. Diff shows what changed since your last save, and version history keeps your recent saves so you can compare or restore them.
- **Works offline.** Everything except GitHub sign-in, clone, sync and publish works without a connection.

Your documents stay ordinary files that open in any other app.

## Development

Requires Node.js 22.22.2+ or 24.15+ and npm.

    npm ci
    npm run dev

### Checks

    npm run typecheck
    npm test
    npm run build
    node tools/check-contract.mjs
    node tools/check-permissions.mjs
    node tools/check-notices.mjs
    cargo fmt --check --manifest-path src-tauri/Cargo.toml
    cargo test --manifest-path src-tauri/Cargo.toml

`npm test` runs the Vitest suite. The cargo checks need the desktop app's prerequisites below.

### Website

The website is the static `website/` folder, with no build step: serve it with any static server to look at it.
`.github/workflows/pages.yml` deploys it to GitHub Pages when it changes on `main`, adding the third-party notices.

### Desktop app

The app in `src/` runs in a [Tauri](https://tauri.app) window, with git and GitHub added in `src/native/` and
`src-tauri/`.
It needs Rust; on Windows also the Visual Studio Build Tools (C++), and on Linux Tauri's system packages
(`libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev librsvg2-dev libssl-dev xdg-utils`).

    npm run tauri dev

`npm run tauri build` builds the Windows exe, and `tools/package-msix.ps1` packs it into the MSIX for the
Microsoft Store. [flatpak/README.md](flatpak/README.md) covers building the Flatpak. A version tag runs
`.github/workflows/release.yml`: the version lives in `package.json`, and each release needs a matching
`<release>` entry in the Flatpak metainfo.

`THIRD_PARTY_NOTICES.txt` is regenerated with `node tools/notices.mjs`, which needs
[cargo-about](https://github.com/EmbarkStudios/cargo-about), when `package-lock.json` or `src-tauri/Cargo.lock`
changes; `node tools/check-notices.mjs` fails on a library it neither credits nor lists as not built. Its
hand-written attributions are kept in `tools/notices-preface.txt`.

## Licence

WenPad's own code is released under the MIT Licence; see [LICENSE](LICENSE).

## Attribution

WenPad's editor incorporates and adapts source from TOAST UI Editor and its parser, together with material from other open-source projects. Required copyright, licence and attribution notices are in [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt). Its sections for the desktop app's libraries are generated with [cargo-about](https://github.com/EmbarkStudios/cargo-about).
