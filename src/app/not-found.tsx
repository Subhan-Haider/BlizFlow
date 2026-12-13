import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { PublicHeader } from '@/components/PublicHeader';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-stone-50 text-stone-950">
      <PublicHeader />
      <main className="flex flex-1 items-center justify-center px-5 py-16 sm:py-24" aria-labelledby="not-found-title">
        <div className="w-full max-w-xl rounded-2xl border border-stone-200 bg-white px-6 py-10 text-center shadow-sm sm:px-12 sm:py-14">
          <p className="mb-5 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold tabular-nums text-emerald-800">
            Error 404
          </p>
          <h1 id="not-found-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Page not found
          </h1>
          <p className="mx-auto mt-4 max-w-sm text-base leading-relaxed text-stone-600">
            The page may have moved or the address may be incorrect.
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
