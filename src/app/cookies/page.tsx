'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getAllCookies, getCookieConsent } from '@/lib/cookies';
import { Cookie, Settings, ShieldCheck, Info, Eye, Clock, ArrowLeft, ExternalLink, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function CookiesPage() {
  const [cookies, setCookies] = useState<Record<string, string>>({});
  const [consent, setConsent] = useState<'accepted' | 'declined' | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      setCookies(getAllCookies());
      setConsent(getCookieConsent());
    }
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

  const staggerContainer = {
    animate: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50">
      <Header />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-700 to-purple-800 text-white py-24 md:py-32">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 -left-1/4 w-1/2 h-1/2 bg-blue-500/20 blur-[120px] rounded-full"></div>
          <div className="absolute bottom-0 -right-1/4 w-1/2 h-1/2 bg-purple-500/20 blur-[120px] rounded-full"></div>
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto text-center"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-blue-100 mb-8">
              <Cookie className="h-4 w-4" />
              <span className="text-sm font-medium">Privacy Matters</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold mb-8 tracking-tight">
              Cookie Policy
            </h1>
            <p className="text-xl md:text-2xl text-blue-100/90 leading-relaxed mb-10 max-w-2xl mx-auto">
              Transparent guidance on how we use technology to enhance your experience.
            </p>
            <div className="flex items-center justify-center gap-2 text-blue-200/80">
              <Clock className="h-4 w-4" />
              <span className="text-sm">Last updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-24 relative -mt-16 z-20">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">

            {/* Sidebar Navigation (Desktop) */}
            <aside className="hidden lg:block lg:col-span-3 space-y-6">
              <div className="sticky top-24">
                <nav className="space-y-1">
                  {['Introduction', 'How We Use', 'Types', 'Consent'].map((item) => (
                    <a
                      key={item}
                      href={`#${item.toLowerCase().replace(/\s+/g, '-')}`}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-600 hover:bg-white hover:text-blue-600 transition-all hover:shadow-sm group"
                    >
                      <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
                      {item}
                    </a>
                  ))}
                </nav>

                <Card className="mt-8 border-none shadow-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white overflow-hidden">
                  <CardContent className="p-6">
                    <Settings className="h-8 w-8 mb-4 text-white/50" />
                    <h3 className="font-bold text-lg mb-2">Preferences</h3>
                    <p className="text-sm text-blue-100/80 mb-6">Want to adjust your current settings?</p>
                    <Link href="/cookies/settings">
                      <Button className="w-full bg-white text-blue-600 hover:bg-blue-50 font-semibold shadow-lg">
                        Manage Settings
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </div>
            </aside>

            {/* Main Content */}
            <main className="lg:col-span-9 space-y-16">

              {/* Introduction */}
              <motion.section {...fadeIn} id="introduction" className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-slate-100">
                <div className="flex items-start gap-6 mb-8">
                  <div className="p-4 rounded-2xl bg-blue-50 text-blue-600">
                    <Info className="h-8 w-8" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold text-slate-900 mb-4">What Are Cookies?</h2>
                    <p className="text-slate-600 leading-relaxed text-lg">
                      Cookies are small text files that are stored on your device when you visit websites. They act as a memory for the website, allowing it to remember you when you come back. We use them strictly to improve your performance and personalization throughout BlizFlow.
                    </p>
                  </div>
                </div>
              </motion.section>

              {/* How We Use */}
              <motion.section {...fadeIn} id="how-we-use" className="space-y-8">
                <div className="text-center md:text-left mb-10">
                  <h2 className="text-3xl font-bold text-slate-900">How We Use Cookies</h2>
                  <p className="text-slate-500 mt-2">Our commitment to using technology responsibly.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[
                    { icon: Eye, title: 'Personalization', desc: 'Remembering your theme, language, and layout preferences.' },
                    { icon: ShieldCheck, title: 'Security', desc: 'Protecting your account and preventing unauthorized access.' },
                    { icon: Clock, title: 'Persistence', desc: 'Keeping you logged in across sessions if you choose.' },
                    { icon: Settings, title: 'Functionality', desc: 'Ensuring core features like file scanning and reports work smoothly.' }
                  ].map((item, i) => (
                    <motion.div
                      key={i}
                      whileHover={{ scale: 1.02 }}
                      className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-start gap-4"
                    >
                      <div className="p-3 rounded-xl bg-slate-50 text-slate-600">
                        <item.icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 mb-1">{item.title}</h3>
                        <p className="text-slate-500 text-sm leading-relaxed">{item.desc}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.section>

              {/* Types */}
              <motion.section {...fadeIn} id="types" className="space-y-8">
                <h2 className="text-3xl font-bold text-slate-900">Types of Cookies</h2>

                <div className="space-y-6">
                  <Card className="border-none shadow-md overflow-hidden rounded-3xl bg-white group">
                    <div className="h-2 w-full bg-blue-600"></div>
                    <CardHeader className="p-8">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
                          <ShieldCheck className="h-6 w-6" />
                        </div>
                        <CardTitle className="text-2xl">Essential Cookies</CardTitle>
                      </div>
                      <CardDescription className="text-slate-600 text-lg">
                        These are mandatory for the application to function. They handle authentication, security, and basic navigation. These cannot be disabled.
                      </CardDescription>
                    </CardHeader>
                  </Card>

                  <Card className="border-none shadow-md overflow-hidden rounded-3xl bg-white group">
                    <div className="h-2 w-full bg-indigo-500"></div>
                    <CardHeader className="p-8">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="p-2 rounded-lg bg-indigo-100 text-indigo-600">
                          <Settings className="h-6 w-6" />
                        </div>
                        <CardTitle className="text-2xl">Preference Cookies</CardTitle>
                      </div>
                      <CardDescription className="text-slate-600 text-lg mb-6">
                        These allow us to remember your choices to give you an optimized, personal dashboard.
                      </CardDescription>
                      <div className="bg-slate-50 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4 border border-slate-100">
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-2 rounded-full bg-indigo-500"></div>
                          <span className="text-slate-700 text-sm font-medium">Remember Me (30 days)</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-2 rounded-full bg-indigo-500"></div>
                          <span className="text-slate-700 text-sm font-medium">Theme Settings (365 days)</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-2 rounded-full bg-indigo-500"></div>
                          <span className="text-slate-700 text-sm font-medium">Language Prefs (365 days)</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-2 rounded-full bg-indigo-500"></div>
                          <span className="text-slate-700 text-sm font-medium">Consent Status (365 days)</span>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                </div>
              </motion.section>

              {/* Consent Status */}
              <motion.section {...fadeIn} id="consent" className="pt-8">
                <Card className="border-none shadow-2xl bg-[#0F172A] text-white rounded-[2rem] overflow-hidden">
                  <CardContent className="p-8 md:p-12 relative">
                    <div className="absolute top-0 right-0 p-8 text-white/5 opacity-20">
                      <Cookie className="h-32 w-32" />
                    </div>

                    <div className="relative z-10 max-w-2xl">
                      <h2 className="text-3xl font-bold mb-6">Your Consent Status</h2>
                      <div className="flex flex-wrap items-center gap-4 mb-8">
                        <div className={`px-6 py-3 rounded-full font-bold flex items-center gap-3 shadow-lg ${consent === 'accepted' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                            consent === 'declined' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                              'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          }`}>
                          <div className={`h-2.5 w-2.5 rounded-full animate-pulse ${consent === 'accepted' ? 'bg-green-400' :
                              consent === 'declined' ? 'bg-red-400' :
                                'bg-amber-400'
                            }`} />
                          {consent === 'accepted' ? 'ACCEPTED' : consent === 'declined' ? 'DECLINED' : 'NOT CONFIGURED'}
                        </div>
                        <p className="text-slate-400 text-lg">
                          {consent === 'accepted'
                            ? 'Your preferences are saved and active.'
                            : consent === 'declined'
                              ? 'Non-essential cookies are currently disabled.'
                              : 'Default privacy settings are applied.'}
                        </p>
                      </div>

                      <Link href="/cookies/settings">
                        <Button variant="default" className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-8 py-6 rounded-2xl shadow-xl h-auto">
                          Update Preferences
                          <ArrowLeft className="ml-2 h-5 w-5 rotate-180" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </motion.section>

              {/* Current Cookies Table */}
              <motion.section {...fadeIn} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold text-slate-900">Technical Details</h2>
                  <Badge variant="outline" className="text-slate-400 font-mono">
                    {Object.keys(cookies).length} Active
                  </Badge>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-100">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Cookie Name</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider hidden md:table-cell">Value Snippet</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {Object.keys(cookies).length === 0 ? (
                        <tr>
                          <td colSpan={2} className="px-6 py-8 text-center text-slate-400 italic">No diagnostic cookies found.</td>
                        </tr>
                      ) : (
                        Object.entries(cookies).map(([name, value]) => (
                          <tr key={name} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-4 font-mono text-sm text-blue-600 font-medium break-all">{name}</td>
                            <td className="px-6 py-4 text-slate-400 font-mono text-xs hidden md:table-cell">
                              {value.length > 50 ? `${value.substring(0, 50)}...` : value}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.section>

              {/* External Management */}
              <motion.section {...fadeIn} className="text-center bg-slate-100/50 rounded-3xl p-12">
                <h2 className="text-2xl font-bold text-slate-900 mb-4">Browser Control</h2>
                <p className="text-slate-600 max-w-xl mx-auto mb-8">
                  Most modern browsers allow you to block or delete cookies through their built-in privacy settings. Consult your browser's documentation to learn more about localized storage.
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                  <Button variant="outline" className="rounded-xl" asChild>
                    <a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer">
                      Chrome Help <ExternalLink className="ml-2 h-4 w-4" />
                    </a>
                  </Button>
                  <Button variant="outline" className="rounded-xl" asChild>
                    <a href="https://support.apple.com/guide/safari/manage-cookies-sfri11471" target="_blank" rel="noopener noreferrer">
                      Safari Help <ExternalLink className="ml-2 h-4 w-4" />
                    </a>
                  </Button>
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

function Badge({ children, variant = 'default', className = '' }: { children: React.ReactNode, variant?: 'default' | 'outline', className?: string }) {
  const styles = variant === 'default' ? 'bg-blue-100 text-blue-600' : 'bg-transparent border-slate-200 text-slate-500';
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold tracking-tight ${styles} ${className}`}>
      {children}
    </span>
  );
}
