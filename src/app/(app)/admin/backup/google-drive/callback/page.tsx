'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import googleDriveService from '@/services/googleDriveService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';

export default function GoogleDriveCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Connecting to Google Drive...');

  useEffect(() => {
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    if (error) {
      setStatus('error');
      setMessage('Authorization was denied or failed. Please try again.');
      setTimeout(() => {
        router.push('/admin/backup');
      }, 3000);
      return;
    }

    if (code) {
      handleCallback(code);
    } else {
      setStatus('error');
      setMessage('No authorization code received. Please try again.');
      setTimeout(() => {
        router.push('/admin/backup');
      }, 3000);
    }
  }, [searchParams, router]);

  const handleCallback = async (code: string) => {
    try {
      const tokens = await googleDriveService.exchangeCodeForTokens(code);
      
      if (tokens) {
        setStatus('success');
        setMessage('Successfully connected to Google Drive! Redirecting...');
        
        // Check for redirect path in sessionStorage
        const redirectPath = sessionStorage.getItem('googleDriveRedirect') || '/admin/backup';
        sessionStorage.removeItem('googleDriveRedirect');
        
        setTimeout(() => {
          router.push(redirectPath);
        }, 2000);
      } else {
        setStatus('error');
        setMessage('Failed to exchange authorization code. Please try again.');
        
        const redirectPath = sessionStorage.getItem('googleDriveRedirect') || '/admin/backup';
        sessionStorage.removeItem('googleDriveRedirect');
        
        setTimeout(() => {
          router.push(redirectPath);
        }, 3000);
      }
    } catch (error: any) {
      setStatus('error');
      setMessage(error.message || 'An error occurred. Please try again.');
      
      const redirectPath = sessionStorage.getItem('googleDriveRedirect') || '/admin/backup';
      sessionStorage.removeItem('googleDriveRedirect');
      
      setTimeout(() => {
        router.push(redirectPath);
      }, 3000);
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

