'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
// Import services statically
import subscriptionService, { SubscriptionPlan, SubscriptionBilling, SUBSCRIPTION_PLANS } from '@/services/subscriptionService';
import paymentService from '@/services/paymentService';
import paymentMethodsService from '@/services/paymentMethodsService';
import promoCodeService, { PromoCodeValidationResult } from '@/services/promoCodeService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { CreditCard, Lock, Check, ArrowLeft, Loader2, Tag, X, Wallet, Trash2 } from 'lucide-react';
import Link from 'next/link';
import type { PaymentMethod } from '@/services/paymentMethodsService';
import { Elements } from '@stripe/react-stripe-js';
import PaymentForm from '@/components/stripe/PaymentForm';

// Import getStripe function
import { getStripe } from '@/lib/stripe/stripe-client';

export default function CheckoutPage() {
  const { user } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'paypal'>('card');
  const [paypalProcessing, setPaypalProcessing] = useState(false);
  const [trialIneligible, setTrialIneligible] = useState(false);
  const [trialIneligibleReason, setTrialIneligibleReason] = useState<string>('');
  const [stripePromise, setStripePromise] = useState<Promise<any> | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [fetchingSecret, setFetchingSecret] = useState(false);

  // Load Stripe on component mount
  useEffect(() => {
    const loadStripeInstance = async () => {
      const stripe = await getStripe();
      setStripePromise(Promise.resolve(stripe));
    };
    loadStripeInstance();
  }, []);

  // Check trial eligibility on component mount
  useEffect(() => {
    const checkTrialEligibility = async () => {
      if (!user?.uid) return;

      try {
        const eligibility = await subscriptionService.validateTrialEligibility(user.uid);
        if (!eligibility.eligible) {
          setTrialIneligible(true);
          setTrialIneligibleReason(eligibility.reason || 'Trial not available');
        }
      } catch (error) {
        console.error('Error checking trial eligibility:', error);
      }
    };

    checkTrialEligibility();
  }, [user?.uid]);

  // Get plan and billing from URL params
  const planParam = searchParams.get('plan') as SubscriptionPlan | null;
  const billingParam = searchParams.get('billing') as SubscriptionBilling | null;

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>(planParam || 'basic');
  const [billing, setBilling] = useState<SubscriptionBilling>(billingParam || 'monthly');

  // Payment form fields
  const [cardNumber, setCardNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [city, setCity] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [country, setCountry] = useState('US');
  const [saveCard, setSaveCard] = useState(true);

  // Saved cards
  const [savedCards, setSavedCards] = useState<PaymentMethod[]>([]);
  const [selectedSavedCard, setSelectedSavedCard] = useState<string | null>(null);
  const [loadingSavedCards, setLoadingSavedCards] = useState(false);

  // Promo code
  const [promoCode, setPromoCode] = useState('');
  const [promoCodeValidating, setPromoCodeValidating] = useState(false);
  const [promoCodeResult, setPromoCodeResult] = useState<PromoCodeValidationResult | null>(null);
  const [discount, setDiscount] = useState(0);

  const [planDetails, setPlanDetails] = useState<any>(null);
  const [plansLoading, setPlansLoading] = useState(true);

  useEffect(() => {
    const loadPlanDetails = async () => {
      try {
        const allPlans = await subscriptionService.getAllPlans();
        const plan = allPlans.find(p => p.id === selectedPlan);
        setPlanDetails(plan);
      } catch (error) {
        console.error('Error loading plan details:', error);
        const plan = Object.values(SUBSCRIPTION_PLANS).find(p => p.id === selectedPlan);
        setPlanDetails(plan);
      } finally {
        setPlansLoading(false);
      }
    };
    loadPlanDetails();
  }, [selectedPlan]);

  const [basePrice, setBasePrice] = useState(0);
  const [upgradeDescription, setUpgradeDescription] = useState('');
  const [isUpgrade, setIsUpgrade] = useState(false);
  const [availableCredit, setAvailableCredit] = useState(0);
  const [earnedCredit, setEarnedCredit] = useState(0);

  // Fetch available credit
  useEffect(() => {
    const fetchCredit = async () => {
      if (user?.uid) {
        const credit = await subscriptionService.getUserCredit(user.uid);
        setAvailableCredit(credit);
      }
    };
    fetchCredit();
  }, [user]);

  useEffect(() => {
    const calculatePrice = async () => {
      if (!user || !planDetails) return;

      try {
        const result = await subscriptionService.calculateUpgradePrice(
          user.uid,
          selectedPlan,
          billing
        );

        setBasePrice(result.price);
        setIsUpgrade(result.isUpgrade);
        setAvailableCredit(prev => prev + (result.credit || 0)); // Add prorated credit to available credit for current transaction
        if (result.description) setUpgradeDescription(result.description);
      } catch (error) {
        console.error('Error calculating price:', error);
        // Fallback to standard price
        setBasePrice(billing === 'monthly' ? (planDetails?.monthlyPrice || 0) : (planDetails?.yearlyPrice || 0));
        setEarnedCredit(0);
      }
    };

    calculatePrice();
  }, [user, selectedPlan, billing, planDetails]);

  const creditApplied = Math.min(basePrice, availableCredit);
  const finalPrice = Math.max(0, basePrice - discount - creditApplied);
  const trialDays = isUpgrade ? 0 : 7; // No trial for upgrades

  useEffect(() => {
    const fetchSecret = async () => {
      if (!user || finalPrice <= 0 || (paymentMethod === 'card' && selectedSavedCard)) {
        setClientSecret(null);
        return;
      }

      setFetchingSecret(true);
      try {
        const result = await paymentService.createPaymentIntent(
          user.uid,
          selectedPlan,
          billing,
          finalPrice
        );
        if (result.success && result.clientSecret) {
          setClientSecret(result.clientSecret);
        }
      } catch (error) {
        console.error('Error fetching secret:', error);
      } finally {
        setFetchingSecret(false);
      }
    };

    fetchSecret();
  }, [user, paymentMethod, selectedSavedCard, finalPrice, selectedPlan, billing]);

  const fillCardFromSaved = (card: PaymentMethod) => {
    if (card.accountHolderName) setCardName(card.accountHolderName);
    setCardNumber('');
    if (card.expiryMonth && card.expiryYear) {
      const month = card.expiryMonth.toString().padStart(2, '0');
      const year = card.expiryYear.toString().slice(-2);
      setExpiryDate(`${month}/${year}`);
    }
    setCvv('');
  };

  const loadSavedCards = useCallback(async () => {
    if (!user) return;
    setLoadingSavedCards(true);
    try {
      const creditCards = await paymentMethodsService.getPaymentMethods(user.uid);
      setSavedCards(creditCards);
      const defaultCard = creditCards.find(c => c.isDefault);
      if (defaultCard && defaultCard.id) {
        setSelectedSavedCard(defaultCard.id);
        fillCardFromSaved(defaultCard);
      }
    } catch (error) {
      console.error('Error loading cards:', error);
    } finally {
      setLoadingSavedCards(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) loadSavedCards();
  }, [user, loadSavedCards]);

  const handleSelectSavedCard = (cardId: string) => {
    setSelectedSavedCard(cardId);
    const card = savedCards.find(c => c.id === cardId);
    if (card) fillCardFromSaved(card);
  };

  const handleUseNewCard = () => {
    setSelectedSavedCard(null);
    setCardName('');
    setCardNumber('');
    setExpiryDate('');
    setCvv('');
  };

  const handleDeleteSavedCard = async (cardId: string) => {
    if (!user || !confirm('Are you sure?')) return;
    try {
      const result = await paymentMethodsService.deletePaymentMethod(user.uid, cardId);
      if (result.success) {
        toast.success('Card removed');
        loadSavedCards();
        if (selectedSavedCard === cardId) handleUseNewCard();
      }
    } catch (e) {
      toast.error('Failed to remove card');
    }
  };

  const handleApplyPromoCode = async () => {
    if (!promoCode.trim()) return;
    setPromoCodeValidating(true);
    try {
      const result = await promoCodeService.validatePromoCode(promoCode, basePrice, user?.uid);
      if (result.valid && result.discount !== undefined) {
        setPromoCodeResult(result);
        setDiscount(result.discount);
        toast.success('Promo code applied!');
      } else {
        setPromoCodeResult(result);
        setDiscount(0);
        toast.error(result.error || 'Invalid code');
      }
    } catch (e) {
      toast.error('Failed to validate code');
    } finally {
      setPromoCodeValidating(false);
    }
  };

  const handleRemovePromoCode = () => {
    setPromoCode('');
    setPromoCodeResult(null);
    setDiscount(0);
  };

  const finalizeSubscription = async () => {
    if (!user) return;
    setProcessing(true);
    try {
      if (promoCodeResult?.valid && promoCodeResult.promoCode?.id) {
        await promoCodeService.applyPromoCode(promoCodeResult.promoCode.id);
      }
      const result = await subscriptionService.createSubscription(user.uid, selectedPlan, billing, trialDays, promoCodeResult?.valid ? promoCode : undefined);
      if (result.success) {
        toast.success('Subscription activated!');
        router.push('/checkout/success');
      } else {
        toast.error(result.error || 'Failed to activate');
      }
    } catch (e) {
      toast.error('Failed to complete setup');
    } finally {
      setProcessing(false);
    }
  };

  const handleSavedCardPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedSavedCard || !cvv) {
      toast.error('CVV required');
      return;
    }
    setProcessing(true);
    try {
      const savedCard = savedCards.find(c => c.id === selectedSavedCard);
      const res = await paymentService.createPaymentIntent(user.uid, selectedPlan, billing, finalPrice, { paymentMethodId: `saved_card_${savedCard!.id}` });
      if (!res.success) throw new Error(res.error);
      const stripe = await getStripe();
      const { paymentIntent, error } = await stripe!.confirmPayment({
        clientSecret: res.clientSecret!,
        confirmParams: { return_url: `${window.location.origin}/checkout/success` },
        redirect: 'if_required'
      });
      if (error) throw new Error(error.message);
      if (paymentIntent?.status === 'succeeded') finalizeSubscription();
    } catch (err: any) {
      toast.error(err.message || 'Payment failed');
      setProcessing(false);
    }
  };

  const handlePayPalPayment = async () => {
    if (!user) return;
    setPaypalProcessing(true);
    try {
      const res = await paymentService.createPayPalOrder(user.uid, selectedPlan, billing, finalPrice, promoCodeResult?.valid ? promoCode : undefined);
      if (res.success && res.approvalUrl) {
        sessionStorage.setItem('paypal_order_id', res.orderId!);
        sessionStorage.setItem('paypal_user_id', user.uid);
        sessionStorage.setItem('paypal_plan', selectedPlan);
        sessionStorage.setItem('paypal_billing', billing);
        sessionStorage.setItem('paypal_promo_code', promoCodeResult?.valid ? promoCode : '');
        window.location.href = res.approvalUrl;
      }
    } catch (e) {
      toast.error('PayPal failed');
      setPaypalProcessing(false);
    }
  };

  if (plansLoading || !planDetails) {
    return <div className="flex items-center justify-center p-20"><Loader2 className="animate-spin" /></div>;
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <Link href="/subscription" className="flex items-center text-sm text-gray-500 mb-6 hover:text-gray-900 transition-colors">
        <ArrowLeft className="h-4 w-4 mr-1" /> Back to Plans
      </Link>

      <div className="flex flex-col md:grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Payment Information</CardTitle>
              <CardDescription>Secure your subscription plan</CardDescription>
            </CardHeader>
            <CardContent>
              {finalPrice === 0 ? (
                <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 flex flex-col items-center text-center space-y-4">
                  <div className="h-12 w-12 bg-white rounded-full flex items-center justify-center shadow-sm">
                    <Check className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Confirm Subscription</h3>
                    <p className="text-sm text-gray-600">No payment is required today. Start your {planDetails.name} plan immediately.</p>
                  </div>
                  <Button onClick={finalizeSubscription} disabled={processing} className="w-full max-w-xs h-11">
                    {processing ? <Loader2 className="animate-spin mr-2" /> : 'Activate Now'}
                  </Button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <button onClick={() => setPaymentMethod('card')} className={`p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${paymentMethod === 'card' ? 'border-primary bg-primary/5' : 'border-gray-100'}`}>
                      <CreditCard className="h-5 w-5" />
                      <span className="font-semibold">Card</span>
                    </button>
                    <button onClick={() => setPaymentMethod('paypal')} className={`p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${paymentMethod === 'paypal' ? 'border-primary bg-primary/5' : 'border-gray-100'}`}>
                      <Wallet className="h-5 w-5" />
                      <span className="font-semibold">PayPal</span>
                    </button>
                  </div>

                  {paymentMethod === 'card' ? (
                    <div className="space-y-6">
                      {savedCards.length > 0 && (
                        <div className="space-y-3">
                          <Label className="text-gray-900 font-semibold">Saved Cards</Label>
                          <div className="space-y-2">
                            {savedCards.map(card => (
                              <div key={card.id} onClick={() => handleSelectSavedCard(card.id!)} className={`p-3 rounded-lg border transition-all cursor-pointer flex items-center justify-between ${selectedSavedCard === card.id ? 'border-primary bg-primary/5' : 'border-gray-100'}`}>
                                <div className="flex items-center gap-3">
                                  <CreditCard className="h-4 w-4 text-gray-400" />
                                  <span className="text-sm font-medium">•••• {card.last4}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleDeleteSavedCard(card.id!); }} className="h-8 w-8 p-0 text-red-500">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                  {selectedSavedCard === card.id && <Check className="h-4 w-4 text-primary" />}
                                </div>
                              </div>
                            ))}
                          </div>
                          {selectedSavedCard && <Button variant="outline" size="sm" onClick={handleUseNewCard} className="w-full">Use different card</Button>}
                        </div>
                      )}

                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Cardholder Name</Label>
                          <Input value={cardName} onChange={e => setCardName(e.target.value)} placeholder="Full Name" />
                        </div>

                        {selectedSavedCard ? (
                          <div className="grid grid-cols-2 gap-4 pt-2">
                            <div className="space-y-2">
                              <Label>Expiry</Label>
                              <Input value={expiryDate} readOnly className="bg-gray-50" />
                            </div>
                            <div className="space-y-2">
                              <Label>CVV</Label>
                              <Input value={cvv} onChange={e => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))} type="password" placeholder="***" />
                            </div>
                            <Button onClick={handleSavedCardPayment} disabled={processing} className="col-span-2 h-11">
                              {processing ? <Loader2 className="animate-spin mr-2" /> : `Pay $${finalPrice.toFixed(2)} with Saved Card`}
                            </Button>
                          </div>
                        ) : (
                          <div className="pt-2">
                            {clientSecret ? (
                              <Elements stripe={stripePromise} options={{ clientSecret }}>
                                <PaymentForm
                                  amount={finalPrice}
                                  onSuccess={finalizeSubscription}
                                  onError={err => toast.error(err)}
                                />
                              </Elements>
                            ) : (
                              <div className="h-32 flex flex-col items-center justify-center border-2 border-dashed rounded-xl border-gray-100 text-gray-400">
                                <Loader2 className="animate-spin mb-2" />
                                <span className="text-xs">Initializing secure connection...</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="pt-4 flex flex-col items-center space-y-4">
                      <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-100 flex items-start gap-3 w-full">
                        <Wallet className="h-5 w-5 text-yellow-600 mt-1" />
                        <div className="text-sm">
                          <p className="font-bold text-yellow-900">PayPal Checkout</p>
                          <p className="text-yellow-800">You will be redirected to PayPal to complete your purchase securely.</p>
                        </div>
                      </div>
                      <Button onClick={handlePayPalPayment} disabled={paypalProcessing} className="w-full h-12 bg-[#0070ba] hover:bg-[#005ea6] text-white">
                        {paypalProcessing ? <Loader2 className="animate-spin mr-2" /> : 'Pay with PayPal'}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Promo Code</CardTitle>
            </CardHeader>
            <CardContent>
              {promoCodeResult?.valid ? (
                <div className="bg-green-50 p-3 rounded-lg border border-green-100 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-green-700">
                    <Tag className="h-4 w-4" />
                    <span className="text-sm font-bold">{promoCodeResult.promoCode?.code} applied!</span>
                  </div>
                  <Button variant="ghost" size="sm" onClick={handleRemovePromoCode} className="h-7 w-7 p-0 text-green-700"><X className="h-4 w-4" /></Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input value={promoCode} onChange={e => setPromoCode(e.target.value.toUpperCase())} placeholder="COUPON10" className="h-10" />
                  <Button variant="outline" onClick={handleApplyPromoCode} disabled={promoCodeValidating || !promoCode} className="h-10">Apply</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="sticky top-6">
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 pb-4 border-b">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Plan</span>
                  <span className="font-medium">{planDetails.name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Billing</span>
                  <span className="font-medium capitalize">{billing}</span>
                </div>
                {upgradeDescription && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Details</span>
                    <span className="text-blue-600 font-medium text-right text-xs max-w-[150px]">{upgradeDescription}</span>
                  </div>
                )}
                {trialDays > 0 && !trialIneligible && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Free Trial</span>
                    <span className="text-green-600 font-medium">{trialDays} days</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <span>${basePrice.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount</span>
                    <span>-${discount.toFixed(2)}</span>
                  </div>
                )}
                {availableCredit > 0 && basePrice > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Credit Applied</span>
                    <span>-${creditApplied.toFixed(2)}</span>
                  </div>
                )}
                {earnedCredit > 0 && (
                  <div className="bg-green-50 p-2 rounded text-xs text-green-700 mt-1 mb-1 border border-green-100">
                    <span className="font-semibold">Credit Earned: </span>
                    ${earnedCredit.toFixed(2)} will be added to your account balance for future use.
                  </div>
                )}
                <div className="flex justify-between items-end pt-2">
                  <span className="font-bold text-gray-900">Total Due Today</span>
                  <div className="text-right">
                    <span className="text-2xl font-bold text-gray-900">${finalPrice.toFixed(2)}</span>
                    <p className="text-[10px] text-gray-400 font-medium">USD</p>
                  </div>
                </div>
              </div>

              <div className="pt-4 space-y-3">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Lock className="h-3 w-3" />
                  <span>Secure encrypted SSL connection</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Check className="h-3 w-3 text-green-500" />
                  <span>Instant activation after payment</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
