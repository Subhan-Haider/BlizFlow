'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, Phone, MapPin, Send, CheckCircle, Sparkles, MessageSquare, Headphones, Globe, Clock, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [sending, setSending] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        toast.success(data.message || 'Message sent successfully! We\'ll get back to you soon.');
        setFormData({ name: '', email: '', subject: '', message: '' });
      } else {
        toast.error(data.error || 'Failed to send message. Please try again.');
      }
    } catch (error: any) {
      console.error('Error sending contact form:', error);
      toast.error('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-blue-100 italic-layers">
      <Header />

      {/* Hero Section */}
      <section className="relative pt-24 pb-32 md:pt-32 md:pb-48 overflow-hidden bg-slate-950 text-white">
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-blue-600/10 to-transparent"></div>
          <div className="absolute bottom-0 left-0 w-1/2 h-full bg-gradient-to-r from-purple-600/10 to-transparent"></div>
          <div className="absolute top-1/4 right-1/4 w-[500px] h-[500px] bg-blue-500/10 blur-[120px] rounded-full animate-pulse"></div>
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="max-w-4xl mx-auto text-center"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-blue-400 mb-8 backdrop-blur-md">
              <Headphones className="h-4 w-4" />
              <span className="text-xs font-black uppercase tracking-widest leading-none">Global Support Reach</span>
            </div>
            <h1 className="text-5xl md:text-8xl font-black text-white tracking-tighter mb-8 leading-[0.9]">
              Let's build the <span className="text-transparent bg-clip-text bg-gradient-to-br from-blue-400 via-indigo-400 to-purple-500 italic">future</span> together.
            </h1>
            <p className="text-xl md:text-2xl text-slate-400 font-medium max-w-2xl mx-auto leading-relaxed">
              Have a question about our features or need a custom solution? Our engineers and support team are standing by.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-24 relative -mt-20 z-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 max-w-7xl mx-auto">

            {/* Contact Form Block */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="lg:col-span-7"
            >
              <Card className="border-none shadow-2xl rounded-[3rem] bg-white overflow-hidden">
                <CardHeader className="p-12 pb-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="p-3 rounded-2xl bg-blue-50 text-blue-600">
                      <MessageSquare className="h-6 w-6" />
                    </div>
                    <CardTitle className="text-3xl font-black tracking-tight">Transmission Center</CardTitle>
                  </div>
                  <CardDescription className="text-lg text-slate-500 font-medium">
                    Send us your detailed inquiry and we'll route it to the appropriate department within 2 hours.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-12 pt-6">
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <Label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Identity</Label>
                        <Input
                          placeholder="Your Name"
                          className="h-14 rounded-2xl border-slate-100 bg-slate-50 focus:bg-white focus:ring-4 focus:ring-blue-500/10 transition-all font-bold"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          required
                        />
                      </div>
                      <div className="space-y-3">
                        <Label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Digital Protocol</Label>
                        <Input
                          type="email"
                          placeholder="email@example.com"
                          className="h-14 rounded-2xl border-slate-100 bg-slate-50 focus:bg-white focus:ring-4 focus:ring-blue-500/10 transition-all font-bold"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <Label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Subject Matter</Label>
                      <Input
                        placeholder="Purpose of inquiry"
                        className="h-14 rounded-2xl border-slate-100 bg-slate-50 focus:bg-white focus:ring-4 focus:ring-blue-500/10 transition-all font-bold"
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-3">
                      <Label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-1">Payload</Label>
                      <Textarea
                        placeholder="Your detailed message..."
                        className="min-h-[200px] rounded-[2rem] border-slate-100 bg-slate-50 focus:bg-white focus:ring-4 focus:ring-blue-500/10 transition-all font-bold p-6"
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        required
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={sending}
                      className="w-full py-8 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xl shadow-xl shadow-blue-500/20 active:scale-95 transition-all"
                    >
                      {sending ? (
                        <span className="flex items-center gap-2">
                          <div className="animate-spin h-5 w-5 border-2 border-white/30 border-t-white rounded-full" />
                          Encrypting & Sending...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          Execute Transmission
                          <Send className="h-5 w-5" />
                        </span>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>

            {/* Info Side */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="lg:col-span-5 space-y-8"
            >
              {/* Support Channels Card */}
              <Card className="border-none shadow-xl rounded-[3rem] bg-white overflow-hidden p-10">
                <h3 className="text-2xl font-black text-slate-900 mb-8 tracking-tight">Direct Channels</h3>
                <div className="space-y-8">
                  <div className="flex gap-6 items-start group">
                    <div className="p-4 rounded-2xl bg-slate-50 text-blue-600 group-hover:scale-110 transition-transform">
                      <Mail className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Electronic Mail</div>
                      <div className="text-lg font-black text-slate-900 mb-1">support@blizflow.online</div>
                      <div className="text-xs text-slate-500 font-bold">Encrypted End-to-End</div>
                    </div>
                  </div>

                  <div className="flex gap-6 items-start group">
                    <div className="p-4 rounded-2xl bg-slate-50 text-purple-600 group-hover:scale-110 transition-transform">
                      <Globe className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Global HQ</div>
                      <div className="text-lg font-black text-slate-900 mb-1">Distributed Sync - Remote</div>
                      <div className="text-xs text-slate-500 font-bold">Standard Galactic Time</div>
                    </div>
                  </div>

                  <div className="flex gap-6 items-start group">
                    <div className="p-4 rounded-2xl bg-slate-50 text-emerald-600 group-hover:scale-110 transition-transform">
                      <Phone className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Audio Comms</div>
                      <div className="text-lg font-black text-slate-900 mb-1">Available on Escalation</div>
                      <div className="text-xs text-slate-500 font-bold">Prioritizing Enterprise Tier</div>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Uptime/Availability Card */}
              <Card className="border-none shadow-xl rounded-[3rem] bg-slate-900 text-white overflow-hidden relative p-10">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <Clock className="h-24 w-24" />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center gap-2 text-emerald-400 mb-4">
                    <div className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">Operational Status</span>
                  </div>
                  <h3 className="text-2xl font-black mb-6">Standard Support Hours</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b border-white/10 pb-3">
                      <span className="text-slate-400 font-bold">Mon - Fri</span>
                      <span className="font-black">09:00 - 20:00 UTC</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-white/10 pb-3">
                      <span className="text-slate-400 font-bold">Saturday</span>
                      <span className="font-black">10:00 - 16:00 UTC</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 font-bold">Emergency Team</span>
                      <span className="font-black text-blue-400">24/7 ACTIVE</span>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Social/Community Link */}
              <button className="w-full flex items-center justify-between p-8 rounded-[2.5rem] bg-gradient-to-r from-blue-600 to-indigo-700 text-white font-black hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-blue-500/20 group">
                <span className="text-xl">Join the Developer DAO</span>
                <div className="h-12 w-12 rounded-2xl bg-white/20 flex items-center justify-center group-hover:bg-white/40 transition-colors">
                  <ArrowRight className="h-6 w-6" />
                </div>
              </button>
            </motion.div>

          </div>
        </div>
      </section>

      {/* Map/Global Nodes Map Mockup */}
      <section className="py-24 bg-white overflow-hidden">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">Active Infrastructure Nodes</h2>
            <p className="text-slate-500 font-medium">Providing low-latency support routing across every continent.</p>
          </div>
          <div className="relative aspect-video rounded-[4rem] bg-slate-50 border border-slate-100 flex items-center justify-center grayscale opacity-60 overflow-hidden">
            <Globe className="h-64 w-64 text-slate-200 animate-[spin_100s_linear_infinite]" />
            <div className="absolute inset-0">
              {[
                { t: '20%', l: '30%' },
                { t: '60%', l: '20%' },
                { t: '40%', l: '50%' },
                { t: '70%', l: '80%' },
                { t: '25%', l: '75%' },
                { t: '15%', l: '55%' },
              ].map((pos, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0 }}
                  whileInView={{ scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.5 }}
                  className="absolute h-4 w-4 rounded-full bg-blue-500/20 flex items-center justify-center pointer-events-none"
                  style={{ top: pos.t, left: pos.l }}
                >
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-600 animate-ping" />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
