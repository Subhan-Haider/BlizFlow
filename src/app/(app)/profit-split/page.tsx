'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import {
  PlusCircle, Trash2, TrendingUp, Users,
  Copy, Check, ChevronDown,
  Wallet, Activity, X, History, Bookmark, Scale, SlidersHorizontal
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
        setPctError(`Percentages sum to ${sum.toFixed(1)}% - must equal 100%`);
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

  return (
    <div className="min-h-screen bg-[#f4f6fa] dark:bg-slate-950 font-sans pb-16">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-8">
        {/* ── Header Area (Native Style) ── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-7">
          <div>
            <h1 className="text-3xl sm:text-5xl font-semibold text-slate-950 dark:text-white tracking-[-0.045em] leading-tight">
              Profit Split Calculator
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1.5 font-medium">
              Split profits by investment or set your own percentages.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowHistory(true)}
              className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white text-sm font-bold px-4 py-2 rounded-[0.9rem] shadow-sm hover:shadow-md"
            >
              <History className="h-4 w-4 text-blue-500" />
              <span>History</span>
              {history.length > 0 && <span className="w-5 h-5 bg-slate-900 text-white dark:bg-blue-600 text-xs rounded-full flex items-center justify-center">{history.length}</span>}
            </button>
            <div className="relative">
              <button
                onClick={() => setShowCurrencyMenu(v => !v)}
                className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white text-sm font-bold px-4 py-2 rounded-[0.9rem] shadow-sm hover:shadow-md"
              >
                {currency.code} ({currency.symbol}) <ChevronDown className="h-4 w-4 opacity-50" />
              </button>
              {showCurrencyMenu && (
                <div
                  className="absolute right-0 mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-2xl z-50 min-w-[120px]"
                >
                  {CURRENCIES.map(c => (
                    <button
                      key={c.code}
                      onClick={() => { setCurrency(c); setShowCurrencyMenu(false); }}
                      className={`w-full px-4 py-3 text-sm font-bold text-left ${currency.code === c.code ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-white/70 hover:bg-slate-50 dark:hover:bg-white/5'}`}
                    >
                      {c.code} <span className="text-slate-400 font-normal">{c.symbol}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,10fr)] gap-8">

          {/* ── LEFT: Inputs ── */}
          <div
            className="min-w-0 space-y-5"
          >
            {/* Final Amount */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 sm:p-8 shadow-sm">
              <label htmlFor="split-amount" className="text-sm font-semibold text-slate-700 dark:text-slate-200 block mb-3">Total Amount to Split</label>
              <div className="flex items-center gap-4 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus-within:ring-2 focus-within:ring-blue-500">
                <span className="text-blue-500 font-semibold text-xl sm:text-2xl">{sym}</span>
                <input
                  type="number"
                  id="split-amount"
                  value={finalAmount}
                  onChange={e => setFinalAmount(e.target.value)}
                  placeholder="219"
                  className="min-w-0 w-full py-5 bg-transparent text-slate-900 dark:text-white font-semibold tabular-nums tracking-tight text-4xl focus:outline-none"
                />
              </div>
            </div>

            {/* Mode Toggle */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-2 shadow-sm flex gap-2">
              {(['auto', 'custom'] as const).map(m => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  aria-pressed={mode === m}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-1 py-2.5 rounded-2xl text-xs font-semibold ${mode === m ? 'bg-slate-900 text-white dark:bg-blue-600 ' : 'text-slate-500 hover:text-slate-600 dark:hover:text-slate-200'}`}
                >
                  {m === 'auto' ? <Scale className="h-3 w-3 shrink-0" /> : <SlidersHorizontal className="h-3 w-3 shrink-0" />}
                  {m === 'auto' ? 'Investment ratio' : 'Custom split'}
                </button>
              ))}
            </div>

            {/* Partners List */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                  <Users className="h-4 w-4" /> Partners ({partners.length})
                </h3>
              </div>

              {partners.map((p, i) => (
                <div
                  key={p.id}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 sm:p-6 shadow-sm group hover:border-blue-300 dark:hover:border-blue-900"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex flex-col gap-1 w-full">
                      <label htmlFor={`partner-${p.id}-name`} className="text-[11px] font-semibold text-blue-500 mb-1">Partner Name</label>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-slate-400 dark:text-slate-600 text-xs font-semibold shrink-0">
                          {i + 1}
                        </div>
                        <input
                          id={`partner-${p.id}-name`}
                          value={p.name}
                          onChange={e => updatePartner(p.id, 'name', e.target.value)}
                          className="bg-transparent text-slate-900 dark:text-white font-semibold text-lg focus:outline-none focus:text-blue-600 w-full"
                          placeholder={`e.g. Partner ${i + 1}`}
                        />
                      </div>
                    </div>
                    {partners.length > 2 && (
                      <button onClick={() => removePartner(p.id)} className="p-2 text-slate-300 hover:text-red-500 shrink-0">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor={`partner-${p.id}-investment`} className="text-[11px] font-semibold text-slate-400">Investment</label>
                      <div className="flex items-center gap-3 rounded-2xl bg-slate-50 dark:bg-slate-900 px-3  focus-within:ring-2 focus-within:ring-blue-500">
                        <span className="shrink-0 text-slate-500 text-xs font-bold">{sym}</span>
                        <input
                          type="number"
                          id={`partner-${p.id}-investment`}
                            value={p.investment}
                          onChange={e => updatePartner(p.id, 'investment', e.target.value)}
                          placeholder="0.00"
                          className="min-w-0 w-full py-3 bg-transparent text-slate-900 dark:text-white font-bold text-sm focus:outline-none"
                        />
                      </div>
                    </div>
                    {mode === 'custom' && (
                      <div className="space-y-1.5">
                        <label htmlFor={`partner-${p.id}-customPct`} className="text-[11px] font-semibold text-slate-400">Profit Share</label>
                        <div className="relative">
                          <input
                            type="number"
                            id={`partner-${p.id}-customPct`}
                            value={p.customPct}
                            onChange={e => updatePartner(p.id, 'customPct', e.target.value)}
                            placeholder="50"
                            className="w-full pl-4 pr-9 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white font-bold text-sm focus:outline-none focus:border-blue-500 "
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-600 text-sm">%</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {pctError && (
                <p className="text-red-500 text-xs font-semibold px-2 py-2 bg-red-50 dark:bg-red-950/30 rounded-xl flex items-center gap-2">
                  <X className="h-3 w-3" /> {pctError}
                </p>
              )}

              <button
                onClick={addPartner}
                className="w-full py-4 rounded-2xl bg-transparent border border-dashed border-blue-200 dark:border-blue-900/50 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-sm font-semibold flex items-center justify-center gap-2"
              >
                <PlusCircle className="h-5 w-5 " /> Add partner
              </button>
            </div>
          </div>

          {/* ── RIGHT: Results ── */}
          <div
            className="min-w-0 space-y-5"
          >
            {/* Quick Summary Grid */}
            <div className="grid grid-cols-3 divide-x divide-white/15 rounded-3xl border border-white/10 bg-gradient-to-br from-[#203653] to-[#101b30] px-1 py-4 shadow-lg shadow-slate-950/10 sm:px-3 sm:py-5">
              {[
                { label: 'Total Capital', value: fmt(totalInvestment, sym), icon: <Wallet className="h-4 w-4" />, color: 'text-sky-200' },
                { label: 'Net Profit', value: fmt(totalProfit, sym), icon: <TrendingUp className="h-4 w-4" />, color: totalProfit >= 0 ? 'text-emerald-200' : 'text-rose-200' },
                { label: 'Split Yield', value: `${(totalInvestment ? (totalProfit / totalInvestment) * 100 : 0).toFixed(1)}%`, icon: <Activity className="h-4 w-4" />, color: 'text-sky-200' },
              ].map(card => (
                <div key={card.label} className="min-w-0 px-2 sm:px-4">
                  <div className={`w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center mb-3 ${card.color}`}>
                    {card.icon}
                  </div>
                  <p className="text-xs font-medium text-slate-200 mb-1">{card.label}</p>
                  <p className={`font-semibold tabular-nums tracking-tight text-sm sm:text-2xl ${card.color} break-words`}>{card.value}</p>
                </div>
              ))}
            </div>

            {/* Distribution List */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Partner payouts</h3>
              </div>
              {results.map(r => (
                <div
                  key={r.id}
                  className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-6 overflow-hidden shadow-sm"
                >
                  {/* Visual share indicator */}
                  <div
                    className="absolute bottom-0 left-0 h-0.5 bg-sky-600/70"
                    style={{ width: `${r.profitPct}%` }}
                  />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="shrink-0 w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-700 dark:text-blue-300 font-semibold text-xl ">
                        {r.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-slate-900 dark:text-white font-semibold text-xl break-words">{r.name}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="text-xs font-semibold text-blue-600 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-md">
                            {r.profitPct.toFixed(1)}% Share
                          </span>
                          <span className="text-xs font-bold text-slate-400">
                            {r.investmentPct.toFixed(0)}% Investment
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Final return</p>
                      <p className="text-3xl font-semibold tabular-nums text-slate-950 dark:text-white tracking-tight break-words">{fmt(r.payout, sym)}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:gap-4">
                    <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-2 sm:p-3">
                      <p className="text-[11px] font-semibold text-slate-400 mb-1">Initial</p>
                      <p className="text-slate-600 dark:text-slate-300 font-bold text-xs sm:text-sm break-words">{fmt(r.investment, sym)}</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-2 sm:p-3">
                      <p className="text-[11px] font-semibold text-blue-400 mb-1">Profit</p>
                      <p className="text-blue-600 dark:text-blue-400 font-semibold text-xs sm:text-sm break-words">{r.profitShare >= 0 ? '+' : ''}{fmt(r.profitShare, sym)}</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-2 sm:p-3">
                      <p className="text-[11px] font-semibold text-slate-400 mb-1">Yield</p>
                      <p className="text-slate-600 dark:text-slate-300 font-bold text-sm">{(r.investment ? (r.profitShare / r.investment) * 100 : 0).toFixed(0)}%</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Final Actions */}
            <div className="flex flex-col sm:flex-row gap-4 pt-3">
              <button
                onClick={copySummary}
                className="flex-1 flex items-center justify-center gap-3 bg-slate-900 dark:bg-white dark:text-slate-900 text-white font-semibold py-4 rounded-2xl hover:bg-slate-700 dark:hover:bg-slate-200 text-sm shadow-sm"
              >
                {copied ? <><Check className="h-5 w-5" /> Breakdown Copied!</> : <><Copy className="h-5 w-5" /> Copy summary</>}
              </button>
              <button
                onClick={saveToHistory}
                className="flex-1 flex items-center justify-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white font-semibold py-4 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 text-sm shadow-sm"
              >
                <Bookmark className="h-5 w-5 text-blue-500" /> Save to History
              </button>
            </div>

          </div>
        </div>
      </main>

      {/* ── History Panel ── */}
      {showHistory && (
        <>
          <div
            onClick={() => setShowHistory(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[100]"
          />
          <div
            className="fixed top-0 right-0 h-full w-full max-w-md bg-white dark:bg-slate-900 z-[101] shadow-2xl flex flex-col"
          >
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Calculation History</h2>
                <p className="text-xs text-slate-500 font-medium mt-1">Your last 10 saved splits</p>
              </div>
              <button onClick={() => setShowHistory(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl">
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
                    className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 cursor-pointer hover:border-blue-500 group"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                        {new Date(item.timestamp).toLocaleDateString()} · {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <button
                        onClick={(e) => deleteHistoryItem(item.id, e)}
                        className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="flex justify-between items-end">
                      <div>
                        <p className="text-lg font-semibold text-slate-900 dark:text-white">
                          {CURRENCIES.find(c => c.code === item.currency)?.symbol}{parseFloat(item.finalAmount).toLocaleString()}
                        </p>
                        <p className="text-xs font-bold text-blue-500 uppercase tracking-widest">
                          {item.partners.length} Partners · {item.mode === 'auto' ? 'Auto Ratio' : 'Custom Split'}
                        </p>
                      </div>
                      <div className="flex -space-x-2">
                        {item.partners.slice(0, 3).map((p: any, idx: number) => (
                          <div key={idx} className="w-6 h-6 rounded-lg bg-blue-600 border-2 border-white dark:border-slate-800 flex items-center justify-center text-[8px] font-semibold text-white">
                            {p.name.charAt(0).toUpperCase()}
                          </div>
                        ))}
                        {item.partners.length > 3 && (
                          <div className="w-6 h-6 rounded-lg bg-slate-200 dark:bg-slate-700 border-2 border-white dark:border-slate-800 flex items-center justify-center text-[8px] font-semibold text-slate-500">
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
              <p className="text-xs font-medium text-slate-400 text-center uppercase tracking-widest">
                History is saved locally in your browser
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

