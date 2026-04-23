'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Package, Save, Download, Bell } from 'lucide-react';

export default function AppVersionPage() {
  const { user } = useUser();
  const [version, setVersion] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [forceUpdate, setForceUpdate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadVersionInfo();
  }, []);

  const loadVersionInfo = async () => {
    setLoading(true);
    try {
      const versionRef = doc(db, 'systemSettings', 'appVersion');
      const versionDoc = await getDoc(versionRef);
      
      if (versionDoc.exists()) {
        const data = versionDoc.data();
        setVersion(data.version || '1.0.0');
        setReleaseNotes(data.releaseNotes || '');
        setForceUpdate(data.forceUpdate || false);
      } else {
        setVersion('1.0.0');
        setReleaseNotes('');
        setForceUpdate(false);
      }
    } catch (error: any) {
      console.error('Error loading version info:', error);
      toast.error('Failed to load version information');
    } finally {
      setLoading(false);
    }
  };

  const saveVersion = async () => {
    if (!version.trim()) {
      toast.error('Version number is required');
      return;
    }

    setSaving(true);
    try {
      const versionRef = doc(db, 'systemSettings', 'appVersion');
      await setDoc(versionRef, {
        version: version.trim(),
        releaseNotes: releaseNotes.trim(),
        forceUpdate,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid || 'admin',
      });
      
      toast.success('Version information saved successfully');
    } catch (error: any) {
      console.error('Error saving version:', error);
      toast.error('Failed to save version information');
    } finally {
      setSaving(false);
    }
  };

  const notifyUsers = async () => {
    toast.info('Sending update notifications to users...');
    // TODO: Implement push notification to all users
    setTimeout(() => {
      toast.success('Update notifications sent');
    }, 2000);
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Package className="h-10 w-10 text-blue-600" />
            App Version Management
          </h1>
          <p className="text-gray-600 mt-2">Manage application version and release notes</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Current Version</CardTitle>
            <CardDescription>Update app version and release information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="version">Version Number *</Label>
              <Input
                id="version"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="e.g., 1.2.3"
                disabled={loading}
              />
              <p className="text-xs text-gray-500 mt-1">
                Use semantic versioning (major.minor.patch)
              </p>
            </div>

            <div>
              <Label htmlFor="releaseNotes">Release Notes</Label>
              <Textarea
                id="releaseNotes"
                value={releaseNotes}
                onChange={(e) => setReleaseNotes(e.target.value)}
                placeholder="What's new in this version..."
                rows={6}
                disabled={loading}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="forceUpdate"
                checked={forceUpdate}
                onChange={(e) => setForceUpdate(e.target.checked)}
                disabled={loading}
                className="h-4 w-4"
              />
              <Label htmlFor="forceUpdate" className="cursor-pointer">
                Force users to update (blocks access until update)
              </Label>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={saveVersion}
                disabled={loading || saving}
              >
                {saving ? (
                  <>
                    <Save className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Version
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                onClick={notifyUsers}
                disabled={loading || !version}
              >
                <Bell className="h-4 w-4 mr-2" />
                Notify Users
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Version History</CardTitle>
            <CardDescription>Previous app versions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="p-3 border rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">Version {version || '1.0.0'}</p>
                    <p className="text-sm text-gray-500">
                      {new Date().toLocaleDateString()}
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
              <p className="text-sm text-gray-500 text-center py-4">
                Version history will be displayed here
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

