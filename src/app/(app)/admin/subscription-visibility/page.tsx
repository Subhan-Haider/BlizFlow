'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import subscriptionVisibilityService, { SubscriptionVisibilitySettings, AVAILABLE_FEATURES } from '@/services/subscriptionVisibilityService';
import { SubscriptionPlan } from '@/services/subscriptionService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Eye, EyeOff, Save, RefreshCw, Settings, DollarSign, Gift, Crown, Zap } from 'lucide-react';
import Link from 'next/link';

const PLAN_INFO: Record<SubscriptionPlan, { name: string; icon: any; color: string }> = {
  free: { name: 'Free', icon: Gift, color: 'text-green-600' },
  basic: { name: 'Basic', icon: DollarSign, color: 'text-blue-600' },
  standard: { name: 'Standard', icon: Zap, color: 'text-purple-600' },
  premium: { name: 'Premium', icon: Crown, color: 'text-yellow-600' },
};

export default function SubscriptionVisibilityPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<SubscriptionVisibilitySettings>({
    plans: {
      free: { enabled: false, features: [] },
      basic: { enabled: true, features: [] },
      standard: { enabled: true, features: [] },
      premium: { enabled: true, features: [] },
    },
  });
  const [expandedPlans, setExpandedPlans] = useState<Set<SubscriptionPlan>>(new Set());

  useEffect(() => {
    loadSettings();
  }, [user]);

  const loadSettings = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const loadedSettings = await subscriptionVisibilityService.getSettings();
      setSettings(loadedSettings);
    } catch (error) {
      console.error('Error loading subscription visibility settings:', error);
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
      const success = await subscriptionVisibilityService.updateSettings(settings);
      if (success) {
        toast.success('Subscription visibility settings saved successfully!');
      } else {
        toast.error('Failed to save settings');
      }
    } catch (error) {
      console.error('Error saving subscription visibility settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const togglePlanVisibility = (plan: SubscriptionPlan) => {
    setSettings(prev => ({
      ...prev,
      plans: {
        ...prev.plans,
        [plan]: {
          ...prev.plans[plan],
          enabled: !prev.plans[plan]?.enabled,
        },
      },
    }));
  };

  const toggleFeature = (plan: SubscriptionPlan, featureId: string) => {
    setSettings(prev => {
      const planSettings = prev.plans[plan] || { enabled: true, features: [] };
      const currentFeatures = planSettings.features || [];
      
      let newFeatures: string[];
      if (currentFeatures.includes(featureId)) {
        // Remove feature
        newFeatures = currentFeatures.filter(f => f !== featureId);
      } else {
        // Add feature
        newFeatures = [...currentFeatures, featureId];
      }
      
      return {
        ...prev,
        plans: {
          ...prev.plans,
          [plan]: {
            ...planSettings,
            features: newFeatures,
          },
        },
      };
    });
  };

  const toggleAllFeatures = (plan: SubscriptionPlan, selectAll: boolean) => {
    setSettings(prev => {
      const planSettings = prev.plans[plan] || { enabled: true, features: [] };
      
      return {
        ...prev,
        plans: {
          ...prev.plans,
          [plan]: {
            ...planSettings,
            features: selectAll ? AVAILABLE_FEATURES.map(f => f.id) : [],
          },
        },
      };
    });
  };

  const togglePlanExpanded = (plan: SubscriptionPlan) => {
    setExpandedPlans(prev => {
      const newSet = new Set(prev);
      if (newSet.has(plan)) {
        newSet.delete(plan);
      } else {
        newSet.add(plan);
      }
      return newSet;
    });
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
                <Settings className="h-8 w-8 text-blue-600" />
                Subscription Plan Visibility
              </h1>
              <p className="text-gray-600 mt-2">
                Control which subscription plans users can see and which features are displayed for each plan
              </p>
            </div>
            <Link href="/admin">
              <Button variant="outline">Back to Admin</Button>
            </Link>
          </div>
        </div>

        {/* Plan Visibility Controls */}
        <div className="space-y-4 mb-6">
          {(['free', 'basic', 'standard', 'premium'] as SubscriptionPlan[]).map((plan) => {
            const planInfo = PLAN_INFO[plan];
            const Icon = planInfo.icon;
            const planSettings = settings.plans[plan] || { enabled: false, features: [] };
            const isExpanded = expandedPlans.has(plan);
            const allFeaturesSelected = planSettings.features.length === AVAILABLE_FEATURES.length;
            const someFeaturesSelected = planSettings.features.length > 0 && planSettings.features.length < AVAILABLE_FEATURES.length;

            return (
              <Card key={plan} className="mb-4">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Icon className={`h-6 w-6 ${planInfo.color}`} />
                      <div>
                        <CardTitle className="text-xl">{planInfo.name} Plan</CardTitle>
                        <CardDescription>
                          {planSettings.enabled 
                            ? 'Visible to all users on pricing and subscription pages' 
                            : 'Hidden from all users'}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        {planSettings.enabled ? (
                          <Eye className="h-5 w-5 text-green-600" />
                        ) : (
                          <EyeOff className="h-5 w-5 text-gray-400" />
                        )}
                        <Switch
                          checked={planSettings.enabled}
                          onCheckedChange={() => togglePlanVisibility(plan)}
                        />
                      </div>
                    </div>
                  </div>
                </CardHeader>
                {planSettings.enabled && (
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b pb-3">
                        <div>
                          <Label className="text-base font-semibold">Plan Features</Label>
                          <p className="text-sm text-gray-600 mt-1">
                            Select which features are displayed for this plan. Leave empty to show all default features.
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleAllFeatures(plan, !allFeaturesSelected)}
                        >
                          {allFeaturesSelected ? 'Deselect All' : 'Select All'}
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {AVAILABLE_FEATURES.map((feature) => {
                          const isSelected = planSettings.features.includes(feature.id);
                          
                          return (
                            <div
                              key={feature.id}
                              className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                            >
                              <Checkbox
                                id={`${plan}-${feature.id}`}
                                checked={isSelected}
                                onCheckedChange={() => toggleFeature(plan, feature.id)}
                                className="mt-1"
                              />
                              <div className="flex-1">
                                <Label
                                  htmlFor={`${plan}-${feature.id}`}
                                  className="text-sm font-medium cursor-pointer"
                                >
                                  {feature.label}
                                </Label>
                                <p className="text-xs text-gray-500 mt-1">
                                  {feature.description}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-2 border-t">
                        <p className="text-sm text-gray-600">
                          <strong>{planSettings.features.length}</strong> of <strong>{AVAILABLE_FEATURES.length}</strong> features selected
                          {planSettings.features.length === 0 && (
                            <span className="text-blue-600 ml-2">(All default features will be shown)</span>
                          )}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>

        {/* Info Card */}
        <Card className="mb-6 bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <Settings className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="font-semibold text-blue-900 mb-2">How It Works</h3>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• <strong>Enable/Disable Plans:</strong> Toggle plan visibility to show or hide plans from users</li>
                  <li>• <strong>Feature Selection:</strong> Choose which features are displayed for each plan</li>
                  <li>• <strong>Empty Feature List:</strong> If no features are selected, all default features for that plan will be shown</li>
                  <li>• <strong>Real-time Updates:</strong> Changes take effect immediately after saving</li>
                </ul>
              </div>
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

