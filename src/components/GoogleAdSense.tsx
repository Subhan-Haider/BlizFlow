'use client';

import { useEffect, useRef } from 'react';

interface GoogleAdSenseProps {
  adSlot?: string;
  adFormat?: 'auto' | 'rectangle' | 'vertical' | 'horizontal';
  fullWidthResponsive?: boolean;
  className?: string;
}

/**
 * Google AdSense Ad Component
 * Displays Google AdSense ads on your website
 */
export function GoogleAdSense({
  adSlot,
  adFormat = 'auto',
  fullWidthResponsive = true,
  className = '',
}: GoogleAdSenseProps) {
  const adRef = useRef<HTMLDivElement>(null);
  const adInitialized = useRef(false);

  useEffect(() => {
    // Wait for AdSense script to load
    if (typeof window === 'undefined' || adInitialized.current) return;

    const initAd = () => {
      if (!adRef.current) return;

      try {
        // Check if adsbygoogle is available
        if ((window as any).adsbygoogle && (window as any).adsbygoogle.loaded !== true) {
          // Initialize the ad
          ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
          adInitialized.current = true;
        }
      } catch (error) {
        console.error('Error initializing Google AdSense:', error);
      }
    };

    // Try to initialize immediately
    if ((window as any).adsbygoogle) {
      initAd();
    } else {
      // Wait for script to load
      const checkInterval = setInterval(() => {
        if ((window as any).adsbygoogle) {
          clearInterval(checkInterval);
          initAd();
        }
      }, 100);

      // Timeout after 5 seconds
      setTimeout(() => {
        clearInterval(checkInterval);
      }, 5000);
    }

    return () => {
      // Cleanup if needed
    };
  }, []);

  if (!adSlot) {
    return null;
  }

  const insClassName = `adsbygoogle ${fullWidthResponsive ? 'adsense-ins' : 'adsense-ins-full-width'}`;

  return (
    <div ref={adRef} className={className}>
      <ins
        className={insClassName}
        data-ad-client="ca-pub-5218159472041173"
        data-ad-slot={adSlot}
        data-ad-format={adFormat}
        data-full-width-responsive={fullWidthResponsive ? 'true' : 'false'}
      />
    </div>
  );
}

export default GoogleAdSense;

