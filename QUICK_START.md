# 🚀 Quick Start - Run BizFlow

## Step-by-Step Instructions

### 1️⃣ Install Dependencies
```bash
npm install
```

### 2️⃣ Set Up Firebase

1. Create a Firebase project at https://console.firebase.google.com/
2. Enable Authentication (Email/Password)
3. Create Firestore Database (test mode)
4. Copy your Firebase config

### 3️⃣ Create Environment File

Create `.env.local` file in the root directory:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### 4️⃣ Run the App

```bash
npm run dev
```

Open http://localhost:3000 in your browser!

---

## ⚠️ Before Running

You need to create these files first (see HOW_TO_RUN.md for details):

- `src/app/globals.css` - Global styles
- `src/app/layout.tsx` - Root layout
- UI components (Button, Input, Card, Label, Dialog)

---

## 📖 Full Instructions

See **HOW_TO_RUN.md** for complete setup guide.

