'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Target, Award, ArrowRight, Sparkles, Globe, Zap, Shield, Rocket, ChevronRight, History, Heart } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function AboutPage() {
  const [mounted, setMounted] = useState(false);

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

  const fadeIn = {
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.6 }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-blue-100">
      <Header />

      <main className="flex-1">
        {/* Cinematic Hero */}
        <section className="relative pt-24 pb-32 md:pt-48 md:pb-64 overflow-hidden bg-slate-950 text-white">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,rgba(59,130,246,0.15),transparent_70%)]" />
            <div className="absolute bottom-0 right-0 w-[800px] h-[800px] bg-blue-600/10 blur-[150px] rounded-full translate-x-1/3 translate-y-1/3" />
          </div>

          <div className="container mx-auto px-4 relative z-10 text-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="max-w-4xl mx-auto"
            >
              <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/5 border border-white/10 text-blue-400 mb-10 backdrop-blur-md">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs font-black uppercase tracking-[0.3em]">The BlizFlow Story</span>
              </div>
              <h1 className="text-6xl md:text-9xl font-black tracking-tighter mb-12 leading-[0.85]">
                Engineering the <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-br from-blue-400 via-indigo-400 to-purple-500 italic">Future of Work.</span>
              </h1>
              <p className="text-xl md:text-2xl text-slate-400 font-medium max-w-2xl mx-auto leading-relaxed">
                We're on a mission to democratize enterprise-grade AI, making it accessible to every business on the planet.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Story Section */}
        <section className="py-32 relative -mt-32 z-20">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <motion.div {...fadeIn}>
                <h2 className="text-xs font-black text-blue-600 uppercase tracking-widest mb-6">Our Heritage</h2>
                <h3 className="text-4xl md:text-6xl font-black text-slate-900 tracking-tighter mb-8 leading-tight">
                  Born from a simple <span className="text-slate-400">observation.</span>
                </h3>
                <p className="text-xl text-slate-600 font-medium leading-relaxed mb-8">
                  In 2023, we noticed a massive gap between the capabilities of billion-dollar corporations and the tools available to small businesses. While the giants used AI to optimize every second, the rest were stuck with static spreadsheets.
                </p>
                <p className="text-xl text-slate-600 font-medium leading-relaxed mb-10">
                  BlizFlow was built to bridge that gap. We didn't just want to build another CRM; we wanted to build a "Business Nervous System" that thinks, learns, and grows with you.
                </p>
                <div className="flex items-center gap-8">
                  <div className="text-center">
                    <div className="text-4xl font-black text-slate-900">2023</div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Founded</div>
                  </div>
                  <div className="h-12 w-px bg-slate-200" />
                  <div className="text-center">
                    <div className="text-4xl font-black text-slate-900">50K+</div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Users</div>
                  </div>
                  <div className="h-12 w-px bg-slate-200" />
                  <div className="text-center">
                    <div className="text-4xl font-black text-slate-900">30+</div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Countries</div>
                  </div>
                </div>
              </motion.div>
              <motion.div
                {...fadeIn}
                transition={{ delay: 0.2 }}
                className="relative"
              >
                <div className="absolute inset-0 bg-blue-600/5 rounded-[4rem] group" />
                <Card className="border-none bg-white rounded-[3.5rem] p-12 shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-12 opacity-5">
                    <Rocket className="h-64 w-64" />
                  </div>
                  <div className="relative z-10 space-y-8">
                    <div className="p-4 rounded-2xl bg-blue-50 text-blue-600 w-fit">
                      <History className="h-8 w-8" />
                    </div>
                    <h4 className="text-3xl font-black text-slate-900 tracking-tight">Rapid Evolution</h4>
                    <p className="text-slate-500 font-medium leading-relaxed">
                      From a single invoicing tool to a full-stack ERP with face-recognition attendance and AI-driven growth metrics. Our pace of innovation is our identity.
                    </p>
                    <button className="flex items-center gap-2 font-black text-blue-600 text-xs uppercase tracking-widest hover:gap-4 transition-all">
                      View Product Roadmap <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </Card>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Mission Statement */}
        <section className="py-32 bg-slate-900 text-white overflow-hidden relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-5 pointer-events-none">
            <Target className="h-[800px] w-[800px]" />
          </div>
          <div className="container mx-auto px-4 max-w-4xl text-center relative z-10">
            <motion.h2
              {...fadeIn}
              className="text-4xl md:text-7xl font-black tracking-tighter mb-12 leading-tight"
            >
              Our mission is to empower <span className="text-blue-500">economic mobility</span> melalui high-tech business tools.
            </motion.h2>
            <motion.div
              {...fadeIn}
              transition={{ delay: 0.3 }}
              className="w-24 h-1 bg-blue-600 mx-auto mb-12 rounded-full"
            />
            <motion.p
              {...fadeIn}
              transition={{ delay: 0.4 }}
              className="text-xl md:text-3xl text-slate-400 font-medium leading-relaxed"
            >
              We believe every business deserves enterprise-grade intelligence, regardless of its size or location.
            </motion.p>
          </div>
        </section>

        {/* Core Values */}
        <section className="py-32 bg-slate-50">
          <div className="container mx-auto px-4">
            <div className="text-center mb-24">
              <h2 className="text-4xl md:text-6xl font-black text-slate-900 tracking-tight mb-6">Our DNA</h2>
              <p className="text-xl text-slate-500 font-medium">The principles that guide every line of code we write.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-12 max-w-6xl mx-auto">
              {[
                { title: 'Engineering First', desc: 'We are builders at heart. We value technical excellence and clean architectures above all.', icon: Rocket, gradient: 'from-blue-600 to-indigo-600' },
                { title: 'Extreme Empathy', desc: 'We spend thousands of hours talking to business owners to understand their pain points.', icon: Heart, gradient: 'from-pink-600 to-rose-600' },
                { title: 'Security as Default', desc: 'In our world, security is not a feature—it is a baseline requirement.', icon: Shield, gradient: 'from-emerald-600 to-teal-600' }
              ].map((val, i) => (
                <motion.div
                  key={i}
                  {...fadeIn}
                  transition={{ delay: i * 0.1 }}
                  whileHover={{ y: -10 }}
                >
                  <Card className="border-none shadow-xl rounded-[3rem] p-10 bg-white h-full group overflow-hidden">
                    <div className={`p-5 rounded-2xl bg-gradient-to-br ${val.gradient} text-white w-fit mb-8 shadow-lg group-hover:scale-110 transition-transform`}>
                      <val.icon className="h-8 w-8" />
                    </div>
                    <h3 className="text-2xl font-black text-slate-900 mb-4 tracking-tight">{val.title}</h3>
                    <p className="text-slate-500 font-medium leading-relaxed">{val.desc}</p>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Global Impact CTA */}
        <section className="py-48">
          <div className="container mx-auto px-4 max-w-6xl">
            <Card className="border-none bg-gradient-to-br from-blue-700 to-indigo-900 rounded-[4rem] p-12 md:p-32 text-center text-white shadow-2xl relative overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(59,130,246,0.3),transparent_70%)]" />
              <div className="relative z-10">
                <h2 className="text-5xl md:text-8xl font-black mb-10 tracking-tighter leading-none">Become part <br />of the story.</h2>
                <p className="text-xl text-blue-100/70 font-medium mb-16 max-w-xl mx-auto leading-relaxed">Join 50,000+ business owners who have transformed their operations with BlizFlow.</p>
                <div className="flex flex-wrap justify-center gap-6">
                  <Link href="/sign-up">
                    <Button className="px-12 py-7 rounded-[2.5rem] bg-white text-blue-700 font-black text-xl hover:bg-blue-50 shadow-2xl shadow-blue-500/20 active:scale-95 transition-all">
                      Get Started Free
                    </Button>
                  </Link>
                  <Link href="/careers">
                    <Button className="px-12 py-7 rounded-[2.5rem] bg-white/5 border border-white/10 text-white font-black text-xl hover:bg-white/10 transition-all">
                      Join Our Team
                    </Button>
                  </Link>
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
