# Automatic updates

The NSIS installer, AppImage and Developer ID signed macOS app use electron-updater. BlizFlow checks at startup and every six hours when automatic updates are enabled. It verifies an Ed25519 signature on the release manifest before downloading. The updater verifies the downloaded file against the signed SHA-512 digest. Installation occurs on exit or when the user chooses Restart and install. A new installer must be installed once to receive this capability. Portable, MSI, tar.gz and Windows Store editions do not self-update.

## Publisher setup

The trusted public key is `main/update-public-key.pub`. Its private key is protected with Windows DPAPI for the current Windows user in `~/.blizflow-update-signing/key.dpapi`. Keep a secure recovery copy of the private key in a password manager. Losing it prevents signing further updates for existing installations. Never commit it or print it in CI logs.

To configure the protected GitHub Actions secret `BLIZFLOW_UPDATE_SIGNING_KEY`, export the key directly to your secret manager or GitHub CLI over a private terminal. For example, from `desktop-app` in PowerShell with an authenticated GitHub CLI

```powershell
node scripts/update-key.cjs export-ci | gh secret set BLIZFLOW_UPDATE_SIGNING_KEY --repo Subhan-Haider/BlizFlow
```

This sends the private key to the repository secret store. Review the repository and access controls before running it. Do not paste the output into chat. macOS tagged builds also require `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD` and `APPLE_TEAM_ID` secrets for signing and notarization. Protect release tags and restrict access to signing secrets. For approval gates, associate the workflow jobs with a protected GitHub environment.

## Prepare a release

1. Update the desktop version and changelog. Run tests and build on each target platform.
2. With authorization, create and push the matching `vX.Y.Z` tag. Tagged workflow builds sign update manifests. The workflow does not publish releases.
3. Download and extract the complete Windows artifact and each Unix artifact into one directory. From `desktop-app`, run `node scripts/assemble-updates.cjs <extracted-directory> <new-output-directory>` to verify and assemble the update assets. This requires the same version and public key as the build.
4. With explicit publishing approval, create the GitHub release with the matching tag and upload all assembled files, including YAML, signatures and blockmaps. Add other distribution files separately if desired. Publish the release only after verifying the assets.
5. Test an older installed build against a signed newer release on each platform. macOS requires a properly signed and notarized application. Linux AppImages must be writable by the user.

No update is installed from an unsigned manifest. A missing or invalid signature, missing release metadata, or a network failure leaves the existing app in place. Key rotation requires a trusted update carrying the new public key before retiring the old signing key.
