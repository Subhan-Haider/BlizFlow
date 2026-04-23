'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { doc, updateDoc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Bell, Shield, AlertTriangle, CheckCircle, Mail, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { FeatureLock } from '@/components/FeatureLock';

export default function SecurityAlertsPage() {
  return (
    <FeatureLock feature="security_alerts" featureName="Security Alerts" requiredPlan="basic">
      <SecurityAlertsContent />
    </FeatureLock>
  );
}

function SecurityAlertsContent() {
  const { user } = useUser();
  const { data: alerts, loading } = useCollection(
    user ? `users/${user.uid}/securityAlerts` : null,
    { limitCount: 50 }
  );
  const [settings, setSettings] = useState({
    emailAlerts: true,
    pushAlerts: true,
    smsAlerts: false,
    loginAlerts: true,
    suspiciousActivityAlerts: true,
    passwordChangeAlerts: true,
    deviceChangeAlerts: true,
    apiKeyAlerts: true,
    failedLoginAlerts: true,
    newDeviceAlerts: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [user]);

  const loadSettings = async () => {
    if (!user) return;
    try {
      const settingsDocRef = doc(db, `users/${user.uid}/settings`, 'securityAlerts');
      const settingsData = await getDoc(settingsDocRef);
      if (settingsData.exists()) {
        setSettings({ ...settings, ...settingsData.data() });
      }
    } catch (error: any) {
      console.error('Error loading alert settings:', error);
      // Handle permission errors gracefully
      if (error.code !== 'permission-denied') {
        console.error('Unexpected error:', error);
      }
    }
  };

  const saveSettings = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await setDoc(doc(db, `users/${user.uid}/settings`, 'securityAlerts'), {
        ...settings,
        updatedAt: new Date(),
      });
      toast.success('Alert settings saved successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const getAlertTypeBadge = (type: string) => {
    switch (type) {
      case 'login':
        return <Badge className="bg-blue-500">Login</Badge>;
      case 'suspicious':
        return <Badge className="bg-orange-500">Suspicious</Badge>;
      case 'password':
        return <Badge className="bg-purple-500">Password</Badge>;
      case 'device':
        return <Badge className="bg-green-500">Device</Badge>;
      case 'api':
        return <Badge className="bg-red-500">API</Badge>;
      default:
        return <Badge variant="outline">{type}</Badge>;
    }
  };

  const recentAlerts = (alerts || []).slice(0, 10).sort((a: any, b: any) => {
    const dateA = new Date(a.timestamp?.toDate?.() || a.timestamp || 0);
    const dateB = new Date(b.timestamp?.toDate?.() || b.timestamp || 0);
    return dateB.getTime() - dateA.getTime();
  });

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Security Alerts</h1>
        <p className="text-muted-foreground">Configure security notifications and view recent alerts</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Alert Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Alert Preferences
            </CardTitle>
            <CardDescription>Configure how you receive security alerts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  <Label htmlFor="emailAlerts">Email Alerts</Label>
                </div>
                <Switch
                  id="emailAlerts"
                  checked={settings.emailAlerts}
                  onCheckedChange={(checked) => setSettings({ ...settings, emailAlerts: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4" />
                  <Label htmlFor="pushAlerts">Push Notifications</Label>
                </div>
                <Switch
                  id="pushAlerts"
                  checked={settings.pushAlerts}
                  onCheckedChange={(checked) => setSettings({ ...settings, pushAlerts: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4" />
                  <Label htmlFor="smsAlerts">SMS Alerts</Label>
                </div>
                <Switch
                  id="smsAlerts"
                  checked={settings.smsAlerts}
                  onCheckedChange={(checked) => setSettings({ ...settings, smsAlerts: checked })}
                />
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="font-medium mb-4">Alert Types</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="loginAlerts">Login Attempts</Label>
                  <Switch
                    id="loginAlerts"
                    checked={settings.loginAlerts}
                    onCheckedChange={(checked) => setSettings({ ...settings, loginAlerts: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="suspiciousActivityAlerts">Suspicious Activity</Label>
                  <Switch
                    id="suspiciousActivityAlerts"
                    checked={settings.suspiciousActivityAlerts}
                    onCheckedChange={(checked) => setSettings({ ...settings, suspiciousActivityAlerts: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="passwordChangeAlerts">Password Changes</Label>
                  <Switch
                    id="passwordChangeAlerts"
                    checked={settings.passwordChangeAlerts}
                    onCheckedChange={(checked) => setSettings({ ...settings, passwordChangeAlerts: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="deviceChangeAlerts">New Device Login</Label>
                  <Switch
                    id="deviceChangeAlerts"
                    checked={settings.deviceChangeAlerts}
                    onCheckedChange={(checked) => setSettings({ ...settings, deviceChangeAlerts: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="apiKeyAlerts">API Key Usage</Label>
                  <Switch
                    id="apiKeyAlerts"
                    checked={settings.apiKeyAlerts}
                    onCheckedChange={(checked) => setSettings({ ...settings, apiKeyAlerts: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="failedLoginAlerts">Failed Login Attempts</Label>
                  <Switch
                    id="failedLoginAlerts"
                    checked={settings.failedLoginAlerts}
                    onCheckedChange={(checked) => setSettings({ ...settings, failedLoginAlerts: checked })}
                  />
                </div>
              </div>
            </div>

            <Button onClick={saveSettings} className="w-full" disabled={saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          </CardContent>
        </Card>

        {/* Recent Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Recent Alerts
            </CardTitle>
            <CardDescription>Your latest security notifications</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Loading...</p>
              </div>
            ) : recentAlerts.length === 0 ? (
              <div className="text-center py-8">
                <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No alerts yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentAlerts.map((alert: any) => (
                  <div key={alert.id} className="flex items-start gap-3 p-3 border rounded-lg">
                    <div className="mt-1">
                      {alert.severity === 'high' ? (
                        <AlertTriangle className="h-5 w-5 text-red-500" />
                      ) : alert.severity === 'medium' ? (
                        <AlertTriangle className="h-5 w-5 text-orange-500" />
                      ) : (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {getAlertTypeBadge(alert.type)}
                        <span className="font-medium text-sm">{alert.title}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{alert.message}</p>
                      {alert.timestamp && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(alert.timestamp.toDate?.() || alert.timestamp).toLocaleString()}
                        </p>
                      )}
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

