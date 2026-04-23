'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  BookOpen,
  Video,
  FileText,
  Download,
  Play,
  Search,
  Filter,
  Clock,
  User,
  Star,
  ArrowRight,
  GraduationCap,
  Lightbulb,
  CheckCircle,
  Sparkles,
  ChevronRight,
  Layers,
  Database,
  ShieldCheck,
  Zap,
  Monitor
} from 'lucide-react';
import guidesService, { Guide } from '@/services/guidesService';

const categories = ['All', 'Getting Started', 'Invoicing', 'CRM', 'Inventory', 'Reports', 'Marketing', 'Analytics', 'Integrations'];
const types = ['All', 'Video', 'Article', 'PDF', 'Interactive'];
const difficulties = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export default function GuidesPage() {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    loadGuides();
  }, []);

  const loadGuides = async () => {
    setLoading(true);
    try {
      const guidesList = await guidesService.getGuides(true);
      setGuides(guidesList);
    } catch (error) {
      console.error('Error loading guides:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredGuides = guides.filter(guide => {
    const matchesSearch = !searchQuery || guide.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      guide.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (guide.tags && guide.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())));
    const matchesCategory = selectedCategory === 'All' || guide.category === selectedCategory;
    const matchesType = selectedType === 'All' || guide.type === selectedType.toLowerCase();
    const matchesDifficulty = selectedDifficulty === 'All' || guide.difficulty === selectedDifficulty;
    return matchesSearch && matchesCategory && matchesType && matchesDifficulty;
  });

  if (!mounted) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const getTypeIcon = (type: string, className?: string) => {
    switch (type) {
      case 'video': return <Video className={className} />;
      case 'article': return <FileText className={className} />;
      case 'pdf': return <Download className={className} />;
      case 'interactive': return <Play className={className} />;
      default: return <BookOpen className={className} />;
    }
  };

  const getTypeTheme = (type: string) => {
    switch (type) {
      case 'video': return 'from-blue-600 to-indigo-600';
      case 'article': return 'from-emerald-600 to-teal-600';
      case 'pdf': return 'from-amber-600 to-orange-600';
      case 'interactive': return 'from-purple-600 to-pink-600';
      default: return 'from-slate-600 to-slate-800';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-blue-100 italic-layers">
      <Header />

      <main className="flex-1">
        {/* Academy Hero */}
        <section className="relative pt-24 pb-32 md:pt-48 md:pb-56 overflow-hidden bg-slate-950 text-white">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,rgba(59,130,246,0.15),transparent_70%)]" />
            <div className="absolute bottom-0 right-0 w-[800px] h-[800px] bg-blue-600/10 blur-[150px] rounded-full translate-x-1/2 translate-y-1/2" />
          </div>

          <div className="container mx-auto px-4 relative z-10">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="max-w-4xl"
            >
              <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/5 border border-white/10 text-blue-400 mb-10 backdrop-blur-md">
                <GraduationCap className="h-4 w-4" />
                <span className="text-xs font-black uppercase tracking-[0.3em]">BlizFlow Academy</span>
              </div>
              <h1 className="text-6xl md:text-9xl font-black tracking-tighter mb-12 leading-[0.85]">
                Master the <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-br from-blue-400 via-indigo-400 to-purple-500 italic text-shadow-glow">Intelligence.</span>
              </h1>
              <p className="text-xl md:text-2xl text-slate-400 font-medium max-w-2xl leading-relaxed mb-16">
                Redefine your operational excellence with our curated library of technical guides, masterclasses, and interactive modules.
              </p>

              {/* Advanced Search Interface */}
              <div className="max-w-2xl relative group">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors h-5 w-5" />
                <Input
                  placeholder="Query technical documentation or guides..."
                  className="h-20 pl-16 pr-8 rounded-3xl bg-white/5 border-white/10 text-white font-black text-lg placeholder:text-slate-600 focus:bg-white/10 focus:ring-[12px] focus:ring-blue-500/10 transition-all border-none"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </motion.div>
          </div>
        </section>

        {/* Global Filter Matrix */}
        <section className="bg-white border-b border-slate-200 sticky top-16 z-[30] shadow-sm">
          <div className="container mx-auto px-4 py-8 space-y-8">
            {/* Categories */}
            <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-2 shrink-0 border-r border-slate-200 pr-6 mr-2">
                <Filter className="h-4 w-4 text-slate-400" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Library</span>
              </div>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 px-6 py-2 rounded-xl text-sm font-black transition-all ${selectedCategory === cat
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Types & Difficulty */}
            <div className="flex flex-wrap items-center gap-12">
              <div className="flex items-center gap-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 pr-2">Module Type</span>
                <div className="flex items-center gap-2 p-1.5 bg-slate-50 rounded-2xl border border-slate-100">
                  {types.map((type) => (
                    <button
                      key={type}
                      onClick={() => setSelectedType(type)}
                      className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${selectedType === type ? 'bg-white text-blue-600 shadow-sm border border-slate-100' : 'text-slate-400 hover:text-slate-600'
                        }`}
                    >
                      {type !== 'All' && getTypeIcon(type.toLowerCase(), 'h-3 w-3')}
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 pr-2">Difficulty</span>
                <div className="flex items-center gap-2 p-1.5 bg-slate-50 rounded-2xl border border-slate-100">
                  {difficulties.map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setSelectedDifficulty(diff)}
                      className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${selectedDifficulty === diff ? 'bg-white text-emerald-600 shadow-sm border border-slate-100' : 'text-slate-400 hover:text-slate-600'
                        }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Guides Matrix */}
        <section className="py-24 bg-slate-50">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-16">
              <div className="flex items-center gap-3">
                <Layers className="h-6 w-6 text-blue-600" />
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Available Modules</h2>
              </div>
              <Badge variant="outline" className="h-10 px-6 rounded-full border-slate-200 text-slate-500 font-bold uppercase tracking-widest text-[10px]">
                {filteredGuides.length} Artifacts Indexed
              </Badge>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <div key={i} className="h-[450px] rounded-[3rem] bg-white animate-pulse" />
                ))}
              </div>
            ) : filteredGuides.length === 0 ? (
              <div className="text-center py-48 bg-white rounded-[4rem] shadow-sm border border-slate-100">
                <div className="h-24 w-24 bg-slate-50 rounded-[2rem] flex items-center justify-center mx-auto mb-8 text-slate-300">
                  <Search className="h-10 w-10" />
                </div>
                <h3 className="text-2xl font-black text-slate-900 mb-4 tracking-tight">Zero Modules Found</h3>
                <p className="text-slate-500 font-medium max-w-md mx-auto leading-relaxed">Adjust your frequency filters or check your query matrix for possible synchronization errors.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
                {filteredGuides.map((guide, idx) => (
                  <motion.div
                    key={guide.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <Card className="h-full border-none rounded-[3.5rem] bg-white shadow-xl hover:shadow-2xl transition-all group overflow-hidden flex flex-col items-stretch">
                      {/* Visual Side */}
                      <div className={`relative h-64 overflow-hidden bg-gradient-to-br ${getTypeTheme(guide.type)}`}>
                        <div className="absolute inset-0 bg-black/10 transition-colors group-hover:bg-transparent" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          {getTypeIcon(guide.type, 'h-24 w-24 text-white/20 group-hover:scale-110 group-hover:text-white/40 transition-all duration-700')}
                        </div>
                        <div className="absolute top-8 left-8">
                          <Badge className="bg-white/90 backdrop-blur-lg text-slate-950 rounded-xl px-5 py-1.5 font-black uppercase tracking-widest text-[10px] border-none shadow-xl">
                            {guide.category}
                          </Badge>
                        </div>
                        <div className="absolute bottom-8 right-8">
                          <div className="h-12 w-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/10 group-hover:bg-white group-hover:text-slate-950 transition-all">
                            {guide.type === 'video' ? <Play className="h-6 w-6" /> : guide.type === 'pdf' ? <Download className="h-6 w-6" /> : <ChevronRight className="h-6 w-6" />}
                          </div>
                        </div>
                      </div>

                      {/* Content Side */}
                      <CardContent className="p-12 flex-1 flex flex-col">
                        <div className="flex items-center gap-6 mb-8">
                          <div className="flex items-center gap-2 text-slate-400 font-black text-[10px] uppercase tracking-widest">
                            <Clock className="h-3.5 w-3.5" />
                            {guide.duration || 'Variable'}
                          </div>
                          <div className="flex items-center gap-2 text-amber-500 font-black text-[10px] uppercase tracking-widest">
                            <Star className="h-3.5 w-3.5 fill-amber-500" />
                            {guide.rating || '4.9'}
                          </div>
                          <Badge variant="secondary" className="bg-emerald-50 text-emerald-600 border-none rounded-lg text-[10px] px-3 font-black uppercase tracking-widest ml-auto">
                            {guide.difficulty}
                          </Badge>
                        </div>

                        <h3 className="text-3xl font-black text-slate-900 tracking-tight leading-none mb-6 group-hover:text-blue-600 transition-colors">
                          {guide.title}
                        </h3>
                        <p className="text-slate-500 font-bold text-sm leading-relaxed mb-12 line-clamp-3">
                          {guide.description}
                        </p>

                        <div className="mt-auto pt-10 border-t border-slate-100 flex items-center justify-between">
                          <div className="flex -space-x-4">
                            {[1, 2, 3].map(p => (
                              <div key={p} className="h-10 w-10 rounded-full bg-slate-100 border-4 border-white overflow-hidden flex items-center justify-center">
                                <User className="h-5 w-5 text-slate-300" />
                              </div>
                            ))}
                            <div className="h-10 w-10 rounded-full bg-blue-50 border-4 border-white flex items-center justify-center text-[10px] font-black text-blue-600">
                              +5k
                            </div>
                          </div>
                          <Button
                            className="rounded-2xl h-14 px-8 bg-slate-950 hover:bg-blue-600 text-white font-black text-sm active:scale-95 transition-all"
                            onClick={() => {
                              if (guide.type === 'video') window.open(guide.youtubeUrl || `https://www.youtube.com/watch?v=${guide.youtubeVideoId}`, '_blank');
                              else if (guide.type === 'pdf') window.open(guide.pdfUrl, '_blank');
                              else if (guide.type === 'article') window.open(guide.articleUrl, '_blank');
                            }}
                          >
                            Access Content <ArrowRight className="ml-2 h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Support Ecosystem */}
        <section className="py-24 bg-white border-y border-slate-100">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
              {[
                { title: 'Interactive Sessions', desc: 'Book a live workshop with our implementation scientists.', icon: Monitor, btn: 'Schedule Workshop' },
                { title: 'Certification Matrix', desc: 'Become a certified BlizFlow administrator and join the partner program.', icon: ShieldCheck, btn: 'Start Certification' },
                { title: 'Dev Community', desc: 'Access low-level documentation and API implementation guides.', icon: Database, btn: 'Join Discord' }
              ].map((box, i) => (
                <div key={i} className="space-y-8">
                  <div className="h-16 w-16 rounded-[2rem] bg-slate-50 flex items-center justify-center text-blue-600 mb-8">
                    <box.icon className="h-8 w-8" />
                  </div>
                  <h3 className="text-3xl font-black text-slate-900 tracking-tight">{box.title}</h3>
                  <p className="text-lg text-slate-500 font-medium leading-relaxed">{box.desc}</p>
                  <button className="flex items-center gap-2 font-black text-blue-600 text-[10px] uppercase tracking-[0.2em] hover:gap-4 transition-all">
                    {box.btn} <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Global Academy CTA */}
        <section className="py-48">
          <div className="container mx-auto px-4 max-w-6xl">
            <Card className="border-none bg-gradient-to-br from-blue-700 to-indigo-900 rounded-[4.5rem] p-12 md:p-32 text-center text-white shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-24 opacity-5 pointer-events-none">
                <GraduationCap className="h-96 w-96" />
              </div>
              <div className="relative z-10">
                <h2 className="text-5xl md:text-8xl font-black mb-10 tracking-tighter leading-none">Your journey to <br />mastery starts now.</h2>
                <p className="text-xl text-blue-100/70 font-medium mb-16 max-w-xl mx-auto leading-relaxed">Join 5,000+ businesses who have certified their teams with the BlizFlow Academy.</p>
                <div className="flex flex-wrap justify-center gap-6">
                  <Link href="/sign-up">
                    <Button className="px-12 py-7 rounded-[2.5rem] bg-white text-blue-700 font-black text-xl hover:bg-blue-50 shadow-2xl shadow-blue-500/20 active:scale-95 transition-all">
                      Create Free Account
                    </Button>
                  </Link>
                  <Link href="/contact">
                    <Button className="px-12 py-7 rounded-[2.5rem] bg-white/5 border border-white/10 text-white font-black text-xl hover:bg-white/10 transition-all">
                      Talk to an Expert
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
