import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Boxes, ChartNoAxesColumn, FileText, Receipt, Store, Users } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { PublicHeader } from '@/components/PublicHeader';

export const metadata: Metadata = {
  title: 'Features | BlizFlow',
  description: 'Explore invoicing, client management, inventory, expenses, point of sale, and reporting in BlizFlow.',
  alternates: { canonical: '/features' },
};

const features = [
  { title: 'Invoicing', description: 'Create and send invoices. See which are paid and what is still outstanding.', icon: FileText },
  { title: 'Client management', description: 'Keep client contact details and billing records in one place.', icon: Users },
  { title: 'Inventory', description: 'Organize your product catalog and see current stock levels.', icon: Boxes },
  { title: 'Expenses', description: 'Record business expenses and group them by category.', icon: Receipt },
  { title: 'Point of sale', description: 'Add products to a cart and record sales at the counter.', icon: Store },
  { title: 'Reporting', description: 'Review sales, expenses, and other business activity in reports.', icon: ChartNoAxesColumn },
];

export default function FeaturesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-stone-950">
      <PublicHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-16 sm:px-8 sm:pb-20">
        <section aria-labelledby="features-title" className="py-14 sm:py-20">
          <h1 id="features-title" className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            BlizFlow features
          </h1>
          <p className="mt-4 max-w-xl leading-relaxed text-stone-600 sm:text-lg">
            Manage the work behind each sale, from your first invoice to your end-of-month reports.
          </p>
        </section>

        <ul aria-label="Available tools" className="grid gap-px overflow-hidden rounded-xl border border-stone-200 bg-stone-200 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ title, description, icon: Icon }) => (
            <li key={title} className="bg-white p-6 sm:p-7">
              <Icon aria-hidden="true" size={23} className="text-emerald-800" />
              <h2 className="mt-4 text-lg font-semibold tracking-tight">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{description}</p>
            </li>
          ))}
        </ul>

        <div className="mt-9">
          <Link href="/sign-up" prefetch={false} className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-900">
            Create an account <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
