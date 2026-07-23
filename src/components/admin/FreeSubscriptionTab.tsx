'use client';

import { useState, useEffect } from 'react';
import freeSubscriptionService, { FreeSubscriptionSettings } from '@/services/freeSubscriptionService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  Gift, Save, RefreshCw, Settings, Megaphone, Users,
  FileText, BarChart3, HardDrive, Mail, Package, Shield,
  CheckCircle2, XCircle, Loader2,
} from 'lucide-react';

interface FeatureRowProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  enabled: boolean;
  onToggle: (val: boolean) => void;
  children?: React.ReactNode;
}

function FeatureRow({ icon, label, description, enabled, onToggle, children }: FeatureRowProps) {
  return (
    <div className={`rounded-xl border p-4 transition-colors ${enabled ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/30'}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${enabled ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
            {icon}
          </div>
          <div>
            <p className="font-semibold text-sm">{label}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
          </div>
        </div>
        <Switch checked={enabled} onCheckedChange={onToggle} />
      </div>
      {enabled && children && (
        <div className="mt-4 pt-4 border-t border-border/50">
          {children}
        </div>
      )}
    </div>
  );
}

export function FreeSubscriptionTab({ user }: { user: any }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<FreeSubscriptionSettings>({
    enabled: false,
    features: {
      invoices: { enabled: true, limit: 10 },
      customers: { enabled: true, limit: 20 },
      inventory: { enabled: true },
      reports: { enabled: true },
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
    if (!user) { toast.error('You must be logged in'); return; }
    setSaving(true);
    try {
      const success = await freeSubscriptionService.updateSettings(settings);
      if (success) {
        toast.success('Free subscription settings saved!');
      } else {
        toast.error('Failed to save settings');
      }
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const updateFeature = (featureKey: keyof FreeSubscriptionSettings['features'], updates: any) => {
    setSettings(prev => ({
      ...prev,
      features: { ...prev.features, [featureKey]: { ...prev.features[featureKey], ...updates } },
    }));
  };

  const updateAds = (updates: Partial<FreeSubscriptionSettings['ads']>) => {
    setSettings(prev => ({ ...prev, ads: { ...prev.ads, ...updates } }));
  };

  const updateBranding = (updates: Partial<FreeSubscriptionSettings['branding']>) => {
    setSettings(prev => ({ ...prev, branding: { ...prev.branding, ...updates } }));
  };

  const updateSupport = (updates: Partial<FreeSubscriptionSettings['support']>) => {
    setSettings(prev => ({ ...prev, support: { ...prev.support, ...updates } }));
  };

  const LimitInput = ({ id, value, onChange, label }: { id: string; value: number; onChange: (v: number) => void; label: string }) => (
    <div className="grid grid-cols-2 gap-3 items-end">
      <div className="space-y-1">
        <Label htmlFor={id} className="text-xs">{label}</Label>
        <Input
          id={id}
          type="number"
          min="-1"
          value={value}
          onChange={(e) => onChange(parseInt(e.target.value) || -1)}
          placeholder="-1 for unlimited"
          className="h-9"
        />
      </div>
      <p className="text-xs text-muted-foreground pb-2">
        {value === -1 ? '∞ Unlimited' : `Max: ${value}`}
      </p>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Gift className="h-8 w-8 text-primary" />
            Free Subscription Settings
          </h1>
          <p className="text-muted-foreground mt-2">
            Configure what free plan users can access and see
          </p>
        </div>
        <Badge
          variant={settings.enabled ? 'default' : 'secondary'}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm"
        >
          {settings.enabled
            ? <><CheckCircle2 className="h-3.5 w-3.5" /> Free Plan Active</>
            : <><XCircle className="h-3.5 w-3.5" /> Free Plan Hidden</>
          }
        </Badge>
      </div>

      <div className="space-y-6">
        {/* Enable Toggle */}
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Free Plan Visibility
            </CardTitle>
            <CardDescription>
              Controls whether the free plan is shown on the homepage, pricing page, and subscription page
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50 border">
              <div>
                <p className="font-semibold">
                  {settings.enabled ? 'Visible to all users' : 'Hidden from all users'}
                </p>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {settings.enabled
                    ? 'New users can sign up for the free plan'
                    : 'Free plan will not appear on any public page'}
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

        {/* Features */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Available Features
            </CardTitle>
            <CardDescription>Toggle which features free plan users can access and set usage limits</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <FeatureRow
              icon={<FileText className="h-4 w-4" />}
              label="Invoices"
              description="Allow free users to create invoices"
              enabled={settings.features.invoices.enabled}
              onToggle={(v) => updateFeature('invoices', { enabled: v })}
            >
              <LimitInput
                id="invoice-limit"
                label="Monthly invoice limit (-1 = unlimited)"
                value={settings.features.invoices.limit ?? -1}
                onChange={(v) => updateFeature('invoices', { limit: v })}
              />
            </FeatureRow>

            <FeatureRow
              icon={<Users className="h-4 w-4" />}
              label="Customers"
              description="Allow free users to manage customers"
              enabled={settings.features.customers.enabled}
              onToggle={(v) => updateFeature('customers', { enabled: v })}
            >
              <LimitInput
                id="customer-limit"
                label="Customer limit (-1 = unlimited)"
                value={settings.features.customers.limit ?? -1}
                onChange={(v) => updateFeature('customers', { limit: v })}
              />
            </FeatureRow>

            <FeatureRow
              icon={<Package className="h-4 w-4" />}
              label="Inventory Management"
              description="Access to inventory and product management"
              enabled={settings.features.inventory.enabled}
              onToggle={(v) => updateFeature('inventory', { enabled: v })}
            />

            <FeatureRow
              icon={<BarChart3 className="h-4 w-4" />}
              label="Reports & Analytics"
              description="Access to basic reports and analytics"
              enabled={settings.features.reports.enabled}
              onToggle={(v) => updateFeature('reports', { enabled: v })}
            />

            <FeatureRow
              icon={<Mail className="h-4 w-4" />}
              label="Email Marketing"
              description="Send marketing emails to customers"
              enabled={settings.features.emailMarketing.enabled}
              onToggle={(v) => updateFeature('emailMarketing', { enabled: v })}
            />

            <FeatureRow
              icon={<HardDrive className="h-4 w-4" />}
              label="Storage"
              description="File and media storage allowance"
              enabled={settings.features.storage.enabled}
              onToggle={(v) => updateFeature('storage', { enabled: v })}
            >
              <LimitInput
                id="storage-limit"
                label="Storage limit in GB (-1 = unlimited)"
                value={settings.features.storage.limitGB ?? -1}
                onChange={(v) => updateFeature('storage', { limitGB: v })}
              />
            </FeatureRow>

            <FeatureRow
              icon={<Users className="h-4 w-4" />}
              label="Staff Members"
              description="Allow free users to add staff accounts"
              enabled={settings.features.staff.enabled}
              onToggle={(v) => updateFeature('staff', { enabled: v })}
            >
              <LimitInput
                id="staff-limit"
                label="Staff member limit (-1 = unlimited)"
                value={settings.features.staff.limit ?? -1}
                onChange={(v) => updateFeature('staff', { limit: v })}
              />
            </FeatureRow>
          </CardContent>
        </Card>

        {/* Ads */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-5 w-5" />
              Advertisement Settings
            </CardTitle>
            <CardDescription>Control where ads appear for free plan users</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg border">
              <div>
                <p className="text-sm font-medium">Enable Ads</p>
                <p className="text-xs text-muted-foreground">Show ads to free plan users</p>
              </div>
              <Switch checked={settings.ads.enabled} onCheckedChange={(v) => updateAds({ enabled: v })} />
            </div>
            {settings.ads.enabled && (
              <div className="space-y-2 pl-2">
                {[
                  { label: 'Dashboard', key: 'showInDashboard' as const, val: settings.ads.showInDashboard },
                  { label: 'Invoices', key: 'showInInvoices' as const, val: settings.ads.showInInvoices },
                  { label: 'Reports', key: 'showInReports' as const, val: settings.ads.showInReports },
                ].map(item => (
                  <div key={item.key} className="flex items-center justify-between p-3 rounded-lg bg-muted/40">
                    <p className="text-sm">Show in {item.label}</p>
                    <Switch checked={item.val} onCheckedChange={(v) => updateAds({ [item.key]: v })} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Branding */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Branding Settings
            </CardTitle>
            <CardDescription>Control branding visibility on free plan documents</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: 'Show "Powered by BlizFlow"', desc: 'Display branding text on free plan pages', key: 'showPoweredBy' as const, val: settings.branding.showPoweredBy },
              { label: 'Document Watermark', desc: 'Show watermark on invoices and documents', key: 'watermark' as const, val: settings.branding.watermark },
            ].map(item => (
              <div key={item.key} className="flex items-center justify-between p-3 rounded-lg border">
                <div>
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <Switch checked={item.val} onCheckedChange={(v) => updateBranding({ [item.key]: v })} />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Support */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Support Settings
            </CardTitle>
            <CardDescription>Configure support access for free plan users</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: 'Email Support', desc: 'Allow free users to contact support via email', key: 'emailSupport' as const, val: settings.support.emailSupport },
              { label: 'Priority Support', desc: 'Give free users priority support queue access', key: 'prioritySupport' as const, val: settings.support.prioritySupport },
            ].map(item => (
              <div key={item.key} className="flex items-center justify-between p-3 rounded-lg border">
                <div>
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <Switch checked={item.val} onCheckedChange={(v) => updateSupport({ [item.key]: v })} />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Save */}
        <div className="flex justify-end gap-3 pb-8">
          <Button variant="outline" onClick={loadSettings} disabled={loading}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset
          </Button>
          <Button onClick={handleSave} disabled={saving} className="min-w-[140px]">
            {saving ? (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saving...</>
            ) : (
              <><Save className="h-4 w-4 mr-2" />Save Settings</>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
