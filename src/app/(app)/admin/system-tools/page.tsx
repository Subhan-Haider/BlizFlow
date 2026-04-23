'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { 
  Wrench, 
  RefreshCw, 
  Trash2, 
  Upload, 
  Download, 
  Calendar, 
  Clock, 
  AlertCircle,
  CheckCircle,
  XCircle,
  Server,
  Database,
  FileX,
  Settings,
  Power,
  Play,
  Pause,
  Save
} from 'lucide-react';

interface SystemSettings {
  maintenanceMode: {
    enabled: boolean;
    message: string;
    scheduledStart?: string;
    scheduledEnd?: string;
  };
  autoCleanup: {
    enabled: boolean;
    schedule: 'daily' | 'weekly' | 'monthly';
    lastRun?: string;
    nextRun?: string;
    tempFilesAge: number; // days
    cacheAge: number; // days
  };
  appVersion: {
    current: string;
    latest: string;
    updateAvailable: boolean;
  };
}

export default function SystemToolsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  
  const [settings, setSettings] = useState<SystemSettings>({
    maintenanceMode: {
      enabled: false,
      message: 'We are currently performing maintenance. Please check back soon.',
    },
    autoCleanup: {
      enabled: false,
      schedule: 'daily',
      tempFilesAge: 7,
      cacheAge: 30,
    },
    appVersion: {
      current: '1.0.0',
      latest: '1.0.0',
      updateAvailable: false,
    },
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const settingsRef = doc(db, 'systemSettings', 'systemTools');
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        setSettings({ ...settings, ...settingsDoc.data() });
      }
    } catch (error: any) {
      console.error('Error loading settings:', error);
      toast.error('Failed to load system settings');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'systemTools');
      await setDoc(settingsRef, {
        ...settings,
        updatedAt: new Date().toISOString(),
      });
      
      toast.success('System settings saved successfully');
    } catch (error: any) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleAction = async (action: string) => {
    setActionLoading(action);
    try {
      // Simulate action delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      switch (action) {
        case 'clearCache':
          toast.success('Cache cleared successfully');
          break;
        case 'restartServer':
          toast.success('Backend server restart initiated');
          break;
        case 'restartWorkers':
          toast.success('Workers/cron jobs restarted');
          break;
        case 'cleanTemp':
          toast.success('Temporary files cleaned');
          break;
        case 'updateApp':
          toast.success('App update initiated');
          setSettings(prev => ({
            ...prev,
            appVersion: {
              ...prev.appVersion,
              current: prev.appVersion.latest,
              updateAvailable: false,
            },
          }));
          break;
        default:
          toast.success('Action completed');
      }
    } catch (error: any) {
      toast.error(`Failed to ${action}`);
    } finally {
      setActionLoading(null);
    }
  };

  const runCleanup = async () => {
    setActionLoading('runCleanup');
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      toast.success('Automatic cleanup completed');
      
      setSettings(prev => ({
        ...prev,
        autoCleanup: {
          ...prev.autoCleanup,
          lastRun: new Date().toISOString(),
          nextRun: calculateNextRun(prev.autoCleanup.schedule),
        },
      }));
    } catch (error: any) {
      toast.error('Failed to run cleanup');
    } finally {
      setActionLoading(null);
    }
  };

  const calculateNextRun = (schedule: string): string => {
    const now = new Date();
    const next = new Date(now);
    
    switch (schedule) {
      case 'daily':
        next.setDate(next.getDate() + 1);
        break;
      case 'weekly':
        next.setDate(next.getDate() + 7);
        break;
      case 'monthly':
        next.setMonth(next.getMonth() + 1);
        break;
    }
    
    return next.toISOString();
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading system tools...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Wrench className="h-10 w-10 text-blue-600" />
            System Tools
          </h1>
          <p className="text-gray-600 mt-2">Manage system operations and maintenance</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Clear Cache */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5 text-blue-600" />
                Clear Cache
              </CardTitle>
              <CardDescription>Clear application cache and temporary data</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => handleAction('clearCache')}
                disabled={actionLoading === 'clearCache'}
                className="w-full"
              >
                {actionLoading === 'clearCache' ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Clearing...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clear Cache
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Restart Backend Server */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Server className="h-5 w-5 text-green-600" />
                Restart Backend Server
              </CardTitle>
              <CardDescription>Restart the backend server</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => handleAction('restartServer')}
                disabled={actionLoading === 'restartServer'}
                variant="outline"
                className="w-full"
              >
                {actionLoading === 'restartServer' ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Restarting...
                  </>
                ) : (
                  <>
                    <Power className="h-4 w-4 mr-2" />
                    Restart Server
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Restart Workers/Cron Jobs */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5 text-purple-600" />
                Restart Workers/Cron Jobs
              </CardTitle>
              <CardDescription>Restart background workers and scheduled tasks</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => handleAction('restartWorkers')}
                disabled={actionLoading === 'restartWorkers'}
                variant="outline"
                className="w-full"
              >
                {actionLoading === 'restartWorkers' ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Restarting...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Restart Workers
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Clean Temp Uploads */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileX className="h-5 w-5 text-red-600" />
                Clean Temp Uploads
              </CardTitle>
              <CardDescription>Remove temporary uploaded files</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => handleAction('cleanTemp')}
                disabled={actionLoading === 'cleanTemp'}
                variant="outline"
                className="w-full"
              >
                {actionLoading === 'cleanTemp' ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Cleaning...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clean Temp Files
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Maintenance Mode */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Maintenance Mode
            </CardTitle>
            <CardDescription>Enable maintenance mode to show a maintenance page to users</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable Maintenance Mode</Label>
                <p className="text-sm text-gray-500">Show maintenance page to all users</p>
              </div>
              <Switch
                checked={settings.maintenanceMode.enabled}
                onCheckedChange={(checked) => setSettings({
                  ...settings,
                  maintenanceMode: { ...settings.maintenanceMode, enabled: checked },
                })}
              />
            </div>

            {settings.maintenanceMode.enabled && (
              <>
                <div>
                  <Label>Maintenance Message</Label>
                  <Textarea
                    value={settings.maintenanceMode.message}
                    onChange={(e) => setSettings({
                      ...settings,
                      maintenanceMode: { ...settings.maintenanceMode, message: e.target.value },
                    })}
                    rows={3}
                    placeholder="Enter maintenance message..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Scheduled Start (Optional)</Label>
                    <Input
                      type="datetime-local"
                      value={settings.maintenanceMode.scheduledStart ? new Date(settings.maintenanceMode.scheduledStart).toISOString().slice(0, 16) : ''}
                      onChange={(e) => setSettings({
                        ...settings,
                        maintenanceMode: {
                          ...settings.maintenanceMode,
                          scheduledStart: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                        },
                      })}
                    />
                  </div>
                  <div>
                    <Label>Scheduled End (Optional)</Label>
                    <Input
                      type="datetime-local"
                      value={settings.maintenanceMode.scheduledEnd ? new Date(settings.maintenanceMode.scheduledEnd).toISOString().slice(0, 16) : ''}
                      onChange={(e) => setSettings({
                        ...settings,
                        maintenanceMode: {
                          ...settings.maintenanceMode,
                          scheduledEnd: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                        },
                      })}
                    />
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Automatic Cleanup */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Schedule Automatic Cleanup
            </CardTitle>
            <CardDescription>Automatically clean temporary files and cache</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable Automatic Cleanup</Label>
                <p className="text-sm text-gray-500">Run cleanup tasks automatically</p>
              </div>
              <Switch
                checked={settings.autoCleanup.enabled}
                onCheckedChange={(checked) => setSettings({
                  ...settings,
                  autoCleanup: { ...settings.autoCleanup, enabled: checked },
                })}
              />
            </div>

            {settings.autoCleanup.enabled && (
              <>
                <div>
                  <Label>Schedule</Label>
                  <select
                    value={settings.autoCleanup.schedule}
                    onChange={(e) => setSettings({
                      ...settings,
                      autoCleanup: {
                        ...settings.autoCleanup,
                        schedule: e.target.value as 'daily' | 'weekly' | 'monthly',
                        nextRun: calculateNextRun(e.target.value),
                      },
                    })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Temp Files Age (days)</Label>
                    <Input
                      type="number"
                      value={settings.autoCleanup.tempFilesAge}
                      onChange={(e) => setSettings({
                        ...settings,
                        autoCleanup: {
                          ...settings.autoCleanup,
                          tempFilesAge: parseInt(e.target.value) || 7,
                        },
                      })}
                      min="1"
                    />
                    <p className="text-xs text-gray-500 mt-1">Delete temp files older than X days</p>
                  </div>
                  <div>
                    <Label>Cache Age (days)</Label>
                    <Input
                      type="number"
                      value={settings.autoCleanup.cacheAge}
                      onChange={(e) => setSettings({
                        ...settings,
                        autoCleanup: {
                          ...settings.autoCleanup,
                          cacheAge: parseInt(e.target.value) || 30,
                        },
                      })}
                      min="1"
                    />
                    <p className="text-xs text-gray-500 mt-1">Clear cache older than X days</p>
                  </div>
                </div>

                {settings.autoCleanup.lastRun && (
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm">
                      <strong>Last Run:</strong> {new Date(settings.autoCleanup.lastRun).toLocaleString()}
                    </p>
                    {settings.autoCleanup.nextRun && (
                      <p className="text-sm mt-1">
                        <strong>Next Run:</strong> {new Date(settings.autoCleanup.nextRun).toLocaleString()}
                      </p>
                    )}
                  </div>
                )}

                <Button onClick={runCleanup} disabled={actionLoading === 'runCleanup'} variant="outline">
                  {actionLoading === 'runCleanup' ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Running...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-2" />
                      Run Cleanup Now
                    </>
                  )}
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {/* App Version Update */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Update App to New Version
            </CardTitle>
            <CardDescription>Check for and install app updates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold">Current Version</span>
                <span className="text-sm">{settings.appVersion.current}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Latest Version</span>
                <span className="text-sm">{settings.appVersion.latest}</span>
              </div>
            </div>

            {settings.appVersion.updateAvailable ? (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-yellow-600" />
                <span className="text-sm">Update available! Click below to update.</span>
              </div>
            ) : (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <span className="text-sm">You are running the latest version.</span>
              </div>
            )}

            <div className="flex gap-2">
              <Button 
                onClick={() => handleAction('updateApp')}
                disabled={actionLoading === 'updateApp' || !settings.appVersion.updateAvailable}
                className="flex-1"
              >
                {actionLoading === 'updateApp' ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Update App
                  </>
                )}
              </Button>
              <Button 
                variant="outline"
                onClick={() => {
                  // Simulate checking for updates
                  setSettings(prev => ({
                    ...prev,
                    appVersion: {
                      ...prev.appVersion,
                      latest: '1.0.1',
                      updateAvailable: true,
                    },
                  }));
                  toast.success('Update check completed');
                }}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Check for Updates
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="mt-6">
          <Button onClick={saveSettings} disabled={saving} size="lg">
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Saving...' : 'Save All Settings'}
          </Button>
        </div>
      </div>
    </div>
  );
}

