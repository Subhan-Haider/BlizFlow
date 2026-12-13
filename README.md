# BlizFlow

BlizFlow is a business management app for invoicing, client records, inventory, and point of sale. It also brings expenses, projects, reports, and team access into one workspace.

## Features

- Create invoices, export PDFs, and send invoices and payment reminders by email.
- Manage client records, inventory, store orders, and point-of-sale transactions.
- Track expenses and projects, and review activity in the dashboard.
- Give owners, staff, and customers access based on their roles.

## Run locally

Use Node.js 22 or 24 with npm.

```bash
git clone https://github.com/Subhan-Haider/BlizFlow-8v.git
cd BlizFlow-8v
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

For server features that use Firebase Admin, set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`. Keep Admin credentials and email provider keys in server-only environment variables. See the [security documentation](SECURITY.md#8-environment-variables) for more details.

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The development server uses Turbopack. To run it with webpack, use `npm run dev:webpack`.

## Build and test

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
| `desktop-app` | Electron desktop app |
| `firestore.rules` | Firestore access rules |

The web app uses Next.js, React, TypeScript, Tailwind CSS, Firebase Authentication, and Firestore.

## License

See [LICENSE](LICENSE).
