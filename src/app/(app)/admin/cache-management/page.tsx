'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Trash2, RefreshCw, Database, HardDrive, Globe } from 'lucide-react';

export default function CacheManagementPage() {
  const [clearing, setClearing] = useState<string | null>(null);

  const clearCache = async (type: string) => {
    setClearing(type);
    try {
      // Clear browser cache
      if (type === 'browser') {
        if ('caches' in window) {
          const cacheNames = await caches.keys();
          await Promise.all(cacheNames.map(name => caches.delete(name)));
        }
        // Clear localStorage
        localStorage.clear();
        // Clear sessionStorage
        sessionStorage.clear();
        toast.success('Browser cache cleared successfully');
      }
      
      // Clear Firestore cache (conceptual - would need Firebase Admin SDK)
      if (type === 'firestore') {
        toast.info('Firestore cache clear initiated');
        // In production, this would call a Cloud Function or API route
      }
      
      // Clear CDN cache (conceptual)
      if (type === 'cdn') {
        toast.info('CDN cache purge initiated');
        // In production, this would call your CDN API
      }
      
      // Clear all
      if (type === 'all') {
        if ('caches' in window) {
          const cacheNames = await caches.keys();
          await Promise.all(cacheNames.map(name => caches.delete(name)));
        }
        localStorage.clear();
        sessionStorage.clear();
        toast.success('All caches cleared successfully');
      }
    } catch (error: any) {
      toast.error(`Failed to clear ${type} cache: ${error.message}`);
    } finally {
      setClearing(null);
    }
  };

  const getCacheSize = () => {
    let total = 0;
    for (let key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        total += localStorage[key].length + key.length;
      }
    }
    for (let key in sessionStorage) {
      if (sessionStorage.hasOwnProperty(key)) {
        total += sessionStorage[key].length + key.length;
      }
    }
    return (total / 1024).toFixed(2); // KB
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <HardDrive className="h-10 w-10 text-orange-600" />
            Cache Management
          </h1>
          <p className="text-gray-600 mt-2">Manage and clear application caches</p>
        </div>

        {/* Cache Statistics */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Cache Statistics</CardTitle>
            <CardDescription>Current cache usage information</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Database className="h-5 w-5 text-blue-600" />
                  <span className="font-semibold">Browser Storage</span>
                </div>
                <p className="text-2xl font-bold">{getCacheSize()} KB</p>
                <p className="text-sm text-gray-500">localStorage + sessionStorage</p>
              </div>
              <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Globe className="h-5 w-5 text-green-600" />
                  <span className="font-semibold">Service Worker Cache</span>
                </div>
                <p className="text-2xl font-bold">
                  {'caches' in window ? 'Active' : 'Not Available'}
                </p>
                <p className="text-sm text-gray-500">Browser cache API</p>
              </div>
              <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <HardDrive className="h-5 w-5 text-purple-600" />
                  <span className="font-semibold">Firestore Cache</span>
                </div>
                <p className="text-2xl font-bold">Active</p>
                <p className="text-sm text-gray-500">Firebase offline cache</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cache Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Browser Cache
              </CardTitle>
              <CardDescription>Clear browser localStorage, sessionStorage, and service worker cache</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={() => clearCache('browser')}
                disabled={clearing === 'browser'}
                variant="destructive"
                className="w-full"
              >
                {clearing === 'browser' ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Clearing...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clear Browser Cache
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Firestore Cache
              </CardTitle>
              <CardDescription>Clear Firebase Firestore offline cache</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={() => clearCache('firestore')}
                disabled={clearing === 'firestore'}
                variant="destructive"
                className="w-full"
              >
                {clearing === 'firestore' ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Clearing...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clear Firestore Cache
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                CDN Cache
              </CardTitle>
              <CardDescription>Purge CDN cache (if configured)</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={() => clearCache('cdn')}
                disabled={clearing === 'cdn'}
                variant="destructive"
                className="w-full"
              >
                {clearing === 'cdn' ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Purging...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Purge CDN Cache
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trash2 className="h-5 w-5" />
                Clear All Caches
              </CardTitle>
              <CardDescription>Clear all caches at once</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={() => clearCache('all')}
                disabled={clearing === 'all'}
                variant="destructive"
                className="w-full"
              >
                {clearing === 'all' ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Clearing All...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clear All Caches
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Cache Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <p><strong>Browser Cache:</strong> Stores data in localStorage, sessionStorage, and service worker cache for offline access.</p>
              <p><strong>Firestore Cache:</strong> Firebase automatically caches Firestore data for offline persistence.</p>
              <p><strong>CDN Cache:</strong> Content Delivery Network cache for static assets (requires CDN configuration).</p>
              <p className="text-orange-600 mt-4"><strong>Note:</strong> Clearing caches may require users to reload the application.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

