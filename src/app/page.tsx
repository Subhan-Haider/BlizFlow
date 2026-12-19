import { ProductPreview } from '@/components/ProductPreview';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Boxes, FileText, Github, Monitor, Users } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { PublicHeader } from '@/components/PublicHeader';
import { PublicAccountLink } from '@/components/PublicAccountLink';
import { LandingAnnouncement } from '@/components/LandingAnnouncement';

const features = [
  {
    title: 'Invoicing',
    description: "Create and send invoices, then see what's paid and what's still due.",
    icon: FileText,
  },
  {
    title: 'Clients',
    description: 'Keep client details and billing history together.',
    icon: Users,
  },
  {
    title: 'Inventory',
    description: 'Organize your products and track stock levels.',
    icon: Boxes,
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-stone-950">
      <PublicHeader />
      <LandingAnnouncement />

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 sm:px-8">
        <section className="max-w-2xl pt-12 pb-8 sm:pt-20 sm:pb-12" aria-labelledby="hero-heading">
          <h1 id="hero-heading" className="text-[clamp(2.5rem,9vw,4.5rem)] font-semibold leading-[1.04] tracking-tight">
            Run your business<br className="hidden sm:block" /> in one place.
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-stone-600 sm:text-lg">
            Send invoices, manage clients, and track inventory from one workspace. Every business feature is included for free.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <PublicAccountLink
              guestHref="/sign-up"
              guestLabel="Create an account"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-900"
            >
              <ArrowRight aria-hidden="true" size={16} />
            </PublicAccountLink>
            <a
              href="https://apps.microsoft.com/detail/9N13KJF9SCTV?hl=en-us&gl=CA&ocid=pdpshare"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
            >
              <Monitor aria-hidden="true" size={17} />
              Get it on Microsoft Store
            </a>
            <Link href="#preview" className="inline-flex min-h-11 items-center text-sm font-semibold text-stone-700 underline decoration-stone-400 underline-offset-4 hover:text-stone-950">
              Preview workspace
            </Link>
            <a href="https://support.subhanh.com/" className="inline-flex min-h-11 items-center text-sm font-semibold text-stone-700 underline decoration-stone-400 underline-offset-4 hover:text-stone-950">
              Request a feature
            </a>
          </div>
        </section>

        <ProductPreview />

        <ul id="features" aria-label="BizFlow features" className="mb-12 grid gap-5 border-t border-stone-200 pt-7 sm:mb-16 sm:grid-cols-3 sm:gap-8">
          {features.map(({ title, description, icon: Icon }) => (
            <li key={title} className="flex items-start gap-3">
              <Icon aria-hidden="true" size={19} className="mt-0.5 shrink-0 text-emerald-800" />
              <div>
                <h2 className="font-semibold">{title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">{description}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mb-12 flex flex-wrap items-center justify-between gap-4 border-t pt-4">
          <div className="mt-5 text-sm text-stone-600">
            <p>BizFlow is open source under the MIT License.</p>
            <div className="flex flex-wrap items-center gap-x-5">
              {[
                { project: 'BlizFlow', label: 'BizFlow on GitHub' },
                { project: 'MailAPI', label: 'Email delivery by MailAPI' },
              ].map(({ project, label }) => (
                <a
                  key={project}
                  href={`https://github.com/Subhan-Haider/${project}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-sm font-semibold text-emerald-800 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
                >
                  <Github aria-hidden="true" size={17} />
                  {label}
                </a>
              ))}
            </div>
          </div>
          <div className="mt-5 flex w-fit items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3">
            <Image src="/logo.svg" alt="" width={36} height={36} className="size-9 shrink-0" />
            <div>
              <p className="text-sm font-semibold">BizFlow for Android</p>
              <p className="text-xs leading-5 text-stone-600">Coming soon to Google Play</p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
