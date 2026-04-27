'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { db } from '@/firebase';
import { doc, getDoc, collection, query, where, limit, getDocs, setDoc, onSnapshot } from 'firebase/firestore';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShoppingCart, ArrowLeft, Star, ShieldCheck, 
  Truck, RotateCcw, Minus, Plus, Share2, 
  Heart, CheckCircle2, Package, Loader2,
  ChevronDown, ChevronUp, Copy, MessageCircle, Twitter,
  Zap, Globe, Clock, Bookmark, Tag
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import StoreHeader from '@/app/store/components/StoreHeader';
import CustomerLoginDialog from '@/app/store/components/CustomerLoginDialog';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import { useUser } from '@/firebase/auth/use-user';

export default function ProductDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const ownerId = params.ownerId as string;
  const slug = params.slug as string;
  const productId = params.productId as string;
  const pageId = searchParams.get('pageId');
  const { user } = useUser();

  const [product, setProduct] = useState<any>(null);
  const [relatedProducts, setRelatedProducts] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [resolvedOwnerId, setResolvedOwnerId] = useState<string | null>(null);
  const [issubmittingReview, setIsSubmittingReview] = useState(false);
  const [userRating, setUserRating] = useState(5);
  const [userComment, setUserComment] = useState('');
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(0);
  const [cart, setCart] = useState<any[]>([]);
  const [pageConfig, setPageConfig] = useState<any>(null);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [stickyVisible, setStickyVisible] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);
  const addToCartRef = useRef<HTMLDivElement>(null);
  const [hasLoadedCart, setHasLoadedCart] = useState(false);

  useEffect(() => {
    let unsubscribeProduct: () => void;

    const loadData = async () => {
      try {
        setLoading(true);
        setNotFound(false);

        // 1. Resolve ownerId if it's a slug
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
        
        // 2. Load Page Config for branding
        if (pageId) {
          const pageDoc = await getDoc(doc(db, 'users', actualOwnerId, 'productPages', pageId));
          if (pageDoc.exists()) {
            setPageConfig({ id: pageDoc.id, ...pageDoc.data() });
          }
        }

        // 3. Setup real-time listener for Product
        const productRef = doc(db, 'users', actualOwnerId, 'inventory', productId);
        unsubscribeProduct = onSnapshot(productRef, (docSnap) => {
          if (docSnap.exists()) {
            const productData = { id: docSnap.id, ...docSnap.data() } as any;
            setProduct(productData);
            
            // Set initial variant if not already selected
            if (productData.variants && productData.variants.length > 0 && !selectedVariant) {
              setSelectedVariant(productData.variants[0]);
            }

            // Load related products only once or when category changes
            if (productData.category) {
              const relQuery = query(
                collection(db, 'users', actualOwnerId, 'inventory'),
                where('category', '==', productData.category),
                limit(5)
              );
              getDocs(relQuery).then(relSnap => {
                setRelatedProducts(relSnap.docs
                  .map(d => ({ id: d.id, ...d.data() }))
                  .filter(p => p.id !== productId)
                  .slice(0, 4)
                );
              });
            }

            // Load Reviews
            const reviewsQuery = query(
              collection(db, 'users', actualOwnerId, 'inventory', productId, 'reviews'),
              limit(10)
            );
            getDocs(reviewsQuery).then(reviewsSnap => {
              setReviews(reviewsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
            });

            setLoading(false);
          } else {
            // Fallback 1: Try legacy products
            getDoc(doc(db, 'users', actualOwnerId, 'products', productId)).then(legacyDoc => {
              if (legacyDoc.exists()) {
                const legacyData = { id: legacyDoc.id, ...legacyDoc.data() };
                setProduct(legacyData);
                setLoading(false);
              } else {
                // Fallback 2: Try POS products
                getDoc(doc(db, 'posProducts', productId)).then(posDoc => {
                  if (posDoc.exists()) {
                    const d = posDoc.data();
                    const posData = {
                      id: posDoc.id,
                      ...d,
                      price: parseFloat(d.price || '0'),
                      stock: parseInt(d.stock || '0'),
                      quantity: parseInt(d.stock || '0'),
                      minOrderQuantity: d.minOrderQuantity ? parseInt(d.minOrderQuantity) : 1,
                      maxOrderQuantity: d.maxOrderQuantity ? parseInt(d.maxOrderQuantity) : null,
                      imageUrl: d.image || d.imageUrl || ''
                    };
                    setProduct(posData);
                    setLoading(false);
                  } else {
                    setNotFound(true);
                    setLoading(false);
                  }
                });
              }
            });
          }
        }, (error) => {
          console.error("Error listening to product:", error);
          setLoading(false);
        });

      } catch (error) {
        console.error("Error loading product data:", error);
        setLoading(false);
      }
    };

    if (ownerId && productId) {
      loadData();
    }

    return () => {
      if (unsubscribeProduct) unsubscribeProduct();
    };
  }, [ownerId, productId, pageId, slug, router, selectedVariant]);

  // Load cart from localStorage
  useEffect(() => {
    if (!ownerId) return;
    const savedCart = localStorage.getItem(`cart_${ownerId}`);
    if (savedCart) setCart(JSON.parse(savedCart));
    setHasLoadedCart(true);
  }, [ownerId]);

  // Save cart to localStorage
  useEffect(() => {
    if (ownerId && hasLoadedCart) {
      localStorage.setItem(`cart_${ownerId}`, JSON.stringify(cart));
    }
  }, [cart, ownerId, hasLoadedCart]);

  // Sticky add-to-cart bar
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setStickyVisible(!entry.isIntersecting),
      { threshold: 0 }
    );
    if (addToCartRef.current) observer.observe(addToCartRef.current);
    return () => observer.disconnect();
  }, [addToCartRef]);

  const effectiveMin = parseInt((selectedVariant?.minOrderQuantity) || product?.minOrderQuantity || '1');
  const currentQuantity = parseInt(selectedVariant ? (selectedVariant.quantity || '0') : (product?.quantity || product?.stock || '0'));
  const currentPrice = selectedVariant?.price ? parseFloat(selectedVariant.price) : (product?.price || 0);
  const effectiveMaxOrder = (selectedVariant?.maxOrderQuantity) || product?.maxOrderQuantity ? parseInt((selectedVariant?.maxOrderQuantity) || product?.maxOrderQuantity) : null;
  const effectiveMaxStock = currentQuantity || 999;
  const effectiveMax = effectiveMaxOrder && effectiveMaxOrder < effectiveMaxStock ? effectiveMaxOrder : effectiveMaxStock;
  const images = product?.imageUrls && product?.imageUrls.length > 0 
    ? product.imageUrls 
    : [product?.imageUrl || 'https://placehold.co/800x800?text=Premium+Product'];

  // Initialize quantity to effectiveMin once product loads
  useEffect(() => {
    if (product && quantity === 0) {
      setQuantity(Math.min(effectiveMin, effectiveMax));
    }
  }, [product, effectiveMin, effectiveMax, quantity]);

  // Sync quantity with effectiveMin if it's too low, but don't exceed effectiveMax
  useEffect(() => {
    if (quantity === 0) return; // Wait for initialization
    const min = Math.min(effectiveMin, effectiveMax);
    if (quantity < min) {
      setQuantity(min);
    } else if (quantity > effectiveMax && effectiveMax > 0) {
      setQuantity(effectiveMax);
    }
  }, [effectiveMin, effectiveMax, quantity]);

  const displayQty = quantity;
  const isStockBelowMin = effectiveMin > effectiveMax && effectiveMax > 0;

  const handleShare = (platform: string) => {
    const url = window.location.href;
    const text = `Check out ${product?.name}`;
    if (platform === 'whatsapp') window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`, '_blank');
    else if (platform === 'twitter') window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank');
    else if (platform === 'copy') { navigator.clipboard.writeText(url); toast.success('Link copied to clipboard!'); }
  };

  const addToCart = () => {
    if (!product) return;
    
    // Prefer variant-level min/max if set, fall back to product-level
    const minQty = (selectedVariant?.minOrderQuantity) || product.minOrderQuantity || 1;
    let maxQuantity = selectedVariant ? (selectedVariant.quantity || 0) : (product.quantity || 0);
    const maxOrderLimit = (selectedVariant?.maxOrderQuantity) || product.maxOrderQuantity;
    if (maxOrderLimit && maxOrderLimit < maxQuantity) {
      maxQuantity = maxOrderLimit;
    }

    if (quantity > maxQuantity) {
      toast.error(`Only ${maxQuantity} items allowed for purchase`);
      return;
    }

    if (quantity < minQty) {
      toast.error(`Minimum order quantity is ${minQty}`);
      return;
    }

    const cartItemId = selectedVariant ? `${product.id}-${selectedVariant.id}` : product.id;
    const existingItem = cart.find(item => item.productId === cartItemId);
    const itemPrice = selectedVariant?.price ? parseFloat(selectedVariant.price) : (product.price || 0);
    const itemName = selectedVariant ? `${product.name} (${selectedVariant.name})` : product.name;
    
    let newCart;
    if (existingItem) {
      const newTotalQuantity = existingItem.quantity + quantity;
      if (newTotalQuantity > maxQuantity) {
        toast.error(`You cannot add more than ${maxQuantity} of this item to your cart.`);
        return;
      }
      
      newCart = cart.map(item =>
        item.productId === cartItemId
          ? { 
              ...item, 
              quantity: newTotalQuantity, 
              total: newTotalQuantity * itemPrice,
              minOrderQuantity: effectiveMin,
              maxOrderQuantity: effectiveMaxOrder,
              stockQuantity: currentQuantity,
              taxPercentage: product.taxPercentage || pageConfig?.taxPercentage || 0
            }
          : item
      );
    } else {
      newCart = [...cart, {
        productId: cartItemId,
        productName: itemName,
        price: itemPrice,
        quantity: quantity,
        total: quantity * itemPrice,
        imageUrl: product.imageUrls?.[0] || product.imageUrl || null,
        variantName: selectedVariant?.name || null,
        originalProductId: product.id,
        taxPercentage: product.taxPercentage || pageConfig?.taxPercentage || 0,
        minOrderQuantity: effectiveMin,
        maxOrderQuantity: effectiveMaxOrder,
        stockQuantity: currentQuantity,
        source: product.source || (product.sourceKey ? `pos_${ownerId}` : null)
      }];
    }
    
    setCart(newCart);
    localStorage.setItem(`cart_${resolvedOwnerId || ownerId}`, JSON.stringify(newCart));
    toast.success(`Added ${quantity} item(s) to cart`);
  };

  const handleSubmittingReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
        toast.error("Please sign in to leave a review");
        return;
    }
    
    setIsSubmittingReview(true);
    try {
        const reviewData = {
            userId: user.uid,
            userName: user.displayName || 'Anonymous Customer',
            rating: userRating,
            comment: userComment,
            createdAt: new Date().toISOString(),
            verified: true // In a real app, check order history
        };

        await setDoc(doc(collection(db, 'users', resolvedOwnerId || ownerId, 'inventory', productId, 'reviews')), reviewData);
        setReviews([reviewData, ...reviews]);
        setUserComment('');
        toast.success("Review submitted! Thank you for your feedback.");
    } catch (error) {
        console.error("Error submitting review:", error);
        toast.error("Failed to submit review");
    } finally {
        setIsSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-muted-foreground animate-pulse font-bold tracking-widest uppercase text-xs">Authenticating Collection...</p>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const primaryColor = pageConfig?.theme?.primaryColor || '#3B82F6';
  
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-gray-950 font-sans pb-20">
      <StoreHeader 
        ownerId={ownerId} 
        storeName={pageConfig?.name || "Store"} 
        cartCount={cart.reduce((s, i) => s + i.quantity, 0)}
        primaryColor={primaryColor}
        logoUrl={pageConfig?.logoUrl}
        showName={pageConfig?.showNameInHeader}
        slug={slug}
      />

      {/* Sticky Add to Cart Bar */}
      <AnimatePresence>
        {stickyVisible && product && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl border-t border-border shadow-2xl shadow-black/10 px-4 py-4"
          >
            <div className="container mx-auto max-w-5xl flex items-center gap-4">
              <img
                src={images[0]}
                alt={product.name}
                className="h-14 w-14 rounded-2xl object-cover border border-border shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="font-black text-sm truncate">{product.name}</p>
                <p className="font-black text-lg" style={{ color: primaryColor }}>${currentPrice.toFixed(2)}</p>
              </div>
              <Button
                className="h-12 px-8 rounded-2xl font-black text-sm shadow-lg text-white shrink-0"
                style={{ backgroundColor: primaryColor }}
                onClick={addToCart}
                disabled={currentQuantity <= 0}
              >
                <ShoppingCart className="mr-2 h-5 w-5" />
                {currentQuantity <= 0 ? 'Sold Out' : 'Add to Cart'}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="container mx-auto px-4 pt-24 sm:pt-32 lg:pt-40">
        {/* Breadcrumbs & Back */}
        <button 
          onClick={() => router.back()}
          className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors mb-8 group"
        >
          <div className="p-2 rounded-full bg-white dark:bg-gray-900 shadow-sm border border-border group-hover:bg-primary/5 group-hover:border-primary/20">
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          </div>
          Back to Store
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-20">
          {/* Product Images */}
          <div className="space-y-6">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative aspect-square rounded-3xl sm:rounded-[3rem] overflow-hidden bg-white dark:bg-gray-900 shadow-2xl border border-white/20"
            >
              <AnimatePresence mode="wait">
                <motion.img 
                  key={selectedImage}
                  src={images[selectedImage]} 
                  alt={product.name} 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5 }}
                  className="w-full h-full object-cover"
                />
              </AnimatePresence>
              
              {product.featured && (
                <div className="absolute top-8 left-8">
                  <Badge className="bg-yellow-400 text-yellow-950 px-5 py-2 rounded-full font-black border-none shadow-2xl scale-110">
                    FEATURED ITEM
                  </Badge>
                </div>
              )}
            </motion.div>

            {images.length > 1 && (
              <div className="flex gap-2 sm:gap-4 overflow-x-auto py-4 px-2 no-scrollbar">
                {images.map((img: string, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(idx)}
                    className={cn(
                      "relative w-24 h-24 rounded-3xl overflow-hidden border-4 transition-all flex-shrink-0 shadow-lg",
                      selectedImage === idx ? "border-primary scale-105 shadow-primary/20" : "border-transparent opacity-50 hover:opacity-100"
                    )}
                  >
                    <img src={img} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="flex flex-col">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <Badge variant="outline" className="px-5 py-2 rounded-full uppercase tracking-[0.2em] text-[10px] font-black border-primary/20 bg-primary/5 text-primary shadow-sm">
                  {product.category || 'Limited Edition'}
                </Badge>
                {currentQuantity <= 0 ? (
                  <Badge className="bg-red-500 text-white border-none px-5 py-2 rounded-full font-black shadow-xl uppercase tracking-[0.2em] text-[10px]">
                    SOLD OUT
                  </Badge>
                ) : (
                  <Badge 
                    className={cn(
                      "px-5 py-2 rounded-full font-black shadow-sm uppercase tracking-[0.2em] text-[10px] border-none",
                      currentQuantity < 5 ? "bg-amber-500 text-white" : "bg-emerald-500 text-white"
                    )}
                  >
                    {currentQuantity < 5 ? 'LOW STOCK' : 'IN STOCK'}
                  </Badge>
                )}
                {effectiveMin > 1 && (
                  <Badge className="bg-blue-500 text-white border-none px-5 py-2 rounded-full font-black shadow-xl uppercase tracking-[0.2em] text-[10px]">
                    MIN ORDER: {effectiveMin}
                  </Badge>
                )}
                {effectiveMaxOrder && (
                  <Badge className="bg-slate-700 text-white border-none px-5 py-2 rounded-full font-black shadow-xl uppercase tracking-[0.2em] text-[10px]">
                    LIMIT: {effectiveMaxOrder}
                  </Badge>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-7xl font-black mb-4 sm:mb-6 tracking-tight leading-[1.1] bg-clip-text text-transparent bg-gradient-to-br from-foreground to-foreground/70">
                {product.name}
              </h1>

              <div className="flex items-center gap-8 mb-8">
                <div className="flex flex-col">
                   <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Price</p>
                   <span className="text-4xl sm:text-5xl font-black" style={{ color: primaryColor }}>
                     ${currentPrice.toFixed(2)}
                   </span>
                </div>
                <div className="h-10 sm:h-12 w-px bg-border" />
                <div className="flex flex-col">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Reviews</p>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                    <span className="text-sm font-black text-foreground ml-2">4.9/5</span>
                  </div>
                </div>
              </div>

              <div className="prose prose-lg sm:prose-xl prose-slate dark:prose-invert max-w-none mb-10 text-muted-foreground leading-relaxed">
                <ReactMarkdown>
                  {product.description || "Experience the absolute pinnacle of artisanal craftsmanship. Every detail of this piece has been meticulously refined to offer an unparalleled sensory experience, blending timeless aesthetics with modern durability."}
                </ReactMarkdown>
              </div>

              {/* Variants / Models */}
              {product.variants && product.variants.length > 0 && (
                <div className="mb-10">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Select Model</h3>
                    <span className="text-xs font-bold text-muted-foreground">{product.variants.length} options available</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {product.variants.map((variant: any, vIdx: number) => {
                      const isSelected = selectedVariant?.id === variant.id;
                      const variantLabel = variant.name || `Model ${vIdx + 1}`;
                      return (
                        <button
                          key={variant.id}
                          onClick={() => {
                            setSelectedVariant(variant);
                            // Reset qty to this variant's min order qty
                            const varMin = variant.minOrderQuantity || product.minOrderQuantity || 1;
                            setQuantity(varMin);
                          }}
                          className={cn(
                            "relative flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 h-20 sm:h-24 w-full px-3 transition-all duration-200 overflow-hidden",
                            isSelected
                              ? "border-transparent shadow-xl scale-[1.02] text-white"
                              : "border-border bg-white hover:border-primary/50 hover:bg-primary/5"
                          )}
                          style={isSelected ? { backgroundColor: primaryColor } : {}}
                        >
                          {isSelected && (
                            <span className="absolute top-2 right-2 w-4 h-4 bg-white/30 rounded-full flex items-center justify-center">
                              <CheckCircle2 className="h-3 w-3 text-white" />
                            </span>
                          )}
                          <span className={cn(
                            "text-[11px] sm:text-xs font-black uppercase tracking-widest w-full text-center leading-tight line-clamp-2",
                            isSelected ? "text-white" : "text-slate-800"
                          )}>
                            {variantLabel}
                          </span>
                          <span className={cn(
                            "text-sm sm:text-base font-black tracking-tight",
                            isSelected ? "text-white/80" : "text-slate-500"
                          )}>
                            ${parseFloat(variant.price || '0').toFixed(2)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Purchase Section */}
              <div ref={addToCartRef} className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-2xl rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] border border-white/50 dark:border-white/10 mb-8 relative overflow-hidden group">
                <div className="absolute -top-32 -right-32 w-64 h-64 opacity-20 group-hover:opacity-30 transition-opacity duration-700 blur-[60px] rounded-full pointer-events-none" style={{ backgroundColor: primaryColor }} />

                <div className="flex flex-col xl:flex-row items-stretch xl:items-center gap-4 mb-8">
                  <div className="flex items-center bg-gray-100/80 dark:bg-gray-800/80 rounded-2xl p-1.5 border border-border/50 xl:w-40 w-full justify-between shadow-inner">
                    {effectiveMin !== effectiveMax && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-12 w-12 rounded-xl hover:bg-white dark:hover:bg-gray-700 shadow-sm transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                        onClick={() => setQuantity(Math.max(Math.min(effectiveMin, effectiveMax), displayQty - 1))}
                        disabled={displayQty <= Math.min(effectiveMin, effectiveMax)}
                      >
                        <Minus className="h-5 w-5" />
                      </Button>
                    )}
                    <span className="w-12 text-center text-xl font-black">
                      {displayQty}
                    </span>
                    {effectiveMin !== effectiveMax && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-12 w-12 rounded-xl hover:bg-white dark:hover:bg-gray-700 shadow-sm transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                        onClick={() => setQuantity(Math.min(effectiveMax, displayQty + 1))}
                        disabled={displayQty >= effectiveMax}
                      >
                        <Plus className="h-5 w-5" />
                      </Button>
                    )}
                  </div>

                  <div className="flex gap-3 flex-1">
                    <Button 
                      className="flex-1 h-16 rounded-2xl text-lg font-black shadow-xl hover:shadow-primary/40 transition-all duration-300 hover:scale-[1.02] active:scale-95 text-white"
                      style={{ backgroundColor: primaryColor }}
                      onClick={addToCart}
                      disabled={currentQuantity <= 0}
                    >
                      <ShoppingCart className="mr-3 h-6 w-6 transition-transform group-hover:-rotate-12" />
                      {currentQuantity <= 0 ? 'SOLD OUT' : 'ADD TO CART'}
                    </Button>
                    <Button
                      variant="outline"
                      className={cn("h-16 w-16 rounded-2xl border-2 shrink-0 transition-all", isWishlisted && "border-red-400 bg-red-50 dark:bg-red-900/20")}
                      onClick={() => { setIsWishlisted(!isWishlisted); toast.success(isWishlisted ? 'Removed from wishlist' : 'Saved to wishlist ❤️'); }}
                    >
                      <Heart className={cn("h-6 w-6 transition-all", isWishlisted ? "fill-red-500 text-red-500" : "text-muted-foreground")} />
                    </Button>
                  </div>
                </div>

                {/* Benefits */}
                <div className="grid grid-cols-2 gap-4 pt-6 border-t border-border/50">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-green-500/10"><ShieldCheck className="h-5 w-5 text-green-600 dark:text-green-400" /></div>
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Buyer Protection</span>
                  </div>
                  <div className="flex items-center gap-3">
                     <div className="p-2.5 rounded-xl bg-blue-500/10"><Truck className="h-5 w-5 text-blue-600 dark:text-blue-400" /></div>
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Fast Dispatch</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-orange-500/10"><RotateCcw className="h-5 w-5 text-orange-600 dark:text-orange-400" /></div>
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Easy Returns</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-purple-500/10"><CheckCircle2 className="h-5 w-5 text-purple-600 dark:text-purple-400" /></div>
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Verified Authentic</span>
                  </div>
                </div>
              </div>

              {/* Social Share */}
              <div className="flex items-center gap-3 mb-8">
                <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">Share</span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="rounded-xl h-10 px-4 gap-2 font-bold text-sm hover:bg-green-50 hover:border-green-400 hover:text-green-700 transition-all" onClick={() => handleShare('whatsapp')}>
                    <MessageCircle className="h-4 w-4" /> WhatsApp
                  </Button>
                  <Button variant="outline" size="sm" className="rounded-xl h-10 px-4 gap-2 font-bold text-sm hover:bg-sky-50 hover:border-sky-400 hover:text-sky-700 transition-all" onClick={() => handleShare('twitter')}>
                    <Twitter className="h-4 w-4" /> Twitter
                  </Button>
                  <Button variant="outline" size="sm" className="rounded-xl h-10 px-4 gap-2 font-bold text-sm hover:bg-slate-100 transition-all" onClick={() => handleShare('copy')}>
                    <Copy className="h-4 w-4" /> Copy Link
                  </Button>
                </div>
              </div>

              {/* Accordion: Specs, Shipping, Returns */}
              <div className="space-y-3 mb-8">
                {[
                  {
                    id: 'specs',
                    icon: <Tag className="h-5 w-5" />,
                    title: 'Product Details',
                    content: (
                      <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                        {product.sku && <><span className="text-muted-foreground font-medium">SKU</span><span className="font-bold">{product.sku}</span></>}
                        {product.weight && <><span className="text-muted-foreground font-medium">Weight</span><span className="font-bold">{product.weight}</span></>}
                        {product.unit && <><span className="text-muted-foreground font-medium">Unit</span><span className="font-bold capitalize">{product.unit}</span></>}
                        {product.category && <><span className="text-muted-foreground font-medium">Category</span><span className="font-bold">{product.category}</span></>}
                        {product.shelfLocation && <><span className="text-muted-foreground font-medium">Origin</span><span className="font-bold">{product.shelfLocation}</span></>}
                        <span className="text-muted-foreground font-medium">Availability</span>
                        <span className={cn("font-bold", currentQuantity > 0 ? 'text-green-600' : 'text-red-500')}>{currentQuantity > 0 ? `In Stock (${currentQuantity} units)` : 'Out of Stock'}</span>
                      </div>
                    )
                  },
                  {
                    id: 'shipping',
                    icon: <Truck className="h-5 w-5" />,
                    title: 'Shipping Information',
                    content: (
                      <div className="space-y-3 text-sm">
                        <div className="flex items-start gap-3"><Zap className="h-4 w-4 text-yellow-500 mt-0.5 shrink-0" /><div><p className="font-bold">Express Shipping</p><p className="text-muted-foreground">2–3 business days. Order before 2PM for same-day dispatch.</p></div></div>
                        <div className="flex items-start gap-3"><Globe className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" /><div><p className="font-bold">International Delivery</p><p className="text-muted-foreground">We ship worldwide. Delivery times vary by destination (7–14 business days).</p></div></div>
                        <div className="flex items-start gap-3"><Clock className="h-4 w-4 text-purple-500 mt-0.5 shrink-0" /><div><p className="font-bold">Processing Time</p><p className="text-muted-foreground">Orders are processed within 1–2 business days after payment confirmation.</p></div></div>
                      </div>
                    )
                  },
                  {
                    id: 'returns',
                    icon: <RotateCcw className="h-5 w-5" />,
                    title: 'Returns & Exchanges',
                    content: (
                      <div className="space-y-3 text-sm">
                        <div className="flex items-start gap-3"><CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" /><div><p className="font-bold">30-Day Return Window</p><p className="text-muted-foreground">Items can be returned within 30 days of delivery, unused and in original packaging.</p></div></div>
                        <div className="flex items-start gap-3"><CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" /><div><p className="font-bold">Free Returns</p><p className="text-muted-foreground">Return shipping is on us for defective or incorrect items.</p></div></div>
                        <div className="flex items-start gap-3"><CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" /><div><p className="font-bold">Easy Exchange</p><p className="text-muted-foreground">Need a different size or model? We'll arrange an exchange quickly.</p></div></div>
                      </div>
                    )
                  }
                ].map(({ id, icon, title, content }) => (
                  <div key={id} className="border border-border/60 rounded-2xl overflow-hidden">
                    <button
                      className="w-full flex items-center justify-between p-5 hover:bg-muted/30 transition-colors"
                      onClick={() => setOpenAccordion(openAccordion === id ? null : id)}
                    >
                      <div className="flex items-center gap-3 font-bold text-sm">
                        <span className="text-muted-foreground">{icon}</span>
                        {title}
                      </div>
                      {openAccordion === id ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                    </button>
                    <AnimatePresence>
                      {openAccordion === id && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 pb-5 pt-1 border-t border-border/40">{content}</div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>

              {/* Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="p-8 rounded-[2rem] bg-foreground/[0.02] border border-border/30 backdrop-blur-sm">
                   <div className="flex items-center gap-5">
                     <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-xl">
                       <Package className="h-7 w-7 text-primary" style={{ color: primaryColor }} />
                     </div>
                     <div>
                       <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Catalog SKU</p>
                       <p className="text-lg font-black">{product.sku || 'BLZ-ARCH-001'}</p>
                     </div>
                   </div>
                </div>
                <div className="p-8 rounded-[2rem] bg-foreground/[0.02] border border-border/30 backdrop-blur-sm">
                   <div className="flex items-center gap-5">
                     <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-xl">
                       <Share2 className="h-7 w-7 text-primary" style={{ color: primaryColor }} />
                     </div>
                     <div>
                       <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Inventory Level</p>
                       <p className="text-lg font-black">{(product.quantity || 0) > 0 ? `${product.quantity} Verified Units` : 'Reservation Mandatory'}</p>
                     </div>
                   </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="mt-24 sm:mt-32">
          {/* Section Header */}
          <div className="flex items-end justify-between mb-12 pb-8 border-b border-border/40">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.3em] mb-2" style={{ color: primaryColor }}>Social Proof</p>
              <h2 className="text-4xl sm:text-5xl font-black tracking-tight">Customer Reviews</h2>
            </div>
            <Badge variant="outline" className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-full border-border/50 text-sm font-bold">
              <CheckCircle2 className="h-4 w-4 text-green-500" /> All Verified
            </Badge>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 lg:gap-12">
            {/* Left: Score + Write Review */}
            <div className="lg:col-span-2 space-y-6">

              {/* Score Card */}
              <div className="relative rounded-3xl overflow-hidden p-8 text-white" style={{ background: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}aa)` }}>
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_top_right,white,transparent)]" />
                <div className="relative">
                  <div className="flex items-end gap-4 mb-6">
                    <span className="text-8xl font-black leading-none">
                      {reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '5.0'}
                    </span>
                    <div className="mb-2">
                      <div className="flex gap-1 mb-1">
                        {[1,2,3,4,5].map(s => <Star key={s} className="h-5 w-5 fill-white text-white" />)}
                      </div>
                      <p className="text-white/80 text-sm font-bold">{reviews.length} verified reviews</p>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {[5, 4, 3, 2, 1].map((rating) => {
                      const count = reviews.filter(r => r.rating === rating).length;
                      const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : rating === 5 ? 100 : 0;
                      return (
                        <div key={rating} className="flex items-center gap-3">
                          <span className="text-xs font-black text-white/70 w-3 shrink-0">{rating}</span>
                          <div className="flex-1 h-1.5 bg-white/20 rounded-full overflow-hidden">
                            <motion.div
                              className="h-full bg-white rounded-full"
                              initial={{ width: 0 }}
                              animate={{ width: `${percentage}%` }}
                              transition={{ duration: 0.8, delay: (5 - rating) * 0.1 }}
                            />
                          </div>
                          <span className="text-xs text-white/60 w-4 font-bold shrink-0">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Write a Review Card */}
              <div className="rounded-3xl bg-white dark:bg-gray-900 border border-border/50 shadow-sm p-7">
                <div className="flex items-center gap-3 mb-5">
                  <div className="p-2.5 rounded-2xl" style={{ backgroundColor: `${primaryColor}15` }}>
                    <Star className="h-5 w-5" style={{ color: primaryColor }} />
                  </div>
                  <div>
                    <h3 className="font-black text-base">Share Your Experience</h3>
                    <p className="text-xs text-muted-foreground">Help others make confident choices</p>
                  </div>
                </div>
                
                {!user ? (
                  <div className="text-center py-4 space-y-4">
                    <div className="w-16 h-16 rounded-full bg-muted/60 flex items-center justify-center mx-auto mb-2">
                      <Heart className="h-7 w-7 text-muted-foreground/50" />
                    </div>
                    <p className="text-sm text-muted-foreground font-medium">Sign in to leave a verified review</p>
                    <CustomerLoginDialog
                      ownerId={ownerId}
                      trigger={(
                        <Button className="w-full h-12 font-black rounded-2xl text-white" style={{ backgroundColor: primaryColor }}>
                          Sign In & Review
                        </Button>
                      )}
                    />
                  </div>
                ) : (
                  <form onSubmit={handleSubmittingReview} className="space-y-4">
                    <div>
                      <p className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-3">Your Rating</p>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button 
                            key={s} 
                            type="button" 
                            onClick={() => setUserRating(s)}
                            className="transition-all active:scale-90 hover:scale-110"
                          >
                            <Star className={cn("h-8 w-8 transition-colors", userRating >= s ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30 hover:text-yellow-300")} />
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea 
                      placeholder="What did you love about this product? How was the quality, shipping, packaging?"
                      className="w-full min-h-[110px] rounded-2xl p-4 bg-muted/30 border border-border/50 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm transition-all resize-none"
                      value={userComment}
                      onChange={(e) => setUserComment(e.target.value)}
                      required
                    />
                    <Button 
                      type="submit" 
                      className="w-full h-12 text-white font-black rounded-2xl shadow-lg transition-all hover:shadow-primary/30 hover:scale-[1.01]" 
                      style={{ backgroundColor: primaryColor }}
                      disabled={issubmittingReview}
                    >
                      {issubmittingReview ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <><CheckCircle2 className="h-4 w-4 mr-2" /> Submit Verified Review</>
                      )}
                    </Button>
                  </form>
                )}
              </div>
            </div>

            {/* Right: Reviews List */}
            <div className="lg:col-span-3 space-y-5">
              {reviews.length === 0 ? (
                <div className="h-full min-h-[400px] flex flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-muted/30 to-muted/10 border border-dashed border-border/60">
                  <div className="flex gap-1 mb-6">
                    {[1,2,3,4,5].map(s => <Star key={s} className="h-8 w-8 text-yellow-300/40 fill-yellow-300/40" />)}
                  </div>
                  <p className="text-xl font-black text-foreground/30 mb-2">No Reviews Yet</p>
                  <p className="text-sm text-muted-foreground/60">Be the first to share your experience!</p>
                </div>
              ) : (
                reviews.map((review, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.08 }}
                    className="group p-6 rounded-3xl bg-white dark:bg-gray-900 shadow-sm border border-border/40 hover:border-border hover:shadow-md transition-all duration-300 relative"
                  >
                    <div className="flex items-start justify-between mb-5">
                      <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-2xl flex items-center justify-center font-black text-lg text-white shadow-md shrink-0" style={{ background: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}bb)` }}>
                          {review.userName[0].toUpperCase()}
                        </div>
                        <div>
                          <h4 className="font-black text-base leading-tight">{review.userName}</h4>
                          <p className="text-xs text-muted-foreground mt-0.5">{new Date(review.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</p>
                        </div>
                      </div>
                      {review.verified && (
                        <Badge className="bg-green-500/10 text-green-600 dark:text-green-400 border-none px-3 py-1.5 font-black text-[9px] uppercase tracking-widest rounded-xl shrink-0">
                          <CheckCircle2 className="h-3 w-3 mr-1" /> Verified
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-1 mb-4">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className={cn("h-4 w-4", review.rating >= s ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/20")} />
                      ))}
                      <span className="ml-2 text-xs font-bold text-muted-foreground">{review.rating}/5</span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{review.comment}</p>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Discovery Section */}
        {relatedProducts.length > 0 && (
          <div className="mt-40">
            <div className="flex items-end justify-between mb-16 border-b border-border/50 pb-8">
              <div>
                <Badge className="mb-4 bg-primary/10 text-primary border-none font-black uppercase tracking-[0.3em] text-[9px] px-4 py-1.5">The Curation</Badge>
                <h2 className="text-5xl font-black tracking-tighter">You May Also Like</h2>
              </div>
              <Button variant="ghost" className="font-extrabold text-sm tracking-widest uppercase hover:bg-transparent hover:text-primary transition-colors" onClick={() => router.push(`/store/${ownerId}/${slug}`)}>
                Explore All Collection <ArrowLeft className="ml-3 h-5 w-5 rotate-180" />
              </Button>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12">
              {relatedProducts.map((p) => (
                <motion.div
                  key={p.id}
                  whileHover={{ y: -15 }}
                  className="group cursor-pointer"
                  onClick={() => router.push(`/store/${ownerId}/${slug}/product/${p.id}?pageId=${pageId}`)}
                >
                  <div className="relative aspect-[3/4] rounded-[2.5rem] overflow-hidden mb-8 shadow-2xl transition-all duration-500 group-hover:shadow-primary/20">
                    <img 
                      src={p.imageUrl || p.imageUrls?.[0] || 'https://placehold.co/400x533?text=Product'} 
                      alt={p.name} 
                      className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end justify-center pb-8 p-4 text-center">
                       <span className="text-white text-[10px] font-black tracking-[0.3em] uppercase bg-white/20 backdrop-blur-md px-6 py-3 rounded-full border border-white/20">View Collection</span>
                    </div>
                  </div>
                  <div className="px-4">
                    <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-2" style={{ color: primaryColor }}>{p.category || 'Luxury'}</p>
                    <h3 className="font-black text-xl mb-2 group-hover:text-primary transition-colors">{p.name}</h3>
                    <p className="text-2xl font-black" style={{ color: primaryColor }}>${p.price?.toFixed(2)}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
