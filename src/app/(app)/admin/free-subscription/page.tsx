'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import freeSubscriptionService, { FreeSubscriptionSettings } from '@/services/freeSubscriptionService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Gift, Save, RefreshCw, Eye, EyeOff, Settings, Megaphone, Users, FileText, BarChart3, HardDrive, Mail, Bot, Package, Shield } from 'lucide-react';
import Link from 'next/link';

export default function FreeSubscriptionPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<FreeSubscriptionSettings>({
    enabled: false,
    features: {
      invoices: { enabled: true, limit: 10 },
      customers: { enabled: true, limit: 20 },
      inventory: { enabled: true },
      reports: { enabled: true },
      aiAssistant: { enabled: false },
      emailMarketing: { enabled: false },
      storage: { enabled: true, limitGB: 1 },
      staff: { enabled: false, limit: 0 },
    },
    ads: {
      enabled: true,
      showInDashboard: true,
      showInInvoices: true,
      showInReports: true,
    },
    branding: {
      showPoweredBy: true,
      watermark: true,
    },
    support: {
      emailSupport: true,
      prioritySupport: false,
    },
  });

  useEffect(() => {
    loadSettings();
  }, [user]);

  const loadSettings = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const loadedSettings = await freeSubscriptionService.getSettings();
      setSettings(loadedSettings);
    } catch (error) {
      console.error('Error loading free subscription settings:', error);
      toast.error('Failed to load settings');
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
      const success = await freeSubscriptionService.updateSettings(settings);
      if (success) {
        toast.success('Free subscription settings saved successfully!');
      } else {
        toast.error('Failed to save settings');
      }
    } catch (error) {
      console.error('Error saving free subscription settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const updateFeature = (featureKey: keyof FreeSubscriptionSettings['features'], updates: any) => {
    setSettings(prev => ({
      ...prev,
      features: {
        ...prev.features,
        [featureKey]: {
          ...prev.features[featureKey],
          ...updates,
        },
      },
    }));
  };

  const updateAds = (updates: Partial<FreeSubscriptionSettings['ads']>) => {
    setSettings(prev => ({
      ...prev,
      ads: {
        ...prev.ads,
        ...updates,
      },
    }));
  };

  const updateBranding = (updates: Partial<FreeSubscriptionSettings['branding']>) => {
    setSettings(prev => ({
      ...prev,
      branding: {
        ...prev.branding,
        ...updates,
      },
    }));
  };

  const updateSupport = (updates: Partial<FreeSubscriptionSettings['support']>) => {
    setSettings(prev => ({
      ...prev,
      support: {
        ...prev.support,
        ...updates,
      },
    }));
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-center min-h-[400px]">
          <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                <Gift className="h-8 w-8 text-blue-600" />
                Free Subscription Settings
              </h1>
              <p className="text-gray-600 mt-2">
                Control free subscription visibility and features
              </p>
            </div>
            <Link href="/admin">
              <Button variant="outline">Back to Admin</Button>
            </Link>
          </div>
        </div>

        {/* Enable/Disable Toggle */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Enable Free Subscription
            </CardTitle>
            <CardDescription>
              When enabled, the free plan will be visible on the homepage, pricing page, and subscription page.
              When disabled, it will be hidden from all public pages.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="enable-free" className="text-lg font-semibold">
                  Free Subscription Status
                </Label>
                <p className="text-sm text-gray-600 mt-1">
                  {settings.enabled 
                    ? 'Free plan is currently visible to all users' 
                    : 'Free plan is currently hidden from all users'}
                </p>
              </div>
              <Switch
                id="enable-free"
                checked={settings.enabled}
                onCheckedChange={(checked) => setSettings(prev => ({ ...prev, enabled: checked }))}
              />
            </div>
          </CardContent>
        </Card>

        {/* Features Configuration */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Free Plan Features
            </CardTitle>
            <CardDescription>
              Configure which features are available in the free plan
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Invoices */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-600" />
                  <Label className="text-base font-semibold">Invoices</Label>
                </div>
                <Switch
                  checked={settings.features.invoices.enabled}
                  onCheckedChange={(checked) => updateFeature('invoices', { enabled: checked })}
                />
              </div>
              {settings.features.invoices.enabled && (
                <div className="mt-3 space-y-2">
                  <Label htmlFor="invoice-limit">Monthly Invoice Limit</Label>
                  <Input
                    id="invoice-limit"
                    type="number"
                    min="-1"
                    value={settings.features.invoices.limit}
                    onChange={(e) => updateFeature('invoices', { limit: parseInt(e.target.value) || -1 })}
                    placeholder="-1 for unlimited"
                  />
                  <p className="text-xs text-gray-500">
                    Set to -1 for unlimited invoices
                  </p>
                </div>
              )}
            </div>

            {/* Customers */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-purple-600" />
                  <Label className="text-base font-semibold">Customers</Label>
                </div>
                <Switch
                  checked={settings.features.customers.enabled}
                  onCheckedChange={(checked) => updateFeature('customers', { enabled: checked })}
                />
              </div>
              {settings.features.customers.enabled && (
                <div className="mt-3 space-y-2">
                  <Label htmlFor="customer-limit">Customer Limit</Label>
                  <Input
                    id="customer-limit"
                    type="number"
                    min="-1"
                    value={settings.features.customers.limit}
                    onChange={(e) => updateFeature('customers', { limit: parseInt(e.target.value) || -1 })}
                    placeholder="-1 for unlimited"
                  />
                  <p className="text-xs text-gray-500">
                    Set to -1 for unlimited customers
                  </p>
                </div>
              )}
            </div>

            {/* Inventory */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-green-600" />
                  <Label className="text-base font-semibold">Inventory Management</Label>
                </div>
                <Switch
                  checked={settings.features.inventory.enabled}
                  onCheckedChange={(checked) => updateFeature('inventory', { enabled: checked })}
                />
              </div>
            </div>

            {/* Reports */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-orange-600" />
                  <Label className="text-base font-semibold">Reports</Label>
                </div>
                <Switch
                  checked={settings.features.reports.enabled}
                  onCheckedChange={(checked) => updateFeature('reports', { enabled: checked })}
                />
              </div>
            </div>

            {/* AI Assistant */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bot className="h-5 w-5 text-pink-600" />
                  <Label className="text-base font-semibold">AI Assistant</Label>
                </div>
                <Switch
                  checked={settings.features.aiAssistant.enabled}
                  onCheckedChange={(checked) => updateFeature('aiAssistant', { enabled: checked })}
                />
              </div>
            </div>

            {/* Email Marketing */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="h-5 w-5 text-red-600" />
                  <Label className="text-base font-semibold">Email Marketing</Label>
                </div>
                <Switch
                  checked={settings.features.emailMarketing.enabled}
                  onCheckedChange={(checked) => updateFeature('emailMarketing', { enabled: checked })}
                />
              </div>
            </div>

            {/* Storage */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <HardDrive className="h-5 w-5 text-indigo-600" />
                  <Label className="text-base font-semibold">Storage</Label>
                </div>
                <Switch
                  checked={settings.features.storage.enabled}
                  onCheckedChange={(checked) => updateFeature('storage', { enabled: checked })}
                />
              </div>
              {settings.features.storage.enabled && (
                <div className="mt-3 space-y-2">
                  <Label htmlFor="storage-limit">Storage Limit (GB)</Label>
                  <Input
                    id="storage-limit"
                    type="number"
                    min="-1"
                    value={settings.features.storage.limitGB}
                    onChange={(e) => updateFeature('storage', { limitGB: parseInt(e.target.value) || -1 })}
                    placeholder="-1 for unlimited"
                  />
                  <p className="text-xs text-gray-500">
                    Set to -1 for unlimited storage
                  </p>
                </div>
              )}
            </div>

            {/* Staff */}
            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-600" />
                  <Label className="text-base font-semibold">Staff Members</Label>
                </div>
                <Switch
                  checked={settings.features.staff.enabled}
                  onCheckedChange={(checked) => updateFeature('staff', { enabled: checked })}
                />
              </div>
              {settings.features.staff.enabled && (
                <div className="mt-3 space-y-2">
                  <Label htmlFor="staff-limit">Staff Limit</Label>
                  <Input
                    id="staff-limit"
                    type="number"
                    min="-1"
                    value={settings.features.staff.limit}
                    onChange={(e) => updateFeature('staff', { limit: parseInt(e.target.value) || -1 })}
                    placeholder="-1 for unlimited"
                  />
                  <p className="text-xs text-gray-500">
                    Set to -1 for unlimited staff members
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Ads Configuration */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-5 w-5" />
              Advertisement Settings
            </CardTitle>
            <CardDescription>
              Control where ads are displayed for free plan users
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable Ads</Label>
                <p className="text-sm text-gray-600">Show advertisements to free plan users</p>
              </div>
              <Switch
                checked={settings.ads.enabled}
                onCheckedChange={(checked) => updateAds({ enabled: checked })}
              />
            </div>
            
            {settings.ads.enabled && (
              <>
                <div className="flex items-center justify-between">
                  <Label>Show in Dashboard</Label>
                  <Switch
                    checked={settings.ads.showInDashboard}
                    onCheckedChange={(checked) => updateAds({ showInDashboard: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Show in Invoices</Label>
                  <Switch
                    checked={settings.ads.showInInvoices}
                    onCheckedChange={(checked) => updateAds({ showInInvoices: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Show in Reports</Label>
                  <Switch
                    checked={settings.ads.showInReports}
                    onCheckedChange={(checked) => updateAds({ showInReports: checked })}
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Branding Configuration */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Branding Settings
            </CardTitle>
            <CardDescription>
              Control branding visibility for free plan users
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Show "Powered by BlizFlow"</Label>
                <p className="text-sm text-gray-600">Display branding text on free plan</p>
              </div>
              <Switch
                checked={settings.branding.showPoweredBy}
                onCheckedChange={(checked) => updateBranding({ showPoweredBy: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Watermark</Label>
                <p className="text-sm text-gray-600">Show watermark on documents</p>
              </div>
              <Switch
                checked={settings.branding.watermark}
                onCheckedChange={(checked) => updateBranding({ watermark: checked })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Support Configuration */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Support Settings
            </CardTitle>
            <CardDescription>
              Configure support options for free plan users
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Email Support</Label>
                <p className="text-sm text-gray-600">Allow free users to contact support via email</p>
              </div>
              <Switch
                checked={settings.support.emailSupport}
                onCheckedChange={(checked) => updateSupport({ emailSupport: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Priority Support</Label>
                <p className="text-sm text-gray-600">Give free users priority support access</p>
              </div>
              <Switch
                checked={settings.support.prioritySupport}
                onCheckedChange={(checked) => updateSupport({ prioritySupport: checked })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end gap-4">
          <Button variant="outline" onClick={loadSettings}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Settings
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

