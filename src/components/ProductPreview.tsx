'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { Maximize2, X } from 'lucide-react';

const screens = [
  { name: 'Dashboard', src: '/preview-dashboard.png', alt: 'Dashboard with revenue, client counts, outstanding balances and recent invoices', caption: 'Check revenue, overdue balances and recent invoices at a glance.' },
  { name: 'Invoice', src: '/preview-invoice.png', alt: 'Northline Studio invoice for editorial design and cover illustration totaling $820', caption: 'See how a client receives your branding, itemized work and payment deadline.' },
  { name: 'Point of sale', src: '/preview-pos.png', alt: 'Product catalog beside a sale with a canvas tote in the cart', caption: 'Browse products and review the cart side by side.' },
];

export function ProductPreview() {
  const [index, select] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const screen = screens[index];
  return (
    <figure id="preview" className="mb-14 scroll-mt-6">
      <figcaption className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Explore a sample workspace</h2>
        <div role="group" aria-label="Product screenshots" className="inline-flex rounded-xl border border-stone-200 bg-white p-1">
          {screens.map((item, i) => (
            <button key={item.name} type="button" aria-pressed={i === index} onClick={() => select(i)}
              className="min-h-11 rounded-lg px-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 aria-pressed:bg-emerald-900 aria-pressed:text-white sm:px-4 sm:text-sm">
              {item.name}
            </button>
          ))}
        </div>
      </figcaption>
      <button type="button" aria-label={'Enlarge ' + screen.name + ' screenshot'} onClick={() => dialog.current?.showModal()}
        className="group relative block w-full cursor-zoom-in overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-lg shadow-stone-900/5">
        <Image priority={index === 0} src={screen.src} width={1320} height={820} sizes="(max-width: 1024px) 100vw, 960px" alt={screen.alt} className="h-auto w-full" />
        <span className="absolute bottom-3 right-3 rounded-lg border bg-white p-2 shadow-sm group-hover:bg-emerald-50"><Maximize2 size={18} /></span>
      </button>
      <p aria-live="polite" className="mt-4 text-sm text-stone-600">{screen.caption}</p>
      <dialog ref={dialog} aria-label={screen.name + ' screenshot'} className="m-auto w-[96vw] max-w-[1320px] rounded-xl bg-white text-stone-950 backdrop:bg-black/70">
        <div className="sticky top-0 flex items-center justify-between border-b bg-white px-4">
          <strong>{screen.name}</strong>
          <button type="button" aria-label="Close preview" className="p-3" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Full size preview">
          <Image src={screen.src} width={1320} height={820} unoptimized alt={screen.alt} className="w-full min-w-[1000px]" />
        </div>
      </dialog>
    </figure>
  );
}
