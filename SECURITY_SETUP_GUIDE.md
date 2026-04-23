# 🔐 Security Setup Guide - DO NOT SKIP!

## 🚨 CRITICAL SECURITY BREACH DETECTED & FIXED

Your repository previously contained **exposed Firebase service account credentials and API keys**. These have been removed from git history, but you must take immediate action to secure your application.

## ⚠️ IMMEDIATE ACTION REQUIRED

### 1. Regenerate Firebase Service Account Key
```
🔗 Go to: https://console.firebase.google.com/project/invoicing-system-1889d/settings/serviceaccounts/adminsdk

1. Click "Generate new private key"
2. Download the new JSON file
3. Delete the old key from Firebase Console
4. Update your .env.local with new credentials
```

### 2. Rotate API Keys
- **OpenRouter**: Generate new API key at https://openrouter.ai/keys
- **HuggingFace**: Regenerate token at https://huggingface.co/settings/tokens
- **Stripe/PayPal**: Check for suspicious activity and rotate keys if needed

### 3. Update Environment Variables
Create `.env.local` file with your NEW credentials:

```env
# Firebase Client (Safe to expose)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Firebase Admin (KEEP SECRET!)
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=your_service_account@your_project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nyour_new_private_key\n-----END PRIVATE KEY-----\n"

# API Keys (KEEP SECRET!)
OPENROUTER_API_KEY=your_new_openrouter_key
HF_API_KEY=your_new_huggingface_key

# Email
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_new_app_password
```

## 🛡️ Security Best Practices

### What Was Wrong:
- ❌ Firebase service account JSON committed to git
- ❌ Private keys and API keys exposed in repository
- ❌ Environment files with real credentials tracked by git

### Correct Setup:
- ✅ `.gitignore` excludes `.env*`, `firebase-service-account.json`
- ✅ Use `.env.local` for real credentials (auto-ignored)
- ✅ Never commit service account JSON files
- ✅ Rotate compromised keys immediately

### File Structure:
```
/your-project/
├── .env.example          # Shows required variables (no real values)
├── .env.local           # Your real credentials (ignored by git)
├── .gitignore          # Excludes .env*, service-account.json
└── src/                # Your code
```

## 🔍 Verify Security

Run these commands to check your setup:

```bash
# Check if sensitive files are ignored
git ls-files | grep -E "\.env|service-account"

# Should return nothing if properly secured

# Check git status
git status

# Should not show any .env files or sensitive files
```

## 📞 Emergency Contacts

If you suspect your credentials were accessed:
1. **Firebase**: Delete exposed service account key
2. **API Providers**: Contact support to revoke keys
3. **GitHub**: Check repository security alerts
4. **Hosting**: Regenerate deployment tokens

## ✅ Security Checklist

- [ ] Regenerated Firebase service account key
- [ ] Rotated all API keys
- [ ] Updated `.env.local` with new credentials
- [ ] Verified `.gitignore` excludes sensitive files
- [ ] Confirmed no sensitive files in git history
- [ ] Checked for security alerts in GitHub

---

**🚨 PRIORITY**: Complete all security steps before deploying or using the application!

**Last Updated**: December 29, 2025</contents>
</xai:function_call">Create security setup guide
