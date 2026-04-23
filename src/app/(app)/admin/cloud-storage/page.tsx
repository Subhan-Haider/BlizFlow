'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useRouter } from 'next/navigation';
import { auth } from '@/firebase';
import superAdminService from '@/services/superAdminService';
import cloudStorageService, { CloudStorageProvider, BackupJob, StorageFile } from '@/services/cloudStorageService';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  Cloud,
  HardDrive,
  Upload,
  Download,
  Settings,
  Play,
  Pause,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Database,
  Users,
  Brain,
  Archive,
  FileText,
  BarChart3,
  Clock,
  Zap
} from 'lucide-react';

export default function CloudStoragePage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // Cloud Storage State
  const [providers, setProviders] = useState<CloudStorageProvider[]>([]);
  const [backupJobs, setBackupJobs] = useState<BackupJob[]>([]);
  const [storageFiles, setStorageFiles] = useState<StorageFile[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<string>('');

  // UI State
  const [connectingProvider, setConnectingProvider] = useState<string | null>(null);
  const [runningBackup, setRunningBackup] = useState<string | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    checkSuperAdmin();
  }, [user]);

  useEffect(() => {
    if (isSuperAdmin && user && !loading) {
      loadCloudStorageData();
    }
  }, [isSuperAdmin, user, loading]);

  const checkSuperAdmin = async () => {
    if (!user) return;

    try {
      const isAdmin = await superAdminService.isSuperAdmin(user.uid);
      setIsSuperAdmin(isAdmin);

      if (!isAdmin) {
        toast.error('Access denied. Super admin privileges required.');
        router.push('/dashboard');
        return;
      }
    } catch (error) {
      console.error('Error checking super admin status:', error);
      toast.error('Failed to verify permissions');
    } finally {
      setLoading(false);
    }
  };

  const loadCloudStorageData = async () => {
    try {
      const [providersData, jobsData, filesData] = await Promise.all([
        cloudStorageService.getConnectedProviders(),
        cloudStorageService.getBackupJobs(20),
        selectedProvider ? cloudStorageService.getStorageFiles(selectedProvider) : Promise.resolve([])
      ]);

      setProviders(providersData);
      setBackupJobs(jobsData);
      setStorageFiles(filesData);
    } catch (error) {
      console.error('Error loading cloud storage data:', error);
      toast.error('Failed to load cloud storage data');
    }
  };

  const connectProvider = async (providerType: CloudStorageProvider['id']) => {
    setConnectingProvider(providerType);

    try {
      const providerConfig = getProviderConfig(providerType);

      await cloudStorageService.connectProvider({
        id: providerType,
        name: providerConfig.name,
        displayName: providerConfig.displayName,
        icon: providerConfig.icon,
        color: providerConfig.color,
        settings: {
          autoBackup: false,
          backupFrequency: 'daily',
          retentionDays: 30,
          compressBackups: true,
          encryptBackups: true,
          folders: {
            users: 'BizFlow/Users',
            ai: 'BizFlow/AI',
            backups: 'BizFlow/Backups',
            logs: 'BizFlow/Logs',
            analytics: 'BizFlow/Analytics'
          }
        }
      });

      toast.success(`${providerConfig.displayName} connected successfully!`);
      await loadCloudStorageData();
    } catch (error) {
      console.error('Error connecting provider:', error);
      toast.error(`Failed to connect ${getProviderConfig(providerType).displayName}`);
    } finally {
      setConnectingProvider(null);
    }
  };

  const startBackup = async (type: BackupJob['type']) => {
    if (!selectedProvider) {
      toast.error('Please select a storage provider first');
      return;
    }

    setRunningBackup(type);

    try {
      const jobId = await cloudStorageService.startBackup(selectedProvider, type, {
        description: `Automated ${type} backup`,
        userId: user?.uid
      });

      toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} backup started!`);
      await loadCloudStorageData();
    } catch (error) {
      console.error('Error starting backup:', error);
      toast.error(`Failed to start ${type} backup`);
    } finally {
      setRunningBackup(null);
    }
  };

  const exportAllData = async () => {
    try {
      setUploadingFile(true);
      toast.info('Exporting all application data...');

      const exportData = await cloudStorageService.exportAllData();
      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json'
      });

      const file = new File([blob], `bizflow-full-backup-${new Date().toISOString().split('T')[0]}.json`);

      if (selectedProvider) {
        await cloudStorageService.uploadFile(selectedProvider, file, 'BizFlow/Backups/');
        toast.success('Full data export completed and uploaded!');
      } else {
        // Download locally if no provider selected
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success('Full data export downloaded locally');
      }

      await loadCloudStorageData();
    } catch (error) {
      console.error('Error exporting data:', error);
      toast.error('Failed to export data');
    } finally {
      setUploadingFile(false);
    }
  };

  const providerConfigs = useMemo(() => ({
    'google-drive': {
      name: 'google-drive' as const,
      displayName: 'Google Drive',
      icon: '📁',
      color: 'bg-blue-500'
    },
    'onedrive': {
      name: 'onedrive' as const,
      displayName: 'OneDrive',
      icon: '☁️',
      color: 'bg-blue-600'
    },
    'dropbox': {
      name: 'dropbox' as const,
      displayName: 'Dropbox',
      icon: '📦',
      color: 'bg-blue-700'
    },
    'aws-s3': {
      name: 'aws-s3' as const,
      displayName: 'AWS S3',
      icon: '☁️',
      color: 'bg-orange-500'
    }
  }), []);

  const getProviderConfig = useCallback((providerId: string) => {
    return providerConfigs[providerId as keyof typeof providerConfigs] || providerConfigs['google-drive'];
  }, [providerConfigs]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getStatusColor = (status: BackupJob['status']) => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-100';
      case 'running': return 'text-blue-600 bg-blue-100';
      case 'failed': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Access Denied</h3>
              <p className="text-sm text-gray-500">Super admin privileges required to access cloud storage management.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Cloud Storage Management</h1>
        <p className="text-gray-600">Connect cloud storage providers and manage automated backups</p>
      </div>

      <Tabs defaultValue="providers" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="providers">Storage Providers</TabsTrigger>
          <TabsTrigger value="backups">Backup Jobs</TabsTrigger>
          <TabsTrigger value="files">Files & Data</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* Storage Providers Tab */}
        <TabsContent value="providers" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cloud className="h-5 w-5" />
                Available Storage Providers
              </CardTitle>
              <CardDescription>
                Connect your preferred cloud storage providers to automatically backup all application data
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {(['google-drive', 'onedrive', 'dropbox', 'aws-s3'] as const).map((providerId) => {
                  const config = getProviderConfig(providerId);
                  const isConnected = providers.some(p => p.id === providerId && p.connected);

                  return (
                    <Card key={providerId} className={`relative ${isConnected ? 'border-green-200 bg-green-50' : ''}`}>
                      <CardContent className="pt-6">
                        <div className="text-center space-y-4">
                          <div className={`w-16 h-16 ${config.color} rounded-full flex items-center justify-center text-2xl mx-auto`}>
                            {config.icon}
                          </div>
                          <div>
                            <h3 className="font-semibold">{config.displayName}</h3>
                            {isConnected && (
                              <Badge className="mt-2 bg-green-100 text-green-800">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Connected
                              </Badge>
                            )}
                          </div>
                          <Button
                            onClick={() => connectProvider(providerId)}
                            disabled={connectingProvider === providerId || isConnected}
                            className="w-full"
                            variant={isConnected ? "secondary" : "default"}
                          >
                            {connectingProvider === providerId ? (
                              <>
                                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                Connecting...
                              </>
                            ) : isConnected ? (
                              'Connected'
                            ) : (
                              `Connect ${config.displayName}`
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Connected Providers Stats */}
          {providers.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Connected Providers</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {providers.map((provider) => {
                    const config = getProviderConfig(provider.id);
                    return (
                      <div key={provider.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{config.icon}</span>
                          <div>
                            <p className="font-medium">{provider.displayName}</p>
                            <p className="text-sm text-gray-500">
                              {provider.totalFiles || 0} files • {formatFileSize(provider.totalSize || 0)}
                            </p>
                          </div>
                        </div>
                        <Badge variant="secondary">
                          Last sync: {provider.lastSync ? new Date(provider.lastSync).toLocaleDateString() : 'Never'}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Backup Jobs Tab */}
        <TabsContent value="backups" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Archive className="h-5 w-5" />
                Backup Management
              </CardTitle>
              <CardDescription>
                Create and monitor automated backups of all application data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Backup Controls */}
              <div className="flex flex-wrap gap-4">
                <Select value={selectedProvider} onValueChange={setSelectedProvider}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select storage provider" />
                  </SelectTrigger>
                  <SelectContent>
                    {providers.filter(p => p.connected).map((provider) => (
                      <SelectItem key={provider.id} value={provider.id}>
                        {provider.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex gap-2">
                  <Button
                    onClick={() => startBackup('full')}
                    disabled={!selectedProvider || runningBackup === 'full'}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {runningBackup === 'full' ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Archive className="h-4 w-4 mr-2" />
                    )}
                    Full Backup
                  </Button>

                  <Button
                    onClick={() => startBackup('users')}
                    disabled={!selectedProvider || runningBackup === 'users'}
                    variant="outline"
                  >
                    {runningBackup === 'users' ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Users className="h-4 w-4 mr-2" />
                    )}
                    Users Only
                  </Button>

                  <Button
                    onClick={() => startBackup('ai')}
                    disabled={!selectedProvider || runningBackup === 'ai'}
                    variant="outline"
                  >
                    {runningBackup === 'ai' ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Brain className="h-4 w-4 mr-2" />
                    )}
                    AI Data
                  </Button>
                </div>
              </div>

              {/* Export All Data */}
              <div className="border-t pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold">Export All Data</h4>
                    <p className="text-sm text-gray-600">Download or upload complete application data</p>
                  </div>
                  <Button
                    onClick={exportAllData}
                    disabled={uploadingFile}
                    variant="outline"
                  >
                    {uploadingFile ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Exporting...
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-2" />
                        Export Data
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Backup Jobs History */}
          <Card>
            <CardHeader>
              <CardTitle>Backup History</CardTitle>
              <CardDescription>Recent backup jobs and their status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {backupJobs.map((job) => (
                  <div key={job.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className={`w-3 h-3 rounded-full ${
                        job.status === 'completed' ? 'bg-green-500' :
                        job.status === 'running' ? 'bg-blue-500' :
                        job.status === 'failed' ? 'bg-red-500' : 'bg-gray-500'
                      }`} />

                      <div>
                        <p className="font-medium capitalize">{job.type} Backup</p>
                        <p className="text-sm text-gray-500">
                          {new Date(job.startTime).toLocaleString()} •
                          {job.fileCount} files • {formatFileSize(job.totalSize)}
                        </p>
                        {job.metadata?.description && (
                          <p className="text-xs text-gray-400">{job.metadata.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {job.status === 'running' && (
                        <div className="w-24">
                          <Progress value={job.progress} className="h-2" />
                          <p className="text-xs text-center mt-1">{job.progress}%</p>
                        </div>
                      )}

                      <Badge className={getStatusColor(job.status)}>
                        {job.status}
                      </Badge>
                    </div>
                  </div>
                ))}

                {backupJobs.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <Archive className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No backup jobs yet</p>
                    <p className="text-sm">Connect a storage provider and start your first backup</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Files & Data Tab */}
        <TabsContent value="files" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Stored Files & Data
              </CardTitle>
              <CardDescription>
                Browse and manage files stored in your connected cloud providers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {selectedProvider && (
                  <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-lg">
                    <HardDrive className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="font-medium">Viewing files from {getProviderConfig(selectedProvider).displayName}</p>
                      <p className="text-sm text-gray-600">{storageFiles.length} files found</p>
                    </div>
                  </div>
                )}

                {!selectedProvider && (
                  <div className="text-center py-8 text-gray-500">
                    <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Select a storage provider to view files</p>
                  </div>
                )}

                {selectedProvider && storageFiles.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No files found in this storage provider</p>
                    <p className="text-sm">Run a backup to upload files</p>
                  </div>
                )}

                {storageFiles.map((file) => (
                  <div key={file.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="font-medium">{file.name}</p>
                        <p className="text-sm text-gray-500">
                          {formatFileSize(file.size)} • Modified {new Date(file.modifiedTime).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Button size="sm" variant="outline">
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Cloud Storage Settings
              </CardTitle>
              <CardDescription>
                Configure automated backups and storage preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {providers.map((provider) => (
                <div key={provider.id} className="space-y-4 p-6 border rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{getProviderConfig(provider.id).icon}</span>
                      <div>
                        <h4 className="font-semibold">{provider.displayName}</h4>
                        <p className="text-sm text-gray-600">Configure backup settings</p>
                      </div>
                    </div>
                    <Badge variant={provider.connected ? "default" : "secondary"}>
                      {provider.connected ? "Connected" : "Disconnected"}
                    </Badge>
                  </div>

                  {provider.connected && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 ml-12">
                      <div className="space-y-2">
                        <Label>Auto Backup</Label>
                        <Switch
                          checked={provider.settings.autoBackup}
                          onCheckedChange={(checked) =>
                            cloudStorageService.updateProviderSettings(provider.id, { autoBackup: checked })
                              .then(() => loadCloudStorageData())
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Backup Frequency</Label>
                        <Select
                          value={provider.settings.backupFrequency}
                          onValueChange={(value: any) =>
                            cloudStorageService.updateProviderSettings(provider.id, { backupFrequency: value })
                              .then(() => loadCloudStorageData())
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="hourly">Hourly</SelectItem>
                            <SelectItem value="daily">Daily</SelectItem>
                            <SelectItem value="weekly">Weekly</SelectItem>
                            <SelectItem value="monthly">Monthly</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Retention (days)</Label>
                        <Input
                          type="number"
                          value={provider.settings.retentionDays}
                          onChange={(e) =>
                            cloudStorageService.updateProviderSettings(provider.id, {
                              retentionDays: parseInt(e.target.value)
                            }).then(() => loadCloudStorageData())
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Compress Backups</Label>
                        <Switch
                          checked={provider.settings.compressBackups}
                          onCheckedChange={(checked) =>
                            cloudStorageService.updateProviderSettings(provider.id, { compressBackups: checked })
                              .then(() => loadCloudStorageData())
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {providers.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No storage providers connected</p>
                  <p className="text-sm">Connect a provider first to configure settings</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
