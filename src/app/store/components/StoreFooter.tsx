'use client';

import { useState } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface StoreFooterProps {
  store: {
    name?: string;
    footerDescription?: string;
    businessEmail?: string;
    businessPhone?: string;
    businessLocation?: string;
    categoriesList?: string[];
    policies?: { shipping?: string; returns?: string; privacy?: string; terms?: string };
  };
  onBrowse: (category: string) => void;
}

export default function StoreFooter({ store, onBrowse }: StoreFooterProps) {
  const [policy, setPolicy] = useState<{ title: string; content: string } | null>(null);
  const policies = [
    { title: 'Shipping', content: store.policies?.shipping },
    { title: 'Returns and exchanges', content: store.policies?.returns },
    { title: 'Privacy', content: store.policies?.privacy },
    { title: 'Terms of service', content: store.policies?.terms },
  ];
  const name = store.name || 'Store';

  return (
    <footer className="border-t bg-muted/35">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 py-8 md:grid-cols-[minmax(0,2fr)_1fr_1fr]">
          <div className="col-span-2 min-w-0 md:col-span-1">
            <p className="break-words font-serif text-2xl tracking-tight">{name}</p>
            {store.footerDescription?.trim() && <p className="mt-2 max-w-sm break-words text-sm leading-relaxed text-muted-foreground">{store.footerDescription}</p>}
            {(store.businessEmail || store.businessPhone || store.businessLocation) && (
              <address className="mt-3 flex flex-col gap-1.5 break-words text-sm not-italic text-muted-foreground">
                {store.businessEmail && <a href={'mailto:' + store.businessEmail} className="w-fit max-w-full hover:underline">{store.businessEmail}</a>}
                {store.businessPhone && <a href={'tel:' + store.businessPhone} className="w-fit max-w-full hover:underline">{store.businessPhone}</a>}
                {store.businessLocation && <span>{store.businessLocation}</span>}
              </address>
            )}
          </div>
          <nav aria-label="Shop" className="min-w-0 text-sm">
            <h2 className="mb-3 font-semibold">Shop</h2>
            <ul className="space-y-2 text-muted-foreground">
              <li><button type="button" className="text-left hover:text-foreground hover:underline" onClick={() => onBrowse('')}>All products</button></li>
              {[...new Set(store.categoriesList ?? [])].filter(Boolean).map(category => (
                <li key={category}><button type="button" className="break-words text-left hover:text-foreground hover:underline" onClick={() => onBrowse(category)}>{category}</button></li>
              ))}
            </ul>
          </nav>
          {policies.some(item => item.content?.trim()) && (
            <nav aria-label="Store policies" className="min-w-0 text-sm">
              <h2 className="mb-3 font-semibold">Store policies</h2>
              <ul className="space-y-2 text-muted-foreground">
                {policies.map(({ title, content }) => content?.trim() && (
                  <li key={title}>
                    <button type="button" className="text-left hover:text-foreground hover:underline" onClick={() => setPolicy({ title, content })}>{title}</button>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t py-4 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} {name}</span>
          <Link href="/" className="hover:text-foreground hover:underline">Powered by BlizFlow</Link>
        </div>
      </div>
      <Dialog open={policy !== null} onOpenChange={open => { if (!open) setPolicy(null); }}>
        {policy && (
          <DialogContent className="max-h-[85dvh] max-w-xl overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="store-policy-title">
            <DialogHeader><DialogTitle id="store-policy-title">{policy.title}</DialogTitle></DialogHeader>
            <div className="prose prose-sm max-w-none dark:prose-invert"><ReactMarkdown>{policy.content}</ReactMarkdown></div>
          </DialogContent>
        )}
      </Dialog>
    </footer>
  );
}
