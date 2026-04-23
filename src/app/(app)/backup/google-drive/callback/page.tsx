'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import googleDriveService from '@/services/googleDriveService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';

export default function GoogleDriveCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useUser();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Connecting to Google Drive...');

  useEffect(() => {
    const code = searchParams.get('code');
    const error = searchParams.get('error');
    const storedUserId = sessionStorage.getItem('googleDriveUserId');

    if (error) {
      setStatus('error');

      // Check for redirect_uri_mismatch error
      const errorDescription = searchParams.get('error_description') || '';
      if (error === 'redirect_uri_mismatch' || errorDescription.includes('redirect_uri_mismatch')) {
        const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
        const expectedUri = `${currentOrigin}/backup/google-drive/callback`;

        setMessage(
          `Redirect URI Mismatch Error\n\n` +
          `The redirect URI "${expectedUri}" is not authorized in Google Cloud Console.\n\n` +
          `To fix this:\n` +
          `1. Go to: https://console.cloud.google.com/apis/credentials\n` +
          `2. Find OAuth 2.0 Client ID: 395808219706-r2l4fftr1h2otii7hstfj9tsci9cup7t\n` +
          `3. Click Edit\n` +
          `4. Add this URI: ${expectedUri}\n` +
          `5. Also add: ${currentOrigin.replace('www.', '')}/backup/google-drive/callback\n` +
          `6. Click Save and wait 1-2 minutes\n\n` +
          `See GOOGLE_OAUTH_REDIRECT_URI_FIX.md for detailed instructions.`
        );
      } else if (error === 'access_denied') {
        setMessage('Authorization was denied. Please try again and grant the necessary permissions.');
      } else {
        setMessage(`Authorization failed: ${error}. ${errorDescription || 'Please try again.'}`);
      }

      const redirectPath = sessionStorage.getItem('googleDriveRedirect') || '/backup';
      sessionStorage.removeItem('googleDriveRedirect');
      sessionStorage.removeItem('googleDriveUserId');
      setTimeout(() => {
        router.push(redirectPath);
      }, 10000); // Give more time to read the error message
      return;
    }

    if (code) {
      // If we have a code, proceed with callback
      // Use stored user ID if user is not yet loaded
      const userId = user?.uid || storedUserId;
      if (userId) {
        handleCallback(code, userId);
      } else {
        setStatus('error');
        setMessage('Authentication required. Please sign in and try again.');
        sessionStorage.removeItem('googleDriveRedirect');
        sessionStorage.removeItem('googleDriveUserId');
        setTimeout(() => {
          router.push('/sign-in');
        }, 3000);
      }
    } else {
      setStatus('error');
      setMessage('No authorization code received. Please try again.');
      const redirectPath = sessionStorage.getItem('googleDriveRedirect') || '/backup';
      sessionStorage.removeItem('googleDriveRedirect');
      sessionStorage.removeItem('googleDriveUserId');
      setTimeout(() => {
        router.push(redirectPath);
      }, 3000);
    }
  }, [searchParams, router, user]);

  const handleCallback = async (code: string, userId: string) => {
    try {
      const tokens = await googleDriveService.exchangeCodeForTokens(code, userId);

      if (tokens) {
        setStatus('success');
        setMessage('Successfully connected to your Google Drive! All images and data will now be automatically backed up. Redirecting...');

        // Check for redirect path in sessionStorage
        const redirectPath = sessionStorage.getItem('googleDriveRedirect') || '/settings/backup-restore';
        sessionStorage.removeItem('googleDriveRedirect');
        sessionStorage.removeItem('googleDriveUserId');

        setTimeout(() => {
          router.push(redirectPath);
        }, 2000);
      } else {
        setStatus('error');
        setMessage('Failed to exchange authorization code. Please check:\n\n1. Google Client Secret is configured in environment variables\n2. Redirect URI is added in Google Cloud Console\n3. Try connecting again');

        const redirectPath = sessionStorage.getItem('googleDriveRedirect') || '/settings/backup-restore';
        sessionStorage.removeItem('googleDriveRedirect');
        sessionStorage.removeItem('googleDriveUserId');

        setTimeout(() => {
          router.push(redirectPath);
        }, 5000);
      }
    } catch (error: any) {
      setStatus('error');
      const errorMessage = error.message || 'An error occurred. Please try again.';
      setMessage(
        `Connection Error:\n\n${errorMessage}\n\n` +
        `To fix this:\n` +
        `1. Make sure GOOGLE_CLIENT_SECRET is set in your .env.local file\n` +
        `2. Check that the redirect URI is added in Google Cloud Console\n` +
        `3. Verify you're using the correct Google account\n` +
        `4. Try disconnecting and reconnecting`
      );

      const redirectPath = sessionStorage.getItem('googleDriveRedirect') || '/settings/backup-restore';
      sessionStorage.removeItem('googleDriveRedirect');
      sessionStorage.removeItem('googleDriveUserId');

      setTimeout(() => {
        router.push(redirectPath);
      }, 8000);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {status === 'loading' && <Loader2 className="h-5 w-5 animate-spin" />}
            {status === 'success' && <CheckCircle2 className="h-5 w-5 text-green-600" />}
            {status === 'error' && <XCircle className="h-5 w-5 text-red-600" />}
            Google Drive Connection
          </CardTitle>
          <CardDescription>{message}</CardDescription>
        </CardHeader>
        <CardContent>
          {status === 'loading' && (
            <div className="text-center py-4">
              <p className="text-sm text-gray-600">Please wait...</p>
            </div>
          )}
          {status === 'success' && (
            <div className="text-center py-4">
              <p className="text-sm text-green-600">Connection successful!</p>
            </div>
          )}
          {status === 'error' && (
            <div className="text-center py-4">
              <p className="text-sm text-red-600">Connection failed.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

