'use client';

import { useMemo, useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/professional/StatCard';
import { BarChart3, DollarSign, FileText, Receipt, Users, type LucideIcon } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FeatureLock } from '@/components/FeatureLock';

export type ReportData = {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  topCategories: Array<{ category: string; amount: number }>;
  topClients: Array<{ name: string; amount: number }>;
  monthlyRevenue: Array<{ month: string; amount: number }>;
};

export default function ReportsPage() {
  return (
    <FeatureLock feature="reports" featureName="Reports & Analytics">
      <ReportsContent />
    </FeatureLock>
  );
}

function ReportsContent() {
  const { user } = useUser();
  const { data: invoices, loading: invoicesLoading } = useCollection(
    user ? `users/${user.uid}/invoices` : null,
    { limitCount: 50 } // Reduced for 60-80% less data
  );
  const { data: expenses, loading: expensesLoading } = useCollection(
    user ? `users/${user.uid}/expenses` : null,
    { limitCount: 50 } // Reduced for 60-80% less data
  );
  const { data: clients, loading: clientsLoading } = useCollection(
    user ? `users/${user.uid}/clients` : null,
    { limitCount: 50 } // Reduced for better performance
  );

  

  // Memoize expensive calculations
  const reportData = useMemo(() => {
    if (!invoices || !expenses) {
      return {
        revenueByMonth: {},
        expensesByCategory: {},
        totalRevenue: 0,
        totalExpenses: 0,
        profit: 0,
        topClientsList: [],
      };
    }

    const revenueByMonth = invoices
      .filter((inv: any) => inv.status === 'paid')
      .reduce((acc: any, inv: any) => {
        const month = new Date(inv.issueDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        acc[month] = (acc[month] || 0) + (inv.total || 0);
        return acc;
      }, {});

    const expensesByCategory = expenses.reduce((acc: any, exp: any) => {
      acc[exp.category] = (acc[exp.category] || 0) + (exp.amount || 0);
      return acc;
    }, {});

    const totalRevenue = invoices
      .filter((inv: any) => inv.status === 'paid')
      .reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);

    const totalExpenses = expenses.reduce((sum: number, exp: any) => sum + (exp.amount || 0), 0);
    const profit = totalRevenue - totalExpenses;

    const topClients = invoices
      .filter((inv: any) => inv.status === 'paid')
      .reduce((acc: any, inv: any) => {
        const clientName = inv.clientName || 'Unknown';
        acc[clientName] = (acc[clientName] || 0) + (inv.total || 0);
        return acc;
      }, {});

    const topClientsList = Object.entries(topClients)
      .map(([name, revenue]) => ({ name, revenue: revenue as number }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return {
      revenueByMonth,
      expensesByCategory,
      totalRevenue,
      totalExpenses,
      profit,
      topClientsList,
    };
  }, [invoices, expenses]);


  const loading = invoicesLoading || expensesLoading || clientsLoading;
  const { totalRevenue, totalExpenses, profit, topClientsList } = reportData;
  const margin = totalRevenue > 0 ? (profit / totalRevenue * 100).toFixed(1) : '0';
  const revenueEntries = Object.entries(reportData.revenueByMonth as Record<string, number>)
    .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime());
  const expenseEntries = Object.entries(reportData.expensesByCategory as Record<string, number>)
    .sort(([, a], [, b]) => b - a);
  const statusEntries: ChartEntry[] = Object.entries((invoices ?? []).reduce<Record<string, number>>((counts, invoice) => {
    const status = String(invoice.status || 'Unspecified');
    const label = status.charAt(0).toUpperCase() + status.slice(1);
    counts[label] = (counts[label] ?? 0) + 1;
    return counts;
  }, Object.create(null)));
  const summary = [
    ['Invoices', invoices?.length ?? 0],
    ['Paid invoices', invoices?.filter((invoice) => invoice.status === 'paid').length ?? 0],
    ['Clients', clients?.length ?? 0],
    ['Expense entries', expenses?.length ?? 0],
    ['Profit margin', margin + '%'],
  ] as const;

  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-5 py-3 sm:py-5">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Reports &amp; Analytics</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">Revenue, expenses, and profit across the latest 50 records per category.</p>
      </header>

      {loading ? (
        <p role="status" className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">Loading reports…</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            <StatCard title="Total revenue" value={money.format(totalRevenue)} icon={DollarSign}
              iconColor="text-emerald-700 dark:text-emerald-400" description="Paid invoices" />
            <StatCard title="Total expenses" value={money.format(totalExpenses)} icon={Receipt}
              iconColor="text-amber-700 dark:text-amber-400" description="Recorded expenses" />
            <StatCard title="Net profit" value={money.format(profit)} icon={BarChart3}
              iconColor={profit < 0 ? 'text-red-700 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}
              description="Revenue minus expenses" />
          </div>

          <div className="grid min-w-0 gap-4 xl:grid-cols-2">
            <ReportPanel title="Revenue by month" description="Paid invoice totals by issue month." icon={BarChart3}>
              <RevenueChart entries={revenueEntries} />
            </ReportPanel>

            <ReportPanel title="Expenses by category" description="Recorded spending by category." icon={Receipt}>
              <ShareChart entries={expenseEntries} format={(value) => money.format(value)} empty="No expenses to show." />
            </ReportPanel>

            <ReportPanel title="Top clients" description="Ranked by paid invoice revenue." icon={Users}>
              {!topClientsList.length ? (
                <p className="text-sm text-muted-foreground">No client revenue to show.</p>
              ) : (
                <ol className="divide-y divide-border/70">
                  {topClientsList.map(({ name, revenue }, index) => (
                    <li key={name} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                      <span className="grid size-7 shrink-0 place-items-center rounded-md bg-muted text-xs tabular-nums text-muted-foreground">{index + 1}</span>
                      <span className="min-w-0 flex-1 break-words text-sm font-medium">{name}</span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">{money.format(revenue)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </ReportPanel>

            <ReportPanel title="Invoice status" description="Invoice counts by status." icon={FileText}>
              <ShareChart entries={statusEntries} format={(value) => value.toLocaleString()} empty="No invoices to show." />
            </ReportPanel>

            <ReportPanel title="Summary" description="Counts and margin for the records shown." icon={BarChart3}>
              <dl className="divide-y divide-border/70">
                {summary.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-semibold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </ReportPanel>
          </div>
        </>
      )}
    </div>
  );
}

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function ReportPanel({ title, description, icon: Icon, children }: {
  title: string;
  description: string;
  icon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <Card className="min-w-0 rounded-2xl border-border/80 shadow-sm">
      <CardHeader className="border-b border-border/70 px-4 py-4 sm:px-5">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="px-4 py-4 sm:px-5">{children}</CardContent>
    </Card>
  );
}

type ChartEntry = [label: string, value: number];

const shareColors = ['#047857', '#2563eb', '#b45309', '#b91c1c', '#475569', '#0e7490'];
const tooltipStyle = {
  borderRadius: '8px',
  borderColor: 'hsl(var(--border))',
  backgroundColor: 'hsl(var(--popover))',
  color: 'hsl(var(--popover-foreground))',
};

function RevenueChart({ entries }: { entries: ChartEntry[] }) {
  const [mode, setMode] = useState<'bar' | 'line'>('bar');
  if (!entries.length) return <p className="text-sm text-muted-foreground">No paid invoices to show.</p>;

  const data = entries.map(([label, value]) => ({ label, value }));
  const Chart = mode === 'bar' ? BarChart : LineChart;

  return (
    <div>
      <div className="mb-2 flex justify-end gap-1" role="group" aria-label="Revenue chart type">
        {(['bar', 'line'] as const).map((type) => (
          <button key={type} type="button" aria-pressed={type === mode} onClick={() => setMode(type)}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted aria-pressed:bg-emerald-100 aria-pressed:text-emerald-900 dark:aria-pressed:bg-emerald-950 dark:aria-pressed:text-emerald-100">
            {type === 'bar' ? 'Bar' : 'Line'}
          </button>
        ))}
      </div>
      <div className="h-56 min-w-0" aria-label="Monthly revenue chart">
        <ResponsiveContainer width="100%" height="100%">
          <Chart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis dataKey="label" fontSize={11} stroke="hsl(var(--muted-foreground))" tickLine={false} />
            <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" tickLine={false}
              tickFormatter={(value: number) => '$' + Intl.NumberFormat('en-US', { notation: 'compact' }).format(value)} />
            <Tooltip formatter={(value) => money.format(Number(value))} contentStyle={tooltipStyle} />
            {mode === 'bar'
              ? <Bar dataKey="value" name="Revenue" fill="#047857" radius={[4, 4, 0, 0]} maxBarSize={46} isAnimationActive={false} />
              : <Line dataKey="value" name="Revenue" stroke="#059669" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />}
          </Chart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-sm">
        <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">View monthly values</summary>
        <dl className="mt-2 divide-y divide-border/70">
          {entries.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-2 py-1.5">
              <dt>{label}</dt><dd className="tabular-nums">{money.format(value)}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}

function ShareChart({ entries, format, empty }: {
  entries: ChartEntry[];
  format: (value: number) => string;
  empty: string;
}) {
  if (!entries.length) return <p className="text-sm text-muted-foreground">{empty}</p>;

  const data = entries.map(([label, value], index) => ({
    label,
    value,
    color: shareColors[index % shareColors.length],
  }));
  const hasShares = data.every(({ value }) => value >= 0) && data.some(({ value }) => value > 0);
  const total = data.reduce((sum, { value }) => sum + value, 0);

  return (
    <div className={hasShares ? 'grid items-center gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]' : undefined}>
      {hasShares && (
        <div className="relative mx-auto size-40">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} nameKey="label" dataKey="value" innerRadius="66%" outerRadius="93%"
                stroke="hsl(var(--card))" strokeWidth={2} isAnimationActive={false}>
                {data.map(({ label, color }) => <Cell key={label} fill={color} />)}
              </Pie>
              <Tooltip formatter={(value) => format(Number(value))} contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="max-w-24 truncate text-sm font-semibold tabular-nums">{format(total)}</span>
            <span className="text-xs text-muted-foreground">Total</span>
          </div>
        </div>
      )}
      <dl className="divide-y divide-border/70">
        {data.map(({ label, value, color }) => (
          <div key={label} className="flex items-center justify-between gap-2 py-2 text-sm">
            <dt className="flex min-w-0 items-center gap-2 break-words">
              {hasShares && <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} />}
              <span className="min-w-0">{label}</span>
            </dt>
            <dd className="shrink-0 text-right tabular-nums">
              {format(value)}
              {hasShares && <span className="ml-2 text-xs text-muted-foreground">{(value / total).toLocaleString(undefined, { style: 'percent', maximumFractionDigits: 1 })}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
