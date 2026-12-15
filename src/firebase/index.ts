import { app } from './client';
export { auth, firebaseConfig } from './client';
import { getFirestore, enableIndexedDbPersistence, setLogLevel } from "firebase/firestore";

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

export const db = getFirestore(app);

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

