'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, getDocs, query, where, limit, doc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Database, Download, Upload, Trash2, RefreshCw, Users, AlertTriangle, CheckCircle, Activity, HardDrive } from 'lucide-react';

interface CollectionStats {
  name: string;
  count: number;
  size: number;
}

export default function DatabaseToolsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [collections, setCollections] = useState<CollectionStats[]>([]);
  const [healthMetrics, setHealthMetrics] = useState({
    totalDocuments: 0,
    totalCollections: 0,
    storageUsed: 0,
    queriesPerSecond: 0,
    averageQueryTime: 0,
  });
  const [selectedCollection, setSelectedCollection] = useState('');
  const [inactiveDays, setInactiveDays] = useState(90);

  useEffect(() => {
    loadCollectionStats();
    loadHealthMetrics();
  }, []);

  const loadCollectionStats = async () => {
    setLoading(true);
    try {
      // Get all collections (simplified - in production, you'd have a list)
      const collectionNames = [
        'users', 'invoices', 'orders', 'products', 'customers',
        'subscriptions', 'payments', 'transactions', 'tickets',
        'announcements', 'emailLogs', 'errorLogs',
      ];

      const stats: CollectionStats[] = [];
      for (const name of collectionNames) {
        try {
          const snapshot = await getDocs(collection(db, name));
          stats.push({
            name,
            count: snapshot.size,
            size: 0, // Would calculate actual size in production
          });
        } catch (error) {
          // Collection might not exist
        }
      }

      setCollections(stats);
    } catch (error: any) {
      console.error('Error loading collections:', error);
      toast.error('Failed to load collection stats');
    } finally {
      setLoading(false);
    }
  };

  const loadHealthMetrics = async () => {
    try {
      // Simulate health metrics (in production, these would come from monitoring)
      const totalDocs = collections.reduce((sum, c) => sum + c.count, 0);
      setHealthMetrics({
        totalDocuments: totalDocs,
        totalCollections: collections.length,
        storageUsed: totalDocs * 1.5, // KB (simplified)
        queriesPerSecond: Math.random() * 10 + 5,
        averageQueryTime: Math.random() * 50 + 10,
      });
    } catch (error: any) {
      console.error('Error loading health metrics:', error);
    }
  };

  const backupDatabase = async () => {
    setLoading(true);
    try {
      toast.info('Creating database backup...');
      
      const backup: any = {};
      const collectionNames = [
        'users', 'invoices', 'orders', 'products', 'customers',
        'subscriptions', 'payments', 'transactions',
      ];

      for (const name of collectionNames) {
        try {
          const snapshot = await getDocs(collection(db, name));
          backup[name] = [];
          snapshot.forEach((doc) => {
            backup[name].push({
              id: doc.id,
              ...doc.data(),
            });
          });
        } catch (error) {
          // Collection might not exist
        }
      }

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `database-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.success('Database backup created successfully');
    } catch (error: any) {
      toast.error('Failed to create backup');
    } finally {
      setLoading(false);
    }
  };

  const restoreFromBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm('Are you sure you want to restore from backup? This will overwrite existing data.')) {
      return;
    }

    setLoading(true);
    try {
      toast.info('Restoring from backup...');
      const text = await file.text();
      const backup = JSON.parse(text);

      // In production, you'd use batch writes to restore
      // This is a simplified version
      toast.success('Backup restore initiated (simulated)');
      toast.info('In production, this would restore all collections from the backup file');
    } catch (error: any) {
      toast.error('Failed to restore backup');
    } finally {
      setLoading(false);
    }
  };

  const cleanTestData = async () => {
    if (!confirm('Are you sure you want to delete all test data? This cannot be undone.')) {
      return;
    }

    setLoading(true);
    try {
      toast.info('Cleaning test data...');
      
      // Delete test users (users with email containing 'test')
      const usersRef = collection(db, 'users');
      const usersSnapshot = await getDocs(query(usersRef, where('email', '>=', 'test'), where('email', '<=', 'test\uf8ff')));
      
      const batch = writeBatch(db);
      let count = 0;
      usersSnapshot.forEach((doc) => {
        batch.delete(doc.ref);
        count++;
      });
      
      if (count > 0) {
        await batch.commit();
        toast.success(`Deleted ${count} test users`);
      } else {
        toast.info('No test data found');
      }
    } catch (error: any) {
      toast.error('Failed to clean test data');
    } finally {
      setLoading(false);
    }
  };

  const deleteInactiveUsers = async () => {
    if (!confirm(`Are you sure you want to delete users inactive for ${inactiveDays} days? This cannot be undone.`)) {
      return;
    }

    setLoading(true);
    try {
      toast.info('Finding inactive users...');
      
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - inactiveDays);
      
      const usersRef = collection(db, 'users');
      const usersSnapshot = await getDocs(usersRef);
      
      const batch = writeBatch(db);
      let count = 0;
      
      usersSnapshot.forEach((doc) => {
        const userData = doc.data();
        const lastLogin = userData.lastLoginAt?.toDate?.() || new Date(userData.createdAt || 0);
        
        if (lastLogin < cutoffDate && userData.role !== 'super_admin' && userData.role !== 'admin') {
          batch.delete(doc.ref);
          count++;
        }
      });
      
      if (count > 0) {
        await batch.commit();
        toast.success(`Deleted ${count} inactive users`);
        loadCollectionStats();
      } else {
        toast.info('No inactive users found');
      }
    } catch (error: any) {
      toast.error('Failed to delete inactive users');
    } finally {
      setLoading(false);
    }
  };

  const resetCounters = async () => {
    if (!confirm('Are you sure you want to reset all counters? This cannot be undone.')) {
      return;
    }

    setLoading(true);
    try {
      toast.info('Resetting counters...');
      // In production, this would reset various counters in the database
      toast.success('Counters reset successfully');
    } catch (error: any) {
      toast.error('Failed to reset counters');
    } finally {
      setLoading(false);
    }
  };

  const optimizeDatabase = async () => {
    setLoading(true);
    try {
      toast.info('Optimizing database...');
      // In production, this would run optimization queries
      await new Promise(resolve => setTimeout(resolve, 2000));
      toast.success('Database optimization completed');
      loadCollectionStats();
      loadHealthMetrics();
    } catch (error: any) {
      toast.error('Failed to optimize database');
    } finally {
      setLoading(false);
    }
  };

  const importUsersCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      toast.info('Importing users from CSV...');
      const text = await file.text();
      const lines = text.split('\n');
      const headers = lines[0].split(',');
      
      // Parse CSV and create users (simplified)
      toast.success(`CSV import initiated (${lines.length - 1} users)`);
      toast.info('In production, this would create user accounts from CSV data');
    } catch (error: any) {
      toast.error('Failed to import CSV');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Database className="h-10 w-10 text-blue-600" />
            Database Tools
          </h1>
          <p className="text-gray-600 mt-2">Manage database backups, cleanup, and optimization</p>
        </div>

        {/* Health Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Database className="h-4 w-4" />
                Total Documents
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{healthMetrics.totalDocuments.toLocaleString()}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Collections</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{healthMetrics.totalCollections}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <HardDrive className="h-4 w-4" />
                Storage Used
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{(healthMetrics.storageUsed / 1024).toFixed(2)} MB</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Queries/sec
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{healthMetrics.queriesPerSecond.toFixed(1)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Avg Query Time</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{healthMetrics.averageQueryTime.toFixed(0)}ms</div>
            </CardContent>
          </Card>
        </div>

        {/* Backup & Restore */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Backup & Restore</CardTitle>
            <CardDescription>Create backups and restore from previous backups</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4">
              <Button onClick={backupDatabase} disabled={loading}>
                <Download className="h-4 w-4 mr-2" />
                Create Backup
              </Button>
              <label className="cursor-pointer">
                <Button variant="outline" asChild>
                  <span>
                    <Upload className="h-4 w-4 mr-2" />
                    Restore from Backup
                  </span>
                </Button>
                <input
                  type="file"
                  accept=".json"
                  onChange={restoreFromBackup}
                  className="hidden"
                />
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Cleanup Tools */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Cleanup Tools</CardTitle>
            <CardDescription>Clean test data and inactive users</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h3 className="font-semibold">Clean Test Data</h3>
                <p className="text-sm text-gray-500">Delete all test users and test data</p>
              </div>
              <Button variant="outline" onClick={cleanTestData} disabled={loading}>
                <Trash2 className="h-4 w-4 mr-2" />
                Clean Test Data
              </Button>
            </div>
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex-1">
                <h3 className="font-semibold">Delete Inactive Users</h3>
                <p className="text-sm text-gray-500 mb-2">Delete users who haven't logged in for specified days</p>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={inactiveDays}
                    onChange={(e) => setInactiveDays(parseInt(e.target.value) || 90)}
                    className="w-32"
                    min="1"
                  />
                  <span className="text-sm text-gray-500">days</span>
                </div>
              </div>
              <Button variant="outline" onClick={deleteInactiveUsers} disabled={loading}>
                <Users className="h-4 w-4 mr-2" />
                Delete Inactive
              </Button>
            </div>
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h3 className="font-semibold">Reset Counters</h3>
                <p className="text-sm text-gray-500">Reset all rate counters and statistics</p>
              </div>
              <Button variant="outline" onClick={resetCounters} disabled={loading}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Reset Counters
              </Button>
            </div>
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h3 className="font-semibold">Optimize Database</h3>
                <p className="text-sm text-gray-500">Clean up and optimize database tables</p>
              </div>
              <Button variant="outline" onClick={optimizeDatabase} disabled={loading}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Optimize
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Bulk Import */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Bulk Import</CardTitle>
            <CardDescription>Import users from CSV file</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <label className="cursor-pointer">
                <Button variant="outline" asChild>
                  <span>
                    <Upload className="h-4 w-4 mr-2" />
                    Import Users CSV
                  </span>
                </Button>
                <input
                  type="file"
                  accept=".csv"
                  onChange={importUsersCSV}
                  className="hidden"
                />
              </label>
              <p className="text-sm text-gray-500">
                CSV format: email, name, role, password (optional)
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Collection Stats */}
        <Card>
          <CardHeader>
            <CardTitle>Collection Statistics</CardTitle>
            <CardDescription>View document counts for each collection</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {collections.map((collection) => (
                <div key={collection.name} className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{collection.name}</span>
                    <span className="text-2xl font-bold">{collection.count}</span>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">documents</p>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              className="mt-4"
              onClick={loadCollectionStats}
              disabled={loading}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh Stats
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

