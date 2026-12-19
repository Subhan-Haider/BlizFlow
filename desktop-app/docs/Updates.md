# Automatic updates

The NSIS installer, AppImage and Developer ID signed macOS app use electron-updater. BlizFlow checks at startup and every six hours when automatic updates are enabled. It verifies an Ed25519 signature on the release manifest before downloading. The updater verifies the downloaded file against the signed SHA-512 digest. Installation occurs on exit or when the user chooses Restart and install. A new installer must be installed once to receive this capability. Portable, MSI, tar.gz and Windows Store editions do not self-update.

## Publisher setup

The trusted public key is `main/update-public-key.pub`. Its private key is protected with Windows DPAPI for the current Windows user in `~/.blizflow-update-signing/key.dpapi`. Keep a secure recovery copy of the private key in a password manager. Losing it prevents signing further updates for existing installations. Never commit it or print it in CI logs.

To configure the protected GitHub Actions secret `BLIZFLOW_UPDATE_SIGNING_KEY`, export the key directly to your secret manager or GitHub CLI over a private terminal. For example, from `desktop-app` in PowerShell with an authenticated GitHub CLI

```powershell
node scripts/update-key.cjs export-ci | gh secret set BLIZFLOW_UPDATE_SIGNING_KEY --repo Subhan-Haider/BlizFlow
```

This sends the private key to the repository secret store. Review the repository and access controls before running it. Do not paste the output into chat. macOS tagged builds also require `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD` and `APPLE_TEAM_ID` secrets for signing and notarization. Protect release tags and restrict access to signing secrets. For approval gates, associate the workflow jobs with a protected GitHub environment.

## Automatic releases

Update `desktop-app/package.json`, its lockfile and `CHANGELOG.md` for each stable version. After the change reaches `main` in `Subhan-Haider/BlizFlow`, the Desktop workflow builds and tests Windows, Linux and both macOS architectures. If the version is newer than all existing stable tags, it signs the update manifests, verifies the assembled assets, creates the matching `vX.Y.Z` tag and publishes the GitHub release. Existing releases and tags are never replaced. Feature branches, pull requests and forks only build artifacts. An explicitly pushed matching version tag also runs the release workflow.

The workflow needs repository Actions write permission and the `BLIZFLOW_UPDATE_SIGNING_KEY` secret. The macOS signing secrets are optional for packaging, but Developer ID signing and notarization are required for macOS self-updates. Without those secrets the macOS packages are unsigned and may be restricted by Gatekeeper. Windows signing requires separately configured publisher credentials. Release publication waits for every build and verifies GitHub's asset digests. A failed upload can be retried from the workflow run while its artifacts remain available.

Test an older installed build against a signed newer release on each platform. Linux AppImages must be writable by the user. Store, MSI, portable and tar.gz editions use their original distribution channels.

On Windows x64, `npm run test:updates:live` checks the live GitHub feed and verifies its signed manifest in an isolated Electron process. Add `-- --download` to download and checksum the installer without installing it. The temporary cache is removed after the test. This test requires internet access and downloads the full installer when requested.

No update is installed from an unsigned manifest. A missing or invalid signature, missing release metadata, or a network failure leaves the existing app in place. Key rotation requires a trusted update carrying the new public key before retiring the old signing key.
