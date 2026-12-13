'use client';

import { storeProductImages } from '@/app/store/components/store-product-images';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { db } from '@/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import {
  ShoppingCart, Package, Search, Filter, ArrowRight, Star,
  ShoppingBag, MapPin, Phone, Mail, Minus, Plus,
  Truck, ShieldCheck, Headphones, Zap, Award,
  Instagram, Twitter, Facebook, ExternalLink,
  ChevronLeft, ChevronRight, CheckCircle2
} from 'lucide-react';
import { toast } from 'sonner';
import { useUser } from '@/firebase/auth/use-user';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import StoreFooter from '@/app/store/components/StoreFooter';
import StoreHeader from '@/app/store/components/StoreHeader';
import CustomerLoginDialog from '@/app/store/components/CustomerLoginDialog';

// Lazy import for services to avoid webpack issues
let productPageService: any = null;
let paymentMethodService: any = null;

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 100
    }
  }
};

const getProductPageService = async () => {
  if (!productPageService) {
    try {
      const productPageModule = await import('@/services/productPageService');
      productPageService = productPageModule.default;
    } catch (error) {
      console.error('Failed to load productPageService:', error);
      productPageService = {
        getPublishedPage: async () => null,
      };
    }
  }
  return productPageService;
};

const getPaymentMethodService = async () => {
  if (!paymentMethodService) {
    try {
      const paymentMethodModule = await import('@/services/paymentMethodService');
      paymentMethodService = paymentMethodModule.default;
    } catch (error) {
      console.error('Failed to load paymentMethodService:', error);
      paymentMethodService = {
        getPaymentMethods: async () => [],
      };
    }
  }
  return paymentMethodService;
};

export default function PublicProductPage() {
  const params = useParams();
  const ownerId = params.ownerId as string;
  const slug = params.slug as string;
  const { user } = useUser();
  const router = useRouter();

  const [pageConfig, setPageConfig] = useState<any>(null);
  const [resolvedOwnerId, setResolvedOwnerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<any[]>([]);
  const [productQuantities, setProductQuantities] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<any[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterJoined, setNewsletterJoined] = useState(false);
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [hasLoadedCart, setHasLoadedCart] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  useEffect(() => {
    const loadPage = async () => {
      if (!ownerId || !slug) return;
      setLoading(true);
      try {
        const service = await getProductPageService();
        const config = await service.getPublishedPage(ownerId, slug);
        if (!config) {
          toast.error('Product page not found');
          router.push('/');
          return;
        }
        setPageConfig(config);
        setResolvedOwnerId(config.ownerId);

        // Track visit if enabled
        if (config.trackVisits !== false) {
          service.trackVisit(config.ownerId, config.id, config.name, config.notifyOnVisit === true);
        }

        // Tracking and base config are now set
        setLoading(false);
      } catch (error) {
        console.error('Error loading product page:', error);
        toast.error('Failed to load product page');
      } finally {
        setLoading(false);
      }
    };
    loadPage();
  }, [ownerId, slug, router]);

  // loadProducts is now handled by the resolvedOwnerId useEffect below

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
        id: item.id,
      }));

      const result = await couponService.validateCoupon(ownerId, couponCode.toUpperCase(), subtotal, cartItems);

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

  // Load cart from localStorage
  useEffect(() => {
    if (!ownerId) return;
    const savedCart = localStorage.getItem(`cart_${ownerId}`);
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        console.error('Failed to parse cart');
      }
    }
    setHasLoadedCart(true);
  }, [ownerId]);

  // Save cart to localStorage
  useEffect(() => {
    if (ownerId && hasLoadedCart) {
      localStorage.setItem(`cart_${ownerId}`, JSON.stringify(cart));
    }
  }, [cart, ownerId, hasLoadedCart]);

  // Get products with direct Firestore query
  // Comprehensive product loading from multiple possible sources
  useEffect(() => {
    const idsToScan = [...new Set([ownerId, resolvedOwnerId].filter(Boolean))];
    if (idsToScan.length === 0) return;

    const unsubscribes: (() => void)[] = [];

    idsToScan.forEach(id => {
      if (!id) return;

      // 1. Inventory Sub-collection (Primary)
      const invRef = collection(db, 'users', id, 'inventory');
      const invQuery = query(invRef, where('visibleToCustomers', '==', true));
      const unsubscribeInv = onSnapshot(invQuery, (snapshot) => {
        const data = snapshot.docs.map(doc => {
          const d = doc.data();
          return {
            id: doc.id,
            source: `inv_${id}`,
            ...d,
            price: parseFloat(d.price || '0'),
            quantity: parseInt(d.quantity || '0'),
            minOrderQuantity: d.minOrderQuantity ? parseInt(d.minOrderQuantity) : 1,
            maxOrderQuantity: d.maxOrderQuantity ? parseInt(d.maxOrderQuantity) : null
          };
        });
        updateMergedProducts(data, `inv_${id}`);
      }, (err) => console.error(`Error loading inventory for ${id}:`, err));
      unsubscribes.push(unsubscribeInv);

      // 2. Legacy Products Sub-collection
      const legacyRef = collection(db, 'users', id, 'products');
      const legacyQuery = query(legacyRef, where('visibleToCustomers', '==', true));
      const unsubscribeLegacy = onSnapshot(legacyQuery, (snapshot) => {
        const data = snapshot.docs.map(doc => {
          const d = doc.data();
          return {
            id: doc.id,
            source: `legacy_${id}`,
            ...d,
            price: parseFloat(d.price || '0'),
            quantity: parseInt(d.quantity || '0'),
            minOrderQuantity: d.minOrderQuantity ? parseInt(d.minOrderQuantity) : 1,
            maxOrderQuantity: d.maxOrderQuantity ? parseInt(d.maxOrderQuantity) : null
          };
        });
        updateMergedProducts(data, `legacy_${id}`);
      }, (err) => console.error(`Error loading legacy for ${id}:`, err));
      unsubscribes.push(unsubscribeLegacy);

      // 3. POS Products (Top-level collection)
      const posQuery = query(collection(db, 'posProducts'), where('userId', '==', id), where('enabled', '==', true));
      const unsubscribePOS = onSnapshot(posQuery, (snapshot) => {
        const data = snapshot.docs.map(doc => {
          const d = doc.data();
          return {
            id: doc.id,
            source: `pos_${id}`,
            ...d,
            price: parseFloat(d.price || '0'),
            stock: parseInt(d.stock || '0'),
            quantity: parseInt(d.stock || '0'), // normalization
            minOrderQuantity: d.minOrderQuantity ? parseInt(d.minOrderQuantity) : 1,
            maxOrderQuantity: d.maxOrderQuantity ? parseInt(d.maxOrderQuantity) : null,
            imageUrl: d.image || d.imageUrl || '',
            visibleToCustomers: true // POS products are usually public if enabled
          };
        });
        updateMergedProducts(data, `pos_${id}`);
      }, (err) => console.error(`Error loading POS products for ${id}:`, err));
      unsubscribes.push(unsubscribePOS);
    });

    const updateMergedProducts = (newData: any[], sourceKey: string) => {
      setProducts(prev => {
        const others = prev.filter((p: any) => p.source !== sourceKey);
        const merged = [...others, ...newData.map(item => {
          const images = storeProductImages(item.imageUrl, item.imageUrls);
          return { ...item, imageUrl: images[0], imageUrls: images };
        })];

        // Deduplicate by ID and filter visibility
        const unique = Array.from(new Map(merged.map(item => [item.id, item])).values());

        return unique
          .filter((p: any) => p.visibleToCustomers !== false)
          .sort((a: any, b: any) => {
            const dateA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : new Date(a.createdAt || 0).getTime();
            const dateB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : new Date(b.createdAt || 0).getTime();
            return dateB - dateA;
          });
      });
      setProductsLoading(false);
    };

    return () => unsubscribes.forEach(unsub => unsub());
  }, [ownerId, resolvedOwnerId]);

  const filteredProducts = products?.filter((p: any) => {
    if (!searchQuery) return true;
    const query = searchQuery.trim().toLowerCase();
    return (
      p.name?.toLowerCase().includes(query) ||
      p.category?.toLowerCase().includes(query) ||
      p.description?.toLowerCase().includes(query)
    );
  }) || [];

  const addToCart = (product: any, requestedQuantity?: number) => {
    const minQty = product.minOrderQuantity || 1;
    const quantity = requestedQuantity !== undefined ? requestedQuantity : (productQuantities[product.id] || minQty);

    // First figure out the theoretical max limit allowed taking inventory stock into account
    let maxQuantity = product.quantity || 0;
    if (product.maxOrderQuantity && product.maxOrderQuantity < maxQuantity) {
      maxQuantity = product.maxOrderQuantity;
    }

    if (quantity > maxQuantity) {
      toast.error(`Only ${maxQuantity} items allowed for purchase`);
      return;
    }

    if (quantity <= 0 || quantity < minQty) {
      toast.error(`Minimum order quantity is ${minQty}`);
      return;
    }

    const existingItem = cart.find(item => item.productId === product.id);
    let newCart;
    if (existingItem) {
      const newTotalQuantity = existingItem.quantity + quantity;
      if (newTotalQuantity > maxQuantity) {
        toast.error(`You cannot add more than ${maxQuantity} of this item to your cart.`);
        return;
      }

      newCart = cart.map(item =>
        item.productId === product.id
          ? {
            ...item,
            quantity: newTotalQuantity,
            total: newTotalQuantity * item.price,
            minOrderQuantity: product.minOrderQuantity || 1,
            maxOrderQuantity: product.maxOrderQuantity || null,
            stockQuantity: product.quantity || 0,
            taxPercentage: product.taxPercentage || pageConfig?.taxPercentage || 0
          }
          : item
      );
    } else {
      newCart = [...cart, {
        productId: product.id,
        productName: product.name,
        price: product.price,
        quantity: quantity,
        total: quantity * product.price,
        imageUrl: product.imageUrl || null,
        minOrderQuantity: product.minOrderQuantity || 1,
        maxOrderQuantity: product.maxOrderQuantity || null,
        stockQuantity: product.quantity || 0,
        taxPercentage: product.taxPercentage || pageConfig?.taxPercentage || 0,
        originalProductId: product.id,
        source: product.source || null
      }];
    }
    setCart(newCart);
    localStorage.setItem(`cart_${ownerId}`, JSON.stringify(newCart));
    toast.success(`${quantity}x ${product.name} added to cart`);
    setProductQuantities({ ...productQuantities, [product.id]: minQty });
  };

  const updateQuantity = (product: any, quantity: number) => {
    const minQty = product.minOrderQuantity || 1;
    let maxQuantity = product.quantity || 999;
    if (product.maxOrderQuantity && product.maxOrderQuantity < maxQuantity) {
      maxQuantity = product.maxOrderQuantity;
    }
    setProductQuantities({ ...productQuantities, [product.id]: Math.max(minQty, Math.min(quantity, maxQuantity)) });
  };

  const handleSubscribe = async () => {
    if (isSubscribing || newsletterJoined || !pageConfig?.id || !resolvedOwnerId) return;
    const email = newsletterEmail.trim();
    if (!email || !email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }

    setIsSubscribing(true);
    try {
      await addDoc(collection(db, 'newsletter_subscriptions'), {
        email,
        ownerId: resolvedOwnerId,
        pageId: pageConfig.id,
        storeSlug: slug,
        storeName: pageConfig?.name || 'Unknown Store',
        subscribedAt: serverTimestamp(),
      });
      setNewsletterJoined(true);
      setNewsletterEmail('');
    } catch (error) {
      console.error('Newsletter subscription error:', error);
      toast.error('Could not subscribe. Please try again.');
    } finally {
      setIsSubscribing(false);
    }
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.total, 0);

  if (loading || !pageConfig) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-muted-foreground font-medium">Loading Store...</p>
        </motion.div>
      </div>
    );
  }

  const theme = pageConfig.theme || {};
  const primaryColor = theme.primaryColor || '#065846';
  const textColor = theme.textColor || '#0F172A';
  const cardStyle = theme.cardStyle || 'modern';

  const cardStyles = {
    minimal: "group overflow-hidden rounded-xl border-none bg-transparent hover:bg-muted/10 transition-all duration-300 h-full flex flex-col relative",
    modern: "group relative flex h-full flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-foreground/30",
    classic: "group overflow-hidden rounded-lg border border-border bg-white shadow-sm hover:shadow-md transition-all duration-300 h-full flex flex-col relative",
  };

  const heroProduct = pageConfig.showImages
    ? products.find(p => p.featured && (p.imageUrl || p.imageUrls?.[0])) ?? products.find(p => p.imageUrl || p.imageUrls?.[0])
    : undefined;
  const scrollToCollection = () => document.getElementById('collection')?.scrollIntoView({ block: 'start' });

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="min-h-screen font-sans" style={{ backgroundColor: theme.backgroundColor || '#faf9f6' }}>
      <StoreHeader
        ownerId={ownerId}
        storeName={pageConfig?.name || 'Store'}
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
        primaryColor={primaryColor}
        searchTerm={searchQuery}
        onSearchChange={setSearchQuery}
        showSearch={false}
        logoUrl={pageConfig?.logoUrl}
        showName={pageConfig?.showNameInHeader}
        slug={slug}
      />

      <section className="mx-auto max-w-7xl px-4 pb-8 pt-24 sm:px-6 sm:pb-12 sm:pt-28">
        <div className={cn("grid items-center gap-8 rounded-2xl border border-border/70 bg-card p-6 sm:p-10", heroProduct && "lg:grid-cols-[1.1fr_0.9fr]")}>
          <div className="min-w-0">
            <h1 className="max-w-3xl break-words font-serif text-4xl font-medium leading-[1.04] tracking-tight sm:text-6xl">
              {pageConfig.name || 'Store'}
            </h1>
            {pageConfig.description && (
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">{pageConfig.description}</p>
            )}
            {pageConfig.enableSearch ? (
              <form className="mt-6 flex max-w-lg flex-wrap gap-2" onSubmit={event => { event.preventDefault(); scrollToCollection(); }}>
                <div className="relative min-w-32 flex-1">
                  <Search aria-hidden="true" className="absolute left-3 top-3.5 size-4 text-muted-foreground" />
                  <Input aria-label="Search the collection" placeholder="Search the collection" className="h-11 pl-9" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} />
                </div>
                <Button type="submit" className="h-11" style={{ backgroundColor: primaryColor, color: '#fff' }}>Browse collection</Button>
              </form>
            ) : (
              <Button type="button" className="mt-6 h-11" onClick={scrollToCollection} style={{ backgroundColor: primaryColor, color: '#fff' }}>Browse collection</Button>
            )}
          </div>
          {heroProduct && (
            <a className="group block overflow-hidden rounded-xl border bg-muted/40 focus-visible:outline focus-visible:outline-2" href={`/store/${ownerId}/${slug}/product/${heroProduct.id}?pageId=${pageConfig.id}`}>
              <div className="relative grid aspect-[4/3] place-items-center overflow-hidden">
                <Package aria-hidden="true" className="size-7 text-muted-foreground" />
                <img src={heroProduct.imageUrl || heroProduct.imageUrls?.[0]} alt="" className="absolute inset-0 h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />
              </div>
              <p className="border-t bg-card px-4 py-3 text-sm font-medium group-hover:underline">{heroProduct.name}</p>
            </a>
          )}
        </div>
      </section>

      {/* Promotional Banners */}
      {pageConfig.banners && pageConfig.banners.length > 0 && (
        <section className="w-full px-4 pb-10 sm:pb-16 pt-0">
          <div className={cn(
            "flex flex-col gap-4 sm:gap-5",
            pageConfig.banners.length === 2 && "sm:flex-row"
          )}>
            {pageConfig.banners.map((banner: any, i: number) => {
              const url = typeof banner === 'string' ? banner : banner.url;
              const title = typeof banner === 'object' ? banner.title : '';
              const subtitle = typeof banner === 'object' ? banner.subtitle : '';
              const buttonText = typeof banner === 'object' ? banner.buttonText : '';
              const buttonLink = typeof banner === 'object' ? banner.buttonLink : '';

              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.98 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.15, duration: 0.5 }}
                  className={cn(
                    "relative overflow-hidden rounded-2xl sm:rounded-3xl shadow-2xl group",
                    pageConfig.banners.length === 1
                      ? "w-full h-[250px] sm:h-[400px] md:h-[550px]"
                      : "w-full sm:flex-1 h-[220px] sm:h-[350px] md:h-[450px]"
                  )}
                >
                  <img
                    src={url}
                    alt={title || `Promotional Banner ${i + 1}`}
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-[1.05]"
                  />
                  {/* Premium Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent flex flex-col justify-end p-6 sm:p-12" />

                  {/* Content Overlay */}
                  <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-12">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                      <div className="max-w-2xl">
                        {title && (
                          <motion.h2
                            initial={{ opacity: 0, y: 15 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            className="text-2xl sm:text-5xl md:text-6xl font-[900] text-white mb-2 tracking-tighter leading-tight uppercase drop-shadow-2xl"
                          >
                            {title}
                          </motion.h2>
                        )}
                        {subtitle && (
                          <motion.p
                            initial={{ opacity: 0, y: 10 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="text-xs sm:text-base md:text-lg text-white/90 font-bold mb-4 sm:mb-0 max-w-2xl line-clamp-2 uppercase tracking-widest"
                          >
                            {subtitle}
                          </motion.p>
                        )}
                      </div>

                      {buttonText && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.9 }}
                          whileInView={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.2 }}
                        >
                          <Button
                            className="bg-white text-black hover:bg-slate-100 rounded-full px-8 sm:px-12 h-12 sm:h-16 font-black text-sm uppercase tracking-widest shadow-2xl hover:scale-105 transition-all group/btn"
                            onClick={() => buttonLink && window.open(buttonLink, '_blank')}
                          >
                            {buttonText}
                            <ArrowRight className="ml-3 h-5 w-5 transition-transform group-hover/btn:translate-x-1" />
                          </Button>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
      )}

      {/* Visual Categories Gallery */}
      {pageConfig.categoriesList && pageConfig.categoriesList.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-7 sm:px-6">
          <div className="mb-3">
            <div>
              <h2 className="font-serif text-2xl font-medium tracking-tight">Categories</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {pageConfig.categoriesList.map((cat: string, catIdx: number) => {
              // Priority 1: Check if there's a pinned product for this category
              const pinnedProductIds = pageConfig.categoryFeaturedProducts?.[cat] || [];
              const pinnedProduct = pinnedProductIds.length > 0
                ? products?.find((p: any) => p.id === pinnedProductIds[0])
                : null;

              // Priority 2: Fallback to the first product found in this category
              const catProduct = pinnedProduct || products?.find((p: any) =>
                p.category?.toLowerCase() === cat.toLowerCase() && (p.imageUrl || (p.imageUrls && p.imageUrls.length > 0))
              );

              const productImg = catProduct?.imageUrl || (catProduct?.imageUrls && catProduct.imageUrls[0]);

              // Priority 3: Use explicitly uploaded category image or default placeholder
              const imgUrl = pageConfig.categoryImages?.[cat] || productImg;
              const catCount = products?.filter((p: any) => p.category?.toLowerCase() === cat.toLowerCase()).length || 0;

              return (
                <button type="button" key={cat} onClick={() => { setSearchQuery(cat); scrollToCollection(); }}
                  className="group flex min-w-0 items-center gap-2 rounded-lg border bg-card p-2 text-left hover:border-foreground/30 sm:gap-3">
                  <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded bg-muted sm:size-12">
                    <Package aria-hidden="true" className="size-4 text-muted-foreground" />
                    {imgUrl && <img src={imgUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block break-words text-sm font-medium">{cat}</span>
                    <span className="text-xs text-muted-foreground">{catCount} {catCount === 1 ? 'product' : 'products'}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Collection Grid */}
      <section id="collection" className="mx-auto max-w-7xl scroll-mt-28 px-4 pb-12 pt-4 sm:px-6 sm:pb-16">
        <div className="mb-5 flex flex-wrap items-baseline gap-3 border-b pb-3">
          <h2 className="font-serif text-3xl font-medium tracking-tight sm:text-4xl">Collection</h2>
          <span className="ml-auto text-sm text-muted-foreground">{filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}</span>
          {searchQuery.trim() && <Button type="button" variant="outline" size="sm" onClick={() => setSearchQuery('')}>Clear filter</Button>}
        </div>
        {productsLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-64 sm:h-96 rounded-2xl bg-muted animate-pulse border border-border" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-24 text-center"
          >
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-muted mb-6">
              <Package className="h-10 w-10 text-muted-foreground" />
            </div>
            <h2 className="text-2xl font-bold mb-2">No products found</h2>
            <p className="text-muted-foreground">Try adjusting your search or check back later.</p>
          </motion.div>
        ) : pageConfig.layout === 'carousel' ? (
          <div className="relative group">
            <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-8 pb-8 no-scrollbar scroll-smooth">
              {filteredProducts.map((product: any) => (
                <motion.div
                  key={product.id}
                  variants={itemVariants}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  className="min-w-[260px] sm:min-w-[320px] lg:min-w-[380px] snap-center cursor-pointer"
                  onClick={() => router.push(`/store/${ownerId}/${slug}/product/${product.id}?pageId=${pageConfig.id}`)}
                >
                  <Card className={cn("h-full", cardStyles[cardStyle as keyof typeof cardStyles] || cardStyles.modern)}>
                    {pageConfig.showImages && (
                      <div className="relative aspect-square overflow-hidden bg-muted/50">
                        {product.imageUrl || (product.imageUrls && product.imageUrls.length > 0) ? (
                          <img
                            src={product.imageUrl || product.imageUrls[0]}
                            alt={product.name}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="w-full h-full bg-muted flex items-center justify-center">
                            <Package className="h-12 w-12 text-muted-foreground/30" />
                          </div>
                        )}

                        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-2 sm:p-3">
                          <div className="flex justify-between items-start">
                            <div className="flex flex-col gap-2">
                              <span className="bg-background/80 backdrop-blur-md text-[10px] font-bold px-3 py-1.5 rounded-full border border-white/20 shadow-xl uppercase tracking-widest text-foreground/80">
                                {product.category || 'Product'}
                              </span>
                              {(product.quantity || 0) <= 0 ? (
                                <span className="bg-red-500/90 backdrop-blur-md text-white text-[10px] font-extrabold px-3 py-1.5 rounded-full shadow-lg uppercase tracking-widest">
                                  Sold Out
                                </span>
                              ) : (product.quantity || 0) < 5 && (
                                <span className="bg-orange-500/90 backdrop-blur-md text-white text-[10px] font-extrabold px-3 py-1.5 rounded-full shadow-lg uppercase tracking-widest animate-pulse">
                                  Limited: {product.quantity}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    <CardContent className="p-4 sm:p-6 flex-1 flex flex-col">
                      <div className="mb-3 sm:mb-4 flex-1">
                        <div className="flex justify-between items-start mb-1 sm:mb-2">
                          <h3 className="font-bold text-sm sm:text-lg leading-tight group-hover:text-primary transition-colors duration-300 line-clamp-2">
                            <a href={`/store/${ownerId}/${slug}/product/${product.id}?pageId=${pageConfig.id}`} onClick={event => event.stopPropagation()} className="hover:underline">
                              {product.name}
                            </a>
                          </h3>
                        </div>
                        {pageConfig.showDescriptions && product.description && (
                          <p className="text-muted-foreground text-xs sm:text-sm line-clamp-2 leading-relaxed hidden sm:block">
                            {product.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-auto pt-3 sm:pt-4 border-t border-border/50" onClick={(e) => e.stopPropagation()}>
                        <div className="flex flex-col">
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-black text-lg sm:text-2xl" style={{ color: textColor }}>
                              {product.variants && product.variants.length > 0 ? 'From ' : ''}${product.price?.toFixed(2)}
                            </span>
                          </div>
                          {pageConfig.showPrices && (product.quantity || 0) > 0 && (
                            <span className="text-[10px] font-bold text-green-500 uppercase tracking-tighter">
                              {product.variants && product.variants.length > 0 ? `${product.variants.length} Models` : 'In Stock'}
                            </span>
                          )}
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-10 w-10 sm:h-12 sm:w-12 rounded-full hover:bg-slate-100"
                          onClick={() => {
                            if (product.variants && product.variants.length > 0) {
                              router.push(`/store/${ownerId}/${slug}/product/${product.id}?pageId=${pageConfig.id}`);
                            } else {
                              addToCart(product);
                            }
                          }}
                          disabled={(product.quantity || 0) <= 0}
                        >
                          {product.variants && product.variants.length > 0 ? (
                            <ArrowRight className="h-5 w-5 sm:h-6 sm:w-6" />
                          ) : (
                            <Plus className="h-5 w-5 sm:h-6 sm:w-6" />
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
            <div className="absolute top-1/2 -left-4 -right-4 flex justify-between pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
              {/* Could add nav buttons here, but let's stick to native scroll for mobile-first */}
            </div>
          </div>
        ) : (
          <div
            className={cn(
              "grid gap-4 sm:gap-8",
              (pageConfig.layout === 'grid' || !pageConfig.layout) && "grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
              pageConfig.layout === 'list' && "grid-cols-1 max-w-4xl mx-auto",
              pageConfig.layout === 'bento' && "grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
              pageConfig.layout === 'showcase' && "grid-cols-1 max-w-5xl mx-auto"
            )}
          >
            {filteredProducts
              .map((product: any, idx: number) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.1, 0.5) }}
                  viewport={{ once: true, margin: "50px" }}
                  className={cn(
                    "cursor-pointer",
                    pageConfig.layout === 'bento' && idx % 5 === 0 && "sm:col-span-2 sm:row-span-2"
                  )}
                  onClick={() => router.push(`/store/${ownerId}/${slug}/product/${product.id}?pageId=${pageConfig.id}`)}
                >
                  <Card className={cn(
                    "h-full",
                    cardStyles[cardStyle as keyof typeof cardStyles] || cardStyles.modern,
                    pageConfig.layout === 'list' && "flex flex-col sm:flex-row",
                    pageConfig.layout === 'showcase' && "flex flex-col md:flex-row shadow-2xl hover:shadow-primary/10 border-border/40",
                    pageConfig.layout === 'bento' && idx % 5 === 0 && "min-h-[350px] lg:min-h-[450px]"
                  )}>
                    {pageConfig.showImages && (
                      <div className={cn(
                        "relative aspect-square overflow-hidden bg-muted/50",
                        pageConfig.layout === 'list' && "sm:aspect-square sm:w-48 md:w-64",
                        pageConfig.layout === 'showcase' && "md:aspect-square md:w-2/5 shrink-0"
                      )}>
                        {product.imageUrl || (product.imageUrls && product.imageUrls.length > 0) ? (
                          <img
                            src={product.imageUrl || product.imageUrls[0]}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                          />
                        ) : (
                          <div className="w-full h-full bg-muted flex items-center justify-center">
                            <Package className="h-12 w-12 text-muted-foreground/30" />
                          </div>
                        )}

                        {/* Status Badges Overlay */}
                        <div className="absolute inset-0 p-4 flex flex-col justify-between pointer-events-none">
                          <div className="flex justify-between items-start">
                            <div className="flex flex-col gap-2">
                              <span className="rounded-md bg-background/95 px-2 py-1 text-[10px] font-medium text-foreground">
                                {product.category || 'Curated'}
                              </span>
                              {product.minOrderQuantity > 1 && (
                                <span className="bg-blue-500 text-white text-[9px] font-black px-3 py-1.5 rounded-xl shadow-lg shadow-blue-500/20 uppercase tracking-[0.2em] flex items-center gap-1.5">
                                  Min Order: {product.minOrderQuantity}
                                </span>
                              )}
                              {product.maxOrderQuantity && (
                                <span className="bg-slate-700 text-white text-[9px] font-black px-3 py-1.5 rounded-xl shadow-lg shadow-slate-700/20 uppercase tracking-[0.2em] flex items-center gap-1.5">
                                  Limit: {product.maxOrderQuantity}
                                </span>
                              )}
                              {(product.quantity || 0) <= 0 ? (
                                <span className="bg-red-500 text-white text-[9px] font-black px-3 py-1.5 rounded-xl shadow-lg shadow-red-500/20 uppercase tracking-[0.2em]">
                                  Sold Out
                                </span>
                              ) : (product.quantity || 0) < 5 && (
                                <span className="bg-amber-500 text-white text-[9px] font-black px-3 py-1.5 rounded-xl shadow-lg shadow-amber-500/20 uppercase tracking-[0.2em] animate-pulse">
                                  Low Stock
                                </span>
                              )}
                            </div>
                          </div>
                          {/* Variants badge - bottom right */}
                          {product.variants && product.variants.length > 0 && (
                            <div className="flex justify-end items-end">
                              <span className="bg-slate-900/80 backdrop-blur-md text-white text-[9px] font-black px-3 py-1.5 rounded-xl shadow-xl uppercase tracking-[0.2em] flex items-center gap-1.5 border border-white/10">
                                <Filter className="h-2.5 w-2.5 text-primary" style={{ color: primaryColor }} /> {product.variants.length} {product.variants.length === 1 ? 'Option' : 'Options'}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <CardContent className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
                      <div className="mb-4 flex-1">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className={cn(
                            "font-semibold leading-snug tracking-tight group-hover:text-primary",
                            pageConfig.layout === 'showcase' ? "text-2xl lg:text-4xl mb-4" : "text-sm sm:text-lg"
                          )}>
                            {product.name}
                          </h3>
                        </div>
                        {pageConfig.showDescriptions && product.description && (
                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{product.description}</p>
                        )}
                      </div>

                      {/* Premium Action Bar */}
                      <div className="mt-auto space-y-3 border-t pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                          <div className="flex flex-col">
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-base font-semibold tabular-nums sm:text-lg">
                                {product.variants && product.variants.length > 0 ? 'From ' : ''}${product.price?.toFixed(2)}
                              </span>
                            </div>
                          </div>

                          {!product.variants || product.variants.length === 0 ? (
                            <div className="flex items-center rounded-md border bg-muted/40">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-md disabled:opacity-40"
                                onClick={(e) => { e.stopPropagation(); updateQuantity(product, (productQuantities[product.id] || product.minOrderQuantity || 1) - 1); }}
                                disabled={(productQuantities[product.id] || product.minOrderQuantity || 1) <= (product.minOrderQuantity || 1)}
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </Button>
                              <span className="w-7 text-center text-sm font-medium tabular-nums">
                                {productQuantities[product.id] || product.minOrderQuantity || 1}
                              </span>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-md disabled:opacity-40"
                                onClick={(e) => { e.stopPropagation(); updateQuantity(product, (productQuantities[product.id] || product.minOrderQuantity || 1) + 1); }}
                                disabled={(productQuantities[product.id] || product.minOrderQuantity || 1) >= (product.maxOrderQuantity || product.quantity || 999)}
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex flex-col items-end">
                              <span className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-black mb-1">Models</span>
                              <Badge className="bg-slate-100 text-slate-900 border-none px-3 py-1 font-black text-[10px] rounded-lg tracking-widest">
                                SELECT MODEL
                              </Badge>
                            </div>
                          )}
                        </div>

                        <Button
                          className="h-auto min-h-11 w-full whitespace-normal rounded-lg px-2 py-2 text-xs font-semibold text-white sm:text-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (product.variants && product.variants.length > 0) {
                              router.push(`/store/${ownerId}/${slug}/product/${product.id}?pageId=${pageConfig.id}`);
                            } else {
                              addToCart(product);
                            }
                          }}
                          style={{ backgroundColor: primaryColor }}
                          disabled={(product.quantity || 0) <= 0}
                        >
                          <div className="relative flex items-center justify-center">
                            <ShoppingCart className="mr-1.5 size-4 shrink-0" />
                            {(product.quantity || 0) <= 0 ? 'Sold out' : product.variants && product.variants.length > 0 ? 'View options' : 'Add to bag'}
                          </div>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
          </div>
        )}
      </section>

      {products.some(product => product.featured) && (
        <section aria-labelledby="store-featured-title" className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
          <div className="border-t pt-8">
            <h2 id="store-featured-title" className="mb-4 font-serif text-3xl font-medium tracking-tight">Featured products</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {products.filter(product => product.featured).slice(0, 2).map(product => (
                <a key={product.id} href={`/store/${ownerId}/${slug}/product/${product.id}?pageId=${pageConfig.id}`} className="group flex min-w-0 items-center gap-4 rounded-xl border bg-card p-3 hover:border-foreground/30">
                  {pageConfig.showImages && (
                    <div className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-md bg-muted">
                      <Package aria-hidden="true" className="size-5 text-muted-foreground" />
                      {(product.imageUrl || product.imageUrls?.[0]) && <img alt="" loading="lazy" src={product.imageUrl || product.imageUrls?.[0]} className="absolute inset-0 h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="break-words font-medium group-hover:underline">{product.name}</h3>
                    {pageConfig.showPrices !== false && <p className="mt-1 text-sm tabular-nums text-muted-foreground">{'$' + (Number(product.price) || 0).toFixed(2)}</p>}
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Floating Action Button for Cart */}
      <AnimatePresence>
        {cart.length > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4"
          >
            <div className="bg-background/80 backdrop-blur-xl border border-primary/20 rounded-2xl shadow-2xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="bg-primary p-2.5 rounded-xl text-primary-foreground shadow-lg" style={{ backgroundColor: primaryColor }}>
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                  <span className="absolute -top-2 -right-2 bg-foreground text-background text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border-2 border-background">
                    {cart.reduce((sum, item) => sum + item.quantity, 0)}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest leading-none mb-1">Items In Cart</p>
                  <p className="text-lg font-black leading-none">
                    ${cart.reduce((sum, item) => sum + item.total, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">Online checkout is unavailable.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {pageConfig.about?.enabled !== false && (pageConfig.about?.heading || pageConfig.about?.feature1Desc || pageConfig.about?.imageUrl) && (
        <section className="mx-auto mb-12 max-w-7xl px-4 sm:px-6">
          <div className={cn("grid items-center gap-6 rounded-xl border bg-card p-6 sm:p-8", pageConfig.about?.imageUrl && "md:grid-cols-2")}>
            {pageConfig.about?.imageUrl && <img src={pageConfig.about.imageUrl} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-lg object-cover" onError={event => { event.currentTarget.hidden = true; }} />}
            <div>
              <h2 className="font-serif text-3xl font-medium tracking-tight">{pageConfig.about?.heading || pageConfig.about?.title || 'About the store'}</h2>
              {pageConfig.about?.feature1Desc && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{pageConfig.about.feature1Desc}</p>}
            </div>
          </div>
        </section>
      )}
      {pageConfig.enableNewsletter !== false && (
        <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6" aria-labelledby="store-newsletter-title">
          <div className="grid items-center gap-4 rounded-xl border bg-card p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <h2 id="store-newsletter-title" className="font-serif text-2xl font-medium tracking-tight sm:text-3xl">Store updates</h2>
              <p className="mt-1 text-sm text-muted-foreground">Get news from {pageConfig.name || 'this store'} by email.</p>
            </div>
            {newsletterJoined ? (
              <p role="status" className="rounded-lg bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">You’re subscribed.</p>
            ) : (
              <form className="flex flex-wrap gap-2" onSubmit={event => { event.preventDefault(); void handleSubscribe(); }}>
                <Input type="email" name="email" aria-label="Email address" autoComplete="email" placeholder="Email address" required className="h-11 min-w-36 flex-1" value={newsletterEmail} onChange={event => setNewsletterEmail(event.target.value)} />
                <Button type="submit" className="h-11 rounded-lg" disabled={isSubscribing} style={{ backgroundColor: primaryColor, color: '#fff' }}>
                  {isSubscribing ? 'Subscribing…' : 'Subscribe'}
                </Button>
              </form>
            )}
          </div>
        </section>
      )}
      <StoreFooter store={pageConfig} onBrowse={category => { setSearchQuery(category); scrollToCollection(); }} />
    </div>
  );
}
