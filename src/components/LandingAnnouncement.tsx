'use client';

import { useEffect, useState } from 'react';

export function LandingAnnouncement() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    let stop: (() => void) | undefined;
    import('@/lib/landing-announcement').then(({ watchLandingAnnouncement }) => {
      if (active) stop = watchLandingAnnouncement(setEnabled, () => setEnabled(false));
    }).catch(() => {
      if (active) setEnabled(false);
    });
    return () => {
      active = false;
      stop?.();
    };
  }, []);

  if (!enabled) return null;

  return (
    <aside aria-label="Announcement" className="border-b border-emerald-100 bg-emerald-50 text-emerald-950">
      <p className="mx-auto max-w-5xl px-5 py-2.5 text-center text-sm leading-5 sm:px-8">
        <strong className="font-semibold">BizFlow is in testing.</strong>{' '}
        Some features may change as we get ready for launch.
      </p>
    </aside>
  );
}
