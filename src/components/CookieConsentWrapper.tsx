'use client';

import { useEffect, useState } from 'react';
import CookieConsent from '@/components/CookieConsent';

export default function CookieConsentWrapper() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Only render on client side where localStorage is available
  if (!mounted) {
    return null;
  }

  return <CookieConsent />;
}

