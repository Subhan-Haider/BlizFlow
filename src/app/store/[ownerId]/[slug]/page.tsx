'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { db } from '@/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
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
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<any[]>([]);
  const [productQuantities, setProductQuantities] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<any[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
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
    const savedCart = localStorage.getItem(`cart_${ownerId}`);
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        console.error('Failed to parse cart');
      }
    }
  }, [ownerId]);

  // Save cart to localStorage
  useEffect(() => {
    if (ownerId && cart.length > 0) {
      localStorage.setItem(`cart_${ownerId}`, JSON.stringify(cart));
    }
  }, [cart, ownerId]);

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
        const data = snapshot.docs.map(doc => ({ id: doc.id, source: `inv_${id}`, ...doc.data() }));
        updateMergedProducts(data, `inv_${id}`);
      }, (err) => console.error(`Error loading inventory for ${id}:`, err));
      unsubscribes.push(unsubscribeInv);

      // 2. Legacy Products Sub-collection
      const legacyRef = collection(db, 'users', id, 'products');
      const legacyQuery = query(legacyRef, where('visibleToCustomers', '==', true));
      const unsubscribeLegacy = onSnapshot(legacyQuery, (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, source: `legacy_${id}`, ...doc.data() }));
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
            stock: d.stock || 0,
            quantity: d.stock || 0, // normalization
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

  const addToCart = (product: any) => {
    const minQty = product.minOrderQuantity || 1;
    const quantity = productQuantities[product.id] || minQty;
    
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
          ? { ...item, quantity: newTotalQuantity, total: newTotalQuantity * item.price }
          : item
      );
    } else {
      newCart = [...cart, {
        productId: product.id,
        productName: product.name,
        price: product.price,
        quantity: quantity,
        total: quantity * product.price,
        imageUrl: product.imageUrl || null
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
    router.push(`/store/${ownerId}/checkout?pageId=${pageConfig.id}`);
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
        storeName={pageConfig.name}
        cartCount={cartCount}
        primaryColor={primaryColor}
        searchTerm={searchQuery}
        onSearchChange={setSearchQuery}
        showSearch={pageConfig.enableSearch}
        logoUrl={pageConfig.logoUrl}
        showName={pageConfig.showNameInHeader}
      />

      {/* Announcement Bar */}
      {pageConfig.enableDiscountCodes && (
        <div className="bg-primary text-primary-foreground py-2 px-4 text-center text-xs font-medium tracking-wide sticky top-16 z-40" style={{ backgroundColor: primaryColor }}>
          ✨ FLASH SALE: Use code {typeof pageConfig.discountCodes?.[0] === 'string' ? pageConfig.discountCodes[0] : (pageConfig.discountCodes?.[0] as any)?.code || 'SAVE10'} for exclusive discounts!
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
                <div className="relative group">
                  <div className="absolute -inset-4 bg-primary/20 rounded-full blur-lg group-hover:bg-primary/30 transition-all duration-500" />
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

      {/* Digital Excellence Section */}
      {pageConfig.about?.enabled !== false && (
      <section className="bg-white py-14 sm:py-24 border-y border-slate-100">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-16 items-center">
            <motion.div 
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="relative group"
            >
              <div className="absolute -inset-4 rounded-[3rem] blur-2xl transform -rotate-3 transition-transform duration-700 group-hover:rotate-0 opacity-50" style={{ backgroundColor: `${primaryColor}30` }} />
              <img 
                src={pageConfig.about?.imageUrl || "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=1600&auto=format&fit=crop"} 
                alt="Digital Excellence Studio" 
                className="relative rounded-[2rem] sm:rounded-[2.5rem] w-full h-[250px] sm:h-[400px] md:h-[500px] object-cover shadow-2xl grayscale-[0.8] group-hover:grayscale-0 transition-all duration-1000" 
              />
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="max-w-xl"
            >
              <h2 className="text-xs sm:text-sm font-extrabold tracking-widest uppercase mb-3 sm:mb-4" style={{ color: primaryColor }}>
                {pageConfig.about?.title || "What We Are About"}
              </h2>
              <h3 className="text-2xl sm:text-4xl md:text-5xl font-black text-slate-900 mb-6 sm:mb-8 leading-[1.15]">
                {pageConfig.about?.heading || "WE ARE PASSIONATE ABOUT DIGITAL EXCELLENCE"}
              </h3>
              
              <ul className="space-y-5 sm:space-y-8 mt-6 sm:mt-10">
                <li className="flex items-start gap-4 sm:gap-5">
                  <div className="mt-1 flex-shrink-0 bg-slate-50 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl shadow-sm border border-slate-100">
                    <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" style={{ color: primaryColor }} />
                  </div>
                  <div>
                    <h4 className="text-base sm:text-xl font-bold text-slate-900 mb-1 sm:mb-2">{pageConfig.about?.feature1Title || "Beautiful Storefront"}</h4>
                    <p className="text-sm sm:text-base text-slate-500 font-medium leading-relaxed">
                      {pageConfig.about?.feature1Desc || "Crafted with attention to detail and a commitment to deliver exceptional experiences."}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-4 sm:gap-5">
                  <div className="mt-1 flex-shrink-0 bg-slate-50 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl shadow-sm border border-slate-100">
                    <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" style={{ color: primaryColor }} />
                  </div>
                  <div>
                    <h4 className="text-base sm:text-xl font-bold text-slate-900 mb-1 sm:mb-2">{pageConfig.about?.feature2Title || "Measurable Impact"}</h4>
                    <p className="text-sm sm:text-base text-slate-500 font-medium leading-relaxed">
                      {pageConfig.about?.feature2Desc || "Built with a deep focus on measurable impact and conversion, blending performance with design."}
                    </p>
                  </div>
                </li>
             </ul>
            </motion.div>
          </div>
        </div>
      </section>
      )}

      {/* Trust & Features Section */}
      <section className="container mx-auto px-4 pb-12 sm:pb-20 pt-10 sm:pt-0">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-8">
          {[
            { icon: <Truck className="h-5 w-5 sm:h-6 sm:w-6" />, title: "Free Shipping", desc: "On orders over $50", color: "text-blue-500", bg: "bg-blue-50" },
            { icon: <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6" />, title: "Secure Payment", desc: "100% protected", color: "text-green-500", bg: "bg-green-50" },
            { icon: <Headphones className="h-5 w-5 sm:h-6 sm:w-6" />, title: "24/7 Support", desc: "Expert help anytime", color: "text-purple-500", bg: "bg-purple-50" },
            { icon: <Award className="h-5 w-5 sm:h-6 sm:w-6" />, title: "Quality Assured", desc: "Strict standards", color: "text-orange-500", bg: "bg-orange-50" },
          ].map((feature, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1 }}
              className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-slate-100 shadow-sm flex flex-col items-center text-center group hover:shadow-md transition-shadow"
            >
              <div className={cn("p-3 sm:p-4 rounded-xl sm:rounded-2xl mb-2 sm:mb-4 group-hover:scale-110 transition-transform", feature.bg, feature.color)}>
                {feature.icon}
              </div>
              <h3 className="font-bold text-[11px] sm:text-sm md:text-base text-slate-800 mb-0.5 sm:mb-1 leading-tight">{feature.title}</h3>
              <p className="text-[10px] sm:text-xs text-slate-500 hidden sm:block">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Visual Categories Gallery */}
      {pageConfig.categoriesList && pageConfig.categoriesList.length > 0 && (
        <section className="container mx-auto px-4 pb-24">
          <div className="flex items-center gap-4 mb-10 px-2">
            <h2 className="text-2xl font-bold tracking-tight">Browse Categories</h2>
            <div className="h-px flex-1 bg-border" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {pageConfig.categoriesList.map((cat: string) => {
              const catProduct = products?.find((p: any) => 
                p.category?.toLowerCase() === cat.toLowerCase() && (p.imageUrl || (p.imageUrls && p.imageUrls.length > 0))
              );
              const productImg = catProduct?.imageUrl || (catProduct?.imageUrls && catProduct.imageUrls[0]);
              const imgUrl = pageConfig.categoryImages?.[cat] || productImg || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=800&auto=format&fit=crop';
              
              return (
                <motion.div
                  key={cat}
                  whileHover={{ scale: 1.02, y: -5 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSearchQuery(cat)}
                  className="relative h-40 sm:h-56 rounded-3xl overflow-hidden cursor-pointer group shadow-lg border border-slate-100 bg-slate-100"
                >
                  <img 
                    src={imgUrl}
                    alt={cat} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                  />
                  <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors duration-500" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                     <h3 className="text-white font-black text-lg sm:text-xl uppercase tracking-[0.2em] drop-shadow-lg">{cat}</h3>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
      )}

      {/* Featured Products Spotlight */}
      {products.filter(p => p.featured).length > 0 && (
        <section className="container mx-auto px-4 pb-14 sm:pb-20">
          <div className="flex items-end justify-between mb-8 sm:mb-10 px-2">
            <div>
              <Badge className="mb-2 sm:mb-3 px-3 py-1 bg-primary/10 text-primary border-primary/20" variant="outline">Curated Picks</Badge>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Featured Highlights</h2>
            </div>
            <div className="hidden sm:block h-px flex-1 mx-8 bg-gradient-to-r from-border to-transparent" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-10">
            {products.filter(p => p.featured).slice(0, 2).map((product) => (
              <motion.div 
                key={product.id}
                whileHover={{ y: -5 }}
                className="relative group rounded-2xl sm:rounded-3xl overflow-hidden aspect-[16/9] cursor-pointer shadow-xl"
                onClick={() => router.push(`/store/${ownerId}/${slug}/product/${product.id}?pageId=${pageConfig.id}`)}
              >
                <img src={product.imageUrl || (product.imageUrls && product.imageUrls[0]) || 'https://placehold.co/800x450?text=Premium+Product'} alt={product.name} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 p-5 sm:p-8 w-full">
                  <Badge className="mb-2 sm:mb-3 bg-yellow-400 text-yellow-950 border-none font-bold text-[10px] sm:text-xs">FEATURING</Badge>
                  <h3 className="text-lg sm:text-2xl font-bold text-white mb-1 sm:mb-2">{product.name}</h3>
                  <div className="flex items-center justify-between">
                    <span className="text-white/80 text-base sm:text-lg">${product.price?.toFixed(2)}</span>
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="text-white border-white/20 bg-white/10 backdrop-blur-md hover:bg-white/20 text-xs sm:text-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/store/${ownerId}/${slug}/product/${product.id}?pageId=${pageConfig.id}`);
                      }}
                    >
                      View <ArrowRight className="ml-1 h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* Modern Promotional Banner */}
      <section className="container mx-auto px-4 pb-14 sm:pb-24">
        {(pageConfig.banners && pageConfig.banners.length > 0) ? (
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
                    {banner.title || <>Upgrade Your <br /><span style={{ color: primaryColor }}>Lifestyle</span> Collections</>}
                  </h2>
                  <p className="text-xs sm:text-base md:text-lg text-slate-300 mb-6 sm:mb-10 leading-relaxed font-medium">
                    {banner.subtitle || "Don't miss out on our premium arrivals. Join over 10,000+ happy customers and transform your everyday experience."}
                  </p>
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
                      {banner.buttonText || "Shop Now"}
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative rounded-2xl sm:rounded-[2.5rem] overflow-hidden bg-slate-900 text-white shadow-2xl shadow-primary/20 aspect-[16/9] sm:aspect-[21/7]"
          >
            <div className="absolute inset-0">
              <img 
                src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=1600&auto=format&fit=crop" 
                className="w-full h-full object-cover object-center opacity-40 mix-blend-overlay" 
                alt="Promo Banner" 
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-900/60 to-transparent" />
              <div className="absolute top-0 right-0 w-1/2 h-full bg-primary/20 blur-3xl rounded-full translate-x-1/2" style={{ backgroundColor: `${primaryColor}30` }} />
            </div>
            
            <div className="relative z-10 p-6 sm:p-10 md:p-14 max-w-xl">
              <Badge className="mb-4 sm:mb-6 bg-white/10 backdrop-blur-md text-white border-white/20 px-3 sm:px-4 py-1 sm:py-1.5 text-[10px] sm:text-xs font-bold tracking-widest uppercase">
                Limited Time Offer
              </Badge>
              <h2 className="text-2xl sm:text-3xl md:text-5xl font-black mb-4 sm:mb-6 leading-tight uppercase">
                Upgrade Your <br />
                <span className="text-primary" style={{ color: primaryColor }}>Lifestyle</span> Collections
              </h2>
              <p className="text-xs sm:text-base md:text-lg text-slate-300 mb-6 sm:mb-10 leading-relaxed font-medium">
                Don't miss out on our premium arrivals. Join over 10,000+ happy customers and transform your everyday experience.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <Button 
                  size="lg" 
                  className="rounded-xl sm:rounded-2xl px-6 sm:px-10 py-4 sm:py-6 font-black text-sm sm:text-base hover:scale-105 transition-transform"
                  style={{ backgroundColor: primaryColor }}
                  onClick={() => {
                    const el = document.getElementById('collection');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  Shop Now
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </section>

      {/* Trending Products Highlight */}
      {products.length > 0 && (
        <section className="container mx-auto px-4 pb-14 sm:pb-20">
          <div className="flex items-center gap-3 sm:gap-4 mb-8 sm:mb-10 px-2">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Trending Now</h2>
            <div className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
            <Button variant="ghost" className="text-primary hover:text-primary/80 font-bold text-sm sm:text-base" onClick={() => {
              const el = document.getElementById('collection');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}>View All</Button>
          </div>
          
          {(() => {
            const topProduct = products.slice().sort((a,b) => (b.price || 0) - (a.price || 0))[0];
            if (!topProduct) return null;
            return (
              <div 
                className="bg-white rounded-2xl sm:rounded-[3rem] p-5 sm:p-10 md:p-12 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.05)] border border-slate-100 cursor-pointer group hover:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.1)] transition-shadow duration-500"
                onClick={() => router.push(`/store/${ownerId}/${slug}/product/${topProduct.id}?pageId=${pageConfig.id}`)}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-10 items-center">
                  <div className="relative aspect-square rounded-[1.5rem] sm:rounded-[2rem] bg-slate-50 flex items-center justify-center p-6 sm:p-8 overflow-hidden group-hover:bg-slate-100 transition-colors">
                    <Badge className="absolute top-4 sm:top-6 left-4 sm:left-6 z-10 bg-white text-black border-none shadow-sm font-bold text-[10px] sm:text-xs uppercase tracking-widest px-3 sm:px-4 py-1 sm:py-2">
                      🔥 #1 Trending
                    </Badge>
                    <img 
                      src={topProduct.imageUrl || (topProduct.imageUrls && topProduct.imageUrls[0]) || 'https://placehold.co/800x800?text=Trending'} 
                      alt={topProduct.name} 
                      className="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-700" 
                    />
                  </div>
                  
                  <div className="flex flex-col">
                    <h3 className="text-2xl sm:text-4xl md:text-5xl font-black text-slate-900 mb-3 sm:mb-4 tracking-tight leading-tight">{topProduct.name}</h3>
                    <p className="text-base sm:text-lg text-slate-500 mb-6 font-medium line-clamp-3 leading-relaxed">
                      {topProduct.description || "The most sought-after item in our collection. Experience the perfect blend of premium quality and exceptional design. Grab it before it's gone."}
                    </p>
                    
                    <div className="flex flex-wrap items-center gap-3 mb-6 sm:mb-8">
                      {typeof topProduct.quantity === 'number' && (
                        <div className="flex flex-col">
                          <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">In Stock</span>
                          <Badge variant="outline" className="bg-slate-50 border-slate-200 text-slate-700 px-3 py-1 font-bold text-xs sm:text-sm shadow-sm rounded-lg">
                            {topProduct.quantity} units
                          </Badge>
                        </div>
                      )}
                      
                      {(topProduct.minOrderQuantity || 1) > 1 && (
                        <div className="flex flex-col">
                          <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">Min Order</span>
                          <Badge variant="outline" className="bg-blue-50 border-blue-100 text-blue-700 px-3 py-1 font-bold text-xs sm:text-sm shadow-sm rounded-lg">
                            {topProduct.minOrderQuantity} items
                          </Badge>
                        </div>
                      )}

                      {topProduct.maxOrderQuantity && (
                        <div className="flex flex-col">
                          <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">Max Limit</span>
                          <Badge variant="outline" className="bg-purple-50 border-purple-100 text-purple-700 px-3 py-1 font-bold text-xs sm:text-sm shadow-sm rounded-lg">
                            {topProduct.maxOrderQuantity} limit
                          </Badge>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 mt-auto border-t border-slate-100 pt-6 sm:pt-8" onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-0.5">Unit Price</span>
                        <span className="text-3xl sm:text-4xl font-black text-slate-900">${topProduct.price?.toFixed(2)}</span>
                      </div>
                      <Button 
                        className="w-full sm:flex-1 rounded-xl sm:rounded-2xl py-5 sm:py-7 text-base sm:text-lg font-bold bg-black hover:bg-slate-800 text-white shadow-xl hover:scale-105 transition-all text-center flex justify-center items-center"
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(topProduct);
                        }}
                        disabled={(topProduct.quantity || 0) <= 0}
                      >
                        {(topProduct.quantity || 0) <= 0 ? 'Sold Out' : 'Place in Cart'}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </section>
      )}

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
                              ${product.price?.toFixed(2)}
                            </span>
                          </div>
                          {pageConfig.showPrices && (product.quantity || 0) > 0 && (
                            <span className="text-[10px] font-bold text-green-500 uppercase tracking-tighter">In Stock</span>
                          )}
                        </div>
                        <Button 
                          size="icon"
                          variant="ghost" 
                          className="h-10 w-10 sm:h-12 sm:w-12 rounded-full hover:bg-slate-100"
                          onClick={() => addToCart(product)}
                          disabled={(product.quantity || 0) <= 0}
                        >
                          <Plus className="h-5 w-5 sm:h-6 sm:w-6" />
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
                          <h3 className={cn(
                            "font-bold leading-tight group-hover:text-primary transition-colors duration-300 line-clamp-2",
                            pageConfig.layout === 'showcase' ? "text-2xl lg:text-4xl mb-2 sm:mb-4" : "text-sm sm:text-lg"
                          )}>
                            {product.name}
                          </h3>
                        </div>
                        {pageConfig.showDescriptions && product.description && (
                          <p className={cn(
                            "text-muted-foreground leading-relaxed hidden sm:block",
                            pageConfig.layout === 'list' ? "text-xs sm:text-sm line-clamp-4" : 
                            pageConfig.layout === 'showcase' ? "text-sm sm:text-lg line-clamp-6 opacity-80" : 
                            "text-xs sm:text-sm line-clamp-2"
                          )}>
                            {product.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-auto pt-3 sm:pt-4 border-t border-border/50" onClick={(e) => e.stopPropagation()}>
                        <div className="flex flex-col">
                          <span className="text-[9px] sm:text-[10px] uppercase tracking-tighter text-muted-foreground font-bold">Price</span>
                          <span className="text-sm sm:text-xl font-black text-foreground">
                            ${product.price?.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex flex-col items-center">
                          <span className="text-[9px] sm:text-[10px] uppercase tracking-tighter text-muted-foreground font-bold">Stock</span>
                          <span className={cn(
                            "text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-full",
                            (product.quantity || 0) <= 0 ? "bg-red-100 text-red-600" : 
                            (product.quantity || 0) < 5 ? "bg-orange-100 text-orange-600 animate-pulse" : 
                            "bg-slate-100 text-slate-600"
                          )}>
                            {product.quantity || 0} pcs
                          </span>
                        </div>
                        <div className="flex items-center bg-muted/50 rounded-full p-0.5 sm:p-1 border border-border/50">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 sm:h-8 sm:w-8 rounded-full hover:bg-background shadow-sm"
                            onClick={(e) => { e.stopPropagation(); updateQuantity(product, (productQuantities[product.id] || product.minOrderQuantity || 1) - 1); }}
                          >
                            <Minus className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                          </Button>
                          <span className="w-6 sm:w-8 text-center text-xs sm:text-sm font-bold">
                            {productQuantities[product.id] || product.minOrderQuantity || 1}
                          </span>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 sm:h-8 sm:w-8 rounded-full hover:bg-background shadow-sm"
                            onClick={(e) => { e.stopPropagation(); updateQuantity(product, (productQuantities[product.id] || product.minOrderQuantity || 1) + 1); }}
                          >
                            <Plus className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                          </Button>
                        </div>
                      </div>
                      
                      <Button 
                        className="w-full mt-3 sm:mt-6 rounded-lg sm:rounded-xl py-4 sm:py-6 font-bold text-sm sm:text-base shadow-lg hover:shadow-primary/20 transition-all duration-300 group/btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(product);
                        }}
                        style={{ backgroundColor: primaryColor }}
                        disabled={(product.quantity || 0) <= 0}
                      >
                        <ShoppingCart className="mr-1.5 sm:mr-2 h-4 w-4 sm:h-5 sm:w-5 group-hover/btn:scale-110 transition-transform" />
                        {(product.quantity || 0) <= 0 ? 'Sold Out' : 'Add to Cart'}
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
          </div>
        )}
      </section>

      {/* Newsletter Section */}
      {pageConfig.enableNewsletter !== false && (
        <section className="container mx-auto px-4 pb-24">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-primary/5 rounded-[3rem] p-8 sm:p-16 text-center border border-primary/10 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 rounded-full blur-3xl" style={{ backgroundColor: `${primaryColor}20` }} />
            <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl" />
            
            <div className="relative z-10 max-w-2xl mx-auto">
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight mb-6 mt-4">Join The VIP Club</h2>
              <p className="text-lg text-muted-foreground mb-10 font-medium">Subscribe to get special offers, free giveaways, and once-in-a-lifetime deals.</p>
              
              <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
                <Input 
                  placeholder="Enter your best email" 
                  className="h-14 rounded-2xl bg-white border-0 shadow-xl shadow-slate-200/50 px-6 text-lg placeholder:text-slate-400 font-medium"
                />
                <Button 
                  className="h-14 rounded-2xl px-10 font-black text-lg shadow-xl hover:scale-105 transition-transform text-white"
                  style={{ backgroundColor: primaryColor }}
                  onClick={() => toast.success('Welcome to the club!')}
                >
                  Subscribe
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-6 font-bold uppercase tracking-widest">No spam, ever. Unsubscribe anytime.</p>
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
                className="rounded-xl px-6 h-12 font-bold flex items-center gap-2 group shadow-lg"
                style={{ backgroundColor: primaryColor }}
              >
                Checkout
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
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


