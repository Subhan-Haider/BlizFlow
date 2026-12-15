'use client';

import dynamic from 'next/dynamic';

const AppearanceSync = dynamic(() => import('./AppearanceSync'), { ssr: false });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return <>{children}<AppearanceSync /></>;
}
