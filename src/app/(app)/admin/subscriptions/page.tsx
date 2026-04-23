'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import subscriptionService, { SubscriptionPlan } from '@/services/subscriptionService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { DollarSign, ArrowLeft } from 'lucide-react';

export default function AdminSubscriptionsPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [monthlyPrice, setMonthlyPrice] = useState('');
  const [yearlyPrice, setYearlyPrice] = useState('');
  const [plans, setPlans] = useState<any[]>([]);

  useEffect(() => {
    checkSuperAdmin();
    loadPlans();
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

  const handleUpdatePrice = async () => {
    if (!selectedPlan) return;

    const monthly = parseFloat(monthlyPrice);
    const yearly = parseFloat(yearlyPrice);

    if (isNaN(monthly) || isNaN(yearly) || monthly < 0 || yearly < 0) {
      toast.error('Please enter valid prices');
      return;
    }

    setLoading(true);
    try {
      const result = await subscriptionService.updatePlanPricing(selectedPlan, monthly, yearly);
      if (result.success) {
        toast.success('Subscription prices updated successfully');
        // Reload plans to show updated prices
        await loadPlans();
        setSelectedPlan(null);
        setMonthlyPrice('');
        setYearlyPrice('');
      } else {
        toast.error(result.error || 'Failed to update prices');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update prices');
    } finally {
      setLoading(false);
    }
  };

  const loadPlans = async () => {
    try {
      const allPlans = await subscriptionService.getAllPlans();
      setPlans(allPlans.filter(p => p.id !== 'free'));
    } catch (error) {
      console.error('Error loading plans:', error);
    }
  };

  const handleSelectPlan = async (plan: SubscriptionPlan) => {
    try {
      const planDetails = await subscriptionService.getPlanDetails(plan);
      setSelectedPlan(plan);
      setMonthlyPrice(planDetails.monthlyPrice.toString());
      setYearlyPrice(planDetails.yearlyPrice.toString());
    } catch (error) {
      console.error('Error loading plan details:', error);
      toast.error('Failed to load plan details');
    }
  };

  const getPlanName = (planId: SubscriptionPlan) => {
    const plan = plans.find(p => p.id === planId);
    return plan?.name || planId;
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!isSuperAdmin) {
    return null;
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <Button variant="ghost" onClick={() => router.push('/admin')} className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Admin Panel
        </Button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <DollarSign className="h-8 w-8" />
            Manage Subscription Prices
          </h1>
          <p className="text-gray-600 mt-2">Change pricing for subscription plans</p>
        </div>

        {!selectedPlan ? (
          <div className="grid md:grid-cols-3 gap-4">
            {plans.map((plan) => (
              <Card
                key={plan.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => handleSelectPlan(plan.id)}
              >
                <CardHeader>
                  <CardTitle>{plan.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    ${plan.monthlyPrice}/mo
                  </div>
                  <div className="text-sm text-gray-500">
                    ${plan.yearlyPrice}/yr
                  </div>
                  <Button className="w-full mt-4" variant="outline">
                    Edit Prices
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Edit {getPlanName(selectedPlan)} Plan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Monthly Price (USD)</Label>
                <Input
                  type="number"
                  value={monthlyPrice}
                  onChange={(e) => setMonthlyPrice(e.target.value)}
                  placeholder="9.99"
                />
              </div>
              <div>
                <Label>Yearly Price (USD)</Label>
                <Input
                  type="number"
                  value={yearlyPrice}
                  onChange={(e) => setYearlyPrice(e.target.value)}
                  placeholder="99.99"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setSelectedPlan(null);
                    setMonthlyPrice('');
                    setYearlyPrice('');
                  }}
                >
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleUpdatePrice} disabled={loading}>
                  {loading ? 'Updating...' : 'Update Prices'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

