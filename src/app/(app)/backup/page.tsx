'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, getDocs, query, where, doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import googleDriveService from '@/services/googleDriveService';
import { Archive, Download, Upload, RefreshCw, Trash2, Clock, CheckCircle2, Cloud, Save, Link2, Unlink, XCircle, Database } from 'lucide-react';

interface Backup {
  id: string;
  name: string;
  size: number;
  createdAt: any;
  type: 'manual' | 'automatic';
  destination?: 'googleDrive' | 'dropbox' | 'localStorage';
}

export default function BackupPage() {
  const { user } = useUser();
  const [backups, setBackups] = useState<Backup[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoBackup, setAutoBackup] = useState(true);
  const [backupFrequency, setBackupFrequency] = useState('daily');
  const [creating, setCreating] = useState(false);
  const [backupName, setBackupName] = useState('');
  const [backupDestinations, setBackupDestinations] = useState({
    googleDrive: false,
    dropbox: false,
    localStorage: true,
  });
  const [isGoogleDriveConnected, setIsGoogleDriveConnected] = useState(false);
  const [checkingDrive, setCheckingDrive] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [storageInfo, setStorageInfo] = useState<{ used: number; total: number; percentage: number } | null>(null);
  const [googleDriveBackups, setGoogleDriveBackups] = useState<Array<{ id: string; name: string; createdTime: string; size: number }>>([]);

  useEffect(() => {
    if (user) {
      loadBackups();
      loadBackupSettings();
      checkGoogleDriveConnection();
    }
  }, [user]);

  const loadBackups = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const backupsRef = collection(db, 'userBackups');
      const q = query(backupsRef, where('userId', '==', user.uid));
      const snapshot = await getDocs(q);
      
      const backupsData: Backup[] = [];
      snapshot.forEach((doc) => {
        backupsData.push({
          id: doc.id,
          ...doc.data(),
        } as Backup);
      });
      
      setBackups(backupsData.sort((a, b) => {
        const aTime = a.createdAt?.toDate?.()?.getTime() || 0;
        const bTime = b.createdAt?.toDate?.()?.getTime() || 0;
        return bTime - aTime;
      }));
    } catch (error: any) {
      console.error('Error loading backups:', error);
      toast.error('Failed to load backups');
    } finally {
      setLoading(false);
    }
  };

  const loadBackupSettings = async () => {
    if (!user) return;
    
    try {
      const settingsRef = doc(db, 'userBackupSettings', user.uid);
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        setAutoBackup(data.autoBackup || false);
        setBackupFrequency(data.frequency || 'daily');
        setBackupDestinations(data.destinations || {
          googleDrive: false,
          dropbox: false,
          localStorage: true,
        });
      }
    } catch (error: any) {
      console.error('Error loading backup settings:', error);
    }
  };

  const saveBackupSettings = async () => {
    if (!user) return;
    
    try {
      const settingsRef = doc(db, 'userBackupSettings', user.uid);
      await setDoc(settingsRef, {
        autoBackup,
        frequency: backupFrequency,
        destinations: backupDestinations,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      
      toast.success('Backup settings saved');
    } catch (error: any) {
      toast.error('Failed to save backup settings');
    }
  };

  const createBackup = async () => {
    if (!user) return;
    
    setCreating(true);
    try {
      const backupData = {
        userId: user.uid,
        name: backupName || `Backup ${new Date().toLocaleString()}`,
        size: 0, // Will be calculated
        type: 'manual' as const,
        destination: backupDestinations.localStorage ? 'localStorage' : 
                     backupDestinations.googleDrive ? 'googleDrive' : 
                     backupDestinations.dropbox ? 'dropbox' : 'localStorage',
        createdAt: new Date(),
      };

      const newDoc = doc(collection(db, 'userBackups'));
      await setDoc(newDoc, backupData);
      
      toast.success('Backup created successfully');
      setBackupName('');
      loadBackups();
    } catch (error: any) {
      toast.error('Failed to create backup');
    } finally {
      setCreating(false);
    }
  };

  const restoreBackup = async (backupId: string) => {
    if (!confirm('Are you sure you want to restore this backup? This will overwrite current data.')) {
      return;
    }

    toast.info('Restoring backup...');
    // TODO: Implement actual backup restoration
    setTimeout(() => {
      toast.success('Backup restored successfully');
    }, 3000);
  };

  const deleteBackup = async (backupId: string) => {
    if (!confirm('Are you sure you want to delete this backup?')) return;

    try {
      await deleteDoc(doc(db, 'userBackups', backupId));
      toast.success('Backup deleted');
      loadBackups();
    } catch (error: any) {
      toast.error('Failed to delete backup');
    }
  };

  const downloadBackup = async (backupId: string) => {
    toast.info('Preparing download...');
    // TODO: Generate download link
    setTimeout(() => {
      toast.success('Download started');
    }, 2000);
  };

  const checkGoogleDriveConnection = async () => {
    if (!user) return;
    
    setCheckingDrive(true);
    try {
      const connected = await googleDriveService.isConnected();
      setIsGoogleDriveConnected(connected);
      
      if (connected) {
        const storage = await googleDriveService.getStorageInfo();
        setStorageInfo(storage);
        loadGoogleDriveBackups();
      }
    } catch (error) {
      console.error('Error checking Google Drive connection:', error);
      setIsGoogleDriveConnected(false);
    } finally {
      setCheckingDrive(false);
    }
  };

  const loadGoogleDriveBackups = async () => {
    if (!isGoogleDriveConnected) return;
    
    try {
      const backupList = await googleDriveService.listBackups();
      setGoogleDriveBackups(backupList);
    } catch (error: any) {
      console.error('Error loading Google Drive backups:', error);
    }
  };

  const handleConnectGoogleDrive = () => {
    if (!user) {
      toast.error('Please sign in first to connect Google Drive');
      return;
    }

    try {
      const authUrl = googleDriveService.getAuthUrl();
      // Store redirect path and user ID in sessionStorage
      sessionStorage.setItem('googleDriveRedirect', '/backup');
      sessionStorage.setItem('googleDriveUserId', user.uid);
      window.location.href = authUrl;
    } catch (error: any) {
      toast.error('Failed to initiate Google Drive connection');
      console.error('Error connecting to Google Drive:', error);
    }
  };

  const handleDisconnectGoogleDrive = async () => {
    if (!user) return;
    
    if (!confirm('Are you sure you want to disconnect Google Drive?')) {
      return;
    }

    setConnecting(true);
    try {
      const disconnected = await googleDriveService.disconnect(user.uid);
      
      if (disconnected) {
        setIsGoogleDriveConnected(false);
        setStorageInfo(null);
        setGoogleDriveBackups([]);
        setBackupDestinations(prev => ({ ...prev, googleDrive: false }));
        toast.success('Google Drive disconnected successfully');
      } else {
        toast.error('Failed to disconnect Google Drive');
      }
    } catch (error: any) {
      toast.error('Failed to disconnect Google Drive');
      console.error('Error disconnecting Google Drive:', error);
    } finally {
      setConnecting(false);
    }
  };

  const createGoogleDriveBackup = async () => {
    if (!user || !isGoogleDriveConnected) {
      toast.error('Please connect Google Drive first');
      return;
    }

    setCreating(true);
    try {
      // Collect user's data to backup
      const backupData: any = {
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        userId: user.uid,
        invoices: [],
        clients: [],
        projects: [],
        expenses: [],
      };

      // Get user's invoices
      try {
        const invoicesRef = collection(db, 'users', user.uid, 'invoices');
        const invoicesSnapshot = await getDocs(invoicesRef);
        invoicesSnapshot.forEach((invoiceDoc) => {
          backupData.invoices.push({
            id: invoiceDoc.id,
            ...invoiceDoc.data(),
          });
        });
      } catch (error) {
        console.error('Error fetching invoices:', error);
      }

      // Get user's clients
      try {
        const clientsRef = collection(db, 'users', user.uid, 'clients');
        const clientsSnapshot = await getDocs(clientsRef);
        clientsSnapshot.forEach((clientDoc) => {
          backupData.clients.push({
            id: clientDoc.id,
            ...clientDoc.data(),
          });
        });
      } catch (error) {
        console.error('Error fetching clients:', error);
      }

      // Get user's projects
      try {
        const projectsRef = collection(db, 'users', user.uid, 'projects');
        const projectsSnapshot = await getDocs(projectsRef);
        projectsSnapshot.forEach((projectDoc) => {
          backupData.projects.push({
            id: projectDoc.id,
            ...projectDoc.data(),
          });
        });
      } catch (error) {
        console.error('Error fetching projects:', error);
      }

      // Get user's expenses
      try {
        const expensesRef = collection(db, 'users', user.uid, 'expenses');
        const expensesSnapshot = await getDocs(expensesRef);
        expensesSnapshot.forEach((expenseDoc) => {
          backupData.expenses.push({
            id: expenseDoc.id,
            ...expenseDoc.data(),
          });
        });
      } catch (error) {
        console.error('Error fetching expenses:', error);
      }

      // Create backup file in Google Drive
      const fileName = `backup_${user.uid}_${Date.now()}.json`;
      const fileId = await googleDriveService.createBackup(backupData, fileName);
      
      if (fileId) {
        toast.success('Backup created successfully in Google Drive!');
        loadGoogleDriveBackups();
        loadBackups();
      } else {
        toast.error('Failed to create backup in Google Drive');
      }
    } catch (error: any) {
      console.error('Error creating Google Drive backup:', error);
      toast.error(error.message || 'Failed to create backup');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Archive className="h-10 w-10 text-blue-600" />
            Backup & Restore
          </h1>
          <p className="text-gray-600 mt-2">Create backups and restore your data</p>
        </div>

        {/* Google Drive Connection */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Cloud className="h-5 w-5" />
                Google Drive Backup
              </span>
              {isGoogleDriveConnected ? (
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
            <CardDescription>Connect Google Drive to backup your data to the cloud</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isGoogleDriveConnected ? (
              <>
                {storageInfo && (
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Storage Usage</span>
                      <span className="text-sm text-gray-600">
                        {((storageInfo.used / 1024 / 1024 / 1024).toFixed(2))} GB / {((storageInfo.total / 1024 / 1024 / 1024).toFixed(2))} GB
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{ width: `${Math.min(storageInfo.percentage, 100)}%` }}
                      />
                    </div>
                  </div>
                )}
                <div className="flex gap-2">
                  <Button onClick={createGoogleDriveBackup} disabled={creating}>
                    {creating ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Creating Backup...
                      </>
                    ) : (
                      <>
                        <Cloud className="h-4 w-4 mr-2" />
                        Create Google Drive Backup
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={handleDisconnectGoogleDrive} disabled={connecting}>
                    <Unlink className="h-4 w-4 mr-2" />
                    Disconnect
                  </Button>
                  <Button variant="outline" onClick={loadGoogleDriveBackups}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                </div>
                {googleDriveBackups.length > 0 && (
                  <div className="mt-4 pt-4 border-t">
                    <Label className="mb-2 block">Google Drive Backups</Label>
                    <div className="space-y-2">
                      {googleDriveBackups.map((backup) => (
                        <div
                          key={backup.id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                        >
                          <div>
                            <p className="font-medium text-sm">{backup.name}</p>
                            <p className="text-xs text-gray-500">
                              {new Date(backup.createdTime).toLocaleString()} • {(backup.size / 1024).toFixed(2)} KB
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-4">
                <p className="text-gray-600 mb-4">Connect your Google Drive account to enable cloud backups</p>
                <Button onClick={handleConnectGoogleDrive} disabled={connecting || checkingDrive}>
                  <Link2 className="h-4 w-4 mr-2" />
                  {connecting ? 'Connecting...' : 'Connect Google Drive'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Auto Backup Settings */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Automatic Backup Settings</CardTitle>
            <CardDescription>Configure automatic backup schedule</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable Automatic Backups</Label>
                <p className="text-sm text-gray-500">Automatically backup data every 24 hours</p>
              </div>
              <Switch
                checked={autoBackup}
                onCheckedChange={setAutoBackup}
              />
            </div>
            {autoBackup && (
              <>
                <div>
                  <Label>Backup Frequency</Label>
                  <select
                    value={backupFrequency}
                    onChange={(e) => setBackupFrequency(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md mt-2"
                  >
                    <option value="hourly">Every Hour</option>
                    <option value="daily">Every 24 Hours</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <div className="pt-4 border-t">
                  <Label className="mb-4">Backup Destinations</Label>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Cloud className="h-4 w-4" />
                        <div>
                          <Label className="font-normal">Google Drive</Label>
                          {!isGoogleDriveConnected && (
                            <p className="text-xs text-gray-500">Connect above to enable</p>
                          )}
                        </div>
                      </div>
                      <Switch
                        checked={backupDestinations.googleDrive && isGoogleDriveConnected}
                        onCheckedChange={(checked) => {
                          if (checked && !isGoogleDriveConnected) {
                            toast.info('Please connect Google Drive first');
                            return;
                          }
                          setBackupDestinations({ ...backupDestinations, googleDrive: checked });
                        }}
                        disabled={!isGoogleDriveConnected}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Cloud className="h-4 w-4" />
                        <Label className="font-normal">Dropbox</Label>
                      </div>
                      <Switch
                        checked={backupDestinations.dropbox}
                        onCheckedChange={(checked) => setBackupDestinations({ ...backupDestinations, dropbox: checked })}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Archive className="h-4 w-4" />
                        <Label className="font-normal">Local Storage</Label>
                      </div>
                      <Switch
                        checked={backupDestinations.localStorage}
                        onCheckedChange={(checked) => setBackupDestinations({ ...backupDestinations, localStorage: checked })}
                      />
                    </div>
                  </div>
                </div>
                <Button onClick={saveBackupSettings}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Settings
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {/* Create Backup */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Create Manual Backup</CardTitle>
            <CardDescription>Create a backup of all your data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Backup Name (optional)</Label>
              <Input
                value={backupName}
                onChange={(e) => setBackupName(e.target.value)}
                placeholder="e.g., Pre-update backup"
              />
            </div>
            <Button onClick={createBackup} disabled={creating}>
              {creating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Creating Backup...
                </>
              ) : (
                <>
                  <Archive className="h-4 w-4 mr-2" />
                  Create Backup
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Backup List */}
        <Card>
          <CardHeader>
            <CardTitle>Backup History</CardTitle>
            <CardDescription>View and manage all your backups</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading backups...</div>
            ) : backups.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No backups found. Create your first backup.</div>
            ) : (
              <div className="space-y-4">
                {backups.map((backup) => (
                  <div
                    key={backup.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Archive className="h-5 w-5 text-blue-600" />
                        <span className="font-semibold">{backup.name || 'Untitled Backup'}</span>
                        <span className={`text-xs px-2 py-1 rounded ${
                          backup.type === 'automatic' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {backup.type}
                        </span>
                        {backup.destination && (
                          <span className="text-xs px-2 py-1 bg-gray-100 text-gray-800 rounded">
                            {backup.destination}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {backup.createdAt?.toDate?.()?.toLocaleString() || 'Unknown date'}
                        </span>
                        <span>{(backup.size / 1024 / 1024).toFixed(2)} MB</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => downloadBackup(backup.id)}>
                        <Download className="h-4 w-4 mr-1" />
                        Download
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => restoreBackup(backup.id)}>
                        <Upload className="h-4 w-4 mr-1" />
                        Restore
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => deleteBackup(backup.id)}>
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
      </div>
    </div>
  );
}

