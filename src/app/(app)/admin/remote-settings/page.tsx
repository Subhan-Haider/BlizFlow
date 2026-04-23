'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Settings, ArrowLeft, Save, Globe, Shield, Bell, Users, Lock, Mail, Database, AlertTriangle } from 'lucide-react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export default function RemoteSettingsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    // App Control
    maintenanceMode: false,
    maintenanceMessage: 'The app is currently under maintenance. Please check back later.',
    allowNewSignups: true,
    allowGuestAccess: false,

    // Feature Flags (Global)
    enableSubscriptions: true,
    enableTrial: true,
    enablePayments: true,
    enableAI: true,
    enableBackup: true,
    enableEmailNotifications: true,
    enablePushNotifications: true,
    enableSMSNotifications: false,

    // User Restrictions
    maxUsersPerAccount: 0, // 0 = unlimited
    maxInvoicesPerUser: 0, // 0 = unlimited
    maxStoragePerUser: 0, // 0 = unlimited (in MB)
    requireEmailVerification: false,
    requirePhoneVerification: false,

    // Security Settings
    sessionTimeout: 30, // minutes
    maxLoginAttempts: 5,
    lockoutDuration: 15, // minutes
    requireTwoFactor: false,
    enforceStrongPassword: true,
    passwordMinLength: 8,

    // Email Settings
    supportEmail: 'info@santabox.shop',
    adminEmail: 'info@santabox.shop',
    noreplyEmail: 'noreply@blizflow.online',
    emailFromName: 'BlizFlow',

    // App Information
    appName: 'BlizFlow',
    appVersion: '1.0.0',
    appDescription: 'Business Management Platform',
    appWebsite: 'https://blizflow.online',

    // Backup Settings
    autoBackupEnabled: true,
    backupFrequency: 'daily', // daily, weekly, monthly
    backupRetention: 30, // days

    // Notification Settings
    notificationEmailEnabled: true,
    notificationPushEnabled: true,
    notificationSMSEnabled: false,

    // Rate Limiting
    apiRateLimit: 100, // requests per minute
    maxFileUploadSize: 10, // MB

    // Custom Messages
    welcomeMessage: 'Welcome to BlizFlow!',
    signupMessage: 'Thank you for signing up!',
    maintenanceTitle: 'Maintenance Mode',
  });

  useEffect(() => {
    checkSuperAdmin();
    loadSettings();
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

  const loadSettings = async () => {
    try {
      const settingsRef = doc(db, 'appSettings', 'remote');
      const settingsDoc = await getDoc(settingsRef);

      if (settingsDoc.exists()) {
        setSettings(prev => ({
          ...prev,
          ...settingsDoc.data(),
        }));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const settingsRef = doc(db, 'appSettings', 'remote');
      await setDoc(settingsRef, {
        ...settings,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid,
        updatedByEmail: user?.email,
      });

      toast.success('Remote settings saved successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset all settings to default? This cannot be undone.')) {
      loadSettings();
      toast.info('Settings reset to saved values');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!isSuperAdmin) {
    return null;
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <Button variant="ghost" onClick={() => router.push('/admin')} className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Admin Panel
        </Button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Settings className="h-8 w-8" />
            Remote App Settings
          </h1>
          <p className="text-gray-600 mt-2">Manage app-wide settings that affect all users remotely</p>
        </div>

        <div className="space-y-6">
          {/* App Control */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                App Control
              </CardTitle>
              <CardDescription>Control app-wide access and availability</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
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
              {settings.maintenanceMode && (
                <div>
                  <Label>Maintenance Message</Label>
                  <Textarea
                    value={settings.maintenanceMessage}
                    onChange={(e) => setSettings({ ...settings, maintenanceMessage: e.target.value })}
                    placeholder="The app is currently under maintenance..."
                    rows={3}
                  />
                </div>
              )}
              <div className="flex items-center justify-between">
                <div>
                  <Label>Allow New Signups</Label>
                  <p className="text-sm text-gray-500">Allow new users to register</p>
                </div>
                <Switch
                  checked={settings.allowNewSignups}
                  onCheckedChange={(checked) => setSettings({ ...settings, allowNewSignups: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Allow Guest Access</Label>
                  <p className="text-sm text-gray-500">Allow unauthenticated access</p>
                </div>
                <Switch
                  checked={settings.allowGuestAccess}
                  onCheckedChange={(checked) => setSettings({ ...settings, allowGuestAccess: checked })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Feature Flags */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Feature Flags
              </CardTitle>
              <CardDescription>Enable or disable app features globally</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Subscriptions</Label>
                    <p className="text-sm text-gray-500">Enable subscription system</p>
                  </div>
                  <Switch
                    checked={settings.enableSubscriptions}
                    onCheckedChange={(checked) => setSettings({ ...settings, enableSubscriptions: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Free Trial</Label>
                    <p className="text-sm text-gray-500">Enable free trial</p>
                  </div>
                  <Switch
                    checked={settings.enableTrial}
                    onCheckedChange={(checked) => setSettings({ ...settings, enableTrial: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Payments</Label>
                    <p className="text-sm text-gray-500">Enable payment processing</p>
                  </div>
                  <Switch
                    checked={settings.enablePayments}
                    onCheckedChange={(checked) => setSettings({ ...settings, enablePayments: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>AI Features</Label>
                    <p className="text-sm text-gray-500">Enable AI-powered features</p>
                  </div>
                  <Switch
                    checked={settings.enableAI}
                    onCheckedChange={(checked) => setSettings({ ...settings, enableAI: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Backup</Label>
                    <p className="text-sm text-gray-500">Enable cloud backup</p>
                  </div>
                  <Switch
                    checked={settings.enableBackup}
                    onCheckedChange={(checked) => setSettings({ ...settings, enableBackup: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Email Notifications</Label>
                    <p className="text-sm text-gray-500">Enable email notifications</p>
                  </div>
                  <Switch
                    checked={settings.enableEmailNotifications}
                    onCheckedChange={(checked) => setSettings({ ...settings, enableEmailNotifications: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Push Notifications</Label>
                    <p className="text-sm text-gray-500">Enable push notifications</p>
                  </div>
                  <Switch
                    checked={settings.enablePushNotifications}
                    onCheckedChange={(checked) => setSettings({ ...settings, enablePushNotifications: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>SMS Notifications</Label>
                    <p className="text-sm text-gray-500">Enable SMS notifications</p>
                  </div>
                  <Switch
                    checked={settings.enableSMSNotifications}
                    onCheckedChange={(checked) => setSettings({ ...settings, enableSMSNotifications: checked })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* User Restrictions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                User Restrictions
              </CardTitle>
              <CardDescription>Set limits and requirements for users</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Max Users Per Account</Label>
                  <Input
                    type="number"
                    value={settings.maxUsersPerAccount || ''}
                    onChange={(e) => setSettings({ ...settings, maxUsersPerAccount: parseInt(e.target.value) || 0 })}
                    placeholder="0 = unlimited"
                  />
                </div>
                <div>
                  <Label>Max Invoices Per User</Label>
                  <Input
                    type="number"
                    value={settings.maxInvoicesPerUser || ''}
                    onChange={(e) => setSettings({ ...settings, maxInvoicesPerUser: parseInt(e.target.value) || 0 })}
                    placeholder="0 = unlimited"
                  />
                </div>
                <div>
                  <Label>Max Storage Per User (MB)</Label>
                  <Input
                    type="number"
                    value={settings.maxStoragePerUser || ''}
                    onChange={(e) => setSettings({ ...settings, maxStoragePerUser: parseInt(e.target.value) || 0 })}
                    placeholder="0 = unlimited"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Require Email Verification</Label>
                  <p className="text-sm text-gray-500">Users must verify email</p>
                </div>
                <Switch
                  checked={settings.requireEmailVerification}
                  onCheckedChange={(checked) => setSettings({ ...settings, requireEmailVerification: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Require Phone Verification</Label>
                  <p className="text-sm text-gray-500">Users must verify phone</p>
                </div>
                <Switch
                  checked={settings.requirePhoneVerification}
                  onCheckedChange={(checked) => setSettings({ ...settings, requirePhoneVerification: checked })}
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Session Timeout (minutes)</Label>
                  <Input
                    type="number"
                    value={settings.sessionTimeout}
                    onChange={(e) => setSettings({ ...settings, sessionTimeout: parseInt(e.target.value) || 30 })}
                  />
                </div>
                <div>
                  <Label>Max Login Attempts</Label>
                  <Input
                    type="number"
                    value={settings.maxLoginAttempts}
                    onChange={(e) => setSettings({ ...settings, maxLoginAttempts: parseInt(e.target.value) || 5 })}
                  />
                </div>
                <div>
                  <Label>Lockout Duration (minutes)</Label>
                  <Input
                    type="number"
                    value={settings.lockoutDuration}
                    onChange={(e) => setSettings({ ...settings, lockoutDuration: parseInt(e.target.value) || 15 })}
                  />
                </div>
                <div>
                  <Label>Password Min Length</Label>
                  <Input
                    type="number"
                    value={settings.passwordMinLength}
                    onChange={(e) => setSettings({ ...settings, passwordMinLength: parseInt(e.target.value) || 8 })}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Require Two-Factor Authentication</Label>
                  <p className="text-sm text-gray-500">Force 2FA for all users</p>
                </div>
                <Switch
                  checked={settings.requireTwoFactor}
                  onCheckedChange={(checked) => setSettings({ ...settings, requireTwoFactor: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Enforce Strong Password</Label>
                  <p className="text-sm text-gray-500">Require complex passwords</p>
                </div>
                <Switch
                  checked={settings.enforceStrongPassword}
                  onCheckedChange={(checked) => setSettings({ ...settings, enforceStrongPassword: checked })}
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
              <div className="grid grid-cols-2 gap-4">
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
                <div>
                  <Label>No-Reply Email</Label>
                  <Input
                    value={settings.noreplyEmail}
                    onChange={(e) => setSettings({ ...settings, noreplyEmail: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Email From Name</Label>
                  <Input
                    value={settings.emailFromName}
                    onChange={(e) => setSettings({ ...settings, emailFromName: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* App Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                App Information
              </CardTitle>
              <CardDescription>Configure app branding and information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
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
                <div className="col-span-2">
                  <Label>App Description</Label>
                  <Input
                    value={settings.appDescription}
                    onChange={(e) => setSettings({ ...settings, appDescription: e.target.value })}
                  />
                </div>
                <div className="col-span-2">
                  <Label>App Website</Label>
                  <Input
                    value={settings.appWebsite}
                    onChange={(e) => setSettings({ ...settings, appWebsite: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Custom Messages */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Custom Messages
              </CardTitle>
              <CardDescription>Configure user-facing messages</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Welcome Message</Label>
                <Input
                  value={settings.welcomeMessage}
                  onChange={(e) => setSettings({ ...settings, welcomeMessage: e.target.value })}
                />
              </div>
              <div>
                <Label>Signup Message</Label>
                <Input
                  value={settings.signupMessage}
                  onChange={(e) => setSettings({ ...settings, signupMessage: e.target.value })}
                />
              </div>
              <div>
                <Label>Maintenance Title</Label>
                <Input
                  value={settings.maintenanceTitle}
                  onChange={(e) => setSettings({ ...settings, maintenanceTitle: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-4">
            <Button onClick={handleSave} disabled={saving} className="flex-1">
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save Remote Settings'}
            </Button>
            <Button variant="outline" onClick={handleReset}>
              Reset
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

