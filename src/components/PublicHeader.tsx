import Link from 'next/link';
import Image from 'next/image';
import { PublicAccountLink } from '@/components/PublicAccountLink';

export function PublicHeader() {
  return (
    <header className="border-b border-stone-200">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-5 sm:px-8">
        <Link href="/" className="inline-flex shrink-0 items-center gap-2 text-lg font-bold tracking-tight sm:text-xl">
          <Image src="/logo.svg?v=emerald" alt="" width={28} height={28} unoptimized />
          BlizFlow
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-3 text-sm font-medium sm:gap-7">
          <Link href="/features" className="text-stone-700 hover:text-emerald-800 hover:underline">
            Features
          </Link>
          <PublicAccountLink
            guestHref="/sign-in"
            guestLabel="Sign in"
            className="rounded-lg border border-stone-300 px-3 py-2 whitespace-nowrap hover:bg-stone-100 sm:px-4"
          />
        </nav>
      </div>
    </header>
  );
}
