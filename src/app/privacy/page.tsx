'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Eye, Lock, FileText, Globe, Clock, ChevronRight, Info, Mail, UserCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function PrivacyPolicyPage() {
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
    { id: 'introduction', label: '1. Introduction', icon: Info },
    { id: 'collection', label: '2. Information We Collect', icon: Eye },
    { id: 'usage', label: '3. How We Use Information', icon: UserCheck },
    { id: 'sharing', label: '4. Sharing & Disclosure', icon: Globe },
    { id: 'security', label: '5. Data Security', icon: Lock },
    { id: 'retention', label: '6. Data Retention', icon: Clock },
    { id: 'rights', label: '7. Your Rights', icon: Shield },
    { id: 'contact', label: '12. Contact Us', icon: Mail },
  ];

  return (
    <div className="min-h-screen bg-slate-50/50">
      <Header />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-700 via-blue-700 to-cyan-800 text-white py-24 md:py-32">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 -right-1/4 w-1/2 h-1/2 bg-blue-500/20 blur-[120px] rounded-full"></div>
          <div className="absolute bottom-0 -left-1/4 w-1/2 h-1/2 bg-cyan-500/20 blur-[120px] rounded-full"></div>
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto text-center"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-blue-100 mb-8">
              <Shield className="h-4 w-4" />
              <span className="text-sm font-medium">Safe & Secure</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold mb-8 tracking-tight">
              Privacy Policy
            </h1>
            <p className="text-xl md:text-2xl text-blue-100/90 leading-relaxed mb-10 max-w-2xl mx-auto">
              Your trust is our most valuable asset. Here is how we protect your personal and business data.
            </p>
            <div className="flex items-center justify-center gap-2 text-blue-200/80">
              <Clock className="h-4 w-4" />
              <span className="text-sm">Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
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
                <nav className="space-y-1">
                  {sections.map((section) => (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-600 hover:bg-white hover:text-blue-600 transition-all hover:shadow-sm group border border-transparent hover:border-slate-100"
                    >
                      <section.icon className="h-4 w-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
                      {section.label}
                    </a>
                  ))}
                </nav>

                <Card className="mt-8 border-none shadow-xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white overflow-hidden rounded-3xl">
                  <CardContent className="p-6">
                    <Shield className="h-8 w-8 mb-4 text-white/50" />
                    <h3 className="font-bold text-lg mb-2">GDPR Ready</h3>
                    <p className="text-sm text-blue-100/80 mb-6 font-medium">
                      We comply with international data protection standards to ensure your rights are protected globally.
                    </p>
                    <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20">
                      <p className="text-xs font-mono text-center">Security Score: 99.9%</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </aside>

            {/* Main Content */}
            <main className="lg:col-span-9 space-y-12">

              {/* Introduction */}
              <motion.section {...fadeIn} id="introduction" className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-sm border border-slate-100 group hover:shadow-md transition-shadow">
                <div className="flex items-start gap-6">
                  <div className="p-4 rounded-2xl bg-indigo-50 text-indigo-600 group-hover:scale-110 transition-transform">
                    <Info className="h-8 w-8" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold text-slate-900 mb-6">1. Introduction</h2>
                    <p className="text-slate-600 leading-relaxed text-lg">
                      BlizFlow ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our Service. Please read this policy carefully. If you do not agree with these terms, please do not access the Service.
                    </p>
                  </div>
                </div>
              </motion.section>

              {/* Information Collection */}
              <motion.section {...fadeIn} id="collection" className="space-y-8">
                <div className="px-4">
                  <h2 className="text-3xl font-bold text-slate-900">2. Information We Collect</h2>
                  <p className="text-slate-500 mt-2">Data transparency is at the heart of our operations.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[
                    {
                      title: 'Personal Information',
                      icon: Eye,
                      items: ['Account names & emails', 'Billing information', 'Support messages', 'Survey responses']
                    },
                    {
                      title: 'Business Infrastructure',
                      icon: FileText,
                      items: ['Company details & tax IDs', 'Client rosters', 'Invoice analytics', 'Document metadata']
                    }
                  ].map((group, i) => (
                    <Card key={i} className="border-none shadow-sm bg-white rounded-3xl overflow-hidden hover:shadow-lg transition-all duration-300">
                      <CardHeader className="p-8 pb-4">
                        <div className="p-3 w-fit rounded-xl bg-slate-50 text-slate-600 mb-4 group-hover:rotate-6 transition-transform">
                          <group.icon className="h-6 w-6" />
                        </div>
                        <CardTitle className="text-xl font-bold">{group.title}</CardTitle>
                      </CardHeader>
                      <CardContent className="p-8 pt-0">
                        <ul className="space-y-3">
                          {group.items.map((item, j) => (
                            <li key={j} className="flex items-center gap-3 text-slate-600">
                              <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                              <span className="text-sm font-medium">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </motion.section>

              {/* Usage */}
              <motion.section {...fadeIn} id="usage" className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-sm border border-slate-100">
                <h2 className="text-3xl font-bold text-slate-900 mb-8">3. How We Use Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {[
                    { title: 'Core Service', text: 'To maintain and improve platform functionality.' },
                    { title: 'Communication', text: 'To send security alerts and admin updates.' },
                    { title: 'Optimizing', text: 'To personalize your analytics and insights.' }
                  ].map((item, i) => (
                    <div key={i} className="space-y-3">
                      <div className="text-blue-600 font-bold text-lg">0{i + 1}.</div>
                      <h4 className="font-bold text-slate-800">{item.title}</h4>
                      <p className="text-slate-500 text-sm leading-relaxed">{item.text}</p>
                    </div>
                  ))}
                </div>
              </motion.section>

              {/* Sharing */}
              <motion.section {...fadeIn} id="sharing" className="space-y-8">
                <h2 className="text-3xl font-bold text-slate-900 border-l-4 border-cyan-500 pl-6">4. Sharing & Disclosure</h2>
                <Card className="border-none shadow-md rounded-3xl bg-slate-900 text-white p-8 overflow-hidden relative">
                  <div className="absolute top-0 right-0 p-12 -mr-8 -mt-8 opacity-10">
                    <Globe className="h-48 w-48" />
                  </div>
                  <CardContent className="relative z-10 p-0">
                    <p className="text-slate-400 text-lg mb-8 max-w-2xl leading-relaxed">
                      We do not sell your data. Disclosure only occurs with specialized providers for payments (Stripe/PayPal), email delivery, and legal compliance.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {['Payment Processors', 'Email Services', 'Cloud Storage', 'Legal Requests'].map((tag) => (
                        <span key={tag} className="px-4 py-1.5 rounded-full bg-white/10 text-white text-xs font-bold border border-white/10">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.section>

              {/* Security */}
              <motion.section {...fadeIn} id="security" className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-sm border border-slate-100">
                <div className="flex flex-col md:flex-row gap-12 items-center">
                  <div className="flex-1">
                    <h2 className="text-3xl font-bold text-slate-900 mb-6">5. Data Security</h2>
                    <p className="text-slate-600 mb-8 leading-relaxed">
                      We implement enterprise-grade security including end-to-end encryption at rest and in transit, regular audits, and zero-trust access controls.
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                        <Lock className="h-4 w-4 text-blue-600" />
                        <span className="text-xs font-bold text-slate-700">AES-256 Bit Encryption</span>
                      </div>
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                        <Shield className="h-4 w-4 text-blue-600" />
                        <span className="text-xs font-bold text-slate-700">SSL/TLS Protection</span>
                      </div>
                    </div>
                  </div>
                  <div className="relative w-48 h-48 md:w-64 md:h-64 flex items-center justify-center">
                    <div className="absolute inset-0 bg-blue-100 blur-3xl opacity-50 rounded-full animate-pulse"></div>
                    <Lock className="h-24 w-24 text-blue-600 relative z-10" />
                    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="0.5" className="text-blue-200" strokeDasharray="4 4" />
                    </svg>
                  </div>
                </div>
              </motion.section>

              {/* Your Rights */}
              <motion.section {...fadeIn} id="rights">
                <Card className="border-none shadow-xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white rounded-[3rem] p-10 md:p-16">
                  <CardHeader className="text-center p-0 mb-12">
                    <h2 className="text-4xl font-bold mb-4">You own your data.</h2>
                    <p className="text-blue-200/70 text-lg">Detailed Control of Your Privacy Rights</p>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-6 p-0 text-center">
                    {[
                      { l: 'Access', i: Eye },
                      { l: 'Correction', i: UserCheck },
                      { l: 'Deletion', i: Lock },
                      { l: 'Portability', i: Globe }
                    ].map((btn) => (
                      <div key={btn.l} className="p-6 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors cursor-default group">
                        <btn.i className="h-8 w-8 mx-auto mb-4 text-blue-400 group-hover:scale-125 transition-transform" />
                        <span className="font-bold text-sm tracking-wide">{btn.l}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </motion.section>

              {/* Contact Us */}
              <motion.section {...fadeIn} id="contact" className="text-center py-12">
                <h2 className="text-3xl font-bold text-slate-900 mb-4">Questions about privacy?</h2>
                <p className="text-slate-500 mb-8 font-medium">Our Data Protection Officer is ready to help you.</p>
                <div className="flex flex-col md:flex-row justify-center gap-6">
                  <div className="p-8 rounded-3xl bg-white border border-slate-100 shadow-sm min-w-[280px]">
                    <Mail className="h-8 w-8 mx-auto mb-4 text-blue-600" />
                    <h4 className="font-bold text-slate-900 mb-1">General Privacy</h4>
                    <p className="text-blue-600 font-medium">privacy@blizflow.online</p>
                  </div>
                  <div className="p-8 rounded-3xl bg-white border border-slate-100 shadow-sm min-w-[280px]">
                    <Shield className="h-8 w-8 mx-auto mb-4 text-indigo-600" />
                    <h4 className="font-bold text-slate-900 mb-1">DPO Officer</h4>
                    <p className="text-indigo-600 font-medium">dpo@blizflow.online</p>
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
