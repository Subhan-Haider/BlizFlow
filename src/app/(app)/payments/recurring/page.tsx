'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import recurringBillingService, { RecurringBilling } from '@/services/recurringBillingService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Play, Pause, X, Calendar, DollarSign } from 'lucide-react';

export default function RecurringBillingPage() {
  const { user } = useUser();
  const [billings, setBillings] = useState<RecurringBilling[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadBillings();
    }
  }, [user]);

  const loadBillings = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const recurringBillings = await recurringBillingService.getRecurringBillings(user.uid);
      setBillings(recurringBillings);
    } catch (error) {
      console.error('Error loading recurring billings:', error);
      toast.error('Failed to load recurring billings');
    } finally {
      setLoading(false);
    }
  };

  const handlePause = async (billingId: string) => {
    if (!user) return;
    try {
      const result = await recurringBillingService.pauseRecurringBilling(user.uid, billingId);
      if (result.success) {
        toast.success('Recurring billing paused');
        loadBillings();
      } else {
        toast.error(result.error || 'Failed to pause billing');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to pause billing');
    }
  };

  const handleResume = async (billingId: string) => {
    if (!user) return;
    try {
      const result = await recurringBillingService.resumeRecurringBilling(user.uid, billingId);
      if (result.success) {
        toast.success('Recurring billing resumed');
        loadBillings();
      } else {
        toast.error(result.error || 'Failed to resume billing');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to resume billing');
    }
  };

  const handleCancel = async (billingId: string) => {
    if (!user) return;
    if (!confirm('Are you sure you want to cancel this recurring billing?')) return;

    try {
      const result = await recurringBillingService.cancelRecurringBilling(user.uid, billingId);
      if (result.success) {
        toast.success('Recurring billing cancelled');
        loadBillings();
      } else {
        toast.error(result.error || 'Failed to cancel billing');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to cancel billing');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-600 bg-green-100';
      case 'paused':
        return 'text-yellow-600 bg-yellow-100';
      case 'cancelled':
        return 'text-red-600 bg-red-100';
      case 'completed':
        return 'text-blue-600 bg-blue-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Recurring Billing</h1>
          <p className="text-gray-600 mt-1">Manage automatic recurring payments</p>
        </div>

        <div className="space-y-4">
          {billings.map((billing) => (
            <Card key={billing.id}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-2">
                      <DollarSign className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-semibold">${billing.amount.toFixed(2)} {billing.currency}</p>
                        <p className="text-sm text-gray-500">{billing.customerEmail}</p>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(billing.status)}`}>
                        {billing.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-4 mt-4 text-sm">
                      <div>
                        <p className="text-gray-500">Frequency</p>
                        <p className="font-semibold capitalize">{billing.frequency}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Next Billing</p>
                        <p className="font-semibold">
                          {billing.nextBillingDate?.toDate?.()?.toLocaleDateString() || 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500">Total Payments</p>
                        <p className="font-semibold">{billing.totalPayments}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {billing.status === 'active' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePause(billing.id!)}
                      >
                        <Pause className="h-4 w-4 mr-1" />
                        Pause
                      </Button>
                    )}
                    {billing.status === 'paused' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleResume(billing.id!)}
                      >
                        <Play className="h-4 w-4 mr-1" />
                        Resume
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCancel(billing.id!)}
                    >
                      <X className="h-4 w-4 mr-1" />
                      Cancel
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {billings.length === 0 && !loading && (
            <Card>
              <CardContent className="pt-6 text-center text-gray-500">
                <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p>No recurring billings set up yet</p>
                <p className="text-sm mt-2">Create a recurring billing when creating an invoice</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

