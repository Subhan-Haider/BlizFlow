'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { XCircle } from 'lucide-react';
import Link from 'next/link';

export default function CheckoutCancelPage() {
  const router = useRouter();

  useEffect(() => {
    // Clear any stored PayPal data
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('paypal_order_id');
      sessionStorage.removeItem('paypal_user_id');
      sessionStorage.removeItem('paypal_plan');
      sessionStorage.removeItem('paypal_billing');
      sessionStorage.removeItem('paypal_promo_code');
      sessionStorage.removeItem('paypal_addon_id');
      sessionStorage.removeItem('paypal_addon_name');
    }
  }, []);

  return (
    <div className="container mx-auto py-16 px-4 max-w-2xl">
      <Card className="border-red-200">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center">
              <XCircle className="h-8 w-8 text-red-600" />
            </div>
          </div>
          <CardTitle className="text-2xl">Payment Cancelled</CardTitle>
          <CardDescription className="text-base mt-2">
            Your payment was cancelled. No charges were made.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-muted-foreground">
            You can return to the subscription page to try again or choose a different payment method.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={() => router.push('/subscription')} className="w-full sm:w-auto">
              Return to Subscriptions
            </Button>
            <Button variant="outline" onClick={() => router.back()} className="w-full sm:w-auto">
              Go Back
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
