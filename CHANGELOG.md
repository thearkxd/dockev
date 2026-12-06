# Changelog

All notable changes to Dockev will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.1.0] - 2026-12-06

### Added

- Launch at login (Settings → General): Dockev starts hidden in the tray when you sign in
- Automatic updates from GitHub Releases (electron-updater): background download, "Restart & update" prompt, Settings → Updates, tray "Check for updates"
- New minimal "Graphite" design across the app (list/grid views, pinned favorites, calmer detail page)
- Command palette with ranking, recent projects and commands (`Ctrl/Cmd+K`)
- Favorites, archive (as a project flag), personal notes per project
- Keyboard navigation: `↵` open, `Ctrl+↵` terminal, `⇧↵` details, `1–9` open with nth IDE
- Drag & drop a folder onto the window to add it
- Missing-folder detection with "Relink folder"
- Git: untracked/staged/conflicted files, ahead/behind, detached HEAD, "Trust folder" for dubious-ownership repos
- Rendered README (GitHub-flavored markdown)
- Live install output and real exit status for dependency installs; bun support
- Backup/restore (projects + settings) in Settings
- Content-Security-Policy for packaged builds; fonts and icons bundled offline

### Changed

- Main process rewritten in TypeScript (compiled with tsc); sandboxed renderer and validated IPC
- Launching IDEs/terminals no longer goes through a shell (fixes paths with spaces and `.cmd` shims on Windows)
- Folder moves verify the copy before deleting the source; cross-drive moves supported
- Settings save automatically; "last opened" is updated for every launch path (app, widget, tray)
- Widget reads the shared library read-only (no more overwriting the main window's data)

### Removed

- Light/system theme (never fully implemented)
- "Archived" category (replaced by the archive flag; migrated automatically)
- lucide-react dependency

### Fixed

- Module paths were joined incorrectly on Windows
- Tests failed on recent Node versions (in-memory localStorage in test setup)
- Widget background is translucent again

## [1.0.1]

### Fixed

- Packaging fixes

## [1.0.0] - 2026-01-01

### Added

- **Production Ready**: Full build configuration for Windows, macOS, and Linux
- **Single Instance Lock**: Stables app behavior by preventing multiple instances
- **Minimize to Tray**: Keeps the app accessible via system tray instead of fully quitting
- **Performance Improvements**: Optimized widget loading and state persistence

## [0.2.0]

### Added

- **Desktop Widget**: Quick access overlay with `Alt+D` shortcut
- **Widget Quick Actions**: Search projects, open in Terminal/Folder
- **Widget Pinning**: Ability to pin the widget to the desktop
- **Settings Integration**: "Open Widget" button in Settings page
- **Persisted State**: Widget saves and restores its position
- Project description field
- Custom project colors
- Light/dark theme support
- Default package manager selection in settings
- OS-specific dev server commands (Windows, macOS, Linux)
- Module management features (edit, merge, custom dev server commands)
- Project color customization
- Individual module node_modules checking and installation

### Changed

- **Branding**: Updated application icons and logos
- Improved project card UI
- Enhanced module detection
- Better error handling

### Fixed

- Package.json path resolution for module installations
- Project folder deletion after move operation
- Module path handling improvements

## [0.1.0]

### Added

- Initial release
- Project management (add, edit, delete, organize)
- Multi-IDE support (VS Code, Cursor, WebStorm, Terminal)
- Spotlight search (Cmd/Ctrl + K)
- Git integration (status, branches, commits, diffs)
- Multi-module project support
- Technology stack detection
- Project statistics and insights
- Customizable dev server commands
- Environment variables support
- Project categorization and tagging
- Context menus for quick actions
- Settings page with IDE management
- Auto tech-stack detection

[Unreleased]: https://github.com/thearkxd/dockev/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/thearkxd/dockev/releases/tag/v0.1.0
