# BlizFlow Desktop 2.2.0

Desktop release candidate for Windows, Linux and macOS. Review [verification and limitations](docs/Verification.md) before using business data. Linux and macOS packages require native verification and are unsigned.

## Installation

### Windows

1. Close earlier copies and save a backup with the existing app. Keep the original Windows profile and app data. Do not install the MSI and Setup editions alongside one another.
2. For a guided per-user installation run BlizFlow-Setup.exe. Review the MIT license, choose the folder and complete the wizard. Alternatively run BlizFlow-Portable.exe or extract the full Windows ZIP and launch BlizFlow.exe with its supporting files.
3. Use Settings → Apps → Installed apps for removal. The installer is configured to retain business data. Verify a backup before uninstalling. No certificates are bundled. Do not disable Windows security or run unknown binaries.
4. Use SHA256SUMS.txt to check that the staged files match the local build. A checksum cannot authenticate a publisher.

### Linux

Download the Linux AppImage or extract the tar.gz and launch `blizflow` from the extracted directory. For AppImage, mark the file executable in file properties or with `chmod +x BlizFlow-*.AppImage`, then launch it. Some distributions require FUSE for AppImage mounting. A running, unlocked Secret Service keyring is required for encrypted storage. Desktop notifications, printing and tray support depend on the desktop environment.

### macOS

Open the DMG and drag BlizFlow into Applications, or extract the ZIP. Separate automated builds target Apple silicon and Intel Macs. The builds are unsigned and unnotarized, so Gatekeeper may restrict launching them. Obtain a signed and notarized build from a trusted publisher for distribution.

Linux and macOS packages are produced by the BlizFlow Desktop GitHub Actions workflow. Download the platform artifact and extract the Actions archive first.

## Automatic updates

NSIS installations, Linux AppImages and Developer ID signed macOS applications check for signed updates at startup and every six hours. A verified update downloads in the background and installs when BlizFlow closes. Use Help, Check for updates to restart sooner. Turn automatic updates off in Preferences. Portable, MSI, tar.gz and Store editions use their original distribution channels. See [update setup](docs/Updates.md) for publisher requirements.

## Getting started

Choose Set up business. Add a client and then an invoice. Each item has a description, quantity and price. Discount applies before tax. Confirm payment only after receiving it. Cashier sales deduct stock. Changing payment status does not reverse stock.

Use Ctrl+K to find records, Ctrl+N for a new invoice, and Ctrl+Shift+B for an encrypted backup. Use the business selector to change workspace. Right-click a tab for pinning or a separate window. Use Preferences to change appearance. Review revision history before recovering data. Reopen a business if a second window changed its records.

Encrypted backups depend on the original operating system user and its key material. Preserve your profile and key store. Encrypted backups cannot be moved between operating systems. Portable refers to the executable, not a portable database. Exported spreadsheets, PDFs and CSV files are readable by others with file access. Restore opens a separate copy. Previous BizFlow desktop JSON backups can be imported. Website login uses an isolated account window. Sync requires deploying the connector. No payment, invoice delivery or cloud upload happens merely because a record is saved locally.

## Development

See [build instructions](docs/Development.md), [research](RESEARCH.md), [release notes](CHANGELOG.md), [licenses](docs/Notices.txt) and [feature checklist](docs/Parity.md).

