'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import googleDriveService from '@/services/googleDriveService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { ArrowLeft, Cloud, Database, Download, Trash2, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/firebase';

export default function AdminBackupPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [storageInfo, setStorageInfo] = useState<{ used: number; total: number; percentage: number } | null>(null);
  const [backups, setBackups] = useState<Array<{ id: string; name: string; createdTime: string; size: number }>>([]);
  const [backingUp, setBackingUp] = useState(false);

  useEffect(() => {
    checkSuperAdmin();
  }, [user]);

  useEffect(() => {
    if (isSuperAdmin) {
      checkConnection();
      loadBackups();
    }
  }, [isSuperAdmin]);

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

  const checkConnection = async () => {
    setLoading(true);
    try {
      const connected = await googleDriveService.isConnected();
      setIsConnected(connected);

      if (connected) {
        const storage = await googleDriveService.getStorageInfo();
        setStorageInfo(storage);
      }
    } catch (error) {
      console.error('Error checking connection:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = () => {
    setConnecting(true);
    try {
      const authUrl = googleDriveService.getAuthUrl();
      window.location.href = authUrl;
    } catch (error: any) {
      toast.error(error.message || 'Failed to initiate Google Drive connection');
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect Google Drive?')) {
      return;
    }

    setLoading(true);
    try {
      const success = await googleDriveService.disconnect();
      if (success) {
        setIsConnected(false);
        setStorageInfo(null);
        setBackups([]);
        toast.success('Google Drive disconnected successfully');
      } else {
        toast.error('Failed to disconnect Google Drive');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to disconnect');
    } finally {
      setLoading(false);
    }
  };

  const loadBackups = async () => {
    if (!isConnected) return;

    setLoading(true);
    try {
      const backupList = await googleDriveService.listBackups();
      setBackups(backupList);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load backups');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBackup = async () => {
    setBackingUp(true);
    try {
      // Collect all data to backup
      const backupData: any = {
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        users: [],
        invoices: [],
        clients: [],
        subscriptions: [],
      };

      // Get all users
      const usersRef = collection(db, 'users');
      const usersSnapshot = await getDocs(usersRef);
      usersSnapshot.forEach((doc) => {
        backupData.users.push({ id: doc.id, ...doc.data() });
      });

      // Get invoices from all users
      for (const userDoc of usersSnapshot.docs) {
        try {
          const invoicesRef = collection(db, 'users', userDoc.id, 'invoices');
          const invoicesSnapshot = await getDocs(invoicesRef);
          invoicesSnapshot.forEach((invoiceDoc) => {
            backupData.invoices.push({
              userId: userDoc.id,
              id: invoiceDoc.id,
              ...invoiceDoc.data(),
            });
          });
        } catch (error) {
          // Skip if no invoices
        }
      }

      // Get clients from all users
      for (const userDoc of usersSnapshot.docs) {
        try {
          const clientsRef = collection(db, 'users', userDoc.id, 'clients');
          const clientsSnapshot = await getDocs(clientsRef);
          clientsSnapshot.forEach((clientDoc) => {
            backupData.clients.push({
              userId: userDoc.id,
              id: clientDoc.id,
              ...clientDoc.data(),
            });
          });
        } catch (error) {
          // Skip if no clients
        }
      }

      // Get subscriptions from all users
      for (const userDoc of usersSnapshot.docs) {
        try {
          const subscriptionsRef = collection(db, 'users', userDoc.id, 'subscriptions');
          const subscriptionsSnapshot = await getDocs(subscriptionsRef);
          subscriptionsSnapshot.forEach((subscriptionDoc) => {
            backupData.subscriptions.push({
              userId: userDoc.id,
              id: subscriptionDoc.id,
              ...subscriptionDoc.data(),
            });
          });
        } catch (error) {
          // Skip if no subscriptions
        }
      }

      // Create backup file
      const fileName = `backup-${new Date().toISOString().split('T')[0]}.json`;
      const fileId = await googleDriveService.createBackup(backupData, fileName);

      if (fileId) {
        toast.success('Backup created successfully!');
        loadBackups();
      } else {
        toast.error('Failed to create backup');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to create backup');
    } finally {
      setBackingUp(false);
    }
  };

  const handleDownloadBackup = async (fileId: string, fileName: string) => {
    setLoading(true);
    try {
      const data = await googleDriveService.downloadBackup(fileId);
      if (data) {
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success('Backup downloaded successfully');
      } else {
        toast.error('Failed to download backup');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to download backup');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBackup = async (fileId: string, fileName: string) => {
    if (!confirm(`Are you sure you want to delete "${fileName}"?`)) {
      return;
    }

    setLoading(true);
    try {
      const success = await googleDriveService.deleteBackup(fileId);
      if (success) {
        toast.success('Backup deleted successfully');
        loadBackups();
      } else {
        toast.error('Failed to delete backup');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete backup');
    } finally {
      setLoading(false);
    }
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  if (loading && !isConnected) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!isSuperAdmin) {
    return null;
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <Button variant="ghost" onClick={() => router.push('/admin')} className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Admin Panel
        </Button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Cloud className="h-8 w-8" />
            Google Drive Backup
          </h1>
          <p className="text-gray-600 mt-2">Connect Google Drive to backup and restore your data</p>
        </div>

        {/* Connection Status */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Connection Status
              </span>
              {isConnected ? (
                <span className="flex items-center gap-2 text-green-600">
                  <CheckCircle2 className="h-5 w-5" />
                  Connected
                </span>
              ) : (
                <span className="flex items-center gap-2 text-gray-400">
                  <XCircle className="h-5 w-5" />
                  Not Connected
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isConnected ? (
              <div className="space-y-4">
                {storageInfo && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Storage Usage</span>
                      <span className="text-sm font-semibold">
                        {formatBytes(storageInfo.used)} / {formatBytes(storageInfo.total)}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{ width: `${Math.min(storageInfo.percentage, 100)}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {storageInfo.percentage.toFixed(1)}% used
                    </p>
                  </div>
                )}
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleDisconnect}>
                    Disconnect
                  </Button>
                  <Button onClick={loadBackups}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-gray-600">
                  Connect your Google Drive account to enable automatic backups and data restoration.
                </p>
                <Button onClick={handleConnect} disabled={connecting}>
                  {connecting ? 'Connecting...' : 'Connect Google Drive'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Backup Actions */}
        {isConnected && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Create Backup</CardTitle>
              <CardDescription>Create a new backup of all system data</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={handleCreateBackup} disabled={backingUp}>
                {backingUp ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Creating Backup...
                  </>
                ) : (
                  <>
                    <Database className="h-4 w-4 mr-2" />
                    Create Backup Now
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Backup List */}
        {isConnected && (
          <Card>
            <CardHeader>
              <CardTitle>Backup Files</CardTitle>
              <CardDescription>View and manage your backup files</CardDescription>
            </CardHeader>
            <CardContent>
              {backups.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No backups found</p>
              ) : (
                <div className="space-y-2">
                  {backups.map((backup) => (
                    <div
                      key={backup.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex-1">
                        <p className="font-semibold">{backup.name}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(backup.createdTime).toLocaleString()} • {formatBytes(backup.size)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadBackup(backup.id, backup.name)}
                        >
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteBackup(backup.id, backup.name)}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

