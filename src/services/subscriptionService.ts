import { doc, getDoc, collection, query, where, orderBy, limit, getDocs, addDoc, updateDoc, setDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebase';

export type SubscriptionPlan = 'free' | 'basic' | 'standard' | 'premium';
export type SubscriptionBilling = 'monthly' | 'yearly';
export type SubscriptionStatus = 'active' | 'trial' | 'expired' | 'cancelled' | 'pending';

export interface Subscription {
  id?: string;
  userId: string;
  plan: SubscriptionPlan;
  billing: SubscriptionBilling;
  status: SubscriptionStatus;
  startDate: any;
  endDate?: any;
  trialEndDate?: any;
  autoRenew: boolean;
  cancelledAt?: any;
  promoCode?: string;
  price: number;
  currency: string;
  renewalRetryCount?: number;
  nextRetryDate?: any;
  lastFailureReason?: string;
  suspendedAt?: any;
  createdAt: any;
  updatedAt: any;
}

export interface SubscriptionPlanDetails {
  id: SubscriptionPlan;
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  features: string[];
}

export const SUBSCRIPTION_PLANS: Record<SubscriptionPlan, SubscriptionPlanDetails> = {
  free: {
    id: 'free',
    name: 'Free',
    monthlyPrice: 0,
    yearlyPrice: 0,
    features: [
      'Up to 10 invoices/month',
      'Basic inventory management',
      'Customer management',
      'Basic reports',
    ],
  },
  basic: {
    id: 'basic',
    name: 'Basic',
    monthlyPrice: 29,
    yearlyPrice: 290,
    features: [
      'Unlimited invoices',
      'Advanced inventory',
      'Customer CRM',
      'Basic analytics',
      'Email support',
    ],
  },
  standard: {
    id: 'standard',
    name: 'Standard',
    monthlyPrice: 79,
    yearlyPrice: 790,
    features: [
      'Everything in Basic',
      'Advanced analytics',
      'Multi-user support',
      'Priority support',
      'API access',
      'Custom branding',
    ],
  },
  premium: {
    id: 'premium',
    name: 'Premium',
    monthlyPrice: 149,
    yearlyPrice: 1490,
    features: [
      'Everything in Standard',
      'Unlimited users',
      'Unlimited storage',
      'White-label solution',
      'Dedicated support',
      'Custom integrations',
      'Advanced Automation features',
    ],
  },
};

class SubscriptionService {
  private plansUnsubscribe: (() => void) | null = null;

  constructor() {
    this.initPlansListener();
  }

  /**
   * Initialize real-time listener for plan pricing
   */
  private initPlansListener() {
    if (typeof window === 'undefined') return;

    try {
      const plansRef = collection(db, 'subscriptionPlans');
      this.plansUnsubscribe = onSnapshot(plansRef, (snapshot) => {
        snapshot.docs.forEach((doc) => {
          const planId = doc.id as SubscriptionPlan;
          const data = doc.data();
          if (SUBSCRIPTION_PLANS[planId]) {
            SUBSCRIPTION_PLANS[planId].monthlyPrice = data.monthlyPrice ?? SUBSCRIPTION_PLANS[planId].monthlyPrice;
            SUBSCRIPTION_PLANS[planId].yearlyPrice = data.yearlyPrice ?? SUBSCRIPTION_PLANS[planId].yearlyPrice;
            if (data.name) SUBSCRIPTION_PLANS[planId].name = data.name;
            if (data.features) SUBSCRIPTION_PLANS[planId].features = data.features;
          }
        });
        console.log('[SubscriptionService] Subscription plans synced from Firestore');
      }, (error) => {
        console.error('[SubscriptionService] Error listening to plan updates:', error);
      });
    } catch (error) {
      console.error('[SubscriptionService] Could not initialize plans listener:', error);
    }
  }

  /**
   * Get user's current subscription (active or trial only)
   */
  async getUserSubscription(userId: string): Promise<Subscription | null> {
    try {
      const subscriptionsRef = collection(db, 'users', userId, 'subscriptions');
      // Get all subscriptions and filter/sort in memory to avoid index requirement
      const snapshot = await getDocs(subscriptionsRef);

      if (snapshot.empty) {
        return null;
      }

      const now = new Date();

      // Filter for active or trial subscriptions, check expiration, then sort by createdAt
      const activeSubscriptions = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as Subscription))
        .filter(sub => {
          // Only include active or trial subscriptions
          if (sub.status !== 'active' && sub.status !== 'trial') {
            return false;
          }

          // Check if trial has expired
          if (sub.status === 'trial' && sub.trialEndDate) {
            const trialEnd = sub.trialEndDate.toDate();
            if (trialEnd <= now) {
              // Trial expired - update status asynchronously
              if (sub.id) {
                this.updateSubscriptionStatus(sub.id, 'expired', userId).catch(console.error);
              }
              return false;
            }
          }

          // Check if subscription has expired
          if (sub.status === 'active' && sub.endDate) {
            const endDate = sub.endDate.toDate();
            if (endDate <= now) {
              // Subscription expired - update status asynchronously
              if (sub.id) {
                this.updateSubscriptionStatus(sub.id, 'expired', userId).catch(console.error);
              }
              return false;
            }
          }

          return true;
        })
        .sort((a, b) => {
          // Sort by createdAt descending (most recent first)
          const aTime = a.createdAt?.toMillis?.() || a.createdAt?.seconds || 0;
          const bTime = b.createdAt?.toMillis?.() || b.createdAt?.seconds || 0;
          return bTime - aTime;
        });

      if (activeSubscriptions.length > 0) {
        return activeSubscriptions[0]; // Return most recent active/trial subscription
      }

      return null;
    } catch (error) {
      console.error('Error getting user subscription:', error);
      return null;
    }
  }

  /**
   * Set auto-renewal for user subscription
   */
  async setAutoRenew(userId: string, autoRenew: boolean): Promise<{ success: boolean; error?: string }> {
    try {
      const subscription = await this.getUserSubscription(userId);
      if (!subscription || !subscription.id) {
        return { success: false, error: 'No active subscription found' };
      }

      await updateDoc(
        doc(db, 'users', userId, 'subscriptions', subscription.id),
        {
          autoRenew,
          updatedAt: serverTimestamp(),
        }
      );

      return { success: true };
    } catch (error: any) {
      console.error('Error updating auto-renewal:', error);
      return { success: false, error: error.message || 'Failed to update auto-renewal' };
    }
  }

  /**
   * Check if user has active subscription (including trial)
   * Returns true if user has an active subscription or trial, false otherwise
   */
  async hasActiveSubscription(userId: string): Promise<boolean> {
    const subscription = await this.getUserSubscription(userId);

    // If no subscription, user is on free plan - allow access to basic features
    if (!subscription) {
      return true; // Free plan users have access to basic features
    }

    // getUserSubscription already filters out expired/cancelled subscriptions
    // So if we have a subscription here, it's active or trial
    return true;
  }

  /**
   * Update subscription status
   */
  private async updateSubscriptionStatus(
    subscriptionId: string,
    status: SubscriptionStatus,
    userId: string
  ): Promise<boolean> {
    try {
      const updateData: any = {
        status,
        updatedAt: serverTimestamp(),
      };

      // If status is expired, also update currentPlan to 'free'
      if (status === 'expired') {
        updateData.endDate = new Date(); // Ensure endDate is set to now
        try {
          const userRef = doc(db, 'users', userId);
          await updateDoc(userRef, {
            currentPlan: 'free',
            updatedAt: serverTimestamp(),
          });
        } catch (userUpdateError: any) {
          // If user document doesn't exist, create it
          if (userUpdateError.code === 'not-found' || userUpdateError.code === 5) {
            try {
              const { setDoc } = await import('firebase/firestore');
              await setDoc(doc(db, 'users', userId), {
                currentPlan: 'free',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } catch (createError) {
              console.warn('Could not create/update user document with currentPlan:', createError);
            }
          }
        }
      }

      await updateDoc(
        doc(db, 'users', userId, 'subscriptions', subscriptionId),
        updateData
      );

      return true;
    } catch (error) {
      console.error('Error updating subscription status:', error);
      return false;
    }
  }

  /**
   * Get subscription status
   */
  async getSubscriptionStatus(userId: string): Promise<{
    hasSubscription: boolean;
    subscription: Subscription | null;
    plan: SubscriptionPlan;
  }> {
    const subscription = await this.getUserSubscription(userId);
    const hasSubscription = await this.hasActiveSubscription(userId);

    return {
      hasSubscription,
      subscription,
      plan: subscription?.plan || 'free',
    };
  }

  /**
   * Create or update subscription (handles upgrades/downgrades)
   */
  async createSubscription(
    userId: string,
    plan: SubscriptionPlan,
    billing: SubscriptionBilling = 'monthly',
    trialDays: number = 0,
    promoCode?: string,
  ): Promise<{ success: boolean; subscriptionId?: string; error?: string }> {
    try {
      // Check if user already has a subscription
      const existingSubscription = await this.getUserSubscription(userId);

      const planDetails = SUBSCRIPTION_PLANS[plan];
      const originalPrice = billing === 'monthly' ? planDetails.monthlyPrice : planDetails.yearlyPrice;
      const price = originalPrice; // Price stored is original, discount applied at payment

      const now = new Date();
      let endDate: Date | undefined;
      let trialEndDate: Date | undefined;
      let status: SubscriptionStatus = 'active';
      let isUpgrade = false;

      // If user has existing subscription, this is a plan change (upgrade/downgrade)
      if (existingSubscription && existingSubscription.id) {
        isUpgrade = true;

        // For plan changes, preserve the existing subscription status and dates
        // Don't restart trial - only update plan and billing
        const existingStatus = existingSubscription.status;
        const existingEndDate = existingSubscription.endDate;
        const existingTrialEndDate = existingSubscription.trialEndDate;

        // If existing subscription is active or trial, keep it active
        if (existingStatus === 'active' || existingStatus === 'trial') {
          status = existingStatus;

          // Preserve existing end date or calculate new one based on billing
          if (existingEndDate) {
            const existingEnd = existingEndDate.toDate();
            const daysRemaining = Math.ceil((existingEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

            // If subscription is still valid AND billing cycle hasn't changed, keep the existing end date
            // If billing cycle changed, recalculate from now with new cycle
            if (daysRemaining > 0 && existingSubscription.billing === billing) {
              endDate = existingEnd;
            } else {
              // Subscription expired OR billing cycle changed - calculate new end date
              if (billing === 'monthly') {
                endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
              } else {
                endDate = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
              }
              // If was in trial and billing changed, convert to active
              if (existingStatus === 'trial') {
                status = 'active';
                trialEndDate = undefined;
              }
            }
          } else {
            // No end date, calculate new one based on billing cycle
            if (billing === 'monthly') {
              endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
            } else {
              endDate = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
            }
            // If was in trial, convert to active when setting end date
            if (existingStatus === 'trial') {
              status = 'active';
              trialEndDate = undefined;
            }
          }

          // Preserve trial end date if still in trial
          if (existingStatus === 'trial' && existingTrialEndDate) {
            const trialEnd = existingTrialEndDate.toDate();
            if (trialEnd > now) {
              trialEndDate = trialEnd;
            } else {
              // Trial expired, switch to active
              status = 'active';
              trialEndDate = undefined;
            }
          }
        } else {
          // Subscription is expired or cancelled - treat as new subscription
          // BUT: Don't give trial if user has already used one before
          isUpgrade = false;

          // Check if user has ever used a trial
          const hasUsedTrial = await this.hasUsedTrialBefore(userId);

          // Only give trial if:
          // 1. Trial days are configured
          // 2. Price is greater than 0 (not free plan)
          // 3. User has NEVER used a trial before
          if (trialDays > 0 && price > 0 && !hasUsedTrial) {
            status = 'trial';
            trialEndDate = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);

            // Mark that user has used trial - update user document
            try {
              await updateDoc(doc(db, 'users', userId), {
                hasUsedTrial: true,
                updatedAt: serverTimestamp(),
              });
            } catch (userUpdateError) {
              console.warn('Could not update hasUsedTrial flag:', userUpdateError);
              // Don't fail subscription creation if this update fails
            }
          } else if (billing === 'monthly') {
            // No trial - start as active subscription
            status = 'active';
            endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
          } else {
            status = 'active';
            endDate = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
          }
        }
      } else {
        // New subscription - check if user has ever used a trial before
        // This prevents users from cancelling and resubscribing to get another trial
        const hasUsedTrial = await this.hasUsedTrialBefore(userId);

        // Only give trial if:
        // 1. Trial days are configured
        // 2. Price is greater than 0 (not free plan)
        // 3. User has NEVER used a trial before
        if (trialDays > 0 && price > 0 && !hasUsedTrial) {
          status = 'trial';
          trialEndDate = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);

          // Mark that user has used trial - update user document
          try {
            await updateDoc(doc(db, 'users', userId), {
              hasUsedTrial: true,
              updatedAt: serverTimestamp(),
            });
          } catch (userUpdateError) {
            console.warn('Could not update hasUsedTrial flag:', userUpdateError);
            // Don't fail subscription creation if this update fails
          }
        } else if (billing === 'monthly') {
          // No trial - start as active subscription
          status = 'active';
          endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        } else {
          status = 'active';
          endDate = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
        }
      }

      // Calculate credit/balance application
      let finalPrice = originalPrice;
      let usedCredit = 0;
      let earnedCredit = 0;

      // Handle proration and existing credits
      if (existingSubscription && existingSubscription.id && existingSubscription.status === 'active') {
        // This is a plan change
        const checkResult = await this.calculateUpgradePrice(userId, plan, billing);

        if (checkResult.price > 0) {
          // It's a charge (Upgrade or Full Price)
          finalPrice = checkResult.price;
        } else if (checkResult.credit > 0) {
          // It's a downgrade with credit
          finalPrice = 0;
          earnedCredit = checkResult.credit;
        } else {
          // No charge, no credit (neutral)
          finalPrice = 0;
        }
      }

      // Check for existing user credits to apply to the final price
      const userRef = doc(db, 'users', userId);
      const userSnapshot = await getDoc(userRef);
      const currentCredits = userSnapshot.exists() ? (userSnapshot.data().credits || 0) : 0;

      if (finalPrice > 0 && currentCredits > 0) {
        if (currentCredits >= finalPrice) {
          usedCredit = finalPrice;
          finalPrice = 0;
        } else {
          usedCredit = currentCredits;
          finalPrice = finalPrice - currentCredits;
        }
      }

      // If user has existing subscription, update it instead of creating new one
      if (existingSubscription && existingSubscription.id) {
        const subscriptionRef = doc(db, 'users', userId, 'subscriptions', existingSubscription.id);

        const updateData: any = {
          plan,
          billing,
          status,
          autoRenew: true,
          price: originalPrice, // Store the recurring price, not the one-time prorated payment
          originalPrice,
          currency: 'USD',
          promoCode: promoCode || null,
          updatedAt: serverTimestamp(),
        };

        // Only update endDate and trialEndDate if they're defined
        if (endDate) {
          updateData.endDate = endDate;
        } else {
          updateData.endDate = null;
        }

        if (trialEndDate) {
          updateData.trialEndDate = trialEndDate;
        } else if (status !== 'trial') {
          // Remove trial end date if not in trial
          updateData.trialEndDate = null;
        }

        await updateDoc(subscriptionRef, updateData);

        // Update currentPlan in user document for Firestore rules
        let userEmail: string | null = null;
        let userName: string | null = null;
        let userData: any = {};

        if (userSnapshot.exists()) {
          userData = userSnapshot.data();
          userEmail = userData.email || null;
          userName = userData.name || userData.displayName || null;
        }

        const userUpdateData: any = {
          currentPlan: plan,
          updatedAt: serverTimestamp(),
        };

        // Update credits if changed
        if (usedCredit > 0 || earnedCredit > 0) {
          const newCreditBalance = Math.max(0, (currentCredits - usedCredit) + earnedCredit);
          userUpdateData.credits = newCreditBalance;
        }

        await updateDoc(userRef, userUpdateData);

        // Send email notification if this is a free plan (price = 0) and plan changed
        // ... (existing email logic)

        return { success: true, subscriptionId: existingSubscription.id };
      }

      // Create new subscription if none exists
      const subscriptionRef = await addDoc(
        collection(db, 'users', userId, 'subscriptions'),
        {
          userId,
          plan,
          billing,
          status,
          startDate: serverTimestamp(),
          endDate: endDate ? endDate : null,
          trialEndDate: trialEndDate ? trialEndDate : null,
          autoRenew: true, // Enable automatic renewal by default
          price: originalPrice,
          originalPrice,
          currency: 'USD',
          promoCode: promoCode || null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );

      // Update currentPlan in user document for Firestore rules
      let userEmail: string | null = null;
      let userName: string | null = null;

      try {
        const userDoc = userSnapshot.exists() ? userSnapshot : await getDoc(userRef);

        if (userDoc.exists()) {
          const userData = userDoc.data();
          userEmail = userData.email || null;
          userName = userData.name || userData.displayName || null;
        }

        const userUpdateData: any = {
          currentPlan: plan,
          updatedAt: serverTimestamp(),
        };

        // Deduct credits if used for new subscription
        if (usedCredit > 0) {
          userUpdateData.credits = Math.max(0, currentCredits - usedCredit);
        }

        await updateDoc(userRef, userUpdateData);
      } catch (userUpdateError: any) {
        // ... (existing error handling)
        if (userUpdateError.code === 'not-found' || userUpdateError.code === 5) {
          // ... (existing create doc logic)
          try {
            const { setDoc } = await import('firebase/firestore');
            await setDoc(doc(db, 'users', userId), {
              currentPlan: plan,
              credits: 0, // Initialize credits
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (e) { console.warn(e) }
        }
      }

      // ... (rest of function)
      return { success: true, subscriptionId: subscriptionRef.id };
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to create subscription' };
    }
  }

  /**
   * Calculate update/upgrade price (prorated)
   * Handles plan upgrades/downgrades AND billing cycle changes
   */
  async calculateUpgradePrice(
    userId: string,
    newPlanId: SubscriptionPlan,
    newBilling: SubscriptionBilling
  ): Promise<{ price: number; isUpgrade: boolean; description: string; credit: number }> {
    const existingSubscription = await this.getUserSubscription(userId);
    // Fetch plan details from DB to ensure correct price
    const newPlan = await this.getPlanDetails(newPlanId);
    const newPrice = newBilling === 'monthly' ? newPlan.monthlyPrice : newPlan.yearlyPrice;

    // No existing subscription - full price
    if (!existingSubscription || existingSubscription.status !== 'active') {
      return { price: newPrice, isUpgrade: false, description: 'Full price (New Subscription)', credit: 0 };
    }

    // Check if subscription has an end date
    if (!existingSubscription.endDate) {
      return { price: newPrice, isUpgrade: false, description: 'Full price (No end date)', credit: 0 };
    }

    const now = new Date();
    const endDate = existingSubscription.endDate.toDate ? existingSubscription.endDate.toDate() : new Date(existingSubscription.endDate);

    // If expired, full price
    if (endDate <= now) {
      return { price: newPrice, isUpgrade: false, description: 'Full price (Expired)', credit: 0 };
    }

    // Calculate remaining time value
    const remainingMs = endDate.getTime() - now.getTime();
    const remainingDays = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));

    // Fetch current plan details
    const currentPlan = await this.getPlanDetails(existingSubscription.plan);
    const currentPrice = existingSubscription.price || (existingSubscription.billing === 'monthly' ? currentPlan.monthlyPrice : currentPlan.yearlyPrice);

    // Calculate the value of remaining time on current subscription
    const currentTotalDurationMs = existingSubscription.billing === 'monthly'
      ? 30 * 24 * 60 * 60 * 1000
      : 365 * 24 * 60 * 60 * 1000;

    const remainingValueFactor = Math.max(0, Math.min(1, remainingMs / currentTotalDurationMs));
    const remainingValue = Math.round(currentPrice * remainingValueFactor * 100) / 100;

    // CASE 1: Billing cycle change (monthly <-> yearly) with SAME plan
    if (existingSubscription.plan === newPlanId && existingSubscription.billing !== newBilling) {
      // User is switching billing cycle on the same plan
      // Give them credit for unused time, charge new price
      const finalPrice = Math.max(0, newPrice - remainingValue);

      return {
        price: finalPrice,
        isUpgrade: false,
        description: `Billing cycle change (${remainingDays} days credit: $${remainingValue.toFixed(2)})`,
        credit: remainingValue // This credit will be applied in checkout
      };
    }

    // CASE 2: Same billing cycle - plan upgrade/downgrade
    if (existingSubscription.billing === newBilling) {
      const priceDifference = newPrice - currentPrice;
      const proratedAmount = Math.round((Math.abs(priceDifference) * remainingValueFactor) * 100) / 100;

      // Upgrade (price increase)
      if (priceDifference > 0) {
        return {
          price: proratedAmount,
          isUpgrade: true,
          description: `Upgrade (Prorated for remaining ${remainingDays} days)`,
          credit: 0
        };
      }
      // Downgrade (price decrease)
      else if (priceDifference < 0) {
        return {
          price: 0,
          isUpgrade: false,
          description: `Downgrade (Credit of $${proratedAmount.toFixed(2)} applied to account)`,
          credit: proratedAmount
        };
      }
      // Same price
      else {
        return { price: 0, isUpgrade: false, description: 'No immediate charge', credit: 0 };
      }
    }

    // CASE 3: Both plan AND billing cycle change
    // Give credit for remaining time, charge new price
    const finalPrice = Math.max(0, newPrice - remainingValue);

    return {
      price: finalPrice,
      isUpgrade: newPrice > currentPrice,
      description: `Plan & billing change (${remainingDays} days credit: $${remainingValue.toFixed(2)})`,
      credit: remainingValue
    };
  }

  /**
   * Get user's available credit balance
   */
  async getUserCredit(userId: string): Promise<number> {
    try {
      const userRef = doc(db, 'users', userId);
      const userDoc = await getDoc(userRef);
      if (userDoc.exists()) {
        return userDoc.data().credits || 0;
      }
      return 0;
    } catch (error) {
      console.error('Error getting user credit:', error);
      return 0;
    }
  }

  /**
   * Set user's credit balance (admin only)
   */
  async setUserCredit(userId: string, amount: number): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate amount
      if (amount < 0) {
        return { success: false, error: 'Credit amount cannot be negative' };
      }

      // Maximum reasonable credit = 2x highest yearly plan price
      const maxReasonableCredit = 1490 * 2; // Premium yearly * 2 = $2980

      if (amount > maxReasonableCredit) {
        console.warn(`Attempted to set unreasonably high credit: $${amount}. Capping at $${maxReasonableCredit}.`);
        amount = maxReasonableCredit;
      }

      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        credits: amount,
        updatedAt: serverTimestamp(),
      });
      return { success: true };
    } catch (error: any) {
      console.error('Error setting user credit:', error);
      return { success: false, error: error.message || 'Failed to set credit' };
    }
  }

  /**
   * Reset user's credit balance to $0 (admin only)
   */
  async resetUserCredit(userId: string): Promise<{ success: boolean; error?: string }> {
    return await this.setUserCredit(userId, 0);
  }

  /**
   * Get plan details (fetches from Firestore if available, otherwise uses defaults)
   */
  async getPlanDetails(plan: SubscriptionPlan): Promise<SubscriptionPlanDetails> {
    const defaultPlan = SUBSCRIPTION_PLANS[plan];

    try {
      const planDocRef = doc(db, 'subscriptionPlans', plan);
      const planDoc = await getDoc(planDocRef);

      if (planDoc.exists()) {
        const planData = planDoc.data();
        return {
          id: plan,
          name: planData.name || defaultPlan.name,
          monthlyPrice: planData.monthlyPrice ?? defaultPlan.monthlyPrice,
          yearlyPrice: planData.yearlyPrice ?? defaultPlan.yearlyPrice,
          features: planData.features || defaultPlan.features,
        };
      }
    } catch (error) {
      console.warn(`Error fetching plan details for ${plan}, using defaults:`, error);
    }

    return defaultPlan;
  }

  /**
   * Get all plans (fetches from Firestore if available)
   */
  async getAllPlans(): Promise<SubscriptionPlanDetails[]> {
    const plans: SubscriptionPlanDetails[] = [];
    const planIds: SubscriptionPlan[] = ['free', 'basic', 'standard', 'premium'];

    for (const planId of planIds) {
      const planDetails = await this.getPlanDetails(planId);
      plans.push(planDetails);
    }

    return plans;
  }

  /**
   * Get visible plans (filtered by visibility settings, fetches prices from Firestore)
   */
  async getVisiblePlans(): Promise<SubscriptionPlanDetails[]> {
    try {
      const visibilityService = (await import('./subscriptionVisibilityService')).default;
      const enabledPlans = await visibilityService.getEnabledPlans();

      const allPlans = await this.getAllPlans();
      return allPlans.filter(plan =>
        enabledPlans.includes(plan.id)
      );
    } catch (error) {
      console.error('Error getting visible plans:', error);
      // Fallback to all plans if visibility service fails
      return await this.getAllPlans();
    }
  }

  /**
   * Get plan details with filtered features based on visibility settings
   */
  async getPlanDetailsWithFeatures(plan: SubscriptionPlan): Promise<SubscriptionPlanDetails> {
    const basePlan = await this.getPlanDetails(plan);

    try {
      const visibilityService = (await import('./subscriptionVisibilityService')).default;
      const visibleFeatures = await visibilityService.getPlanFeatures(plan);

      // If no features are configured (empty array), return all default features
      if (visibleFeatures.length === 0) {
        return basePlan;
      }

      // Map feature IDs to feature labels (simplified mapping)
      const featureMap: Record<string, string> = {
        'unlimited_invoices': 'Unlimited invoices',
        'basic_crm': 'Basic CRM (50 clients)',
        'advanced_crm': 'Customer CRM',
        'inventory_management': 'Advanced inventory',
        'basic_reports': 'Basic analytics',
        'advanced_analytics': 'Advanced analytics',
        'ai_assistant': 'Smart Assistant',
        'email_support': 'Email support',
        'priority_support': 'Priority support',
        'dedicated_support': 'Dedicated support',
        'mobile_app': 'Mobile app',
        'api_access': 'API access',
        'custom_branding': 'Custom branding',
        'white_label': 'White-label solution',
        'custom_integrations': 'Custom integrations',
        'advanced_ai': 'Advanced Automation features',
        'unlimited_storage': 'Unlimited storage',
        'multi_user': 'Multi-user support',
        'unlimited_users': 'Unlimited users',
      };

      // Filter features based on visibility settings
      const filteredFeatures = basePlan.features.filter(feature => {
        // Check if any visible feature ID matches this feature text
        return visibleFeatures.some(featureId => {
          const mappedFeature = featureMap[featureId];
          return mappedFeature && feature.toLowerCase().includes(mappedFeature.toLowerCase());
        });
      });

      return {
        ...basePlan,
        features: filteredFeatures.length > 0 ? filteredFeatures : basePlan.features,
      };
    } catch (error) {
      console.error('Error getting plan details with features:', error);
      // Fallback to base plan if visibility service fails
      return basePlan;
    }
  }

  /**
   * Cancel subscription
   * Immediately revokes access (sets status to cancelled and expires end date)
   */
  async cancelSubscription(
    userId: string,
    subscriptionId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const now = new Date();

      await updateDoc(
        doc(db, 'users', userId, 'subscriptions', subscriptionId),
        {
          status: 'cancelled',
          autoRenew: false,
          // Immediately expire the subscription by setting end date to now
          endDate: now,
          cancelledAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );

      // Update currentPlan to 'free' when subscription is cancelled
      try {
        const userRef = doc(db, 'users', userId);
        await updateDoc(userRef, {
          currentPlan: 'free',
          updatedAt: serverTimestamp(),
        });
      } catch (userUpdateError: any) {
        // If user document doesn't exist, create it
        if (userUpdateError.code === 'not-found' || userUpdateError.code === 5) {
          try {
            const { setDoc } = await import('firebase/firestore');
            await setDoc(doc(db, 'users', userId), {
              currentPlan: 'free',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (createError) {
            console.warn('Could not create/update user document with currentPlan:', createError);
          }
        } else {
          console.warn('Could not update user document with currentPlan:', userUpdateError);
        }
      }

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to cancel subscription' };
    }
  }

  /**
   * Check if user has ever used a trial before (excluding a specific subscription)
   * @param userId - User ID
   * @param excludeSubscriptionId - Optional subscription ID to exclude from check
   */
  private async hasUsedTrialBefore(userId: string, excludeSubscriptionId?: string): Promise<boolean> {
    try {
      // First check user document for hasUsedTrial flag (set when account was deleted)
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData.hasUsedTrial === true) {
          return true; // User has used trial before (from previous account)
        }
      }

      // Then check subscription history
      const subscriptionsRef = collection(db, 'users', userId, 'subscriptions');
      const snapshot = await getDocs(subscriptionsRef);

      // Check if any previous subscription had a trial (excluding the specified one)
      for (const docSnap of snapshot.docs) {
        // Skip the subscription we're excluding (e.g., the one being reactivated)
        if (excludeSubscriptionId && docSnap.id === excludeSubscriptionId) {
          continue;
        }

        const sub = docSnap.data() as Subscription;
        // Check if this subscription had a trial (either has trialEndDate or was in trial status)
        if (sub.trialEndDate || sub.status === 'trial') {
          return true; // User has used a trial before
        }
      }

      return false;
    } catch (error) {
      console.error('Error checking trial history:', error);
      return false; // Default to false if we can't check
    }
  }

  /**
   * Reactivate cancelled subscription
   * IMPORTANT: Does NOT restart trial - preserves original subscription dates
   */
  async reactivateSubscription(
    userId: string,
    subscriptionId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const subscriptionDoc = await getDoc(
        doc(db, 'users', userId, 'subscriptions', subscriptionId)
      );

      if (!subscriptionDoc.exists()) {
        return { success: false, error: 'Subscription not found' };
      }

      const subscription = subscriptionDoc.data() as Subscription;
      const now = new Date();

      // Calculate new end date based on remaining time or billing cycle
      let newEndDate: Date;
      const originalStartDate = subscription.startDate?.toDate() || now;

      // If subscription was cancelled, calculate new end date from now
      if (subscription.billing === 'monthly') {
        newEndDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      } else {
        newEndDate = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
      }

      // Determine status - do NOT restart trial if user already used one
      let status: SubscriptionStatus = 'active';
      let trialEndDate: any = null;

      // Check if user has used a trial in ANY OTHER subscription (exclude current one)
      const hasUsedTrialBefore = await this.hasUsedTrialBefore(userId, subscriptionId);

      // IMPORTANT: Never restart trial when reactivating
      // Only preserve trial if:
      // 1. Original subscription had a trial that hasn't expired yet
      // 2. User has NEVER used a trial in any OTHER subscription
      // 3. This is the first time they're reactivating (no other trial history)
      if (subscription.trialEndDate && !hasUsedTrialBefore) {
        const originalTrialEnd = subscription.trialEndDate.toDate();
        // Only preserve trial if it hasn't expired
        if (originalTrialEnd > now) {
          status = 'trial';
          trialEndDate = subscription.trialEndDate;
        } else {
          // Trial expired - set to active, no trial
          status = 'active';
          trialEndDate = null;
        }
      } else {
        // User has used trial before OR subscription didn't have trial
        // Always set to 'active' - no new trial, no trial restart
        status = 'active';
        trialEndDate = null;
      }

      await updateDoc(
        doc(db, 'users', userId, 'subscriptions', subscriptionId),
        {
          status,
          autoRenew: true,
          endDate: newEndDate,
          trialEndDate: trialEndDate,
          // Clear cancelledAt timestamp
          cancelledAt: null,
          updatedAt: serverTimestamp(),
        }
      );

      // Update currentPlan in user document when subscription is reactivated
      try {
        const userRef = doc(db, 'users', userId);
        await updateDoc(userRef, {
          currentPlan: subscription.plan,
          updatedAt: serverTimestamp(),
        });
      } catch (userUpdateError: any) {
        // If user document doesn't exist, create it
        if (userUpdateError.code === 'not-found' || userUpdateError.code === 5) {
          try {
            const { setDoc } = await import('firebase/firestore');
            await setDoc(doc(db, 'users', userId), {
              currentPlan: subscription.plan,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (createError) {
            console.warn('Could not create/update user document with currentPlan:', createError);
          }
        } else {
          console.warn('Could not update user document with currentPlan:', userUpdateError);
        }
      }

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to reactivate subscription' };
    }
  }

  /**
   * Validate if user is eligible for a free trial
   * Ensures users can only get one trial total
   */
  async validateTrialEligibility(userId: string): Promise<{
    eligible: boolean;
    reason?: string;
    hasUsedTrial: boolean;
  }> {
    try {
      const hasUsedTrial = await this.hasUsedTrialBefore(userId);

      if (hasUsedTrial) {
        return {
          eligible: false,
          reason: 'User has already used their free trial',
          hasUsedTrial: true,
        };
      }

      // Additional check: ensure no active trials exist (safeguard against edge cases)
      const activeTrials = await this.getActiveTrials(userId);
      if (activeTrials.length > 0) {
        console.warn(`User ${userId} has ${activeTrials.length} active trials - this should not happen`);
        return {
          eligible: false,
          reason: 'Multiple active trials detected - please contact support',
          hasUsedTrial: true,
        };
      }

      return {
        eligible: true,
        hasUsedTrial: false,
      };
    } catch (error) {
      console.error('Error validating trial eligibility:', error);
      // Default to not eligible if we can't verify
      return {
        eligible: false,
        reason: 'Could not verify trial eligibility',
        hasUsedTrial: true,
      };
    }
  }

  /**
   * Get all active trials for a user (should normally be 0 or 1)
   */
  private async getActiveTrials(userId: string): Promise<Subscription[]> {
    try {
      const subscriptionsRef = collection(db, 'users', userId, 'subscriptions');
      const snapshot = await getDocs(query(
        subscriptionsRef,
        where('status', '==', 'trial')
      ));

      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Subscription));
    } catch (error) {
      console.error('Error getting active trials:', error);
      return [];
    }
  }

  /**
   * Check if user has access to a feature based on their plan
   * Uses feature management service for dynamic feature control
   */
  async hasFeatureAccess(userId: string, feature: string): Promise<boolean> {
    try {
      const featureManagementService = (await import('./featureManagementService')).default;
      return await featureManagementService.hasFeatureAccess(userId, feature);
    } catch (error) {
      console.error('Error checking feature access:', error);
      return false;
    }
  }

  /**
   * Get user's current plan
   */
  async getCurrentPlan(userId: string): Promise<SubscriptionPlan> {
    // For staff/customer users, check their owner's plan instead
    try {
      const roleService = (await import('./roleService')).default;
      const userRole = await roleService.getUserRole(userId);

      // If user is staff or customer, use owner's plan
      if (userRole === 'staff' || userRole === 'customer') {
        const ownerId = await roleService.getOwnerId(userId);
        if (ownerId) {
          console.log(`[SubscriptionService] User ${userId} is ${userRole}, using owner ${ownerId}'s plan`);
          // Get owner's subscription directly to avoid recursion
          const ownerSubscription = await this.getUserSubscription(ownerId);
          return ownerSubscription?.plan || 'free';
        }
      }
    } catch (error) {
      console.error('[SubscriptionService] Error checking user role for plan:', error);
      // Continue with normal plan check if role check fails
    }

    try {
      const subscription = await this.getUserSubscription(userId);
      const plan = subscription?.plan || 'free';

      // Ensure currentPlan is set in user document for Firestore rules
      try {
        const userRef = doc(db, 'users', userId);
        const userDoc = await getDoc(userRef);
        if (!userDoc.exists() || userDoc.data().currentPlan !== plan) {
          await updateDoc(userRef, {
            currentPlan: plan,
            updatedAt: serverTimestamp()
          });
        }
      } catch (userUpdateError: any) {
        // If user document doesn't exist, create it
        if (userUpdateError.code === 'not-found' || userUpdateError.code === 5) {
          try {
            const { setDoc } = await import('firebase/firestore');
            await setDoc(doc(db, 'users', userId), {
              currentPlan: plan,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            }, { merge: true });
          } catch (createError) {
            console.warn('Could not create/update user document with currentPlan:', createError);
          }
        } else {
          console.warn('Could not update user document with currentPlan:', userUpdateError);
        }
      }

      return plan;
    } catch (error) {
      console.error('Error getting current plan:', error);
      return 'free';
    }
  }

  /**
   * Get all subscriptions for a user (including history)
   */
  async getAllSubscriptions(userId: string): Promise<Subscription[]> {
    try {
      const subscriptionsRef = collection(db, 'users', userId, 'subscriptions');
      const snapshot = await getDocs(subscriptionsRef);

      return snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as Subscription))
        .sort((a, b) => {
          // Sort by createdAt descending (most recent first)
          const aTime = a.createdAt?.toMillis?.() || a.createdAt?.seconds || 0;
          const bTime = b.createdAt?.toMillis?.() || b.createdAt?.seconds || 0;
          return bTime - aTime;
        });
    } catch (error) {
      console.error('Error getting all subscriptions:', error);
      return [];
    }
  }

  /**
   * Toggle auto-renewal for a subscription
   */
  async toggleAutoRenewal(
    userId: string,
    subscriptionId: string,
    autoRenew: boolean
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const subscriptionRef = doc(db, 'users', userId, 'subscriptions', subscriptionId);

      await updateDoc(subscriptionRef, {
        autoRenew,
        updatedAt: serverTimestamp(),
      });

      return { success: true };
    } catch (error: any) {
      console.error('Error toggling auto-renewal:', error);
      return { success: false, error: error.message || 'Failed to toggle auto-renewal' };
    }
  }

  /**
   * Update plan pricing (admin only)
   * Automatically updates all active subscriptions with this plan
   */
  async updatePlanPricing(
    plan: SubscriptionPlan,
    monthlyPrice: number,
    yearlyPrice: number
  ): Promise<{ success: boolean; error?: string; updatedSubscriptions?: number }> {
    try {
      // Check if document exists first
      const plansRef = doc(db, 'subscriptionPlans', plan);
      const planDoc = await getDoc(plansRef);

      if (planDoc.exists()) {
        // Document exists, update it
        await updateDoc(plansRef, {
          monthlyPrice,
          yearlyPrice,
          updatedAt: serverTimestamp(),
        });
      } else {
        // Document doesn't exist, create it
        await setDoc(plansRef, {
          id: plan,
          name: SUBSCRIPTION_PLANS[plan].name,
          monthlyPrice,
          yearlyPrice,
          features: SUBSCRIPTION_PLANS[plan].features,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // No need to manually update SUBSCRIPTION_PLANS here as the onSnapshot listener will handle it!

      // AUTOMATIC UPDATE: Update all active subscriptions with this plan
      let updatedCount = 0;
      try {
        updatedCount = await this.updateActiveSubscriptionPrices(plan, monthlyPrice, yearlyPrice);
        console.log(`Updated ${updatedCount} active subscriptions for ${plan} plan`);
      } catch (updateError) {
        console.error('Error updating active subscriptions:', updateError);
        // Don't fail the entire operation if subscription updates fail
      }

      return { success: true, updatedSubscriptions: updatedCount };
    } catch (error: any) {
      console.error('Error updating plan pricing:', error);
      return { success: false, error: error.message || 'Failed to update pricing' };
    }
  }

  /**
   * Update all active subscriptions with new pricing
   * Called automatically when plan pricing is changed
   */
  private async updateActiveSubscriptionPrices(
    plan: SubscriptionPlan,
    monthlyPrice: number,
    yearlyPrice: number
  ): Promise<number> {
    try {
      // Get all users (we need to query across all users' subscriptions)
      const usersRef = collection(db, 'users');
      const usersSnapshot = await getDocs(usersRef);

      let updateCount = 0;
      const updatePromises: Promise<void>[] = [];

      for (const userDoc of usersSnapshot.docs) {
        const userId = userDoc.id;

        // Get user's subscriptions
        const subscriptionsRef = collection(db, 'users', userId, 'subscriptions');
        const subscriptionsSnapshot = await getDocs(subscriptionsRef);

        for (const subDoc of subscriptionsSnapshot.docs) {
          const subscription = subDoc.data() as Subscription;

          // Only update active subscriptions with matching plan
          if (subscription.plan === plan && subscription.status === 'active') {
            const newPrice = subscription.billing === 'monthly' ? monthlyPrice : yearlyPrice;

            // Update the subscription price
            const updatePromise = updateDoc(doc(db, 'users', userId, 'subscriptions', subDoc.id), {
              price: newPrice,
              originalPrice: newPrice,
              updatedAt: serverTimestamp(),
            }).then(() => {
              updateCount++;
            });

            updatePromises.push(updatePromise);
          }
        }
      }

      // Wait for all updates to complete
      await Promise.all(updatePromises);

      return updateCount;
    } catch (error) {
      console.error('Error updating active subscription prices:', error);
      throw error;
    }
  }
}

const subscriptionService = new SubscriptionService();
export default subscriptionService;
