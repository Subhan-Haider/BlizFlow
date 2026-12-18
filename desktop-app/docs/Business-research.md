# Business software research

These are design recommendations for BlizFlow's existing screens. They are based on published vendor workflows. The pain points are hypotheses to test during usability sessions, rather than measured customer complaints.

| Product and source | Documented workflow | Risk for a BlizFlow user | Practical desktop improvement |
| --- | --- | --- | --- |
| [QuickBooks Desktop](https://quickbooks.intuit.com/learn-support/en-us/help-article/back-data/back-quickbooks-desktop-company-file/L9qYBI54v_US_en_US) | Distinguishes full backups from portable company files. | A user may assume a Windows-account-bound backup will open on another PC. | Label the backup with its recovery scope before saving. Show the latest successful backup and a verify action in Settings. |
| [Sage 50](https://help-sage50.na.sage.com/en-us/2026/Content/ADMIN/Restore/Restore_Company_Data_Files.htm) | Restores the company dataset as a whole. | A restore can replace newer entries. | Preview business name, backup date, invoice count and record differences. Default to restoring into a separate workspace. |
| [Odoo POS](https://www.odoo.com/documentation/15.0/applications/sales/point_of_sale.html) | Connects temporary offline operation, stock movement and end-of-session payment totals. | Cashiers can count the same payment twice after interruption. | Record a stable sale ID, stock changes and payment state in one commit. Show open transactions and a shift summary before close. |
| [SAP Business One](https://help.sap.com/docs/SAP_BUSINESS_ONE/68a2e87fb29941b5bf959a184d9c6727/452364ea9e152b31e10000000a1553f7.html) | Transfers inventory between warehouses. | An unexplained stock reduction can look like a sale. | Add a movement history in Inventory with source, destination, reason and linked sale or adjustment. |
| [Dynamics 365 Business Central](https://learn.microsoft.com/en-us/dynamics365/business-central/production-about-planning-functionality) | Planning considers item policy and location. | A single alert threshold can hide a shortage at one location. | Show which threshold and available balance triggered each alert. Let the operator review suggested quantities before ordering. |
| [TallyPrime](https://help.tallysolutions.com/tally-prime/data-management/export-data-in-tally/) | Exports reports, transactions and dashboard elements in several formats. | An export can silently include records outside the selected period. | Add a shared export preview showing row count, date range, currency and filters. Preserve Excel numeric cells and use a separate printable layout. |

## Recommended acceptance checks

1. **Recovery first.** Create two businesses. Restore a backup for one into a new workspace. Check the two originals remain unchanged. Show a useful message for a backup tied to a different Windows account.
2. **Cash and stock integrity.** Record an offline sale, interrupt the app and retry. Verify that stock moves once and the shift report contains one payment. Keep offline card authorizations disabled.
3. **Reports.** Filter paid invoices by month. Compare identifiers and per-currency totals across the screen, print preview and workbook. Include negative adjustments and fractional taxes.
4. **Inventory.** Select a low-stock alert. Trace the triggering stock movement and inspect the suggested reorder amount. Confirm the application sends no purchase order automatically.

These checks describe desired behavior for future validation. They do not certify the current build.
