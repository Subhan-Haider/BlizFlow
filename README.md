<p align="center">
  <img src="desktop-app/assets/blizflow.png" width="96" height="96" alt="BlizFlow logo" />
</p>

<h1 align="center">BlizFlow</h1>

BlizFlow is a business management app for invoicing, client records, inventory, and point of sale. It also brings expenses, projects, reports, and team access into one workspace.

## Get BlizFlow Desktop

<a href="https://get.microsoft.com/installer/download/9n13kjf9sctv?referrer=appbadge" target="_self">
  <img src="https://get.microsoft.com/images/en-us%20dark.svg" width="200" alt="Get it from Microsoft" />
</a>

[Microsoft Store listing](https://apps.microsoft.com/detail/9n13kjf9sctv?hl=en-US&gl=CA&ocid=pdpshare) · [GitHub releases](https://github.com/Subhan-Haider/BlizFlow/releases) · [Desktop guide](desktop-app/README.md)

BlizFlow Desktop brings invoicing, inventory, point of sale, and reporting into a dedicated desktop workspace. See the desktop guide for platform requirements, installation options, and update behavior.

### Microsoft Store badge for websites

GitHub README pages do not run scripts or custom elements, so the download badge above uses a linked image. For a website that supports JavaScript, Microsoft also provides this animated badge.

```html
<script type="module" src="https://get.microsoft.com/badge/ms-store-badge.bundled.js"></script>
<ms-store-badge
  productid="9n13kjf9sctv"
  productname="BlizFlow"
  window-mode="direct"
  theme="auto"
  size="large"
  language="en-us"
  animation="on">
</ms-store-badge>
```
## Website previews

Explore the web workspace through these existing product previews.

[![BlizFlow web dashboard](public/preview-dashboard.png)](public/preview-dashboard.png)

| Invoice preview | Point of sale |
| --- | --- |
| [<img src="public/preview-invoice.png" width="400" alt="Web invoice preview">](public/preview-invoice.png) | [<img src="public/preview-pos.png" width="400" alt="Web point of sale preview">](public/preview-pos.png) |

## Desktop screenshots

The screenshots use an isolated workspace with fictional sample records.

[![BlizFlow Desktop dashboard](desktop-app/store-assets/screenshots/01-Dashboard.png)](desktop-app/store-assets/screenshots/01-Dashboard.png)

| Invoices | Inventory |
| --- | --- |
| [<img src="desktop-app/store-assets/screenshots/02-Invoices.png" width="400" alt="Invoice management">](desktop-app/store-assets/screenshots/02-Invoices.png) | [<img src="desktop-app/store-assets/screenshots/03-Inventory.png" width="400" alt="Inventory management">](desktop-app/store-assets/screenshots/03-Inventory.png) |
| **Point of sale** | **Reports** |
| [<img src="desktop-app/store-assets/screenshots/04-Point-of-Sale.png" width="400" alt="Point of sale workspace">](desktop-app/store-assets/screenshots/04-Point-of-Sale.png) | [<img src="desktop-app/store-assets/screenshots/05-Reports.png" width="400" alt="Business reports">](desktop-app/store-assets/screenshots/05-Reports.png) |

## Features

- Create invoices, export PDFs, and send invoices and payment reminders by email.
- Manage client records, inventory, store orders, and point-of-sale transactions.
- Track expenses and projects, and review activity in the dashboard.
- Give owners, staff, and customers access based on their roles.

## Run locally

Use Node.js 22 or 24 with npm.

```bash
git clone https://github.com/Subhan-Haider/BlizFlow.git
cd BlizFlow
npm ci
```

Create a `.env.local` file at the repository root. Fill in the Firebase web configuration for your project.

```dotenv
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

Invoice and company logos are saved as WebP files under `.bizflow-storage/invoice-logos`. Set `BIZFLOW_STORAGE_DIR` to a writable, persistent directory shared by all server instances. Ephemeral serverless filesystems will not retain uploads. Logos are publicly readable by URL. Uploads require a Firebase ID token for the configured project.

For server features that use Firebase Admin, set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`. Keep Admin credentials and email provider keys in server-only environment variables. See the [security documentation](SECURITY.md#8-environment-variables) for more details.

Set the Firebase web configuration in your hosting environment before building for production. These client settings are included in the built app. Keep private provider credentials and service account keys server-side.

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The development server uses Turbopack. To run it with webpack, use `npm run dev:webpack`.

### Email delivery with MailAPI

BlizFlow uses MailAPI to send invoice emails, POS receipts, password reset links, and email verification codes. [MailAPI on GitHub](https://github.com/Subhan-Haider/MailAPI)

Set `MAILHUB_API_KEY` in `.env.local` for local testing and in the server environment for production. Keep the key out of client-side code and source control.

## Build and test

### Native Android

Open `android-app` in Android Studio. The app uses Android UI controls, with Firebase for account sign-in and workspace data. The demo works without an account.

Android builds read `NEXT_PUBLIC_FIREBASE_API_KEY` and `NEXT_PUBLIC_FIREBASE_PROJECT_ID` from the environment or the repository root’s ignored `.env.local`. Gradle also accepts `blizflowFirebaseApiKey` and `blizflowFirebaseProjectId` as Gradle properties.

The native workspace includes invoice drafts, clients, inventory, expenses, orders, POS cash sales and history, CRM contacts and deals, notes, projects, notifications, reports, and a Profit Split calculator. You can view invoice details, edit draft line items and totals, and share a PDF from Android. The Android register records cash received and updates stock. Online card checkout and workspace administration are available on the web.

Use **Search** to find pages and recent records across the sections your account can access. Use **Account** to change your workspace name, phone, company, address, or bio.

**Profile** shows whether two-factor authentication is on. If your sign-in is verified, you can turn it off after confirming. The Android sign-in screen requests password reset emails through the same endpoint as the website.

**Home** shows recent invoice and client totals and six months of paid invoices grouped by currency. **Notifications** lets you filter, mark messages read or unread, and archive or restore them. The notification inbox syncs with the web workspace. Android system push delivery is not yet included.

On Windows, with Android SDK 36, build tools 36.0.0, and a JDK installed, you can also build a debug APK from the repository root.

```powershell
& .\android-app\build-apk.ps1
```

The APK is written to `android-app/build/outputs/BizFlow-Android-debug.apk`. Accounts with two-factor authentication require the BlizFlow server to have its two-factor endpoint deployed. The default server is the current BlizFlow host. Use `-Server` on the script, or `-PblizflowServer` with Gradle, to build for another deployed BlizFlow origin.

| Command | Purpose |
| --- | --- |
| `npm run build` | Create a production build |
| `npm start` | Run the production build locally |
| `npm test` | Run the Jest test suite |
| `npx tsc --noEmit` | Check TypeScript types |

## Project structure

| Path | Contents |
| --- | --- |
| `src/app` | Next.js App Router pages, layouts, and API routes |
| `src/components` | Shared React components |
| `src/firebase` | Firebase client setup, authentication, and Firestore hooks |
| `src/lib` | Shared utilities and Firebase Admin setup |
| `src/services` | Business and integration logic |
| `android-app` | Native Android app and APK build script |
| `desktop-app` | Electron desktop app |
| `firestore.rules` | Firestore access rules |

The web app uses Next.js, React, TypeScript, Tailwind CSS, Firebase Authentication, and Firestore.

## License

See [LICENSE](LICENSE).
