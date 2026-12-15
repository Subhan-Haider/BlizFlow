import Link from 'next/link';
import { Plus } from 'lucide-react';

function InvoiceArtwork() {
  return (
    <div aria-hidden="true" className="relative isolate grid min-w-0 place-items-center overflow-hidden bg-emerald-50/80 px-3 py-4 dark:bg-emerald-950/40 md:py-10">
      <div className="absolute inset-0 -z-10 opacity-20 [background-image:radial-gradient(#459c83_1px,transparent_1px)] [background-size:18px_18px]" />
      <svg viewBox="0 0 400 300" className="w-full max-w-[17rem] md:max-w-[25rem]">
        <circle cx="202" cy="149" r="138" className="fill-emerald-100 dark:fill-emerald-900/60" />
        <g transform="rotate(-9 197 150)">
          <rect x="86" y="39" width="213" height="231" rx="12" fill="#96d9bf" stroke="#61b99b" />
          <rect x="90" y="34" width="213" height="231" rx="12" fill="#dbf7eb" stroke="#8dd2ba" />
        </g>
        <g transform="rotate(5 207 150)" className="drop-shadow-lg">
          <rect x="100" y="24" width="218" height="251" rx="12" fill="white" stroke="#c6e4da" />
          <path d="M120 51h12v12h-12zm0-4 6-6 6 6z" fill="#047857" />
          <text x="142" y="60" fill="#102e26" fontSize="16" fontWeight="700">Invoice</text>
          <text x="297" y="58" fill="#62756f" fontSize="11" textAnchor="end">#001</text>
          <path d="M120 79h178M120 196h178" stroke="#e2ebe8" />
          <g strokeLinecap="round" strokeWidth="6">
            <path d="M123 98h32M123 114h70" stroke="#dce6e3" />
            <path d="M123 143h91M123 161h67M123 179h83M265 143h29M270 161h24M261 179h33" stroke="#b6c9c4" />
          </g>
          <rect x="119" y="211" width="180" height="33" rx="6" fill="#e7f8f1" />
          <g fill="#065f46" fontSize="13" fontWeight="600">
            <text x="130" y="232">Total</text>
            <text x="288" y="232" textAnchor="end">$820.00</text>
          </g>
        </g>
        <g transform="rotate(-7 314 107)" className="drop-shadow-md">
          <rect x="266" y="86" width="96" height="42" rx="21" fill="#047857" stroke="white" strokeWidth="3" />
          <path d="m285 107 5 5 9-10" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <text x="308" y="113" fill="white" fontSize="16" fontWeight="600">Paid</text>
        </g>
        <path d="M65 72q0 16 15 16-15 0-15 16 0-16-15-16 15 0 15-16M343 178q0 12 12 12-12 0-12 12 0-12-12-12 12 0 12-12" className="fill-emerald-500" />
      </svg>
    </div>
  );
}

export function InvoiceWelcome() {
  return (
    <section aria-labelledby="first-invoice-title" className="grid overflow-hidden rounded-2xl border border-border bg-card shadow-sm md:grid-cols-2">
      <div className="order-last flex flex-col items-start justify-center p-6 sm:p-9 md:order-first lg:p-14">
        <h2 id="first-invoice-title" className="text-balance text-2xl font-semibold tracking-tight text-card-foreground lg:text-3xl">
          Create your first invoice
        </h2>
        <p className="mt-3 max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-relaxed">
          Add a client, list your work, and set a due date. You can customize the design and preview the invoice before sending it.
        </p>
        <Link href="/invoices/new" className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-emerald-800 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 dark:bg-emerald-400 dark:text-emerald-950 dark:hover:bg-emerald-300">
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
          New invoice
        </Link>
      </div>
      <InvoiceArtwork />
    </section>
  );
}
