'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import subscriptionLimitsService, { SubscriptionLimits } from '@/services/subscriptionLimitsService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Users, Save, RefreshCw, Infinity } from 'lucide-react';

export default function SubscriptionLimitsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [limits, setLimits] = useState<SubscriptionLimits>({
    free: { invoiceLimit: 10, staffLimit: 1 },
    basic: { invoiceLimit: -1, staffLimit: 1 },
    standard: { invoiceLimit: -1, staffLimit: 2 },
    premium: { invoiceLimit: -1, staffLimit: 5 },
  });

  useEffect(() => {
    loadLimits();
  }, [user]);

  const loadLimits = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const loadedLimits = await subscriptionLimitsService.getLimits();
      setLimits(loadedLimits);
    } catch (error) {
      console.error('Error loading subscription limits:', error);
      toast.error('Failed to load limits');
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
      const success = await subscriptionLimitsService.updateLimits(limits);
      if (success) {
        toast.success('Subscription limits saved successfully!');
      } else {
        toast.error('Failed to save limits');
      }
    } catch (error) {
      console.error('Error saving subscription limits:', error);
      toast.error('Failed to save limits');
    } finally {
      setSaving(false);
    }
  };

  const updateStaffLimit = (plan: 'basic' | 'standard' | 'premium', value: string) => {
    const numValue = value === '' ? 0 : parseInt(value, 10);
    const limit = isNaN(numValue) ? 0 : numValue === -1 ? -1 : Math.max(0, numValue);
    
    setLimits(prev => ({
      ...prev,
      [plan]: {
        ...prev[plan],
        staffLimit: limit,
      },
    }));
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600">Loading subscription limits...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Subscription Limits</h1>
        <p className="text-muted-foreground">
          Configure staff member limits for each subscription plan
        </p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Staff Member Limits
          </CardTitle>
          <CardDescription>
            Set the maximum number of staff members allowed for each subscription plan. Use -1 for unlimited.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Basic Plan */}
          <div className="space-y-2 p-4 border rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <div>
                <Label className="text-base font-semibold">Basic Plan</Label>
                <p className="text-sm text-muted-foreground">Staff limit for Basic subscription</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="basic-staff">Staff Members</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="basic-staff"
                  type="number"
                  min="-1"
                  value={limits.basic.staffLimit === -1 ? '' : limits.basic.staffLimit}
                  onChange={(e) => {
                    if (e.target.value === '') {
                      setLimits(prev => ({
                        ...prev,
                        basic: { ...prev.basic, staffLimit: 0 },
                      }));
                    } else {
                      updateStaffLimit('basic', e.target.value);
                    }
                  }}
                  placeholder="Enter limit (-1 for unlimited)"
                  className="max-w-[200px]"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLimits(prev => ({
                    ...prev,
                    basic: { ...prev.basic, staffLimit: -1 },
                  }))}
                  className={limits.basic.staffLimit === -1 ? 'bg-blue-50 border-blue-500' : ''}
                >
                  <Infinity className="h-4 w-4 mr-1" />
                  Unlimited
                </Button>
                <span className="text-sm text-muted-foreground">
                  {limits.basic.staffLimit === -1 ? 'Unlimited staff members' : `${limits.basic.staffLimit} staff member${limits.basic.staffLimit !== 1 ? 's' : ''}`}
                </span>
              </div>
            </div>
          </div>

          {/* Standard Plan */}
          <div className="space-y-2 p-4 border rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <div>
                <Label className="text-base font-semibold">Standard Plan</Label>
                <p className="text-sm text-muted-foreground">Staff limit for Standard subscription</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="standard-staff">Staff Members</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="standard-staff"
                  type="number"
                  min="-1"
                  value={limits.standard.staffLimit === -1 ? '' : limits.standard.staffLimit}
                  onChange={(e) => {
                    if (e.target.value === '') {
                      setLimits(prev => ({
                        ...prev,
                        standard: { ...prev.standard, staffLimit: 0 },
                      }));
                    } else {
                      updateStaffLimit('standard', e.target.value);
                    }
                  }}
                  placeholder="Enter limit (-1 for unlimited)"
                  className="max-w-[200px]"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLimits(prev => ({
                    ...prev,
                    standard: { ...prev.standard, staffLimit: -1 },
                  }))}
                  className={limits.standard.staffLimit === -1 ? 'bg-blue-50 border-blue-500' : ''}
                >
                  <Infinity className="h-4 w-4 mr-1" />
                  Unlimited
                </Button>
                <span className="text-sm text-muted-foreground">
                  {limits.standard.staffLimit === -1 ? 'Unlimited staff members' : `${limits.standard.staffLimit} staff member${limits.standard.staffLimit !== 1 ? 's' : ''}`}
                </span>
              </div>
            </div>
          </div>

          {/* Premium Plan */}
          <div className="space-y-2 p-4 border rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <div>
                <Label className="text-base font-semibold">Premium Plan</Label>
                <p className="text-sm text-muted-foreground">Staff limit for Premium subscription</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="premium-staff">Staff Members</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="premium-staff"
                  type="number"
                  min="-1"
                  value={limits.premium.staffLimit === -1 ? '' : limits.premium.staffLimit}
                  onChange={(e) => {
                    if (e.target.value === '') {
                      setLimits(prev => ({
                        ...prev,
                        premium: { ...prev.premium, staffLimit: 0 },
                      }));
                    } else {
                      updateStaffLimit('premium', e.target.value);
                    }
                  }}
                  placeholder="Enter limit (-1 for unlimited)"
                  className="max-w-[200px]"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLimits(prev => ({
                    ...prev,
                    premium: { ...prev.premium, staffLimit: -1 },
                  }))}
                  className={limits.premium.staffLimit === -1 ? 'bg-blue-50 border-blue-500' : ''}
                >
                  <Infinity className="h-4 w-4 mr-1" />
                  Unlimited
                </Button>
                <span className="text-sm text-muted-foreground">
                  {limits.premium.staffLimit === -1 ? 'Unlimited staff members' : `${limits.premium.staffLimit} staff member${limits.premium.staffLimit !== 1 ? 's' : ''}`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t">
            <Button onClick={handleSave} disabled={saving} className="min-w-[120px]">
              {saving ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Limits
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

