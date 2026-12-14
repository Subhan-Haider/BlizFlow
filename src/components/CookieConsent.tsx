'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { X, Cookie } from 'lucide-react';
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
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 sm:p-6">
      <Card className="max-w-4xl mx-auto shadow-2xl border-2">
        <CardContent className="p-4 sm:p-6">
          <div className="flex items-start gap-4">
            <Cookie className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 flex-shrink-0 mt-1" />
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-base sm:text-lg mb-2">We use cookies</h3>
              <p className="text-sm sm:text-base text-muted-foreground mb-4">
                We use cookies to enhance your browsing experience, serve personalized content, and analyze our traffic. 
                By clicking "Accept All", you consent to our use of cookies.{' '}
                <Link href="/privacy" className="text-blue-600 hover:underline">
                  Privacy Policy
                </Link>
              </p>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <Button onClick={handleAccept} className="flex-1 sm:flex-initial">
                  Accept All
                </Button>
                <Button onClick={handleDecline} variant="outline" className="flex-1 sm:flex-initial">
                  Decline
                </Button>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowBanner(false)}
              className="flex-shrink-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

