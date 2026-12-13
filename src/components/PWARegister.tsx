'use client';

import { useEffect } from 'react';
import { registerServiceWorker } from '@/lib/offline';

export default function PWARegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;

    const register = () => { void registerServiceWorker(); };
    if (document.readyState === 'complete') {
      register();
      return;
    }

    window.addEventListener('load', register, { once: true });
    return () => window.removeEventListener('load', register);
  }, []);

  return null;
}

