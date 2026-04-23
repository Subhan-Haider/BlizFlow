'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import subscriptionService, { SubscriptionPlan, SubscriptionBilling } from '@/services/subscriptionService';
import freeSubscriptionService from '@/services/freeSubscriptionService';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { Check, X, AlertCircle, Loader2, Star, ShieldCheck, Zap, Diamond, Rocket, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const BackgroundDecoration = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
    <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[120px] animate-pulse" />
    <div className="absolute bottom-[10%] right-[-5%] w-[35%] h-[35%] bg-violet-500/10 rounded-full blur-[100px]" />
    <div className="absolute top-[20%] right-[15%] w-[25%] h-[25%] bg-blue-400/5 rounded-full blur-[80px] animate-bounce [animation-duration:10s]" />
  </div>
);

export default function SubscriptionPage() {
  const { user } = useUser();
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>('basic');
  const [billing, setBilling] = useState<SubscriptionBilling>('monthly');
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [currentSubscription, setCurrentSubscription] = useState<any>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [freePlanEnabled, setFreePlanEnabled] = useState(false);
  const [visiblePlans, setVisiblePlans] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      loadSubscription();
      checkFreePlanStatus();
      loadVisiblePlans();
    }
  }, [user]);

  const checkFreePlanStatus = async () => {
    try {
      const enabled = await freeSubscriptionService.isEnabled();
      setFreePlanEnabled(enabled);
    } catch (error) {
      console.error('Error checking free plan status:', error);
    }
  };

  const loadVisiblePlans = async () => {
    try {
      const plans = await subscriptionService.getVisiblePlans();
      const freeEnabled = await freeSubscriptionService.isEnabled();
      const filteredPlans = plans.filter(plan => {
        if (plan.id === 'free') return freeEnabled;
        return true;
      });

      const plansWithFeatures = await Promise.all(
        filteredPlans.map(async (plan) => {
          return await subscriptionService.getPlanDetailsWithFeatures(plan.id);
        })
      );

      setVisiblePlans(plansWithFeatures);
    } catch (error) {
      console.error('Error loading visible plans:', error);
      try {
        const allPlans = await subscriptionService.getAllPlans();
        setVisiblePlans(freePlanEnabled ? allPlans : allPlans.filter(p => p.id !== 'free'));
      } catch (fallbackError) {
        console.error('Error in fallback plan loading:', fallbackError);
        const { SUBSCRIPTION_PLANS } = subscriptionService as any;
        if (SUBSCRIPTION_PLANS) {
          const defaultPlans = Object.values(SUBSCRIPTION_PLANS);
          setVisiblePlans(freePlanEnabled ? defaultPlans : defaultPlans.filter((p: any) => p.id !== 'free'));
        }
      }
    }
  };

  const loadSubscription = async () => {
    if (!user) return;
    try {
      const subscription = await subscriptionService.getUserSubscription(user.uid);
      setCurrentSubscription(subscription);
      if (subscription) {
        setSelectedPlan(subscription.plan);
        setBilling(subscription.billing);
      }
    } catch (error) {
      console.error('Error loading subscription:', error);
    }
  };

  const handleSubscribe = async (planId: SubscriptionPlan) => {
    if (!user) {
      toast.error('Please sign in first');
      return;
    }

    setLoading(true);
    setSelectedPlan(planId);
    try {
      const existing = await subscriptionService.getUserSubscription(user.uid);

      if (existing && existing.plan === planId && existing.billing === billing) {
        if (existing.status === 'active') {
          toast.info(`You're already subscribed to the ${planId} plan (${billing}).`);
          setLoading(false);
          return;
        }
      }

      router.push('/checkout?plan=' + planId + '&billing=' + billing);
    } catch (error: any) {
      toast.error(error.message || 'Failed to subscribe');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!user || !currentSubscription?.id) return;

    setCancelling(true);
    try {
      const result = await subscriptionService.cancelSubscription(user.uid, currentSubscription.id);

      if (result.success) {
        toast.success('Subscription cancelled successfully.');
        await loadSubscription();
        setShowCancelConfirm(false);
        window.location.reload();
      } else {
        toast.error(result.error || 'Failed to cancel subscription');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to cancel subscription');
    } finally {
      setCancelling(false);
    }
  };

  const getRenewalDate = () => {
    if (!currentSubscription?.endDate) return null;
    try {
      const endDate = currentSubscription.endDate.toDate ? currentSubscription.endDate.toDate() : new Date(currentSubscription.endDate);
      return endDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    } catch {
      return null;
    }
  };

  const orderedPlans = ['free', 'basic', 'standard', 'premium']
    .map(id => visiblePlans.find(p => p.id === id))
    .filter(Boolean);

  const planIcons = {
    free: <Zap className="h-6 w-6 text-emerald-500" />,
    basic: <Rocket className="h-6 w-6 text-blue-500" />,
    standard: <Sparkles className="h-6 w-6 text-violet-500" />,
    premium: <Diamond className="h-6 w-6 text-amber-500" />,
  };

  return (
    <div className="relative min-h-screen bg-[#fafafa] dark:bg-black/5 flex flex-col pt-12 pb-24 px-4 overflow-hidden">
      <BackgroundDecoration />

      <div className="container mx-auto max-w-7xl relative z-10 text-center">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-bold mb-6">
            <ShieldCheck className="h-4 w-4" />
            SECURE CHECKOUT & ZERO RISKS
          </div>
          <h1 className="text-4xl md:text-6xl font-black mb-6 tracking-tight text-foreground">
            Choose Your <span className="bg-gradient-to-r from-primary to-violet-600 bg-clip-text text-transparent">Power Plan</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 font-medium">
            Unlock professional tools tailored to your business scale. No hidden fees, cancel anytime.
          </p>

          {/* Luxury Billing Toggle */}
          <div className="flex items-center justify-center gap-6 p-1.5 bg-muted/50 backdrop-blur-md rounded-2xl w-fit mx-auto border border-border/50 shadow-inner">
            <button
              onClick={() => setBilling('monthly')}
              className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 ${billing === 'monthly'
                ? 'bg-background text-foreground shadow-lg'
                : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              MONTHLY
            </button>
            <button
              onClick={() => setBilling('yearly')}
              className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 flex items-center gap-2 ${billing === 'yearly'
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
                : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              YEARLY
              <span className={`text-[10px] uppercase px-1.5 py-0.5 rounded-md ${billing === 'yearly' ? 'bg-white/20' : 'bg-primary/10 text-primary'
                }`}>
                Save 17%
              </span>
            </button>
          </div>
        </motion.div>

        {/* Support Banner for active subscription */}
        <AnimatePresence>
          {currentSubscription && currentSubscription.status === 'active' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="mb-12 max-w-4xl mx-auto"
            >
              <div className="bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-xl rounded-[2rem] p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-[0_0_40px_rgba(16,185,129,0.05)]">
                <div className="flex items-center gap-5 text-left">
                  <div className="h-14 w-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                    <ShieldCheck className="h-8 w-8 text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-foreground">Active {currentSubscription.plan} License</h3>
                    <p className="text-sm text-muted-foreground">
                      Full professional access enabled. Next renewal on <span className="text-emerald-600 font-bold">{getRenewalDate()}</span>.
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  onClick={() => setShowCancelConfirm(true)}
                  className="rounded-xl border-red-200 hover:bg-red-50 hover:text-red-600 transition-all font-bold px-6 py-6 h-auto"
                >
                  <X className="h-4 w-4 mr-2" />
                  Manage Plan
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pricing Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-20 relative">
          {orderedPlans.map((plan, index) => {
            const price = billing === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice;
            const isCurrentPlan = currentSubscription?.plan === plan.id && currentSubscription?.status === 'active';
            const isPopular = plan.id === 'premium';
            const icon = planIcons[plan.id as keyof typeof planIcons];

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                whileHover={{ y: -10 }}
                className="h-full group"
              >
                <Card className={`relative h-full flex flex-col overflow-hidden border-border/50 backdrop-blur-md bg-white/40 dark:bg-black/20 rounded-[2.5rem] transition-all duration-500 hover:shadow-2xl hover:shadow-primary/10 ${isPopular ? 'border-primary shadow-xl shadow-primary/5 bg-white/70 dark:bg-black/40' : 'hover:border-primary/30'
                  } ${isCurrentPlan ? 'ring-2 ring-emerald-500/50' : ''}`}>

                  {isPopular && (
                    <div className="absolute top-0 right-0">
                      <div className="bg-primary text-primary-foreground text-[10px] font-black tracking-widest uppercase px-6 py-1.5 rotate-45 translate-x-[25px] translate-y-[15px] shadow-lg">
                        RECOMMENDED
                      </div>
                    </div>
                  )}

                  <CardContent className="p-8 md:p-10 flex flex-col h-full relative z-10">
                    <div className="flex justify-between items-start mb-10">
                      <div className={`p-3 rounded-2xl ${isPopular ? 'bg-primary/10' : 'bg-muted/50'} group-hover:scale-110 transition-transform duration-500`}>
                        {icon}
                      </div>
                      {isCurrentPlan && (
                        <div className="px-3 py-1 bg-emerald-500/10 text-emerald-600 text-[10px] font-black rounded-lg border border-emerald-500/20">
                          CURRENT
                        </div>
                      )}
                    </div>

                    <div className="mb-10 text-left">
                      <h3 className="text-2xl font-black text-foreground mb-1 uppercase tracking-tight">{plan.name}</h3>
                      <div className="flex items-baseline gap-1">
                        <span className="text-5xl font-black text-foreground tracking-tighter">${price}</span>
                        <span className="text-muted-foreground font-bold italic text-sm">/{billing === 'monthly' ? 'mo' : 'yr'}</span>
                      </div>
                    </div>

                    <div className="space-y-4 mb-10 flex-1 text-left">
                      <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-4">WHAT&apos;S INCLUDED</p>
                      {plan.features.map((feature: string, idx: number) => (
                        <div key={idx} className="flex items-start gap-3 group/feat">
                          <div className={`mt-1 h-2 w-2 rounded-full flex-shrink-0 transition-all duration-300 ${isPopular ? 'bg-primary' : 'bg-primary/40 group-hover/feat:bg-primary'
                            }`} />
                          <span className="text-sm text-foreground/80 font-medium leading-tight">
                            {feature}
                          </span>
                        </div>
                      ))}
                    </div>

                    <Button
                      onClick={() => !isCurrentPlan && handleSubscribe(plan.id)}
                      disabled={loading || isCurrentPlan}
                      className={`w-full py-7 h-auto text-sm font-black uppercase tracking-widest rounded-2xl transition-all duration-300 shadow-lg ${isCurrentPlan
                        ? 'bg-emerald-500 text-white cursor-default'
                        : isPopular
                          ? 'bg-primary text-primary-foreground hover:shadow-primary/40 hover:-translate-y-1 active:scale-95'
                          : 'bg-foreground text-background hover:bg-foreground/90 hover:shadow-black/20 hover:-translate-y-1 active:scale-95'
                        }`}
                    >
                      {loading && selectedPlan === plan.id ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : isCurrentPlan ? (
                        <div className="flex items-center gap-2">
                          <Check className="h-5 w-5" />
                          ACTIVE PLAN
                        </div>
                      ) : (
                        `GET STARTED`
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Luxury Footer Disclaimer */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-center space-y-4"
        >
          <p className="text-xs font-bold text-muted-foreground tracking-widest uppercase">
            TRUSTED BY BUSINESSES WORLDWIDE
          </p>
          <div className="flex flex-wrap justify-center gap-4 text-[10px] font-black text-muted-foreground">
            <span className="px-3 py-1 bg-muted rounded-full">7-DAY FREE TRIAL</span>
            <span className="px-3 py-1 bg-muted rounded-full">NO CREDIT CARD REQUIRED</span>
            <span className="px-3 py-1 bg-muted rounded-full">ENCRYPTED PAYMENTS</span>
            <span className="px-3 py-1 bg-muted rounded-full">CANCEL ANYTIME</span>
          </div>
        </motion.div>
      </div>

      {/* Modern Cancelation Modal */}
      <AnimatePresence>
        {showCancelConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCancelConfirm(false)}
              className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-md relative z-10"
            >
              <Card className="rounded-[2rem] border-red-500/20 shadow-2xl overflow-hidden bg-background">
                <div className="p-8">
                  <div className="h-16 w-16 rounded-2xl bg-red-500/10 flex items-center justify-center mb-6 border border-red-500/20">
                    <AlertCircle className="h-8 w-8 text-red-600" />
                  </div>
                  <h3 className="text-2xl font-black mb-2">Cancel Subscription?</h3>
                  <p className="text-muted-foreground text-sm font-medium mb-8 leading-relaxed">
                    We hate to see you go. If you cancel, you&apos;ll lose access to premium features after your current term.
                  </p>

                  <div className="space-y-3 mb-8">
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 border border-border/50">
                      <Check className="h-4 w-4 text-emerald-600" />
                      <span className="text-xs font-bold">Keep features until end of term</span>
                    </div>
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 border border-border/50">
                      <Check className="h-4 w-4 text-emerald-600" />
                      <span className="text-xs font-bold">No future charges after cancellation</span>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <Button
                      variant="outline"
                      className="flex-1 py-6 rounded-xl font-bold border-border group"
                      onClick={() => setShowCancelConfirm(false)}
                      disabled={cancelling}
                    >
                      Wait, Keep It!
                    </Button>
                    <Button
                      variant="destructive"
                      className="flex-1 py-6 rounded-xl font-bold bg-red-600 hover:bg-red-700 shadow-lg shadow-red-500/20 transition-all hover:-translate-y-1"
                      onClick={handleCancelSubscription}
                      disabled={cancelling}
                    >
                      {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirm Cancel'}
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
