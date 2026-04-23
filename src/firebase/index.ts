import { initializeApp, getApps } from "firebase/app";
import { getAuth, setPersistence, browserLocalPersistence } from "firebase/auth";
import { getFirestore, enableIndexedDbPersistence, setLogLevel } from "firebase/firestore";
import { getMessaging, isSupported } from "firebase/messaging";
import { getStorage } from "firebase/storage";

// Firebase Configuration - Use environment variables with fallbacks for development
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyAeNtTbMxVB8bXEnVEhAqVgAXT-TkyxSGU",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "invoicing-system-1889d.firebaseapp.com",
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://invoicing-system-1889d-default-rtdb.firebaseio.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "invoicing-system-1889d",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "invoicing-system-1889d.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "395808219706",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:395808219706:web:babdc911a85ab9e308cb03",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-53NHX8R9VM",
};

// Validate required Firebase config in production only
const requiredFields: (keyof typeof firebaseConfig)[] = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
const missingFields = requiredFields.filter(field => !firebaseConfig[field]);

if (missingFields.length > 0) {
  const isProduction = process.env.NODE_ENV === 'production';
  const isDevelopment = process.env.NODE_ENV === 'development';

  if (isProduction) {
    throw new Error(
      `Missing required Firebase configuration fields: ${missingFields.join(', ')}. ` +
      'Please check your environment variables and ensure all NEXT_PUBLIC_FIREBASE_* variables are set.'
    );
  } else if (isDevelopment) {
    console.warn(
      `⚠️  Missing Firebase environment variables: ${missingFields.join(', ')}. ` +
      'Using fallback values for development. Please set NEXT_PUBLIC_FIREBASE_* variables in .env.local for production.'
    );
  }
}

// Reduce Firestore log level to suppress connection warnings (they're normal)
// Connection timeouts are expected in offline mode and will auto-retry
if (typeof window !== 'undefined') {
  // Suppress connection timeout warnings - these are normal when offline
  setLogLevel('error'); // Only show errors, not warnings
  
  // Override console.error to filter out Firestore connection warnings
  const originalError = console.error;
  console.error = (...args: any[]) => {
    const message = args[0]?.toString() || '';
    
    // Filter out common third-party or benign errors
    if (
      message.includes('Could not reach Cloud Firestore backend') || 
      message.includes('Backend didn\'t respond within 10 seconds') ||
      message.includes('Geolocation error') ||
      message.includes('getUserMedia is not supported') ||
      message.includes('ResizeObserver') ||
      message.includes('adsbygoogle')
    ) {
      return;
    }

    // Filter out empty system errors logged by our own error handlers
    if (message.startsWith('[System Error]:') && args.length > 1) {
      const errorObj = args[1];
      if (errorObj && typeof errorObj === 'object') {
        const hasLocation = errorObj.location && errorObj.location !== 'unknown';
        const hasError = errorObj.error && Object.keys(errorObj.error).length > 0;
        if (message.includes('Script error.') && !hasLocation && !hasError) {
          return;
        }
      }
    }
    originalError.apply(console, args);
  };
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

// Set default persistence to localStorage (remember login)
if (typeof window !== 'undefined') {
  setPersistence(auth, browserLocalPersistence).catch((error) => {
    console.warn('Failed to set auth persistence:', error);
  });
}
export const db = getFirestore(app);
export const storage = getStorage(app);

// Initialize Firebase Cloud Messaging (only in browser)
let messaging: any = null;
if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported) {
      try {
        messaging = getMessaging(app);
      } catch (error) {
        console.warn('FCM initialization failed:', error);
      }
    }
  });
}
export { messaging };

// Enable offline persistence (only in browser)
if (typeof window !== 'undefined') {
  enableIndexedDbPersistence(db).catch((err) => {
    // Ignore persistence errors (e.g., if multiple tabs are open)
    if (err.code === 'failed-precondition') {
      console.warn('Firestore persistence already enabled in another tab');
    } else if (err.code === 'unimplemented') {
      console.warn('Firestore persistence not supported in this browser');
    }
    // Silently ignore other persistence errors
  });
}

export default app;
export { app };

