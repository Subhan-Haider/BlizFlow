# Developer guide

Use Node 24 and npm on the target operating system. Run from desktop-app. Do not copy the website environment or private credentials.

- Install with `npm ci` then `node node_modules/electron/install.js`.
- Run `npm start` to launch the desktop process. Run `npm test` and `npm run smoke`. Set VISUAL=1 for layout captures and run `node tests/contact.cjs` for overview sheets.
- On Linux, install and unlock a Secret Service keyring such as GNOME Keyring before starting the app. On macOS, allow access to the login Keychain when prompted. Use a stable signed identity for production macOS builds.
- On Linux or macOS run `npm run release:unix` to build for the host architecture. Linux produces AppImage and tar.gz packages. macOS produces DMG and ZIP packages. Checksums and packages are staged in `dist/unix-release`. Build on the target OS. Automated builds are unsigned and do not publish.
- Build with `./scripts/release.ps1`. The script installs dependencies, audits at high severity, tests, creates Windows packages, loads packaged resources for integration tests and generates the ZIP and checksums. Publishing is disabled. The GitHub Actions workflow is local until the branch is pushed with approval.
- For a locked output directory use `node scripts/package.cjs --win nsis portable msi --x64 --config.directories.output=dist/candidate --config.compression=store` after preparing the UI. Set BLIZ_DIST=dist/candidate for `./scripts/release.ps1 -ExistingBuild -SkipInstall`.
- The main process in main/index.cjs owns windows, local identity, menu dispatch and IPC. main/vault.cjs owns SQLite. Only the local window receives preload capabilities. The build bundles renderer modules and a separate export worker. See cloud/README.md for the separate website connector deployment. Use staging accounts first.
- Obtain a publisher certificate and trusted timestamping, configure protected CI signing credentials outside Git, and verify all installed executables and installers before publishing. Require signed metadata and payload verification before enabling unattended updates. No release upload action is configured.

Use git log --oneline -- desktop-app .github/workflows/desktop.yml for the current local history. The branch is feature/desktop-app. No production deployment is part of the build.

## Download builds from GitHub

Open Actions, select BlizFlow Desktop and run the workflow on the branch containing it. Download BlizFlow-Setup-windows-x64, BlizFlow-Portable-windows-x64, BlizFlow-linux-x64, BlizFlow-mac-arm64 or BlizFlow-mac-x64 from Artifacts after the corresponding job succeeds. Extract the archive first. The full Windows release artifact includes the MSI, documentation and checksums. Artifacts expire according to the workflow retention settings.

