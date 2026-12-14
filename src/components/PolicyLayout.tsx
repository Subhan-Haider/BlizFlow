import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Footer } from '@/components/Footer';

export function PolicyLayout({ title, sections, children }: {
  title: string;
  sections: ReadonlyArray<readonly [string, string]>;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-stone-950">
      <header className="border-b border-stone-200">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link href="/" className="inline-flex shrink-0 items-center gap-2 text-xl font-bold tracking-tight">
            <Image src="/logo.svg?v=emerald" alt="" width={28} height={28} unoptimized />
            BlizFlow
          </Link>
          <Link href="/sign-in" prefetch={false} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100">
            Sign in
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-16 sm:px-8">
        <h1 className="border-b border-stone-200 py-9 text-center text-[clamp(1.9rem,8vw,3.75rem)] font-semibold leading-tight tracking-tight sm:py-16">{title}</h1>
        <div className="grid gap-8 pt-8 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-12">
          <nav aria-label="On this page" className="self-start rounded-lg border border-stone-200 bg-white p-4 text-sm md:sticky md:top-6">
            <p className="mb-3 font-semibold">On this page</p>
            <ul className="grid gap-x-4 gap-y-1 min-[360px]:grid-cols-2 md:grid-cols-1">
              {sections.map(([id, label]) => (
                <li key={id}><a href={`#${id}`} className="inline-flex min-h-10 items-center text-stone-700 underline-offset-4 hover:text-emerald-800 hover:underline md:min-h-0">{label}</a></li>
              ))}
            </ul>
          </nav>
          <article className="min-w-0 text-[15px] leading-7 text-stone-700 [&_section]:scroll-mt-6 [&_section]:border-b [&_section]:border-stone-200 [&_section]:pb-7 [&_section]:mb-7 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-stone-950 [&_h3]:mt-3 [&_h3]:font-semibold [&_h3]:text-stone-950 [&_p+p]:mt-3 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_a]:break-words [&_a]:text-emerald-800 [&_a]:underline">
            {children}
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}
