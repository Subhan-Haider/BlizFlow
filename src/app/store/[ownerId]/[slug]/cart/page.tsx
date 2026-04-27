'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { db } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { 
  ShoppingBag, Trash2, Minus, Plus, 
  ArrowLeft, ShoppingCart, ShieldCheck, 
  Truck, Headphones, ChevronRight, Lock, Loader2,
  ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import StoreHeader from '@/app/store/components/StoreHeader';
import { motion, AnimatePresence } from 'framer-motion';

export default function CartPage() {
  const params = useParams();
  const router = useRouter();
  const ownerId = params.ownerId as string;
  const slug = params.slug as string;

  const [cart, setCart] = useState<any[]>([]);
  const [pageConfig, setPageConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [hasLoadedCart, setHasLoadedCart] = useState(false);
  const [resolvedOwnerId, setResolvedOwnerId] = useState<string | null>(null);

  // Load Page Config for branding and resolve ownerId
  useEffect(() => {
    const loadConfig = async () => {
      try {
        const productPageModule = await import('@/services/productPageService');
        const service = productPageModule.default;
        
        // Resolve actual UID
        const resolvedId = await service.getUserIdByShopSlug(ownerId);
        setResolvedOwnerId(resolvedId || ownerId);
        const actualId = resolvedId || ownerId;

        const config = await service.getPublishedPage(ownerId, slug);
        if (config) {
          setPageConfig(config);
        }
      } catch (error) {
        console.error('Error loading config:', error);
      }
    };
    if (ownerId && slug) loadConfig();
  }, [ownerId, slug]);

  // Load cart from localStorage
  useEffect(() => {
    if (!ownerId) return;
    // We keep the key as the URL ownerId to preserve user's existing carts
    const savedCart = localStorage.getItem(`cart_${ownerId}`);
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        console.error('Failed to parse cart');
      }
    }
    setHasLoadedCart(true);
    setLoading(false);
  }, [ownerId]);

  // Save cart to localStorage
  useEffect(() => {
    if (ownerId && hasLoadedCart) {
      localStorage.setItem(`cart_${ownerId}`, JSON.stringify(cart));
    }
  }, [cart, ownerId, hasLoadedCart]);

  // Refresh cart limits from Firestore on load
  useEffect(() => {
    const refreshLimits = async () => {
      if (!hasLoadedCart || cart.length === 0 || !resolvedOwnerId) return;
      
      try {
        const newCart = [...cart];
        let changed = false;
        
        for (let i = 0; i < newCart.length; i++) {
          const item = newCart[i];
          if (!item.originalProductId) continue;
          
          const isPos = item.source?.startsWith('pos_');
          let productSnap;
          
          if (isPos) {
            productSnap = await getDoc(doc(db, 'posProducts', item.originalProductId));
          } else {
            productSnap = await getDoc(doc(db, 'users', resolvedOwnerId, 'inventory', item.originalProductId));
          }
          
          if (productSnap.exists()) {
            const p = productSnap.data();
            
            // Handle variants
            let min = parseInt(p.minOrderQuantity || '1');
            let max = p.maxOrderQuantity ? parseInt(p.maxOrderQuantity) : (p.stock !== undefined ? parseInt(p.stock) : null);
            let stock = parseInt(p.quantity || p.stock || '999');
            
            if (item.productId.includes('-')) {
              const variantId = item.productId.split('-').pop();
              const variant = p.variants?.find((v: any) => v.id === variantId);
              if (variant) {
                if (variant.minOrderQuantity) min = parseInt(variant.minOrderQuantity);
                if (variant.maxOrderQuantity) max = parseInt(variant.maxOrderQuantity);
                if (variant.quantity !== undefined) stock = parseInt(variant.quantity);
              }
            }
            
            // Check if limits or stock changed
            const limitsChanged = item.minOrderQuantity !== min || item.maxOrderQuantity !== max || item.stockQuantity !== stock;
            
            // Critical: Also check if current quantity violates new limits
            const effectiveMax = max && max < stock ? max : stock;
            let finalQty = item.quantity;
            if (finalQty > effectiveMax) finalQty = effectiveMax;
            if (finalQty < min) finalQty = min;
            
            const quantityViolated = finalQty !== item.quantity;
            
            if (limitsChanged || quantityViolated) {
              newCart[i] = {
                ...item,
                quantity: finalQty,
                total: finalQty * item.price,
                minOrderQuantity: min,
                maxOrderQuantity: max,
                stockQuantity: stock
              };
              changed = true;
            }
          }
        }
        
        if (changed) {
          setCart(newCart);
          toast.info('Cart updated based on latest store limits and stock');
        }
      } catch (err) {
        console.error('Error refreshing cart limits:', err);
      }
    };
    
    if (hasLoadedCart && ownerId && resolvedOwnerId) {
      refreshLimits();
    }
  }, [hasLoadedCart, ownerId, resolvedOwnerId]);

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.productId === productId) {
        const minQty = item.minOrderQuantity || 1;
        const maxLimit = item.maxOrderQuantity;
        const stock = item.stockQuantity || 999;
        const effectiveMax = maxLimit && maxLimit < stock ? maxLimit : stock;
        
        const newQty = item.quantity + delta;
        
        // If they are currently below min and try to change anything, jump to min
        if (item.quantity < minQty && delta !== 0) {
          toast.info(`Bumping to minimum order quantity: ${minQty}`);
          return { ...item, quantity: minQty, total: minQty * item.price };
        }

        if (newQty < minQty && delta < 0) {
          toast.error(`Minimum order quantity is ${minQty}`);
          return item;
        }
        
        if (newQty > effectiveMax && delta > 0) {
          if (newQty > stock) {
            toast.error(`Only ${stock} items in stock`);
          } else {
            toast.error(`Maximum order quantity is ${maxLimit}`);
          }
          return item;
        }

        return { ...item, quantity: newQty, total: newQty * item.price };
      }
      return item;
    }));
  };

  const removeItem = (productId: string) => {
    setCart(prev => prev.filter(item => item.productId !== productId));
    toast.success('Item removed from cart');
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const estimatedTaxes = cart.reduce((sum, item) => sum + (item.price * item.quantity * (item.taxPercentage || 0) / 100), 0);
  const total = subtotal + estimatedTaxes;
  const primaryColor = pageConfig?.theme?.primaryColor || '#3B82F6';

  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const handleCheckout = () => {
    setIsCheckingOut(true);
    router.push(`/store/${ownerId}/checkout?slug=${slug}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 animate-spin text-primary" style={{ color: primaryColor }} />
          <p className="text-slate-500 font-medium animate-pulse">Loading your cart...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 pb-20">
      <StoreHeader 
        ownerId={ownerId} 
        storeName={pageConfig?.name || 'Store'} 
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
        primaryColor={primaryColor}
        logoUrl={pageConfig?.logoUrl}
        showName={pageConfig?.showNameInHeader}
        showSearch={false}
      />

      <main className="container mx-auto px-4 pt-28 max-w-6xl">
        <div className="flex flex-col gap-8">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h1 className="text-3xl font-black tracking-tight text-slate-900">Your Shopping Bag</h1>
              <p className="text-slate-500 text-sm font-medium">
                {cart.length === 0 ? 'Your bag is empty' : `You have ${cart.length} item${cart.length > 1 ? 's' : ''} in your bag`}
              </p>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-slate-500 hover:text-slate-900 font-bold gap-2"
              onClick={() => router.push(`/store/${ownerId}/${slug}`)}
            >
              <ArrowLeft className="h-4 w-4" /> Continue Shopping
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Cart Items */}
            <div className="lg:col-span-8 space-y-4">
              <AnimatePresence mode="popLayout">
                {cart.length > 0 ? (
                  cart.map((item) => (
                    <motion.div
                      key={item.productId}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                    >
                      <Card className="border-none shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                        <CardContent className="p-4 sm:p-6">
                          <div className="flex gap-4 sm:gap-6">
                            {/* Product Image */}
                            <div 
                              className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-slate-100 flex-shrink-0 overflow-hidden cursor-pointer"
                              onClick={() => router.push(`/store/${ownerId}/${slug}/product/${item.originalProductId || item.productId || item.id}`)}
                            >
                              <img 
                                src={item.imageUrl || 'https://placehold.co/400x400?text=Product'} 
                                alt={item.productName || item.name}
                                className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                              />
                            </div>

                            {/* Details */}
                            <div className="flex-grow flex flex-col justify-between">
                              <div className="flex justify-between items-start gap-4">
                                <div className="space-y-1">
                                  <h3 
                                    className="font-black text-slate-900 leading-tight hover:text-primary transition-colors cursor-pointer"
                                    style={{ '--primary-hover': primaryColor } as any}
                                    onClick={() => router.push(`/store/${ownerId}/${slug}/product/${item.originalProductId || item.productId || item.id}`)}
                                  >
                                    {item.productName || item.name}
                                    {item.variantName && (
                                      <span className="text-slate-400 font-medium ml-1.5 text-sm">({item.variantName})</span>
                                    )}
                                  </h3>
                                  {item.category && (
                                    <p className="text-[10px] uppercase font-black tracking-widest text-slate-400">{item.category}</p>
                                  )}
                                  <div className="flex flex-wrap gap-2 mt-1.5">
                                    {item.minOrderQuantity > 1 && (
                                      <Badge variant="outline" className="bg-blue-50 text-blue-600 border-blue-100 text-[9px] font-black uppercase tracking-tighter">
                                        Min Order: {item.minOrderQuantity}
                                      </Badge>
                                    )}
                                    {item.maxOrderQuantity && (
                                      <Badge variant="outline" className="bg-slate-50 text-slate-500 border-slate-200 text-[9px] font-black uppercase tracking-tighter">
                                        Limit: {item.maxOrderQuantity}
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                                <p className="font-black text-lg text-slate-900">${item.price.toFixed(2)}</p>
                              </div>

                              <div className="flex items-center justify-between mt-4">
                                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-full border border-slate-200/50">
                                  {Number(item.minOrderQuantity) !== Number(item.maxOrderQuantity) && (
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className="h-8 w-8 rounded-full hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed"
                                      onClick={() => updateQuantity(item.productId, -1)}
                                      disabled={item.quantity <= (item.minOrderQuantity || 1)}
                                    >
                                      <Minus className="h-3 w-3" />
                                    </Button>
                                  )}
                                  <span className="w-8 text-center font-black text-sm">{item.quantity}</span>
                                  {Number(item.minOrderQuantity) !== Number(item.maxOrderQuantity) && (
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className="h-8 w-8 rounded-full hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed"
                                      onClick={() => updateQuantity(item.productId, 1)}
                                      disabled={item.quantity >= (item.maxOrderQuantity || item.stockQuantity || 999)}
                                    >
                                      <Plus className="h-3 w-3" />
                                    </Button>
                                  )}
                                </div>

                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
                                  onClick={() => removeItem(item.productId)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))
                ) : (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="py-20 flex flex-col items-center justify-center text-center space-y-6 bg-white rounded-[2rem] border-2 border-dashed border-slate-200"
                  >
                    <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center">
                      <ShoppingBag className="h-10 w-10 text-slate-300" />
                    </div>
                    <div className="space-y-2">
                      <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Your bag is empty</h2>
                      <p className="text-slate-500 max-w-xs mx-auto">Looks like you haven't added anything to your bag yet. Explore our products and find something you love!</p>
                    </div>
                    <Button 
                      className="rounded-full px-8 font-black uppercase tracking-widest text-xs h-12 shadow-lg shadow-primary/20"
                      style={{ backgroundColor: primaryColor }}
                      onClick={() => router.push(`/store/${ownerId}/${slug}`)}
                    >
                      Start Shopping
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Trust Badges */}
              {cart.length > 0 && (
                <div className="grid grid-cols-3 gap-4 py-8">
                  {[
                    { icon: ShieldCheck, text: 'Secure Payments', color: 'text-emerald-500', bg: 'bg-emerald-50' },
                    { icon: Truck, text: 'Fast Delivery', color: 'text-blue-500', bg: 'bg-blue-50' },
                    { icon: Headphones, text: '24/7 Support', color: 'text-violet-500', bg: 'bg-violet-50' },
                  ].map((badge, i) => (
                    <div key={i} className="flex flex-col items-center text-center gap-2">
                      <div className={`w-12 h-12 ${badge.bg} rounded-2xl flex items-center justify-center`}>
                        <badge.icon className={`h-6 w-6 ${badge.color}`} />
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{badge.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Summary Sidebar */}
            <div className="lg:col-span-4 lg:sticky lg:top-28">
              <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden">
                <CardContent className="p-8 space-y-6">
                  <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Order Summary</h2>
                  
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-500 font-medium">Subtotal</span>
                      <span className="font-black text-slate-900">${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-500 font-medium">Shipping</span>
                      <span className="text-emerald-500 font-black uppercase tracking-widest text-[10px]">Calculated at next step</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-500 font-medium">
                        Estimated Taxes
                        {subtotal > 0 && estimatedTaxes > 0 && (
                          <span className="ml-1 text-[10px] font-medium opacity-60">
                            ({((estimatedTaxes / subtotal) * 100).toFixed(1)}%)
                          </span>
                        )}
                      </span>
                      <span className="font-black text-slate-900">${estimatedTaxes.toFixed(2)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-lg font-black text-slate-900 uppercase tracking-tight">Total</span>
                      <span className="text-2xl font-black text-slate-900">${total.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="space-y-3 pt-4">
                    <Button 
                      className="w-full h-20 rounded-2xl font-black uppercase tracking-[0.2em] text-sm shadow-2xl hover:scale-[1.02] transition-all active:scale-95 group relative overflow-hidden"
                      style={{ backgroundColor: primaryColor, boxShadow: `0 20px 40px -12px ${primaryColor}40` }}
                      disabled={cart.length === 0 || isCheckingOut}
                      onClick={handleCheckout}
                    >
                      {isCheckingOut ? (
                        <div className="flex items-center gap-3">
                          <Loader2 className="h-5 w-5 animate-spin" />
                          <span>Preparing Checkout...</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center leading-tight">
                          <span className="text-[10px] opacity-60">Proceed to</span>
                          <span className="text-base tracking-[0.25em]">Checkout</span>
                          <ArrowRight className="absolute right-6 h-5 w-5 group-hover:translate-x-2 transition-transform" />
                        </div>
                      )}
                    </Button>
                    <div className="flex items-center justify-center gap-2 text-slate-400">
                      <Lock className="h-3 w-3" />
                      <span className="text-[10px] font-bold uppercase tracking-widest">Encrypted SSL Checkout</span>
                    </div>
                  </div>

                  <div className="pt-6">
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 text-center">We Accept</p>
                      <div className="flex items-center justify-center gap-4 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
                        <img src="https://upload.wikimedia.org/wikipedia/commons/d/d6/Visa_2021.svg" alt="Visa" className="h-4 w-auto" />
                        <img src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg" alt="Mastercard" className="h-6 w-auto" />
                        <img src="https://upload.wikimedia.org/wikipedia/commons/b/b0/Apple_Pay_logo.svg" alt="Apple Pay" className="h-6 w-auto" />
                        <img src="https://upload.wikimedia.org/wikipedia/commons/c/c7/Google_Pay_Logo_%282020%29.svg" alt="Google Pay" className="h-6 w-auto" />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
