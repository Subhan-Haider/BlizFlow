'use client';

import { useState, useEffect } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface AdBlockerDetectorProps {
  onDetected?: () => void;
  message?: string;
  showMessage?: boolean;
  onDismiss?: () => void;
}

export function AdBlockerDetector({ 
  onDetected, 
  message = "Please turn off your ad blocker to support our free service. Ads help us keep BlizFlow free for everyone.",
  showMessage = true,
  onDismiss
}: AdBlockerDetectorProps) {
  const [adBlocked, setAdBlocked] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Method 1: Try to load a fake ad script
    const checkAdBlocker = () => {
      const testAd = document.createElement('div');
      testAd.innerHTML = '&nbsp;';
      testAd.className = 'adsbox';
      testAd.style.position = 'absolute';
      testAd.style.left = '-9999px';
      document.body.appendChild(testAd);

      setTimeout(() => {
        const isBlocked = testAd.offsetHeight === 0 || 
                         testAd.style.display === 'none' ||
                         testAd.style.visibility === 'hidden';
        
        document.body.removeChild(testAd);
        
        if (isBlocked) {
          setAdBlocked(true);
          onDetected?.();
        }
      }, 100);
    };

    // Method 2: Try to fetch a known ad URL
    const checkAdBlockerFetch = async () => {
      try {
        const response = await fetch('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js', {
          method: 'HEAD',
          mode: 'no-cors',
        });
        // If we get here, ad blocker might not be blocking
      } catch (error) {
        // Ad blocker likely detected
        setAdBlocked(true);
        onDetected?.();
      }
    };

    // Method 3: Check for common ad blocker classes
    const checkAdBlockerClasses = () => {
      const blockedElements = document.querySelectorAll('.ad, .ads, .advertisement, [class*="ad-"], [id*="ad-"]');
      if (blockedElements.length > 0) {
        // Check if elements are hidden
        let hiddenCount = 0;
        blockedElements.forEach(el => {
          const style = window.getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
            hiddenCount++;
          }
        });
        
        if (hiddenCount === blockedElements.length && blockedElements.length > 0) {
          setAdBlocked(true);
          onDetected?.();
        }
      }
    };

    // Run all checks
    checkAdBlocker();
    checkAdBlockerFetch();
    checkAdBlockerClasses();

    // Re-check periodically
    const interval = setInterval(() => {
      checkAdBlocker();
    }, 5000);

    return () => clearInterval(interval);
  }, [onDetected]);

  const handleDismiss = () => {
    setDismissed(true);
    onDismiss?.();
    // Store dismissal in localStorage
    localStorage.setItem('adblocker-dismissed', 'true');
  };

  // Check if user previously dismissed
  useEffect(() => {
    const dismissed = localStorage.getItem('adblocker-dismissed');
    if (dismissed === 'true') {
      setDismissed(true);
    }
  }, []);

  if (!adBlocked || !showMessage || dismissed) {
    return null;
  }

  return (
    <Card className="fixed bottom-4 right-4 z-50 max-w-md shadow-2xl border-yellow-500 bg-yellow-50 animate-in slide-in-from-bottom-5">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-yellow-600" />
            <CardTitle className="text-lg text-yellow-900">Ad Blocker Detected</CardTitle>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={handleDismiss}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <CardDescription className="text-yellow-800 mb-4">
          {message}
        </CardDescription>
        <div className="flex gap-2">
          <Button
            onClick={handleDismiss}
            variant="outline"
            className="flex-1 border-yellow-600 text-yellow-700 hover:bg-yellow-100"
          >
            Dismiss
          </Button>
          <Button
            onClick={() => {
              window.open('https://support.google.com/chrome/answer/95414', '_blank');
            }}
            className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white"
          >
            Learn How
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default AdBlockerDetector;
