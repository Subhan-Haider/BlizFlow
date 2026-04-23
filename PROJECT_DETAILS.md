# 🌟 BizFlow v2 - Comprehensive Features & Technology Stack

Welcome to the detailed breakdown of **BizFlow**. This document serves as an in-depth reference for all active features, the programming languages used, our technology choices, and how the platform operates under the hood.

---

## 💻 1. Core Technology Stack

BizFlow is built on a modern, highly scalable JavaScript/TypeScript ecosystem aimed at performance and developer experience.

### Front-End Architecture
*   **Framework**: [Next.js 15](https://nextjs.org/) (App Router) - For server-side rendering, routing, and fast performance.
*   **Language**: **TypeScript** - Enforcing strict type safety and reducing runtime errors.
*   **Library**: **React 19** - Utilizing the newest React hooks and concurrent rendering features.
*   **Styling**: **Tailwind CSS** - A utility-first CSS framework for rapid and responsive UI development.
*   **UI Components**: **ShadCN UI** & **Radix UI** - Accessible, unstyled UI primitives that we have heavily customized.
*   **Animations**: **Framer Motion** - For fluid, native-feeling micro-animations and page transitions.
*   **Data Visualization**: **Recharts** - Responsive and highly customizable charting library for our analytics.
*   **Icons**: **Lucide React** - Clean and consistent SVG iconography across the application.

### Back-End & Database Architecture
*   **Platform**: **Firebase**
*   **Database**: **Firestore** (NoSQL Document Database)
    *   *Features*: Real-time listeners, strict security rules, and hierarchical user-isolated data.
*   **Authentication**: **Firebase Auth**
    *   *Providers*: Email & Password, Google OAuth.
*   **Storage**: **Firebase Storage**
    *   *Usage*: Used for storing user avatars, receipt scans, and uploaded file manager documents.

### Web to Desktop Wrapper (Optional)
*   **Electron JS**: Pre-configured desktop-app wrapper to allow packaging BizFlow as a native `.exe` or `.dmg` desktop application.

---

## ✨ 2. Comprehensive Feature List (Active)

BizFlow consolidates six separate business tools into one unified platform. Here is the exact breakdown of what you can do.

### A. 💰 Financial & Invoicing Suite
*   **Invoice Generation**: Create, customize, and save professional invoices.
*   **PDF Exports**: Download any generated invoice as a native PDF file.
*   **Tax & Subtotal Engines**: Automated calculations of discounts, taxes, and running totals.
*   **Point of Sale (POS)**: A built-in cash register system designed specifically for front-desk or retail checkout.
*   **Expense Tracking**: Log operational expenses dynamically.

### B. 👥 CRM & Business Operations
*   **Client Management**: Store customer data, contact logs, and link them to specific invoices automatically.
*   **Inventory Tracking**: Maintain stock lists, descriptions, and pricing dynamically.
*   **Projects**: Organize work, manage project statuses, and link relevant tasks together.



### D. 🚀 Productivity & Team Collaboration
*   **Document Scanners**: Built-in visual receipt scanners and document capture logic.
*   **File Manager**: A dedicated cloud storage drive specifically for your business documents.
*   **Team Chat**: Real-time business messaging platform with typing indicators, online statuses, and instant delivery via Firebase.
*   **Notes App**: Rich text memo pad to jot down client requests or personal operational notes.

### E. 🤖 Artificial Intelligence
*   **AI Smart Assistant**: Built-in prompts to automate text generation (e.g., writing invoice summaries or professional client emails).

### F. ⚙️ Administrative Controls
*   **Role-Based Access (RBAC)**: Distinct permissions for `owner`, `staff`, and `customer`.
*   **Customizable Theming**: Full support for Dark Mode, Light Mode, and accent color switching.
*   **Sidebar Configuration**: Allow users to collapse, expand, or move the navigation layout entirely.

---

## 🔒 3. Real-Time Application Security

Security isn't an afterthought; it is built into the foundation of BizFlow.

1.  **Strict Data Isolation**: Our `firestore.rules` mandate that every single database query must include the authenticated user's `uid`. A user cannot read another business's data under any circumstances.
2.  **API Route Protection**: Next.js server actions and API routes verify JWT validity before processing external requests.
3.  **Client-Side Route Guards**: Components like `<FeatureLock>` dynamically prevent staff or unauthorized plans from accessing locked premium pathways.

---

## 📊 4. Project Roadmap (Next Steps)
While V2 is complete, potential areas for V3 expansion include:
*   Integrating Stripe APIs for directly processing credit cards on invoices.
*   Connecting the Shopify API Add-on for e-commerce syncing.
*   Upgrading the AI limits using dedicated OpenAI/Anthropic APIs instead of local mock environments.
