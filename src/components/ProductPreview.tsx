'use client';

import Image from 'next/image';
import { useState } from 'react';

const screens = [
  { name: 'Dashboard', src: '/preview-dashboard.png', alt: 'Dashboard showing revenue, clients, outstanding balances and recent invoices' },
  { name: 'Point of sale', src: '/preview-pos.png', alt: 'Product catalog beside a sale with a canvas tote in the cart' },
];

export function ProductPreview() {
  const [index, select] = useState(0);
  const screen = screens[index];
  return (
    <figure id="preview" className="mb-14 scroll-mt-6">
      <figcaption className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1">
          {screens.map((item, i) => (
            <button key={item.name} type="button" aria-pressed={i === index} onClick={() => select(i)}
              className="min-h-11 rounded-lg px-4 text-sm font-semibold text-stone-700 aria-pressed:bg-emerald-900 aria-pressed:text-white">
              {item.name}
            </button>
          ))}
        </div>
        <span className="text-xs text-stone-600">Sample workspace · Select image to enlarge</span>
      </figcaption>
      <a href={screen.src} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-lg shadow-stone-900/5">
        <Image src={screen.src} width={1320} height={820} sizes="(max-width: 1024px) 100vw, 960px" alt={screen.alt} className="h-auto w-full" />
      </a>
    </figure>
  );
}
