'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  CheckCircle,
  ArrowRight,
  Package,
  Rocket,
  Sparkles,
  Star,
  BadgeCheck,
  Zap,
  Shield,
  Crown,
  Target,
  ChevronDown,
  Info,
  CreditCard,
  History
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function PricingPage() {
  const [freePlanEnabled, setFreePlanEnabled] = useState(false);
  const [freePlanFeatures, setFreePlanFeatures] = useState<string[]>([]);
  const [visiblePlans, setVisiblePlans] = useState<any[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    checkFreePlanStatus();

    let cleanupFunctions: (() => void)[] = [];

    loadVisiblePlans().then((cleanup) => {
      if (cleanup && typeof cleanup === 'function') {
        cleanupFunctions.push(cleanup);
      }
    });

    return () => {
      cleanupFunctions.forEach(cleanup => cleanup());
    };
  }, [freePlanEnabled, freePlanFeatures]);

  const checkFreePlanStatus = async () => {
    try {
      const freeSubscriptionService = (await import('@/services/freeSubscriptionService')).default;
      const enabled = await freeSubscriptionService.isEnabled();
      setFreePlanEnabled(enabled);

      if (enabled) {
        const settings = await freeSubscriptionService.getSettings();
        const features = freeSubscriptionService.getFreePlanFeatures(settings);
        setFreePlanFeatures(features);
      }
    } catch (error) {
      console.error('Error checking free plan status:', error);
    }
  };

  const loadVisiblePlans = async () => {
    try {
      const subscriptionVisibilityService = (await import('@/services/subscriptionVisibilityService')).default;
      const subscriptionService = (await import('@/services/subscriptionService')).default;
      const { SUBSCRIPTION_PLANS } = await import('@/services/subscriptionService');
      const { doc, getDoc, onSnapshot } = await import('firebase/firestore');
      const { db } = await import('@/firebase');

      const enabledPlans = await subscriptionVisibilityService.getEnabledPlans();
      const plansList: any[] = [];
      const cleanupFunctions: (() => void)[] = [];

      const defaultPlanConfigs: Record<string, any> = {
        free: {
          name: 'Free',
          description: 'Perfect for getting started',
          features: ['7 invoices/month', 'Unlimited customers', 'Basic inventory', 'Basic reports', 'Email support'],
          popular: false,
          icon: Target,
          gradient: 'from-emerald-500 to-teal-600',
          color: 'green',
        },
        basic: {
          name: 'Basic',
          description: 'Perfect for small businesses',
          features: ['Unlimited invoices', 'Basic CRM (50 clients)', 'Email support', 'Mobile app', 'Basic reports'],
          popular: false,
          icon: Package,
          gradient: 'from-slate-500 to-slate-700',
          color: 'gray',
        },
        standard: {
          name: 'Standard',
          description: 'For growing businesses',
          features: ['Everything in Basic', 'Advanced CRM', 'Inventory management', 'Smart Assistant', 'Priority support', 'Advanced analytics'],
          popular: true,
          icon: Rocket,
          gradient: 'from-blue-600 to-indigo-700',
          color: 'blue',
        },
        premium: {
          name: 'Premium',
          description: 'For established businesses',
          features: ['Everything in Standard', 'Advanced automation features', 'White-label options', 'Dedicated support', 'Custom branding', 'API access'],
          popular: false,
          icon: Sparkles,
          gradient: 'from-purple-600 to-pink-600',
          color: 'purple',
        },
      };

      const planIds: ('basic' | 'standard' | 'premium')[] = (['basic', 'standard', 'premium'] as const).filter((id): id is 'basic' | 'standard' | 'premium' => enabledPlans.includes(id));

      for (const planId of planIds) {
        const planDocRef = doc(db, 'subscriptionPlans', planId);
        const planKey = planId as 'basic' | 'standard' | 'premium';
        const defaultPlan = SUBSCRIPTION_PLANS[planKey];
        const defaultConfig = defaultPlanConfigs[planId];

        try {
          const planDoc = await getDoc(planDocRef);
          if (planDoc.exists()) {
            const planData = planDoc.data();
            plansList.push({
              id: planId,
              name: planData.name || defaultConfig?.name || planId,
              price: `$${planData.monthlyPrice || defaultPlan?.monthlyPrice || 0}`,
              period: '/month',
              features: planData.features || defaultConfig?.features || defaultPlan?.features || [],
              popular: defaultConfig?.popular || false,
              icon: defaultConfig?.icon || Package,
              gradient: defaultConfig?.gradient || 'from-gray-500 to-gray-600',
              color: defaultConfig?.color || 'gray',
              description: defaultConfig?.description || '',
            });
          } else {
            plansList.push({
              id: planId,
              name: defaultConfig?.name || planId,
              price: `$${defaultPlan?.monthlyPrice || 0}`,
              period: '/month',
              features: defaultConfig?.features || defaultPlan?.features || [],
              popular: defaultConfig?.popular || false,
              icon: defaultConfig?.icon || Package,
              gradient: defaultConfig?.gradient || 'from-gray-500 to-gray-600',
              color: defaultConfig?.color || 'gray',
              description: defaultConfig?.description || '',
            });
          }

          const unsubscribe = onSnapshot(planDocRef, (snapshot) => {
            if (snapshot.exists()) {
              const planData = snapshot.data();
              setVisiblePlans((prev) => {
                const updated = [...prev];
                const index = updated.findIndex((p: any) => p.id === planId);
                if (index >= 0) {
                  updated[index] = {
                    ...updated[index],
                    name: planData.name || updated[index].name,
                    price: `$${planData.monthlyPrice || updated[index].price.replace('$', '')}`,
                    features: planData.features || updated[index].features,
                  };
                }
                return updated;
              });
            }
          });
          cleanupFunctions.push(unsubscribe);
        } catch (error: any) {
          if (error.code !== 'permission-denied') console.error(`Error loading plan ${planId}:`, error);
          const planKey = planId as 'basic' | 'standard' | 'premium';
          const defaultPlan = SUBSCRIPTION_PLANS[planKey];
          const defaultConfig = defaultPlanConfigs[planId];
          plansList.push({
            id: planId,
            name: defaultConfig?.name || planId,
            price: `$${defaultPlan?.monthlyPrice || 0}`,
            period: '/month',
            features: defaultConfig?.features || defaultPlan?.features || [],
            popular: defaultConfig?.popular || false,
            icon: defaultConfig?.icon || Package,
            gradient: defaultConfig?.gradient || 'from-gray-500 to-gray-600',
            color: defaultConfig?.color || 'gray',
            description: defaultConfig?.description || '',
          });
        }
      }

      if (freePlanEnabled && enabledPlans.includes('free')) {
        const defaultFreeFeatures = ['7 invoices/month', 'Unlimited customers', 'Basic inventory', 'Basic reports', 'Email support'];
        plansList.unshift({
          id: 'free',
          name: 'Free',
          price: '$0',
          period: '/month',
          description: 'Perfect for getting started',
          features: freePlanFeatures.length > 0 ? freePlanFeatures : defaultFreeFeatures,
          popular: false,
          icon: Target,
          gradient: 'from-emerald-500 to-teal-600',
          color: 'green',
        });
      }
      setVisiblePlans(plansList);
      return () => cleanupFunctions.forEach(cleanup => cleanup());
    } catch (error) {
      console.error('Error loading visible plans:', error);
      return () => { };
    }
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const plans = visiblePlans.length > 0 ? visiblePlans : [
    { id: 'free', name: 'Free', price: '$0', period: '/month', description: 'Small start', features: ['7 invoices/month', 'Unlimited customers', 'Basic reports'], popular: false, icon: Target, gradient: 'from-emerald-500 to-teal-600' },
    { id: 'standard', name: 'Standard', price: '$79', period: '/month', description: 'Growing fast', features: ['Unlimited invoices', 'Smart Assistant', 'Priority support'], popular: true, icon: Rocket, gradient: 'from-blue-600 to-indigo-700' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-blue-100 italic-layers">
      <Header />

      <main className="flex-1">
        {/* Modern Hero Section */}
        <section className="relative pt-24 pb-32 md:pt-32 md:pb-48 overflow-hidden bg-white">
          <div className="absolute inset-0 z-0 pointer-events-none">
            <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-blue-50/50 to-transparent"></div>
            <div className="absolute bottom-0 left-0 w-1/2 h-full bg-gradient-to-r from-purple-50/50 to-transparent"></div>
            <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-400/10 blur-[120px] rounded-full animate-pulse"></div>
            <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-indigo-400/10 blur-[120px] rounded-full animate-pulse delay-700"></div>
          </div>

          <div className="container mx-auto px-4 relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="max-w-4xl mx-auto text-center"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-100 text-blue-600 mb-8 shadow-sm">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs font-black uppercase tracking-widest leading-none">Global Access</span>
              </div>
              <h1 className="text-5xl md:text-8xl font-black text-slate-900 tracking-tighter mb-8 leading-[0.9]">
                Pricing that <span className="text-transparent bg-clip-text bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700">scales</span> with you.
              </h1>
              <p className="text-xl md:text-2xl text-slate-500 font-medium mb-12 max-w-2xl mx-auto leading-relaxed">
                Simple, transparent plans designed for businesses of all sizes from solo freelancers to large corporations.
              </p>

              <div className="flex flex-wrap justify-center gap-4 mb-20">
                <div className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white shadow-sm border border-slate-100">
                  <CheckCircle className="h-5 w-5 text-emerald-500" />
                  <span className="text-sm font-bold text-slate-600">No Credit Card</span>
                </div>
                <div className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white shadow-sm border border-slate-100">
                  <CheckCircle className="h-5 w-5 text-emerald-500" />
                  <span className="text-sm font-bold text-slate-600">Cancel Anytime</span>
                </div>
                <div className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white shadow-sm border border-slate-100">
                  <CheckCircle className="h-5 w-5 text-emerald-500" />
                  <span className="text-sm font-bold text-slate-600">Free 7-Day Trial</span>
                </div>
              </div>
            </motion.div>

            {/* Pricing Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl mx-auto">
              {plans.map((plan, idx) => (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + (idx * 0.1), duration: 0.6 }}
                  whileHover={{ y: -10 }}
                  className="flex"
                >
                  <Card
                    className={`relative flex flex-col w-full rounded-[2.5rem] border-none shadow-2xl overflow-hidden transition-all duration-300 ${plan.popular
                        ? 'bg-gradient-to-br from-slate-900 to-slate-800 text-white scale-105 ring-4 ring-blue-500/20 z-10'
                        : 'bg-white/70 backdrop-blur-xl border border-white/50 text-slate-900 group'
                      }`}
                  >
                    {plan.popular && (
                      <div className="absolute top-0 right-0 p-6">
                        <div className="bg-blue-600 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full text-white">
                          Most Popular
                        </div>
                      </div>
                    )}

                    <CardHeader className="p-10 pb-4">
                      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${plan.gradient} flex items-center justify-center text-white mb-6 shadow-xl`}>
                        {plan.icon ? <plan.icon className="h-7 w-7" /> : <Package className="h-7 w-7" />}
                      </div>
                      <CardTitle className="text-3xl font-black tracking-tight mb-2">
                        {plan.name}
                      </CardTitle>
                      <CardDescription className={`text-sm font-medium ${plan.popular ? 'text-slate-400' : 'text-slate-500'}`}>
                        {plan.description}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="p-10 pt-6 flex-1 flex flex-col">
                      <div className="flex items-baseline gap-2 mb-10">
                        <span className="text-6xl font-black">{plan.price}</span>
                        <span className={`text-lg font-bold ${plan.popular ? 'text-slate-500' : 'text-slate-400'}`}>/month</span>
                      </div>

                      <div className="space-y-4 mb-10 flex-1">
                        {plan.features.map((feature: string, i: number) => (
                          <div key={i} className="flex items-start gap-3 group/item">
                            <div className={`mt-1 h-5 w-5 rounded-lg flex items-center justify-center shrink-0 ${plan.popular ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                              <CheckCircle className="h-3.5 w-3.5" />
                            </div>
                            <span className={`text-sm font-bold ${plan.popular ? 'text-slate-300' : 'text-slate-600'}`}>{feature}</span>
                          </div>
                        ))}
                      </div>

                      <Link href="/sign-up" className="block w-full">
                        <Button
                          className={`w-full py-7 rounded-2xl text-lg font-black transition-all active:scale-95 ${plan.popular
                              ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-500/20'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-900'
                            }`}
                        >
                          Select {plan.name}
                          <ArrowRight className="ml-2 h-5 w-5" />
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Comparison Stats */}
        <section className="py-24 bg-white">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-5xl mx-auto p-12 rounded-[3rem] bg-slate-50 border border-slate-100">
              {[
                { label: 'Trusted Businesses', val: '50,000+' },
                { label: 'Uptime SLA', val: '99.99%' },
                { label: 'Average ROI', val: '310%' },
                { label: 'Daily Reports', val: '1M+' },
              ].map((stat, i) => (
                <div key={i} className="text-center group">
                  <div className="text-3xl font-black text-slate-900 mb-2 group-hover:text-blue-600 transition-colors">{stat.val}</div>
                  <div className="text-xs font-black uppercase tracking-widest text-slate-400">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Redesigned FAQ */}
        <section className="py-32 bg-slate-50/50">
          <div className="container mx-auto px-4 max-w-4xl">
            <div className="text-center mb-20">
              <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-6">Frequently Asked <span className="text-blue-600 italic">Questions</span></h2>
              <p className="text-lg text-slate-500 font-medium">Everything you need to know about our plans and billing.</p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {[
                { q: 'Can I change plans at any time?', a: 'Yes, you can upgrade or downgrade instantly from your billing dashboard. We will prorate any difference in cost.', icon: History },
                { q: 'Is there a free trial for premium plans?', a: 'Absolutely. Every paid plan comes with a 7-day risk-free trial. No credit card required to start.', icon: Zap },
                { q: 'What payment methods do you accept?', a: 'We accept all major credit cards, PayPal, and bank transfers for annual enterprise plans.', icon: CreditCard },
                { q: 'Are there any hidden setup fees?', a: 'None at all. The price you see is the price you pay. All updates and maintenance are included.', icon: Shield }
              ].map((faq, idx) => (
                <motion.div
                  key={idx}
                  whileHover={{ x: 10 }}
                >
                  <Card className="border-none shadow-sm hover:shadow-md transition-all rounded-3xl bg-white overflow-hidden p-8 flex gap-6 items-start">
                    <div className="p-4 rounded-2xl bg-slate-50 text-slate-400 shrink-0">
                      <faq.icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h4 className="text-xl font-black text-slate-900 mb-2">{faq.q}</h4>
                      <p className="text-slate-500 font-medium leading-relaxed">{faq.a}</p>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Support Banner */}
        <section className="py-24">
          <div className="container mx-auto px-4 max-w-6xl">
            <Card className="border-none bg-gradient-to-r from-blue-700 to-indigo-800 rounded-[3rem] p-12 md:p-20 text-white relative overflow-hidden text-center md:text-left">
              <div className="absolute top-0 right-0 p-12 -mr-8 -mt-8 opacity-10">
                <Crown className="h-64 w-64" />
              </div>
              <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-12">
                <div className="max-w-2xl">
                  <h2 className="text-4xl md:text-6xl font-black mb-6 tracking-tight leading-tight">Need a custom plan for your organization?</h2>
                  <p className="text-xl text-blue-100/80 font-medium mb-0">Our sales team can customize a workspace tailored specifically to your needs.</p>
                </div>
                <Link href="/contact">
                  <Button className="px-10 py-8 bg-white text-blue-700 hover:bg-blue-50 text-xl font-black rounded-[2rem] shadow-2xl transition-all hover:scale-105 active:scale-95 shrink-0">
                    Talk to Sales
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}
