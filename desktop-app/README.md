# BlizFlow Desktop 2.1.0

Unsigned Windows x64 release candidate. Review [verification and limitations](docs/Verification.md) before using business data.

## Installation

1. Close earlier copies and save a backup with the existing app. Keep the original Windows profile and app data. Do not install the MSI and Setup editions alongside one another.
2. For a guided per-user installation run BlizFlow-Setup.exe. Review the MIT license, choose the folder and complete the wizard. Alternatively run BlizFlow-Portable.exe or extract the full Windows ZIP and launch BlizFlow.exe with its supporting files.
3. Use Settings → Apps → Installed apps for removal. The installer is configured to retain business data. Verify a backup before uninstalling. No certificates are bundled. Do not disable Windows security or run unknown binaries.
4. Use SHA256SUMS.txt to check that the staged files match the local build. A checksum cannot authenticate a publisher.

## Getting started

Choose Set up business. Add a client and then an invoice. Each item has a description, quantity and price. Discount applies before tax. Confirm payment only after receiving it. Cashier sales deduct stock. Changing payment status does not reverse stock.

Use Ctrl+K to find records, Ctrl+N for a new invoice, and Ctrl+Shift+B for an encrypted backup. Use the business selector to change workspace. Right-click a tab for pinning or a separate window. Use Preferences to change appearance. Review revision history before recovering data. Reopen a business if a second window changed its records.

Encrypted backups depend on the original Windows user and its key material. Preserve your profile. Portable refers to the executable, not a portable database. Exported spreadsheets, PDFs and CSV files are readable by others with file access. Restore opens a separate copy. Previous BizFlow desktop JSON backups can be imported. Website login uses an isolated account window. Sync requires deploying the connector. No payment, invoice delivery or cloud upload happens merely because a record is saved locally.

## Development

See [build instructions](docs/Development.md), [research](RESEARCH.md), [release notes](CHANGELOG.md), [licenses](docs/Notices.txt) and [feature checklist](docs/Parity.md).

