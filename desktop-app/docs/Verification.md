# Verification report · 2.1.0

**Decision** Local Windows x64 evaluation build. Production approval remains open.

## Evidence

- 12 local automated tests passed, covering encrypted storage adapters, revision retention, conflicts, drafts, invalid imports, tax arithmetic, 10,001 invoice pagination, filtered batch selection, duplication and connector merge logic.
- Electron ran the packaged ASAR with a temporary user profile. Tests exercised business setup, client and invoice creation, mark paid, product creation, sale, stock deduction, quote conversion, expenses, reports, Excel download, PDF rendering, reload, stale-write rejection, protected backup and restoration into a second business. Native file picker paths were supplied by the test. The executable was also started independently in an isolated profile and its process responded. UI assertions used the Electron test harness.
- 50 local view captures at 1360×880 and 900×620, light and dark with larger type. The final run reported zero outer, toolbar or page overflows. The review used contact sheets and selected detailed views. Internal table scrolling remains intentional. This does not cover every control, display scale or multi-monitor configuration.
- Windows x64 NSIS, portable, MSI and unpacked builds completed. MSI administrative extraction returned zero and included BlizFlow.exe. The machine already had BlizFlow 2.0.0 installed. No in-place upgrade or removal of that installation was performed. Wizard interaction, shortcuts after installation, repair, upgrade, rollback, portable launch and uninstall still need a disposable Windows test profile.
- Dependency scan reported 10 moderate build-chain findings, zero high or critical. Review transitive packaging dependencies before public distribution. Checksums detect changes, not authenticity.
- The website baseline was inventoried, not exhaustively exercised. The source inventory includes authenticated and administrator-only paths. See Parity.md for limitations. The project used separate worktrees for printer diagnostics, workspace interactions, and client/inventory improvements. No production credentials or private records are needed by the local app.

## Outstanding release gates

- Deploy and test the optional connector in an authorized staging backend. Verify sign-in, 2FA, permissions, account switching, concurrent edits, lost connectivity and rollback. Manual sync covers clients and eligible simple invoices only. No silent background sync. Multi-line, discounted and taxed invoices are excluded to avoid losing item detail.
- Website-only and partial functionality includes live customer portal, shared store orders, admin operations, email delivery, provider payments and advanced accounting. Local journal entries and employee records are limited. Subscription handling remains with the existing website. No added paywall.
- No certified hardware tests, Windows Hello, fiscal receipts, terminal authorization, direct cash-drawer control, scheduled report delivery or full automation engine. Hardware integration relies on OS printers and keyboard scanners. No physical print or payment was performed.
- No signed updater, store certification, MSIX or ARM64 build. No Windows 10 compatibility run, independent accessibility audit, soak test, exhaustive button matrix, crash injection or CI execution. Local writes still serialize a bounded workspace snapshot and may need a normalized database for very large installations.
- The early local scaffold commit preceded the branch request. Git recorded a separate push at 56650bf. The lead did not issue that push. No subsequent release publication was requested.

## Milestones

73f76e6 workspace and inventory · aed7510 vault · baef849 invoice UI and tests · 57dd738 connector and reports · 6fad0d5 Windows pipeline · 653529c diagnostics · 9b489e3 customer and stock panels · 6b3333b tabs · 4f0027b output and visual checks · 5a57268 settings · 1eda234 boards and worker. See Development.md for the exact history command.

