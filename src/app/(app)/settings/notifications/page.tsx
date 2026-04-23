'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Bell, Mail, Smartphone, MessageSquare } from 'lucide-react';

export default function NotificationsSettingsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [settings, setSettings] = useState({
    emailNotifications: true,
    pushNotifications: true,
    smsNotifications: false,
    invoiceCreated: true,
    invoicePaid: true,
    invoiceOverdue: true,
    paymentReceived: true,
    clientAdded: true,
    expenseAdded: false,
    reportReady: true,
    subscriptionExpiring: true,
    systemUpdates: true,
    marketingEmails: false,
  });

  useEffect(() => {
    loadSettings();
  }, [user]);

  const loadSettings = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const settingsDoc = await getDoc(doc(db, `users/${user.uid}/settings`, 'notifications'));
      if (settingsDoc.exists()) {
        setSettings({ ...settings, ...settingsDoc.data() });
      }
    } catch (error) {
      console.error('Error loading notification settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) {
      toast.error('You must be logged in');
      return;
    }

    setSaving(true);
    try {
      await setDoc(doc(db, `users/${user.uid}/settings`, 'notifications'), {
        ...settings,
        updatedAt: new Date().toISOString(),
      }, { merge: true });

      toast.success('Notification settings saved!');
    } catch (error) {
      console.error('Error saving notification settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-[400px]">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Notification Preferences</h2>
        <p className="text-muted-foreground mt-1">
          Choose how you want to receive notifications
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notification Channels
          </CardTitle>
          <CardDescription>
            Enable or disable notification channels
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <div>
                <Label htmlFor="email-notifications">Email Notifications</Label>
                <p className="text-sm text-muted-foreground">Receive notifications via email</p>
              </div>
            </div>
            <Switch
              id="email-notifications"
              checked={settings.emailNotifications}
              onCheckedChange={(checked) => setSettings({ ...settings, emailNotifications: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Smartphone className="h-4 w-4 text-muted-foreground" />
              <div>
                <Label htmlFor="push-notifications">Push Notifications</Label>
                <p className="text-sm text-muted-foreground">Receive browser push notifications</p>
              </div>
            </div>
            <Switch
              id="push-notifications"
              checked={settings.pushNotifications}
              onCheckedChange={(checked) => setSettings({ ...settings, pushNotifications: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
              <div>
                <Label htmlFor="sms-notifications">SMS Notifications</Label>
                <p className="text-sm text-muted-foreground">Receive SMS notifications (requires phone number)</p>
              </div>
            </div>
            <Switch
              id="sms-notifications"
              checked={settings.smsNotifications}
              onCheckedChange={(checked) => setSettings({ ...settings, smsNotifications: checked })}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notification Types</CardTitle>
          <CardDescription>
            Select which events you want to be notified about
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="invoice-created">Invoice Created</Label>
              <p className="text-sm text-muted-foreground">When a new invoice is created</p>
            </div>
            <Switch
              id="invoice-created"
              checked={settings.invoiceCreated}
              onCheckedChange={(checked) => setSettings({ ...settings, invoiceCreated: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="invoice-paid">Invoice Paid</Label>
              <p className="text-sm text-muted-foreground">When an invoice is marked as paid</p>
            </div>
            <Switch
              id="invoice-paid"
              checked={settings.invoicePaid}
              onCheckedChange={(checked) => setSettings({ ...settings, invoicePaid: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="invoice-overdue">Invoice Overdue</Label>
              <p className="text-sm text-muted-foreground">When an invoice becomes overdue</p>
            </div>
            <Switch
              id="invoice-overdue"
              checked={settings.invoiceOverdue}
              onCheckedChange={(checked) => setSettings({ ...settings, invoiceOverdue: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="payment-received">Payment Received</Label>
              <p className="text-sm text-muted-foreground">When a payment is received</p>
            </div>
            <Switch
              id="payment-received"
              checked={settings.paymentReceived}
              onCheckedChange={(checked) => setSettings({ ...settings, paymentReceived: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="client-added">Client Added</Label>
              <p className="text-sm text-muted-foreground">When a new client is added</p>
            </div>
            <Switch
              id="client-added"
              checked={settings.clientAdded}
              onCheckedChange={(checked) => setSettings({ ...settings, clientAdded: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="expense-added">Expense Added</Label>
              <p className="text-sm text-muted-foreground">When a new expense is added</p>
            </div>
            <Switch
              id="expense-added"
              checked={settings.expenseAdded}
              onCheckedChange={(checked) => setSettings({ ...settings, expenseAdded: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="report-ready">Report Ready</Label>
              <p className="text-sm text-muted-foreground">When a report is generated</p>
            </div>
            <Switch
              id="report-ready"
              checked={settings.reportReady}
              onCheckedChange={(checked) => setSettings({ ...settings, reportReady: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="subscription-expiring">Subscription Expiring</Label>
              <p className="text-sm text-muted-foreground">When subscription is about to expire</p>
            </div>
            <Switch
              id="subscription-expiring"
              checked={settings.subscriptionExpiring}
              onCheckedChange={(checked) => setSettings({ ...settings, subscriptionExpiring: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="system-updates">System Updates</Label>
              <p className="text-sm text-muted-foreground">Important system updates and announcements</p>
            </div>
            <Switch
              id="system-updates"
              checked={settings.systemUpdates}
              onCheckedChange={(checked) => setSettings({ ...settings, systemUpdates: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="marketing-emails">Marketing Emails</Label>
              <p className="text-sm text-muted-foreground">Product updates, tips, and promotional content</p>
            </div>
            <Switch
              id="marketing-emails"
              checked={settings.marketingEmails}
              onCheckedChange={(checked) => setSettings({ ...settings, marketingEmails: checked })}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>
    </div>
  );
}
