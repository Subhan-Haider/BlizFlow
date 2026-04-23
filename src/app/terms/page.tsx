'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Gavel, UserCheck, CreditCard, ShieldAlert, Zap, BookOpen, AlertCircle, Scale, Mail, ChevronRight, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function TermsOfServicePage() {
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
    { id: 'acceptance', label: '1. Acceptance', icon: Gavel },
    { id: 'license', label: '2. Use License', icon: BookOpen },
    { id: 'registration', label: '3. Registration', icon: UserCheck },
    { id: 'billing', label: '4. Billing', icon: CreditCard },
    { id: 'prohibited', label: '6. Prohibited Use', icon: ShieldAlert },
    { id: 'liability', label: '9. Liability', icon: Scale },
    { id: 'contact', label: '14. Contact', icon: Mail },
  ];

  return (
    <div className="min-h-screen bg-slate-50/50">
      <Header />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-900 text-white py-24 md:py-32">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 -left-1/4 w-1/2 h-1/2 bg-blue-500/10 blur-[120px] rounded-full"></div>
          <div className="absolute bottom-0 -right-1/4 w-1/2 h-1/2 bg-indigo-500/10 blur-[120px] rounded-full"></div>
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto text-center"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 backdrop-blur-md border border-white/10 text-indigo-200 mb-8">
              <FileText className="h-4 w-4" />
              <span className="text-sm font-semibold tracking-wide uppercase">Legal Agreement</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-black mb-8 tracking-tighter">
              Terms of <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">Service</span>
            </h1>
            <p className="text-xl md:text-2xl text-slate-300 leading-relaxed mb-10 max-w-2xl mx-auto">
              Welcome to BlizFlow. Please review the rules and guidelines that govern your use of our platform.
            </p>
            <div className="flex items-center justify-center gap-2 text-slate-400 font-medium">
              <Clock className="h-4 w-4" />
              <span>Effective: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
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
                <nav className="space-y-1 p-2 bg-white rounded-3xl shadow-sm border border-slate-100">
                  {sections.map((section) => (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold text-slate-500 hover:bg-slate-50 hover:text-blue-600 transition-all group"
                    >
                      <section.icon className="h-4 w-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
                      {section.label}
                    </a>
                  ))}
                </nav>

                <Card className="mt-8 border-none shadow-2xl bg-[#0F172A] text-white overflow-hidden rounded-[2rem]">
                  <CardContent className="p-8">
                    <div className="bg-blue-600 h-1 w-12 mb-6 rounded-full"></div>
                    <h3 className="font-black text-xl mb-4 leading-tight">Need Support?</h3>
                    <p className="text-sm text-slate-400 mb-8 leading-relaxed">
                      If you have questions regarding these terms, our legal team is available for clarification.
                    </p>
                    <a href="mailto:legal@blizflow.online" className="inline-flex items-center gap-2 text-blue-400 font-bold text-sm hover:text-blue-300 transition-colors">
                      Contact Legal <ChevronRight className="h-4 w-4" />
                    </a>
                  </CardContent>
                </Card>
              </div>
            </aside>

            {/* Main Content */}
            <main className="lg:col-span-9 space-y-10">

              {/* Acceptance of Terms */}
              <motion.section {...fadeIn} id="acceptance" className="bg-white rounded-[3rem] p-8 md:p-14 shadow-sm border border-slate-100">
                <h2 className="text-4xl font-black text-slate-900 mb-8 flex items-center gap-4">
                  <span className="text-slate-200 text-5xl italic">01.</span> Acceptance
                </h2>
                <p className="text-slate-600 leading-relaxed text-lg font-medium">
                  By accessing and using BlizFlow ("the Service"), you accept and agree to be bound by the terms and provisions of this agreement. Our platform is designed to provide high-end business tools, and your usage constitutes a professional agreement with our standards.
                </p>
              </motion.section>

              {/* License & Registration */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <motion.section {...fadeIn} id="license" className="bg-white rounded-[2.5rem] p-8 md:p-10 shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                  <div className="p-4 rounded-2xl bg-blue-50 text-blue-600 w-fit mb-6">
                    <BookOpen className="h-8 w-8" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-4">2. Use License</h3>
                  <p className="text-slate-500 text-sm leading-relaxed mb-6">
                    Permission is granted for personal, non-commercial transitory viewing only. This is a license grant, not a transfer of title.
                  </p>
                  <ul className="space-y-3 text-sm text-slate-600 font-bold">
                    <li className="flex items-center gap-2"><div className="h-1.5 w-1.5 rounded-full bg-blue-500" /> No reverse engineering</li>
                    <li className="flex items-center gap-2"><div className="h-1.5 w-1.5 rounded-full bg-blue-500" /> No commercial copying</li>
                    <li className="flex items-center gap-2"><div className="h-1.5 w-1.5 rounded-full bg-blue-500" /> No watermark removal</li>
                  </ul>
                </motion.section>

                <motion.section {...fadeIn} id="registration" className="bg-white rounded-[2.5rem] p-8 md:p-10 shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                  <div className="p-4 rounded-2xl bg-indigo-50 text-indigo-600 w-fit mb-6">
                    <UserCheck className="h-8 w-8" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-4">3. Registration</h3>
                  <p className="text-slate-500 text-sm leading-relaxed mb-6">
                    Account security is a mutual responsibility. You agree to provide accurate information and maintain your credentials safely.
                  </p>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-4">
                    <AlertCircle className="h-5 w-5 text-indigo-600 shrink-0" />
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Security first policy active</span>
                  </div>
                </motion.section>
              </div>

              {/* Billing */}
              <motion.section {...fadeIn} id="billing" className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[3rem] p-8 md:p-14 text-white shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-12 opacity-10">
                  <CreditCard className="h-64 w-64" />
                </div>
                <div className="relative z-10">
                  <h2 className="text-3xl font-black mb-8">4. Subscription & Billing</h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {[
                      { t: 'Auto-Renewal', d: 'Subscriptions renew automatically unless cancelled.' },
                      { t: 'Transparent Pricing', d: 'Price changes are notified 30 days in advance.' },
                      { t: 'Advance Billing', d: 'Plans are charged monthly or annually in advance.' }
                    ].map((item, i) => (
                      <div key={i} className="space-y-2">
                        <h4 className="font-bold text-blue-200 text-sm italic">FEATURE 0{i + 1}</h4>
                        <h5 className="font-black text-xl">{item.t}</h5>
                        <p className="text-blue-100/70 text-sm leading-relaxed">{item.d}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.section>

              {/* Prohibited */}
              <motion.section {...fadeIn} id="prohibited" className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-sm border border-slate-100">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-3xl font-bold text-slate-900">6. Prohibited Behavior</h2>
                  <ShieldAlert className="h-10 w-10 text-red-500 opacity-20" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                  {[
                    'Illegal data transmission',
                    'Impersonating staff or users',
                    'Viral or malicious code entry',
                    'System restriction interference',
                    'Copyright infringement',
                    'Automated scraping/extraction'
                  ].map((text, i) => (
                    <div key={i} className="flex items-center gap-4 py-3 border-b border-slate-50 last:border-0">
                      <Zap className="h-4 w-4 text-amber-500 fill-amber-500" />
                      <span className="text-slate-600 font-bold text-sm uppercase tracking-tight">{text}</span>
                    </div>
                  ))}
                </div>
              </motion.section>

              {/* Intellectual Property & Liability */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                <motion.section {...fadeIn} className="md:col-span-12 lg:col-span-7 bg-white rounded-[2.5rem] p-10 shadow-sm border border-slate-100">
                  <h3 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
                    <FileText className="h-6 w-6 text-blue-600" />
                    Proprietary Rights
                  </h3>
                  <p className="text-slate-600 leading-relaxed font-medium">
                    The Service and its original content, features, and functionality are owned by BlizFlow and are protected by international copyright and intellectual property laws. All trademarks and logos are reserved.
                  </p>
                </motion.section>

                <motion.section {...fadeIn} id="liability" className="md:col-span-12 lg:col-span-5 bg-slate-950 rounded-[2.5rem] p-10 text-white flex flex-col justify-center">
                  <Scale className="h-10 w-10 text-blue-500 mb-6" />
                  <h3 className="text-2xl font-bold mb-4">Limitation of Liability</h3>
                  <p className="text-slate-400 text-sm leading-relaxed italic">
                    "We are not liable for indirect, incidental, or consequential losses resulting from your use of the platform."
                  </p>
                </motion.section>
              </div>

              {/* Final Contact */}
              <motion.section {...fadeIn} id="contact" className="bg-white rounded-[3rem] p-10 border-2 border-slate-100 text-center">
                <div className="max-w-xl mx-auto">
                  <div className="inline-flex p-4 rounded-3xl bg-slate-50 text-slate-400 mb-8 border border-slate-100">
                    <Mail className="h-10 w-10" />
                  </div>
                  <h2 className="text-3xl font-black text-slate-900 mb-4">Legal Clarity</h2>
                  <p className="text-slate-500 font-bold mb-10 uppercase tracking-widest text-sm italic">Final Contact Information</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 rounded-[2rem] p-6 border border-slate-100">
                    <div className="p-4">
                      <p className="text-xs font-black text-slate-400 uppercase mb-2">Legal Enquiries</p>
                      <p className="text-blue-600 font-black text-lg">legal@blizflow.online</p>
                    </div>
                    <div className="p-4 border-t md:border-t-0 md:border-l border-slate-200">
                      <p className="text-xs font-black text-slate-400 uppercase mb-2">Platform Support</p>
                      <p className="text-indigo-600 font-black text-lg">support@blizflow.online</p>
                    </div>
                  </div>
                </div>
              </motion.section>

            </main>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
