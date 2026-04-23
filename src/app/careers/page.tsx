'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  MapPin,
  Clock,
  ArrowRight,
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
  Sparkles,
  Search,
  ChevronRight,
  Monitor,
  Cpu,
  Coffee,
  Plane,
  Coins
} from 'lucide-react';

const openPositions = [
  {
    id: 1,
    title: 'Senior Full-Stack Developer',
    department: 'Engineering',
    location: 'Remote / Global',
    type: 'Full-time',
    icon: Code,
    description: 'Lead the development of our core AI-sync engine and distributed real-time databases.',
    salary: '$120K - $180K + Equity',
    gradient: 'from-blue-600 to-indigo-600'
  },
  {
    id: 2,
    title: 'Product Architect',
    department: 'Product',
    location: 'Remote / HK / Singapore',
    type: 'Full-time',
    icon: BarChart3,
    description: 'Design the future functional roadmap of the BlizFlow ecosystem for global scale.',
    salary: '$130K - $190K + Equity',
    gradient: 'from-purple-600 to-pink-600'
  },
  {
    id: 3,
    title: 'Enterprise Success Executive',
    department: 'Sales & Growth',
    location: 'Remote',
    type: 'Full-time',
    icon: Users,
    description: 'Partner with global enterprises to integrate BlizFlow into their digital nervous system.',
    salary: '$80K - $120K + Commissions',
    gradient: 'from-emerald-600 to-teal-600'
  }
];

const benefits = [
  {
    title: 'Universal Remote',
    description: 'Work from Tokyo, London, or a beach in Bali. We are 100% distributed.',
    icon: Globe,
    color: 'text-blue-500'
  },
  {
    title: 'Wealth Building',
    description: 'Every employee is an owner. Competitive equity and performance bonuses.',
    icon: Coins,
    color: 'text-amber-500'
  },
  {
    title: 'Extreme Growth',
    description: 'Annual $5,000 personal development fund for courses and conferences.',
    icon: Rocket,
    color: 'text-purple-500'
  },
  {
    title: 'Health & Legacy',
    description: 'World-class health, dental, and life insurance for you and your dependents.',
    icon: Heart,
    color: 'text-rose-500'
  }
];

export default function CareersPage() {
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

  const handleApply = (title: string) => {
    window.location.href = `mailto:careers@blizflow.online?subject=Application for ${title}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-blue-100">
      <Header />

      <main className="flex-1">
        {/* Recruitment Hero */}
        <section className="relative pt-24 pb-32 md:pt-48 md:pb-64 overflow-hidden bg-slate-950 text-white">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,rgba(59,130,246,0.15),transparent_70%)]" />
            <div className="absolute bottom-0 right-0 w-[800px] h-[800px] bg-purple-600/10 blur-[150px] rounded-full translate-x-1/2 translate-y-1/2" />
          </div>

          <div className="container mx-auto px-4 relative z-10 text-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="max-w-5xl mx-auto"
            >
              <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/5 border border-white/10 text-blue-400 mb-10 backdrop-blur-md">
                <Cpu className="h-4 w-4" />
                <span className="text-xs font-black uppercase tracking-[0.3em]">Join the Core Team</span>
              </div>
              <h1 className="text-6xl md:text-9xl font-black tracking-tighter mb-12 leading-[0.85]">
                Build for the <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-br from-blue-400 via-indigo-400 to-purple-500 italic text-shadow-glow">Next Billion.</span>
              </h1>
              <p className="text-xl md:text-2xl text-slate-400 font-medium max-w-2xl mx-auto leading-relaxed mb-16">
                We are looking for exceptional engineers, designers, and thinkers to redefine how business works globally.
              </p>
              <div className="flex flex-wrap justify-center gap-6">
                <a href="#positions">
                  <Button className="px-12 py-7 rounded-[2.5rem] bg-white text-slate-950 font-black text-xl hover:bg-white shadow-2xl shadow-white/10 active:scale-95 transition-all">
                    View Open Roles
                  </Button>
                </a>
                <a href="#culture">
                  <Button className="px-12 py-7 rounded-[2.5rem] bg-white/5 border border-white/10 text-white font-black text-xl hover:bg-white/10 transition-all">
                    Our Culture
                  </Button>
                </a>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Global Hubs / Stats */}
        <section className="py-24 relative -mt-20 z-20">
          <div className="container mx-auto px-4 max-w-7xl">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              {[
                { label: 'Distibuted Users', val: '50K+', icon: Globe },
                { label: 'Core Contributors', val: '64', icon: Users },
                { label: 'Uptime Protocol', val: '99.99%', icon: Zap },
                { label: 'Codebase Scale', val: '2M+', icon: Code }
              ].map((stat, i) => (
                <Card key={i} className="border-none bg-white rounded-[2.5rem] p-10 shadow-xl text-center">
                  <div className="h-12 w-12 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-6 text-blue-600">
                    <stat.icon className="h-6 w-6" />
                  </div>
                  <div className="text-4xl font-black text-slate-900 tracking-tight mb-2">{stat.val}</div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">{stat.label}</div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Open Positions */}
        <section id="positions" className="py-32">
          <div className="container mx-auto px-4">
            <div className="text-center mb-24">
              <h2 className="text-4xl md:text-6xl font-black text-slate-900 tracking-tighter mb-6">Open Node Allocations</h2>
              <p className="text-xl text-slate-500 font-medium">Join us in developing the world's first AI-native business OS.</p>
            </div>

            <div className="space-y-8 max-w-6xl mx-auto">
              {openPositions.map((pos, i) => (
                <motion.div
                  key={pos.id}
                  initial={{ opacity: 0, x: -30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Card
                    className="group border-none rounded-[3rem] bg-white p-1 md:p-1.5 shadow-xl hover:shadow-2xl transition-all cursor-pointer overflow-hidden"
                    onClick={() => handleApply(pos.title)}
                  >
                    <div className="p-10 md:p-12 flex flex-col md:flex-row items-center gap-12">
                      <div className={`h-24 w-24 rounded-[2rem] bg-gradient-to-br ${pos.gradient} text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                        <pos.icon className="h-10 w-10" />
                      </div>
                      <div className="flex-1 text-center md:text-left">
                        <div className="flex flex-wrap justify-center md:justify-start gap-4 mb-4">
                          <Badge className="bg-slate-100 text-slate-900 rounded-lg text-[10px] font-black uppercase tracking-widest px-4 py-1.5 border-none">{pos.department}</Badge>
                          <Badge className="bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase tracking-widest px-4 py-1.5 border-none">{pos.location}</Badge>
                        </div>
                        <h3 className="text-3xl font-black text-slate-900 tracking-tight leading-none mb-4 group-hover:text-blue-600 transition-colors">
                          {pos.title}
                        </h3>
                        <p className="text-slate-500 font-bold text-sm leading-relaxed max-w-2xl">
                          {pos.description}
                        </p>
                      </div>
                      <div className="text-center md:text-right shrink-0">
                        <div className="text-xl font-black text-slate-900 mb-6">{pos.salary}</div>
                        <Button className="rounded-2xl px-8 h-14 bg-slate-950 text-white font-black hover:bg-blue-600 active:scale-95 transition-all">
                          Apply Mission
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section id="culture" className="py-32 bg-slate-950 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-full h-full opacity-5 pointer-events-none">
            <Sparkles className="h-[1000px] w-[1000px]" />
          </div>

          <div className="container mx-auto px-4 relative z-10">
            <div className="text-center max-w-4xl mx-auto mb-24">
              <h2 className="text-4xl md:text-7xl font-black text-white tracking-tighter mb-8 italic text-shadow-glow">Built for Humans.</h2>
              <p className="text-xl text-slate-400 font-medium leading-relaxed">We treat our team as carefully as we treat our code. Every benefit is designed for long-term sustainability and performance.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {benefits.map((ben, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Card className="border-none bg-white/5 backdrop-blur-xl rounded-[3rem] p-10 h-full hover:bg-white/10 transition-colors group">
                    <div className={`h-16 w-16 rounded-[2rem] bg-white/5 flex items-center justify-center mb-10 group-hover:scale-110 transition-transform ${ben.color} shadow-lg`}>
                      <ben.icon className="h-8 w-8" />
                    </div>
                    <h3 className="text-2xl font-black text-white mb-4 tracking-tight">{ben.title}</h3>
                    <p className="text-slate-400 font-medium leading-relaxed">{ben.description}</p>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* General Application CTA */}
        <section className="py-48 bg-slate-50">
          <div className="container mx-auto px-4 max-w-6xl">
            <Card className="border-none bg-gradient-to-br from-slate-900 to-indigo-950 rounded-[4.5rem] p-12 md:p-32 text-center text-white shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-24 opacity-5">
                <Plane className="h-64 w-64" />
              </div>
              <div className="relative z-10">
                <h2 className="text-5xl md:text-8xl font-black mb-10 tracking-tighter leading-none">Don't see a fit? <br />Apply anyway.</h2>
                <p className="text-xl text-slate-400 font-medium mb-16 max-w-2xl mx-auto leading-relaxed">
                  We are always hunting for world-class talent. If you believe you belong at BlizFlow, send us your proof of work.
                </p>
                <div className="flex flex-wrap justify-center gap-8">
                  <Button
                    className="px-14 py-8 rounded-[2.5rem] bg-blue-600 text-white font-black text-xl hover:bg-blue-500 shadow-2xl shadow-blue-500/20 active:scale-95 transition-all"
                    onClick={() => handleApply('General Interest')}
                  >
                    Send Resume & Portfolio
                  </Button>
                  <Link href="/contact">
                    <Button className="px-14 py-8 rounded-[2.5rem] bg-white/5 border border-white/10 text-white font-black text-xl hover:bg-white/10 transition-all">
                      Talk to Founders
                    </Button>
                  </Link>
                </div>
                <div className="mt-20 flex flex-wrap justify-center items-center gap-12 grayscale opacity-40">
                  <div className="flex items-center gap-3 font-black text-sm"><Monitor className="h-5 w-5" /> 100% REMOTE</div>
                  <div className="flex items-center gap-3 font-black text-sm"><Coffee className="h-5 w-5" /> ASYNC CULTURE</div>
                  <div className="flex items-center gap-3 font-black text-sm"><Clock className="h-5 w-5" /> FLEXIBLE HOURS</div>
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
