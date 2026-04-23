'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Settings, ArrowLeft, Save, Zap, Lock, Unlock, Eye, EyeOff } from 'lucide-react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import Link from 'next/link';

export default function AdminFeaturesPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [features, setFeatures] = useState({
    // Core Features
    invoices: { enabled: true, locked: false },
    orders: { enabled: true, locked: false },
    inventory: { enabled: true, locked: false },
    customers: { enabled: true, locked: false },
    staff: { enabled: true, locked: false },
    analytics: { enabled: true, locked: false },

    // Advanced Features
    aiChatbot: { enabled: true, locked: false },
    aiInsights: { enabled: true, locked: false },
    aiInvoiceGeneration: { enabled: false, locked: false },
    voiceToText: { enabled: false, locked: false },

    // Integration Features
    googleDrive: { enabled: true, locked: false },
    shopify: { enabled: false, locked: false },
    woocommerce: { enabled: false, locked: false },
    etsy: { enabled: false, locked: false },

    // Communication Features
    emailNotifications: { enabled: true, locked: false },
    smsNotifications: { enabled: false, locked: false },
    pushNotifications: { enabled: true, locked: false },
    whatsappIntegration: { enabled: false, locked: false },

    // Payment Features
    stripe: { enabled: true, locked: false },
    paypal: { enabled: false, locked: false },
    razorpay: { enabled: false, locked: false },

    // Security Features
    twoFactorAuth: { enabled: true, locked: false },
    appLock: { enabled: true, locked: false },
    encryptedStorage: { enabled: true, locked: false },
    biometricAuth: { enabled: false, locked: false },

    // Marketing Features
    loyaltyPoints: { enabled: true, locked: false },
    promoCodes: { enabled: true, locked: false },
    birthdayMessages: { enabled: true, locked: false },
    emailMarketing: { enabled: false, locked: false },

    // Backup & Sync
    autoBackup: { enabled: true, locked: false },
    cloudSync: { enabled: true, locked: false },
    multiDeviceSync: { enabled: true, locked: false },

    // Reporting Features
    pdfReports: { enabled: true, locked: false },
    excelExport: { enabled: true, locked: false },
    scheduledReports: { enabled: false, locked: false },
    customReports: { enabled: false, locked: false },
  });

  useEffect(() => {
    checkSuperAdmin();
    loadFeatures();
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

  const loadFeatures = async () => {
    try {
      const featuresRef = doc(db, 'systemSettings', 'features');
      const featuresDoc = await getDoc(featuresRef);

      if (featuresDoc.exists()) {
        setFeatures(prev => ({
          ...prev,
          ...featuresDoc.data(),
        }));
      }
    } catch (error) {
      console.error('Error loading features:', error);
    }
  };

  const handleToggleFeature = (featureKey: string) => {
    setFeatures(prev => ({
      ...prev,
      [featureKey]: {
        ...prev[featureKey as keyof typeof prev],
        enabled: !prev[featureKey as keyof typeof prev].enabled,
      },
    }));
  };

  const handleLockFeature = (featureKey: string) => {
    setFeatures(prev => ({
      ...prev,
      [featureKey]: {
        ...prev[featureKey as keyof typeof prev],
        locked: !prev[featureKey as keyof typeof prev].locked,
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const featuresRef = doc(db, 'systemSettings', 'features');
      await setDoc(featuresRef, {
        ...features,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid,
      }, { merge: true });

      toast.success('Features saved successfully!');
    } catch (error: any) {
      console.error('Error saving features:', error);
      toast.error(error.message || 'Failed to save features');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  const featureCategories = [
    {
      title: 'Core Features',
      features: [
        { key: 'invoices', label: 'Invoices', icon: '📄' },
        { key: 'orders', label: 'Orders', icon: '📦' },
        { key: 'inventory', label: 'Inventory', icon: '📊' },
        { key: 'customers', label: 'Customers', icon: '👥' },
        { key: 'staff', label: 'Staff Management', icon: '👔' },
        { key: 'analytics', label: 'Analytics', icon: '📈' },
      ],
    },
    {
      title: 'AI Features',
      features: [
        { key: 'aiChatbot', label: 'AI Chatbot', icon: '🤖' },
        { key: 'aiInsights', label: 'AI Business Insights', icon: '💡' },
        { key: 'aiInvoiceGeneration', label: 'AI Invoice Generation', icon: '✨' },
        { key: 'voiceToText', label: 'Voice to Text', icon: '🎤' },
      ],
    },
    {
      title: 'Integrations',
      features: [
        { key: 'googleDrive', label: 'Google Drive', icon: '☁️' },
        { key: 'shopify', label: 'Shopify (Beta)', icon: '🛍️' },
        { key: 'woocommerce', label: 'WooCommerce', icon: '🛒' },
        { key: 'etsy', label: 'Etsy', icon: '🎨' },
      ],
    },
    {
      title: 'Communication',
      features: [
        { key: 'emailNotifications', label: 'Email Notifications', icon: '📧' },
        { key: 'smsNotifications', label: 'SMS Notifications', icon: '💬' },
        { key: 'pushNotifications', label: 'Push Notifications', icon: '🔔' },
        { key: 'whatsappIntegration', label: 'WhatsApp Integration', icon: '💚' },
      ],
    },
    {
      title: 'Payments',
      features: [
        { key: 'stripe', label: 'Stripe', icon: '💳' },
        { key: 'paypal', label: 'PayPal', icon: '💰' },
        { key: 'razorpay', label: 'Razorpay', icon: '💵' },
      ],
    },
    {
      title: 'Security',
      features: [
        { key: 'twoFactorAuth', label: 'Two-Factor Authentication', icon: '🔐' },
        { key: 'appLock', label: 'App Lock', icon: '🔒' },
        { key: 'encryptedStorage', label: 'Encrypted Storage', icon: '🛡️' },
        { key: 'biometricAuth', label: 'Biometric Authentication', icon: '👆' },
      ],
    },
    {
      title: 'Marketing',
      features: [
        { key: 'loyaltyPoints', label: 'Loyalty Points', icon: '⭐' },
        { key: 'promoCodes', label: 'Promo Codes', icon: '🎟️' },
        { key: 'birthdayMessages', label: 'Birthday Messages', icon: '🎂' },
        { key: 'emailMarketing', label: 'Email Marketing', icon: '📢' },
      ],
    },
    {
      title: 'Backup & Sync',
      features: [
        { key: 'autoBackup', label: 'Auto Backup', icon: '💾' },
        { key: 'cloudSync', label: 'Cloud Sync', icon: '☁️' },
        { key: 'multiDeviceSync', label: 'Multi-Device Sync', icon: '🔄' },
      ],
    },
    {
      title: 'Reporting',
      features: [
        { key: 'pdfReports', label: 'PDF Reports', icon: '📄' },
        { key: 'excelExport', label: 'Excel Export', icon: '📊' },
        { key: 'scheduledReports', label: 'Scheduled Reports', icon: '⏰' },
        { key: 'customReports', label: 'Custom Reports', icon: '📋' },
      ],
    },
  ];

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="mb-6">
        <Link href="/admin">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin Panel
          </Button>
        </Link>
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Zap className="h-8 w-8" />
          Feature Management
        </h1>
        <p className="text-gray-600">Enable, disable, or lock features across the application</p>
      </div>

      <div className="space-y-6">
        {featureCategories.map((category) => (
          <Card key={category.title}>
            <CardHeader>
              <CardTitle>{category.title}</CardTitle>
              <CardDescription>Manage {category.title.toLowerCase()} features</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {category.features.map((feature) => {
                  const featureData = features[feature.key as keyof typeof features];
                  return (
                    <div
                      key={feature.key}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{feature.icon}</span>
                        <div>
                          <Label className="font-medium">{feature.label}</Label>
                          <p className="text-xs text-gray-500">
                            {featureData.enabled ? 'Enabled' : 'Disabled'}
                            {featureData.locked && ' • Locked'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleLockFeature(feature.key)}
                          title={featureData.locked ? 'Unlock' : 'Lock'}
                        >
                          {featureData.locked ? (
                            <Lock className="h-4 w-4 text-orange-600" />
                          ) : (
                            <Unlock className="h-4 w-4 text-gray-400" />
                          )}
                        </Button>
                        <Switch
                          checked={featureData.enabled}
                          onCheckedChange={() => handleToggleFeature(feature.key)}
                          disabled={featureData.locked}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))}

        <div className="flex justify-end gap-4">
          <Button onClick={handleSave} disabled={saving} className="min-w-[120px]">
            {saving ? (
              <>
                <Save className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save All Changes
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

