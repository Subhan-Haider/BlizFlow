'use client';

import dynamic from 'next/dynamic';

// Lazy load heavy components to reduce initial bundle size
const CookieConsentWrapper = dynamic(() => import("@/components/CookieConsentWrapper"), {
  ssr: false,
  loading: () => null,
});

import PWARegister from "@/components/PWARegister";
import DynamicBranding from "@/components/DynamicBranding";

export function ClientOnlyComponents() {
  return (
    <>
      <CookieConsentWrapper />
      <PWARegister />
      <DynamicBranding />
    </>
  );
}

