'use client';

import { useState, useEffect } from 'react';

import { useUser } from '@/firebase/auth/use-user';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Settings, ArrowLeft, Save, Database, Bell, Shield, Globe, Mail } from 'lucide-react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { landingAnnouncementRef, watchLandingAnnouncement } from '@/lib/landing-announcement';

export function SettingsTab({ user }: { user: any }) {
  
  
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [announcementEnabled, setAnnouncementEnabled] = useState<boolean | null>(null);
  const [announcementSaving, setAnnouncementSaving] = useState(false);
  const [announcementLoadFailed, setAnnouncementLoadFailed] = useState(false);
  const [settings, setSettings] = useState({
    // App Settings
    appName: 'BlizFlow',
    appVersion: '1.0.0',
    maintenanceMode: false,
    allowSignups: true,

    // Email Settings
    supportEmail: 'info@santabox.shop',
    adminEmail: 'info@santabox.shop',
    emailNotifications: true,

    // Security Settings
    requireEmailVerification: false,
    allowPasswordReset: true,
    sessionTimeout: 30, // minutes

    // Feature Flags
    enableSubscriptions: true,
    enableTrial: true,
    enablePayments: true,
    enableAI: true,

    // Notification Settings
    enablePushNotifications: true,
    enableEmailNotifications: true,
  });

  useEffect(() => {
    
    loadSettings();
  }, [user]);

  useEffect(() => watchLandingAnnouncement(enabled => {
    setAnnouncementEnabled(enabled);
    setAnnouncementLoadFailed(false);
  }, () => setAnnouncementLoadFailed(true)), []);

  async function saveAnnouncement(enabled: boolean) {
    setAnnouncementSaving(true);
    try {
      await setDoc(landingAnnouncementRef(), { enabled });
      setAnnouncementEnabled(enabled);
      toast.success(enabled ? 'Announcement shown on the landing page.' : 'Announcement hidden from the landing page.');
    } catch {
      toast.error('Could not update the landing page announcement.');
    } finally {
      setAnnouncementSaving(false);
    }
  }

  const loadSettings = async () => {
    try {
      const settingsRef = doc(db, 'systemSettings', 'main');
      const settingsDoc = await getDoc(settingsRef);

      if (settingsDoc.exists()) {
        setSettings(prev => ({
          ...prev,
          ...settingsDoc.data(),
        }));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'main');
      await setDoc(settingsRef, {
        ...settings,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid,
      });

      toast.success('Settings saved successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset all settings to default?')) {
      loadSettings();
      toast.info('Settings reset to saved values');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <Button variant="ghost"  className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Admin Panel
        </Button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Settings className="h-8 w-8" />
            System Settings
          </h1>
          <p className="text-gray-600 mt-2">Configure app-wide settings and preferences</p>
        </div>

        <div className="space-y-6">
          {/* App Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                App Settings
              </CardTitle>
              <CardDescription>Basic application configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>App Name</Label>
                <Input
                  value={settings.appName}
                  onChange={(e) => setSettings({ ...settings, appName: e.target.value })}
                />
              </div>
              <div>
                <Label>App Version</Label>
                <Input
                  value={settings.appVersion}
                  onChange={(e) => setSettings({ ...settings, appVersion: e.target.value })}
                />
              </div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Label htmlFor="landing-announcement-enabled">Landing page announcement</Label>
                  <p id="landing-announcement-help" className="text-sm text-muted-foreground">
                    {announcementLoadFailed
                      ? 'Could not load this setting. Reload the page to try again.'
                      : 'Show “BlizFlow is in testing” to visitors. Changes save automatically.'}
                  </p>
                </div>
                <Switch
                  id="landing-announcement-enabled"
                  aria-describedby="landing-announcement-help"
                  checked={announcementEnabled === true}
                  disabled={announcementEnabled === null || announcementSaving || announcementLoadFailed}
                  onCheckedChange={saveAnnouncement}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Maintenance Mode</Label>
                  <p className="text-sm text-gray-500">Disable app access for all users</p>
                </div>
                <Switch
                  checked={settings.maintenanceMode}
                  onCheckedChange={(checked) => setSettings({ ...settings, maintenanceMode: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Allow New Signups</Label>
                  <p className="text-sm text-gray-500">Allow new users to register</p>
                </div>
                <Switch
                  checked={settings.allowSignups}
                  onCheckedChange={(checked) => setSettings({ ...settings, allowSignups: checked })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Email Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Email Settings
              </CardTitle>
              <CardDescription>Configure email addresses and notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Support Email</Label>
                <Input
                  value={settings.supportEmail}
                  onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                />
              </div>
              <div>
                <Label>Admin Email</Label>
                <Input
                  value={settings.adminEmail}
                  onChange={(e) => setSettings({ ...settings, adminEmail: e.target.value })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-gray-500">Send email notifications to users</p>
                </div>
                <Switch
                  checked={settings.emailNotifications}
                  onCheckedChange={(checked) => setSettings({ ...settings, emailNotifications: checked })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Security Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Security Settings
              </CardTitle>
              <CardDescription>Configure security and authentication</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Require Email Verification</Label>
                  <p className="text-sm text-gray-500">Users must verify email before access</p>
                </div>
                <Switch
                  checked={settings.requireEmailVerification}
                  onCheckedChange={(checked) => setSettings({ ...settings, requireEmailVerification: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Allow Password Reset</Label>
                  <p className="text-sm text-gray-500">Users can reset forgotten passwords</p>
                </div>
                <Switch
                  checked={settings.allowPasswordReset}
                  onCheckedChange={(checked) => setSettings({ ...settings, allowPasswordReset: checked })}
                />
              </div>
              <div>
                <Label>Session Timeout (minutes)</Label>
                <Input
                  type="number"
                  value={settings.sessionTimeout}
                  onChange={(e) => setSettings({ ...settings, sessionTimeout: parseInt(e.target.value) || 30 })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Notification Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notification Settings
              </CardTitle>
              <CardDescription>Configure notification preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Push Notifications</Label>
                  <p className="text-sm text-gray-500">Send push notifications</p>
                </div>
                <Switch
                  checked={settings.enablePushNotifications}
                  onCheckedChange={(checked) => setSettings({ ...settings, enablePushNotifications: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-gray-500">Send email notifications</p>
                </div>
                <Switch
                  checked={settings.enableEmailNotifications}
                  onCheckedChange={(checked) => setSettings({ ...settings, enableEmailNotifications: checked })}
                />
              </div>

            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <Button onClick={handleSave} disabled={saving} className="w-full sm:flex-1 min-h-[48px] sm:min-h-[48px] md:min-h-[52px]">
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
            <Button variant="outline" onClick={handleReset} className="w-full sm:w-auto min-h-[48px] sm:min-h-[48px] md:min-h-[52px]">
              Reset
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

