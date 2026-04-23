'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ShoppingBag } from 'lucide-react';

export default function StoreRedirect() {
    const params = useParams();
    const router = useRouter();
    const ownerId = params.ownerId as string;
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const findFirstPage = async () => {
            if (!ownerId) return;
            try {
                let actualOwnerId = ownerId;

                // Resolve shopSlug if needed
                const { default: service } = await import('@/services/productPageService');
                const resolvedId = await service.getUserIdByShopSlug(ownerId);
                if (resolvedId) {
                    actualOwnerId = resolvedId;
                }

                const q = query(
                    collection(db, 'users', actualOwnerId, 'productPages'),
                    where('published', '==', true),
                    limit(1)
                );
                const snapshot = await getDocs(q);

                if (!snapshot.empty) {
                    const firstPage = snapshot.docs[0].data();
                    const pageSlug = firstPage.slug;
                    
                    // If the page slug is the same as the shop slug/ownerId, 
                    // we still need both for the current route structure [ownerId]/[slug]
                    // unless we change the route. For now, just ensure we use the input identifier.
                    router.replace(`/store/${ownerId}/${pageSlug}`);
                } else {
                    setError('No published store pages found for this owner.');
                    setLoading(false);
                }
            } catch (err: any) {
                console.error('Error finding store page:', err);
                setError('Failed to load store information.');
                setLoading(false);
            }
        };

        findFirstPage();
    }, [ownerId, router]);

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-4 text-center">
                <div className="max-w-md w-full space-y-6">
                    <div className="bg-primary/10 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6">
                        <ShoppingBag className="w-8 h-8 text-primary" />
                    </div>
                    <h1 className="text-3xl font-bold tracking-tight">Store Not Found</h1>
                    <p className="text-muted-foreground">{error}</p>
                    <Button onClick={() => router.push('/')} variant="outline" className="w-full">
                        Back to Home
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-background">
            <div className="flex flex-col items-center gap-6 text-center">
                <div className="relative">
                    <div className="w-24 h-24 border-4 border-primary/20 rounded-full animate-pulse" />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                </div>
                <div className="space-y-2">
                    <h2 className="text-xl font-semibold">Opening Store...</h2>
                    <p className="text-muted-foreground animate-pulse">Taking you to our beautifully designed storefront</p>
                </div>

                <div className="w-64 space-y-3 mt-4">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4 mx-auto" />
                </div>
            </div>
        </div>
    );
}
