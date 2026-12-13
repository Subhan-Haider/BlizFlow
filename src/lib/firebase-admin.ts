import { getApps, initializeApp, cert, getApp, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getAuth, Auth } from 'firebase-admin/auth';

// Suppress Firebase Admin SDK credential warnings and prevent errors
if (typeof process !== 'undefined') {
  // Prevent Firebase Admin from trying to load default credentials in non-GCP environments
  if (!process.env.FIREBASE_PROJECT_ID || !process.env.FIREBASE_CLIENT_EMAIL || !process.env.FIREBASE_PRIVATE_KEY) {
    // Set dummy config to prevent "Could not load the default credentials" error
    process.env.FIREBASE_CONFIG = JSON.stringify({
      projectId: 'not-configured',
    });

    // Suppress Firebase Admin warnings in console
    const originalWarn = console.warn;
    console.warn = (...args) => {
      if (args[0] && typeof args[0] === 'string' &&
        (args[0].includes('Could not load the default credentials') ||
          args[0].includes('Firebase credential'))) {
        // Suppress these specific warnings
        return;
      }
      originalWarn.apply(console, args);
    };
  }
}

function createAdminApp(): App | null {
  // Skip initialization during build time
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    console.log('Skipping Firebase Admin initialization during build');
    return null;
  }

  const adminAppName = 'admin';
  const apps = getApps();
  const existingApp = apps.find(a => a.name === adminAppName);
  if (existingApp) {
    return existingApp;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;

  // Robustly handle the private key, which is often the source of authentication errors
  let privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (privateKey) {
    // 1. Remove surrounding quotes and whitespace
    privateKey = privateKey.trim();
    if ((privateKey.startsWith('"') && privateKey.endsWith('"')) ||
      (privateKey.startsWith("'") && privateKey.endsWith("'"))) {
      privateKey = privateKey.substring(1, privateKey.length - 1).trim();
    }

    // 2. Normalize escaped newlines (handle both \n, \\n, and \r)
    // We do this first to catch any literal \n strings
    privateKey = privateKey.replace(/\\n/g, '\n').replace(/\\r/g, '');

    // 3. Ensure proper PEM structure
    const header = '-----BEGIN PRIVATE KEY-----';
    const footer = '-----END PRIVATE KEY-----';

    // Extract the base64 content and re-format it strictly
    if (privateKey.includes(header) && privateKey.includes(footer)) {
      const parts = privateKey.split(header);
      const afterHeader = parts[1].split(footer);
      // Remove EVERYTHING that isn't base64 (including newlines, spaces, and literal \n)
      const body = afterHeader[0].replace(/\\n/g, '').replace(/\s+/g, '');
      
      // Reconstruct with proper line breaks every 64 characters
      const formattedBody = body.match(/.{1,64}/g)?.join('\n') || body;
      privateKey = `${header}\n${formattedBody}\n${footer}`;
    } else if (!privateKey.includes('-----')) {
      // It's just the raw base64 body or a malformed PEM
      const cleanBody = privateKey.replace(/\\n/g, '').replace(/\s+/g, '');
      const formattedBody = cleanBody.match(/.{1,64}/g)?.join('\n') || cleanBody;
      privateKey = `${header}\n${formattedBody}\n${footer}`;
    }
  }

  if (projectId && clientEmail && privateKey) {
    try {
      console.log('--- Initializing Firebase Admin SDK ---');
      console.log(`   Project ID: ${projectId}`);
      console.log(`   Client Email: ${clientEmail}`);

      // Basic validation: Check if email contains project ID
      const emailDomain = clientEmail.split('@')[1];
      if (emailDomain && !emailDomain.includes(projectId) && !projectId.includes(emailDomain.split('.')[0])) {
        console.warn(`⚠️  Project ID mismatch? Project ID is "${projectId}" but client email domain is "${emailDomain}".`);
      }

      // Check for common terminal/pasting issues
      if (privateKey.includes('...')) {
        console.error('❌ ERROR: Private key contains "..." placeholders. Please paste the FULL key from the JSON file.');
      }

      const header = '-----BEGIN PRIVATE KEY-----';
      const footer = '-----END PRIVATE KEY-----';

      if (!privateKey.includes(header)) {
        console.warn('⚠️  Private key missing header. Attempting to wrap...');
        const cleanKey = privateKey.replace(/\s+/g, '');
        privateKey = `${header}\n${cleanKey.match(/.{1,64}/g)?.join('\n')}\n${footer}`;
      }

      // Final check: print the first and last 20 characters of the key
      console.log(`   Key Start: ${privateKey.substring(0, 30)}...`);
      console.log(`   Key End: ...${privateKey.substring(privateKey.length - 30)}`);

      return initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      }, adminAppName);
    } catch (error: any) {
      console.error('❌ Failed to initialize Firebase Admin with credentials:');
      console.error(`   Error Message: ${error.message}`);
      if (error.code) console.error(`   Error Code: ${error.code}`);
      return null;
    }
  }

  console.log('Firebase Admin missing credentials:', {
    hasProjectId: !!projectId,
    hasClientEmail: !!clientEmail,
    hasPrivateKey: !!privateKey
  });

  // Try fallback for default environment (e.g. Google Cloud Run/Functions)
  // Only try this if we are likely in a Google environment or explicitly asked
  if (typeof window === 'undefined') {
    const isGoogleEnv = process.env.GCP_PROJECT || process.env.GOOGLE_CLOUD_PROJECT || process.env.FUNCTION_NAME;
    
    if (isGoogleEnv) {
      try {
        return initializeApp(undefined as any, adminAppName);
      } catch (error) {
        console.warn('Firebase Admin SDK fallback initialization failed:', error);
      }
    }
    
    console.warn('Firebase Admin SDK not configured. Some features may be limited.');
    console.warn('To enable full functionality, set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in your .env.local file.');
    return null;
  } else {
    // Don't try to initialize Admin SDK in browser
    return null;
  }
}

const adminApp = createAdminApp();
export { adminApp };

// Export getters that return null if adminApp is not initialized
export const adminDb: Firestore | null = adminApp ? getFirestore(adminApp) : null;
export const adminAuth: Auth | null = adminApp ? getAuth(adminApp) : null;

// Utility function to check if Firebase Admin SDK is configured
export const isFirebaseAdminConfigured = (): boolean => {
  return !!(adminApp && adminAuth && adminDb);
};

// Utility function to log Firebase Admin status
export const logFirebaseAdminStatus = (): void => {
  if (isFirebaseAdminConfigured()) {
    console.log('✅ Firebase Admin SDK is configured and ready');
  } else {
    console.log('⚠️  Firebase Admin SDK is not configured');
    console.log('   Some features may be limited. To enable full functionality:');
    console.log('   1. Set FIREBASE_PROJECT_ID in .env.local');
    console.log('   2. Set FIREBASE_CLIENT_EMAIL in .env.local');
    console.log('   3. Set FIREBASE_PRIVATE_KEY in .env.local');
    console.log('   See the Environment Variables section in SECURITY.md for complete setup instructions');
  }
};

// Initialize status logging
if (typeof window === 'undefined') {
  // Only log on server-side to avoid console spam in browser
  setTimeout(() => {
    logFirebaseAdminStatus();

    // Additional helpful logging for first-time setup
    const hasProjectId = !!process.env.FIREBASE_PROJECT_ID;
    const hasClientEmail = !!process.env.FIREBASE_CLIENT_EMAIL;
    const hasPrivateKey = !!process.env.FIREBASE_PRIVATE_KEY;

    if (!hasProjectId || !hasClientEmail || !hasPrivateKey) {
      console.log('\n🔧 Firebase Admin Setup Required:');
      if (!hasProjectId) console.log('   ❌ FIREBASE_PROJECT_ID not set');
      if (!hasClientEmail) console.log('   ❌ FIREBASE_CLIENT_EMAIL not set');
      if (!hasPrivateKey) console.log('   ❌ FIREBASE_PRIVATE_KEY not set');
      console.log('   📖 See the Environment Variables section in SECURITY.md for setup instructions\n');
    }
  }, 1000);
}

export default adminApp;
