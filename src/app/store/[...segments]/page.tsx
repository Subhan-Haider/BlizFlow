'use client';

import { storeProductImages } from '@/app/store/components/store-product-images';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { db } from '@/firebase';
import { collection, query, where, onSnapshot, getDocs, limit, doc, getDoc } from 'firebase/firestore';
import { ShoppingCart, Package, Search, ArrowRight, Star, ShoppingBag, MapPin, Phone, Mail, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { useUser } from '@/firebase/auth/use-user';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import StoreFooter from '@/app/store/components/StoreFooter';
import StoreHeader from '@/app/store/components/StoreHeader';
import CustomerLoginDialog from '@/app/store/components/CustomerLoginDialog';

// Services (Dynamic)
let productPageService: any = null;

const getProductPageService = async () => {
  if (!productPageService) {
    const mod = await import('@/services/productPageService');
    productPageService = mod.default;
  }
  return productPageService;
};

export default function UniversalStorePage() {
  const params = useParams();
  const segments = params.segments as string[];
  const identifier = segments[0]; // Could be ownerId or shopSlug
  const maybeSlug = segments[1]; // Could be productPage slug or 'product' keyword
  const maybeProductId = segments[segments.length - 1]; // Last part

  const router = useRouter();
  const { user } = useUser();

  const [pageConfig, setPageConfig] = useState<any>(null);
  const [resolvedOwnerId, setResolvedOwnerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<any[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<any[]>([]);
  const [productQuantities, setProductQuantities] = useState<Record<string, number>>({});

  const [isProductView, setIsProductView] = useState(false);
  const [productId, setProductId] = useState<string | null>(null);

  // Resolve Store, Page, and Product
  useEffect(() => {
    const resolveStore = async () => {
      try {
        const service = await getProductPageService();
        let ownerId = identifier;
        
        // Optimization: If identifier looks like a UID (contains caps, long, alphanumeric)
        // skip slug lookup to avoid permission errors on list queries
        const isUID = identifier.length >= 20 && /[A-Z]/.test(identifier) && /[0-9]/.test(identifier);
        
        if (!isUID) {
            // Resolve shopSlug -> userId
            const slugId = await service.getUserIdByShopSlug(identifier);
            if (slugId) {
                ownerId = slugId;
            } else {
                // If not found as slug, and not a UID, it might still be a UID from a different format
                // but we've improved getUserIdByShopSlug to catch permission errors safely.
            }
        }
        
        setResolvedOwnerId(ownerId);

        // Detect View Type
        // pattern: /store/shopName/product/prodId
        // or: /store/shopName/prodId (if prodId looks like an ID)
        if (segments.includes('product')) {
            const idx = segments.indexOf('product');
            if (segments[idx + 1]) {
                setIsProductView(true);
                setProductId(segments[idx + 1]);
            }
        } else if (segments.length === 2) {
            // Check if second segment is a page slug or a productId
            const page = await service.getPublishedPage(ownerId, segments[1]);
            if (page) {
                setPageConfig(page);
            } else {
                // assume it's a product ID
                setIsProductView(true);
                setProductId(segments[1]);
            }
        } else {
            // Find default page
            const q = query(collection(db, 'users', ownerId, 'productPages'), where('published', '==', true), limit(1));
            const snap = await getDocs(q);
            if (!snap.empty) setPageConfig({ id: snap.docs[0].id, ...snap.docs[0].data() });
        }

        setLoading(false);
      } catch (error) {
        console.error("Store resolution error:", error);
        setLoading(false);
      }
    };

    if (identifier) resolveStore();
  }, [segments, identifier, router]);

  // If it's a product view, we should ideally render the ProductDetail component
  // For now, I'll redirect to the established product page to ensure all features work
  useEffect(() => {
    if (isProductView && productId && resolvedOwnerId && pageConfig) {
        // We'll keep the clean URL but render the detail component
        // Or simply redirect for now to maintain stability
        // router.replace(`/store/${resolvedOwnerId}/${pageConfig.slug}/product/${productId}?pageId=${pageConfig.id}`);
    }
  }, [isProductView, productId, resolvedOwnerId, pageConfig]);

  // Load Products (Consolidated from working page.tsx)
  useEffect(() => {
    if (!resolvedOwnerId) return;
    
    const unsubscribes: (() => void)[] = [];
    const invRef = collection(db, 'users', resolvedOwnerId, 'inventory');
    const invQuery = query(invRef, where('visibleToCustomers', '==', true));
    const unsub = onSnapshot(invQuery, (snap) => {
        const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setProducts(data.filter((p: any) => p.visibleToCustomers !== false).map((p: any) => ({
          ...p,
          imageUrl: storeProductImages(p.imageUrl, p.imageUrls)[0],
        })));
        setProductsLoading(false);
    });
    unsubscribes.push(unsub);

    return () => unsubscribes.forEach(u => u());
  }, [resolvedOwnerId]);

  // Cart handling
  useEffect(() => {
    if (resolvedOwnerId) {
        const saved = localStorage.getItem(`cart_${resolvedOwnerId}`);
        if (saved) {
            try { setCart(JSON.parse(saved)); } catch(e) {}
        }
    }
  }, [resolvedOwnerId]);

  const addToCart = (product: any) => {
    const qty = productQuantities[product.id] || 1;
    const existing = cart.find(i => i.productId === product.id);
    let newCart;
    if (existing) {
        newCart = cart.map(i => i.productId === product.id ? { ...i, quantity: i.quantity + qty, total: (i.quantity + qty) * i.price } : i);
    } else {
        newCart = [...cart, { productId: product.id, productName: product.name, price: product.price, quantity: qty, total: qty * product.price, imageUrl: product.imageUrl }];
    }
    setCart(newCart);
    localStorage.setItem(`cart_${resolvedOwnerId}`, JSON.stringify(newCart));
    toast.success(`${product.name} added to cart`);
  };

  const updateQuantity = (productId: string, quantity: number) => {
    setProductQuantities({ ...productQuantities, [productId]: Math.max(1, Math.min(quantity, 999)) });
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading Store...</div>;
  
  if (!pageConfig && !isProductView) {
    return (
        <div className="min-h-screen flex items-center justify-center p-10 text-center">
            <div>
                <h1 className="text-4xl font-black mb-4">Store Temporarily Offline</h1>
                <p className="text-muted-foreground mb-8">This store hasn't published any pages yet, or the link is incorrect.</p>
                <Button onClick={() => router.push('/')}>Back to Marketplace</Button>
            </div>
        </div>
    );
  }
  
  if (isProductView) {
      // In a real implementation, we'd import and render the ProductDetailPage component here
      // To keep it simple and working, we can use the existing detail page logic
      return (
        <div className="p-10 text-center">
            <h1 className="text-2xl font-bold mb-4">Entering Product Detail</h1>
            <p className="text-muted-foreground">Redirecting to verified product page...</p>
            <script dangerouslySetInnerHTML={{ __html: `window.location.href = "/store/${resolvedOwnerId}/${pageConfig?.slug || identifier}/product/${productId}?pageId=${pageConfig?.id || ''}"` }} />
        </div>
      );
  }

  const primaryColor = pageConfig.theme?.primaryColor || '#3B82F6';

  return (
    <div className="min-h-screen font-sans" style={{ backgroundColor: pageConfig.theme?.backgroundColor || '#F8FAFC' }}>
      <StoreHeader
        ownerId={resolvedOwnerId!}
        storeName={pageConfig.name}
        cartCount={cart.reduce((s, i) => s + i.quantity, 0)}
        primaryColor={primaryColor}
        searchTerm={searchQuery}
        onSearchChange={setSearchQuery}
        showSearch={pageConfig.enableSearch}
        logoUrl={pageConfig.logoUrl}
        slug={pageConfig.slug}
      />

      <section className="mx-auto max-w-7xl px-4 pb-8 pt-32 sm:px-6">
        <div className="rounded-2xl border bg-card p-6 sm:p-10">
          <h1 className="break-words font-serif text-4xl font-medium tracking-tight sm:text-6xl">{pageConfig.name}</h1>
          {pageConfig.description && <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">{pageConfig.description}</p>}
        </div>
      </section>

      <section id="collection" className="mx-auto max-w-7xl scroll-mt-28 px-4 pb-16 sm:px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.filter(p => !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase())).map(product => (
                <Card key={product.id} className="flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-none">
                    <div className="aspect-[4/5] bg-muted relative overflow-hidden group">
                        <div className="grid h-full w-full place-items-center"><Package aria-hidden="true" className="size-6 text-muted-foreground" /></div>
                        {product.imageUrl && <img src={product.imageUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}
                        <div className="absolute top-4 left-4">
                            <Badge className="bg-background/80 backdrop-blur-md text-foreground border-none font-bold uppercase tracking-widest text-[10px]">{product.category || 'Featured'}</Badge>
                        </div>
                    </div>
                    <CardContent className="flex flex-1 flex-col p-4">
                        <h3 className="mb-2 text-base font-semibold">{product.name}</h3>
                        <p className="text-muted-foreground text-sm line-clamp-2 mb-6">{product.description}</p>
                        <div className="mt-auto pt-6 border-t border-border/50 flex items-center justify-between">
                            <span className="text-lg font-semibold tabular-nums">${product.price?.toFixed(2)}</span>
                            <Button onClick={() => addToCart(product)} style={{ backgroundColor: primaryColor }} className="rounded-xl font-bold">Add to Cart</Button>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
      </section>

      {/* Cart FAB */}
      <AnimatePresence>
        {cart.length > 0 && (
          <motion.div initial={{ y: 100 }} animate={{ y: 0 }} className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
             <p className="rounded-xl border bg-card px-4 py-3 text-sm font-medium shadow-md">Online checkout is unavailable.</p>
          </motion.div>
        )}
      </AnimatePresence>
      <StoreFooter store={pageConfig} onBrowse={category => {
        setSearchQuery(category);
        document.getElementById('collection')?.scrollIntoView({ block: 'start' });
      }} />
    </div>
  );
}
