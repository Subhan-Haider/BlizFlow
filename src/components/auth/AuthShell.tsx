import type { ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, Boxes, FileText, Users } from 'lucide-react';

const workspaceTools = [
  { title: 'Invoicing', detail: 'Send invoices and track payments', icon: FileText },
  { title: 'Clients', detail: 'Keep contacts and billing records together', icon: Users },
  { title: 'Inventory', detail: 'Manage products and stock levels', icon: Boxes },
];

export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-stone-50 text-stone-950">
      <header className="border-b border-stone-200">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link href="/" className="inline-flex shrink-0 items-center gap-2 text-lg font-bold tracking-tight sm:text-xl">
            <Image src="/logo.svg?v=emerald" alt="" width={28} height={28} unoptimized />
            BlizFlow
          </Link>
          <Link href="https://support.subhanh.com/" className="text-sm font-medium text-stone-700 hover:underline">
            Support
          </Link>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-5 py-8 sm:px-8 sm:py-12">
        <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm md:grid md:max-w-none md:grid-cols-2">
          <section aria-labelledby="auth-workspace" className="hidden flex-col justify-center bg-emerald-950 px-8 py-10 text-emerald-50 md:flex lg:px-12">
            <h2 id="auth-workspace" className="max-w-xs text-3xl font-semibold leading-tight tracking-tight lg:text-4xl">
              Your business workspace
            </h2>
            <ul className="my-7 divide-y divide-white/15 border-y border-white/15">
              {workspaceTools.map(({ title, detail, icon: Icon }) => (
                <li key={title} className="flex items-center gap-4 py-4">
                  <Icon size={20} aria-hidden="true" className="shrink-0 text-emerald-200" />
                  <div>
                    <p className="text-sm font-semibold">{title}</p>
                    <p className="mt-1 text-sm text-emerald-100/80">{detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Link href="/features" prefetch={false} className="inline-flex w-fit items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline">
              Explore features <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </section>
          <section aria-labelledby="auth-title" className="p-6 sm:p-9 lg:p-12">
            <h1 id="auth-title" className="text-3xl font-semibold tracking-tight">{title}</h1>
            {children}
          </section>
        </div>
      </main>
    </div>
  );
}
