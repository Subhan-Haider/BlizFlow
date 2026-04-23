import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Toaster } from "sonner";
import { ErrorBoundary } from "@/components/professional/ErrorBoundary";
import { AIErrorHandler } from "@/components/professional/AIErrorHandler";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ClientOnlyComponents } from "@/components/ClientOnlyComponents";

const inter = Inter({ subsets: ["latin"], variable: '--font-inter' });
const outfit = Outfit({ subsets: ["latin"], variable: '--font-outfit' });

export const metadata: Metadata = {
  title: "BlizFlow - Professional Business Management & Invoice System",
  description: "Streamline business operations with invoice management, CRM, inventory tracking, and analytics. Trusted by thousands of businesses worldwide.",
  keywords: ["invoice management", "business management", "CRM", "inventory management", "accounting software", "small business tools", "invoice generator", "business analytics"],
  authors: [{ name: "Subhan Haider" }],
  creator: "Subhan Haider",
  publisher: "Subhan Haider",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://blizflow.online'),
  alternates: {
    canonical: 'https://blizflow.online',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: process.env.NEXT_PUBLIC_APP_URL || 'https://www.blizflow.online',
    title: 'BlizFlow - Professional Business Management System',
    description: 'Streamline your business operations with comprehensive invoice management, CRM, inventory tracking, and more.',
    siteName: 'BlizFlow',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'BlizFlow Business Management',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BlizFlow - Professional Business Management System',
    description: 'Streamline your business operations with comprehensive invoice management and CRM.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION,
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'BlizFlow',
  },
  icons: {
    icon: [
      { url: '/logo.png?v=3', sizes: '32x32', type: 'image/png' },
      { url: '/logo.png?v=3', sizes: '64x64', type: 'image/png' },
      { url: '/logo.png?v=3', sizes: '128x128', type: 'image/png' },
    ],
    shortcut: '/logo.png?v=3',
    apple: [
      { url: '/logo.png?v=3', sizes: '128x128', type: 'image/png' },
    ],
  },
  other: {
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    'theme-color': '#667eea',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Favicon - bigger, high-res logo */}
        <link rel="icon" href="/logo.png?v=3" sizes="32x32" type="image/png" />
        <link rel="icon" href="/logo.png?v=3" sizes="64x64" type="image/png" />
        <link rel="icon" href="/logo.png?v=3" sizes="128x128" type="image/png" />
        <link rel="shortcut icon" href="/logo.png?v=3" type="image/png" />
        <link rel="apple-touch-icon" sizes="128x128" href="/logo.png?v=3" />
        {/* Preconnect to external domains for faster loading */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* DNS prefetch for Firebase */}
        <link rel="dns-prefetch" href="https://firestore.googleapis.com" />
        <link rel="dns-prefetch" href="https://firebase.googleapis.com" />
        {/* Preconnect to Google AdSense for faster loading */}
        <link rel="preconnect" href="https://pagead2.googlesyndication.com" />
        <link rel="dns-prefetch" href="https://pagead2.googlesyndication.com" />
      </head>
      <body className={`${inter.className}`} suppressHydrationWarning={true}>
        <ErrorBoundary>
          <AIErrorHandler />
          <ThemeProvider>
            {children}
            <Toaster />
            <ClientOnlyComponents />
          </ThemeProvider>
        </ErrorBoundary>

        {/* Google AdSense Script */}
        <Script
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5218159472041173"
          strategy="afterInteractive"
          crossOrigin="anonymous"
          async
        />
      </body>
    </html>
  );
}
