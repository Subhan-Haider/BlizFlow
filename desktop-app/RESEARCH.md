# BlizFlow Desktop research and implementation checklist

## Evidence and scope

- [Business software comparison](docs/Business-research.md) covers QuickBooks Desktop, Sage 50, SAP Business One, TallyPrime, Business Central and Odoo. The recommendations distinguish risks from measured user feedback.
- [Interface comparison](docs/Design-research.md) covers Excel, Word, Outlook, VS Code, Photoshop, Figma Desktop, Notion and Discord.
- [Storage and identity](docs/Sync-research.md) maps the verified desktop account to Firestore operations.
- [Parity checklist](docs/Parity.md) and [inventory](docs/Inventory.md) separate source review from runtime verification. The local baseline commit matched the public [BlizFlow repository](https://github.com/Subhan-Haider/BlizFlow). Public page requests to [BlizFlow](https://blizflow.subhanh.com/) did not establish that authenticated routes work.
- The [QuickBooks Desktop invoicing walkthrough](https://www.youtube.com/watch?v=pgwYxbCr_C8) and [VS Code beginner tutorial](https://www.youtube.com/watch?v=f8_uF_IDV50) were located. Video playback was unavailable. No video observations are attributed to them. The desktop comparison used official manuals, source and published interface references. Hands-on runtime tests were limited to our app.

## Technology decisions

| Source | What matters for this software | Decision |
|---|---|---|
| [Electron performance guidance](https://www.electronjs.org/docs/latest/tutorial/performance) and [VS Code source](https://github.com/microsoft/vscode) | Main-process stalls affect every window. Loading everything on startup costs memory. | Reuse the project’s desktop runtime and JS workflows. Use a single bundle for the local UI, separate account window, limited rows and on-demand exports. Synchronous local writes still need work for large businesses. |
| [Tauri architecture](https://v2.tauri.app/concept/architecture/) | A Rust host and system webview could reduce the size of a Windows download. | Retain Electron for shared TypeScript/JS libraries, native print tests and existing build tools. No benchmark comparing the frameworks was made. |
| [Qt threading](https://doc.qt.io/qt-6/threads-technologies.html) and [Node workers](https://nodejs.org/api/worker_threads.html) | Avoid blocking GUI work on long computations. | Keep CPU-intensive conversion separate from browser layout. Profile before moving the whole database engine into a worker. |
| [.NET WPF performance](https://learn.microsoft.com/en-us/dotnet/desktop/wpf/advanced/optimizing-performance-controls) | Rendering fewer visible rows lowers control overhead. | Apply bounded pages to invoices. Keep filtering, printing and exports based on the actual selection, independent of pagination. |
| [Windows title bars](https://learn.microsoft.com/en-us/windows/apps/design/basics/titlebar-design) | Reserve system controls, keep draggable space, and keep controls out of that region. | Use the Windows title bar overlay and native menu popups. Keep the command palette keyboard-accessible. |
| [Electron security](https://www.electronjs.org/docs/latest/tutorial/security) and [safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage) | Privileged access must stay within trusted local windows. Windows protection depends on the signed-in OS account. | Keep the website in its own session without preload. Check IPC sender, navigation, sandbox and local-only origin. Encrypt before writing SQLite and use OS-bound backups. Other software running as the same user remains a risk. |
| [SQLite WAL](https://www.sqlite.org/wal.html) and [Firestore transactions](https://firebase.google.com/docs/firestore/manage-data/transactions) | Local commit and remote commit are separate operations. A retry can duplicate data. | Keep business revisions, reject stale writes and reconcile against stable record identifiers. Require a verified account and explicit consent before any sync. |
| [Square offline payments](https://squareup.com/help/us/en/article/8551-view-offline-payments) | Offline acceptance and final authorization are distinct. | Record money already received only. Never announce card authorization or queue card details. |
| [Zoho recurring invoices](https://www.zoho.com/books/help/recurring-invoice/) | Repetition needs schedules and controls on draft creation and delivery. | Prefer explicit duplication for now. Reliable scheduling needs a durable occurrence identifier and retry tests before enabling automatic sending. |
| [electron-builder update guide](https://www.electron.build/v26/docs/features/auto-update/) | Installer metadata and trusted release infrastructure are separate from version discovery. | Build per-user NSIS and portable Windows packages with publishing disabled. Opt-in version checks read public metadata only. Signed download and automatic installation remain blocked. |

## Applied desktop workflow checks

- [x] Brand tokens from the website globals and Tailwind configuration, local Inter and Lucide assets. See [license notices](docs/Notices.txt). Original product artwork is the project's logo.
- [x] Search, keyboard-accessible native menus, independent windows, restore points, drafts, invoice duplication, bulk printing, currency-aware totals and on-device data entry.
- [x] Inventory and user account dependencies separated from the website and Android builds.
- [ ] Complete live device, two-factor account, multi-user, and connector tests before production use.
- [ ] Verify Windows 10 and 11 at multiple DPI levels and test signed upgrades and rollback.
- [ ] Measure long-session memory and end-to-end export latency with representative customer-approved workloads.

## Dependencies and scope of assurance

The dependency lock records exact versions. The build generates notices from bundled modules including write-excel-file and fflate for numeric Excel exports, JsBarcode and qrcode for offline labels. The src logo is converted to ICO with sharp at build time. Audit the whole dependency tree including devDependencies because runtime rendering libraries are bundled. A clean vulnerability threshold cannot certify the installer. The current local audit identifies moderate findings in the legacy packaging chain. Review the report before upgrading major tooling.
