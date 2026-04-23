'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useSubscription } from '@/hooks/useSubscription';
import { usePathname } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';

export function AdDebugInfo() {
  const { user } = useUser();
  const { subscription } = useSubscription();
  const pathname = usePathname();
  const [adsData, setAdsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadDebugInfo = async () => {
    setLoading(true);
    try {
      const { default: adsService } = await import('@/services/adsService');
      const allAds = await adsService.getEnabledAds();
      const userPlan = subscription?.plan || 'free';
      const userId = user?.uid || 'anonymous';
      const userAds = await adsService.getAdsForUser(userId, userPlan, pathname);

      setAdsData({
        allEnabledAds: allAds,
        userAds,
        userPlan,
        userId,
        pathname,
      });
    } catch (error: any) {
      console.error('Error loading ad debug info:', error);
      setAdsData({ error: error.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDebugInfo();
  }, [user, subscription, pathname]);

  if (loading) {
    return (
      <Card className="mb-4">
        <CardContent className="py-4">
          <p className="text-sm text-muted-foreground">Loading ad debug info...</p>
        </CardContent>
      </Card>
    );
  }

  if (!adsData) return null;

  return (
    <Card className="mb-4 border-yellow-200 bg-yellow-50 dark:bg-yellow-900/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">Ad Debug Information</CardTitle>
          <Button variant="outline" size="sm" onClick={loadDebugInfo}>
            <RefreshCw className="h-3 w-3 mr-1" />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-xs">
        <div>
          <strong>User:</strong> {adsData.userId} | <strong>Plan:</strong> {adsData.userPlan}
        </div>
        <div>
          <strong>Pathname:</strong> {adsData.pathname}
        </div>
        <div>
          <strong>Total Enabled Ads:</strong> {adsData.allEnabledAds?.length || 0}
        </div>
        <div>
          <strong>Ads for User:</strong> {adsData.userAds?.length || 0}
        </div>
        
        {adsData.allEnabledAds && adsData.allEnabledAds.length > 0 && (
          <div className="mt-4">
            <strong>All Enabled Ads:</strong>
            <div className="mt-2 space-y-2">
              {adsData.allEnabledAds.map((ad: any, idx: number) => (
                <div key={idx} className="p-2 bg-white dark:bg-gray-800 rounded border">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={ad.enabled ? 'default' : 'secondary'}>
                      {ad.enabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                    <span className="font-semibold">{ad.name}</span>
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <div>Type: {ad.type} | Position: {ad.position}</div>
                    <div>Show to Plans: {ad.showToPlans?.length ? ad.showToPlans.join(', ') : 'ALL'}</div>
                    <div>Hide from Plans: {ad.hideFromPlans?.length ? ad.hideFromPlans.join(', ') : 'NONE'}</div>
                    <div>Has Content: {ad.content ? 'Yes' : 'No'} | Has Image: {ad.imageUrl ? 'Yes' : 'No'}</div>
                    <div>Matches User: {adsData.userAds?.some((a: any) => a.id === ad.id) ? '✅ Yes' : '❌ No'}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {adsData.userAds && adsData.userAds.length > 0 && (
          <div className="mt-4">
            <strong>Ads Visible to User:</strong>
            <div className="mt-2 space-y-2">
              {adsData.userAds.map((ad: any, idx: number) => (
                <div key={idx} className="p-2 bg-green-50 dark:bg-green-900/20 rounded border border-green-200">
                  <div className="font-semibold">{ad.name}</div>
                  <div className="text-xs text-muted-foreground">
                    Type: {ad.type} | Position: {ad.position}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {adsData.error && (
          <div className="text-red-600 dark:text-red-400">
            <strong>Error:</strong> {adsData.error}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

