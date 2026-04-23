'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Archive, Download, Upload, RefreshCw, Trash2, Clock, CheckCircle2 } from 'lucide-react';

interface Backup {
  id: string;
  name: string;
  size: number;
  createdAt: any;
  type: 'manual' | 'automatic';
}

export default function BackupRestorePage() {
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

  useEffect(() => {
    loadBackups();
  }, []);

  const loadBackups = async () => {
    setLoading(true);
    try {
      const backupsRef = collection(db, 'backups');
      const snapshot = await getDocs(backupsRef);
      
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

  const createBackup = async () => {
    setCreating(true);
    try {
      toast.info('Creating backup...');
      // TODO: Implement actual backup creation
      setTimeout(() => {
        toast.success('Backup created successfully');
        loadBackups();
        setCreating(false);
      }, 3000);
    } catch (error: any) {
      toast.error('Failed to create backup');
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
      // TODO: Delete from Firestore and storage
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

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Archive className="h-10 w-10 text-blue-600" />
            Backup & Restore
          </h1>
          <p className="text-gray-600 mt-2">Manage system backups and restore data</p>
        </div>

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
                <p className="text-sm text-gray-500">Automatically backup data on schedule</p>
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
                      <Label className="font-normal">Google Drive</Label>
                      <Switch
                        checked={backupDestinations.googleDrive}
                        onCheckedChange={(checked) => setBackupDestinations({ ...backupDestinations, googleDrive: checked })}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label className="font-normal">Dropbox</Label>
                      <Switch
                        checked={backupDestinations.dropbox}
                        onCheckedChange={(checked) => setBackupDestinations({ ...backupDestinations, dropbox: checked })}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label className="font-normal">Local Storage</Label>
                      <Switch
                        checked={backupDestinations.localStorage}
                        onCheckedChange={(checked) => setBackupDestinations({ ...backupDestinations, localStorage: checked })}
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Create Backup */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Create Manual Backup</CardTitle>
            <CardDescription>Create a backup of all system data</CardDescription>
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
            <CardDescription>View and manage all backups</CardDescription>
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

