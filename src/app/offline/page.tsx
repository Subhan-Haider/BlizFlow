'use client';

import React, { useEffect, useState } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { offlineCache } from '@/lib/offline';

export default function OfflinePage() {
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    const checkOnline = () => {
      setIsOnline(offlineCache.isOnline());
    };

    checkOnline();
    const interval = setInterval(checkOnline, 1000);

    offlineCache.setupListeners(
      () => {
        setIsOnline(true);
        // Reload page when back online
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      },
      () => {
        setIsOnline(false);
      }
    );

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center space-y-6 p-8">
        <WifiOff className="h-24 w-24 mx-auto text-gray-400" />
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            You're Offline
          </h1>
          <p className="text-gray-600 max-w-md">
            It looks like you've lost your internet connection. Some features may be limited.
          </p>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-2">
            <div className={`h-3 w-3 rounded-full ${isOnline ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-sm text-gray-600">
              {isOnline ? 'Connection restored' : 'No internet connection'}
            </span>
          </div>
          <Button
            onClick={() => window.location.reload()}
            variant="outline"
            className="mt-4"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry Connection
          </Button>
        </div>
        <div className="mt-8 p-4 bg-blue-50 rounded-lg max-w-md mx-auto">
          <p className="text-sm text-blue-800">
            <strong>Offline Mode:</strong> You can still view cached data. Changes will sync when you're back online.
          </p>
        </div>
      </div>
    </div>
  );
}

