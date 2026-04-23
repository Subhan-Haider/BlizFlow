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
import { toast } from 'sonner';
import { Shield, Save, Lock, Key, AlertTriangle, Eye, EyeOff, X } from 'lucide-react';

export default function SecuritySettingsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    require2FA: false,
    requireEmailVerification: true,
    passwordMinLength: 8,
    passwordRequireUppercase: true,
    passwordRequireLowercase: true,
    passwordRequireNumbers: true,
    passwordRequireSpecial: true,
    sessionTimeout: 30,
    maxLoginAttempts: 5,
    lockoutDuration: 15,
    enableIPWhitelist: false,
    allowedIPs: [] as string[],
    enableAuditLogging: true,
    enableEncryption: true,
    enableRateLimiting: true,
    rateLimitRequests: 100,
    rateLimitWindow: 60,
  });
  const [newIP, setNewIP] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'security');
      const settingsDoc = await getDoc(settingsRef);

      if (settingsDoc.exists()) {
        setSettings({ ...settings, ...settingsDoc.data() });
      }
    } catch (error: any) {
      console.error('Error loading security settings:', error);
      toast.error('Failed to load security settings');
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'security');
      await setDoc(settingsRef, settings);
      toast.success('Security settings saved successfully');
    } catch (error: any) {
      toast.error('Failed to save security settings');
    } finally {
      setSaving(false);
    }
  };

  const addIP = () => {
    if (!newIP.trim()) {
      toast.error('Please enter an IP address');
      return;
    }
    setSettings(prev => ({
      ...prev,
      allowedIPs: [...prev.allowedIPs, newIP.trim()],
    }));
    setNewIP('');
  };

  const removeIP = (ip: string) => {
    setSettings(prev => ({
      ...prev,
      allowedIPs: prev.allowedIPs.filter(i => i !== ip),
    }));
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Shield className="h-10 w-10 text-red-600" />
            Security Settings
          </h1>
          <p className="text-gray-600 mt-2">Configure security and authentication settings</p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Authentication</CardTitle>
            <CardDescription>Configure authentication requirements</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Require Two-Factor Authentication</Label>
                <p className="text-sm text-gray-500">Force all users to enable 2FA</p>
              </div>
              <Switch
                checked={settings.require2FA}
                onCheckedChange={(checked) => setSettings({ ...settings, require2FA: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Require Email Verification</Label>
                <p className="text-sm text-gray-500">Force all users to verify their email before accessing the system</p>
              </div>
              <Switch
                checked={settings.requireEmailVerification}
                onCheckedChange={(checked) => setSettings({ ...settings, requireEmailVerification: checked })}
              />
            </div>
            <div>
              <Label>Password Minimum Length</Label>
              <Input
                type="number"
                value={settings.passwordMinLength}
                onChange={(e) => setSettings({ ...settings, passwordMinLength: parseInt(e.target.value) || 8 })}
                min={6}
                max={32}
              />
            </div>
            <div className="space-y-2">
              <Label>Password Requirements</Label>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="font-normal">Require uppercase letters</Label>
                  <Switch
                    checked={settings.passwordRequireUppercase}
                    onCheckedChange={(checked) => setSettings({ ...settings, passwordRequireUppercase: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="font-normal">Require lowercase letters</Label>
                  <Switch
                    checked={settings.passwordRequireLowercase}
                    onCheckedChange={(checked) => setSettings({ ...settings, passwordRequireLowercase: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="font-normal">Require numbers</Label>
                  <Switch
                    checked={settings.passwordRequireNumbers}
                    onCheckedChange={(checked) => setSettings({ ...settings, passwordRequireNumbers: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="font-normal">Require special characters</Label>
                  <Switch
                    checked={settings.passwordRequireSpecial}
                    onCheckedChange={(checked) => setSettings({ ...settings, passwordRequireSpecial: checked })}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Session Management</CardTitle>
            <CardDescription>Configure session timeout and login attempts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Session Timeout (minutes)</Label>
              <Input
                type="number"
                value={settings.sessionTimeout}
                onChange={(e) => setSettings({ ...settings, sessionTimeout: parseInt(e.target.value) || 30 })}
                min={5}
                max={1440}
              />
            </div>
            <div>
              <Label>Max Login Attempts</Label>
              <Input
                type="number"
                value={settings.maxLoginAttempts}
                onChange={(e) => setSettings({ ...settings, maxLoginAttempts: parseInt(e.target.value) || 5 })}
                min={3}
                max={10}
              />
            </div>
            <div>
              <Label>Lockout Duration (minutes)</Label>
              <Input
                type="number"
                value={settings.lockoutDuration}
                onChange={(e) => setSettings({ ...settings, lockoutDuration: parseInt(e.target.value) || 15 })}
                min={5}
                max={1440}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>IP Whitelist</CardTitle>
            <CardDescription>Restrict access to specific IP addresses</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable IP Whitelist</Label>
                <p className="text-sm text-gray-500">Only allow access from whitelisted IPs</p>
              </div>
              <Switch
                checked={settings.enableIPWhitelist}
                onCheckedChange={(checked) => setSettings({ ...settings, enableIPWhitelist: checked })}
              />
            </div>
            {settings.enableIPWhitelist && (
              <div>
                <Label>Allowed IP Addresses</Label>
                <div className="flex gap-2 mt-2">
                  <Input
                    value={newIP}
                    onChange={(e) => setNewIP(e.target.value)}
                    placeholder="192.168.1.1"
                    onKeyPress={(e) => e.key === 'Enter' && addIP()}
                  />
                  <Button onClick={addIP}>Add</Button>
                </div>
                <div className="mt-2 space-y-1">
                  {settings.allowedIPs.map((ip, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="font-mono text-sm">{ip}</span>
                      <Button variant="ghost" size="sm" onClick={() => removeIP(ip)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Advanced Security</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable Audit Logging</Label>
                <p className="text-sm text-gray-500">Log all security events</p>
              </div>
              <Switch
                checked={settings.enableAuditLogging}
                onCheckedChange={(checked) => setSettings({ ...settings, enableAuditLogging: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable Data Encryption</Label>
                <p className="text-sm text-gray-500">Encrypt sensitive data at rest</p>
              </div>
              <Switch
                checked={settings.enableEncryption}
                onCheckedChange={(checked) => setSettings({ ...settings, enableEncryption: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable Rate Limiting</Label>
                <p className="text-sm text-gray-500">Limit API requests per time window</p>
              </div>
              <Switch
                checked={settings.enableRateLimiting}
                onCheckedChange={(checked) => setSettings({ ...settings, enableRateLimiting: checked })}
              />
            </div>
            {settings.enableRateLimiting && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Max Requests</Label>
                  <Input
                    type="number"
                    value={settings.rateLimitRequests}
                    onChange={(e) => setSettings({ ...settings, rateLimitRequests: parseInt(e.target.value) || 100 })}
                  />
                </div>
                <div>
                  <Label>Time Window (seconds)</Label>
                  <Input
                    type="number"
                    value={settings.rateLimitWindow}
                    onChange={(e) => setSettings({ ...settings, rateLimitWindow: parseInt(e.target.value) || 60 })}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Button onClick={saveSettings} disabled={saving} className="w-full">
          <Save className="h-4 w-4 mr-2" />
          {saving ? 'Saving...' : 'Save Security Settings'}
        </Button>
      </div>
    </div>
  );
}

