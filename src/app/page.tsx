'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { useUser } from '@/firebase/auth/use-user';
import { useRouter } from 'next/navigation';
// import DownloadSection from '@/components/DownloadSection';
import TrustedPartners from '@/components/TrustedPartners';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  FileText,
  Users,
  Package,
  DollarSign,
  BarChart3,
  Bot,
  Zap,
  CheckCircle,
  ArrowRight,
  Star,
  Sparkles,
  Rocket,
  Target,
  ShieldCheck,
  Lock,
  BadgeCheck,
  Database,
  Play,
  Building2,
  Briefcase,
  User,
  Link2,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Cloud,
  CreditCard,
  Mail,
  Calendar,
  Award,
  TrendingUp,
  Clock,
  Globe,
  Smartphone,
  Laptop,
  X,
} from 'lucide-react';

export default function HomePage() {
  const { user } = useUser();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [stats, setStats] = useState({
    invoices: 0,
    payments: 0,
    businesses: 0,
  });
  const [isVisible, setIsVisible] = useState(true); // Initialize to true to prevent hydration mismatch
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [videoConfig, setVideoConfig] = useState<{
    youtubeVideoId?: string;
    title?: string;
    description?: string;
    enabled: boolean;
  } | null>(null);

  const [activePlanIndex, setActivePlanIndex] = useState(1); // Standard plan selected by default
  const [activeComparisonIndex, setActiveComparisonIndex] = useState(1);

  useEffect(() => {
    setMounted(true);
    setIsVisible(true);
    // Animate stats
    const animate = (target: number, setter: (val: number) => void, duration = 2000) => {
      const start = 0;
      const increment = target / (duration / 16);
      let current = start;
      const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
          setter(target);
          clearInterval(timer);
        } else {
          setter(Math.floor(current));
        }
      }, 16);
    };

    setTimeout(() => {
      animate(10000, (val) => setStats(prev => ({ ...prev, invoices: val })));
      animate(2000000, (val) => setStats(prev => ({ ...prev, payments: val })));
      animate(5000, (val) => setStats(prev => ({ ...prev, businesses: val })));
    }, 500);

    // Load video demo configuration
    const loadVideoConfig = async () => {
      try {
        const videoDemoService = (await import('@/services/videoDemoService')).default;
        const config = await videoDemoService.getConfig();
        if (config && config.enabled !== false) {
          setVideoConfig(config);
        }
      } catch (error) {
        // Silently handle errors for public access
        console.error('Error loading video demo config:', error);
      }
    };
    loadVideoConfig();
  }, []);

  // Automatic redirect to dashboard if logged in
  useEffect(() => {
    if (user && mounted) {
      router.push('/dashboard');
    }
  }, [user, mounted, router]);

  const features = [
    { icon: FileText, title: 'Smart Invoicing', description: 'Automated invoice generation in seconds', color: 'from-blue-500 to-blue-600' },
    { icon: Users, title: 'Advanced CRM', description: 'Complete customer relationship management', color: 'from-purple-500 to-purple-600' },
    { icon: Package, title: 'Inventory Control', description: 'Real-time stock tracking and alerts', color: 'from-pink-500 to-pink-600' },
    { icon: DollarSign, title: 'Financial Reports', description: 'Profit & loss, cash flow, analytics', color: 'from-green-500 to-green-600' },
    { icon: BarChart3, title: 'Business Insights', description: 'Automated predictions and trends', color: 'from-orange-500 to-orange-600' },
    

  ];

  const benefits = [
    { icon: Zap, text: 'Send invoices in 1 click', color: 'bg-yellow-100 text-yellow-600' },
    { icon: DollarSign, text: 'Accept payments instantly', color: 'bg-green-100 text-green-600' },
    { icon: BarChart3, text: 'Track everything in real-time', color: 'bg-blue-100 text-blue-600' },
  ];

  const testimonials = [
    {
      name: 'Sarah Johnson',
      role: 'CEO, Design Studio',
      text: 'BlizFlow saved us 8 hours weekly. The AI assistant is incredible!',
      rating: 5,
      avatar: '👩‍💼',
    },
    {
      name: 'Michael Chen',
      role: 'Founder, Tech Startup',
      text: 'Best invoicing system we\'ve used. Payments come in faster than ever.',
      rating: 5,
      avatar: '👨‍💻',
    },
    {
      name: 'Emily Rodriguez',
      role: 'Operations Manager',
      text: 'The all-in-one solution we needed. CRM, inventory, and invoicing in one place.',
      rating: 5,
      avatar: '👩‍💼',
    },
  ];

  const [freePlanEnabled, setFreePlanEnabled] = useState(false);
  const [freePlanFeatures, setFreePlanFeatures] = useState<string[]>([]);
  const [visiblePlans, setVisiblePlans] = useState<any[]>([]);

  useEffect(() => {
    checkFreePlanStatus();

    let cleanupFunctions: (() => void)[] = [];

    // Set up real-time listener for free plan settings
    const setupFreePlanListener = async () => {
      try {
        const { doc, onSnapshot } = await import('firebase/firestore');
        const { db } = await import('@/firebase');
        const freeSubscriptionService = (await import('@/services/freeSubscriptionService')).default;

        const freeSettingsRef = doc(db, 'systemSettings', 'freeSubscription');
        const unsubscribe = onSnapshot(freeSettingsRef, async (snapshot) => {
          if (snapshot.exists()) {
            const enabled = snapshot.data().enabled || false;
            setFreePlanEnabled(enabled);

            if (enabled) {
              try {
                const settings = await freeSubscriptionService.getSettings();
                const features = freeSubscriptionService.getFreePlanFeatures(settings);
                setFreePlanFeatures(features);

                // Update visible plans
                setVisiblePlans((prev) => {
                  const updated = [...prev];
                  const freeIndex = updated.findIndex((p: any) => p.id === 'free');
                  if (freeIndex >= 0) {
                    updated[freeIndex].features = features.length > 0 ? features : updated[freeIndex].features;
                  }
                  return updated;
                });
              } catch (error) {
                // Silently handle permission errors for public access
                console.error('Error loading free plan features:', error);
              }
            }
          }
        }, (error: any) => {
          // Silently handle permission errors for public access
          // These errors are expected if Firestore rules haven't been deployed yet
          if (error?.code !== 'permission-denied' && error?.code !== 'permissions-denied') {
            console.error('Error setting up free plan listener:', error);
          }
        });

        cleanupFunctions.push(unsubscribe);
      } catch (error: any) {
        // Silently handle permission errors for public access
        // These errors are expected if Firestore rules haven't been deployed yet
        if (error && typeof error === 'object' && 'code' in error &&
          error.code !== 'permission-denied' && error.code !== 'permissions-denied') {
          console.error('Error setting up free plan listener:', error);
        }
      }
    };

    // Load plans and set up listeners
    const loadPlans = async () => {
      try {
        const subscriptionVisibilityService = (await import('@/services/subscriptionVisibilityService')).default;
        const freeSubscriptionService = (await import('@/services/freeSubscriptionService')).default;
        const { SUBSCRIPTION_PLANS } = await import('@/services/subscriptionService');
        const { doc, getDoc, onSnapshot } = await import('firebase/firestore');
        const { db } = await import('@/firebase');

        let enabledPlans: string[] = [];
        let freeEnabled = false;

        try {
          enabledPlans = await subscriptionVisibilityService.getEnabledPlans();
          freeEnabled = await freeSubscriptionService.isEnabled();
        } catch (error: any) {
          // If permission denied, use defaults
          // These errors are expected if Firestore rules haven't been deployed yet
          if (error?.code !== 'permission-denied' && error?.code !== 'permissions-denied') {
            console.warn('Could not load subscription visibility settings, using defaults:', error);
          }
          enabledPlans = ['basic', 'standard', 'premium'];
          freeEnabled = false;
        }

        // Build plans array based on visibility settings and Firestore data
        const plansList: any[] = [];

        // Load plan data from Firestore with real-time updates
        // Only show Basic, Standard, and Premium (no Free plan)
        const planIds: string[] = [];
        // Skip free plan - only show Basic, Standard, Premium
        if (enabledPlans.includes('basic')) planIds.push('basic');
        if (enabledPlans.includes('standard')) planIds.push('standard');
        if (enabledPlans.includes('premium')) planIds.push('premium');

        // Set up real-time listeners for each plan
        for (const planId of planIds) {
          const planDocRef = doc(db, 'subscriptionPlans', planId);

          try {
            // Initial load
            const planDoc = await getDoc(planDocRef);
            if (planDoc.exists()) {
              const planData = planDoc.data();
              const defaultPlan = SUBSCRIPTION_PLANS[planId as keyof typeof SUBSCRIPTION_PLANS];
              const price = planData.monthlyPrice || defaultPlan?.monthlyPrice || 0;
              const features = planData.features || defaultPlan?.features || [];

              const planInfo = {
                id: planId,
                name: planData.name || defaultPlan?.name || planId,
                price: `$${price}`,
                period: '/month',
                features: features,
                popular: planId === 'standard',
                gradient: planId === 'basic' ? 'from-gray-500 to-gray-600' :
                  planId === 'standard' ? 'from-blue-500 to-purple-600' :
                    'from-purple-500 to-pink-600',
                icon: planId === 'basic' ? Package : planId === 'standard' ? Rocket : Sparkles,
                color: planId === 'basic' ? 'gray' : planId === 'standard' ? 'blue' : 'purple',
                description: planId === 'basic' ? 'Perfect for small businesses' :
                  planId === 'standard' ? 'For growing businesses' :
                    'For established businesses',
              };

              plansList.push(planInfo);
            } else {
              // Use default if not in Firestore
              const defaultPlan = SUBSCRIPTION_PLANS[planId as keyof typeof SUBSCRIPTION_PLANS];
              if (defaultPlan) {
                plansList.push({
                  id: planId,
                  name: defaultPlan.name,
                  price: `$${defaultPlan.monthlyPrice}`,
                  period: '/month',
                  features: defaultPlan.features,
                  popular: planId === 'standard',
                  gradient: planId === 'basic' ? 'from-gray-500 to-gray-600' :
                    planId === 'standard' ? 'from-blue-500 to-purple-600' :
                      'from-purple-500 to-pink-600',
                  icon: planId === 'basic' ? Package : planId === 'standard' ? Rocket : Sparkles,
                  color: planId === 'basic' ? 'gray' : planId === 'standard' ? 'blue' : 'purple',
                  description: planId === 'basic' ? 'Perfect for small businesses' :
                    planId === 'standard' ? 'For growing businesses' :
                      'For established businesses',
                });
              }
            }

            // Set up real-time listener
            const unsubscribe = onSnapshot(planDocRef, (snapshot) => {
              if (snapshot.exists()) {
                const planData = snapshot.data();
                const defaultPlan = SUBSCRIPTION_PLANS[planId as keyof typeof SUBSCRIPTION_PLANS];
                const price = planData.monthlyPrice || defaultPlan?.monthlyPrice || 0;
                const features = planData.features || defaultPlan?.features || [];

                setVisiblePlans((prev) => {
                  const updated = [...prev];
                  const index = updated.findIndex((p: any) => p.id === planId);
                  if (index >= 0) {
                    updated[index] = {
                      ...updated[index],
                      name: planData.name || updated[index].name,
                      price: `$${price}`,
                      features: features,
                      icon: updated[index].icon || (planId === 'basic' ? Package : planId === 'standard' ? Rocket : Sparkles),
                      description: updated[index].description || (planId === 'basic' ? 'Perfect for small businesses' :
                        planId === 'standard' ? 'For growing businesses' :
                          'For established businesses'),
                    };
                  }
                  return updated;
                });
              }
            }, (error: any) => {
              // Silently handle permission errors for public access
              // These errors are expected if Firestore rules haven't been deployed yet
              if (error?.code !== 'permission-denied' && error?.code !== 'permissions-denied') {
                console.error('Error in plan listener:', error);
              }
            });

            cleanupFunctions.push(unsubscribe);
          } catch (error: any) {
            // If permission denied, use default plan
            // These errors are expected if Firestore rules haven't been deployed yet
            if (error?.code !== 'permission-denied' && error?.code !== 'permissions-denied') {
              console.warn(`Could not load plan ${planId}, using default:`, error);
            }
            const defaultPlan = SUBSCRIPTION_PLANS[planId as keyof typeof SUBSCRIPTION_PLANS];
            if (defaultPlan) {
              plansList.push({
                id: planId,
                name: defaultPlan.name,
                price: `$${defaultPlan.monthlyPrice}`,
                period: '/month',
                features: defaultPlan.features,
                popular: planId === 'standard',
                gradient: planId === 'basic' ? 'from-gray-500 to-gray-600' :
                  planId === 'standard' ? 'from-blue-500 to-purple-600' :
                    'from-purple-500 to-pink-600',
                icon: planId === 'basic' ? Package : planId === 'standard' ? Rocket : Sparkles,
                color: planId === 'basic' ? 'gray' : planId === 'standard' ? 'blue' : 'purple',
                description: planId === 'basic' ? 'Perfect for small businesses' :
                  planId === 'standard' ? 'For growing businesses' :
                    'For established businesses',
              });
            }
          }
        }

        // Skip free plan - only show Basic, Standard, Premium

        setVisiblePlans(plansList);
      } catch (error) {
        // If all fails, use default plans
        console.warn('Error loading visible plans, using defaults:', error);
        const { SUBSCRIPTION_PLANS } = await import('@/services/subscriptionService');
        const defaultPlans = [
          {
            id: 'basic',
            name: SUBSCRIPTION_PLANS.basic.name,
            price: `$${SUBSCRIPTION_PLANS.basic.monthlyPrice}`,
            period: '/month',
            features: SUBSCRIPTION_PLANS.basic.features,
            popular: false,
            gradient: 'from-gray-500 to-gray-600',
            icon: Package,
            color: 'gray',
            description: 'Perfect for small businesses',
          },
          {
            id: 'standard',
            name: SUBSCRIPTION_PLANS.standard.name,
            price: `$${SUBSCRIPTION_PLANS.standard.monthlyPrice}`,
            period: '/month',
            features: SUBSCRIPTION_PLANS.standard.features,
            popular: true,
            gradient: 'from-blue-500 to-purple-600',
            icon: Rocket,
            color: 'blue',
            description: 'For growing businesses',
          },
          {
            id: 'premium',
            name: SUBSCRIPTION_PLANS.premium.name,
            price: `$${SUBSCRIPTION_PLANS.premium.monthlyPrice}`,
            period: '/month',
            features: SUBSCRIPTION_PLANS.premium.features,
            popular: false,
            gradient: 'from-purple-500 to-pink-600',
            icon: Sparkles,
            color: 'purple',
            description: 'For established businesses',
          },
        ];
        setVisiblePlans(defaultPlans);
      }
    };

    loadPlans();
    setupFreePlanListener();

    return () => {
      cleanupFunctions.forEach(cleanup => cleanup());
    };
  }, []);

  const checkFreePlanStatus = async () => {
    try {
      const freeSubscriptionService = (await import('@/services/freeSubscriptionService')).default;
      const enabled = await freeSubscriptionService.isEnabled();
      setFreePlanEnabled(enabled);

      if (enabled) {
        try {
          const settings = await freeSubscriptionService.getSettings();
          const features = freeSubscriptionService.getFreePlanFeatures(settings);
          setFreePlanFeatures(features);
        } catch (error) {
          // Silently handle permission errors for public access
          if (error && typeof error === 'object' && 'code' in error && error.code !== 'permission-denied') {
            console.error('Error getting free plan settings:', error);
          }
        }
      }
    } catch (error) {
      // Silently handle permission errors for public access
      if (error && typeof error === 'object' && 'code' in error && error.code !== 'permission-denied') {
        console.error('Error checking free plan status:', error);
      }
    }
  };

  const plans = visiblePlans.length > 0 ? visiblePlans : [
    {
      name: 'Basic',
      price: '$29',
      period: '/month',
      features: ['Unlimited invoices', 'Basic CRM (50 clients)', 'Email support', 'Mobile app', 'Basic reports'],
      popular: false,
      gradient: 'from-gray-500 to-gray-600',
      icon: Package,
      color: 'gray',
      description: 'Perfect for small businesses',
    },
    {
      name: 'Standard',
      price: '$79',
      period: '/month',
      features: ['Everything in Basic', 'Advanced CRM (unlimited)', 'Inventory management', 'Smart Assistant', 'Priority support', 'Advanced analytics'],
      popular: true,
      gradient: 'from-blue-500 to-purple-600',
      icon: Rocket,
      color: 'blue',
      description: 'For growing businesses',
    },
    {
      name: 'Premium',
      price: '$149',
      period: '/month',
      features: ['Everything in Standard', 'Advanced automation features', 'White-label options', 'Dedicated support', 'Custom branding', 'API access'],
      popular: false,
      gradient: 'from-purple-500 to-pink-600',
      icon: Sparkles,
      color: 'purple',
      description: 'For established businesses',
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      <Header />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 text-white min-h-[90vh] flex items-center">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]"></div>
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500 rounded-full mix-blend-screen filter blur-[128px] opacity-40 animate-blob"></div>
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-purple-500 rounded-full mix-blend-screen filter blur-[128px] opacity-40 animate-blob animation-delay-2000"></div>
          <div className="absolute bottom-0 left-1/2 w-96 h-96 bg-pink-500 rounded-full mix-blend-screen filter blur-[128px] opacity-40 animate-blob animation-delay-4000"></div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 pt-24 pb-20 relative z-10">
          <div className="flex flex-col lg:grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div className="text-center lg:text-left order-1 lg:order-none relative z-20">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full text-sm font-medium mb-8 backdrop-blur-md border border-white/10 shadow-[0_0_15px_rgba(255,255,255,0.05)]"
              >
                <Sparkles className="h-4 w-4 text-purple-400" />
                <span className="text-white/90">Automated Business Management</span>
              </motion.div>
              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="text-5xl sm:text-6xl lg:text-7xl font-extrabold mb-6 leading-[1.1] tracking-tight"
              >
                Manage Everything.
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 animate-gradient-x">
                  Grow Faster.
                </span>
              </motion.h1>
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="text-lg sm:text-xl mb-10 text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0 font-light"
              >
                <p>
                  All-in-one invoicing, CRM, inventory, expenses & reporting. Streamline your entire business workflow in one powerful platform.
                </p>
              </motion.div>
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="flex flex-col sm:flex-row gap-4 mb-8 justify-center lg:justify-start"
              >
                <Link href="/sign-up" className="w-full sm:w-auto group">
                  <Button size="lg" className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-lg px-8 py-7 shadow-[0_0_30px_rgba(59,130,246,0.5)] transition-all duration-300 rounded-full font-semibold border border-white/10">
                    Start Free Trial
                    <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Link href="/contact" className="w-full sm:w-auto group">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto border-white/20 text-white hover:bg-white/10 hover:text-white bg-white/5 backdrop-blur-md text-lg px-8 py-7 rounded-full font-medium transition-all duration-300">
                    <Play className="mr-2 h-5 w-5 group-hover:text-purple-400 transition-colors" />
                    Watch Demo
                  </Button>
                </Link>
              </motion.div>
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                className="flex flex-col sm:flex-row sm:items-center gap-4 lg:gap-6 text-sm text-slate-400 justify-center lg:justify-start"
              >
                <div className="flex items-center gap-2">
                  <BadgeCheck className="h-5 w-5 text-emerald-400" />
                  <span>7-day free trial</span>
                </div>
                <div className="flex items-center gap-2">
                  <Lock className="h-5 w-5 text-emerald-400" />
                  <span>Secure & Private</span>
                </div>
                <div className="flex items-center gap-2">
                  <Rocket className="h-5 w-5 text-emerald-400" />
                  <span>Cancel anytime</span>
                </div>
              </motion.div>
            </div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="relative order-2 lg:order-none w-full max-w-xl mx-auto" 
              suppressHydrationWarning
            >
              <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/20 to-purple-500/20 rounded-3xl blur-3xl"></div>
              <div className="bg-slate-900/60 backdrop-blur-2xl rounded-3xl p-6 border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative z-10">
                <div className="bg-slate-950 rounded-2xl p-5 mb-5 shadow-inner border border-white/5">
                  <div className="flex items-center gap-2 mb-5 border-b border-white/5 pb-4">
                    <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                    <div className="ml-auto text-xs font-bold tracking-widest text-slate-400 uppercase">BlizFlow</div>
                  </div>
                  <div className="space-y-4">
                    <div className="bg-slate-900 rounded-xl p-4 border border-white/5">
                      <div className="flex items-center gap-2 mb-2">
                        <Bot className="h-4 w-4 text-purple-400" />
                        <span className="text-purple-400 font-mono text-xs font-semibold">AI Assistant</span>
                      </div>
                      <div className="text-slate-300 font-mono text-xs leading-relaxed">
                        &gt; User: Generate invoice for Sarah, $500<br/>
                        &gt; System: <span className="text-emerald-400">✓ Invoice created</span><br/>
                        &gt; System: <span className="text-emerald-400">✓ Email sent successfully</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-center transition-all hover:bg-blue-500/20">
                        <div className="text-blue-400 text-lg font-bold mb-1">$12.5K</div>
                        <div className="text-slate-500 text-xs font-medium uppercase tracking-wider">Revenue</div>
                      </div>
                      <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-3 text-center transition-all hover:bg-purple-500/20">
                        <div className="text-purple-400 text-lg font-bold mb-1">48</div>
                        <div className="text-slate-500 text-xs font-medium uppercase tracking-wider">Invoices</div>
                      </div>
                      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-center transition-all hover:bg-emerald-500/20">
                        <div className="text-emerald-400 text-lg font-bold mb-1">92%</div>
                        <div className="text-slate-500 text-xs font-medium uppercase tracking-wider">Paid</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Benefits Row */}
      <section className="py-16 sm:py-20 bg-white border-y border-gray-100 relative overflow-hidden">
        <div className="absolute inset-0 bg-slate-50/50"></div>
        <div className="container mx-auto px-4 sm:px-6 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  key={index} 
                  className="group flex items-start gap-5 p-6 rounded-3xl bg-white border border-gray-100 shadow-sm hover:shadow-[0_10px_40px_rgba(0,0,0,0.06)] hover:border-blue-100 transition-all duration-300 transform hover:-translate-y-1"
                >
                  <div className={`p-3.5 rounded-2xl ${benefit.color} bg-opacity-10 flex-shrink-0 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-sm`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-lg font-bold text-slate-800 block mb-1.5">{benefit.text}</span>
                    <p className="text-sm text-slate-500 leading-relaxed">Professional tools designed for your success.</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Download Section - Hidden */}
      {/* <section id="download">
        <DownloadSection />
      </section> */}

      {/* Stats Section */}
      <section className="py-16 sm:py-24 bg-white overflow-hidden">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
            <div className="w-full lg:w-1/3 text-center lg:text-left">
              <h2 className="text-3xl sm:text-4xl font-extrabold mb-4 text-gray-900">Proven Results for Your Business</h2>
              <p className="text-lg text-gray-600">Join thousands of businesses that are scaling faster and saving hours every week with BlizFlow.</p>
            </div>
            <div className="w-full lg:w-2/3 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
              <div className="relative group">
                <div className="absolute inset-0 bg-blue-600 rounded-2xl blur-xl opacity-0 group-hover:opacity-10 transition-opacity"></div>
                <div className="relative p-8 bg-blue-50/50 rounded-2xl border border-blue-100 text-center">
                  <div className="text-4xl md:text-5xl font-black text-blue-600 mb-2 truncate">
                    {stats.invoices.toLocaleString()}+
                  </div>
                  <div className="text-sm font-bold text-gray-500 uppercase tracking-widest">Invoices</div>
                </div>
              </div>
              <div className="relative group">
                <div className="absolute inset-0 bg-purple-600 rounded-2xl blur-xl opacity-0 group-hover:opacity-10 transition-opacity"></div>
                <div className="relative p-8 bg-purple-50/50 rounded-2xl border border-purple-100 text-center">
                  <div className="text-4xl md:text-5xl font-black text-purple-600 mb-2 truncate">
                    ${(stats.payments / 1000000).toFixed(1)}M+
                  </div>
                  <div className="text-sm font-bold text-gray-500 uppercase tracking-widest">Payments</div>
                </div>
              </div>
              <div className="relative group">
                <div className="absolute inset-0 bg-pink-600 rounded-2xl blur-xl opacity-0 group-hover:opacity-10 transition-opacity"></div>
                <div className="relative p-8 bg-pink-50/50 rounded-2xl border border-pink-100 text-center">
                  <div className="text-4xl md:text-5xl font-black text-pink-600 mb-2 truncate">
                    {stats.businesses.toLocaleString()}+
                  </div>
                  <div className="text-sm font-bold text-gray-500 uppercase tracking-widest">Businesses</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 sm:py-32 bg-slate-50 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[400px] sm:w-[800px] h-[400px] sm:h-[800px] bg-blue-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-[300px] sm:w-[600px] h-[300px] sm:h-[600px] bg-purple-500/5 rounded-full blur-3xl translate-y-1/3 -translate-x-1/3 pointer-events-none"></div>
        <div className="container mx-auto px-4 sm:px-6 relative z-10">
          <div className="max-w-3xl mx-auto text-center mb-16 sm:mb-24">
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-4xl sm:text-5xl lg:text-6xl font-black mb-6 text-slate-900 tracking-tight"
            >
              Powerful tools, <br className="hidden sm:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">limitless possibilities.</span>
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-lg sm:text-xl text-slate-600"
            >
              Stop juggling multiple apps. BlizFlow brings your entire business operations into a single, cohesive ecosystem.
            </motion.p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  key={index} 
                  className="group relative p-8 bg-white rounded-3xl shadow-sm hover:shadow-[0_20px_50px_rgba(0,0,0,0.08)] transition-all duration-500 border border-slate-100 overflow-hidden transform hover:-translate-y-2"
                >
                  <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500 -mr-16 -mt-16 rounded-full blur-xl`}></div>
                  <div className={`inline-flex items-center justify-center p-4 bg-gradient-to-br ${feature.color} rounded-2xl text-white mb-6 shadow-md transform group-hover:rotate-6 group-hover:scale-110 transition-all duration-500`}>
                    <Icon className="h-6 w-6 sm:h-7 sm:w-7" />
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-slate-900 group-hover:to-slate-600 transition-colors">{feature.title}</h3>
                  <p className="text-slate-600 leading-relaxed group-hover:text-slate-700 transition-colors">{feature.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 sm:py-32 bg-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]"></div>
        <div className="container mx-auto px-4 sm:px-6 relative z-10">
          <div className="text-center mb-16 sm:mb-24">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="inline-flex items-center px-4 py-2 bg-slate-100 text-slate-800 rounded-full text-sm font-semibold mb-6 border border-slate-200"
            >
              Testimonials
            </motion.div>
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-black mb-4 px-2 text-slate-900 tracking-tight"
            >
              Loved by Businesses Worldwide
            </motion.h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {testimonials.map((testimonial, index) => (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                key={index}
              >
                <Card className="h-full bg-white/50 backdrop-blur-sm hover:bg-white hover:shadow-[0_20px_50px_rgba(0,0,0,0.06)] transition-all duration-500 transform hover:-translate-y-2 border border-slate-100 rounded-3xl overflow-hidden">
                  <CardContent className="p-8 sm:p-10 relative">
                    <div className="absolute top-0 right-0 p-8 text-8xl text-slate-100 font-serif leading-none select-none -mt-4 opacity-50">"</div>
                    <div className="flex mb-6">
                      {[...Array(testimonial.rating)].map((_, i) => (
                        <Star key={i} className="h-5 w-5 fill-amber-400 text-amber-400 drop-shadow-sm" />
                      ))}
                    </div>
                    <p className="text-slate-700 mb-8 text-lg italic leading-relaxed relative z-10">"{testimonial.text}"</p>
                    <div className="flex items-center gap-4 mt-auto">
                      <div className="text-4xl flex-shrink-0 bg-slate-50 p-2 rounded-2xl border border-slate-100 shadow-sm">{testimonial.avatar}</div>
                      <div>
                        <div className="font-bold text-lg text-slate-900">{testimonial.name}</div>
                        <div className="text-sm text-slate-500 font-medium">{testimonial.role}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-20 sm:py-32 bg-gradient-to-b from-white via-slate-50 to-white relative overflow-visible">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-48 sm:w-96 h-48 sm:h-96 bg-blue-500/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
          <div className="absolute top-40 right-10 w-48 sm:w-96 h-48 sm:h-96 bg-purple-500/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
          <div className="absolute bottom-20 left-1/2 w-48 sm:w-96 h-48 sm:h-96 bg-pink-500/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000"></div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 relative z-10">
          <div className="text-center mb-16 sm:mb-24">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center px-4 py-2 bg-blue-50 text-blue-700 rounded-full text-sm font-semibold mb-6 border border-blue-100 shadow-sm"
            >
              <Sparkles className="inline h-4 w-4 mr-2 text-blue-500" />
              Simple, Transparent Pricing
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-black mb-6 px-2 text-slate-900 tracking-tight"
            >
              Choose the plan that <br className="hidden sm:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">fits your business</span>
            </motion.h2>
          </div>
          {/* Desktop Pricing Grid */}
          <div className="hidden lg:grid grid-cols-3 gap-8 max-w-6xl mx-auto pt-6">
            {plans.map((plan, index) => {
              const PlanIcon = plan.icon || Package;
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: index * 0.2 }}
                  whileHover={{ scale: 1.05, y: -10 }}
                  className="h-full relative"
                >
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-5 py-1.5 rounded-full text-xs font-bold shadow-xl z-30 whitespace-nowrap border border-white/20">
                      <Star className="inline h-3.5 w-3.5 mr-1" />
                      MOST POPULAR
                    </div>
                  )}

                  <Card className={`relative h-full overflow-hidden transition-all duration-500 rounded-3xl ${plan.popular ? 'border-2 border-purple-500 shadow-[0_30px_60px_rgba(168,85,247,0.15)] scale-105 z-10 bg-white' : 'border border-slate-200 shadow-lg hover:shadow-xl bg-slate-50/50'}`}>
                    {plan.popular && <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>}
                    <CardHeader className="text-center pt-10 pb-6 px-6">
                      <div className={`w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br ${plan.gradient} flex items-center justify-center shadow-lg transform -rotate-3 hover:rotate-0 transition-transform duration-300`}>
                        <PlanIcon className="h-8 w-8 text-white" />
                      </div>
                      <CardTitle className="text-2xl font-black mb-2 text-slate-900">{plan.name}</CardTitle>
                      <p className="text-slate-500 text-sm font-medium h-10">{plan.description}</p>
                      <div className="mt-6 mb-2">
                        <span className="text-5xl font-black text-slate-900 tracking-tight">{plan.price}</span>
                        <span className="text-slate-500 text-lg ml-1 font-semibold">{plan.period}</span>
                      </div>
                    </CardHeader>
                    <CardContent className="px-8 pb-10">
                      <ul className="space-y-4 mb-10">
                        {plan.features.map((feature: string, i: number) => (
                          <li key={i} className="flex items-start gap-3">
                            <div className="bg-emerald-100 p-1 rounded-full mt-0.5">
                              <CheckCircle className="h-3 w-3 text-emerald-600" />
                            </div>
                            <span className="text-slate-600 text-sm font-medium">{feature}</span>
                          </li>
                        ))}
                      </ul>
                      <Link href="/sign-up">
                        <Button className={`w-full py-6 text-lg font-bold rounded-xl transition-all duration-300 ${plan.popular ? 'bg-slate-900 hover:bg-slate-800 text-white shadow-xl hover:shadow-2xl hover:-translate-y-1' : 'bg-white border-2 border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50 shadow-sm hover:shadow-md'}`}>
                          Get Started Today
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Mobile Pricing Tabbed View */}
          <div className="lg:hidden">
            {/* Tab Selector */}
            <div className="flex p-1 bg-gray-100 rounded-2xl mb-8 max-w-sm mx-auto">
              {plans.map((plan, index) => (
                <button
                  key={index}
                  onClick={() => setActivePlanIndex(index)}
                  className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all duration-300 ${activePlanIndex === index ? 'bg-white text-blue-600 shadow-md' : 'text-gray-500'}`}
                >
                  {plan.name}
                </button>
              ))}
            </div>

            {/* Active Plan Content */}
            <motion.div
              key={activePlanIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className="relative"
            >
              {plans[activePlanIndex].popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-1 rounded-full text-[10px] font-black shadow-lg z-20 border border-white/20">
                  RECOMMENDED
                </div>
              )}
              <Card className="border-0 shadow-2xl bg-white overflow-hidden rounded-3xl">
                <div className={`h-2 bg-gradient-to-r ${plans[activePlanIndex].gradient}`}></div>
                <CardHeader className="text-center pt-8 pb-4">
                  <div className={`w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br ${plans[activePlanIndex].gradient} rotate-3 flex items-center justify-center shadow-lg`}>
                    {(() => {
                      const Icon = plans[activePlanIndex].icon || Package;
                      return <Icon className="h-8 w-8 text-white -rotate-3" />;
                    })()}
                  </div>
                  <CardTitle className="text-3xl font-black text-gray-900 mb-1">{plans[activePlanIndex].name}</CardTitle>
                  <p className="text-gray-500 text-sm font-medium">{plans[activePlanIndex].description}</p>
                </CardHeader>
                <CardContent className="px-6 pb-8">
                  <div className="text-center mb-8">
                    <span className="text-5xl font-black text-gray-900">{plans[activePlanIndex].price}</span>
                    <span className="text-gray-500 font-bold ml-1">{plans[activePlanIndex].period}</span>
                  </div>
                  <div className="space-y-4 mb-8">
                    {plans[activePlanIndex].features.map((feature: string, i: number) => (
                      <div key={i} className="flex items-center gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                        <div className="bg-green-100 p-1 rounded-full">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        </div>
                        <span className="text-sm font-bold text-gray-700">{feature}</span>
                      </div>
                    ))}
                  </div>
                  <Link href="/sign-up">
                    <Button className="w-full py-7 rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-lg font-black shadow-xl hover:shadow-2xl transition-all">
                      Choose {plans[activePlanIndex].name}
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="text-center mt-12"
          >
            <p className="text-gray-600 text-lg mb-4">
              <BadgeCheck className="inline h-5 w-5 text-green-500 mr-2" />
              All plans include 7-day free trial • No credit card required
            </p>
            <Link href="/pricing" className="text-blue-600 hover:text-blue-700 font-semibold mt-2 inline-flex items-center gap-2 group">
              View detailed pricing
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Comparison Table Section */}
      <section className="py-8 sm:py-12 md:py-16 lg:py-20 bg-gray-50">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center mb-8 sm:mb-12 md:mb-16">
            <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold mb-2 sm:mb-3 md:mb-4 px-2">Compare Plans</h2>
            <p className="text-sm sm:text-base md:text-lg text-gray-600 px-4">
              Find the perfect plan for your business needs
            </p>
          </div>
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              {/* Mobile: Card layout, Desktop: Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                    <tr>
                      <th className="px-4 sm:px-6 py-3 sm:py-4 text-left font-semibold text-sm sm:text-base">Feature</th>
                      <th className="px-4 sm:px-6 py-3 sm:py-4 text-center font-semibold text-sm sm:text-base">Basic</th>
                      <th className="px-4 sm:px-6 py-3 sm:py-4 text-center font-semibold bg-blue-700 text-sm sm:text-base">Standard</th>
                      <th className="px-4 sm:px-6 py-3 sm:py-4 text-center font-semibold text-sm sm:text-base">Premium</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      {
                        feature: 'Invoices per month',
                        basic: 'Unlimited',
                        standard: 'Unlimited',
                        premium: 'Unlimited'
                      },
                      {
                        feature: 'Clients',
                        basic: '50',
                        standard: 'Unlimited',
                        premium: 'Unlimited'
                      },
                      {
                        feature: 'Inventory Management',
                        basic: 'Basic',
                        standard: 'Advanced',
                        premium: 'Advanced'
                      },
                      {
                        feature: 'Smart Assistant',
                        basic: false,
                        standard: true,
                        premium: true
                      },
                      {
                        feature: 'Email Support',
                        basic: true,
                        standard: true,
                        premium: true
                      },
                      {
                        feature: 'Priority Support',
                        basic: false,
                        standard: true,
                        premium: true
                      },
                      {
                        feature: 'Dedicated Support',
                        basic: false,
                        standard: false,
                        premium: true
                      },
                      {
                        feature: 'White Label',
                        basic: false,
                        standard: false,
                        premium: true
                      },
                      {
                        feature: 'API Access',
                        basic: false,
                        standard: false,
                        premium: true
                      },
                      {
                        feature: 'Custom Branding',
                        basic: false,
                        standard: false,
                        premium: true
                      },
                    ].map((row, index) => (
                      <tr key={index} className={index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                        <td className="px-4 sm:px-6 py-3 sm:py-4 font-medium text-gray-900 text-sm sm:text-base">{row.feature}</td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                          {typeof row.basic === 'boolean' ? (
                            row.basic ? (
                              <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-500 mx-auto" />
                            ) : (
                              <span className="text-red-500 font-bold text-sm sm:text-base">✗</span>
                            )
                          ) : (
                            <span className="text-gray-700 text-sm sm:text-base">{row.basic}</span>
                          )}
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4 text-center bg-blue-50 font-semibold">
                          {typeof row.standard === 'boolean' ? (
                            row.standard ? (
                              <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-500 mx-auto" />
                            ) : (
                              <span className="text-red-500 font-bold text-sm sm:text-base">✗</span>
                            )
                          ) : (
                            <span className="text-gray-700 text-sm sm:text-base">{row.standard}</span>
                          )}
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                          {typeof row.premium === 'boolean' ? (
                            row.premium ? (
                              <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-500 mx-auto" />
                            ) : (
                              <span className="text-red-500 font-bold text-sm sm:text-base">✗</span>
                            )
                          ) : (
                            <span className="text-gray-700 text-sm sm:text-base">{row.premium}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Mobile Plan Comparison Explorer */}
              <div className="md:hidden">
                {/* Visual Tab Selection or Swipe Indicator could go here, but focusing on sleek list first */}
                <div className="flex bg-gray-50 p-2 gap-2 overflow-x-auto no-scrollbar py-4 border-b">
                  {['Basic', 'Standard', 'Premium'].map((plan, idx) => (
                    <button
                      key={plan}
                      onClick={() => setActiveComparisonIndex(idx)}
                      className={`whitespace-nowrap px-6 py-2 rounded-full text-xs font-black transition-all ${activeComparisonIndex === idx ? 'bg-blue-600 text-white shadow-lg scale-110' : 'bg-white text-gray-400 border'}`}
                    >
                      {plan}
                    </button>
                  ))}
                </div>
                <div className="p-4 space-y-3">
                  {[
                    { feature: 'Invoices', value: 'Unlimited' },
                    { feature: 'Clients', value: activeComparisonIndex === 0 ? '50' : 'Unlimited' },
                    { feature: 'Inventory', value: activeComparisonIndex === 0 ? 'Basic' : 'Advanced' },
                    { feature: 'Smart Assistant', value: activeComparisonIndex !== 0 },
                    { feature: 'Priority Support', value: activeComparisonIndex !== 0 },
                    { feature: 'White Label', value: activeComparisonIndex === 2 },
                    { feature: 'API Access', value: activeComparisonIndex === 2 },
                  ].map((item, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex items-center justify-between p-4 bg-white rounded-2xl border border-gray-100"
                    >
                      <span className="text-sm font-bold text-gray-500">{item.feature}</span>
                      {typeof item.value === 'boolean' ? (
                        item.value ? (
                          <div className="bg-green-100 p-1.5 rounded-full">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </div>
                        ) : (
                          <div className="bg-red-50 p-1.5 rounded-full">
                            <X className="h-4 w-4 text-red-300" />
                          </div>
                        )
                      ) : (
                        <span className="text-sm font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-lg">{item.value}</span>
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="text-center mt-6 sm:mt-8">
            <Link href="/sign-up" className="inline-block">
              <Button size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 sm:px-8 py-4 sm:py-5 md:py-6 text-base sm:text-lg font-semibold shadow-lg min-h-[48px] touch-manipulation w-full sm:w-auto">
                Get Started Today
                <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section className="py-8 sm:py-12 md:py-16 lg:py-20 bg-gradient-to-br from-gray-900 to-gray-800 text-white">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center mb-8 sm:mb-10 md:mb-12 lg:mb-16">
            <ShieldCheck className="h-10 w-10 sm:h-12 sm:w-12 md:h-14 md:w-14 lg:h-16 lg:w-16 mx-auto mb-3 sm:mb-4 md:mb-6 text-blue-400" />
            <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold mb-2 sm:mb-3 md:mb-4 px-2">Enterprise-Grade Security</h2>
            <p className="text-sm sm:text-base md:text-lg lg:text-xl text-gray-300 max-w-2xl mx-auto px-4">
              Your data is protected with bank-level encryption and compliance
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
            {[
              { title: '256-bit SSL Encryption', icon: Lock },
              { title: 'SOC 2 Compliant', icon: ShieldCheck },
              { title: 'GDPR Ready', icon: BadgeCheck },
              { title: 'Regular Backups', icon: Database },
            ].map((item, index) => {
              const Icon = item.icon;
              return (
                <div key={index} className="text-center p-4 sm:p-6 bg-white/10 rounded-lg sm:rounded-xl backdrop-blur-sm">
                  <Icon className="h-8 w-8 sm:h-9 sm:w-9 md:h-10 md:w-10 mx-auto mb-2 sm:mb-3 text-blue-400" />
                  <h3 className="font-semibold text-base sm:text-lg">{item.title}</h3>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-8 sm:py-12 md:py-16 lg:py-20 bg-white">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center mb-8 sm:mb-10 md:mb-12 lg:mb-16">
            <div className="inline-block px-3 sm:px-4 py-1.5 sm:py-2 bg-orange-100 text-orange-600 rounded-full text-xs sm:text-sm font-semibold mb-3 sm:mb-4">
              How It Works
            </div>
            <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold mb-2 sm:mb-3 md:mb-4 px-2">Get Started in 3 Simple Steps</h2>
            <p className="text-sm sm:text-base md:text-lg text-gray-600 max-w-2xl mx-auto px-4">
              Set up your account and start managing your business in minutes
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 md:gap-8 max-w-5xl mx-auto">
            {[
              { step: '1', title: 'Sign Up Free', description: 'Create your account in 30 seconds. No credit card required.', icon: User, color: 'from-blue-500 to-blue-600' },
              { step: '2', title: 'Connect Your Tools', description: 'Import your data or connect with existing services.', icon: Link2, color: 'from-purple-500 to-purple-600' },
              { step: '3', title: 'Start Managing', description: 'Create invoices, track expenses, and grow your business.', icon: Rocket, color: 'from-pink-500 to-pink-600' },
            ].map((item, index) => {
              const Icon = item.icon;
              return (
                <div key={index} className="relative">
                  <div className="text-center">
                    <div className={`inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br ${item.color} text-white mb-4 sm:mb-6 shadow-lg relative`}>
                      <Icon className="h-8 w-8 sm:h-10 sm:w-10" />
                      <div className="absolute -top-1.5 -right-1.5 sm:-top-2 sm:-right-2 bg-yellow-400 text-gray-900 rounded-full w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center font-bold text-xs sm:text-sm shadow-lg">
                        {item.step}
                      </div>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold mb-2 sm:mb-3">{item.title}</h3>
                    <p className="text-sm sm:text-base text-gray-600 px-2">{item.description}</p>
                  </div>
                  {index < 2 && (
                    <div className="hidden md:block absolute top-10 left-full w-full">
                      <ArrowRight className="h-8 w-8 text-gray-300 mx-auto" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section className="py-8 sm:py-12 md:py-16 lg:py-20 bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center mb-8 sm:mb-10 md:mb-12 lg:mb-16">
            <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold mb-2 sm:mb-3 md:mb-4 px-2">Perfect for Every Business</h2>
            <p className="text-sm sm:text-base md:text-lg text-gray-600 max-w-2xl mx-auto px-4">
              Whether you're a freelancer, agency, or enterprise, BlizFlow adapts to your needs
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
            {[
              { title: 'Freelancers', description: 'Manage clients, invoices, and projects effortlessly', icon: User, color: 'from-blue-500 to-blue-600' },
              { title: 'Small Business', description: 'Streamline operations and grow your business', icon: Building2, color: 'from-purple-500 to-purple-600' },
              { title: 'Agencies', description: 'Team collaboration and client management', icon: Briefcase, color: 'from-pink-500 to-pink-600' },
              { title: 'Enterprise', description: 'Scale with advanced features and integrations', icon: Award, color: 'from-orange-500 to-orange-600' },
            ].map((useCase, index) => {
              const Icon = useCase.icon;
              return (
                <Card key={index} className="hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border-0 shadow-lg">
                  <CardHeader className="text-center p-4 sm:p-6">
                    <div className={`inline-flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br ${useCase.color} text-white mb-3 sm:mb-4 mx-auto shadow-lg`}>
                      <Icon className="h-7 w-7 sm:h-8 sm:w-8" />
                    </div>
                    <CardTitle className="text-lg sm:text-xl mb-2">{useCase.title}</CardTitle>
                    <CardDescription className="text-sm sm:text-base">{useCase.description}</CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Integrations Section */}
      <section className="py-8 sm:py-12 md:py-16 lg:py-20 bg-white">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center mb-8 sm:mb-10 md:mb-12 lg:mb-16">
            <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold mb-2 sm:mb-3 md:mb-4 px-2">Integrates with Your Favorite Tools</h2>
            <p className="text-sm sm:text-base md:text-lg text-gray-600 px-4">
              Connect with 50+ popular services seamlessly
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3 sm:gap-4 md:gap-6">
            {[
              { name: 'Google Drive', icon: Cloud, color: 'text-blue-600' },
              { name: 'Stripe', icon: CreditCard, color: 'text-indigo-600' },
              { name: 'PayPal', icon: CreditCard, color: 'text-blue-500' },
              { name: 'Gmail', icon: Mail, color: 'text-red-600' },
              { name: 'Dropbox', icon: Cloud, color: 'text-blue-700' },
              { name: 'QuickBooks', icon: DollarSign, color: 'text-green-600' },
              { name: 'Calendly', icon: Calendar, color: 'text-blue-600' },
              { name: 'Slack', icon: Mail, color: 'text-purple-600' },
            ].map((integration, index) => {
              const Icon = integration.icon;
              return (
                <div key={index} className="flex flex-col items-center justify-center p-3 sm:p-4 md:p-6 bg-gray-50 rounded-lg sm:rounded-xl hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 border border-gray-100">
                  <Icon className={`h-8 w-8 sm:h-9 sm:w-9 md:h-10 md:w-10 ${integration.color} mb-2 sm:mb-3`} />
                  <span className="text-[10px] sm:text-xs text-center text-gray-700 font-medium leading-tight">{integration.name}</span>
                </div>
              );
            })}
          </div>
          <div className="text-center mt-8 sm:mt-10 md:mt-12">
            <Link href="/integrations" className="inline-block">
              <Button variant="outline" size="lg" className="border-2 min-h-[48px] text-base sm:text-lg px-6 sm:px-8 py-4 sm:py-5 touch-manipulation w-full sm:w-auto">
                View All Integrations
                <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-8 sm:py-12 md:py-16 lg:py-20 bg-gray-50">
        <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
          <div className="text-center mb-8 sm:mb-10 md:mb-12 lg:mb-16">
            <HelpCircle className="h-10 w-10 sm:h-12 sm:w-12 md:h-14 md:w-14 lg:h-16 lg:w-16 mx-auto mb-3 sm:mb-4 md:mb-6 text-blue-600" />
            <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold mb-2 sm:mb-3 md:mb-4 px-2">Frequently Asked Questions</h2>
            <p className="text-sm sm:text-base md:text-lg text-gray-600 px-4">
              Everything you need to know about BlizFlow
            </p>
          </div>
          <div className="space-y-3 sm:space-y-4">
            {[
              { question: 'How does the free trial work?', answer: 'Start with a 7-day free trial. No credit card required. Access all features during the trial period.' },
              { question: 'Can I cancel anytime?', answer: 'Yes, you can cancel your subscription at any time. No long-term contracts or cancellation fees.' },
              { question: 'What payment methods do you accept?', answer: 'We accept all major credit cards, PayPal, and bank transfers for annual plans.' },
              { question: 'Is my data secure?', answer: 'Absolutely. We use 256-bit SSL encryption, regular backups, and comply with SOC 2 and GDPR standards.' },
              { question: 'Do you offer customer support?', answer: 'Yes! We offer email support for all plans, priority support for Standard, and dedicated support for Premium.' },
              { question: 'Can I integrate with other tools?', answer: 'Yes, BlizFlow integrates with 50+ popular services including Stripe, PayPal, QuickBooks, and more.' },
              { question: 'Is there a mobile app?', answer: 'Yes! We have native iOS and Android apps available on the App Store and Google Play.' },
              { question: 'What happens to my data if I cancel?', answer: 'Your data is securely stored for 30 days after cancellation. You can export all your data at any time.' },
            ].map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div key={index} className="group">
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="w-full text-left p-5 sm:p-6 bg-white rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between gap-4 border border-transparent hover:border-blue-100"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${isOpen ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600'} transition-colors`}>
                        <HelpCircle className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <span className="font-bold text-gray-900 text-sm sm:text-base md:text-lg">{faq.question}</span>
                    </div>
                    {isOpen ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
                  </button>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="px-6 py-4 text-gray-600 text-sm sm:text-base leading-relaxed bg-blue-50/30 rounded-b-2xl -mt-2 border-x border-b border-blue-50"
                    >
                      {faq.answer}
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trust Badges Section */}
      <TrustedPartners />

      {/* Video Demo Section */}
      {mounted && videoConfig?.enabled !== false && (
        <section className="py-20 bg-gradient-to-br from-gray-900 to-gray-800 text-white">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <div className="inline-block px-4 py-2 bg-blue-500/20 text-blue-300 rounded-full text-sm font-semibold mb-4">
                  Watch Demo
                </div>
                <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
                  {videoConfig?.title || 'See BlizFlow in Action'}
                </h2>
                <p className="text-xl text-gray-300 mb-6">
                  {videoConfig?.description || 'Watch how businesses like yours are using BlizFlow to streamline operations, save time, and increase revenue.'}
                </p>
                <ul className="space-y-3 mb-8">
                  {[
                    'Complete invoice management in minutes',
                    'Automated automation and insights',
                    'Real-time analytics and reporting',
                    'Seamless client communication',
                  ].map((item, index) => (
                    <li key={index} className="flex items-center gap-3">
                      <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                {videoConfig?.youtubeVideoId && (
                  <a
                    href={`https://www.youtube.com/watch?v=${videoConfig.youtubeVideoId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-6 text-lg font-semibold">
                      <Play className="mr-2 h-5 w-5" />
                      Watch Full Demo
                    </Button>
                  </a>
                )}
              </div>
              <div className="relative">
                {videoConfig?.youtubeVideoId ? (
                  <div className="aspect-video bg-gray-900 rounded-2xl shadow-2xl overflow-hidden">
                    <iframe
                      src={`https://www.youtube.com/embed/${videoConfig.youtubeVideoId}`}
                      title="BlizFlow Demo Video"
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="aspect-video bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl shadow-2xl flex items-center justify-center">
                    <div className="text-center">
                      <div className="w-20 h-20 mx-auto mb-4 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                        <Play className="h-10 w-10 text-white ml-1" />
                      </div>
                      <p className="text-white/80 text-sm">Product Demo Video</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Detailed Features Section */}
      <section className="py-12 sm:py-16 md:py-20 bg-white">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center mb-10 sm:mb-12 md:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-3 sm:mb-4 px-4">Everything You Need to Succeed</h2>
            <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto px-4">
              Comprehensive tools for complete business management
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {[
              { title: 'Smart Invoice Generation', description: 'Automated invoice creation with automatic calculations and professional templates', icon: FileText, color: 'text-blue-600' },
              { title: 'Payment Processing', description: 'Accept payments via Stripe, PayPal, and bank transfers with automatic reconciliation', icon: CreditCard, color: 'text-green-600' },
              { title: 'Client Management', description: 'Complete CRM with contact history, notes, and communication tracking', icon: Users, color: 'text-purple-600' },
              { title: 'Inventory Tracking', description: 'Real-time stock levels, low stock alerts, and automated reordering', icon: Package, color: 'text-pink-600' },
              { title: 'Expense Management', description: 'Track expenses, categorize spending, and generate expense reports', icon: DollarSign, color: 'text-orange-600' },
              { title: 'Advanced Financial Analytics', description: 'Profit & loss, cash flow, tax reports, and custom analytics', icon: BarChart3, color: 'text-indigo-600' },
              { title: 'Time Tracking', description: 'Track billable hours, project time, and generate time reports', icon: Clock, color: 'text-blue-600' },
              { title: 'Project Management', description: 'Manage projects, tasks, deadlines, and team collaboration', icon: Briefcase, color: 'text-purple-600' },
              
              { title: 'Email Marketing', description: 'Create campaigns, track performance, and engage with customers', icon: Mail, color: 'text-red-600' },
              { title: 'Mobile App', description: 'Access your business data anywhere with iOS and Android apps', icon: Smartphone, color: 'text-blue-600' },
              { title: 'API Access', description: 'Integrate with your existing tools using our powerful API', icon: Link2, color: 'text-gray-600' },
            ].map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div key={index} className="flex gap-3 sm:gap-4 p-4 sm:p-5 md:p-6 bg-gray-50 rounded-lg sm:rounded-xl hover:bg-gray-100 transition-colors">
                  <div className={`flex-shrink-0 ${feature.color}`}>
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6 mt-0.5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-base sm:text-lg mb-1 sm:mb-2">{feature.title}</h4>
                    <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">{feature.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 sm:py-16 md:py-20 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white">
        <div className="container mx-auto px-4 sm:px-6 text-center">
          <Rocket className="h-12 w-12 sm:h-14 sm:w-14 md:h-16 md:w-16 mx-auto mb-4 sm:mb-6" />
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-3 sm:mb-4 px-4 text-shadow-glow">Ready to Transform Your Business?</h2>
          <p className="text-base sm:text-lg md:text-xl mb-6 sm:mb-8 text-blue-100 max-w-2xl mx-auto px-4">
            Join thousands of businesses using BlizFlow to streamline operations and boost productivity
          </p>
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center max-w-md sm:max-w-none mx-auto">
            <Link href="/sign-up" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto bg-white text-blue-600 hover:bg-blue-50 text-base sm:text-lg px-6 sm:px-8 py-5 sm:py-6 shadow-2xl min-h-[48px] touch-manipulation">
                Start Free Trial
                <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
              </Button>
            </Link>
            <Link href="/contact" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full sm:w-auto border-2 border-white text-white hover:bg-white/20 bg-white/10 backdrop-blur-sm text-base sm:text-lg px-6 sm:px-8 py-5 sm:py-6 min-h-[48px] touch-manipulation">
                Contact Sales
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
