'use client';

import { useState, useEffect } from 'react';
import NextImage from 'next/image';
import { motion, useScroll, useSpring } from 'framer-motion';
import {
  Users,
  Code,
  BarChart3,
  Briefcase,
  Zap,
  Heart,
  Shield,
  Rocket,
  TrendingUp,
  Palette,
  Megaphone,
  Database,
  Globe,
  FileText,
  Package,
  DollarSign,
  Bot,
  Cloud,
  Mail,
  Calendar,
  CreditCard,
  FolderKanban,
  Handshake,
  Wallet,
  FileStack,
  Search,
  UserPlus,
  UserCheck,
  KeyRound,
  Settings,
  Trash2,
  Info,
  Eye,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Layers,
  MousePointer2,
  Star,
  Mic,
  Smartphone,
  AlertCircle,
  Calculator
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function FeaturesPage() {
  const [mounted, setMounted] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const features = [
    {
      id: 'pos-retail',
      title: 'POS & Retail Systems',
      description: 'Streamline your physical storefront with our high-speed Point of Sale integration. Manage sales, inventory, and receipts in real-time.',
      icon: Package,
      image: '/images/features/pos_retail_dashboard_mockup_1766766892337.png',
      badge: 'v4.0 Live',
      gradient: 'from-blue-600 to-indigo-700',
      subFeatures: [
        { label: 'Cloud Receipts', icon: FileText },
        { label: 'Barcode Scanning', icon: Search },
        { label: 'Stock Alerts', icon: AlertCircle },
        { label: 'Multiple Outlets', icon: Globe }
      ]
    },
    {
      id: 'hr-payroll',
      title: 'HR & Automated Payroll',
      description: 'Manage your most valuable asset—your people. From automated payroll calculations to employee attendance tracking via face recognition.',
      icon: Users,
      image: '/images/features/hr_payroll_dashboard_mockup_1766766907632.png',
      badge: 'Enterprise',
      gradient: 'from-purple-600 to-pink-600',
      reversed: true,
      subFeatures: [
        { label: 'Attendance AI', icon: UserCheck },
        { label: 'Tax Automation', icon: Calculator },
        { label: 'Employee Portal', icon: ExternalLink },
        { label: 'Achievement Tracking', icon: Star }
      ]
    },
    {
      id: 'ai-insights',
      title: 'Business Intelligence AI',
      description: 'Leverage our proprietary AI models to gain deep insights into your business performance, predicted trends, and automated report generation.',
      icon: Bot,
      image: '/images/features/ai_insights_visualization_mockup_v2_1766766927320.png',
      badge: 'AI Powered',
      gradient: 'from-emerald-600 to-teal-700',
      subFeatures: [
        { label: 'Trend Prediction', icon: TrendingUp },
        { label: 'Smart Summaries', icon: Sparkles },
        { label: 'Custom Reports', icon: BarChart3 },
        { label: 'Voice Assistant', icon: Mic }
      ]
    },
    {
      id: 'online-store',
      title: 'Dynamic Online Store',
      description: 'Launch your branded e-commerce platform in minutes. Fully integrated with your inventory and POS for a true omnichannel experience.',
      icon: Globe,
      image: '/images/features/online_store_storefront_mockup_v2_1766766941375.png',
      badge: 'Global CDN',
      gradient: 'from-orange-500 to-red-600',
      reversed: true,
      subFeatures: [
        { label: 'SEO Management', icon: Rocket },
        { label: 'Custom Domains', icon: Globe },
        { label: 'Mobile Shopping', icon: Smartphone },
        { label: 'Secure Checkout', icon: Shield }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-white flex flex-col selection:bg-blue-100">
      <Header />

      {/* Scroll Progress Bar */}
      <motion.div className="fixed top-0 left-0 right-0 h-1.5 bg-blue-600 z-[100] origin-left" style={{ scaleX }} />

      <main className="flex-1">

        {/* Cinematic Hero */}
        <section className="relative pt-32 pb-48 md:pt-48 md:pb-64 overflow-hidden bg-slate-950 text-white">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,rgba(59,130,246,0.15),transparent_70%)]" />
            <div className="absolute bottom-0 right-0 w-[800px] h-[800px] bg-blue-600/10 blur-[150px] rounded-full translate-x-1/3 translate-y-1/3" />
            <div className="absolute top-1/2 left-0 w-[600px] h-[600px] bg-purple-600/10 blur-[150px] rounded-full -translate-x-1/2" />
          </div>

          <div className="container mx-auto px-4 relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="max-w-4xl mx-auto text-center"
            >
              <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/5 border border-white/10 text-blue-400 mb-10 backdrop-blur-md">
                <Layers className="h-4 w-4" />
                <span className="text-xs font-black uppercase tracking-[0.3em]">Platform Architecture</span>
              </div>
              <h1 className="text-6xl md:text-9xl font-black tracking-tighter mb-12 leading-[0.85]">
                Engineering <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-br from-blue-400 via-indigo-400 to-purple-500 italic">Tomorrow.</span>
              </h1>
              <p className="text-xl md:text-3xl text-slate-400 font-medium max-w-3xl mx-auto leading-relaxed mb-16">
                A unified ecosystem of business tools designed to handle every facet of your growing enterprise with elegance and speed.
              </p>

              <div className="flex flex-wrap justify-center gap-6">
                <button className="px-10 py-5 rounded-[2rem] bg-white text-slate-950 font-black text-lg hover:bg-white shadow-[0_0_50px_rgba(255,255,255,0.15)] hover:scale-105 active:scale-95 transition-all">
                  Request Demo
                </button>
                <div className="flex flex-col items-center justify-center p-4">
                  <span className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mb-2">SCROLL TO EXPLORE</span>
                  <div className="w-px h-12 bg-gradient-to-b from-blue-500 to-transparent" />
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Feature Blocks Section */}
        <section className="py-32 space-y-32 md:space-y-64">
          {features.map((feature, idx) => (
            <div key={feature.id} id={feature.id} className="container mx-auto px-4">
              <div className={`flex flex-col lg:flex-row items-center gap-16 md:gap-32 ${feature.reversed ? 'lg:flex-row-reverse' : ''}`}>

                {/* Visual Side */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.6 }}
                  className="flex-1 w-full"
                >
                  <div className={`relative aspect-[4/3] md:aspect-video rounded-[3rem] bg-slate-50 shadow-2xl overflow-hidden border border-slate-100 flex items-center justify-center`}>
                    {feature.image ? (
                      <NextImage
                        src={feature.image}
                        alt={feature.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    ) : (
                      <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-5`} />
                    )}

                    {/* Glassmorphism Badge */}
                    <div className="absolute top-8 right-8 z-30">
                      <div className="px-4 py-2 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 text-white text-[10px] font-black uppercase tracking-widest shadow-2xl">
                        {feature.badge}
                      </div>
                    </div>

                    {/* Decorative "Things" - UI Elements */}
                    <div className="absolute inset-0 z-20 pointer-events-none p-12">
                      <div className="w-full h-full border border-white/10 rounded-[2rem] flex flex-col justify-end gap-4">
                        <motion.div
                          animate={{ x: [0, 5, 0] }}
                          transition={{ duration: 3, repeat: Infinity }}
                          className="w-32 h-2 bg-white/20 rounded-full"
                        />
                        <div className="w-20 h-2 bg-white/10 rounded-full mb-8" />
                      </div>
                    </div>

                    {/* Floating Decorative Elements */}
                    <div className="absolute top-12 left-12 p-4 rounded-2xl bg-white/80 backdrop-blur-md border border-white/20 animate-bounce delay-700 shadow-xl z-20">
                      <MousePointer2 className="h-6 w-6 text-blue-600" />
                    </div>
                    <div className="absolute bottom-12 right-12 p-4 rounded-2xl bg-white/80 backdrop-blur-md border border-white/20 animate-bounce shadow-xl z-20">
                      <Zap className="h-6 w-6 text-amber-500" />
                    </div>
                  </div>
                </motion.div>

                {/* Content Side */}
                <motion.div
                  initial={{ opacity: 0, x: feature.reversed ? -50 : 50 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="flex-1 space-y-10"
                >
                  <div className={`inline-flex p-4 rounded-3xl bg-gradient-to-br ${feature.gradient} text-white shadow-xl mb-4`}>
                    <feature.icon className="h-8 w-8" />
                  </div>
                  <h2 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter leading-[0.9]">
                    {feature.title}
                  </h2>
                  <p className="text-xl text-slate-500 font-medium leading-relaxed max-w-xl">
                    {feature.description}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6">
                    {feature.subFeatures.map((sub, i) => (
                      <div key={i} className="flex items-center gap-4 p-5 rounded-2xl bg-slate-50 hover:bg-white border border-transparent hover:border-slate-100 hover:shadow-md transition-all group/sub">
                        <div className={`p-2 rounded-xl bg-white shadow-sm text-slate-400 group-hover/sub:text-blue-600 transition-colors`}>
                          <sub.icon className="h-5 w-5" />
                        </div>
                        <span className="font-bold text-slate-700 tracking-tight">{sub.label}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-8">
                    <button className="flex items-center gap-3 font-black text-blue-600 hover:gap-5 transition-all uppercase tracking-widest text-xs">
                      Explore Technical Specs <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>

              </div>
            </div>
          ))}
        </section>

        {/* Global Infrastructure Section */}
        <section className="py-48 bg-slate-50 border-y border-slate-100 overflow-hidden relative">
          <div className="container mx-auto px-4 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-20 items-center">
              <div className="lg:col-span-5 space-y-8">
                <h2 className="text-5xl md:text-6xl font-black text-slate-900 tracking-tighter leading-none">
                  Built on a <br />
                  <span className="text-blue-600">Global Nervous System.</span>
                </h2>
                <p className="text-lg text-slate-500 font-medium leading-relaxed">
                  Our architecture is distributed across 30+ regions globally, ensuring sub-100ms latency for your retail operations and real-time AI processing.
                </p>
                <div className="space-y-4">
                  <div className="flex items-center gap-4 text-slate-900 font-black tracking-tight border-b border-slate-200 pb-4">
                    <Cloud className="h-6 w-6 text-blue-600" /> Multi-Cloud Redundancy
                  </div>
                  <div className="flex items-center gap-4 text-slate-900 font-black tracking-tight border-b border-slate-200 pb-4">
                    <Shield className="h-6 w-6 text-emerald-600" /> End-to-End Encryption
                  </div>
                  <div className="flex items-center gap-4 text-slate-900 font-black tracking-tight pb-4">
                    <Zap className="h-6 w-6 text-amber-500" /> Real-time Data Sync
                  </div>
                </div>
              </div>
              <div className="lg:col-span-7">
                <div className="relative aspect-square w-full max-w-[600px] mx-auto bg-white rounded-[4rem] shadow-2xl border border-slate-100 flex items-center justify-center overflow-hidden">
                  {/* Subtle Background Orbital Rings - matching reference precisely */}
                  <div className="absolute inset-[15%] border-[2px] border-slate-100 rounded-full opacity-60" />
                  <div className="absolute inset-[15%] border-[2px] border-slate-100 rounded-full rotate-45 scale-x-[0.45] opacity-60" />
                  <div className="absolute inset-[15%] border-[2px] border-slate-100 rounded-full -rotate-45 scale-x-[0.45] opacity-60" />

                  {/* Central Rocket with soft blue glow */}
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="relative z-10"
                  >
                    <div className="h-28 w-28 bg-blue-50/50 rounded-full flex items-center justify-center relative shadow-sm">
                      {/* Inner glow effect */}
                      <div className="absolute inset-0 bg-blue-600/5 blur-xl rounded-full" />
                      <Rocket className="h-10 w-10 text-blue-600 relative z-10" />
                    </div>
                  </motion.div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="py-24">
          <div className="container mx-auto px-4 max-w-6xl">
            <Card className="border-none bg-gradient-to-br from-slate-900 to-indigo-950 rounded-[4rem] p-12 md:p-32 text-center text-white shadow-2xl relative overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(59,130,246,0.3),transparent_70%)]" />
              <div className="relative z-10">
                <h2 className="text-5xl md:text-8xl font-black mb-10 tracking-tighter">Ready to experience <br />the evolution?</h2>
                <div className="flex flex-wrap justify-center gap-6">
                  <button className="px-12 py-6 rounded-[2.5rem] bg-blue-600 text-white font-black text-xl hover:bg-blue-500 shadow-xl shadow-blue-500/20 active:scale-95 transition-all">
                    Start Free Trial
                  </button>
                  <button className="px-12 py-6 rounded-[2.5rem] bg-white/5 border border-white/10 text-white font-black text-xl hover:bg-white/10 transition-all">
                    Contact Sales
                  </button>
                </div>
              </div>
            </Card>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}

