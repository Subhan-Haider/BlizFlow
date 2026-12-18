# Desktop data and authentication review

## Local operations

Use a single writer for each local business database, parameterized statements, transactional revisions and an expected revision on every save. SQLite WAL allows concurrent reads but preserves a single writer and requires local shared state. A live database backup must include committed WAL contents. Use a consistent export or SQLite's backup API. The current vault exports decrypted revision data into Windows-protected backup files. See [SQLite WAL and backup cautions](https://www.sqlite.org/wal.html) and [Node SQLite APIs](https://nodejs.org/api/sqlite.html).

The local database and draft payloads are protected by authenticated encryption with a Windows-protected key. [Electron safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage) uses DPAPI on Windows. Other processes running under the same user can potentially decrypt the data. A Windows-profile-bound backup should be tested on that same profile. Migration to a different profile requires a separate export process. Before supporting other operating systems, reject weak fallback backends.

Move synchronous encryption and SQLite work to a serialized utility process when dataset latency becomes visible. The current whole-business revision design scales with the size of the data on every save. Benchmark retention and write latency before increasing the size cap.

## Account isolation

Keep website sign-in, email verification and two-factor challenges inside the isolated account session. Reuse the authenticated layout, check account identity before each read and write, never return credentials over IPC and do not send business information to arbitrary URLs. Sign out explicitly on shared machines. See [Firebase session persistence](https://firebase.google.com/docs/auth/web/auth-state-persistence). Firebase security rules must enforce the owning UID on each path. A UI check alone cannot enforce a custom second factor server-side. For high assurance require a server-verified proof in a server-side sync API before providing privileged access. See [Firebase rule conditions](https://firebase.google.com/docs/firestore/security/rules-conditions).

## Transfer and conflict policy

Firestore offline caching resolves concurrent document changes by last writer. Invoice amounts and payment state need explicit conflict handling. Keep local saves independent from network availability, compare local and remote values against a stored baseline and refuse ambiguous edits. Revalidate target records inside a Firestore transaction. A transaction may retry, so the handler must never send an email or charge a payment. See [Offline cache behavior](https://firebase.google.com/docs/firestore/manage-data/enable-offline) and [transaction semantics](https://firebase.google.com/docs/firestore/manage-data/transactions).

The connector currently supports explicit transfers of selected fields. Deployment, authenticated end-to-end verification and production permission checks remain outstanding. Before automatic sync, implement durable outbox entries with immutable business and record IDs, versioned tombstones, incremental remote queries, per-account consent, revocation and retry backoff. Test interrupted transfers and resolution of concurrent edits in an isolated project. Limit writes to the exact business selected. The current hosted schema scopes clients and invoices to a user, so multiple businesses sharing an account must not be merged automatically.
