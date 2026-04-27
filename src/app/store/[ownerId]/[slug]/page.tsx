'use client';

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
import ReactMarkdown from 'react-markdown';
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
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<any[]>([]);
  const [productQuantities, setProductQuantities] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<any[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState('');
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
        const merged = [...others, ...newData];
        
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
    const query = searchQuery.toLowerCase();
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

  const handleCheckout = () => {
    setIsCheckingOut(true);
    router.push(`/store/${ownerId}/checkout?pageId=${pageConfig.id}`);
  };

  const handleSubscribe = async () => {
    if (!newsletterEmail || !newsletterEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }

    setIsSubscribing(true);
    try {
      await addDoc(collection(db, 'newsletter_subscriptions'), {
        email: newsletterEmail,
        ownerId,
        storeSlug: slug,
        storeName: pageConfig?.name || 'Unknown Store',
        subscribedAt: serverTimestamp(),
      });
      toast.success('Welcome to the elite club! Check your inbox soon.');
      setNewsletterEmail('');
    } catch (error) {
      console.error('Newsletter subscription error:', error);
      toast.error('Failed to join. Please try again later.');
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
  const primaryColor = theme.primaryColor || '#3B82F6';
  const textColor = theme.textColor || '#0F172A';
  const cardStyle = theme.cardStyle || 'modern';

  const cardStyles = {
    minimal: "group overflow-hidden rounded-xl border-none bg-transparent hover:bg-muted/10 transition-all duration-300 h-full flex flex-col relative",
    modern: "group overflow-hidden rounded-3xl border border-border/50 bg-background/50 backdrop-blur-xl hover:shadow-2xl hover:shadow-primary/10 transition-all duration-500 h-full flex flex-col relative",
    classic: "group overflow-hidden rounded-lg border border-border bg-white shadow-sm hover:shadow-md transition-all duration-300 h-full flex flex-col relative",
  };

  // Local AI Description Component
  const SmartDescription = ({ text, color }: { text: string, color: string }) => {
    const [displayedText, setDisplayedText] = useState('');
    const [isGenerating, setIsGenerating] = useState(true);
    const words = text.split(' ');
    
    useEffect(() => {
      const timer = setTimeout(() => {
        setIsGenerating(false);
      }, 800);
      return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
      if (!isGenerating) {
        let currentWord = 0;
        const interval = setInterval(() => {
          if (currentWord < words.length) {
            setDisplayedText(prev => prev + (prev ? ' ' : '') + words[currentWord]);
            currentWord++;
          } else {
            clearInterval(interval);
          }
        }, 30);
        return () => clearInterval(interval);
      }
    }, [isGenerating]);

    return (
      <div className="mt-3 relative min-h-[60px]">
        <AnimatePresence mode="wait">
          {isGenerating ? (
            <motion.div
              key="generating"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-slate-400"
            >
              <div className="flex gap-1">
                <motion.div 
                  animate={{ scale: [1, 1.2, 1] }} 
                  transition={{ repeat: Infinity, duration: 1 }}
                  className="w-1.5 h-1.5 rounded-full bg-primary" 
                  style={{ backgroundColor: color }}
                />
                <motion.div 
                  animate={{ scale: [1, 1.2, 1] }} 
                  transition={{ repeat: Infinity, duration: 1, delay: 0.2 }}
                  className="w-1.5 h-1.5 rounded-full bg-primary" 
                  style={{ backgroundColor: color }}
                />
                <motion.div 
                  animate={{ scale: [1, 1.2, 1] }} 
                  transition={{ repeat: Infinity, duration: 1, delay: 0.4 }}
                  className="w-1.5 h-1.5 rounded-full bg-primary" 
                  style={{ backgroundColor: color }}
                />
              </div>
              Generating AI Summary...
            </motion.div>
          ) : (
            <motion.div
              key="text"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="group/desc"
            >
              <p className="text-slate-500 text-xs sm:text-[13px] leading-relaxed font-medium line-clamp-3 group-hover/desc:line-clamp-none transition-all duration-500">
                {displayedText}
              </p>
              {text.length > 120 && (
                <div className="flex items-center gap-1.5 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Star className="h-2.5 w-2.5 text-yellow-500 fill-yellow-500" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">✨ AI Optimized Description</span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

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
    <div className="min-h-screen font-sans" style={{ backgroundColor: theme.backgroundColor || '#F8FAFC' }}>
      <StoreHeader 
        ownerId={ownerId} 
        storeName={pageConfig?.name || 'Store'} 
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
        primaryColor={primaryColor}
        searchTerm={searchQuery}
        onSearchChange={setSearchQuery}
        logoUrl={pageConfig?.logoUrl}
        showName={pageConfig?.showNameInHeader}
        slug={slug}
      />

      {/* Premium Announcement Bar */}
      {pageConfig.enableDiscountCodes && (
        <div className="relative h-12 bg-slate-900 overflow-hidden flex items-center justify-center group cursor-pointer sticky top-16 z-40 border-y border-white/5" style={{ backgroundColor: '#0f172a' }}>
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
          <p className="text-white text-[10px] sm:text-xs font-black tracking-[0.2em] uppercase flex items-center gap-3">
            <Zap className="h-3 w-3 text-yellow-400 animate-pulse" />
            <span>✨ FLASH SALE: USE CODE <span className="text-primary px-2 py-1 rounded bg-white/10" style={{ color: primaryColor }}>{typeof pageConfig.discountCodes?.[0] === 'string' ? pageConfig.discountCodes[0] : (pageConfig.discountCodes?.[0] as any)?.code || 'SAVE10'}</span> FOR EXCLUSIVE SAVINGS</span>
            <Zap className="h-3 w-3 text-yellow-400 animate-pulse" />
          </p>
        </div>
      )}

      {/* Glassmorphic Hero Section */}
      <section className="relative pt-24 sm:pt-32 pb-16 sm:pb-24 overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/4 w-48 sm:w-96 h-48 sm:h-96 bg-primary/5 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-0 right-1/4 w-48 sm:w-96 h-48 sm:h-96 bg-purple-500/5 rounded-full blur-3xl animate-pulse delay-700" />
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03]" />
        </div>

        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            {pageConfig.logoUrl ? (
              <div className="flex justify-center mb-6 sm:mb-10">
                <div className="relative group overflow-hidden rounded-full p-4">
                  <div className="absolute inset-0 bg-primary/20 rounded-full blur-lg group-hover:bg-primary/30 transition-all duration-500" style={{ backgroundColor: `${primaryColor}30` }} />
                  <img src={pageConfig.logoUrl} alt={pageConfig.name} className="relative h-16 sm:h-24 md:h-36 w-auto object-contain" />
                </div>
              </div>
            ) : (
              <h1 className="text-4xl sm:text-5xl md:text-7xl font-black tracking-tight mb-6 sm:mb-8">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-foreground via-foreground/80 to-foreground/60">
                  {pageConfig.name}
                </span>
              </h1>
            )}
            
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="max-w-2xl mx-auto"
            >
              <p className="text-base sm:text-xl md:text-2xl text-muted-foreground mb-8 sm:mb-12 font-medium leading-relaxed px-2">
                {pageConfig.description || "Experience the pinnacle of quality and style. Our curated collection is designed for the modern connoisseur."}
              </p>
                
              {pageConfig.enableSearch && (
                <div className="max-w-xl mx-auto relative group">
                  <div className="absolute -inset-1 bg-gradient-to-r from-primary/50 to-purple-500/50 rounded-2xl sm:rounded-full blur opacity-25 group-focus-within:opacity-50 transition duration-1000 group-hover:duration-200" style={{ backgroundImage: `linear-gradient(to right, ${primaryColor}80, #a855f780)` }} />
                  <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center bg-background/90 backdrop-blur-xl border border-white/20 rounded-2xl sm:rounded-full p-2 shadow-2xl gap-2 sm:gap-0 transition-all">
                    <div className="flex items-center flex-1">
                      <Search className="ml-3 sm:ml-5 h-5 w-5 text-muted-foreground flex-shrink-0" />
                      <Input
                        placeholder="Search our collection..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="border-none bg-transparent focus-visible:ring-0 text-base sm:text-lg shadow-none py-4 sm:py-6"
                      />
                    </div>
                    <Button className="rounded-xl sm:rounded-full px-6 sm:px-8 py-4 sm:py-6 bg-primary font-bold shadow-lg hover:shadow-primary/25 transition-all w-full sm:w-auto" style={{ backgroundColor: primaryColor }}>
                      Explore
                    </Button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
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

      {/* Digital Excellence / Who We Are Section — Editorial Design */}
      {pageConfig.about?.enabled !== false && (
      <section className="relative py-20 sm:py-32 overflow-hidden bg-white">
        {/* Abstract Background Element */}
        <div className="absolute top-0 right-0 w-1/2 h-full bg-slate-50/50 -skew-x-12 translate-x-1/4 -z-10" />
        
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 sm:gap-20 items-center">
            {/* Image Side with Floating Elements */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="lg:col-span-6 relative"
            >
              <div className="relative group">
                <div className="absolute -inset-6 bg-primary/5 rounded-[3rem] blur-3xl group-hover:bg-primary/10 transition-all duration-1000" />
                <div className="relative rounded-[2.5rem] overflow-hidden shadow-2xl border-8 border-white">
                  <img 
                    src={pageConfig.about?.imageUrl || "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=1600&auto=format&fit=crop"} 
                    alt="Brand Story" 
                    className="w-full h-[350px] sm:h-[550px] object-cover transition-transform duration-[2s] group-hover:scale-105" 
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 to-transparent" />
                </div>
                
                {/* Floating Badge */}
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="absolute -bottom-6 -right-6 bg-white p-6 sm:p-8 rounded-[2rem] shadow-2xl border border-slate-100 z-10 hidden sm:block"
                >
                  <div className="flex flex-col items-center text-center">
                    <span className="text-4xl font-black text-slate-900 leading-none">10+</span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-2">Years of <br/> Excellence</span>
                  </div>
                </motion.div>
              </div>
            </motion.div>
            
            {/* Content Side */}
            <motion.div 
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="lg:col-span-6"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="h-px w-10 bg-primary/40" style={{ backgroundColor: `${primaryColor}60` }} />
                <span className="text-xs font-black uppercase tracking-[0.4em] text-slate-400">
                  {pageConfig.about?.title || "Who We Are"}
                </span>
              </div>
              
              <h2 className="text-4xl sm:text-6xl font-black text-slate-900 mb-8 tracking-tighter leading-[0.95]">
                {pageConfig.about?.heading || "SMART TECH. SIMPLIFIED."}
              </h2>
              
              <p className="text-slate-500 text-lg font-medium leading-relaxed mb-12 max-w-lg">
                {pageConfig.about?.feature1Desc || "We focus on durable, high-performance accessories designed to protect and enhance your everyday tech."}
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="p-8 rounded-[2rem] bg-slate-50 border border-slate-100 hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-500 group/item">
                  <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center mb-6 group-hover/item:scale-110 group-hover/item:rotate-3 transition-transform">
                    <CheckCircle2 className="h-6 w-6" style={{ color: primaryColor }} />
                  </div>
                  <h4 className="text-xl font-black text-slate-900 mb-2">Premium Quality</h4>
                  <p className="text-sm text-slate-400 font-medium leading-relaxed">Exceeding industry standards with every single release.</p>
                </div>
                
                <div className="p-8 rounded-[2rem] bg-slate-50 border border-slate-100 hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-500 group/item">
                  <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center mb-6 group-hover/item:scale-110 group-hover/item:rotate-3 transition-transform">
                    <Zap className="h-6 w-6" style={{ color: primaryColor }} />
                  </div>
                  <h4 className="text-xl font-black text-slate-900 mb-2">Modern Utility</h4>
                  <p className="text-sm text-slate-400 font-medium leading-relaxed">Designed to fit seamlessly into your fast-paced digital lifestyle.</p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
      )}

      {/* Trust & Features Strip — Integrated Design */}
      <section className="container mx-auto px-4 pb-12 sm:pb-20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-slate-100 border border-slate-100 rounded-[2rem] overflow-hidden shadow-[0_20px_50px_-20px_rgba(0,0,0,0.1)]">
          {[
            { icon: <Truck className="h-4 w-4" />, title: "FREE SHIPPING", desc: "ON ORDERS OVER $50", color: "text-blue-500" },
            { icon: <ShieldCheck className="h-4 w-4" />, title: "SECURE CHECKOUT", desc: "100% PROTECTED", color: "text-emerald-500" },
            { icon: <Headphones className="h-4 w-4" />, title: "24/7 CONCIERGE", desc: "HERE TO HELP", color: "text-purple-500" },
            { icon: <Award className="h-4 w-4" />, title: "QUALITY ASSURED", desc: "STRICT STANDARDS", color: "text-amber-500" },
          ].map((feature, idx) => (
            <div key={idx} className="flex flex-col items-center justify-center text-center p-8 bg-white group hover:bg-slate-50 transition-all duration-300">
              <div className={cn("mb-4 p-3 rounded-2xl bg-slate-50 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-sm border border-slate-100/50", feature.color)}>
                {feature.icon}
              </div>
              <h4 className="font-black text-[10px] sm:text-xs text-slate-900 tracking-[0.2em] mb-1">{feature.title}</h4>
              <p className="text-[9px] text-slate-400 font-bold tracking-widest">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Visual Categories Gallery */}
      {pageConfig.categoriesList && pageConfig.categoriesList.length > 0 && (
        <section className="container mx-auto px-4 pb-16 sm:pb-20">
          <div className="flex items-center justify-between mb-8 px-1">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.25em] text-muted-foreground mb-1">Explore</p>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Browse Categories</h2>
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
              const imgUrl = pageConfig.categoryImages?.[cat] || productImg || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=800&auto=format&fit=crop';
              const catCount = products?.filter((p: any) => p.category?.toLowerCase() === cat.toLowerCase()).length || 0;
              
              return (
                <motion.div
                  key={cat}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: catIdx * 0.08 }}
                  whileHover={{ y: -6 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setSearchQuery(cat)}
                  className={cn(
                    "relative overflow-hidden cursor-pointer group rounded-2xl sm:rounded-3xl shadow-md border border-white/10",
                    catIdx === 0 ? "row-span-2 h-[280px] sm:h-full" : "h-[130px] sm:h-[160px]"
                  )}
                >
                  <img 
                    src={imgUrl}
                    alt={cat} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                  <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-7">
                    <h3 className="text-white font-black text-sm sm:text-lg uppercase tracking-[0.25em] drop-shadow-xl mb-2 group-hover:translate-x-1 transition-transform duration-500">{cat}</h3>
                    {catCount > 0 && (
                      <div className="flex items-center gap-2">
                        <div className="h-px w-4 bg-primary/50" style={{ backgroundColor: primaryColor }} />
                        <span className="bg-white/10 backdrop-blur-md text-white/90 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg border border-white/10">{catCount} PIECES</span>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
      )}

      {/* Featured Products Spotlight — Premium Cards */}
      {products.filter(p => p.featured).length > 0 && (
        <section className="container mx-auto px-4 pb-20 sm:pb-32">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 sm:mb-16 gap-6">
            <div className="relative">
              <div className="absolute -left-4 top-0 w-1 h-12 bg-primary rounded-full blur-sm" style={{ backgroundColor: primaryColor }} />
              <p className="text-[10px] sm:text-xs font-black uppercase tracking-[0.4em] text-slate-400 mb-3">Editor's Selection</p>
              <h2 className="text-4xl sm:text-6xl font-black tracking-tighter leading-none text-slate-900">
                Featured <span className="text-primary italic" style={{ color: primaryColor }}>Highlights</span>
              </h2>
            </div>
            <p className="text-slate-500 font-medium max-w-xs text-sm sm:text-base leading-relaxed">
              Discover our most sought-after pieces, handpicked for their exceptional quality and timeless design.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-12">
            {products.filter(p => p.featured).slice(0, 2).map((product, pIdx) => (
              <motion.div 
                key={product.id}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                whileHover={{ y: -12 }}
                className="relative group rounded-[3rem] overflow-hidden aspect-[4/3] sm:aspect-[16/10] cursor-pointer shadow-[0_40px_80px_-16px_rgba(0,0,0,0.12)] border border-slate-100/50 transition-all duration-500 hover:shadow-primary/20"
                onClick={() => router.push(`/store/${ownerId}/${slug}/product/${product.id}?pageId=${pageConfig.id}`)}
              >
                <img 
                  src={product.imageUrl || (product.imageUrls && product.imageUrls[0]) || 'https://placehold.co/800x450?text=Premium+Product'} 
                  alt={product.name} 
                  className="w-full h-full object-cover transition-transform duration-[1.5s] group-hover:scale-110" 
                />
                
                {/* Cinematic Overlays */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent opacity-90 group-hover:opacity-100 transition-opacity duration-700" />
                <div className="absolute inset-0 bg-primary/5 group-hover:bg-primary/0 transition-colors" style={{ backgroundColor: `${primaryColor}05` }} />
                
                <div className="absolute inset-0 p-8 sm:p-14 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <Badge className="bg-white/10 backdrop-blur-xl border-white/20 text-white font-black text-[9px] uppercase tracking-[0.3em] px-4 py-2 rounded-full shadow-2xl flex items-center gap-2">
                      <Star className="h-3 w-3 text-yellow-400 fill-yellow-400" /> Exclusive Drop
                    </Badge>
                    <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center group-hover:bg-white group-hover:text-slate-950 transition-all duration-500">
                      <ArrowRight className="h-5 w-5" />
                    </div>
                  </div>

                  <div className="max-w-2xl">
                    <h3 className="text-3xl sm:text-5xl font-black text-white mb-6 tracking-tighter leading-tight drop-shadow-2xl">{product.name}</h3>
                    <div className="flex flex-wrap items-center justify-between gap-6">
                      <div className="flex items-center gap-6">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-1">Pricing</span>
                          <span className="text-3xl sm:text-4xl font-black text-white tracking-tight">${product.price?.toFixed(2)}</span>
                        </div>
                        {product.compareAtPrice && (
                          <div className="flex flex-col">
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-1">Was</span>
                            <span className="text-xl sm:text-2xl font-bold text-white/30 line-through tracking-tight">${product.compareAtPrice.toFixed(2)}</span>
                          </div>
                        )}
                      </div>
                      <Button 
                        className="rounded-full px-10 h-14 sm:h-16 font-black text-xs sm:text-sm uppercase tracking-[0.25em] bg-white text-slate-950 hover:bg-slate-50 shadow-[0_20px_40px_-10px_rgba(255,255,255,0.3)] hover:scale-105 transition-all active:scale-95"
                      >
                        EXPLORE NOW
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}


      {/* Modern Promotional Banner — only shown when banners are configured */}
      {pageConfig.banners && pageConfig.banners.length > 0 && (
        <section className="container mx-auto px-4 pb-14 sm:pb-24">
          <div className="space-y-8">
            {pageConfig.banners.map((banner: any, idx: number) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="relative rounded-2xl sm:rounded-[2.5rem] overflow-hidden bg-slate-900 text-white shadow-2xl shadow-primary/20 aspect-[16/9] sm:aspect-[21/7]"
              >
                <div className="absolute inset-0">
                  <img 
                    src={banner.url || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=1600&auto=format&fit=crop"} 
                    className="w-full h-full object-cover object-center opacity-40 mix-blend-overlay" 
                    alt={banner.title || "Promo Banner"} 
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-900/60 to-transparent" />
                  <div className="absolute top-0 right-0 w-1/2 h-full bg-primary/20 blur-3xl rounded-full translate-x-1/2" style={{ backgroundColor: `${primaryColor}30` }} />
                </div>
                
                <div className="relative z-10 p-6 sm:p-10 md:p-14 max-w-xl">
                  <Badge className="mb-4 sm:mb-6 bg-white/10 backdrop-blur-md text-white border-white/20 px-3 sm:px-4 py-1 sm:py-1.5 text-[10px] sm:text-xs font-bold tracking-widest uppercase">
                    Limited Time Offer
                  </Badge>
                  <h2 className="text-2xl sm:text-3xl md:text-5xl font-black mb-4 sm:mb-6 leading-tight uppercase">
                    {banner.title}
                  </h2>
                  {banner.subtitle && (
                    <p className="text-xs sm:text-base md:text-lg text-slate-300 mb-6 sm:mb-10 leading-relaxed font-medium">
                      {banner.subtitle}
                    </p>
                  )}
                  {banner.buttonText && (
                    <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                      <Button 
                        size="lg" 
                        className="rounded-xl sm:rounded-2xl px-6 sm:px-10 py-4 sm:py-6 font-black text-sm sm:text-base hover:scale-105 transition-transform"
                        style={{ backgroundColor: primaryColor }}
                        onClick={() => {
                          if (banner.buttonLink) {
                            window.open(banner.buttonLink, '_blank');
                          } else {
                            const el = document.getElementById('collection');
                            el?.scrollIntoView({ behavior: 'smooth' });
                          }
                        }}
                      >
                        {banner.buttonText}
                      </Button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* Trending Now — Editorial Hero */}
      {products.length > 0 && (
        <section className="container mx-auto px-4 pb-14 sm:pb-20">
          <div className="flex items-center justify-between mb-8 px-1">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.25em] text-muted-foreground mb-1">Most Popular</p>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Trending Now</h2>
            </div>
            <Button variant="ghost" size="sm" className="font-bold text-sm gap-1" style={{ color: primaryColor }} onClick={() => {
              const el = document.getElementById('collection');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}>View All <ArrowRight className="h-4 w-4" /></Button>
          </div>
          
          {(() => {
            const topProduct = products.slice().sort((a,b) => (b.price || 0) - (a.price || 0))[0];
            if (!topProduct) return null;
            return (
              <motion.div 
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="relative rounded-3xl sm:rounded-[2.5rem] overflow-hidden cursor-pointer group"
                onClick={() => router.push(`/store/${ownerId}/${slug}/product/${topProduct.id}?pageId=${pageConfig.id}`)}
                style={{ background: `linear-gradient(135deg, #0f172a 60%, ${primaryColor}22)` }}
              >
                {/* Background image subtle */}
                {(topProduct.imageUrl || topProduct.imageUrls?.[0]) && (
                  <div className="absolute inset-0">
                    <img src={topProduct.imageUrl || topProduct.imageUrls[0]} alt="" className="w-full h-full object-cover opacity-10 group-hover:opacity-15 transition-opacity duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-transparent" />
                  </div>
                )}

                <div className="relative grid grid-cols-1 md:grid-cols-2 gap-0 items-center min-h-[340px] sm:min-h-[420px]">
                  {/* Text Side */}
                  <div className="p-8 sm:p-12 md:p-14 flex flex-col justify-center">
                    <div className="flex items-center gap-2 mb-6">
                      <span className="text-lg">🔥</span>
                      <Badge className="bg-white/10 text-white border-none font-black text-[10px] uppercase tracking-widest px-3 py-1.5">#1 TRENDING</Badge>
                    </div>
                    <h3 className="text-2xl sm:text-4xl md:text-5xl font-black text-white leading-tight tracking-tight mb-4 line-clamp-3">
                      {topProduct.name}
                    </h3>
                    {topProduct.description && (
                      <div className="mb-8">
                        {topProduct.description.includes('✓') || topProduct.description.includes('•') ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                            {topProduct.description.split(/[✓•\n]/).filter((s: string) => s.trim().length > 3).slice(0, 4).map((feature: string, fIdx: number) => (
                              <div key={fIdx} className="flex items-center gap-2">
                                <div className="h-1.5 w-1.5 rounded-full bg-primary/60 shrink-0" style={{ backgroundColor: primaryColor }} />
                                <span className="text-white/60 text-sm font-medium line-clamp-1">{feature.trim()}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-white/50 text-sm sm:text-base line-clamp-2 leading-relaxed font-medium">
                            {topProduct.description}
                          </p>
                        )}
                      </div>
                    )}
                    <div className="flex items-center gap-5 mb-8">
                      <div>
                        <p className="text-white/40 text-[10px] uppercase tracking-widest font-black mb-1">Price</p>
                        <p className="text-3xl sm:text-4xl font-black text-white">${topProduct.price?.toFixed(2)}</p>
                      </div>
                      {(topProduct.quantity || 0) > 0 && (
                        <div>
                          <p className="text-white/40 text-[10px] uppercase tracking-widest font-black mb-1">Stock</p>
                          <p className="text-lg font-black text-green-400">{topProduct.quantity} left</p>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-3" onClick={(e) => e.stopPropagation()}>
                      <Button
                        className="rounded-2xl px-8 py-6 font-black text-base shadow-2xl hover:scale-105 transition-all text-white"
                        style={{ backgroundColor: primaryColor }}
                        onClick={(e) => { e.stopPropagation(); addToCart(topProduct); }}
                        disabled={(topProduct.quantity || 0) <= 0}
                      >
                        <ShoppingCart className="mr-2 h-5 w-5" />
                        {(topProduct.quantity || 0) <= 0 ? 'Sold Out' : 'Add to Cart'}
                      </Button>
                      <Button variant="outline" className="rounded-2xl px-6 py-6 font-black text-sm border-white/20 text-white hover:bg-white/10 bg-transparent">
                        View Details <ArrowRight className="ml-1 h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Image Side */}
                  <div className="hidden md:flex items-center justify-center p-10 relative">
                    <div className="absolute inset-0 rounded-full blur-3xl opacity-20" style={{ background: primaryColor }} />
                    <img
                      src={topProduct.imageUrl || topProduct.imageUrls?.[0] || 'https://placehold.co/600x600?text=Product'}
                      alt={topProduct.name}
                      className="relative max-h-[340px] w-auto object-contain drop-shadow-2xl group-hover:scale-105 transition-transform duration-700"
                    />
                  </div>
                </div>
              </motion.div>
            );
          })()}
        </section>
      )}

      {/* New Section: The BlizFlow Promise — Bento Feature */}
      <section className="container mx-auto px-4 pb-24 sm:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Hero Bento */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="lg:col-span-8 relative h-[400px] sm:h-[500px] rounded-[3rem] overflow-hidden group cursor-default shadow-2xl"
          >
            <img 
              src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=1600&auto=format&fit=crop" 
              alt="Premium Experience" 
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-[2s] group-hover:scale-105" 
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/40 to-transparent" />
            <div className="absolute inset-0 p-8 sm:p-14 flex flex-col justify-end max-w-xl">
              <Badge className="w-fit mb-6 bg-primary text-white border-none px-4 py-2 text-[10px] font-black uppercase tracking-[0.3em] rounded-full" style={{ backgroundColor: primaryColor }}>Elite Standards</Badge>
              <h2 className="text-4xl sm:text-6xl font-black text-white mb-6 tracking-tighter leading-[0.9]">UNCOMPROMISING <br/> QUALITY IN EVERY DETAIL.</h2>
              <p className="text-white/60 text-base sm:text-lg font-medium leading-relaxed mb-8">
                Our commitment to excellence goes beyond the surface. We source only the finest materials to ensure every product exceeds your expectations.
              </p>
              <div className="flex items-center gap-8">
                <div className="flex flex-col">
                  <span className="text-2xl font-black text-white">100%</span>
                  <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Inspected</span>
                </div>
                <div className="w-px h-10 bg-white/10" />
                <div className="flex flex-col">
                  <span className="text-2xl font-black text-white">5k+</span>
                  <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Supporters</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Side Bento Cards */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            {/* Security Bento */}
            <motion.div 
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="flex-1 relative rounded-[3rem] overflow-hidden group cursor-default shadow-xl border border-slate-100"
            >
              <div className="absolute inset-0 bg-slate-50 group-hover:bg-slate-100 transition-colors" />
              <div className="relative h-full p-8 sm:p-10 flex flex-col">
                <div className="w-14 h-14 rounded-[1.5rem] bg-white shadow-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <ShieldCheck className="h-7 w-7 text-emerald-500" />
                </div>
                <h3 className="text-2xl font-black text-slate-900 mb-3 tracking-tight">SECURE GLOBAL REACH</h3>
                <p className="text-slate-500 text-sm font-medium leading-relaxed">
                  Military-grade encryption and worldwide logistics network ensuring your treasures arrive safely, anywhere on the globe.
                </p>
                <div className="mt-auto pt-6 flex items-center gap-2">
                  <div className="h-1 w-12 bg-emerald-500/20 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 w-2/3" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Active Monitoring</span>
                </div>
              </div>
            </motion.div>

            {/* Support Bento */}
            <motion.div 
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="flex-1 relative rounded-[3rem] overflow-hidden group cursor-default shadow-xl border border-slate-100"
            >
              <div className="absolute inset-0 bg-slate-950 group-hover:bg-slate-900 transition-colors" />
              <div className="relative h-full p-8 sm:p-10 flex flex-col">
                <div className="w-14 h-14 rounded-[1.5rem] bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center mb-6 group-hover:rotate-12 transition-transform">
                  <Headphones className="h-7 w-7 text-white" />
                </div>
                <h3 className="text-2xl font-black text-white mb-3 tracking-tight">24/7 ELITE SUPPORT</h3>
                <p className="text-white/40 text-sm font-medium leading-relaxed">
                  Real humans, real solutions. Our dedicated concierge team is standing by to assist with your every need, day or night.
                </p>
                <div className="mt-auto flex -space-x-3">
                  {[1,2,3].map(i => (
                    <div key={i} className="w-10 h-10 rounded-full border-4 border-slate-950 overflow-hidden">
                      <img src={`https://i.pravatar.cc/150?u=${i+10}`} alt="Support Team" className="w-full h-full object-cover" />
                    </div>
                  ))}
                  <div className="w-10 h-10 rounded-full border-4 border-slate-950 bg-white/10 flex items-center justify-center text-[10px] font-black text-white">
                    +12
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Collection Grid */}
      <section id="collection" className="container mx-auto px-4 pb-28 sm:pb-32 pt-6 sm:pt-10">
        <div className="flex items-center gap-4 mb-8 sm:mb-12 px-2">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Full Collection</h2>
          <div className="h-px flex-1 bg-border" />
          <span className="text-muted-foreground text-xs sm:text-sm font-medium">{filteredProducts.length} Items</span>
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
                      <div className="relative aspect-[4/5] overflow-hidden bg-muted">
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
                        
                        <div className="absolute inset-0 p-4 flex flex-col justify-between pointer-events-none">
                          <div className="flex justify-between items-start">
                             <div className="flex flex-col gap-2">
                              <span className="bg-background/80 backdrop-blur-md text-[10px] font-bold px-3 py-1.5 rounded-full border border-white/20 shadow-xl uppercase tracking-widest text-foreground/80">
                                {product.category || 'Curated'}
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
                            {product.name}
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
              (pageConfig.layout === 'grid' || !pageConfig.layout) && "grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
              pageConfig.layout === 'list' && "grid-cols-1 max-w-4xl mx-auto",
              pageConfig.layout === 'bento' && "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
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
                        "relative aspect-[4/5] overflow-hidden bg-muted",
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
                              <span className="bg-white/90 backdrop-blur-md text-[9px] font-black px-3 py-1.5 rounded-xl border border-slate-100 shadow-sm uppercase tracking-[0.2em] text-slate-600">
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
                          {/* Variants badge — bottom right */}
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

                    <CardContent className="p-5 sm:p-7 flex-1 flex flex-col">
                      <div className="mb-4 flex-1">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className={cn(
                            "font-black tracking-tight leading-tight group-hover:text-primary transition-colors duration-300 line-clamp-2",
                            pageConfig.layout === 'showcase' ? "text-2xl lg:text-4xl mb-4" : "text-sm sm:text-lg"
                          )}>
                            {product.name}
                          </h3>
                        </div>
                        {pageConfig.showDescriptions && product.description && (
                          <SmartDescription text={product.description} color={primaryColor} />
                        )}
                      </div>

                      {/* Premium Action Bar */}
                      <div className="mt-auto space-y-4 pt-6">
                        <div className="flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
                          <div className="flex flex-col">
                            <span className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-black mb-1">Price</span>
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                                {product.variants && product.variants.length > 0 ? 'From ' : ''}${product.price?.toFixed(2)}
                              </span>
                            </div>
                          </div>
                          
                          {!product.variants || product.variants.length === 0 ? (
                            <div className="flex items-center bg-slate-50 rounded-2xl p-1 border border-slate-100 shadow-inner">
                               <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl hover:bg-white hover:shadow-md transition-all active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed"
                                onClick={(e) => { e.stopPropagation(); updateQuantity(product, (productQuantities[product.id] || product.minOrderQuantity || 1) - 1); }}
                                disabled={(productQuantities[product.id] || product.minOrderQuantity || 1) <= (product.minOrderQuantity || 1)}
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </Button>
                              <span className="w-8 sm:w-12 text-center text-sm sm:text-base font-black text-slate-900">
                                {productQuantities[product.id] || product.minOrderQuantity || 1}
                              </span>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl hover:bg-white hover:shadow-md transition-all active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed"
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
                          className="w-full rounded-2xl py-7 font-black text-sm uppercase tracking-[0.2em] shadow-2xl hover:shadow-primary/40 hover:scale-[1.02] active:scale-95 transition-all duration-300 group/btn relative overflow-hidden"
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
                          <div className="absolute inset-0 bg-white/10 translate-y-full group-hover/btn:translate-y-0 transition-transform duration-300" />
                          <div className="relative flex items-center justify-center">
                            <ShoppingCart className="mr-2.5 h-5 w-5 group-hover/btn:rotate-12 transition-transform" />
                            {(product.quantity || 0) <= 0 ? 'SOLD OUT' : product.variants && product.variants.length > 0 ? 'VIEW OPTIONS' : 'ADD TO CART'}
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

      {/* Premium Newsletter Section */}
      {pageConfig.enableNewsletter !== false && (
        <section className="container mx-auto px-4 pb-24">
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative rounded-[3rem] p-10 sm:p-20 text-center overflow-hidden border border-slate-100 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.06)]"
            style={{ background: `linear-gradient(135deg, white, ${primaryColor}05)` }}
          >
            {/* Abstract Background Elements */}
            <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full blur-[100px] opacity-20 animate-pulse" style={{ backgroundColor: primaryColor }} />
            <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-purple-500 rounded-full blur-[100px] opacity-10" />
            
            <div className="relative z-10 max-w-3xl mx-auto">
              <Badge className="mb-6 px-4 py-1.5 bg-primary/10 text-primary border-none font-black text-[10px] uppercase tracking-[0.3em]">Exclusive Access</Badge>
              <h2 className="text-4xl sm:text-6xl font-black tracking-tighter mb-6 leading-[1.1] text-slate-900">
                Join The <span style={{ color: primaryColor }}>VIP Club</span>
              </h2>
              <p className="text-lg sm:text-xl text-slate-500 mb-12 font-medium max-w-2xl mx-auto leading-relaxed">
                Subscribe to unlock special offers, early access to new drops, and once-in-a-lifetime deals delivered to your inbox.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto bg-white p-2 rounded-3xl shadow-2xl shadow-slate-200/50 border border-slate-100">
                <Input 
                  placeholder="Enter your email" 
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  className="h-14 rounded-2xl border-0 bg-transparent px-6 text-lg focus-visible:ring-0 placeholder:text-slate-400 font-bold"
                />
                <Button 
                  className="h-14 rounded-2xl px-10 font-black text-base shadow-lg hover:scale-[1.02] transition-transform text-white shrink-0 min-w-[140px]"
                  style={{ backgroundColor: primaryColor }}
                  disabled={isSubscribing}
                  onClick={handleSubscribe}
                >
                  {isSubscribing ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : 'Join Now'}
                </Button>
              </div>
              <p className="text-[10px] text-slate-400 mt-8 font-black uppercase tracking-[0.2em] flex items-center justify-center gap-2">
                <CheckCircle2 className="h-3 w-3" /> No Spam. Unsubscribe anytime.
              </p>
            </div>
          </motion.div>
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
              <Button
                onClick={handleCheckout}
                disabled={isCheckingOut}
                className="rounded-xl px-6 h-12 font-bold flex items-center gap-2 group shadow-lg min-w-[140px] justify-center transition-all disabled:opacity-80"
                style={{ backgroundColor: primaryColor }}
              >
                {isCheckingOut ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    Checkout
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-muted/30 pt-24 pb-12 border-t border-border">
        <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-12 sm:gap-8">
          <div className="col-span-1 md:col-span-2">
            <h3 className="text-2xl font-black mb-6">{pageConfig.name}</h3>
            <p className="text-muted-foreground text-base max-w-sm mb-8 leading-relaxed">
              {pageConfig.footerDescription || pageConfig.description || "Thank you for visiting! Experience the best in quality accessories and customer satisfaction."}
            </p>
            <div className="flex flex-col gap-4 text-sm font-medium text-muted-foreground">
              {pageConfig.businessPhone && (
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 p-2 rounded-lg">
                    <Phone className="h-4 w-4 text-primary" style={{ color: primaryColor }} />
                  </div>
                  {pageConfig.businessPhone}
                </div>
              )}
              {pageConfig.businessEmail && (
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 p-2 rounded-lg">
                    <Mail className="h-4 w-4 text-primary" style={{ color: primaryColor }} />
                  </div>
                  {pageConfig.businessEmail}
                </div>
              )}
              {pageConfig.businessLocation && (
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 p-2 rounded-lg">
                    <MapPin className="h-4 w-4 text-primary" style={{ color: primaryColor }} />
                  </div>
                  {pageConfig.businessLocation}
                </div>
              )}
            </div>
          </div>
          <div>
            <h4 className="font-bold mb-6 uppercase tracking-widest text-xs">Categories</h4>
            <ul className="space-y-3 text-muted-foreground text-sm">
              {(pageConfig.categoriesList && pageConfig.categoriesList.length > 0) ? (
                pageConfig.categoriesList.map((cat: string) => (
                  <li key={cat} className="hover:text-primary cursor-pointer transition-colors" onClick={() => setSearchQuery(cat)}>
                    {cat}
                  </li>
                ))
              ) : (
                <>
                  <li className="hover:text-primary cursor-pointer transition-colors" onClick={() => setSearchQuery('Trending')}>Trending</li>
                  <li className="hover:text-primary cursor-pointer transition-colors" onClick={() => setSearchQuery('New Arrivals')}>New Arrivals</li>
                  <li className="hover:text-primary cursor-pointer transition-colors" onClick={() => setSearchQuery('Featured')}>Featured</li>
                  <li className="hover:text-primary cursor-pointer transition-colors" onClick={() => setSearchQuery('Promotions')}>Promotions</li>
                </>
              )}
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-6 uppercase tracking-widest text-xs">Customer Service</h4>
            <ul className="space-y-3 text-muted-foreground text-sm">
              <PolicyLink title="Shipping Policy" content={pageConfig.policies?.shipping} />
              <PolicyLink title="Returns & Exchanges" content={pageConfig.policies?.returns} />
              <PolicyLink title="Privacy Policy" content={pageConfig.policies?.privacy} />
              <PolicyLink title="Terms of Service" content={pageConfig.policies?.terms} />
            </ul>
          </div>
        </div>
        <div className="container mx-auto px-4 mt-20 pt-8 border-t border-border/50 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} {pageConfig.name}. Powered by BlizFlow.
        </div>
      </footer>
    </div>
  );
}

function PolicyLink({ title, content }: { title: string, content?: string }) {
  const [isOpen, setIsOpen] = useState(false);

  // Default policy texts
  const defaultPolicies: Record<string, string> = {
    'Shipping Policy': `**Shipping Policy**

We offer fast and reliable shipping on all orders.

**Processing Time:** Orders are processed within 1-2 business days.

**Shipping Methods:**
- Standard Shipping (5-7 days): $5.99
- Express Shipping (2-3 days): $12.99
- Overnight Shipping: $24.99

**Free Shipping:** Available on orders over $50.

**Tracking:** You'll receive a tracking number via email once your order ships.`,

    'Returns & Exchanges': `**Returns & Exchanges**

**30-Day Return Window:** We accept returns within 30 days of delivery.

**Eligibility:** Items must be unused, in original packaging with tags attached.

**Process:** Contact us → Receive return label → Ship back → Refund in 5-7 days

**Exchanges:** Happy to exchange for different sizes or colors.

**Non-Returnable:** Sale items, personalized products, opened hygiene items.`,

    'Privacy Policy': `**Privacy Policy**

We respect your privacy and protect your personal information.

**We Collect:** Name, email, shipping address, payment info (encrypted)

**We Use It For:** Processing orders, sending updates, improving service

**We Protect:** Industry-standard encryption, never sell your data

**Your Rights:** Access, update, or delete your data anytime. Opt-out of marketing.`,

    'Terms of Service': `**Terms of Service**

By using our service, you agree to:

**Use:** Must be 18+, provide accurate info, use lawfully

**Products:** Prices subject to change, products subject to availability

**Orders:** All orders subject to acceptance

**Liability:** Not liable for indirect damages

**Changes:** We may update these terms; continued use = acceptance`
  };

  const displayContent = content || defaultPolicies[title] || 'Policy information coming soon.';

  return (
    <>
      <li
        className="hover:text-primary cursor-pointer transition-colors underline decoration-dotted"
        onClick={() => setIsOpen(true)}
      >
        {title}
      </li>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <div className="py-4 text-sm leading-relaxed text-muted-foreground prose prose-sm max-w-none dark:prose-invert">
            <ReactMarkdown
              components={{
                h1: ({ node, ...props }) => <h1 className="text-xl font-bold mb-3 text-foreground" {...props} />,
                h2: ({ node, ...props }) => <h2 className="text-lg font-bold mb-2 text-foreground" {...props} />,
                h3: ({ node, ...props }) => <h3 className="text-base font-bold mb-2 text-foreground" {...props} />,
                p: ({ node, ...props }) => <p className="mb-3" {...props} />,
                strong: ({ node, ...props }) => <strong className="font-bold text-foreground" {...props} />,
                ul: ({ node, ...props }) => <ul className="list-disc pl-5 mb-3 space-y-1" {...props} />,
                ol: ({ node, ...props }) => <ol className="list-decimal pl-5 mb-3 space-y-1" {...props} />,
                li: ({ node, ...props }) => <li className="mb-1" {...props} />,
              }}
            >
              {displayContent}
            </ReactMarkdown>
          </div>
          <Button onClick={() => setIsOpen(false)} className="mt-4">Close</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}


