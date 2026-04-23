# 🚀 Deployment Guide - Publishing BizFlow

## 📋 Pre-Deployment Checklist

Before deploying, make sure:
- ✅ All features are working locally
- ✅ Environment variables are documented
- ✅ Firebase project is set up
- ✅ API keys are ready
- ✅ Build works without errors (`npm run build`)

## 🎯 Recommended: Deploy to Vercel (Easiest for Next.js)

Vercel is made by the creators of Next.js and is the easiest deployment option.

### Step 1: Prepare Your Code

1. **Commit your code to Git**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   ```

2. **Push to GitHub**:
   - Create a new repository on GitHub
   - Push your code:
     ```bash
     git remote add origin https://github.com/yourusername/bizflow.git
     git push -u origin main
     ```

### Step 2: Deploy to Vercel

1. **Go to [vercel.com](https://vercel.com)**
   - Sign up/login with GitHub

2. **Import Your Project**:
   - Click "Add New Project"
   - Import your GitHub repository
   - Vercel will auto-detect Next.js

3. **Configure Environment Variables**:
   Add these in Vercel's project settings:
   ```
   NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
   NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id
   OPENROUTER_API_KEY=your_openrouter_key
   NEXT_PUBLIC_OPENROUTER_API_KEY=your_openrouter_key
   HF_API_KEY=your_huggingface_key
   NEXT_PUBLIC_HF_API_KEY=your_huggingface_key
   ```

4. **Deploy**:
   - Click "Deploy"
   - Wait for build to complete
   - Your app will be live at `your-app.vercel.app`

### Step 3: Configure Firebase for Production

1. **Add Authorized Domains**:
   - Go to Firebase Console → Authentication → Settings
   - Add your Vercel domain to authorized domains

2. **Update Firebase Rules** (if needed):
   - Go to Firestore Database → Rules
   - Ensure rules allow authenticated users

## 🌐 Alternative: Deploy to Netlify

### Step 1: Build Settings

1. **Go to [netlify.com](https://netlify.com)**
   - Sign up/login

2. **Deploy Settings**:
   - Build command: `npm run build`
   - Publish directory: `.next`
   - Node version: `18.x` or `20.x`

3. **Add Environment Variables** (same as Vercel)

4. **Deploy**:
   - Connect to GitHub or drag & drop your build folder

## 🔧 Other Deployment Options

### Option 3: Deploy to Railway

1. Go to [railway.app](https://railway.app)
2. Create new project from GitHub
3. Add environment variables
4. Deploy automatically

### Option 4: Deploy to Render

1. Go to [render.com](https://render.com)
2. Create new Web Service
3. Connect GitHub repository
4. Build command: `npm run build`
5. Start command: `npm start`
6. Add environment variables

### Option 5: Self-Hosted (VPS/Server)

1. **Build the app**:
   ```bash
   npm run build
   ```

2. **Start production server**:
   ```bash
   npm start
   ```

3. **Use PM2 for process management**:
   ```bash
   npm install -g pm2
   pm2 start npm --name "bizflow" -- start
   pm2 save
   pm2 startup
   ```

4. **Set up Nginx** (reverse proxy):
   ```nginx
   server {
       listen 80;
       server_name yourdomain.com;
       
       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

## 🔐 Environment Variables for Production

### Required Variables:

```env
# Firebase (Required)
NEXT_PUBLIC_FIREBASE_API_KEY=your_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id

# API Keys (Optional - for AI features)
OPENROUTER_API_KEY=your_key
NEXT_PUBLIC_OPENROUTER_API_KEY=your_key
HF_API_KEY=your_key
NEXT_PUBLIC_HF_API_KEY=your_key

# API URLs (Optional - defaults provided)
DUCKDUCKGO_API_URL=https://api.duckduckgo.com/
WIKIPEDIA_API_URL=https://en.wikipedia.org/w/api.php
```

## 📝 Build and Test Locally First

Before deploying, test the production build:

```bash
# Build the app
npm run build

# Test production build locally
npm start
```

Visit `http://localhost:3000` to test.

## ✅ Post-Deployment Steps

1. **Test Your Live Site**:
   - Sign up/Sign in
   - Create an invoice
   - Add a client
   - Test all features

2. **Set Up Custom Domain** (Optional):
   - Vercel/Netlify: Add domain in project settings
   - Update DNS records
   - SSL certificate auto-generated

3. **Monitor Performance**:
   - Check Vercel/Netlify analytics
   - Monitor Firebase usage
   - Set up error tracking (optional)

4. **Update Firebase Settings**:
   - Add production domain to authorized domains
   - Update OAuth redirect URLs if using Google Sign-In

## 🚨 Common Issues & Solutions

### Issue: Build Fails
- **Solution**: Check for TypeScript errors, missing dependencies
- Run `npm run build` locally first

### Issue: Environment Variables Not Working
- **Solution**: Make sure all `NEXT_PUBLIC_` variables are set
- Restart deployment after adding variables

### Issue: Firebase Auth Not Working
- **Solution**: Add your domain to Firebase authorized domains
- Check Firebase project settings

### Issue: API Routes Not Working
- **Solution**: Ensure server-side variables (without `NEXT_PUBLIC_`) are set
- Check API route logs in deployment platform

## 📊 Recommended: Vercel (Best Choice)

**Why Vercel?**
- ✅ Made by Next.js creators
- ✅ Zero configuration needed
- ✅ Automatic HTTPS
- ✅ Global CDN
- ✅ Free tier available
- ✅ Easy environment variable management
- ✅ Automatic deployments from GitHub

## 🎯 Quick Start: Deploy to Vercel in 5 Minutes

1. **Push to GitHub** (if not already)
2. **Go to vercel.com** → Sign in with GitHub
3. **Import Project** → Select your repository
4. **Add Environment Variables** → Copy from `.env.local`
5. **Deploy** → Click "Deploy"
6. **Done!** → Your app is live

## 📚 Additional Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [Firebase Hosting](https://firebase.google.com/docs/hosting)
- [Netlify Documentation](https://docs.netlify.com)

---

**Ready to deploy? Start with Vercel - it's the easiest option!** 🚀

