# 🔐 SECURITY.md - BizFlow Security Architecture

This document provides a full, transparent overview of the security architecture used in BizFlow. It covers database access control, API protection, HTTP security headers, authentication design, and best practices for contributors and deployment teams.

---

## 📋 Table of Contents
1. [Reporting a Vulnerability](#1-reporting-a-vulnerability)
2. [User Authentication](#2-user-authentication)
3. [Role-Based Access Control (RBAC)](#3-role-based-access-control-rbac)
4. [Firestore Security Rules](#4-firestore-security-rules)
5. [Plan-Based Data Gating](#5-plan-based-data-gating)
6. [HTTP Security Headers](#6-http-security-headers)
7. [API Route Protection](#7-api-route-protection)
8. [Environment Variables](#8-environment-variables)
9. [Front-End Security Measures](#9-front-end-security-measures)
10. [Best Practices for Deployment](#10-best-practices-for-deployment)

---

## 1. Reporting a Vulnerability

If you discover a vulnerability in BizFlow, please **do not open a public GitHub issue**. Instead contact us directly at:

📧 **security@blizflow.online**

We take all security disclosures seriously. We aim to respond within **48 hours** and provide a fix within **7 business days** for critical severity issues.

---

## 2. User Authentication

Authentication in BizFlow is handled exclusively through **Firebase Authentication**, which manages all credential storage, session token issuance, and identity verification.

### Supported Sign-In Methods
| Method | Status |
|---|---|
| Email & Password | ✅ Active |
| Google OAuth 2.0 | ✅ Active |
| Magic Link / Passwordless | 🔒 Disabled |

### Session Management
- Firebase issues **JWT ID Tokens** which expire after **1 hour**.
- Clients automatically refresh tokens silently in the background via the Firebase SDK.
- Signing out forcefully revokes the active session token.
- All API routes call `auth.verifyIdToken(token)` via **Firebase Admin SDK** to confirm every request identity server-side.

---

## 3. Role-Based Access Control (RBAC)

BizFlow uses a three-tier permission model enforced at both the **Firestore rules** level AND in **Next.js layout middleware**.

### User Roles

| Role | Permissions |
|---|---|
| `owner` | Full access to all owned data, settings, and team management |
| `staff` | Access to operational data (invoices, inventory) based on what the `owner` has granted |
| `customer` | Restricted to a self-service customer portal (orders, products) |
| `super_admin` | Platform-wide read with elevated administrative audit controls |

### Firestore Role Checks (from `firestore.rules`)

```javascript
// Checks if the authenticated user is a staff member of a specific owner
function isStaffOf(ownerId) {
  return request.auth != null &&
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'staff' &&
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.ownerId == ownerId;
}

// Checks if the user is a direct customer of an owner
function isCustomerOf(ownerId) {
  return request.auth != null &&
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'customer' &&
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.ownerId == ownerId;
}

// Super admin check
function isSuperAdmin() {
  return request.auth != null &&
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.get('isSuperAdmin', false) == true;
}
```

---

## 4. Firestore Security Rules

BizFlow's `firestore.rules` file is **4800+ lines** of explicitly defined read/write rules. Here are the key principles enforced:

### 4.1 Strict User Isolation
Every collection under `/users/{userId}/...` requires that `request.auth.uid == userId`. This means:
- A business owner **cannot** read another owner's invoices, clients, or files.
- Staff members can read **only** the data belonging to their linked `ownerId`.

### 4.2 Document Size Limits
To prevent denial-of-service (DoS) attacks via very large Firestore documents:
```javascript
// Max 1,000 fields per document
function isValidDocumentSize(data) {
  return data.size() <= 1000;
}
```

### 4.3 Email Validation
When a user registers or updates profile, the email address is validated via regex:
```javascript
function isValidEmail(email) {
  return email is string &&
    email.matches('^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$');
}
```

### 4.4 Forbidden Field Injection Prevention
Writes that try to inject administrative flags (like `isSuperAdmin`, `role`) from the client side are blocked:
```javascript
function hasNoForbiddenFields(data, forbiddenFields) {
  return !data.keys().hasAny(forbiddenFields);
}
```

---

## 5. Plan-Based Data Gating

BizFlow features may be locked based on the subscription tier (`free`, `basic`, `standard`, `premium`) of the owner account.

### How It Works
- Plans are stored in the verified `/users/{userId}.currentPlan` Firestore field.
- `firestore.rules` checks the plan tier **server-side** before permitting reads/writes on gated data.
- The front-end `<FeatureLock>` component provides a user-friendly upgrade prompt when a plan requirement is unmet.

```javascript
// Example plan check from firestore.rules
function hasBasicPlan() {
  return request.auth != null &&
    (get(...).data.currentPlan == 'basic' ||
     get(...).data.currentPlan == 'standard' ||
     get(...).data.currentPlan == 'premium');
}
```

> ⚠️ Front-end feature gating alone is **NOT** sufficient - always back it with Firestore rules.

---

## 6. HTTP Security Headers

All application responses in production include the following security headers, configured in `next.config.js`:

| HTTP Header | Value | Purpose |
|---|---|---|
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | Enforces HTTPS permanently |
| `X-Frame-Options` | `SAMEORIGIN` | Prevents clickjacking |
| `X-Content-Type-Options` | `nosniff` | Prevents MIME type sniffing |
| `X-XSS-Protection` | `1; mode=block` | Enables legacy browser XSS filters |
| `Referrer-Policy` | `origin-when-cross-origin` | Controls referrer data leakage |
| `Permissions-Policy` | `camera=(self), microphone=(self), geolocation=(self)` | Restricts device access to first-party only |

---

## 7. API Route Protection

All server-side API routes in `src/app/api/` are guarded using a shared `api-auth.ts` utility:

### How Token Verification Works
```typescript
import { verifyAuthToken } from '@/lib/api-auth';

export async function POST(request: Request) {
  const { userId, error } = await verifyAuthToken(request);
  if (error) return NextResponse.json({ error }, { status: 401 });

  // ... rest of the handler using verified userId
}
```

Key protections in place:
- **No unauthenticated writes** - every mutating API route requires a valid Firebase JWT.
- **User-scoped operations** - the verified `userId` (not client-supplied) is used for every DB operation.
- **Error wrapping** - all API errors return JSON (never HTML pages) to prevent information leakage.

---

## 8. Environment Variables

All sensitive credentials are stored as environment variables, **never hardcoded** in source code.

### Required Variables (`.env.local`)

```bash
# Firebase client-side SDK credentials
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# Firebase Admin SDK (Server-side only - NEVER expose to client)
FIREBASE_ADMIN_PROJECT_ID=
FIREBASE_ADMIN_CLIENT_EMAIL=
FIREBASE_ADMIN_PRIVATE_KEY=

# Optional: Payment, Email, and AI integrations
STRIPE_SECRET_KEY=
SENDGRID_API_KEY=
```

> 🚨 **CRITICAL**: Never commit `.env.local` to Git. It is listed in `.gitignore` by default.

---

## 9. Front-End Security Measures

### Protected Routes
Non-public application pages redirect unauthenticated users to `/login` automatically via the `AppLayout` wrapper.

### The `<FeatureLock>` Component
Pages with premium content are wrapped in `<FeatureLock feature="..." requiredPlan="...">` which:
- Shows an upgrade modal to users who lack access.
- Does NOT render the underlying page content at all when locked.

### Injection Prevention
- All user inputs displayed as JSX use React's built-in **XSS escaping** by default.
- No `dangerouslySetInnerHTML` usage in user-facing components.

---

## 10. Best Practices for Deployment

When deploying BizFlow to production (Vercel, Firebase Hosting, etc.):

1. ✅ **Set all environment variables** in your hosting platform's secrets vault.
2. ✅ **Enable Firebase App Check** to restrict API access to verified apps only.
3. ✅ **Deploy Firestore Rules** by running `firebase deploy --only firestore:rules`.
4. ✅ **Enable HTTPS only** on your domain - the HSTS header will enforce it once set.
5. ✅ **Rotate your Firebase credentials** if they are ever accidentally exposed.
6. ❌ **Do NOT enable "Test Mode"** on Firestore in production - it disables all security rules.

---

<p align="center">
  <i>Security is a continuous process, not a one-time event. Always stay updated. 🔒</i>
</p>
