'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Package, Truck, CheckCircle2, ShoppingBag, Clock, MapPin, Phone, Mail, ArrowLeft, Loader2, FileText, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import storeOrderService from '@/services/storeOrderService';
import { cn } from '@/lib/utils';
import StoreHeader from '@/app/store/components/StoreHeader';
import productPageService from '@/services/productPageService';

export default function OrderTrackingPage() {
    const params = useParams();
    const router = useRouter();
    const { orderId, ownerId } = params;

    const [order, setOrder] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [pageConfig, setPageConfig] = useState<any>(null);
    const [invoiceId, setInvoiceId] = useState<string | null>(null);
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
                let actualOwnerId = ownerId as string;
                
                // Resolve slug if needed
                if (actualOwnerId.length < 20) {
                    const resolvedId = await productPageService.getUserIdByShopSlug(actualOwnerId);
                    if (resolvedId) {
                        actualOwnerId = resolvedId;
                    }
                }

                const pages = await productPageService.getProductPages(actualOwnerId, true);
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
        const fetchOrder = async () => {
            if (!orderId || !ownerId) return;
            setLoading(true);
            
            try {
                let actualOwnerId = ownerId as string;
                
                // Resolve slug if needed
                if (actualOwnerId.length < 20) {
                    const resolvedId = await productPageService.getUserIdByShopSlug(actualOwnerId);
                    if (resolvedId) {
                        actualOwnerId = resolvedId;
                    }
                }

                const data = await storeOrderService.getOrderTracking(orderId as string) as any;
                setOrder(data);

                // Set invoiceId from order data if available
                if (data?.invoiceId) {
                    setInvoiceId(data.invoiceId);
                } else if (data) {
                    // Fallback to searching for invoice
                    const invoice = await storeOrderService.getInvoiceByOrderId(orderId as string, actualOwnerId);
                    if (invoice) {
                        setInvoiceId(invoice.id);
                    }
                }
            } catch (error) {
                console.error('Error fetching order:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchOrder();
    }, [orderId, ownerId]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!order) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
                <Package className="h-16 w-16 text-muted-foreground mb-4" />
                <h1 className="text-2xl font-bold mb-2">Order Not Found</h1>
                <p className="text-muted-foreground mb-8 text-center">We couldn't find the order you're looking for. Please check the ID or contact support.</p>
                <Button onClick={() => router.push(`/store/${ownerId}`)}>Back to Store</Button>
            </div>
        );
    }

    const statusSteps = [
        { key: 'pending', label: 'Order Placed', icon: Clock },
        { key: 'confirmed', label: 'Confirmed', icon: CheckCircle2 },
        { key: 'processing', label: 'Processing', icon: Package },
        { key: 'shipped', label: 'Shipped', icon: Truck },
        { key: 'delivered', label: 'Delivered', icon: CheckCircle2 },
    ];

    const currentStatusIndex = statusSteps.findIndex(s => s.key === order.status);
    const activeIndex = currentStatusIndex === -1 ? 0 : currentStatusIndex;

    const primaryColor = pageConfig?.theme?.primaryColor || '#3B82F6';

    return (
        <div className="min-h-screen bg-background">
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

            <div className="max-w-5xl mx-auto pt-24 pb-12 px-4 sm:px-6">
                {/* Header */}
                <div className="mb-8">
                    <Button
                        variant="ghost"
                        onClick={() => router.push(`/store/${ownerId}`)}
                        className="mb-4 -ml-2 text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Store Home
                    </Button>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold mb-1">Order #{order.orderNumber}</h1>
                            <p className="text-sm text-muted-foreground">
                                Placed on {order.createdAt?.toDate().toLocaleDateString('en-US', {
                                    month: 'long',
                                    day: 'numeric',
                                    year: 'numeric'
                                })}
                            </p>
                        </div>
                        <Badge
                            className={cn(
                                "text-sm px-4 py-1.5 capitalize h-fit",
                                order.status === 'delivered' ? "bg-green-500 hover:bg-green-600" : ""
                            )}
                            style={{ backgroundColor: order.status !== 'delivered' ? primaryColor : undefined }}
                        >
                            {order.status}
                        </Badge>
                    </div>
                </div>

                {/* Status Progress */}
                <Card className="mb-8">
                    <CardContent className="p-6 sm:p-8">
                        <div className="relative">
                            {/* Progress Line */}
                            <div className="absolute top-5 left-0 w-full h-0.5 bg-muted" />
                            <div
                                className="absolute top-5 left-0 h-0.5 transition-all duration-1000"
                                style={{
                                    width: `${(activeIndex / (statusSteps.length - 1)) * 100}%`,
                                    backgroundColor: primaryColor
                                }}
                            />

                            {/* Status Steps */}
                            <div className="relative flex justify-between">
                                {statusSteps.map((step, idx) => {
                                    const Icon = step.icon;
                                    const isCompleted = idx <= activeIndex;
                                    const isCurrent = idx === activeIndex;

                                    return (
                                        <div key={step.key} className="flex flex-col items-center">
                                            <motion.div
                                                initial={false}
                                                animate={{
                                                    scale: isCurrent ? 1.1 : 1,
                                                }}
                                                className={cn(
                                                    "w-10 h-10 rounded-full flex items-center justify-center border-4 border-background shadow-sm mb-2 transition-colors",
                                                    isCompleted ? "text-white" : "bg-muted text-muted-foreground"
                                                )}
                                                style={{ backgroundColor: isCompleted ? primaryColor : undefined }}
                                            >
                                                <Icon className="h-5 w-5" />
                                            </motion.div>
                                            <span className={cn(
                                                "text-xs font-medium text-center max-w-[80px] hidden sm:block",
                                                isCompleted ? "text-foreground" : "text-muted-foreground"
                                            )}>
                                                {step.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Items Ordered */}
                    <div className="lg:col-span-2">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Items Ordered</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {order.items?.map((item: any, idx: number) => (
                                    <div key={idx} className="flex gap-4 pb-4 border-b last:border-0">
                                        <div className="w-16 h-16 rounded-lg bg-muted overflow-hidden flex-shrink-0">
                                            {item.imageUrl ? (
                                                <img src={item.imageUrl} alt={item.productName} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <ShoppingBag className="h-6 w-6 text-muted-foreground/30" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-grow min-w-0">
                                            <p className="font-semibold truncate">
                                                {item.productName}
                                                {item.variantName && (
                                                    <span className="font-normal text-muted-foreground ml-1">({item.variantName})</span>
                                                )}
                                            </p>
                                            <p className="text-sm text-muted-foreground">Qty: {item.quantity} × ${item.price?.toFixed(2)}</p>
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                            <p className="font-bold">${item.total?.toFixed(2)}</p>
                                        </div>
                                    </div>
                                ))}

                                <div className="pt-4 space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">Subtotal</span>
                                        <span>${order.subtotal?.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">Shipping</span>
                                        <span className="text-green-600 font-medium">Free</span>
                                    </div>
                                    <div className="flex justify-between text-lg font-bold pt-2 border-t">
                                        <span>Total</span>
                                        <span style={{ color: primaryColor }}>${order.total?.toFixed(2)}</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Delivery Details */}
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Delivery Details</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-1">
                                    <div className="flex items-start gap-2 text-sm">
                                        <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0" style={{ color: primaryColor }} />
                                        <div>
                                            <p className="font-medium text-xs text-muted-foreground uppercase">Shipping Address</p>
                                            <p className="text-sm mt-1">{order.shippingAddress}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <div className="flex items-start gap-2 text-sm">
                                        <User className="h-4 w-4 mt-0.5 flex-shrink-0" style={{ color: primaryColor }} />
                                        <div>
                                            <p className="font-medium text-xs text-muted-foreground uppercase">Recipient</p>
                                            <p className="text-sm mt-1">{order.customerName}</p>
                                            {order.companyName && <p className="text-xs text-muted-foreground">{order.companyName}</p>}
                                        </div>
                                    </div>
                                </div>

                                {order.customerPhone && (
                                    <div className="space-y-1">
                                        <div className="flex items-start gap-2 text-sm">
                                            <Phone className="h-4 w-4 mt-0.5 flex-shrink-0" style={{ color: primaryColor }} />
                                            <div>
                                                <p className="font-medium text-xs text-muted-foreground uppercase">Phone</p>
                                                <p className="text-sm mt-1">{order.customerPhone}</p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-1">
                                    <div className="flex items-start gap-2 text-sm">
                                        <Mail className="h-4 w-4 mt-0.5 flex-shrink-0" style={{ color: primaryColor }} />
                                        <div>
                                            <p className="font-medium text-xs text-muted-foreground uppercase">Email</p>
                                            <p className="text-sm mt-1 break-all">{order.customerEmail}</p>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="bg-muted/50">
                            <CardContent className="p-6 text-center">
                                <FileText className="h-10 w-10 mx-auto mb-3" style={{ color: primaryColor }} />
                                <h3 className="font-semibold mb-1">Need your invoice?</h3>
                                <p className="text-xs text-muted-foreground mb-4">A digital invoice has been sent to your email.</p>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full"
                                    onClick={() => {
                                        if (invoiceId) {
                                            router.push(`/store/${ownerId}/invoice/${invoiceId}`);
                                        }
                                    }}
                                    disabled={!invoiceId}
                                >
                                    View Invoice
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
}
