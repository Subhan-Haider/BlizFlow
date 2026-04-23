'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RefreshCw, ShieldCheck, CheckCircle2, XCircle, Mail, HelpCircle, Clock, Zap, ArrowRight, Wallet, BadgePercent, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function RefundPolicyPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  const fadeIn = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5 }
  };

  const sections = [
    { id: 'guarantee', label: '30-Day Guarantee', icon: ShieldCheck },
    { id: 'eligibility', label: 'Eligibility', icon: CheckCircle2 },
    { id: 'non-refundable', label: 'Excluded Items', icon: XCircle },
    { id: 'process', label: 'Refund Process', icon: RefreshCw },
    { id: 'cancellation', label: 'Cancellation', icon: Zap },
    { id: 'contact', label: 'Contact Support', icon: Mail },
  ];

  return (
    <div className="min-h-screen bg-slate-50/50">
      <Header />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-teal-600 via-emerald-600 to-emerald-800 text-white py-24 md:py-32">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 -right-1/4 w-1/2 h-1/2 bg-emerald-400/20 blur-[120px] rounded-full"></div>
          <div className="absolute bottom-0 -left-1/4 w-1/2 h-1/2 bg-teal-400/20 blur-[120px] rounded-full"></div>
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto text-center"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-emerald-50 mb-8">
              <RefreshCw className="h-4 w-4" />
              <span className="text-sm font-bold uppercase tracking-widest">Client Satisfaction</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-black mb-8 tracking-tighter">
              Refund <span className="text-emerald-200 italic">Policy</span>
            </h1>
            <p className="text-xl md:text-2xl text-emerald-50/90 leading-relaxed mb-10 max-w-2xl mx-auto font-medium">
              We stand behind our platform. If you're not satisfied, we'll make it right.
            </p>
            <div className="flex items-center justify-center gap-2 text-emerald-200/80">
              <Clock className="h-4 w-4" />
              <span className="text-sm font-semibold">Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-24 relative -mt-16 z-20">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">

            {/* Sidebar Navigation */}
            <aside className="hidden lg:block lg:col-span-3 space-y-6">
              <div className="sticky top-24">
                <nav className="space-y-1 p-2 bg-white rounded-[2rem] shadow-sm border border-slate-100">
                  {sections.map((section) => (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 transition-all group"
                    >
                      <section.icon className="h-4 w-4 text-slate-300 group-hover:text-emerald-500 transition-colors" />
                      {section.label}
                    </a>
                  ))}
                </nav>

                <Card className="mt-8 border-none shadow-xl bg-emerald-950 text-white overflow-hidden rounded-[2.5rem] relative">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <BadgePercent className="h-24 w-24" />
                  </div>
                  <CardContent className="p-8 relative z-10">
                    <h3 className="font-black text-xl mb-4 leading-tight">Trust Policy</h3>
                    <p className="text-xs text-emerald-400 font-bold uppercase tracking-widest mb-4">Tier 1 Support</p>
                    <p className="text-sm text-emerald-100/60 mb-8 leading-relaxed font-medium">
                      Our financial team reviews all requests within 48 business hours.
                    </p>
                    <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                      <p className="text-[10px] font-mono text-emerald-400 text-center">AUTH_REFUND_ACTIVE</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </aside>

            {/* Main Content */}
            <main className="lg:col-span-9 space-y-12">

              {/* Guarantee Section */}
              <motion.section {...fadeIn} id="guarantee" className="bg-white rounded-[3rem] p-8 md:p-14 shadow-sm border border-slate-100 overflow-hidden relative group">
                <div className="absolute top-0 right-0 h-full w-2 bg-emerald-500" />
                <div className="max-w-2xl">
                  <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-600 w-fit mb-8 group-hover:scale-110 transition-transform">
                    <ShieldCheck className="h-8 w-8" />
                  </div>
                  <h2 className="text-4xl font-black text-slate-900 mb-6 tracking-tight">30-Day Money-Back Guarantee</h2>
                  <p className="text-slate-600 leading-relaxed text-lg font-medium mb-8">
                    We offer a 30-day money-back guarantee for new subscriptions. If you are not satisfied with BlizFlow within your first month, you're entitled to a full refund.
                  </p>
                  <div className="flex flex-wrap gap-4">
                    {['Basic Plans', 'Standard Tier', 'Annual Subscriptions'].map((plan) => (
                      <div key={plan} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-50 border border-slate-100 text-slate-500 text-xs font-bold uppercase">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        {plan}
                      </div>
                    ))}
                  </div>
                </div>
              </motion.section>

              {/* Eligibility & Non-Refundable */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <motion.section {...fadeIn} id="eligibility" className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-slate-100">
                  <h3 className="text-2xl font-bold text-slate-900 mb-6">Eligibility Criteria</h3>
                  <ul className="space-y-4">
                    {[
                      'Request within 30 days of initial sub',
                      'No terms of service violations',
                      'Valid reasoning for the request',
                      'Good-faith usage of features'
                    ].map((item, i) => (
                      <li key={i} className="flex items-start gap-4">
                        <div className="h-6 w-6 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        </div>
                        <span className="text-slate-600 font-medium leading-tight">{item}</span>
                      </li>
                    ))}
                  </ul>
                </motion.section>

                <motion.section {...fadeIn} id="non-refundable" className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-slate-100">
                  <h3 className="text-2xl font-bold text-slate-900 mb-6">Non-Refundable Items</h3>
                  <ul className="space-y-4">
                    {[
                      'Renewals beyond first subscription',
                      'One-time add-on purchases',
                      'Services used after termination',
                      'Requests post 30-day window'
                    ].map((item, i) => (
                      <li key={i} className="flex items-start gap-4">
                        <div className="h-6 w-6 rounded-full bg-red-50 flex items-center justify-center shrink-0 mt-0.5">
                          <XCircle className="h-4 w-4 text-red-500" />
                        </div>
                        <span className="text-slate-500 font-medium leading-tight italic">{item}</span>
                      </li>
                    ))}
                  </ul>
                </motion.section>
              </div>

              {/* Refund Process */}
              <motion.section {...fadeIn} id="process" className="bg-slate-900 rounded-[3rem] p-8 md:p-14 text-white shadow-xl relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-tr from-emerald-600/20 to-transparent"></div>
                <div className="relative z-10 flex flex-col md:flex-row gap-12 items-center">
                  <div className="flex-1">
                    <h2 className="text-3xl font-black mb-8">How to Request</h2>
                    <div className="space-y-6">
                      {[
                        { s: 'Contact', d: 'Email refunds@blizflow.online' },
                        { s: 'Details', d: 'Include account ID and reason.' },
                        { s: 'Review', d: 'Wait 5-10 days for verification.' }
                      ].map((step, i) => (
                        <div key={i} className="flex items-center gap-6 group">
                          <div className="h-12 w-12 rounded-2xl bg-white/10 flex items-center justify-center font-black group-hover:bg-emerald-500 transition-colors">
                            {i + 1}
                          </div>
                          <div>
                            <h4 className="font-bold text-white tracking-widest uppercase text-xs mb-1">{step.s}</h4>
                            <p className="text-slate-400 font-medium">{step.d}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="w-full md:w-64 p-8 bg-white/5 rounded-3xl backdrop-blur-md border border-white/10 text-center">
                    <Wallet className="h-12 w-12 mx-auto mb-4 text-emerald-400" />
                    <h4 className="font-black text-xl mb-2">Prorated</h4>
                    <p className="text-xs text-slate-400 leading-relaxed font-medium">Partial refunds available for annual cancellations mid-term.</p>
                  </div>
                </div>
              </motion.section>

              {/* Cancellation Policy */}
              <motion.section {...fadeIn} id="cancellation" className="bg-white rounded-[2.5rem] p-10 md:p-14 shadow-sm border border-slate-100">
                <div className="flex flex-col md:flex-row justify-between items-start gap-12">
                  <div className="max-w-xl">
                    <h2 className="text-3xl font-bold text-slate-900 mb-6">Cancellation Policy</h2>
                    <p className="text-slate-600 leading-relaxed text-lg mb-8">
                      You may cancel your subscription at any time via your account settings. Future billing will stop immediately, and you'll retain access until the end of the period.
                    </p>
                    <div className="inline-flex items-center gap-3 text-emerald-600 font-black uppercase tracking-tighter hover:gap-4 transition-all cursor-pointer">
                      <span>View Account Settings</span>
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 space-y-4 min-w-[240px]">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Methods</h4>
                    <ul className="space-y-2">
                      <li className="text-sm font-bold text-slate-700 flex items-center gap-2">
                        <ChevronRight className="h-4 w-4 text-emerald-500" /> Dash Settings
                      </li>
                      <li className="text-sm font-bold text-slate-700 flex items-center gap-2">
                        <ChevronRight className="h-4 w-4 text-emerald-500" /> Support Ticket
                      </li>
                      <li className="text-sm font-bold text-slate-700 flex items-center gap-2">
                        <ChevronRight className="h-4 w-4 text-emerald-500" /> Email Support
                      </li>
                    </ul>
                  </div>
                </div>
              </motion.section>

              {/* Contact Us */}
              <motion.section {...fadeIn} id="contact" className="text-center pt-8">
                <Card className="border-none shadow-2xl bg-white rounded-[3rem] p-12 md:p-20 relative overflow-hidden">
                  <div className="absolute inset-0 bg-emerald-50 opacity-50"></div>
                  <div className="relative z-10 text-center max-w-xl mx-auto">
                    <HelpCircle className="h-12 w-12 mx-auto mb-8 text-emerald-600" />
                    <h2 className="text-4xl font-black text-slate-900 mb-4 tracking-tighter">Still have questions?</h2>
                    <p className="text-slate-500 text-lg mb-12 font-medium">If something isn't clear, our team is happy to discuss your specific situation.</p>

                    <div className="flex flex-col sm:flex-row justify-center gap-4">
                      <a href="mailto:refunds@blizflow.online" className="px-8 py-5 rounded-[2rem] bg-emerald-600 text-white font-black shadow-xl shadow-emerald-200 hover:scale-105 active:scale-95 transition-all inline-block">
                        Email Support
                      </a>
                      <a href="/support" className="px-8 py-5 rounded-[2rem] bg-white text-emerald-700 border-2 border-emerald-100 font-black hover:bg-emerald-50 transition-all inline-block">
                        Support Center
                      </a>
                    </div>
                  </div>
                </Card>
              </motion.section>

            </main>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
