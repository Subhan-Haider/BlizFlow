import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
// Firebase client configuration is supplied by the environment.
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Check required configuration before initializing the client SDK.
const requiredFields = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'] as const;
const missingFields = requiredFields.filter(field => !firebaseConfig[field]?.trim());
if (missingFields.length) {
  throw new Error(
    `Missing Firebase client configuration: ${missingFields.join(', ')}. Set the corresponding NEXT_PUBLIC_FIREBASE_* variables.`,
  );
}

// Initialize Firebase app with error handling
let app: any;
try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  console.log('[Firebase] ✅ Firebase app initialized successfully');
} catch (error) {
  console.error('[Firebase] ❌ Failed to initialize Firebase app:', error);
  throw error;
}

// Initialize Auth with error handling
let auth: any;
try {
  auth = getAuth(app);
  console.log('[Firebase] ✅ Firebase Auth initialized successfully');
} catch (error) {
  console.error('[Firebase] ❌ Failed to initialize Firebase Auth:', error);
  throw error;
}

// Export auth for use in other modules
export { auth };
export { app };
