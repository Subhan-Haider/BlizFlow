import { SubscriptionPlan, SubscriptionBilling } from './subscriptionService';

export interface PaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'succeeded' | 'failed';
  clientSecret?: string;
}

export interface CheckoutSession {
  sessionId: string;
  url: string;
}

class PaymentService {
  /**
   * Create a payment intent for subscription or add-on
   */
  async createPaymentIntent(
    userId: string,
    plan: SubscriptionPlan | 'addon',
    billing: SubscriptionBilling | 'one-time',
    amount: number,
    metadata?: Record<string, any>
  ): Promise<{ success: boolean; clientSecret?: string; paymentIntentId?: string; error?: string }> {
    try {
      const response = await fetch('/api/payments/create-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          plan,
          billing,
          amount: Math.round(amount * 100), // Convert to cents
          metadata,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Failed to create payment intent' };
      }

      return { 
        success: true, 
        clientSecret: data.clientSecret,
        paymentIntentId: data.paymentIntentId || 'payment_intent_simulated'
      };
    } catch (error: any) {
      console.error('Error creating payment intent:', error);
      return { success: false, error: error.message || 'Failed to create payment intent' };
    }
  }

  /**
   * Create a checkout session (Stripe Checkout)
   */
  async createCheckoutSession(
    userId: string,
    plan: SubscriptionPlan,
    billing: SubscriptionBilling,
    trialDays: number = 7
  ): Promise<{ success: boolean; sessionId?: string; url?: string; error?: string }> {
    try {
      const response = await fetch('/api/payments/create-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          plan,
          billing,
          trialDays,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Failed to create checkout session' };
      }

      return { success: true, sessionId: data.sessionId, url: data.url };
    } catch (error: any) {
      console.error('Error creating checkout session:', error);
      return { success: false, error: error.message || 'Failed to create checkout session' };
    }
  }

  /**
   * Create PayPal order
   */
  async createPayPalOrder(
    userId: string,
    plan: SubscriptionPlan,
    billing: SubscriptionBilling,
    amount: number,
    promoCode?: string
  ): Promise<{ success: boolean; orderId?: string; approvalUrl?: string; error?: string }> {
    try {
      const response = await fetch('/api/payments/paypal/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          plan,
          billing,
          amount: Math.round(amount * 100), // Convert to cents
          promoCode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Failed to create PayPal order' };
      }

      return { 
        success: true, 
        orderId: data.orderId,
        approvalUrl: data.approvalUrl 
      };
    } catch (error: any) {
      console.error('Error creating PayPal order:', error);
      return { success: false, error: error.message || 'Failed to create PayPal order' };
    }
  }

  /**
   * Capture PayPal payment
   */
  async capturePayPalOrder(
    orderId: string,
    userId: string
  ): Promise<{ success: boolean; transactionId?: string; error?: string }> {
    try {
      const response = await fetch('/api/payments/paypal/capture-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderId,
          userId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Failed to capture PayPal payment' };
      }

      return { success: true, transactionId: data.transactionId };
    } catch (error: any) {
      console.error('Error capturing PayPal order:', error);
      return { success: false, error: error.message || 'Failed to capture PayPal payment' };
    }
  }

  /**
   * Verify payment and create subscription
   */
  async verifyPayment(
    paymentIntentId: string,
    userId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paymentIntentId,
          userId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Payment verification failed' };
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error verifying payment:', error);
      return { success: false, error: error.message || 'Payment verification failed' };
    }
  }

  /**
   * Verify payment method before creating subscription
   */
  async verifyCard(
    paymentMethodId: string,
    amount?: number
  ): Promise<{ success: boolean; verified?: boolean; error?: string; code?: string; cardType?: string; paymentMethodId?: string }> {
    try {
      const response = await fetch('/api/payments/verify-card', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paymentMethodId,
          amount,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Card verification failed',
          code: data.code
        };
      }

      return {
        success: true,
        verified: data.verified,
        cardType: data.cardType
      };
    } catch (error: any) {
      console.error('Error verifying card:', error);
      return {
        success: false,
        error: error.message || 'Card verification failed'
      };
    }
  }

  /**
   * Process auto-renewal payment using saved payment method
   */
  async processAutoRenewal(
    userId: string,
    subscriptionId: string,
    plan: SubscriptionPlan,
    billing: SubscriptionBilling,
    amount: number,
    paymentMethodId?: string
  ): Promise<{ success: boolean; transactionId?: string; error?: string }> {
    try {
      const response = await fetch('/api/payments/auto-renewal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          subscriptionId,
          plan,
          billing,
          amount: Math.round(amount * 100), // Convert to cents
          paymentMethodId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Auto-renewal payment failed' };
      }

      return {
        success: true,
        transactionId: data.transactionId
      };
    } catch (error: any) {
      console.error('Error processing auto-renewal:', error);
      return { success: false, error: error.message || 'Auto-renewal payment failed' };
    }
  }

  /**
   * Handle failed auto-renewal payment
   */
  async handleFailedRenewal(
    userId: string,
    subscriptionId: string,
    failureReason: string,
    retryCount: number = 0
  ): Promise<{ success: boolean; shouldRetry?: boolean; error?: string }> {
    try {
      const response = await fetch('/api/payments/handle-failed-renewal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          subscriptionId,
          failureReason,
          retryCount,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Failed to handle renewal failure' };
      }

      return {
        success: true,
        shouldRetry: data.shouldRetry
      };
    } catch (error: any) {
      console.error('Error handling failed renewal:', error);
      return { success: false, error: error.message || 'Failed to handle renewal failure' };
    }
  }
}

export default new PaymentService();

