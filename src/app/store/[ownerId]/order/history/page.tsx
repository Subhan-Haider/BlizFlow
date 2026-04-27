'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { collection, query, where, getDocs, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import { useUser } from '@/firebase/auth/use-user';
import {
    Package,
    Search,
    ArrowLeft,
    ShoppingBag,
    Clock,
    ChevronRight,
    Loader2,
    Calendar
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import StoreHeader from '@/app/store/components/StoreHeader';
import productPageService from '@/services/productPageService';

export default function OrderHistoryPage() {
    const params = useParams();
    const router = useRouter();
    const { ownerId } = params;
    const { user, loading: authLoading } = useUser();

    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [pageConfig, setPageConfig] = useState<any>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [cart, setCart] = useState<any[]>([]);

    useEffect(() => {
        const savedCart = localStorage.getItem(`cart_${ownerId}`);
        if (savedCart) {
            try {
                setCart(JSON.parse(savedCart));
            } catch (e) {
                console.error('Failed to parse cart');
            }
        }
    }, [ownerId]);

    useEffect(() => {
        const loadPageConfig = async () => {
            try {
                const pages = await productPageService.getProductPages(ownerId as string);
                if (pages && pages.length > 0) {
                    setPageConfig(pages[0]);
                }
            } catch (error) {
                console.error('Error loading page config:', error);
            }
        };
        loadPageConfig();
    }, [ownerId]);

    useEffect(() => {
        const fetchOrders = async () => {
            if (!user || !ownerId) {
                if (!authLoading && !user) {
                    router.push(`/store/${ownerId}`);
                }
                return;
            }

            setLoading(true);
            try {
                // Resolve ownerId if it's a slug
                let actualOwnerId = ownerId as string;
                try {
                    const resolvedId = await productPageService.getUserIdByShopSlug(ownerId as string);
                    if (resolvedId) {
                        actualOwnerId = resolvedId;
                    }
                } catch (e) {
                    console.warn('Error resolving ownerId:', e);
                }

                const q = query(
                    collection(db, 'orders'),
                    where('customerId', '==', user.uid),
                    where('ownerId', '==', actualOwnerId),
                    orderBy('createdAt', 'desc')
                );
                const snapshot = await getDocs(q);
                const ordersData = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
                setOrders(ordersData);
            } catch (error) {
                console.error('Error fetching orders:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, [user, ownerId, authLoading, router]);

    const filteredOrders = orders.filter(order =>
        order.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.items?.some((item: any) => item.productName?.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (authLoading || (loading && orders.length === 0)) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    const primaryColor = pageConfig?.theme?.primaryColor || '#3B82F6';

    return (
        <div className="min-h-screen bg-muted/30">
            {pageConfig && (
                <StoreHeader
                    ownerId={ownerId as string}
                    storeName={pageConfig.name}
                    cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
                    primaryColor={primaryColor}
                    showSearch={false}
                    slug={pageConfig.slug}
                />
            )}

            <main className="container mx-auto px-4 pt-32 pb-12">
                <div className="max-w-4xl mx-auto">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                        <div>
                            <Button
                                variant="ghost"
                                onClick={() => router.back()}
                                className="mb-2 p-0 h-auto hover:bg-transparent text-primary"
                                style={{ color: primaryColor }}
                            >
                                <ArrowLeft className="h-4 w-4 mr-2" />
                                Back
                            </Button>
                            <h1 className="text-3xl font-black">Order History</h1>
                            <p className="text-muted-foreground">Manage and track your past orders from {pageConfig?.name || 'this store'}.</p>
                        </div>

                        <div className="relative w-full md:w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search orders..."
                                className="pl-10"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    {filteredOrders.length === 0 ? (
                        <Card className="border-none shadow-md py-12">
                            <CardContent className="flex flex-col items-center text-center">
                                <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
                                    <ShoppingBag className="h-10 w-10 text-muted-foreground" />
                                </div>
                                <h2 className="text-xl font-bold mb-2">No orders found</h2>
                                <p className="text-muted-foreground mb-6 max-w-xs">
                                    {searchTerm ? "We couldn't find any orders matching your search." : "You haven't placed any orders yet."}
                                </p>
                                <Button
                                    onClick={() => router.push(`/store/${ownerId}`)}
                                    style={{ backgroundColor: primaryColor }}
                                >
                                    Start Shopping
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-4">
                            {filteredOrders.map((order) => (
                                <Card
                                    key={order.id}
                                    className="border-none shadow-sm hover:shadow-md transition-shadow cursor-pointer overflow-hidden group"
                                    onClick={() => router.push(`/store/${ownerId}/order/${order.id}`)}
                                >
                                    <CardContent className="p-0">
                                        <div className="flex flex-col sm:flex-row">
                                            {/* Order Info */}
                                            <div className="p-6 flex-grow border-r border-muted/50">
                                                <div className="flex justify-between items-start mb-4">
                                                    <div>
                                                        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">Order Number</p>
                                                        <p className="font-bold text-lg">#{order.orderNumber}</p>
                                                    </div>
                                                    <Badge className={cn(
                                                        "capitalize font-bold",
                                                        order.status === 'delivered' ? "bg-green-500 hover:bg-green-600" : "bg-primary hover:bg-primary/90"
                                                    )} style={{ backgroundColor: order.status !== 'delivered' ? primaryColor : undefined }}>
                                                        {order.status}
                                                    </Badge>
                                                </div>

                                                <div className="flex flex-wrap gap-4 text-sm">
                                                    <div className="flex items-center text-muted-foreground">
                                                        <Calendar className="h-4 w-4 mr-1.5" />
                                                        {order.createdAt?.toDate().toLocaleDateString()}
                                                    </div>
                                                    <div className="flex items-center text-muted-foreground font-bold">
                                                        <Package className="h-4 w-4 mr-1.5" />
                                                        {order.items?.length || 0} items
                                                    </div>
                                                </div>

                                                <div className="mt-4 flex -space-x-2 overflow-hidden">
                                                    {order.items?.slice(0, 5).map((item: any, idx: number) => (
                                                        <div key={idx} className="inline-block h-8 w-8 rounded-full ring-2 ring-background bg-muted overflow-hidden">
                                                            {item.imageUrl ? (
                                                                <Image
                                                                    src={item.imageUrl}
                                                                    alt=""
                                                                    width={32}
                                                                    height={32}
                                                                    className="h-full w-full object-cover"
                                                                />
                                                            ) : (
                                                                <div className="h-full w-full flex items-center justify-center bg-primary/10">
                                                                    <ShoppingBag className="h-4 w-4 text-primary" style={{ color: primaryColor }} />
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                    {(order.items?.length > 5) && (
                                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-[10px] font-bold ring-2 ring-background">
                                                            +{order.items.length - 5}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Total & Action */}
                                            <div className="p-6 sm:w-48 bg-muted/20 flex flex-row sm:flex-col justify-between items-center sm:justify-center text-center group-hover:bg-muted/40 transition-colors">
                                                <div className="text-left sm:text-center">
                                                    <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">Total</p>
                                                    <p className="text-2xl font-black text-primary" style={{ color: primaryColor }}>${order.total?.toFixed(2)}</p>
                                                </div>
                                                <ChevronRight className="h-6 w-6 text-muted-foreground group-hover:text-primary transition-colors" style={{ color: primaryColor }} />
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
