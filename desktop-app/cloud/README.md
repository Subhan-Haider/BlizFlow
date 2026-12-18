# Hosted connector

The page is source for the Next.js site. It is deliberately excluded from the installer. Copy page.tsx to src/app/(app)/desktop-sync/page.tsx in the same website revision, keep it inside the existing authenticated layout and deploy after review. Test with an isolated Firebase project and two verified accounts before production. Do not change rules or allow guests. No Admin SDK is required. The production origin and exact route are pinned in bridge.cjs.

Run the website project's TypeScript compiler with --noEmit -p desktop-app/cloud/check.json. Run node --test desktop-app/tests/cloud.test.cjs for offline merge checks. The local tests do not sign into Firebase or verify a deployed page.

## Transfer scope and safeguards

The hosted page verifies the active user, verified email and existing two-factor policy. It reads only the user's own clients and invoices, using the existing Firebase client and rules. Each transfer requires desktop consent. The bridge supplies only projected fields from changed records. Neither app secrets nor authentication tokens pass through the bridge. Do not append query strings to the connector URL.

Clients match by exact unique name. Invoices match by exact unique invoice number. Avoid making several local businesses share one cloud account. Confirm the intended account on first link. Successful sync records the linked UID and comparison fields in the encrypted workspace. New cloud invoices contain one summary line and do not trigger email. Cloud item details are summarized locally. Existing online invoice edits by desktop only change payment status and modification time. Client changes affect name, email and phone. Draft, cancelled, recurring and partial-payment invoices are excluded. There is no remote delete.

The merge leaves ambiguous records, competing edits and deleted records unresolved. Review them on both sides and make the values agree, then retry. Stable document IDs make retries safe for matching records. Firestore transactions recheck each target document before writes. Other clients creating a different document with the same name or invoice number concurrently can still cause duplicate business keys. Read operations cover the entire two collections. Upload batches over 200 changes are refused. Automatic background sync is not included. Use explicit transfers and avoid editing during a transfer. Never treat this as a complete clone or a replacement for backups.
