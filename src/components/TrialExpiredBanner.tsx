'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import subscriptionService from '@/services/subscriptionService';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, CreditCard, X } from 'lucide-react';

export function TrialExpiredBanner() {
  const { user } = useUser();
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [subscription, setSubscription] = useState<any>(null);

  useEffect(() => {
    const checkTrialStatus = async () => {
      if (!user) return;

      try {
        const sub = await subscriptionService.getUserSubscription(user.uid);
        setSubscription(sub);

        if (sub?.status === 'trial' && sub?.trialEndDate) {
          const trialEnd = sub.trialEndDate.toDate();
          const now = new Date();
          
          // Show banner if trial expired or expires within 1 day
          const daysUntilExpiry = (trialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
          
          if (daysUntilExpiry <= 0 || daysUntilExpiry <= 1) {
            setShow(true);
          }
        } else if (sub?.status === 'expired') {
          setShow(true);
        }
      } catch (error) {
        console.error('Error checking trial status:', error);
      }
    };

    checkTrialStatus();
    // Check every hour
    const interval = setInterval(checkTrialStatus, 60 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, [user]);

  const handlePayNow = () => {
    if (subscription) {
      router.push(`/checkout?plan=${subscription.plan}&billing=${subscription.billing}`);
    } else {
      router.push('/subscription');
    }
  };

  if (!show || !subscription) return null;

  const trialEnd = subscription.trialEndDate?.toDate();
  const now = new Date();
  const isExpired = trialEnd && trialEnd <= now;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-orange-50 border-b border-orange-200 shadow-md">
      <Card className="border-0 shadow-none bg-transparent">
        <CardContent className="py-4 px-6">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="flex items-center gap-4 flex-1">
              <AlertCircle className="h-6 w-6 text-orange-600 flex-shrink-0" />
              <div className="flex-1">
                <p className="font-semibold text-orange-900">
                  {isExpired ? 'Trial Expired - Payment Required' : 'Trial Ending Soon'}
                </p>
                <p className="text-sm text-orange-700 mt-1">
                  {isExpired 
                    ? 'Your 7-day free trial has ended. Please complete payment to continue using the service.'
                    : `Your trial ends ${trialEnd ? new Date(trialEnd).toLocaleDateString() : 'soon'}. Complete payment to continue.`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={handlePayNow} size="sm" className="bg-orange-600 hover:bg-orange-700">
                <CreditCard className="h-4 w-4 mr-2" />
                Pay Now
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShow(false)}
                className="text-orange-700 hover:text-orange-900"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

