'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ShoppingBag, ArrowLeft, CreditCard, Truck, Building2, User, Phone, Mail, MapPin, CheckCircle2, Loader2 } from 'lucide-react';
import { db } from '@/firebase';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import CustomerLoginDialog from '@/app/store/components/CustomerLoginDialog';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import storeOrderService from '@/services/storeOrderService';
import { Elements } from '@stripe/react-stripe-js';
import { getStripe } from '@/lib/stripe/stripe-client';
import PaymentForm from '@/components/stripe/PaymentForm';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

// Lazy import for services
let productPageService: any = null;
const getProductPageService = async () => {
    if (!productPageService) {
        const importedModule = await import('@/services/productPageService');
        productPageService = importedModule.default;
    }
    return productPageService;
};

export default function CheckoutPage() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const ownerId = params.ownerId as string;
    const pageId = searchParams.get('pageId');
    const { user } = useUser();

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [showPaymentDialog, setShowPaymentDialog] = useState(false);
    const [clientSecret, setClientSecret] = useState<string | null>(null);
    const [pendingOrderData, setPendingOrderData] = useState<any>(null);
    const [pageConfig, setPageConfig] = useState<any>(null);
    const [cart, setCart] = useState<any[]>([]);
    const [couponCode, setCouponCode] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
    const [couponError, setCouponError] = useState('');
    const [couponLoading, setCouponLoading] = useState(false);

    const [formData, setFormData] = useState({
        email: '',
        phone: '',
        receiverName: '',
        companyName: '',
        street: '',
        city: '',
        country: '',
        zipCode: '',
        paymentMethod: 'cash_on_delivery' as 'cash_on_delivery' | 'pay_now'
    });

    const [resolvedOwnerId, setResolvedOwnerId] = useState<string | null>(null);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                // Resolve ownerId if it's a slug
                let actualOwnerId = ownerId;
                try {
                    const productPageModule = await import('@/services/productPageService');
                    const service = productPageModule.default;
                    const resolvedId = await service.getUserIdByShopSlug(ownerId);
                    if (resolvedId) {
                        actualOwnerId = resolvedId;
                    }
                } catch (e) {
                    console.warn('Error resolving ownerId:', e);
                }
                setResolvedOwnerId(actualOwnerId);

                const savedCart = localStorage.getItem(`cart_${ownerId}`);
                if (!savedCart || JSON.parse(savedCart).length === 0) {
                    toast.error('Your cart is empty');
                    router.push(`/store/${ownerId}`);
                    return;
                }
                setCart(JSON.parse(savedCart));

                const service = await getProductPageService();
                let config;
                
                // 1. Try to get by pageId from URL
                if (pageId) {
                    const productPageRef = doc(db, 'users', actualOwnerId, 'productPages', pageId);
                    const docSnap = await getDoc(productPageRef);
                    if (docSnap.exists()) {
                        config = { id: docSnap.id, ...docSnap.data() };
                    }
                }

                // 2. Try to get by slug from URL
                const slug = searchParams.get('slug');
                if (!config && slug) {
                    config = await service.getPublishedPage(ownerId, slug);
                }

                // 3. Fallback to first published page
                if (!config) {
                    const pages = await service.getProductPages(actualOwnerId, true);
                    if (pages && pages.length > 0) {
                        config = pages[0];
                    }
                }

                if (config) {
                    setPageConfig(config);
                }
            } catch (error) {
                console.error('Error loading checkout:', error);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [ownerId, pageId, searchParams, router]);

    const validateCoupon = async () => {
        if (!couponCode.trim()) {
            setCouponError('Please enter a coupon code');
            return;
        }

        if (!pageConfig?.enableDiscountCodes || !pageConfig.discountCodes?.includes(couponCode.toUpperCase())) {
            setCouponError('Invalid coupon code');
            return;
        }

        setCouponLoading(true);
        setCouponError('');

        try {
            // Import coupon service dynamically
            const couponServiceModule = await import('@/services/couponService');
            const couponService = couponServiceModule.default;

            // Calculate subtotal from cart
            const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

            // Get cart items for category/product validation
            const cartItems = cart.map(item => ({
                category: item.category || undefined,
                id: item.productId,
            }));

            const result = await couponService.validateCoupon(resolvedOwnerId || ownerId, couponCode.toUpperCase(), subtotal, cartItems);

            if (result.valid) {
                setAppliedCoupon({
                    code: couponCode.toUpperCase(),
                    discount: result.discount,
                    coupon: result.coupon
                });
                toast.success(`Coupon applied! Save $${result.discount?.toFixed(2)}`);
                setCouponCode('');
            } else {
                setCouponError(result.error || 'Invalid coupon code');
            }
        } catch (error: any) {
            console.error('Error validating coupon:', error);
            setCouponError('Failed to validate coupon');
        } finally {
            setCouponLoading(false);
        }
    };

    const removeCoupon = () => {
        setAppliedCoupon(null);
        setCouponError('');
        toast.success('Coupon removed');
    };

    const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
    const estimatedTaxes = cart.reduce((sum, item) => sum + (item.price * item.quantity * (item.taxPercentage || 0) / 100), 0);
    const discount = appliedCoupon?.discount || 0;
    const discountedSubtotal = subtotal - discount;
    const shipping = 0; // Free shipping for now
    const total = Math.max(0, discountedSubtotal + shipping + estimatedTaxes); // Ensure total doesn't go negative

    // Pre-fill user data if logged in
    useEffect(() => {
        const loadUserData = async () => {
            if (user) {
                try {
                    // Get user profile data
                    const userDoc = await getDoc(doc(db, 'users', user.uid));
                    const userData = userDoc.exists() ? userDoc.data() : null;

                    setFormData(prev => ({
                        ...prev,
                        email: prev.email || user.email || '',
                        receiverName: prev.receiverName || user.displayName || userData?.displayName || '',
                        phone: prev.phone || userData?.phone || '',
                        companyName: prev.companyName || userData?.companyName || '',
                        street: prev.street || userData?.address?.street || '',
                        city: prev.city || userData?.address?.city || '',
                        country: prev.country || userData?.address?.country || '',
                        zipCode: prev.zipCode || userData?.address?.zipCode || ''
                    }));
                } catch (error) {
                    console.error('Error loading user data:', error);
                }
            }
        };
        loadUserData();
    }, [user]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.email || !formData.receiverName || !formData.street || !formData.city || !formData.country) {
            toast.error('Please fill in all required fields');
            return;
        }

        setSubmitting(true);
        try {
            if (formData.paymentMethod === 'pay_now') {
                try {
                    const response = await fetch('/api/stripe/create-payment-intent', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            amount: total,
                            metadata: {
                                email: formData.email,
                                customerName: formData.receiverName
                            }
                        })
                    });

                    const data = await response.json();
                    if (data.clientSecret) {
                        setClientSecret(data.clientSecret);
                        setPendingOrderData({
                            ownerId: resolvedOwnerId || ownerId,
                            pageId: pageId || pageConfig?.id,
                            email: formData.email,
                            phone: formData.phone,
                            receiverName: formData.receiverName,
                            companyName: formData.companyName,
                            address: {
                                street: formData.street,
                                city: formData.city,
                                zipCode: formData.zipCode,
                                country: formData.country,
                            },
                            items: cart,
                            subtotal,
                            discount,
                            taxes: estimatedTaxes,
                            total,
                            coupon: appliedCoupon,
                            paymentMethod: 'pay_now',
                            customerId: user?.uid || undefined
                        });
                        setShowPaymentDialog(true);
                    } else {
                        toast.error('Failed to initialize payment');
                    }
                } catch (err) {
                    console.error('Payment initiation error:', err);
                    toast.error('Could not start payment process');
                } finally {
                    setSubmitting(false);
                }
                return;
            }

            const result = await storeOrderService.submitOrder({
                ownerId: resolvedOwnerId || ownerId,
                pageId: pageId || pageConfig?.id,
                email: formData.email,
                phone: formData.phone,
                receiverName: formData.receiverName,
                companyName: formData.companyName,
                address: {
                    street: formData.street,
                    city: formData.city,
                    zipCode: formData.zipCode,
                    country: formData.country,
                },
                items: cart,
                subtotal,
                discount,
                taxes: estimatedTaxes,
                total,
                coupon: appliedCoupon,
                paymentMethod: formData.paymentMethod,
                customerId: user?.uid || undefined
            });

            if (result.success) {
                // Save address to user profile for future use
                if (user) {
                    try {
                        await updateDoc(doc(db, 'users', user.uid), {
                            phone: formData.phone,
                            companyName: formData.companyName,
                            address: {
                                street: formData.street,
                                city: formData.city,
                                country: formData.country,
                                zipCode: formData.zipCode
                            },
                            updatedAt: new Date()
                        });
                    } catch (error) {
                        console.error('Error saving address:', error);
                        // Don't block order completion if address save fails
                    }
                }

                toast.success('Order placed successfully!');
                localStorage.removeItem(`cart_${ownerId}`);
                router.push(`/store/${ownerId}/order/${result.orderId}`);
            } else {
                toast.error(result.error || 'Failed to place order');
            }
        } catch (error) {
            console.error('Checkout error:', error);
            toast.error('An unexpected error occurred');
        } finally {
            setSubmitting(false);
        }
    };

    const handlePaymentSuccess = async (paymentIntentId: string) => {
        try {
            if (!pendingOrderData) return;

            const result = await storeOrderService.submitOrder({
                ...pendingOrderData,
                paymentIntentId,
                paymentStatus: 'paid',
                status: 'confirmed'
            });

            if (result.success) {
                // Save address to user profile
                if (user) {
                    try {
                        await updateDoc(doc(db, 'users', user.uid), {
                            phone: pendingOrderData.phone,
                            companyName: pendingOrderData.companyName,
                            address: pendingOrderData.address,
                            updatedAt: new Date()
                        });
                    } catch (error) {
                        console.error('Error saving address:', error);
                    }
                }

                toast.success('Payment successful and order placed!');
                localStorage.removeItem(`cart_${ownerId}`);
                router.push(`/store/${ownerId}/order/${result.orderId}`);
            } else {
                toast.error(result.error || 'Failed to place order after payment');
            }
        } catch (error) {
            console.error('Payment success handling error:', error);
            toast.error('An error occurred while finishing your order');
        } finally {
            setShowPaymentDialog(false);
            setSubmitting(false);
        }
    };

    const handlePaymentError = (error: string) => {
        toast.error(error);
        setShowPaymentDialog(false);
        setSubmitting(false);
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    const primaryColor = pageConfig?.theme?.primaryColor || '#3B82F6';

    return (
        <div className="min-h-screen bg-muted/30 py-12 px-4 sm:px-6">
            <div className="max-w-6xl mx-auto">
                <Button
                    variant="ghost"
                    onClick={() => router.back()}
                    className="mb-8 hover:bg-background transition-colors"
                >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Store
                </Button>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
                    <div className="lg:col-span-2 space-y-12">
                        {/* Sign In CTA for Guests */}
                        {!user && (
                            <Card className="border-none shadow-lg bg-background/50 backdrop-blur-md overflow-hidden group">
                                <div className="absolute top-0 left-0 w-1 h-full bg-primary" style={{ backgroundColor: primaryColor }} />
                                <CardContent className="p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-sm">
                                            <User className="h-6 w-6 text-primary" style={{ color: primaryColor }} />
                                        </div>
                                        <div className="text-center sm:text-left">
                                            <h3 className="font-bold">Returning Customer?</h3>
                                            <p className="text-sm text-muted-foreground">Sign in to speed up your checkout and track orders.</p>
                                        </div>
                                    </div>
                                    <CustomerLoginDialog
                                        ownerId={ownerId}
                                        trigger={(
                                            <Button variant="outline" className="font-semibold px-8 hover:bg-white hover:border-black transition-all">
                                                {"Sign In / Sign Up"}
                                            </Button>
                                        )}
                                    />
                                </CardContent>
                            </Card>
                        )}

                        <section>
                            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                                <Truck className="h-6 w-6 text-primary" style={{ color: primaryColor }} />
                                Delivery Information
                            </h2>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="receiverName">Full Name *</Label>
                                    <Input id="receiverName" value={formData.receiverName} onChange={handleInputChange} placeholder="John Doe" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email Address *</Label>
                                    <Input id="email" type="email" value={formData.email} onChange={handleInputChange} placeholder="john@example.com" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="phone">Phone Number</Label>
                                    <Input id="phone" value={formData.phone} onChange={handleInputChange} placeholder="+1 (555) 000-0000" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="companyName">Company Name (Optional)</Label>
                                    <Input id="companyName" value={formData.companyName} onChange={handleInputChange} placeholder="Company Ltd." />
                                </div>
                                <div className="md:col-span-2 space-y-2">
                                    <Label htmlFor="street">Street Address *</Label>
                                    <Input id="street" value={formData.street} onChange={handleInputChange} placeholder="123 Shopping St." />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="city">City *</Label>
                                    <Input id="city" value={formData.city} onChange={handleInputChange} placeholder="New York" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="country">Country *</Label>
                                    <Input id="country" value={formData.country} onChange={handleInputChange} placeholder="United States" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="zipCode">{"Zip / Postal Code"}</Label>
                                    <Input id="zipCode" value={formData.zipCode} onChange={handleInputChange} placeholder="10001" />
                                </div>
                            </div>
                        </section>

                        <section>
                            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                                <CreditCard className="h-6 w-6 text-primary" style={{ color: primaryColor }} />
                                Payment Method
                            </h2>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Card
                                    className={cn(
                                        "cursor-pointer border-2 transition-all",
                                        formData.paymentMethod === 'cash_on_delivery' ? "border-primary" : "border-transparent hover:border-muted-foreground/30"
                                    )}
                                    style={{ borderColor: formData.paymentMethod === 'cash_on_delivery' ? primaryColor : undefined }}
                                    onClick={() => setFormData(prev => ({ ...prev, paymentMethod: 'cash_on_delivery' }))}
                                >
                                    <CardContent className="p-6 flex items-center gap-4">
                                        <div className="p-3 rounded-full bg-primary/10" style={{ backgroundColor: `${primaryColor}15` }}>
                                            <Truck className="h-6 w-6" style={{ color: primaryColor }} />
                                        </div>
                                        <div>
                                            <p className="font-bold">Cash on Delivery</p>
                                            <p className="text-xs text-muted-foreground">Pay when you receive the items</p>
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card
                                    className={cn(
                                        "cursor-pointer border-2 transition-all",
                                        formData.paymentMethod === 'pay_now' ? "border-primary" : "border-transparent hover:border-muted-foreground/30"
                                    )}
                                    style={{ borderColor: formData.paymentMethod === 'pay_now' ? primaryColor : undefined }}
                                    onClick={() => setFormData(prev => ({ ...prev, paymentMethod: 'pay_now' }))}
                                >
                                    <CardContent className="p-6 flex items-center gap-4">
                                        <div className="p-3 rounded-full bg-primary/10" style={{ backgroundColor: `${primaryColor}15` }}>
                                            <CreditCard className="h-6 w-6" style={{ color: primaryColor }} />
                                        </div>
                                        <div>
                                            <p className="font-bold">Pay Now (Card)</p>
                                            <p className="text-xs text-muted-foreground">Secure online payment</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        </section>
                    </div>

                    {/* Order Summary */}
                    <div className="lg:col-span-1">
                        <Card className="sticky top-8 border-none shadow-xl bg-background/50 backdrop-blur-md">
                            <CardHeader>
                                <CardTitle>Order Summary</CardTitle>
                                <CardDescription>Review your items before placing the order.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                    {cart.map((item, idx) => (
                                        <div key={idx} className="flex gap-3">
                                            <div className="w-16 h-16 rounded-lg bg-muted overflow-hidden flex-shrink-0">
                                                {item.imageUrl ? (
                                                    <img src={item.imageUrl} alt={item.productName} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center">
                                                        <ShoppingBag className="h-6 w-6 text-muted-foreground/30" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-grow">
                                                <p className="text-sm font-bold line-clamp-1">
                                                    {item.productName}
                                                    {item.variantName && (
                                                        <span className="font-normal text-muted-foreground ml-1">({item.variantName})</span>
                                                    )}
                                                </p>
                                                <p className="text-xs text-muted-foreground">{item.quantity} x ${item.price.toFixed(2)}</p>
                                            </div>
                                            <p className="text-sm font-bold">${item.total.toFixed(2)}</p>
                                        </div>
                                    ))}
                                </div>

                                {(pageConfig?.businessPhone || pageConfig?.businessLocation) && (
                                    <div className="bg-muted/50 p-4 rounded-xl space-y-3">
                                        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">About the business</p>
                                        <div className="space-y-2">
                                            {pageConfig.businessPhone && (
                                                <div className="flex items-center gap-2 text-sm">
                                                    <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                                                    <span>{pageConfig.businessPhone}</span>
                                                </div>
                                            )}
                                            {pageConfig.businessLocation && (
                                                <div className="flex items-center gap-2 text-sm">
                                                    <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                                                    <span className="line-clamp-2">{pageConfig.businessLocation}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Coupon Code Section */}
                                {pageConfig?.enableDiscountCodes && (
                                    <div className="space-y-3 pt-4 border-t">
                                        <Label className="text-sm font-medium">Discount Code</Label>
                                        {appliedCoupon ? (
                                            <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                                                <div className="flex items-center gap-2">
                                                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                                                    <span className="text-sm font-medium text-green-800">
                                                        {appliedCoupon.code}
                                                    </span>
                                                    <span className="text-sm text-green-600">
                                                        (-${appliedCoupon.discount?.toFixed(2)})
                                                    </span>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={removeCoupon}
                                                    className="text-green-600 hover:text-green-700 hover:bg-green-100"
                                                >
                                                    Remove
                                                </Button>
                                            </div>
                                        ) : (
                                            <div className="space-y-2">
                                                <div className="flex gap-2">
                                                    <Input
                                                        placeholder="Enter coupon code"
                                                        value={couponCode}
                                                        onChange={(e) => {
                                                            setCouponCode(e.target.value.toUpperCase());
                                                            setCouponError('');
                                                        }}
                                                        onKeyPress={(e) => {
                                                            if (e.key === 'Enter') {
                                                                validateCoupon();
                                                            }
                                                        }}
                                                        className="flex-1"
                                                        disabled={couponLoading}
                                                    />
                                                    <Button
                                                        onClick={validateCoupon}
                                                        disabled={couponLoading || !couponCode.trim()}
                                                        variant="outline"
                                                        size="sm"
                                                    >
                                                        {couponLoading ? (
                                                            <Loader2 className="h-4 w-4 animate-spin" />
                                                        ) : (
                                                            'Apply'
                                                        )}
                                                    </Button>
                                                </div>
                                                {couponError && (
                                                    <p className="text-sm text-red-600">{couponError}</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="space-y-2 pt-4 border-t">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">Subtotal</span>
                                        <span>${subtotal.toFixed(2)}</span>
                                    </div>
                                    {appliedCoupon && (
                                        <div className="flex justify-between text-sm">
                                            <span className="text-green-600 font-medium">Discount ({appliedCoupon.code})</span>
                                            <span className="text-green-600 font-medium">-${appliedCoupon.discount?.toFixed(2)}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">Shipping</span>
                                        <span className="text-green-600 font-medium">Free</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">
                                            Estimated Taxes 
                                            {subtotal > 0 && estimatedTaxes > 0 && (
                                                <span className="ml-1 text-[10px] font-medium opacity-60">
                                                    ({((estimatedTaxes / subtotal) * 100).toFixed(1)}%)
                                                </span>
                                            )}
                                        </span>
                                        <span className="font-medium">${estimatedTaxes.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-xl font-black pt-4">
                                        <span>Total</span>
                                        <span>${total.toFixed(2)}</span>
                                    </div>
                                </div>

                                <Button
                                    className="w-full h-12 text-lg font-bold rounded-xl shadow-lg shadow-primary/20"
                                    style={{ backgroundColor: primaryColor }}
                                    disabled={submitting}
                                    onClick={handleSubmit}
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                            Processing...
                                        </>
                                    ) : (
                                        <>
                                            Place Order
                                            <CheckCircle2 className="ml-2 h-5 w-5" />
                                        </>
                                    )}
                                </Button>
                                 <p className="text-[10px] text-center text-muted-foreground">
                                    By placing an order, you agree to our terms and conditions.
                                </p>

                                <div className="pt-4 border-t border-slate-100">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 text-center">Secure Checkout</p>
                                    <div className="flex items-center justify-center gap-4 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
                                        <img src="https://upload.wikimedia.org/wikipedia/commons/d/d6/Visa_2021.svg" alt="Visa" className="h-3 w-auto" />
                                        <img src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg" alt="Mastercard" className="h-5 w-auto" />
                                        <img src="https://upload.wikimedia.org/wikipedia/commons/b/b0/Apple_Pay_logo.svg" alt="Apple Pay" className="h-5 w-auto" />
                                        <img src="https://upload.wikimedia.org/wikipedia/commons/c/c7/Google_Pay_Logo_%282020%29.svg" alt="Google Pay" className="h-5 w-auto" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* Stripe Payment Dialog */}
                {clientSecret && (
                    <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
                        <DialogContent className="sm:max-w-[500px]">
                            <DialogHeader>
                                <DialogTitle>Complete Your Payment</DialogTitle>
                                <DialogDescription>
                                    Please enter your payment details to finalize your order of ${total.toFixed(2)}.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="py-4">
                                <Elements
                                    stripe={getStripe()}
                                    options={{
                                        clientSecret,
                                        appearance: { theme: 'stripe' }
                                    }}
                                >
                                    <PaymentForm
                                        amount={total}
                                        onSuccess={handlePaymentSuccess}
                                        onError={handlePaymentError}
                                    />
                                </Elements>
                            </div>
                        </DialogContent>
                    </Dialog>
                )}
            </div>
        </div>
    );
}

