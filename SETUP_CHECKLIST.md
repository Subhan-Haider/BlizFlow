# ✅ Setup Checklist

Follow these steps in order to get your BizFlow application running:

## Step 1: Install Node.js ⚠️ REQUIRED FIRST

- [ ] Download Node.js from https://nodejs.org/
- [ ] Install Node.js (LTS version recommended)
- [ ] **Close and reopen** PowerShell/Command Prompt
- [ ] Verify installation:
  ```powershell
  node --version
  npm --version
  ```
- [ ] ✅ Both commands should show version numbers

**If you see errors, see INSTALL_NODEJS.md for help.**

---

## Step 2: Install Project Dependencies

- [ ] Navigate to project folder:
  ```powershell
  cd "C:\Users\setup\OneDrive\Desktop\INV PRO"
  ```
- [ ] Install dependencies:
  ```powershell
  npm install
  ```
- [ ] ✅ Wait for installation to complete (may take a few minutes)

---

## Step 3: Set Up Firebase

- [ ] Create Firebase account at https://console.firebase.google.com/
- [ ] Create a new Firebase project
- [ ] Enable Authentication:
  - Go to Authentication > Get Started
  - Enable Email/Password
  - Enable Google (optional)
- [ ] Create Firestore Database:
  - Go to Firestore Database
  - Create database (test mode)
  - Choose location
- [ ] Get Firebase configuration:
  - Project Settings > Your apps > Web app
  - Copy configuration values

---

## Step 4: Configure Environment Variables

- [ ] Create `.env.local` file in project root
- [ ] Add your Firebase credentials:
  ```env
  NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
  NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
  NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
  ```

---

## Step 5: Install UI Components

- [ ] Install ShadCN UI components:
  ```powershell
  npx shadcn-ui@latest init
  npx shadcn-ui@latest add button
  npx shadcn-ui@latest add input
  npx shadcn-ui@latest add card
  npx shadcn-ui@latest add label
  npx shadcn-ui@latest add dialog
  ```

---

## Step 6: Run the Application

- [ ] Start development server:
  ```powershell
  npm run dev
  ```
- [ ] ✅ Should see: "Ready on http://localhost:3000"
- [ ] Open browser to http://localhost:3000
- [ ] ✅ Application should load!

---

## 🎉 You're Done!

If all steps are checked, your application should be running!

---

## 📱 Testing Mobile & Desktop Apps

### Android App (Easiest)

- [ ] Navigate to android-app folder:
  ```powershell
  cd android-app
  ```
- [ ] Install dependencies:
  ```powershell
  npm install
  ```
- [ ] Start Metro bundler (Terminal 1):
  ```powershell
  npm start
  ```
- [ ] Run Android app (Terminal 2):
  ```powershell
  npm run android
  ```
- [ ] ✅ App should open on Android emulator/device

**See `HOW_TO_RUN_AND_TEST.md` for detailed instructions.**

### iOS App (Requires macOS)

- [ ] Install CocoaPods:
  ```bash
  sudo gem install cocoapods
  ```
- [ ] Navigate to android-app:
  ```bash
  cd android-app
  npm install
  cd ios && pod install && cd ..
  ```
- [ ] Run iOS app:
  ```bash
  npm start        # Terminal 1
  npm run ios      # Terminal 2
  ```
- [ ] ✅ App should open on iOS Simulator

### Desktop App (macOS, Windows, Linux)

- [ ] Navigate to desktop-app folder:
  ```powershell
  cd desktop-app
  ```
- [ ] Install dependencies:
  ```powershell
  npm install
  ```
- [ ] Run in development:
  ```powershell
  npm run dev
  ```
- [ ] ✅ Electron window should open

**See `HOW_TO_RUN_AND_TEST.md` for complete testing guide.**

---

## 🔧 Common Issues

### "npm is not recognized"
→ **Solution:** Install Node.js (see INSTALL_NODEJS.md)

### "Port 3000 already in use"
→ **Solution:** 
  ```powershell
  npm run dev -- -p 3001
  ```

### "Module not found"
→ **Solution:** Run `npm install` again

### Firebase connection errors
→ **Solution:** Check `.env.local` file has correct values

---

## 📚 Need More Help?

- **Node.js Installation:** See INSTALL_NODEJS.md
- **Full Setup Guide:** See HOW_TO_RUN.md
- **Quick Start:** See QUICK_START.md

