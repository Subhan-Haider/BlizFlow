'use client';

import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import DownloadSection from '@/components/DownloadSection';

export default function DownloadPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <DownloadSection />
      </main>
      <Footer />
    </div>
  );
}

