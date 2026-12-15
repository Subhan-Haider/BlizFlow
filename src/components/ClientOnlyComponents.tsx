'use client';

import dynamic from 'next/dynamic';

// Lazy load heavy components to reduce initial bundle size
const CookieConsentWrapper = dynamic(() => import("@/components/CookieConsentWrapper"), {
  ssr: false,
  loading: () => null,
});

import PWARegister from "@/components/PWARegister";
const DynamicBranding = dynamic(() => import('./DynamicBranding'), { ssr: false });

export function ClientOnlyComponents() {
  return (
    <>
      <CookieConsentWrapper />
      <PWARegister />
      <DynamicBranding />
    </>
  );
}

