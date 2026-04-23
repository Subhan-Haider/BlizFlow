'use client';

import { useEffect, useState, useRef } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import subscriptionService, { Subscription, SubscriptionPlan } from '@/services/subscriptionService';

export function useSubscription() {
  const { user } = useUser();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  const [plan, setPlan] = useState<SubscriptionPlan>('free');
  const [loading, setLoading] = useState(true);
  
  // Track previous userId to detect actual changes
  const previousUserIdRef = useRef<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const currentUserId = user?.uid || null;
    const previousUserId = previousUserIdRef.current;
    
    // Only proceed if userId actually changed
    if (currentUserId === previousUserId) {
      return;
    }

    // Update ref immediately to prevent re-runs
    previousUserIdRef.current = currentUserId;

    // Clear any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (!currentUserId) {
      // User logged out
      setLoading(false);
      setSubscription(null);
      setHasActiveSubscription(false);
      setPlan('free');
      return;
    }

    // User logged in - fetch subscription
    let isMounted = true;

    const checkSubscription = async () => {
      if (!isMounted || previousUserIdRef.current !== currentUserId) return;
      
      try {
        const status = await subscriptionService.getSubscriptionStatus(currentUserId);
        if (isMounted && previousUserIdRef.current === currentUserId) {
          setSubscription(status.subscription);
          setHasActiveSubscription(status.hasSubscription);
          setPlan(status.plan);
          setLoading(false);
        }
      } catch (error) {
        console.error('Error checking subscription:', error);
        if (isMounted && previousUserIdRef.current === currentUserId) {
          setLoading(false);
        }
      }
    };

    // Initial check
    checkSubscription();
    
    // Re-check subscription every 30 seconds
    intervalRef.current = setInterval(() => {
      if (isMounted && previousUserIdRef.current === currentUserId) {
        checkSubscription();
      }
    }, 30000);
    
    return () => {
      isMounted = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [user?.uid]); // Depend on user.uid

  return {
    subscription,
    hasActiveSubscription,
    plan,
    loading,
  };
}
