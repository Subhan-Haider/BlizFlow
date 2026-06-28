<div align="center">
  <h1>⚡️ BizFlow</h1>
  <p><strong>Premium Business Management & Operations Platform</strong></p>

  <p>
    <a href="#-features"><img alt="Features" src="https://img.shields.io/badge/Features-Comprehensive-blue?style=for-the-badge&logo=react" /></a>
    <a href="#-tech-stack"><img alt="Stack" src="https://img.shields.io/badge/Stack-Next.js%2015-black?style=for-the-badge&logo=next.js" /></a>
    <a href="#-license"><img alt="License" src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" /></a>
  </p>
  
  <p>
    BizFlow is a modern, lightning-fast SaaS desktop-like web application built to streamline operations for businesses, freelancers, and enterprises. Designed with a focus on core utilities, high performance, and an exceptional user experience.
  </p>

  <img src="https://raw.githubusercontent.com/Subhan-Haider/Blizflow-all-fix/main/public/screenshots/dashboard.png" width="100%" alt="BizFlow Dashboard UI mockup" />
</div>

---

## 📋 Table of Contents

- [✨ Features](#-features)
- [🛠 Tech Stack](#-tech-stack)
- [🚀 Getting Started](#-getting-started)
- [📚 Full Tech & Feature Details](PROJECT_DETAILS.md)
- [🔐 Security Architecture](SECURITY.md)
- [📁 Project Structure](#-project-structure)
- [🔐 Security & Database](#-security--database)
- [🤝 Contributing](#-contributing)
- [📞 Support](#-support)

---

## ✨ Features

BizFlow acts as your unified command center for business operations. We consolidated everything from invoicing and client management to financial reporting and artificial intelligence tools.

### 💰 Financial Operations
- **Professional Invoicing**: Built-in PDF generation, tax calculation, and AI-powered notes.
- **Expense Tracking**: Easily monitor your business expenses.
- **Point of Sale (POS)**: Beautiful register system for seamless physical and digital operations.

<img src="https://raw.githubusercontent.com/Subhan-Haider/Blizflow-all-fix/main/public/screenshots/invoice.png" width="100%" alt="BizFlow Invoice UI mockup" />

### 👥 Client & Operations Management
- **CRM & Contact Management**: Manage your clients and relationships efficiently.
- **Inventory Tracking**: Stay on top of your stock and products.
- **Projects**: Manage timelines and deliverables.

### 📎 Productivity & Collaboration
- **Real-time Team Chat**: Built-in communication with typing indicators and online statuses.
- **Cloud File Manager**: Manage internal operations and upload documents securely.
- **Document Scanners**: Easily scan physical documents and receipts.
- **AI Assistant**: Smart integrations to automate daily operations and answer queries.

### 🎨 Premium Experience
- **Role-Based Access**: Specialized views for Owners, Staff, and Customers.
- **Premium Customization**: Dark mode, collapsible sidebars, and customizable theme features.
- **Dynamic Dashboard**: Real-time business metrics and beautiful charting components.

---

## 🛠 Tech Stack

Built with cutting-edge, industry-standard modern web technologies:

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **UI & Components**: [React 19](https://react.dev/), [ShadCN UI](https://ui.shadcn.com/), [Framer Motion](https://www.framer.com/motion/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Backend & Database**: [Firebase](https://firebase.google.com/) (Authentication, Firestore, Storage)
- **Visualization**: [Recharts](https://recharts.org/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Desktop Ready**: Pre-configured for Electron wrappers for native desktop experience.

---

## � Getting Started

Follow these steps to set up the project locally on your machine.

### Prerequisites
Make sure you have Node.js and npm installed.

### 1. Clone the repository
```bash
git clone https://github.com/Subhan-Haider/blizflow_Fixing.git
cd bizflow
```

### 2. Install dependencies
```bash
npm install
```

### 3. Environment Variables
Copy the environment template to create your local environment file:
```bash
cp env.example.template .env.local
```
Then, carefully add your Firebase credentials and API keys to `.env.local`.

### 4. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### 5. Build for Production
```bash
npm run build
```

---

## 📁 Project Structure

A quick look at the top-level files and directories you'll see in this project:

```text
bizflow/
├── PROJECT_DETAILS.md    # 👈 Complete Feature List & Tech Stack Breakdown
├── SECURITY.md           # 👈 Full Security Architecture & Best Practices
├── desktop-app/          # Electron configuration for native desktop build
├── docs/                 # Detailed Application Documentation
├── src/                  
│   ├── app/              # Next.js 15 App Router pages & API routes
│   ├── components/       # Reusable React & ShadCN components
│   ├── firebase/         # Firebase integration & hooks
│   ├── lib/              # Utility functions & API helpers
│   ├── services/         # Dedicated service classes (AI, CRM, etc.)
│   └── types/            # Global TypeScript definitions
├── firestore.rules       # Strict Firebase security rules
├── next.config.js        # Next.js configuration
├── tailwind.config.ts    # Tailwind CSS styling configuration
└── package.json          # Project dependencies & build scripts
```

---

## 🔐 Security & Database

### Data Isolation
All data is strictly stored in Firestore using a hierarchical tenant model, guaranteeing that user data remains uniquely isolated based on their authenticated `{userId}`:

```text
/users/{userId}/
  ├── clients/
  ├── invoices/
  ├── expenses/
  ├── inventory/
  ├── projects/
  └── files/
```

### Security Best Practices
This repository has been audited. **Never commit sensitive credentials to GitHub.**
- Environment variables properly configured using Next.js runtime protections.
- API keys secured and isolated from public clients.
- `firestore.rules` implements strict read/write security.

---

## 🤝 Contributing

When contributing or extending features to BizFlow:
1. Adhere to the existing design choices (use Tailwind & ShadCN).
2. Utilize TypeScript heavily for robust types.
3. Update Firestore security rules (`firestore.rules`) if adding new collections.
4. Test components locally before committing your changes.

---

## 📞 Support

For deployment questions or issues:
1. Review the existing documentation files in the `docs/` folder.
2. Check Firestore rules and Database configuration if facing access errors.

<hr>

<p align="center">
  <i>Built for modern businesses globally. Happy Coding! 🚀</i>
</p>
