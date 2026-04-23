'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import subscriptionService, { SubscriptionPlan } from '@/services/subscriptionService';
import featureManagementService, { Feature } from '@/services/featureManagementService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { ArrowLeft, Lock, Unlock, Plus, Trash2, Save, Settings, CheckCircle2, XCircle } from 'lucide-react';

export default function SubscriptionFeaturesPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>('basic');
  const [planFeatures, setPlanFeatures] = useState<Feature[]>([]);
  const [allFeatures, setAllFeatures] = useState<Feature[]>([]);
  const [showAddFeature, setShowAddFeature] = useState(false);
  const [newFeature, setNewFeature] = useState({
    id: '',
    name: '',
    description: '',
    category: 'Core',
    locked: false,
    enabled: false,
  });
  const [plans, setPlans] = useState<any[]>([]);

  useEffect(() => {
    checkSuperAdmin();
  }, [user]);

  useEffect(() => {
    if (isSuperAdmin) {
      loadFeatures();
    }
  }, [isSuperAdmin, selectedPlan]);

  useEffect(() => {
    const loadPlans = async () => {
      try {
        const allPlans = await subscriptionService.getAllPlans();
        setPlans(allPlans.filter(p => p.id !== 'free'));
      } catch (error) {
        console.error('Error loading plans:', error);
        // Fallback to default plans
        const { SUBSCRIPTION_PLANS } = await import('@/services/subscriptionService');
        setPlans(Object.values(SUBSCRIPTION_PLANS).filter(p => p.id !== 'free'));
      }
    };
    if (isSuperAdmin) {
      loadPlans();
    }
  }, [isSuperAdmin]);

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
    setLoading(true);
    try {
      const features = await featureManagementService.getPlanFeatures(selectedPlan);
      const all = featureManagementService.getAllAvailableFeatures();
      
      // Remove duplicates by filtering features that already exist in planFeatures
      // Only show unique features based on ID
      const uniqueFeatures = features.filter((feature, index, self) => 
        index === self.findIndex(f => f.id === feature.id)
      );
      
      setPlanFeatures(uniqueFeatures);
      setAllFeatures(all);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load features');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFeature = async (featureId: string, enabled: boolean) => {
    if (!user) return;

    setSaving(true);
    try {
      const result = await featureManagementService.toggleFeature(
        selectedPlan,
        featureId,
        enabled,
        user.uid
      );

      if (result.success) {
        toast.success(`Feature ${enabled ? 'enabled' : 'disabled'} successfully`);
        await loadFeatures();
      } else {
        toast.error(result.error || 'Failed to update feature');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update feature');
    } finally {
      setSaving(false);
    }
  };

  const handleLockFeature = async (featureId: string, locked: boolean) => {
    if (!user) return;

    setSaving(true);
    try {
      const result = await featureManagementService.lockFeature(
        selectedPlan,
        featureId,
        locked,
        user.uid
      );

      if (result.success) {
        toast.success(`Feature ${locked ? 'locked' : 'unlocked'} successfully`);
        await loadFeatures();
      } else {
        toast.error(result.error || 'Failed to update feature');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update feature');
    } finally {
      setSaving(false);
    }
  };

  const handleAddFeature = async () => {
    if (!user || !newFeature.id || !newFeature.name) {
      toast.error('Please fill in feature ID and name');
      return;
    }

    setSaving(true);
    try {
      const feature: Feature = {
        id: newFeature.id.toLowerCase().replace(/\s+/g, '_'),
        name: newFeature.name,
        description: newFeature.description,
        category: newFeature.category,
        locked: newFeature.locked,
        enabled: newFeature.enabled,
      };

      const result = await featureManagementService.addFeatureToPlan(
        selectedPlan,
        feature,
        user.uid
      );

      if (result.success) {
        toast.success('Feature added successfully');
        setShowAddFeature(false);
        setNewFeature({
          id: '',
          name: '',
          description: '',
          category: 'Core',
          locked: false,
          enabled: false,
        });
        await loadFeatures();
      } else {
        toast.error(result.error || 'Failed to add feature');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to add feature');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveFeature = async (featureId: string) => {
    if (!user) return;

    if (!confirm('Are you sure you want to remove this feature from the plan?')) {
      return;
    }

    setSaving(true);
    try {
      const result = await featureManagementService.removeFeatureFromPlan(
        selectedPlan,
        featureId,
        user.uid
      );

      if (result.success) {
        toast.success('Feature removed successfully');
        await loadFeatures();
      } else {
        toast.error(result.error || 'Failed to remove feature');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove feature');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAll = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const result = await featureManagementService.updatePlanFeatures(
        selectedPlan,
        planFeatures,
        user.uid
      );

      if (result.success) {
        toast.success('Features saved successfully!');
      } else {
        toast.error(result.error || 'Failed to save features');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save features');
    } finally {
      setSaving(false);
    }
  };

  const categories = Array.from(new Set(allFeatures.map(f => f.category)));

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!isSuperAdmin) {
    return null;
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <Button variant="ghost" onClick={() => router.push('/admin')} className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Admin Panel
        </Button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Settings className="h-8 w-8" />
            Manage Subscription Features
          </h1>
          <p className="text-gray-600 mt-2">Control which features are available for each subscription plan</p>
        </div>

        {/* Plan Selector */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Select Plan</CardTitle>
            <CardDescription>Choose a plan to manage its features</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {plans.map((plan) => (
                <Button
                  key={plan.id}
                  variant={selectedPlan === plan.id ? 'default' : 'outline'}
                  onClick={() => setSelectedPlan(plan.id)}
                  className="h-auto py-4"
                >
                  <div className="text-left w-full">
                    <div className="font-semibold text-lg">{plan.name}</div>
                    <div className="text-sm opacity-75">
                      ${plan.monthlyPrice}/mo
                    </div>
                  </div>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Features by Category */}
        <div className="space-y-6">
          {categories.map((category) => {
            // Filter by category and remove duplicates by ID
            const categoryFeatures = planFeatures
              .filter((f, index, self) => 
                f.category === category && 
                index === self.findIndex(feature => feature.id === f.id)
              );
            if (categoryFeatures.length === 0) return null;

            return (
              <Card key={category}>
                <CardHeader>
                  <CardTitle>{category}</CardTitle>
                  <CardDescription>
                    {categoryFeatures.length} feature{categoryFeatures.length !== 1 ? 's' : ''} in this category
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {categoryFeatures.map((feature) => (
                      <div
                        key={feature.id}
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <h3 className="font-semibold">{feature.name}</h3>
                            {feature.enabled ? (
                              <span className="px-2 py-1 rounded text-xs font-semibold bg-green-100 text-green-800 flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                Enabled
                              </span>
                            ) : (
                              <span className="px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-800 flex items-center gap-1">
                                <XCircle className="h-3 w-3" />
                                Disabled
                              </span>
                            )}
                            {feature.locked && (
                              <span className="px-2 py-1 rounded text-xs font-semibold bg-orange-100 text-orange-800 flex items-center gap-1">
                                <Lock className="h-3 w-3" />
                                Locked
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600">{feature.description}</p>
                          <p className="text-xs text-gray-400 mt-1">ID: {feature.id}</p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <Label className="text-sm">Enable</Label>
                            <Switch
                              checked={feature.enabled}
                              onCheckedChange={(checked) => handleToggleFeature(feature.id, checked)}
                              disabled={saving || feature.locked}
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <Label className="text-sm">Lock</Label>
                            <Button
                              variant={feature.locked ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => handleLockFeature(feature.id, !feature.locked)}
                              disabled={saving}
                            >
                              {feature.locked ? (
                                <>
                                  <Lock className="h-4 w-4 mr-1" />
                                  Locked
                                </>
                              ) : (
                                <>
                                  <Unlock className="h-4 w-4 mr-1" />
                                  Unlock
                                </>
                              )}
                            </Button>
                          </div>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleRemoveFeature(feature.id)}
                            disabled={saving}
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Remove
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Add Feature */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Add New Feature</span>
              <Button
                variant="outline"
                onClick={() => setShowAddFeature(!showAddFeature)}
              >
                <Plus className="h-4 w-4 mr-2" />
                {showAddFeature ? 'Cancel' : 'Add Feature'}
              </Button>
            </CardTitle>
          </CardHeader>
          {showAddFeature && (
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Feature ID *</Label>
                  <Input
                    value={newFeature.id}
                    onChange={(e) => setNewFeature({ ...newFeature, id: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
                    placeholder="new_feature"
                  />
                </div>
                <div>
                  <Label>Category</Label>
                  <select
                    value={newFeature.category}
                    onChange={(e) => setNewFeature({ ...newFeature, category: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <Label>Feature Name *</Label>
                <Input
                  value={newFeature.name}
                  onChange={(e) => setNewFeature({ ...newFeature, name: e.target.value })}
                  placeholder="New Feature Name"
                />
              </div>
              <div>
                <Label>Description</Label>
                <Input
                  value={newFeature.description}
                  onChange={(e) => setNewFeature({ ...newFeature, description: e.target.value })}
                  placeholder="Feature description"
                />
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Label>Enabled</Label>
                  <Switch
                    checked={newFeature.enabled}
                    onCheckedChange={(checked) => setNewFeature({ ...newFeature, enabled: checked })}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Label>Locked</Label>
                  <Switch
                    checked={newFeature.locked}
                    onCheckedChange={(checked) => setNewFeature({ ...newFeature, locked: checked })}
                  />
                </div>
              </div>
              <Button onClick={handleAddFeature} disabled={saving}>
                {saving ? 'Adding...' : 'Add Feature'}
              </Button>
            </CardContent>
          )}
        </Card>

        {/* Save Button */}
        <div className="mt-6 flex justify-end">
          <Button onClick={handleSaveAll} disabled={saving} size="lg">
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Saving...' : 'Save All Changes'}
          </Button>
        </div>
      </div>
    </div>
  );
}

