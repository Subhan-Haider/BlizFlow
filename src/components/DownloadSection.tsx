'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Laptop, Smartphone, Puzzle, ArrowRight, CheckCircle, Star, Zap, Sparkles, ChevronRight, Monitor, Apple, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import downloadLinksService, { DownloadLink } from '@/services/downloadLinksService';

export default function DownloadSection() {
  const [downloadLinks, setDownloadLinks] = useState<DownloadLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const loadLinks = async () => {
      try {
        const links = await downloadLinksService.getDownloadLinks(true);
        setDownloadLinks(links);
      } catch (error) {
        console.error('Error loading download links:', error);
      } finally {
        setLoading(false);
      }
    };
    loadLinks();
  }, []);

  const handleDownload = async (link: DownloadLink) => {
    if (link.id) {
      try {
        await downloadLinksService.incrementDownloadCount(link.id);
      } catch (error) {
        console.error('Error incrementing download count:', error);
      }
    }
    window.open(link.url, '_blank');
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'desktop': return <Monitor className="h-6 w-6" />;
      case 'mobile':
      case 'android': return <Smartphone className="h-6 w-6" />;
      case 'ios': return <Apple className="h-6 w-6" />;
      case 'extension_chrome':
      case 'extension_edge':
      case 'extension_firefox': return <Puzzle className="h-6 w-6" />;
      default: return <Download className="h-6 w-6" />;
    }
  };

  const getCategoryTheme = (category: string) => {
    switch (category) {
      case 'desktop': return { gradient: 'from-blue-600 to-blue-600', bg: 'bg-blue-50', text: 'text-blue-600' };
      case 'mobile': return { gradient: 'from-emerald-600 to-pink-600', bg: 'bg-emerald-50', text: 'text-emerald-600' };
      case 'extensions': return { gradient: 'from-amber-500 to-orange-600', bg: 'bg-amber-50', text: 'text-amber-600' };
      default: return { gradient: 'from-slate-600 to-slate-800', bg: 'bg-slate-50', text: 'text-slate-600' };
    }
  };

  if (!mounted || loading) {
    return (
      <div className="py-32 flex flex-col items-center justify-center bg-white min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Synchronizing Binary Assets...</p>
      </div>
    );
  }

  const groupedLinks: Record<string, DownloadLink[]> = {};
  downloadLinks.forEach(link => {
    const category = link.type.includes('extension') ? 'extensions' :
      link.type === 'desktop' ? 'desktop' :
        ['mobile', 'android', 'ios'].includes(link.type) ? 'mobile' : 'other';
    if (!groupedLinks[category]) groupedLinks[category] = [];
    groupedLinks[category].push(link);
  });

  return (
    <section className="relative py-24 md:py-32 overflow-hidden bg-slate-50 selection:bg-blue-100">
      {/* Premium Backdrops */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-white to-transparent opacity-100" />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-100/40 blur-[100px] rounded-full animate-pulse" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-emerald-100/40 blur-[100px] rounded-full animate-pulse delay-1000" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        {/* Hero Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center max-w-4xl mx-auto mb-20 md:mb-32"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white shadow-sm border border-slate-100 text-blue-600 mb-8">
            <Sparkles className="h-4 w-4" />
            <span className="text-xs font-black uppercase tracking-[0.2em] leading-none">Cross-Platform Ready</span>
          </div>
          <h2 className="text-5xl md:text-8xl font-black text-slate-900 tracking-tighter mb-8 leading-[0.9]">
            Software without <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-blue-600 to-emerald-600 italic">boundaries.</span>
          </h2>
          <p className="text-xl md:text-2xl text-slate-500 font-medium max-w-2xl mx-auto leading-relaxed">
            Experience the full power of BlizFlow natively on your Desktop, Mobile, or directly in your browser.
          </p>
        </motion.div>

        {downloadLinks.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center p-16 rounded-[3rem] bg-white shadow-2xl border border-slate-100 max-w-2xl mx-auto"
          >
            <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-8 text-slate-300">
              <Download className="h-10 w-10" />
            </div>
            <h3 className="text-3xl font-black text-slate-900 mb-4 tracking-tight">Binary Deployment in Progress</h3>
            <p className="text-slate-500 font-medium mb-0">We are currently updating our distribution servers. Please check back in a few moments.</p>
          </motion.div>
        ) : (
          <div className="space-y-24 md:space-y-32">
            {Object.entries(groupedLinks).map(([category, links], catIdx) => {
              const theme = getCategoryTheme(category);
              return (
                <div key={category} className="relative">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12 border-b border-slate-200 pb-10">
                    <div>
                      <h3 className="text-4xl md:text-5xl font-black text-slate-900 capitalize tracking-tighter mb-4">
                        {category === 'extensions' ? 'Browser Extensions' : category === 'desktop' ? 'Desktop Experience' : 'Mobile Ecosystem'}
                      </h3>
                      <p className="text-lg text-slate-500 font-medium max-w-xl">
                        High-performance solutions tailored for {category} optimization.
                      </p>
                    </div>
                    <div className={`hidden md:flex h-16 w-16 rounded-2xl bg-gradient-to-br ${theme.gradient} items-center justify-center text-white shadow-2xl shadow-slate-200`}>
                      {category === 'desktop' ? <Monitor className="h-8 w-8" /> : category === 'mobile' ? <Smartphone className="h-8 w-8" /> : <Puzzle className="h-8 w-8" />}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {links.map((link, idx) => (
                      <motion.div
                        key={link.id || idx}
                        initial={{ opacity: 0, scale: 0.9 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: idx * 0.1, duration: 0.5 }}
                        whileHover={{ y: -12 }}
                        className="group"
                      >
                        <Card
                          className="h-full rounded-[2.5rem] bg-white/70 backdrop-blur-xl border-none shadow-xl hover:shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] transition-all cursor-pointer overflow-hidden flex flex-col"
                          onClick={() => handleDownload(link)}
                        >
                          <CardContent className="p-10 flex-1 flex flex-col">
                            <div className="flex justify-between items-start mb-8">
                              <div className={`p-4 rounded-2xl bg-gradient-to-br ${theme.gradient} text-white shadow-lg group-hover:scale-110 transition-transform`}>
                                {getTypeIcon(link.type)}
                              </div>
                              {link.version && (
                                <span className="px-4 py-1.5 rounded-full bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest leading-none">
                                  v{link.version}
                                </span>
                              )}
                            </div>

                            <div className="mb-10">
                              <h4 className="text-2xl font-black text-slate-900 mb-3 group-hover:text-blue-600 transition-colors">
                                {link.name}
                              </h4>
                              <p className="text-slate-500 font-bold text-sm leading-relaxed mb-6">
                                {link.description}
                              </p>

                              <div className="flex flex-wrap gap-3">
                                {link.fileSize && (
                                  <div className="px-3 py-1 rounded-lg bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-wider border border-slate-100">
                                    {link.fileSize} Binary
                                  </div>
                                )}
                                {link.downloadCount !== undefined && link.downloadCount > 0 && (
                                  <div className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-wider border border-emerald-100">
                                    {link.downloadCount.toLocaleString()}+ Users
                                  </div>
                                )}
                              </div>
                            </div>

                            <Button
                              className={`mt-auto w-full py-7 rounded-2xl text-base font-black bg-slate-900 hover:bg-slate-800 text-white transition-all group-hover:shadow-2xl active:scale-95`}
                            >
                              Get Started
                              <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-2 transition-transform" />
                            </Button>
                          </CardContent>

                          {/* Hover Accent */}
                          <div className={`absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r ${theme.gradient} opacity-0 group-hover:opacity-100 transition-opacity`} />
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Global Stats/Trust Bar */}
        <div className="mt-32 p-12 lg:p-16 rounded-[3.5rem] bg-slate-900 text-white relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_50%,rgba(59,130,246,0.1),transparent_50%)]" />
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 items-center text-center">

            <div className="space-y-2">
              <div className="text-4xl font-black tracking-tighter">100%</div>
              <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Secure Source</div>
            </div>

            <div className="space-y-2">
              <div className="text-4xl font-black tracking-tighter">Instant</div>
              <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Auto-Updates</div>
            </div>

            <div className="space-y-2">
              <div className="text-4xl font-black tracking-tighter">Hybrid</div>
              <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Sync Engine</div>
            </div>

            <div className="lg:border-l lg:border-slate-800 lg:pl-12 text-center lg:text-left">
              <div className="flex items-center justify-center lg:justify-start gap-2 text-blue-400 mb-2">
                <Globe className="h-4 w-4" />
                <span className="text-xs font-black uppercase tracking-widest">Global CDN</span>
              </div>
              <p className="text-slate-400 text-sm font-medium">Downloading from edge servers in Singapore, HK, and London.</p>
            </div>

          </div>
        </div>

        {/* Bottom Support */}
        <div className="mt-20 text-center">
          <p className="text-slate-400 font-bold text-sm mb-0 uppercase tracking-widest">
            Installation Issues? <Link href="/contact" className="text-blue-600 hover:text-blue-500 transition-colors ml-2 underline decoration-blue-200 underline-offset-4">Talk to an Agent</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
