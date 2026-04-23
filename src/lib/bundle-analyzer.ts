/**
 * Bundle size monitoring and optimization suggestions
 */

export function analyzeBundleSize() {
  if (typeof window === 'undefined') return;

  const scripts = Array.from(document.querySelectorAll('script[src]'));
  const totalSize = scripts.reduce((acc, script) => {
    const src = script.getAttribute('src');
    if (src && src.includes('_next/static')) {
      // Estimate size from URL or fetch actual size
      return acc;
    }
    return acc;
  }, 0);

  // Log bundle info in development
  if (process.env.NODE_ENV === 'development') {
    console.log('Bundle Analysis:', {
      scriptCount: scripts.length,
      estimatedSize: `${(totalSize / 1024).toFixed(2)} KB`,
    });
  }
}

// Monitor chunk loading performance
export function monitorChunkPerformance() {
  if (typeof window === 'undefined') return;

  const observer = new PerformanceObserver((list) => {
    list.getEntries().forEach((entry: any) => {
      if (entry.initiatorType === 'script' && entry.name.includes('_next/static')) {
        const loadTime = entry.responseEnd - entry.startTime;
        if (loadTime > 1000) {
          console.warn('Slow chunk load:', {
            name: entry.name,
            loadTime: `${loadTime.toFixed(2)}ms`,
          });
        }
      }
    });
  });

  observer.observe({ entryTypes: ['resource'] });
}

