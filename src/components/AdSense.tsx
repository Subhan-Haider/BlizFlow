'use client';

import { useEffect } from 'react';

interface AdSenseProps {
  slot: string;
  style?: React.CSSProperties;
  format?: string;
  responsive?: boolean;
}

export default function AdSense({
  slot,
  style = { display: 'block' },
  format,
  responsive = false
}: AdSenseProps) {
  useEffect(() => {
    try {
      // Push the ad to AdSense
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
    } catch (err) {
      console.error('AdSense error:', err);
    }
  }, []);

  return (
    <ins
      className="adsbygoogle"
      style={style}
      data-ad-client="ca-pub-5940823355150687"
      data-ad-slot={slot}
      data-ad-format={format}
      data-full-width-responsive={responsive ? "true" : undefined}
    />
  );
}

// Pre-configured ad components
export function BannerAd() {
  return (
    <AdSense
      slot="3219395906"
      style={{ width: '728px', height: '90px' }}
    />
  );
}

export function ResponsiveAd() {
  return (
    <AdSense
      slot="3219395906"
      format="auto"
      responsive={true}
    />
  );
}
