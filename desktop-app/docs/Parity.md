# BlizFlow Desktop feature parity checklist

This is a source review of the local renderer and Electron main process. Checked items indicate a control with implementation in source. Runtime verification requires the corresponding test evidence. [Inventory](Inventory.md) lists the individual web routes and endpoints. Opening an account window does not establish native feature parity.

## Desktop implementation

- [x] Dashboard contains client, overdue invoice, stock and task indicators, a currency selector for revenue, cash totals and recent invoices.
- [x] Invoice list supports search, filtering, pagination, payment status, duplication and printing. The editor supports multiple lines, quantities, discounts, tax, currency and an automatically saved draft.
- [x] Clients can be created and associated with email and phone details. CRM deals have stages and due dates.
- [x] Inventory supports SKU, stock count, unit price, currency, low-stock thresholds and local sales. The hardware page tests keyboard-style scanner input.
- [x] Quotes can become unpaid invoices. Local orders have stages. Payments already received can be recorded through Point of Sale.
- [x] Expense categories, business names, invoice footer, project stages, tasks, notes, suppliers and employee records have local forms.
- [x] Reports include all-time cash totals per currency, invoice register, Excel output and print dialogs. Profit split calculates two portions. Journal entries contain debit and credit fields.
- [x] Activity shows revisions and recovery actions. Alerts include overdue invoices, low stock and tasks. Desktop tools include calculator, barcode and QR labels, device information, preferences and help.
- [x] Business selector, new windows, split view, tabs, search, shortcuts, themes, tray option, printer information, encrypted backup command, JSON import and local record undo/redo are present.
- [x] Account launch and registration target the hosted site. SQLite stores encrypted local revision payloads. Cloud client and invoice merge code has separate tests and deployment requirements.

## Remaining website work

- [ ] Dashboard, reports and notifications need parity for time periods, live events, payment analytics and notification preferences.
- [ ] Invoice detail, editing of previously issued invoices, branded template design, secure sharing, email delivery, partial payments, public invoices and provider confirmation need further work.
- [ ] Client data, storefront products, cart, customer portal, live store orders, payment methods and transaction history need verified authenticated integration. Local order entries do not represent purchases on the website.
- [ ] Verify stock movements, cashier shifts, multiple items, coupon and gift-card behavior, refunds, receipt layout, thermal printer support and inventory adjustments. No offline card authorization claim.
- [ ] CRM history, customer segmentation, advanced project collaboration, productivity workflows, receipt attachment handling, scheduling, and full business branding remain incomplete.
- [ ] The local journal and cash reports do not establish a complete accounting suite. Employee records do not establish payroll or account permissions.
- [ ] Native profile, password recovery, verification, two-factor management, device history, API keys, integrations, user roles, super-admin functions and changelog screens need integration or explicitly hosted equivalents. Existing website authorization must stay in force.
- [ ] Marketing, legal, changelog, account lifecycle, public store and shared-link pages are website concerns. Verify access and navigation separately.
- [ ] Authenticated sync needs connector deployment, permission testing, identity binding, conflict resolution, robust retries and explicit consent. See [connector scope](../cloud/README.md). Never flatten tax and discount information into a misleading cloud line item.
- [ ] Verify desktop upgrades, signing, verified update distribution, offline migration, simultaneous windows, accessibility, printer and scanner integrations, and supported Windows editions with real environments.

## Priority regression checks before distribution

1. Open two windows on the same business. Save and restore concurrently, including invoice drafts, and confirm stale changes cannot replace newer records. Switch businesses with a form and old history open.
2. Create invoices with the same local number in different businesses. Exercise account switching, undo, restore, offline retry, itemized invoices and tax-inclusive totals before allowing production transfers. Verify account ownership independently.
3. Test invalid backup structures, duplicate IDs, bad numeric values and unsupported versions. Reject failed imports without modifying the active database or drafts.
4. Confirm every visible menu opens using keyboard and mouse with a custom Windows title bar. Verify Print and Export respect the selected records, filters and current totals.
5. Run a clean installation, launch, upgrade and uninstall in disposable Windows profiles. Validate restore on the original Windows account and explain restrictions on cross-device migration.
