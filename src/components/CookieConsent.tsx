'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import Link from 'next/link';
import Script from 'next/script';
import { getCookieConsent, setCookieConsent } from '@/lib/cookies';

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [analyticsAccepted, setAnalyticsAccepted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Check if user has already consented using cookies
    const consent = getCookieConsent();
    setAnalyticsAccepted(consent === 'accepted');
    if (!consent) {
      // Show banner after a short delay
      const timer = setTimeout(() => {
        setShowBanner(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    setCookieConsent(true);
    setAnalyticsAccepted(true);
    setShowBanner(false);
  };

  const handleDecline = () => {
    setCookieConsent(false);
    setShowBanner(false);
  };

  // Don't render until mounted to avoid hydration issues
  if (!mounted) {
    return null;
  }

  if (!showBanner) {
    return analyticsAccepted ? (
      <Script
        src="https://server.subhanh.com/analytics/script.js?projectId=e8917876-5964-43e3-ba7b-53758f619eec"
        strategy="afterInteractive"
      />
    ) : null;
  }

  return (
    <aside
      aria-labelledby="cookie-notice-title"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 mx-auto max-h-[65dvh] max-w-xs overflow-y-auto overscroll-contain rounded-xl border border-border bg-card p-3 text-card-foreground shadow-lg sm:left-auto sm:right-4 sm:w-80"
    >
      <div className="relative pr-10">
        <h2 id="cookie-notice-title" className="text-sm font-semibold">We use cookies</h2>
        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
          Cookies support site features and analytics.{' '}
          <Link href="/privacy" className="font-medium underline underline-offset-2 hover:text-foreground">Privacy Policy</Link>
        </p>
        <Button type="button" variant="ghost" size="icon" className="absolute -right-2 -top-2" aria-label="Dismiss cookie notice" onClick={() => setShowBanner(false)}>
          <X className="size-4" aria-hidden="true" />
        </Button>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button type="button" size="sm" variant="outline" onClick={handleDecline}>Decline</Button>
        <Button type="button" size="sm" onClick={handleAccept}>Accept all</Button>
      </div>
    </aside>
  );
}

