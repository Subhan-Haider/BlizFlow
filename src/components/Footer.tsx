import Image from 'next/image';
import Link from 'next/link';

const links = [
  { href: 'https://about.subhanh.com/', label: 'About' },
  { href: 'https://support.subhanh.com/', label: 'Support' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
  { href: '/sitemap.xml', label: 'Sitemap' },
];

export function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-stone-50 text-stone-700">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-5 text-sm sm:px-8">
        <Link href="/" className="inline-flex shrink-0 items-center gap-2 font-semibold text-stone-950">
          <Image src="/logo.svg?v=emerald" alt="" width={28} height={28} unoptimized />
          BizFlow
        </Link>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} prefetch={false} className="hover:text-stone-950 hover:underline">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
