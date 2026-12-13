'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { db } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowLeft, Loader2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import StoreHeader from '@/app/store/components/StoreHeader';
import Link from 'next/link';
import { storeProductImages } from '@/app/store/components/store-product-images';

export default function CartPage() {
  const params = useParams();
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

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const estimatedTaxes = cart.reduce((sum, item) => sum + (item.price * item.quantity * (item.taxPercentage || 0) / 100), 0);
  const total = subtotal + estimatedTaxes;
  const primaryColor = pageConfig?.theme?.primaryColor || '#3B82F6';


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
    <div className="min-h-screen bg-background pb-20">
      <StoreHeader 
        ownerId={ownerId} 
        storeName={pageConfig?.name || 'Store'} 
        cartCount={itemCount}
        primaryColor={primaryColor}
        logoUrl={pageConfig?.logoUrl}
        showName={pageConfig?.showNameInHeader}
        showSearch={false}
        slug={slug}
      />

      <main className="mx-auto max-w-6xl px-4 pt-24 sm:px-6 sm:pt-28">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link href={`/store/${ownerId}/${slug}`} className="mb-2 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:underline">
              <ArrowLeft aria-hidden="true" className="size-4" /> Continue shopping
            </Link>
            <h1 className="font-serif text-4xl font-medium tracking-tight">Shopping bag</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </p>
        </header>
        {cart.length === 0 ? (
          <div className="rounded-xl border bg-card px-4 py-10 text-center">
            <ShoppingBag aria-hidden="true" className="mx-auto mb-3 size-7 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Your bag is empty</h2>
            <Link href={`/store/${ownerId}/${slug}`} className="mt-3 inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted">Browse products</Link>
          </div>
        ) : (
          <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6">
            <ul className="min-w-0 divide-y rounded-xl border bg-card">
              {cart.map(item => {
                const productName = item.productName || item.name || 'Product';
                const productLink = `/store/${ownerId}/${slug}/product/${item.originalProductId || item.productId || item.id}`;
                const image = storeProductImages(item.imageUrl)[0];
                const minimum = item.minOrderQuantity || 1;
                const maximum = item.maxOrderQuantity || item.stockQuantity || 999;
                return (
                  <li key={item.productId} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-3 p-3 sm:gap-4 sm:p-4">
                    <Link href={productLink} aria-label={productName} className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted sm:size-24">
                      <ShoppingBag aria-hidden="true" className="size-5 text-muted-foreground" />
                      {image && <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}
                    </Link>
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <Link href={productLink} className="min-w-0 break-words text-sm font-semibold hover:underline sm:text-base">{productName}</Link>
                        <span className="text-sm font-semibold tabular-nums">{'$' + (item.price * item.quantity).toFixed(2)}</span>
                      </div>
                      {(item.variantName || item.category) && <p className="break-words text-xs text-muted-foreground">{item.variantName || item.category}</p>}
                      {item.quantity > 1 && <p className="text-xs tabular-nums text-muted-foreground">{'$' + item.price.toFixed(2)} each</p>}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-lg border">
                          {minimum !== maximum && (
                            <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={'Decrease quantity of ' + productName} onClick={() => updateQuantity(item.productId, -1)} disabled={item.quantity <= minimum}>
                              <Minus className="size-4" />
                            </Button>
                          )}
                          <span className="min-w-8 px-1 text-center text-sm tabular-nums" aria-label="Quantity">{item.quantity}</span>
                          {minimum !== maximum && (
                            <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={'Increase quantity of ' + productName} onClick={() => updateQuantity(item.productId, 1)} disabled={item.quantity >= maximum}>
                              <Plus className="size-4" />
                            </Button>
                          )}
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="size-11 text-muted-foreground hover:text-destructive" aria-label={'Remove ' + productName} onClick={() => removeItem(item.productId)}>
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                      {(minimum > 1 || item.maxOrderQuantity) && <p className="text-xs text-muted-foreground">{minimum > 1 ? 'Minimum ' + minimum : ''}{minimum > 1 && item.maxOrderQuantity ? ' · ' : ''}{item.maxOrderQuantity ? 'Limit ' + item.maxOrderQuantity : ''}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
            <aside aria-labelledby="store-bag-summary" className="min-w-0 rounded-xl border bg-card p-4 sm:p-5 lg:sticky lg:top-24">
              <h2 id="store-bag-summary" className="text-lg font-semibold">Order summary</h2>
              <dl className="mt-4 space-y-2 text-sm tabular-nums">
                <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Subtotal</dt><dd>{'$' + subtotal.toFixed(2)}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Estimated tax</dt><dd>{'$' + estimatedTaxes.toFixed(2)}</dd></div>
                <div className="flex items-baseline justify-between gap-2 border-t pt-3 font-semibold"><dt>Estimated total</dt><dd className="text-lg">{'$' + total.toFixed(2)}</dd></div>
              </dl>
              <p className="mt-4 rounded-md bg-muted/60 p-3 text-sm text-muted-foreground">Online checkout is unavailable.</p>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
