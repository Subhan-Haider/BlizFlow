'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  PlusCircle, Trash2, ArrowLeft, TrendingUp, Users,
  DollarSign, Percent, RefreshCw, Copy, Check, ChevronDown,
  Wallet, Activity, X, History, Bookmark
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────
interface Partner {
  id: string;
  name: string;
  investment: string;
  customPct: string;
}

interface Result {
  id: string;
  name: string;
  investment: number;
  investmentPct: number;
  profitPct: number;
  profitShare: number;
  payout: number;
}

const CURRENCIES = [
  { code: 'CAD', symbol: 'CA$' },
  { code: 'USD', symbol: '$' },
  { code: 'EUR', symbol: '€' },
  { code: 'GBP', symbol: '£' },
  { code: 'AED', symbol: 'AED' },
  { code: 'PKR', symbol: '₨' },
];

const uid = () => Math.random().toString(36).slice(2, 9);

const defaultPartners: Partner[] = [
  { id: uid(), name: 'Partner A', investment: '80', customPct: '' },
  { id: uid(), name: 'Partner B', investment: '20', customPct: '' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function fmt(n: number, symbol: string) {
  return `${symbol}${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ProfitSplitPage() {
  const [partners, setPartners] = useState<Partner[]>(defaultPartners);
  const [finalAmount, setFinalAmount] = useState('219');
  const [mode, setMode] = useState<'auto' | 'custom'>('auto');
  const [currency, setCurrency] = useState(CURRENCIES[0]);
  const [showCurrencyMenu, setShowCurrencyMenu] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [totalInvestment, setTotalInvestment] = useState(0);
  const [totalProfit, setTotalProfit] = useState(0);
  const [pctError, setPctError] = useState('');
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // ── Persistence ──
  useEffect(() => {
    const saved = localStorage.getItem('blizflow_profit_split');
    const savedHistory = localStorage.getItem('blizflow_profit_history');
    
    if (saved) {
      try {
        const data = JSON.parse(saved);
        if (data.partners) setPartners(data.partners);
        if (data.finalAmount) setFinalAmount(data.finalAmount);
        if (data.mode) setMode(data.mode);
        if (data.currency) {
          const found = CURRENCIES.find(c => c.code === data.currency.code);
          if (found) setCurrency(found);
        }
      } catch (e) { console.error("Persistence load error", e); }
    }

    if (savedHistory) {
      try { setHistory(JSON.parse(savedHistory)); }
      catch (e) { console.error("History load error", e); }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('blizflow_profit_split', JSON.stringify({
      partners, finalAmount, mode, currency
    }));
  }, [partners, finalAmount, mode, currency]);

  useEffect(() => {
    localStorage.setItem('blizflow_profit_history', JSON.stringify(history));
  }, [history]);

  // ── History Actions ──
  const saveToHistory = () => {
    const newItem = {
      id: uid(),
      timestamp: new Date().toISOString(),
      finalAmount,
      totalInvestment,
      totalProfit,
      currency: currency.code,
      partners: [...partners],
      mode
    };
    setHistory(prev => [newItem, ...prev].slice(0, 10)); // Keep last 10
    toast.success("Calculation saved to history!");
  };

  const loadFromHistory = (item: any) => {
    setPartners(item.partners);
    setFinalAmount(item.finalAmount);
    setMode(item.mode);
    const found = CURRENCIES.find(c => c.code === item.currency);
    if (found) setCurrency(found);
    setShowHistory(false);
    toast.success("Loaded from history");
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  // ── Calculate ──────────────────────────────────────────────────────────────
  const calculate = useCallback(() => {
    const inv = partners.map(p => parseFloat(p.investment) || 0);
    const total = inv.reduce((s, v) => s + v, 0);
    const final = parseFloat(finalAmount) || 0;
    const profit = final - total;

    setTotalInvestment(total);
    setTotalProfit(profit);

    if (mode === 'custom') {
      const pcts = partners.map(p => parseFloat(p.customPct) || 0);
      const sum = pcts.reduce((s, v) => s + v, 0);
      if (Math.abs(sum - 100) > 0.01 && sum !== 0) {
        setPctError(`Percentages sum to ${sum.toFixed(1)}% — must equal 100%`);
      } else {
        setPctError('');
      }
      setResults(partners.map((p, i) => ({
        id: p.id,
        name: p.name || `Partner ${i + 1}`,
        investment: inv[i],
        investmentPct: total > 0 ? (inv[i] / total) * 100 : 0,
        profitPct: pcts[i],
        profitShare: profit * (pcts[i] / 100),
        payout: inv[i] + profit * (pcts[i] / 100),
      })));
    } else {
      setPctError('');
      setResults(partners.map((p, i) => {
        const pct = total > 0 ? (inv[i] / total) * 100 : 100 / partners.length;
        return {
          id: p.id,
          name: p.name || `Partner ${i + 1}`,
          investment: inv[i],
          investmentPct: pct,
          profitPct: pct,
          profitShare: profit * (pct / 100),
          payout: inv[i] + profit * (pct / 100),
        };
      }));
    }
  }, [partners, finalAmount, mode]);

  useEffect(() => { calculate(); }, [calculate]);

  // ── Partner helpers ────────────────────────────────────────────────────────
  const addPartner = () =>
    setPartners(p => [...p, { id: uid(), name: `Partner ${p.length + 1}`, investment: '', customPct: '' }]);

  const removePartner = (id: string) =>
    setPartners(p => p.filter(x => x.id !== id));

  const updatePartner = (id: string, field: keyof Partner, val: string) =>
    setPartners(p => p.map(x => x.id === id ? { ...x, [field]: val } : x));

  // ── Copy summary ──────────────────────────────────────────────────────────
  const copySummary = () => {
    const sym = currency.symbol;
    const lines = [
      `Profit Split Summary`,
      `Total Investment: ${fmt(totalInvestment, sym)}`,
      `Final Amount: ${fmt(parseFloat(finalAmount) || 0, sym)}`,
      `Total Profit: ${fmt(totalProfit, sym)}`,
      '',
      ...results.map(r =>
        `${r.name}: Invested ${fmt(r.investment, sym)} | Profit Share ${r.profitPct.toFixed(1)}% = ${fmt(r.profitShare, sym)} | Payout ${fmt(r.payout, sym)}`
      ),
    ].join('\n');
    navigator.clipboard.writeText(lines);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const sym = currency.symbol;
  const finalVal = parseFloat(finalAmount) || 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900/50 font-sans pb-20">
      <main className="max-w-6xl mx-auto px-4 py-8 sm:py-12 space-y-8">
        {/* ── Header Area (Native Style) ── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-8">
          <div>
            <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-400/20 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full mb-4">
              <TrendingUp className="h-3 w-3" /> Productivity Tool
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
              Profit Split <span className="text-slate-400">Calculator</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-base mt-2 font-medium">
              Calculate fair distributions based on investment ratios or custom splits.
            </p>
          </div>

          <div className="flex items-center gap-3">
             <button
              onClick={() => setShowHistory(true)}
              className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white text-sm font-bold px-4 py-2.5 rounded-2xl shadow-sm hover:shadow-md transition-all"
            >
              <History className="h-4 w-4 text-indigo-500" />
              <span className="hidden sm:inline">History</span>
              {history.length > 0 && <span className="w-5 h-5 bg-indigo-600 text-white text-[10px] rounded-full flex items-center justify-center">{history.length}</span>}
            </button>
             <div className="relative">
              <button
                onClick={() => setShowCurrencyMenu(v => !v)}
                className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white text-sm font-bold px-4 py-2.5 rounded-2xl shadow-sm hover:shadow-md transition-all"
              >
                {currency.code} ({currency.symbol}) <ChevronDown className="h-4 w-4 opacity-50" />
              </button>
              <AnimatePresence>
                {showCurrencyMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="absolute right-0 mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-2xl z-50 min-w-[120px]"
                  >
                    {CURRENCIES.map(c => (
                      <button
                        key={c.code}
                        onClick={() => { setCurrency(c); setShowCurrencyMenu(false); }}
                        className={`w-full px-4 py-3 text-sm font-bold text-left transition-colors ${currency.code === c.code ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-white/70 hover:bg-slate-50 dark:hover:bg-white/5'}`}
                      >
                        {c.code} <span className="text-slate-400 font-normal">{c.symbol}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* ── LEFT: Inputs ── */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-5 space-y-6"
          >
            {/* Final Amount */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[2.5rem] p-8 shadow-sm">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 block mb-4">Total Amount to Split</label>
              <div className="relative">
                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-indigo-500 font-black text-xl sm:text-2xl">{sym}</span>
                <input
                  type="number"
                  value={finalAmount}
                  onChange={e => setFinalAmount(e.target.value)}
                  placeholder="219"
                  className="w-full pl-24 pr-6 py-6 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl text-slate-900 dark:text-white font-black text-3xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all shadow-inner"
                />
              </div>
            </div>

            {/* Mode Toggle */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-2 shadow-sm flex gap-2">
              {(['auto', 'custom'] as const).map(m => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`flex-1 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${mode === m ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
                >
                  {m === 'auto' ? '⚖ Auto Investment Ratio' : '✏ Custom % Split'}
                </button>
              ))}
            </div>

            {/* Partners List */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                  <Users className="h-4 w-4" /> Partners ({partners.length})
                </h3>
              </div>
              
              <AnimatePresence mode="popLayout">
                {partners.map((p, i) => (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20, height: 0 }}
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm group hover:border-indigo-300 dark:hover:border-indigo-900 transition-all"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex flex-col gap-1 w-full">
                        <label className="text-[9px] font-black uppercase tracking-widest text-indigo-500 mb-1">Partner Name</label>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-slate-400 dark:text-slate-600 text-xs font-black shrink-0">
                            {i + 1}
                          </div>
                          <input
                            value={p.name}
                            onChange={e => updatePartner(p.id, 'name', e.target.value)}
                            className="bg-transparent text-slate-900 dark:text-white font-black text-lg focus:outline-none focus:text-indigo-600 transition-colors w-full"
                            placeholder={`e.g. Partner ${i + 1}`}
                          />
                        </div>
                      </div>
                      {partners.length > 2 && (
                        <button onClick={() => removePartner(p.id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors shrink-0">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Investment</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-xs font-bold">{sym}</span>
                          <input
                            type="number"
                            value={p.investment}
                            onChange={e => updatePartner(p.id, 'investment', e.target.value)}
                            placeholder="0.00"
                            className="w-full pl-14 pr-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white font-bold text-sm focus:outline-none focus:border-indigo-500 transition-all shadow-inner"
                          />
                        </div>
                      </div>
                      {mode === 'custom' && (
                        <div className="space-y-1.5">
                          <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Profit Share</label>
                          <div className="relative">
                            <input
                              type="number"
                              value={p.customPct}
                              onChange={e => updatePartner(p.id, 'customPct', e.target.value)}
                              placeholder="50"
                              className="w-full pl-4 pr-9 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white font-bold text-sm focus:outline-none focus:border-indigo-500 transition-all shadow-inner"
                            />
                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600 text-sm">%</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {pctError && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-red-500 text-[10px] font-black uppercase tracking-widest px-2 py-2 bg-red-50 dark:bg-red-950/30 rounded-xl flex items-center gap-2">
                  <X className="h-3 w-3" /> {pctError}
                </motion.p>
              )}

              <button
                onClick={addPartner}
                className="w-full py-5 rounded-[2rem] bg-indigo-50 dark:bg-indigo-900/10 border-2 border-dashed border-indigo-200 dark:border-indigo-900/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600 hover:text-white hover:border-transparent transition-all text-sm font-black uppercase tracking-widest flex items-center justify-center gap-2 group shadow-sm hover:shadow-xl hover:shadow-indigo-500/20 active:scale-[0.98]"
              >
                <PlusCircle className="h-5 w-5 transition-transform group-hover:rotate-90" /> Add New Partner
              </button>
            </div>
          </motion.div>

          {/* ── RIGHT: Results ── */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 }}
            className="lg:col-span-7 space-y-6"
          >
            {/* Quick Summary Grid */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Total Capital', value: fmt(totalInvestment, sym), icon: <Wallet className="h-4 w-4" />, color: 'text-blue-600', bg: 'bg-blue-50' },
                { label: 'Net Profit', value: fmt(totalProfit, sym), icon: <TrendingUp className="h-4 w-4" />, color: totalProfit >= 0 ? 'text-emerald-600' : 'text-red-600', bg: totalProfit >= 0 ? 'bg-emerald-50' : 'bg-red-50' },
                { label: 'Split Yield', value: `${((totalProfit/totalInvestment)*100 || 0).toFixed(1)}%`, icon: <Activity className="h-4 w-4" />, color: 'text-violet-600', bg: 'bg-violet-50' },
              ].map(card => (
                <div key={card.label} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[2rem] p-6 shadow-sm">
                  <div className={`w-10 h-10 ${card.bg} dark:bg-slate-900 rounded-2xl flex items-center justify-center mb-4 ${card.color} shadow-sm`}>
                    {card.icon}
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">{card.label}</p>
                  <p className={`font-black text-base sm:text-xl ${card.color} truncate`}>{card.value}</p>
                </div>
              ))}
            </div>

            {/* Distribution List */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Distribution Breakdown</h3>
                <button
                  onClick={saveToHistory}
                  className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-200 transition-colors"
                >
                  <Bookmark className="h-3 w-3" /> Save to History
                </button>
              </div>
              <AnimatePresence mode="popLayout">
                {results.map((r, i) => (
                  <motion.div
                    key={r.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    className="relative bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[2rem] p-6 sm:p-8 overflow-hidden shadow-sm"
                  >
                    {/* Visual share indicator */}
                    <motion.div
                      className="absolute bottom-0 left-0 h-1.5 bg-gradient-to-r from-indigo-500 to-violet-600"
                      initial={{ width: 0 }}
                      animate={{ width: `${r.profitPct}%` }}
                      transition={{ duration: 1, delay: i * 0.1, ease: "easeOut" }}
                    />

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-8">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-[1.5rem] bg-indigo-600 flex items-center justify-center text-white font-black text-xl shadow-xl shadow-indigo-500/20">
                          {r.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-slate-900 dark:text-white font-black text-xl">{r.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                             <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded-md">
                               {r.profitPct.toFixed(1)}% Share
                             </span>
                             <span className="text-[10px] font-bold text-slate-400">
                               {r.investmentPct.toFixed(0)}% Investment
                             </span>
                          </div>
                        </div>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Final Return</p>
                        <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">{fmt(r.payout, sym)}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="bg-slate-50 dark:bg-slate-900 rounded-2xl p-4">
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Initial</p>
                        <p className="text-slate-600 dark:text-slate-300 font-bold text-sm">{fmt(r.investment, sym)}</p>
                      </div>
                      <div className="bg-indigo-50 dark:bg-indigo-900/10 rounded-2xl p-4">
                        <p className="text-[9px] font-black uppercase tracking-widest text-indigo-400 mb-1">Profit</p>
                        <p className="text-indigo-600 dark:text-indigo-400 font-black text-sm">+{fmt(r.profitShare, sym)}</p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900 rounded-2xl p-4">
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Yield</p>
                        <p className="text-slate-600 dark:text-slate-300 font-bold text-sm">{((r.profitShare/r.investment)*100 || 0).toFixed(0)}%</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Final Actions */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <button
                onClick={copySummary}
                className="flex-1 flex items-center justify-center gap-3 bg-slate-900 dark:bg-white dark:text-slate-900 text-white font-black py-5 rounded-[2rem] transition-all hover:scale-[1.02] active:scale-95 text-sm shadow-xl"
              >
                {copied ? <><Check className="h-5 w-5" /> Breakdown Copied!</> : <><Copy className="h-5 w-5" /> Copy Detailed Summary</>}
              </button>
              <button
                onClick={saveToHistory}
                className="flex-1 flex items-center justify-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white font-black py-5 rounded-[2rem] transition-all hover:scale-[1.02] active:scale-95 text-sm shadow-sm"
              >
                <Bookmark className="h-5 w-5 text-indigo-500" /> Save to History
              </button>
            </div>

            {/* Note */}
            <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/30 rounded-2xl p-4 flex items-start gap-3">
              <div className="mt-0.5"><Percent className="h-4 w-4 text-amber-600" /></div>
              <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400 leading-relaxed">
                <span className="font-black uppercase tracking-widest">Logic:</span> Proportional split ensures that partners who invested more receive a larger share of the profit, maintaining the original ownership ratio. Use Custom Split for fixed-fee or performance-based payouts.
              </p>
            </div>
          </motion.div>
        </div>
      </main>

      {/* ── History Panel ── */}
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[100]"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full max-w-md bg-white dark:bg-slate-900 z-[101] shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">Calculation History</h2>
                  <p className="text-xs text-slate-500 font-medium mt-1">Your last 10 saved splits</p>
                </div>
                <button onClick={() => setShowHistory(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {history.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-40">
                    <History className="h-12 w-12 mb-4" />
                    <p className="text-sm font-bold">No saved history yet</p>
                    <p className="text-xs">Save a calculation to see it here</p>
                  </div>
                ) : (
                  history.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => loadFromHistory(item)}
                      className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 cursor-pointer hover:border-indigo-500 transition-all group"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          {new Date(item.timestamp).toLocaleDateString()} · {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <button
                          onClick={(e) => deleteHistoryItem(item.id, e)}
                          className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-lg font-black text-slate-900 dark:text-white">
                            {CURRENCIES.find(c => c.code === item.currency)?.symbol}{parseFloat(item.finalAmount).toLocaleString()}
                          </p>
                          <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">
                            {item.partners.length} Partners · {item.mode === 'auto' ? 'Auto Ratio' : 'Custom Split'}
                          </p>
                        </div>
                        <div className="flex -space-x-2">
                          {item.partners.slice(0, 3).map((p: any, idx: number) => (
                            <div key={idx} className="w-6 h-6 rounded-lg bg-indigo-600 border-2 border-white dark:border-slate-800 flex items-center justify-center text-[8px] font-black text-white">
                              {p.name.charAt(0).toUpperCase()}
                            </div>
                          ))}
                          {item.partners.length > 3 && (
                            <div className="w-6 h-6 rounded-lg bg-slate-200 dark:bg-slate-700 border-2 border-white dark:border-slate-800 flex items-center justify-center text-[8px] font-black text-slate-500">
                              +{item.partners.length - 3}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <p className="text-[10px] font-medium text-slate-400 text-center uppercase tracking-widest">
                  History is saved locally in your browser
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

