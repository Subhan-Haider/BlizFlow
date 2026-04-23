'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Database, ArrowLeft, Download, Upload, Trash2, RefreshCw, Search } from 'lucide-react';
import { collection, getDocs, query, limit, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/firebase';
import Link from 'next/link';

export default function AdminDatabasePage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [collections, setCollections] = useState<Array<{
    name: string;
    count: number | string;
    lastUpdated: Date | null;
  }>>([]);
  const [selectedCollection, setSelectedCollection] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const collectionNames = [
    'users',
    'invoices',
    'subscriptions',
    'systemSettings',
    'systemLogs',
    'otpCodes',
    'subscriptionPlans',
    'planFeatures',
    'promoCodes',
  ];

  useEffect(() => {
    checkSuperAdmin();
    loadCollections();
  }, [user]);

  const checkSuperAdmin = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    const isSuper = await superAdminService.isSuperAdmin(user.uid);
    setIsSuperAdmin(isSuper);

    if (!isSuper) {
      router.push('/dashboard');
    } else {
      setLoading(false);
    }
  };

  const loadCollections = async () => {
    try {
      const collectionData = await Promise.all(
        collectionNames.map(async (name) => {
          try {
            const snapshot = await getDocs(query(collection(db, name), limit(1)));
            let count = 0;
            let lastDoc: any = null;
            
            // Get approximate count (limited query)
            const allDocs = await getDocs(query(collection(db, name), orderBy('__name__', 'desc'), limit(100)));
            count = allDocs.size;
            if (!allDocs.empty) {
              lastDoc = allDocs.docs[0].data();
            }
            
            return {
              name,
              count: count >= 100 ? '100+' : count,
              lastUpdated: lastDoc?.updatedAt?.toDate?.() || lastDoc?.createdAt?.toDate?.() || null,
            };
          } catch (error) {
            return {
              name,
              count: 0,
              lastUpdated: null,
            };
          }
        })
      );
      
      setCollections(collectionData);
    } catch (error) {
      console.error('Error loading collections:', error);
      toast.error('Failed to load collections');
    }
  };

  const handleExportCollection = async (collectionName: string) => {
    try {
      const snapshot = await getDocs(collection(db, collectionName));
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));

      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${collectionName}-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast.success(`Exported ${collectionName} successfully`);
    } catch (error: any) {
      toast.error(`Failed to export: ${error.message}`);
    }
  };

  const handleClearCollection = async (collectionName: string) => {
    if (!confirm(`Are you sure you want to clear all data from ${collectionName}? This cannot be undone!`)) {
      return;
    }

    try {
      const snapshot = await getDocs(collection(db, collectionName));
      const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
      
      toast.success(`Cleared ${collectionName} successfully`);
      loadCollections();
    } catch (error: any) {
      toast.error(`Failed to clear: ${error.message}`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  const filteredCollections = collections.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="mb-6">
        <Link href="/admin">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin Panel
          </Button>
        </Link>
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Database className="h-8 w-8" />
          Database Management
        </h1>
        <p className="text-gray-600">Manage Firestore collections and data</p>
      </div>

      <div className="space-y-6">
        {/* Search */}
        <Card>
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none z-10" />
              <Input
                className="pl-11"
                placeholder="Search collections..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Collections List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCollections.map((collection) => (
            <Card key={collection.name}>
              <CardHeader>
                <CardTitle className="text-lg">{collection.name}</CardTitle>
                <CardDescription>
                  {typeof collection.count === 'number' ? collection.count : collection.count} documents
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {collection.lastUpdated && (
                  <p className="text-xs text-gray-500">
                    Last updated: {collection.lastUpdated.toLocaleDateString()}
                  </p>
                )}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleExportCollection(collection.name)}
                  >
                    <Download className="h-4 w-4 mr-1" />
                    Export
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleClearCollection(collection.name)}
                    disabled={collection.name === 'systemSettings'}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Clear
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Database Actions</CardTitle>
            <CardDescription>Bulk operations on database</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline" className="w-full" onClick={loadCollections}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh Collections
            </Button>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm text-yellow-800">
                <strong>⚠️ Warning:</strong> Database operations are permanent. Always export data before clearing collections.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

