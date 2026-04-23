'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';

// Lazy load heavy components to reduce initial bundle size
const CookieConsentWrapper = dynamic(() => import("@/components/CookieConsentWrapper"), {
  ssr: false,
  loading: () => null,
});

import PWARegister from "@/components/PWARegister";
import DynamicBranding from "@/components/DynamicBranding";

// Service Worker registration component
function ServiceWorkerRegister() {
  useEffect(() => {
    if ('serviceWorker' in navigator && window.location.hostname !== 'localhost' && !window.location.hostname.includes('127.0.0.1')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
          .then(() => console.log('Service Worker registered for caching'))
          .catch(() => { });
      });
    }
  }, []);

  return null; // This component doesn't render anything
}

export function ClientOnlyComponents() {
  return (
    <>
      <CookieConsentWrapper />
      <PWARegister />
      <ServiceWorkerRegister />
      <DynamicBranding />
    </>
  );
}

