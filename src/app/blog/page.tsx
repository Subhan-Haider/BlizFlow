'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  Calendar,
  User,
  BookOpen,
  TrendingUp,
  Lightbulb,
  ArrowRight,
  Clock,
  Tag,
  Share2,
  ThumbsUp,
  MessageCircle,
  Sparkles,
  ChevronRight,
  Filter,
  Zap,
  Bookmark,
  Mail,
  History as HistoryIcon
} from 'lucide-react';
import blogService, { BlogPost } from '@/services/blogService';
import { toast } from 'sonner';

const categories = ['All', 'Business Tips', 'CRM', 'Inventory', 'Finance', 'Productivity', 'Marketing', 'Tutorials', 'Updates'];

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    loadPosts();
  }, []);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const postsList = await blogService.getBlogPosts(true);
      setPosts(postsList);
    } catch (error) {
      console.error('Error loading blog posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredPosts = posts.filter(post => {
    const matchesSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (post.tags && post.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())));
    const matchesCategory = selectedCategory === 'All' || post.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (!mounted) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const featuredPost = filteredPosts.length > 0 ? filteredPosts[0] : null;
  const regularPosts = filteredPosts.length > 1 ? filteredPosts.slice(1) : (filteredPosts.length === 1 && searchQuery !== '' ? filteredPosts : []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-blue-100 italic-layers">
      <Header />

      <main className="flex-1">
        {/* Immersive Publication Hero */}
        <section className="relative pt-24 pb-20 md:pt-32 md:pb-32 overflow-hidden bg-slate-950 text-white">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 right-0 w-1/2 h-full bg-[radial-gradient(circle_at_100%_0%,rgba(59,130,246,0.2),transparent_70%)]" />
            <div className="absolute bottom-0 left-0 w-1/2 h-full bg-[radial-gradient(circle_at_0%_100%,rgba(139,92,246,0.1),transparent_70%)]" />
          </div>

          <div className="container mx-auto px-4 relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-4xl"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 mb-8 backdrop-blur-md">
                <BookOpen className="h-4 w-4" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] leading-none">BlizFlow Publication</span>
              </div>
              <h1 className="text-5xl md:text-8xl font-black tracking-tighter mb-8 leading-[0.9]">
                Insights for the <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 italic">Connected Economy.</span>
              </h1>
              <p className="text-xl md:text-2xl text-slate-400 font-medium max-w-2xl leading-relaxed mb-12">
                Deep dives into AI, finance, and the future of business management. Curated by the builders of BlizFlow.
              </p>

              {/* Sophisticated Search */}
              <div className="max-w-2xl relative group">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-hover:text-blue-400 transition-colors h-5 w-5" />
                <Input
                  placeholder="Search 1,000+ technical articles..."
                  className="h-16 pl-14 pr-8 rounded-2xl bg-white/5 border-white/10 text-white font-bold placeholder:text-slate-600 focus:bg-white/10 focus:ring-4 focus:ring-blue-500/10 transition-all border-none"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </motion.div>
          </div>
        </section>

        {/* Categories Bar */}
        <section className="bg-white border-b border-slate-200 sticky top-16 z-[30] shadow-sm">
          <div className="container mx-auto px-4">
            <div className="flex items-center gap-6 overflow-x-auto no-scrollbar py-6">
              <div className="flex items-center gap-2 shrink-0 border-r border-slate-200 pr-6 mr-2">
                <Filter className="h-4 w-4 text-slate-400" />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Filter By</span>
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
          </div>
        </section>

        {/* Featured Content */}
        {featuredPost && (
          <section className="py-24 bg-white relative overflow-hidden">
            <div className="container mx-auto px-4">
              <div className="flex items-center gap-2 mb-12">
                <Zap className="h-5 w-5 text-amber-500" />
                <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase tracking-widest text-xs">Featured Transmission</h2>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="group relative"
              >
                <Card className="border-none bg-slate-50 rounded-[3rem] overflow-hidden flex flex-col lg:flex-row shadow-2xl items-stretch">
                  {/* Image Hub */}
                  <div className="lg:w-[55%] relative h-[400px] lg:h-auto overflow-hidden">
                    {featuredPost.featuredImage ? (
                      <Image src={featuredPost.featuredImage} alt={featuredPost.title} fill className="object-cover group-hover:scale-105 transition-transform duration-1000" />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-600 to-indigo-900 flex items-center justify-center p-20">
                        <BookOpen className="h-48 w-48 text-white/10" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 via-transparent to-transparent" />
                  </div>

                  {/* Content Hub */}
                  <div className="lg:w-[45%] p-12 md:p-16 flex flex-col justify-center">
                    <div className="flex items-center gap-4 mb-8">
                      <Badge className="bg-blue-600 rounded-lg text-[10px] font-black uppercase tracking-widest px-4 py-1.5">{featuredPost.category}</Badge>
                      <div className="flex items-center gap-2 text-slate-400 font-bold text-xs">
                        <Clock className="h-4 w-4" />
                        {featuredPost.readTime}min read
                      </div>
                    </div>
                    <h3 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter mb-8 leading-tight group-hover:text-blue-600 transition-colors">
                      {featuredPost.title}
                    </h3>
                    <p className="text-xl text-slate-500 font-medium leading-relaxed mb-10">
                      {featuredPost.excerpt}
                    </p>
                    <div className="flex items-center justify-between mt-auto pt-10 border-t border-slate-200">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-slate-200 border-2 border-white shadow-sm flex items-center justify-center">
                          <User className="h-4 w-4 text-slate-600" />
                        </div>
                        <div>
                          <div className="text-sm font-black text-slate-900">{featuredPost.author}</div>
                          <div className="text-[10px] font-bold text-slate-400">BlizFlow Research</div>
                        </div>
                      </div>
                      <Link href={`/blog/${featuredPost.id}`}>
                        <Button className="h-14 w-14 rounded-2xl bg-slate-900 hover:bg-blue-600 text-white shadow-xl transition-all">
                          <ArrowRight className="h-6 w-6" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </div>
          </section>
        )}

        {/* Article Grid */}
        <section className="py-24 bg-slate-50">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-16">
              <div className="flex items-center gap-2">
                <HistoryIcon className="h-5 w-5 text-blue-600" />
                <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase tracking-widest text-xs">Recent Updates</h2>
              </div>
              <div className="text-slate-400 text-xs font-bold uppercase tracking-widest">
                {filteredPosts.length} Artifacts Indexed
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
              {regularPosts.map((post, idx) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  whileHover={{ y: -10 }}
                >
                  <Card className="h-full border-none rounded-[2.5rem] bg-white shadow-xl hover:shadow-2xl transition-all overflow-hidden flex flex-col group">
                    <div className="relative h-64 overflow-hidden">
                      {post.featuredImage ? (
                        <Image src={post.featuredImage} alt={post.title} fill className="object-cover group-hover:scale-110 transition-transform duration-700" />
                      ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-slate-200 to-slate-100 flex items-center justify-center">
                          <Sparkles className="h-12 w-12 text-slate-300" />
                        </div>
                      )}
                      <div className="absolute top-6 left-6">
                        <Badge className="bg-white/90 backdrop-blur-md text-slate-950 rounded-lg text-[9px] font-black uppercase tracking-widest px-3 py-1 border-none shadow-sm">
                          {post.category}
                        </Badge>
                      </div>
                      <div className="absolute bottom-6 right-6">
                        <button className="h-10 w-10 rounded-full bg-black/20 backdrop-blur-md text-white border border-white/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Bookmark className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <CardContent className="p-10 flex-1 flex flex-col">
                      <div className="flex items-center gap-4 text-slate-400 font-bold text-[10px] uppercase tracking-widest mb-6">
                        <span className="flex items-center gap-1.5"><Calendar className="h-3 w-3" /> {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                        <span className="h-1 w-1 bg-slate-300 rounded-full" />
                        <span className="flex items-center gap-1.5"><Clock className="h-3 w-3" /> {post.readTime}min</span>
                      </div>
                      <h4 className="text-2xl font-black text-slate-900 tracking-tight leading-tight mb-4 group-hover:text-blue-600 transition-colors">
                        {post.title}
                      </h4>
                      <p className="text-slate-500 font-bold text-sm leading-relaxed mb-10 line-clamp-3">
                        {post.excerpt}
                      </p>
                      <div className="mt-auto pt-8 border-t border-slate-50 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-slate-950 font-black text-xs uppercase tracking-tighter">
                          {post.author}
                        </div>
                        <Link href={`/blog/${post.id}`} className="inline-flex items-center gap-2 font-black text-blue-600 text-[10px] uppercase tracking-widest hover:gap-4 transition-all">
                          Access <ChevronRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {filteredPosts.length === 0 && (
              <div className="text-center py-32">
                <Search className="h-16 w-16 text-slate-200 mx-auto mb-6" />
                <h3 className="text-2xl font-black text-slate-900 mb-2">No transmissions found.</h3>
                <p className="text-slate-500 font-medium">Try matching different frequency modules in your search query.</p>
              </div>
            )}
          </div>
        </section>

        {/* Newsletter / CTA */}
        <section className="py-24">
          <div className="container mx-auto px-4 max-w-4xl">
            <Card className="border-none bg-indigo-950 rounded-[3.5rem] p-12 md:p-24 text-center text-white relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 p-20 opacity-5 pointer-events-none">
                <Mail className="h-64 w-64" />
              </div>
              <div className="relative z-10">
                <h2 className="text-4xl md:text-6xl font-black mb-8 tracking-tighter">Sync with the future.</h2>
                <p className="text-xl text-indigo-200 font-medium mb-12 max-w-xl mx-auto leading-relaxed">Join 20,000+ readers receiving our bi-weekly intelligence report on AI & Business.</p>
                <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
                  <Input placeholder="Secure Email Gateway" className="h-14 rounded-2xl bg-white/10 border-white/20 text-white font-bold placeholder:text-indigo-700/50" />
                  <Button className="h-14 px-8 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black active:scale-95 transition-all">
                    Subscribe
                  </Button>
                </div>
                <p className="text-xs text-indigo-400/50 mt-8 font-bold uppercase tracking-widest">Encrypted Transmission • One-Click Unsubscribe</p>
              </div>
            </Card>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}
