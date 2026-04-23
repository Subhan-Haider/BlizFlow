'use client';

/* eslint-disable react/forbid-dom-props */
// Note: This file uses CSS custom properties (CSS variables) via the style prop
// This is the standard React pattern for dynamic styles and is NOT inline styles
// CSS custom properties are set via setProperty or style prop, not via static CSS

import { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase/auth/use-user';
import { useSubscription } from '@/hooks/useSubscription';
import { usePathname } from 'next/navigation';

// Lazy import for AdBlockerDetector
let AdBlockerDetectorComponent: React.ComponentType<any> | null = null;

const NullComponent = () => null;
NullComponent.displayName = 'NullComponent';

const loadAdBlockerDetector = async () => {
  if (!AdBlockerDetectorComponent && typeof window !== 'undefined') {
    try {
      const mod = await import('./AdBlockerDetector');
      AdBlockerDetectorComponent = mod.AdBlockerDetector || mod.default || NullComponent;
    } catch (error) {
      console.warn('Failed to load AdBlockerDetector:', error);
      AdBlockerDetectorComponent = NullComponent;
    }
  }
  return AdBlockerDetectorComponent || NullComponent;
};

// Lazy import for adsService
let adsService: any = null;

const getAdsService = async () => {
  if (!adsService) {
    try {
      const serviceModule = await import('@/services/adsService');
      adsService = serviceModule.default;
    } catch (error) {
      console.error('Failed to load ads service:', error);
      // Return a mock service
      adsService = {
        getAdsForUser: async () => [],
        trackClick: async () => {},
        trackImpression: async () => {},
      };
    }
  }
  return { adsService };
};

interface AdType {
  type?: 'banner' | 'popup' | 'sidebar' | 'inline' | 'video';
  position?: 'top' | 'bottom' | 'sidebar' | 'inline';
}

interface AdDisplayProps {
  type?: AdType['type'];
  position?: AdType['position'];
  className?: string;
}

function AdDisplay({ type, position, className = '' }: AdDisplayProps) {
  const { user } = useUser();
  const pathname = usePathname();
  const { subscription } = useSubscription();
  const [ads, setAds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [adBlocked, setAdBlocked] = useState(false);
  const [dismissedAds, setDismissedAds] = useState<string[]>([]);
  const [AdBlockerDetector, setAdBlockerDetector] = useState<React.ComponentType<any> | null>(null);

  useEffect(() => {
    loadAds();
    // Load AdBlockerDetector if needed
    if (typeof window !== 'undefined') {
      loadAdBlockerDetector().then((Component) => {
        setAdBlockerDetector(() => Component);
      });
    }
  }, [user, subscription, pathname, type, position]);

  const loadAds = async () => {
    setLoading(true);
    
    try {
      const { adsService: service } = await getAdsService();
      
      // If no user, still try to load ads (for public pages)
      if (!user) {
        // For non-authenticated users, show ads to 'free' plan
        const userAds = await service.getAdsForUser('anonymous', 'free', pathname);
        
        console.log('[AdDisplay] Loaded ads for anonymous user:', {
          totalAds: userAds.length,
          type,
          position,
          pathname,
          ads: userAds.map((ad: any) => ({ id: ad.id, name: ad.name, type: ad.type, position: ad.position, enabled: ad.enabled }))
        });
        
        // Filter by type and position if specified
        let filteredAds = userAds;
        if (type) {
          filteredAds = filteredAds.filter((ad: any) => ad.type === type);
          console.log('[AdDisplay] After type filter (anonymous):', filteredAds.length);
        }
        if (position) {
          filteredAds = filteredAds.filter((ad: any) => ad.position === position);
          console.log('[AdDisplay] After position filter (anonymous):', filteredAds.length);
        }
        
        console.log('[AdDisplay] Final filtered ads (anonymous):', filteredAds.length, filteredAds.map((ad: any) => ad.name));
        setAds(filteredAds);
        setLoading(false);
        return;
      }

      const userPlan = subscription?.plan || 'free';
      const userAds = await service.getAdsForUser(user.uid, userPlan, pathname);
      
      console.log('[AdDisplay] Loaded ads for user:', {
        userId: user.uid,
        plan: userPlan,
        pathname,
        totalAds: userAds.length,
        type,
        position,
        ads: userAds.map((ad: any) => ({ id: ad.id, name: ad.name, type: ad.type, position: ad.position, enabled: ad.enabled, showToPlans: ad.showToPlans }))
      });
      
      // Filter by type and position if specified
      let filteredAds = userAds;
      if (type) {
        filteredAds = filteredAds.filter((ad: any) => ad.type === type);
        console.log('[AdDisplay] After type filter:', filteredAds.length);
      }
      if (position) {
        filteredAds = filteredAds.filter((ad: any) => ad.position === position);
        console.log('[AdDisplay] After position filter:', filteredAds.length);
      }

      console.log('[AdDisplay] Final filtered ads:', filteredAds.length, filteredAds.map((ad: any) => ad.name));
      setAds(filteredAds);
    } catch (error: any) {
      console.error('[AdDisplay] Error loading ads:', error);
      console.error('[AdDisplay] Error details:', {
        message: error.message,
        code: error.code,
        stack: error.stack
      });
      // Set empty array on error so we don't show stale ads
      setAds([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAdClick = async (ad: any) => {
    const { adsService: service } = await getAdsService();
    await service.trackClick(ad.id!);
    if (ad.linkUrl) {
      window.open(ad.linkUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleAdView = async (ad: any) => {
    const { adsService: service } = await getAdsService();
    await service.trackImpression(ad.id!);
  };

  const handleDismiss = (adId: string) => {
    setDismissedAds(prev => [...prev, adId]);
  };

  // Filter out dismissed ads (calculate before early returns)
  const visibleAds = ads.filter(ad => ad.id && !dismissedAds.includes(ad.id));

  // Track impressions for all visible ads (must be before any conditional returns)
  useEffect(() => {
    if (!loading && visibleAds.length > 0) {
      visibleAds.forEach(ad => {
        if (ad.id) {
          handleAdView(ad).catch(err => {
            console.warn('Failed to track ad impression:', err);
          });
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, visibleAds.map(ad => ad.id).join(',')]);

  // Early returns after all hooks
  if (loading) {
    return null; // Don't show anything while loading
  }

  // Enhanced debug logging
  console.log('[AdDisplay] Render check:', {
    loading,
    totalAds: ads.length,
    visibleAds: visibleAds.length,
    dismissedAds: dismissedAds.length,
    type,
    position,
    pathname,
    user: user?.uid || 'anonymous',
    userPlan: subscription?.plan || 'free',
  });

  if (ads.length === 0) {
    console.warn('[AdDisplay] ⚠️ No ads found. Troubleshooting:', {
      type,
      position,
      pathname,
      user: user?.uid || 'anonymous',
      userPlan: subscription?.plan || 'free',
      'Steps to fix': [
        '1. Go to Admin > Ads Management',
        '2. Ensure at least one ad is enabled',
        `3. Ensure ad type matches: "${type}"`,
        `4. Ensure ad position matches: "${position}"`,
        '5. Check if showToPlans includes your plan (or is empty)',
        '6. Check if hideFromPlans excludes your plan',
      ]
    });
    return null;
  }

  if (visibleAds.length === 0) {
    console.warn('[AdDisplay] ⚠️ No visible ads after filtering:', { 
      totalAds: ads.length, 
      dismissedAds: dismissedAds.length,
      type, 
      position,
      'All ads were filtered out or dismissed': true,
    });
    return null;
  }

  console.log('[AdDisplay] ✅ Rendering ads:', visibleAds.length, visibleAds.map((ad: any) => ad.name));

  return (
    <>
      {/* Ad Blocker Detector */}
      {visibleAds.some(ad => ad.requireAdBlockerOff) && AdBlockerDetector && (
        <AdBlockerDetector
          onDetected={() => setAdBlocked(true)}
          message={visibleAds.find(ad => ad.requireAdBlockerOff)?.adBlockerMessage}
          showMessage={adBlocked}
        />
      )}

      {/* Display Ads */}
      <div className={className}>
        {visibleAds.map((ad) => (
            <div
              key={ad.id}
              className={`relative ad-container ${ad.type === 'popup' ? 'fixed inset-0 z-50 flex items-center justify-center bg-black/50' : ''}`}
              {...(ad.width || ad.height ? {
                // Inline styles are necessary here for dynamic ad dimensions (user-configured)
                // CSS custom properties are used to pass dynamic values to CSS
                // eslint-disable-next-line react/forbid-dom-props
                style: {
                  '--ad-width': ad.width || '100%',
                  '--ad-height': ad.height || 'auto',
                } as React.CSSProperties
              } : {})}
            >
              {ad.type === 'popup' && (
                <div className="bg-white rounded-lg p-4 max-w-md relative">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 h-6 w-6"
                    onClick={() => handleDismiss(ad.id!)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                  {ad.imageUrl && ad.imageUrl.trim() ? (
                    <img
                      src={ad.imageUrl}
                      alt={ad.name}
                      className="w-full h-auto cursor-pointer rounded"
                      onClick={() => handleAdClick(ad)}
                      onError={(e) => {
                        console.error('[AdDisplay] Popup image failed to load');
                        const img = e.target as HTMLImageElement;
                        img.classList.add('hidden');
                        const contentDiv = img.nextElementSibling as HTMLElement;
                        if (contentDiv) {
                          contentDiv.classList.remove('hidden');
                          contentDiv.classList.add('block');
                        }
                      }}
                    />
                  ) : null}
                  {ad.content && ad.content.trim() ? (
                    <div
                      dangerouslySetInnerHTML={{ __html: ad.content }}
                      onClick={() => handleAdClick(ad)}
                      className={`cursor-pointer ${ad.imageUrl && ad.imageUrl.trim() ? 'hidden' : ''}`}
                    />
                  ) : (
                    <div className="p-4 text-center text-gray-500">
                      <p className="font-semibold">{ad.name}</p>
                      <p className="text-sm">No content or image set</p>
                    </div>
                  )}
                </div>
              )}

              {ad.type === 'banner' && (
                <div
                  className="relative border-2 border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden bg-white dark:bg-gray-800 min-h-[150px]"
                  onClick={() => handleAdClick(ad)}
                >
                  {/* Debug logging */}
                  {console.log('[AdDisplay] Banner ad data:', {
                    id: ad.id,
                    name: ad.name,
                    imageUrl: ad.imageUrl || 'none',
                    hasImage: !!(ad.imageUrl && ad.imageUrl.trim()),
                    content: ad.content ? (ad.content.length > 50 ? ad.content.substring(0, 50) + '...' : ad.content) : 'none',
                    hasContent: !!(ad.content && ad.content.trim()),
                    contentLength: ad.content?.length || 0,
                  })}
                  
                  {/* Show image if available */}
                  {ad.imageUrl && ad.imageUrl.trim() ? (
                    <img
                      src={ad.imageUrl}
                      alt={ad.name || 'Advertisement'}
                      className="w-full h-auto cursor-pointer"
                      onError={(e) => {
                        console.error('[AdDisplay] Image failed to load:', ad.imageUrl);
                        const img = e.target as HTMLImageElement;
                        img.classList.add('hidden');
                        // Show content if image fails
                        const container = img.closest('.relative');
                        if (container) {
                          const contentDiv = container.querySelector('.ad-content-fallback') as HTMLElement;
                          if (contentDiv) {
                            contentDiv.classList.remove('hidden');
                            contentDiv.classList.add('block', 'p-4');
                          }
                        }
                      }}
                      onLoad={() => {
                        console.log('[AdDisplay] Image loaded successfully:', ad.imageUrl);
                      }}
                    />
                  ) : null}
                  
                  {/* Show content - visible if no image, or as fallback if image fails */}
                  {ad.content && ad.content.trim() ? (
                    <AdSenseRenderer 
                      content={ad.content} 
                      className={`ad-content-fallback ${ad.imageUrl && ad.imageUrl.trim() ? 'hidden' : 'block'}`}
                    />
                  ) : (
                    // Show fallback message if no content and no image (or image failed)
                    (!ad.imageUrl || !ad.imageUrl.trim()) && (
                      <div className="p-8 text-center text-gray-600 dark:text-gray-400 min-h-[150px] flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-600 rounded bg-gray-50 dark:bg-gray-900">
                        <div className="text-4xl mb-3">📢</div>
                        <p className="font-semibold text-lg mb-2">{ad.name || 'Advertisement'}</p>
                        <p className="text-sm mb-4">No content or image available</p>
                        {ad.description && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 max-w-md">
                            {ad.description}
                          </p>
                        )}
                        {ad.linkUrl && (
                          <a 
                            href={ad.linkUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                            onClick={(e) => e.stopPropagation()}
                          >
                            Visit Link
                          </a>
                        )}
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-4">
                          Please add content or an image URL in Admin &gt; Ads Management
                        </p>
                      </div>
                    )
                  )}
                  
                  {/* Link indicator */}
                  {ad.linkUrl && (ad.imageUrl || ad.content) && (
                    <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-3 py-1.5 rounded-md shadow-lg">
                      Click to visit
                    </div>
                  )}
                </div>
              )}

              {ad.type === 'sidebar' && (
                <div
                  className="relative bg-gray-50 rounded-lg p-4 border border-gray-200"
                  onClick={() => handleAdClick(ad)}
                >
                  {ad.imageUrl ? (
                    <img
                      src={ad.imageUrl}
                      alt={ad.name}
                      className="w-full h-auto cursor-pointer rounded"
                    />
                  ) : (
                    <div
                      dangerouslySetInnerHTML={{ __html: ad.content }}
                      className="cursor-pointer"
                    />
                  )}
                </div>
              )}

              {ad.type === 'inline' && (
                <div
                  className="relative my-4"
                  onClick={() => handleAdClick(ad)}
                >
                  {ad.imageUrl && ad.imageUrl.trim() ? (
                    <img
                      src={ad.imageUrl}
                      alt={ad.name}
                      className="w-full h-auto cursor-pointer rounded-lg"
                      onError={(e) => {
                        console.error('[AdDisplay] Inline image failed to load');
                        const img = e.target as HTMLImageElement;
                        img.classList.add('hidden');
                        const contentDiv = img.nextElementSibling as HTMLElement;
                        if (contentDiv) {
                          contentDiv.classList.remove('hidden');
                          contentDiv.classList.add('block');
                        }
                      }}
                    />
                  ) : null}
                  {ad.content && ad.content.trim() ? (
                    <div
                      dangerouslySetInnerHTML={{ __html: ad.content }}
                      className={`cursor-pointer ${ad.imageUrl && ad.imageUrl.trim() ? 'hidden' : ''}`}
                    />
                  ) : (
                    <div className="p-4 text-center text-gray-500">
                      <p className="font-semibold">{ad.name}</p>
                      <p className="text-sm">No content or image set</p>
                    </div>
                  )}
                </div>
              )}

              {ad.type === 'video' && (
                <div
                  className="relative"
                  onClick={() => handleAdClick(ad)}
                >
                  <div
                    dangerouslySetInnerHTML={{ __html: ad.content }}
                    className="cursor-pointer"
                  />
                </div>
              )}
            </div>
        ))}
      </div>
    </>
  );
}

// Component to render AdSense ads properly
function AdSenseRenderer({ content, className = '' }: { content: string; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isAdSense, setIsAdSense] = useState(false);
  const [adSlot, setAdSlot] = useState<string | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    // Check if content contains AdSense code
    if (content.includes('adsbygoogle') || content.includes('data-ad-slot')) {
      setIsAdSense(true);
      
      // Extract ad slot from content
      const slotMatch = content.match(/data-ad-slot="([^"]+)"/);
      if (slotMatch) {
        setAdSlot(slotMatch[1]);
      }
    }
  }, [content]);

  useEffect(() => {
    if (isAdSense && adSlot && containerRef.current && !initialized.current) {
      let retryCount = 0;
      const maxRetries = 50; // Try for up to 10 seconds (50 * 200ms)
      
      // Wait for AdSense script to load and container to have dimensions
      const initAd = () => {
        if (typeof window === 'undefined') return;
        
        const container = containerRef.current;
        if (!container) return;

        retryCount++;
        
        // Check if AdSense script is loaded
        if (!(window as any).adsbygoogle) {
          if (retryCount < maxRetries) {
            setTimeout(initAd, 200);
          }
          return;
        }

        // Check if container is visible and has dimensions
        const rect = container.getBoundingClientRect();
        const computedStyle = window.getComputedStyle(container);
        const parent = container.parentElement;
        const parentStyle = parent ? window.getComputedStyle(parent) : null;
        
        // Check visibility conditions
        const isDisplayed = computedStyle.display !== 'none';
        const isVisible = computedStyle.visibility !== 'hidden';
        const isParentVisible = !parent || (parentStyle && parentStyle.display !== 'none' && parentStyle.visibility !== 'hidden');
        const hasDimensions = rect.width > 0 && rect.height > 0;
        const isInViewport = rect.top < window.innerHeight && rect.bottom > 0;
        
        // Check if container or any parent is hidden
        let isHidden = false;
        let current: HTMLElement | null = container;
        while (current && !isHidden) {
          const style = window.getComputedStyle(current);
          if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
            isHidden = true;
          }
          current = current.parentElement;
        }
        
        if (isHidden || !hasDimensions || !isDisplayed || !isVisible || !isParentVisible) {
          if (retryCount < maxRetries) {
            setTimeout(initAd, 200);
          } else {
            console.warn('[AdDisplay] AdSense initialization timeout - container may be hidden');
          }
          return;
        }

        try {
          // Ensure container has minimum width (already set via CSS class)
          // Container dimensions are handled by CSS class 'adsense-container'
          
          // Create the ins element
          const ins = document.createElement('ins');
          ins.className = 'adsbygoogle adsense-ins';
          ins.setAttribute('data-ad-client', 'ca-pub-5218159472041173');
          ins.setAttribute('data-ad-slot', adSlot);
          ins.setAttribute('data-ad-format', 'auto');
          ins.setAttribute('data-full-width-responsive', 'true');
          
          container.innerHTML = '';
          container.appendChild(ins);
          
          // Wait a bit more to ensure DOM is fully ready and dimensions are stable
          setTimeout(() => {
            // Double-check dimensions before initializing
            const finalRect = container.getBoundingClientRect();
            if (finalRect.width > 0 && finalRect.height > 0) {
              try {
                // Initialize the ad
                ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
                initialized.current = true;
                console.log('[AdDisplay] AdSense ad initialized successfully:', adSlot, {
                  width: finalRect.width,
                  height: finalRect.height
                });
              } catch (error) {
                console.error('[AdDisplay] Error pushing to adsbygoogle:', error);
                // Reset to allow retry
                initialized.current = false;
              }
            } else {
              console.warn('[AdDisplay] Container still has no dimensions, retrying...');
              initialized.current = false;
              if (retryCount < maxRetries) {
                setTimeout(initAd, 500);
              }
            }
          }, 300);
        } catch (error) {
          console.error('[AdDisplay] Error initializing AdSense:', error);
          initialized.current = false;
        }
      };

      // Use Intersection Observer to wait for element to be visible
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && entry.intersectionRatio > 0 && !initialized.current) {
              // Element is visible, wait a bit more then try to initialize
              setTimeout(() => {
                if (!initialized.current) {
                  initAd();
                }
              }, 500);
            }
          });
        },
        { threshold: 0.01, rootMargin: '50px' }
      );

      if (containerRef.current) {
        observer.observe(containerRef.current);
      }

      // Also try to initialize after a short delay
      const initialTimeout = setTimeout(() => {
        if (!initialized.current) {
          initAd();
        }
      }, 1000);

      return () => {
        observer.disconnect();
        clearTimeout(initialTimeout);
      };
    }
  }, [isAdSense, adSlot]);

  // If it's AdSense, render the container for the ad
  if (isAdSense && adSlot) {
    return (
      <div 
        ref={containerRef} 
        className={`${className} adsense-container`}
      >
        {/* AdSense will be inserted here */}
        {!initialized.current && (
          <div className="adsense-loading">Loading ad...</div>
        )}
      </div>
    );
  }

  // Otherwise, render as regular HTML
  return (
    <div
      dangerouslySetInnerHTML={{ __html: content }}
      className={`cursor-pointer p-4 ad-content-wrapper ${className}`}
    />
  );
}

// Wrap component to handle errors gracefully
function AdDisplayWrapper(props: AdDisplayProps) {
  try {
    return <AdDisplay {...props} />;
  } catch (error) {
    console.error('AdDisplay error:', error);
    return null;
  }
}

export { AdDisplay };
export default AdDisplayWrapper;
