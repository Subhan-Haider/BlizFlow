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
import { ToggleLeft, Save, TrendingUp, Users, Plus, Trash2, Edit } from 'lucide-react';

interface FeatureFlag {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  rolloutPercentage: number;
  abTestEnabled: boolean;
  abTestVariants?: Array<{ name: string; percentage: number }>;
  category: string;
}

export default function FeatureFlagsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [features, setFeatures] = useState<FeatureFlag[]>([
    {
      id: 'google-login',
      name: 'Google Login',
      description: 'Allow users to sign in with Google',
      enabled: true,
      rolloutPercentage: 100,
      abTestEnabled: false,
      category: 'Authentication',
    },
    {
      id: 'github-login',
      name: 'GitHub Login',
      description: 'Allow users to sign in with GitHub',
      enabled: false,
      rolloutPercentage: 0,
      abTestEnabled: false,
      category: 'Authentication',
    },
    {
      id: 'email-otp',
      name: 'Email OTP',
      description: 'Enable email OTP verification',
      enabled: true,
      rolloutPercentage: 100,
      abTestEnabled: false,
      category: 'Authentication',
    },
    {
      id: 'file-uploads',
      name: 'File Uploads',
      description: 'Allow users to upload files',
      enabled: true,
      rolloutPercentage: 100,
      abTestEnabled: false,
      category: 'Storage',
    },
    {
      id: 'ai-features',
      name: 'AI Features',
      description: 'Enable AI-powered features',
      enabled: false,
      rolloutPercentage: 0,
      abTestEnabled: false,
      category: 'AI',
    },
    {
      id: 'chat-support',
      name: 'Chat Support',
      description: 'Enable in-app chat support',
      enabled: true,
      rolloutPercentage: 100,
      abTestEnabled: false,
      category: 'Support',
    },
    {
      id: 'auto-backup',
      name: 'Auto Backup',
      description: 'Automatic daily backups',
      enabled: true,
      rolloutPercentage: 100,
      abTestEnabled: false,
      category: 'Backup',
    },
    {
      id: 'notifications',
      name: 'Notifications',
      description: 'Push notifications',
      enabled: true,
      rolloutPercentage: 100,
      abTestEnabled: false,
      category: 'Communication',
    },
    {
      id: 'dark-mode',
      name: 'Dark Mode',
      description: 'Dark theme option',
      enabled: true,
      rolloutPercentage: 100,
      abTestEnabled: false,
      category: 'UI',
    },
    {
      id: 'theme-packs',
      name: 'Theme Packs',
      description: 'Multiple theme options',
      enabled: false,
      rolloutPercentage: 0,
      abTestEnabled: false,
      category: 'UI',
    },
  ]);

  useEffect(() => {
    loadFeatures();
  }, []);

  const loadFeatures = async () => {
    setLoading(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'featureFlags');
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        if (data.features) {
          setFeatures(data.features);
        }
      }
    } catch (error: any) {
      console.error('Error loading features:', error);
      toast.error('Failed to load feature flags');
    } finally {
      setLoading(false);
    }
  };

  const saveFeatures = async () => {
    setSaving(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'featureFlags');
      await setDoc(settingsRef, {
        features,
        updatedAt: new Date().toISOString(),
      });
      
      toast.success('Feature flags saved successfully');
    } catch (error: any) {
      toast.error('Failed to save feature flags');
    } finally {
      setSaving(false);
    }
  };

  const toggleFeature = (id: string) => {
    setFeatures(prev =>
      prev.map(f => f.id === id ? { ...f, enabled: !f.enabled } : f)
    );
  };

  const updateRollout = (id: string, percentage: number) => {
    setFeatures(prev =>
      prev.map(f => f.id === id ? { ...f, rolloutPercentage: percentage } : f)
    );
  };

  const toggleABTest = (id: string) => {
    setFeatures(prev =>
      prev.map(f => {
        if (f.id === id) {
          const abTestEnabled = !f.abTestEnabled;
          return {
            ...f,
            abTestEnabled,
            abTestVariants: abTestEnabled && !f.abTestVariants
              ? [{ name: 'Control', percentage: 50 }, { name: 'Variant A', percentage: 50 }]
              : f.abTestVariants,
          };
        }
        return f;
      })
    );
  };

  const updateABVariant = (featureId: string, variantIndex: number, field: string, value: any) => {
    setFeatures(prev =>
      prev.map(f => {
        if (f.id === featureId && f.abTestVariants) {
          const newVariants = [...f.abTestVariants];
          newVariants[variantIndex] = { ...newVariants[variantIndex], [field]: value };
          return { ...f, abTestVariants: newVariants };
        }
        return f;
      })
    );
  };

  const addABVariant = (featureId: string) => {
    setFeatures(prev =>
      prev.map(f => {
        if (f.id === featureId) {
          const newVariants = [
            ...(f.abTestVariants || []),
            { name: `Variant ${String.fromCharCode(65 + (f.abTestVariants?.length || 0))}`, percentage: 0 },
          ];
          // Redistribute percentages
          const total = newVariants.reduce((sum, v) => sum + v.percentage, 0);
          if (total > 100) {
            newVariants.forEach(v => v.percentage = Math.floor(v.percentage * 100 / total));
          }
          return { ...f, abTestVariants: newVariants };
        }
        return f;
      })
    );
  };

  const removeABVariant = (featureId: string, variantIndex: number) => {
    setFeatures(prev =>
      prev.map(f => {
        if (f.id === featureId && f.abTestVariants) {
          const newVariants = f.abTestVariants.filter((_, i) => i !== variantIndex);
          return { ...f, abTestVariants: newVariants };
        }
        return f;
      })
    );
  };

  const categories = Array.from(new Set(features.map(f => f.category)));

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading feature flags...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <ToggleLeft className="h-10 w-10 text-blue-600" />
              App Feature Control
            </h1>
            <p className="text-gray-600 mt-2">Enable or disable app features with rollout control</p>
          </div>
          <Button onClick={saveFeatures} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Saving...' : 'Save All Changes'}
          </Button>
        </div>

        {categories.map(category => (
          <Card key={category} className="mb-6">
            <CardHeader>
              <CardTitle>{category}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {features
                .filter(f => f.category === category)
                .map((feature) => (
                  <div key={feature.id} className="p-4 border rounded-lg space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold">{feature.name}</h3>
                          {feature.enabled ? (
                            <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">Enabled</span>
                          ) : (
                            <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs">Disabled</span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500">{feature.description}</p>
                      </div>
                      <Switch
                        checked={feature.enabled}
                        onCheckedChange={() => toggleFeature(feature.id)}
                      />
                    </div>

                    {feature.enabled && (
                      <div className="space-y-3 pl-4 border-l-2 border-blue-200">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <Label>Rollout Percentage</Label>
                            <span className="text-sm font-semibold">{feature.rolloutPercentage}%</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={feature.rolloutPercentage}
                            onChange={(e) => updateRollout(feature.id, parseInt(e.target.value))}
                            className="w-full"
                          />
                          <div className="flex justify-between text-xs text-gray-500 mt-1">
                            <span>0%</span>
                            <span>50%</span>
                            <span>100%</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>A/B Testing</Label>
                            <p className="text-sm text-gray-500">Test different variants</p>
                          </div>
                          <Switch
                            checked={feature.abTestEnabled}
                            onCheckedChange={() => toggleABTest(feature.id)}
                          />
                        </div>

                        {feature.abTestEnabled && feature.abTestVariants && (
                          <div className="space-y-2">
                            <Label className="text-sm">A/B Test Variants</Label>
                            {feature.abTestVariants.map((variant, index) => (
                              <div key={index} className="flex gap-2 items-center">
                                <Input
                                  value={variant.name}
                                  onChange={(e) => updateABVariant(feature.id, index, 'name', e.target.value)}
                                  className="flex-1"
                                  placeholder="Variant name"
                                />
                                <Input
                                  type="number"
                                  value={variant.percentage}
                                  onChange={(e) => updateABVariant(feature.id, index, 'percentage', parseInt(e.target.value) || 0)}
                                  className="w-24"
                                  min="0"
                                  max="100"
                                />
                                <span className="text-sm text-gray-500">%</span>
                                {feature.abTestVariants && feature.abTestVariants.length > 1 && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => removeABVariant(feature.id, index)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            ))}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => addABVariant(feature.id)}
                            >
                              <Plus className="h-4 w-4 mr-1" />
                              Add Variant
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

