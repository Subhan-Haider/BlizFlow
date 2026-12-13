'use client';

import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import Link from 'next/link';

export function FeatureLock({ feature, featureName, children }: {
  feature: string;
  featureName: string;
  children: React.ReactNode;
}) {
  const { hasAccess, loading } = useFeatureAccess(feature);
  if (loading) return <p role="status" className="p-5 text-sm text-muted-foreground">Checking access…</p>;
  if (hasAccess) return <>{children}</>;

  return (
    <div className="mx-auto max-w-xl rounded-xl border border-border bg-card p-6">
      <h2 className="text-lg font-semibold">{featureName} access</h2>
      <p className="mt-2 text-sm text-muted-foreground">Ask your workspace owner for access to this feature.</p>
      <Link href="/dashboard" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">Back to dashboard</Link>
    </div>
  );
}
