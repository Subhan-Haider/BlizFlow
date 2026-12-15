import Link from 'next/link';
import { Plus } from 'lucide-react';

export function EmptyInvoices() {
  return (
    <div className="flex min-h-80 flex-1 flex-col items-center justify-center px-5 py-8 text-center">
      <svg aria-hidden="true" viewBox="0 0 180 112" className="mb-4 h-28 w-44">
        <ellipse cx="90" cy="102" rx="53" ry="5" className="fill-slate-200/60 dark:fill-black/20" />
        <circle cx="90" cy="55" r="54" className="fill-emerald-50 dark:fill-emerald-400/10" />
        <path d="M28 39v10m-5-5h10m111-23v8m-4-4h8" strokeWidth="2.5" strokeLinecap="round" className="stroke-emerald-400" />
        <circle cx="37" cy="80" r="3" className="fill-emerald-300" />
        <circle cx="151" cy="64" r="2" className="fill-slate-300" />
        <rect x="52" y="17" width="64" height="80" rx="7" transform="rotate(-13 84 57)"
          className="fill-emerald-100 stroke-emerald-300 dark:fill-emerald-900 dark:stroke-emerald-700" />
        <g transform="rotate(6 94 55)">
          <rect x="62" y="11" width="65" height="86" rx="7" strokeWidth="1.5"
            className="fill-white stroke-slate-200 dark:fill-slate-800 dark:stroke-slate-600" />
          <g strokeLinecap="round" strokeWidth="4">
            <path d="M74 26h20" className="stroke-emerald-600 dark:stroke-emerald-400" />
            <path d="M74 35h12m-12 15h22m13 0h6M74 60h18m17 0h6M74 70h20" className="stroke-slate-200 dark:stroke-slate-600" />
          </g>
          <path d="M73 80h40" strokeDasharray="3 3" className="stroke-slate-300 dark:stroke-slate-500" />
        </g>
        <circle cx="121" cy="85" r="18" strokeWidth="4" className="fill-emerald-700 stroke-white dark:stroke-slate-900" />
        <path d="M114 85h14m-7-7v14" stroke="white" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <h3 className="text-lg font-semibold tracking-tight">No invoices yet</h3>
      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted-foreground">
        Create your first invoice to track payments and see what clients owe.
      </p>
      <Link href="/invoices/new"
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 dark:bg-emerald-400 dark:text-emerald-950 dark:hover:bg-emerald-300">
        <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
        Create invoice
      </Link>
    </div>
  );
}
