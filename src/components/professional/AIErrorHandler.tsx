'use client';

import { useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { toast } from 'sonner';

/**
 * Global Error Handler Component
 * Basic error detection and logging
 */
export function AIErrorHandler() {
  const { user } = useUser();

  useEffect(() => {
    // Global error handler
    const handleError = (event: ErrorEvent) => {
      try {
        const error = event.error || new Error(event.message);
        const location = event.filename || 'unknown';
        const errorMessage = error.message || String(error) || '';

        // Skip webpack/module loading errors
        if (location.includes('webpack') || 
            location.includes('chunks') ||
            errorMessage.includes('auth/popup-closed-by-user') ||
            errorMessage.includes('auth/cancelled-popup-request')) {
          return;
        }

        console.error(`[System Error]: ${errorMessage}`, { location, userId: user?.uid, error });
      } catch (err) {
        console.warn('Error in error handler:', err);
      }
    };

    // Unhandled promise rejection handler
    const handleRejection = (event: PromiseRejectionEvent) => {
      try {
        const reason = event.reason?.toString() || '';
        
        if (reason.includes('webpack') || 
            reason.includes('chunks') ||
            reason.includes('auth/popup-closed-by-user')) {
          return;
        }

        console.error('[Unhandled Rejection]:', event.reason);
      } catch (err) {
        console.warn('Error in rejection handler:', err);
      }
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, [user?.uid]);

  return null;
}
