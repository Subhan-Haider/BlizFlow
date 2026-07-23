'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Save, Zap, Lock, Unlock } from 'lucide-react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';

export function FeaturesTab({ user }: { user: any }) {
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

    // Payments
    stripe: { enabled: true, locked: false },

    // Marketing
    promoCodes: { enabled: true, locked: false },

    // Security
    twoFactorAuth: { enabled: true, locked: false },
  });

  useEffect(() => {
    if (user) {
      loadFeatures();
    }
  }, [user]);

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
    } finally {
      setLoading(false);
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
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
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
      title: 'Payments',
      features: [
        { key: 'stripe', label: 'Stripe', icon: '💳' },
      ],
    },
    {
      title: 'Marketing',
      features: [
        { key: 'promoCodes', label: 'Promo Codes', icon: '🎟️' },
      ],
    },
    {
      title: 'Security',
      features: [
        { key: 'twoFactorAuth', label: 'Two-Factor Authentication', icon: '🔐' },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
          <Zap className="h-6 w-6" />
          Feature Management
        </h2>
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
