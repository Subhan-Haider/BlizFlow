'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  getCookieConsent,
  setCookieConsent,
  getRememberedEmail,
  setRememberMeCookie,
  getThemeCookie,
  setThemeCookie,
  getLanguageCookie,
  setLanguageCookie,
  deleteCookie,
  COOKIE_KEYS
} from '@/lib/cookies';
import { toast } from 'sonner';
import { ArrowLeft, Save, Trash2, Cookie, Settings, Eye, Globe, Moon, Sun, Smartphone, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function CookieSettingsPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [consent, setConsent] = useState<'accepted' | 'declined' | null>(null);
  const [rememberMe, setRememberMe] = useState(false);
  const [rememberedEmail, setRememberedEmail] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');
  const [language, setLanguage] = useState('en');

  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      const currentConsent = getCookieConsent();
      setConsent(currentConsent);

      const email = getRememberedEmail();
      setRememberedEmail(email);
      setRememberMe(!!email);

      const currentTheme = getThemeCookie();
      if (currentTheme) {
        setTheme(currentTheme);
      }

      const currentLanguage = getLanguageCookie();
      if (currentLanguage) {
        setLanguage(currentLanguage);
      }
    }
  }, []);

  const handleConsentChange = (accepted: boolean) => {
    setCookieConsent(accepted);
    setConsent(accepted ? 'accepted' : 'declined');
    toast.success(accepted ? 'Cookie consent saved!' : 'Cookie consent declined.');
  };

  const handleRememberMeChange = (enabled: boolean) => {
    if (enabled && rememberedEmail) {
      setRememberMeCookie(rememberedEmail, true);
      setRememberMe(true);
      toast.success('Remember Me enabled');
    } else {
      setRememberMeCookie('', false);
      setRememberMe(false);
      setRememberedEmail(null);
      toast.success('Remember Me disabled');
    }
  };

  const handleThemeChange = (newTheme: 'light' | 'dark' | 'system') => {
    setThemeCookie(newTheme);
    setTheme(newTheme);
    toast.success(`Theme preference saved: ${newTheme}`);
  };

  const handleLanguageChange = (newLanguage: string) => {
    setLanguageCookie(newLanguage);
    setLanguage(newLanguage);
    toast.success(`Language preference saved: ${newLanguage}`);
  };

  const handleClearAllCookies = () => {
    if (typeof window !== 'undefined' && confirm('Are you sure you want to clear all cookies? This will log you out and reset all preferences.')) {
      Object.values(COOKIE_KEYS).forEach(key => {
        deleteCookie(key);
      });

      setConsent(null);
      setRememberMe(false);
      setRememberedEmail(null);
      setTheme('system');
      setLanguage('en');

      toast.success('All cookies cleared. Refreshing page...');
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    }
  };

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
    initial: { opacity: 0, y: 15 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4 }
  };

  return (
    <div className="min-h-screen bg-slate-50/50">
      <Header />

      <main className="container mx-auto py-16 px-4 max-w-4xl">
        {/* Breadcrumb & Navigation */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-12">
          <Link href="/cookies">
            <Button variant="ghost" className="group text-slate-500 hover:text-blue-600 pl-0">
              <ArrowLeft className="h-4 w-4 mr-2 group-hover:-translate-x-1 transition-transform" />
              Back to Cookie Policy
            </Button>
          </Link>

          <div className="mt-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-600 text-xs font-bold uppercase tracking-wider mb-4">
                <Settings className="h-3 w-3" />
                Control Panel
              </div>
              <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight">
                Cookie Settings
              </h1>
              <p className="text-lg text-slate-600 mt-3 max-w-xl">
                Personalize your privacy and interface preferences across the platform.
              </p>
            </div>

            <Badge variant={consent === 'accepted' ? 'success' : 'warning'}>
              Status: {consent === 'accepted' ? 'OPTIMIZED' : consent === 'declined' ? 'RESTRICTED' : 'UNSET'}
            </Badge>
          </div>
        </motion.div>

        <div className="space-y-8">
          {/* Main Controls Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

            {/* Cookie Consent */}
            <motion.div {...fadeIn} transition={{ delay: 0.1 }}>
              <Card className="h-full border-none shadow-xl rounded-3xl overflow-hidden bg-white group hover:shadow-2xl transition-all duration-300">
                <div className="h-1.5 w-full bg-blue-600"></div>
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div className="p-3 rounded-2xl bg-blue-50 text-blue-600">
                      <Cookie className="h-6 w-6" />
                    </div>
                    <Switch
                      id="cookie-consent"
                      checked={consent === 'accepted'}
                      onCheckedChange={handleConsentChange}
                      className="data-[state=checked]:bg-blue-600"
                    />
                  </div>
                  <CardTitle className="text-xl mt-4">Consent Preference</CardTitle>
                  <CardDescription className="text-slate-500">
                    Control the master toggle for all non-essential cookies.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 italic text-sm text-slate-600 leading-relaxed">
                    "Allows us to store preferences like your dashboard theme and 'Remember Me' status."
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Remember Me */}
            <motion.div {...fadeIn} transition={{ delay: 0.2 }}>
              <Card className="h-full border-none shadow-xl rounded-3xl overflow-hidden bg-white group hover:shadow-2xl transition-all duration-300">
                <div className="h-1.5 w-full bg-purple-600"></div>
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div className="p-3 rounded-2xl bg-purple-50 text-purple-600">
                      <Eye className="h-6 w-6" />
                    </div>
                    <Switch
                      id="remember-me"
                      checked={rememberMe}
                      onCheckedChange={handleRememberMeChange}
                      disabled={!rememberedEmail}
                      className="data-[state=checked]:bg-purple-600"
                    />
                  </div>
                  <CardTitle className="text-xl mt-4">Remember Me</CardTitle>
                  <CardDescription className="text-slate-500">
                    Saves your email for faster login across 30 days.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {rememberedEmail ? (
                    <div className="p-4 rounded-2xl bg-purple-50/50 border border-purple-100 flex items-center gap-3">
                      <div className="h-2 w-2 rounded-full bg-purple-600 animate-pulse"></div>
                      <span className="text-sm font-mono text-purple-700 truncate">{rememberedEmail}</span>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-sm text-slate-400">
                      Log in with "Remember Me" to enable this.
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Style & Localization */}
          <motion.div {...fadeIn} transition={{ delay: 0.3 }}>
            <Card className="border-none shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-100">

                {/* Theme Selector */}
                <div className="lg:col-span-7 p-8 md:p-10">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="p-2.5 rounded-xl bg-slate-100 text-slate-600">
                      {theme === 'dark' ? <Moon className="h-5 w-5" /> : theme === 'light' ? <Sun className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900">Visual Theme</h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { id: 'light', icon: Sun, label: 'Light' },
                      { id: 'dark', icon: Moon, label: 'Dark' },
                      { id: 'system', icon: Smartphone, label: 'Auto' }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => handleThemeChange(opt.id as any)}
                        className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 transition-all duration-300 ${theme === opt.id
                            ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200 scale-105'
                            : 'bg-white border-slate-100 text-slate-600 hover:border-blue-200 hover:bg-slate-50'
                          }`}
                      >
                        <opt.icon className={`h-6 w-6 mb-3 ${theme === opt.id ? 'text-white' : 'text-slate-400'}`} />
                        <span className="text-sm font-bold tracking-tight">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Language Selector */}
                <div className="lg:col-span-5 p-8 md:p-10 bg-slate-50/50">
                  <div className="flex items-center gap-3 mb-8">
                    <div className="p-2.5 rounded-xl bg-slate-100 text-slate-600">
                      <Globe className="h-5 w-5" />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900">Localization</h3>
                  </div>

                  <div className="space-y-4">
                    <Label htmlFor="language" className="text-sm font-bold text-slate-500 uppercase tracking-widest px-1">
                      Platform Language
                    </Label>
                    <div className="relative group">
                      <select
                        id="language"
                        value={language}
                        onChange={(e) => handleLanguageChange(e.target.value)}
                        className="w-full h-14 pl-4 pr-10 rounded-2xl border-2 border-slate-100 bg-white text-slate-900 font-bold focus:border-blue-500 focus:outline-none transition-all appearance-none cursor-pointer shadow-sm group-hover:shadow-md"
                      >
                        <option value="en">🇺🇸 English (US)</option>
                        <option value="es">🇪🇸 Español</option>
                        <option value="fr">🇫🇷 Français</option>
                        <option value="de">🇩🇪 Deutsch</option>
                        <option value="zh">🇨🇳 中文</option>
                        <option value="ja">🇯🇵 日本語</option>
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                        <ArrowLeft className="h-4 w-4 -rotate-90" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Danger Zone */}
          <motion.div {...fadeIn} transition={{ delay: 0.4 }}>
            <Card className="border-none shadow-xl rounded-[2.5rem] bg-gradient-to-br from-red-50 to-white overflow-hidden p-8 border-l-4 border-red-500">
              <div className="flex flex-col md:flex-row items-center gap-8">
                <div className="p-6 rounded-[2rem] bg-red-100 text-red-600 scale-110">
                  <ShieldAlert className="h-10 w-10" />
                </div>
                <div className="flex-1 text-center md:text-left">
                  <h2 className="text-2xl font-extrabold text-red-900 mb-2 underline decoration-red-200 underline-offset-8">Account Privacy Reset</h2>
                  <p className="text-red-700/80 mb-6 leading-relaxed">
                    Clearing all cookies will immediately sign you out of all sessions and reset every interface preference to default.
                  </p>
                  <Button
                    variant="destructive"
                    onClick={handleClearAllCookies}
                    className="rounded-2xl px-10 py-6 h-auto font-bold text-lg shadow-xl shadow-red-200 hover:scale-105 active:scale-95 transition-all"
                  >
                    <Trash2 className="h-5 w-5 mr-3" />
                    Erase All Stored Data
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>

        </div>
      </main>

      <Footer />
    </div>
  );
}

function Badge({ children, variant = 'default' }: { children: React.ReactNode, variant?: 'default' | 'success' | 'warning' }) {
  const styles = {
    default: 'bg-slate-200 text-slate-600',
    success: 'bg-green-100 text-green-600 border border-green-200',
    warning: 'bg-amber-100 text-amber-600 border border-amber-200'
  };

  return (
    <span className={`px-4 py-1.5 rounded-xl text-sm font-black tracking-widest ${styles[variant]}`}>
      {children}
    </span>
  );
}
