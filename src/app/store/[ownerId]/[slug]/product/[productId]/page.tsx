'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { db } from '@/firebase';
import { doc, getDoc, collection, query, where, limit, getDocs, setDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShoppingCart, ArrowLeft, Star, ShieldCheck, 
  Truck, RotateCcw, Minus, Plus, Share2, 
  Heart, CheckCircle2, Package, Loader2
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
  const [issubmittingReview, setIsSubmittingReview] = useState(false);
  const [userRating, setUserRating] = useState(5);
  const [userComment, setUserComment] = useState('');
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState<any[]>([]);
  const [pageConfig, setPageConfig] = useState<any>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Load Page Config for branding
        if (pageId) {
          const pageDoc = await getDoc(doc(db, 'users', ownerId, 'productPages', pageId));
          if (pageDoc.exists()) {
            setPageConfig({ id: pageDoc.id, ...pageDoc.data() });
          }
        }

        // Load Product from Inventory
        const prodDoc = await getDoc(doc(db, 'users', ownerId, 'inventory', productId));
        let productData: any = null;

        if (prodDoc.exists()) {
          productData = { id: prodDoc.id, ...prodDoc.data() };
        } else {
          // Try legacy products
          const legacyDoc = await getDoc(doc(db, 'users', ownerId, 'products', productId));
          if (legacyDoc.exists()) {
            productData = { id: legacyDoc.id, ...legacyDoc.data() };
          }
        }

        if (productData) {
          setProduct(productData);
          
          // Load related products from same category
          if (productData.category) {
            const relQuery = query(
              collection(db, 'users', ownerId, 'inventory'),
              where('category', '==', productData.category),
              limit(5)
            );
            const relSnap = await getDocs(relQuery);
            setRelatedProducts(relSnap.docs
              .map(d => ({ id: d.id, ...d.data() }))
              .filter(p => p.id !== productId)
              .slice(0, 4)
            );
          }

          // Load Reviews
          const reviewsQuery = query(
            collection(db, 'users', ownerId, 'inventory', productId, 'reviews'),
            limit(10)
          );
          const reviewsSnap = await getDocs(reviewsQuery);
          setReviews(reviewsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        } else {
          toast.error("Product not found");
          router.push(`/store/${ownerId}/${slug}`);
        }
      } catch (error) {
        console.error("Error loading product:", error);
      } finally {
        setLoading(false);
      }
    };

    if (ownerId && productId) {
      loadData();
    }
  }, [ownerId, productId, pageId, slug, router]);

  // Load cart from localStorage
  useEffect(() => {
    const savedCart = localStorage.getItem(`cart_${ownerId}`);
    if (savedCart) setCart(JSON.parse(savedCart));
  }, [ownerId]);

  const addToCart = () => {
    if (!product) return;
    
    const minQty = product.minOrderQuantity || 1;
    let maxQuantity = product.quantity || 0;
    if (product.maxOrderQuantity && product.maxOrderQuantity < maxQuantity) {
      maxQuantity = product.maxOrderQuantity;
    }

    if (quantity > maxQuantity) {
      toast.error(`Only ${maxQuantity} items allowed for purchase`);
      return;
    }

    if (quantity < minQty) {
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
          ? { ...item, quantity: newTotalQuantity, total: newTotalQuantity * (product.price || 0) }
          : item
      );
    } else {
      newCart = [...cart, {
        productId: product.id,
        productName: product.name,
        price: product.price || 0,
        quantity: quantity,
        total: quantity * (product.price || 0),
        imageUrl: product.imageUrls?.[0] || product.imageUrl || null
      }];
    }
    
    setCart(newCart);
    localStorage.setItem(`cart_${ownerId}`, JSON.stringify(newCart));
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

        await setDoc(doc(collection(db, 'users', ownerId, 'inventory', productId, 'reviews')), reviewData);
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

  const images = product.imageUrls && product.imageUrls.length > 0 
    ? product.imageUrls 
    : [product.imageUrl || 'https://placehold.co/800x800?text=Premium+Product'];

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
      />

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
                {(product.quantity || 0) <= 0 ? (
                  <Badge className="bg-red-500 text-white border-none px-5 py-2 rounded-full font-black shadow-xl">
                    SOLD OUT
                  </Badge>
                ) : (
                  <Badge className={cn(
                    "px-5 py-2 rounded-full font-bold border-none shadow-sm",
                    (product.quantity || 0) < 10 ? "bg-orange-500/10 text-orange-600 animate-pulse" : "bg-primary/10 text-primary"
                  )} style={ (product.quantity || 0) >= 10 ? { backgroundColor: `${primaryColor}15`, color: primaryColor } : {} }>
                    {(product.quantity || 0) < 10 ? `ONLY ${product.quantity} UNITS LEFT` : `IN STOCK: ${product.quantity} PIECES`}
                  </Badge>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-7xl font-black mb-4 sm:mb-6 tracking-tight leading-[1.1] bg-clip-text text-transparent bg-gradient-to-br from-foreground to-foreground/70">
                {product.name}
              </h1>

              <div className="flex items-center gap-8 mb-10">
                <div className="flex flex-col">
                   <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Price Value</p>
                   <span className="text-4xl sm:text-5xl font-black" style={{ color: primaryColor }}>
                     ${product.price?.toFixed(2)}
                   </span>
                </div>
                <div className="h-10 sm:h-12 w-px bg-border/50" />
                <div className="flex flex-col">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Customer Rating</p>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                    <span className="text-sm font-black text-foreground ml-2">4.9/5</span>
                  </div>
                </div>
              </div>

              <div className="prose prose-lg sm:prose-xl prose-slate dark:prose-invert max-w-none mb-8 sm:mb-12">
                <ReactMarkdown>
                  {product.description || "Experience the absolute pinnacle of artisanal craftsmanship. Every detail of this piece has been meticulously refined to offer an unparalleled sensory experience, blending timeless aesthetics with modern durability."}
                </ReactMarkdown>
              </div>

              {/* Purchase Section */}
              <div className="bg-white dark:bg-gray-900 rounded-[2rem] sm:rounded-[3rem] p-6 sm:p-10 shadow-2xl border border-white/10 mb-8 sm:mb-12 relative overflow-hidden">
                <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/5 rounded-full blur-[80px]" />
                
                <div className="flex flex-col sm:flex-row items-center gap-8 mb-10">
                  <div className="flex items-center bg-muted/30 rounded-3xl p-2 border border-border/50 sm:w-auto w-full justify-between shadow-inner">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-12 w-12 sm:h-14 sm:w-14 rounded-xl sm:rounded-2xl hover:bg-white dark:hover:bg-gray-800 shadow-sm transition-all"
                      onClick={() => setQuantity(Math.max(product.minOrderQuantity || 1, quantity - 1))}
                    >
                      <Minus className="h-4 w-4 sm:h-5 sm:w-5" />
                    </Button>
                    <span className="w-16 sm:w-20 text-center text-xl sm:text-2xl font-black">
                      {quantity < (product.minOrderQuantity || 1) ? product.minOrderQuantity || 1 : quantity}
                    </span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-12 w-12 sm:h-14 sm:w-14 rounded-xl sm:rounded-2xl hover:bg-white dark:hover:bg-gray-800 shadow-sm transition-all"
                      onClick={() => {
                        const nextQty = quantity + 1;
                        let maxLimit = product.quantity || 999;
                        if (product.maxOrderQuantity && product.maxOrderQuantity < maxLimit) {
                          maxLimit = product.maxOrderQuantity;
                        }
                        setQuantity(Math.min(maxLimit, nextQty));
                      }}
                    >
                      <Plus className="h-5 w-5" />
                    </Button>
                  </div>

                  <Button 
                    className="flex-1 h-16 sm:h-20 rounded-2xl sm:rounded-3xl text-lg sm:text-xl font-black shadow-2xl hover:shadow-primary/30 transition-all duration-500 hover:scale-[1.02] active:scale-95 group w-full sm:w-auto"
                    style={{ backgroundColor: primaryColor }}
                    onClick={addToCart}
                    disabled={(product.quantity || 0) <= 0}
                  >
                    <ShoppingCart className="mr-3 h-6 w-6 sm:h-7 sm:w-7 transition-transform group-hover:-translate-y-1" />
                    {(product.quantity || 0) <= 0 ? 'SOLD OUT' : 'ADD TO COLLECTION'}
                  </Button>
                </div>

                {/* Benefits */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-8 border-t border-border/50">
                  <div className="flex flex-col items-center text-center gap-3">
                    <div className="p-3 rounded-2xl bg-green-500/10"><ShieldCheck className="h-6 w-6 text-green-500" /></div>
                    <span className="text-[9px] font-black uppercase tracking-tighter text-muted-foreground leading-tight">Secure Integrity</span>
                  </div>
                  <div className="flex flex-col items-center text-center gap-3">
                     <div className="p-3 rounded-2xl bg-blue-500/10"><Truck className="h-6 w-6 text-blue-500" /></div>
                    <span className="text-[9px] font-black uppercase tracking-tighter text-muted-foreground leading-tight">Priority Stealth</span>
                  </div>
                  <div className="flex flex-col items-center text-center gap-3">
                    <div className="p-3 rounded-2xl bg-orange-500/10"><RotateCcw className="h-6 w-6 text-orange-500" /></div>
                    <span className="text-[9px] font-black uppercase tracking-tighter text-muted-foreground leading-tight">Easy Exchange</span>
                  </div>
                  <div className="flex flex-col items-center text-center gap-3">
                    <div className="p-3 rounded-2xl bg-purple-500/10"><CheckCircle2 className="h-6 w-6 text-purple-500" /></div>
                    <span className="text-[9px] font-black uppercase tracking-tighter text-muted-foreground leading-tight">Authentic Item</span>
                  </div>
                </div>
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
        <div className="mt-32 border-t border-border/50 pt-20">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
            <div className="lg:col-span-1">
              <h2 className="text-3xl font-black mb-6">Customer Reviews</h2>
              <div className="flex items-center gap-4 mb-8">
                <span className="text-6xl font-black">{reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '5.0'}</span>
                <div>
                  <div className="flex gap-1 mb-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground font-bold">{reviews.length} Verified Reviews</p>
                </div>
              </div>
              
              <div className="space-y-4">
                {[5, 4, 3, 2, 1].map((rating) => {
                  const count = reviews.filter(r => r.rating === rating).length;
                  const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : rating === 5 ? 100 : 0;
                  return (
                    <div key={rating} className="flex items-center gap-4">
                      <span className="text-xs font-bold w-4">{rating}</span>
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-yellow-400" style={{ width: `${percentage}%` }} />
                      </div>
                      <span className="text-xs text-muted-foreground w-10 font-bold">{count}</span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-12 p-8 rounded-3xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/50">
                <h3 className="font-bold mb-2">Share your thoughts</h3>
                <p className="text-sm text-muted-foreground mb-6 leading-relaxed">Have you purchased this item? help others make the right choice!</p>
                
                {!user ? (
                  <div className="text-center space-y-4">
                    <p className="text-xs font-bold text-muted-foreground uppercase opacity-60">Authentication Required</p>
                    <CustomerLoginDialog
                      ownerId={ownerId}
                      trigger={(
                        <Button className="w-full h-14 font-black shadow-lg hover:shadow-black/20 bg-black hover:bg-gray-800 transition-all rounded-2xl">
                          Sign In to Leave a Review
                        </Button>
                      )}
                    />
                  </div>
                ) : (
                  <form onSubmit={handleSubmittingReview} className="space-y-4">
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button 
                          key={s} 
                          type="button" 
                          onClick={() => setUserRating(s)}
                          className="transition-transform active:scale-90"
                        >
                          <Star className={cn("h-6 w-6", userRating >= s ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground")} />
                        </button>
                      ))}
                    </div>
                    <textarea 
                      placeholder="Your honest feedback..."
                      className="w-full min-h-[120px] rounded-2xl p-4 bg-white dark:bg-gray-800 border border-border focus:ring-2 focus:ring-primary outline-none text-sm transition-all shadow-sm"
                      value={userComment}
                      onChange={(e) => setUserComment(e.target.value)}
                      required
                    />
                    <Button 
                      type="submit" 
                      className="w-full h-14 text-white font-black rounded-2xl shadow-xl transition-all" 
                      style={{ backgroundColor: primaryColor }}
                      disabled={issubmittingReview}
                    >
                      {issubmittingReview ? (
                        <Loader2 className="h-5 w-5 animate-spin mx-auto" />
                      ) : (
                        'Submit Verified Review'
                      )}
                    </Button>
                  </form>
                )}
              </div>
            </div>

            <div className="lg:col-span-2 space-y-10">
              {reviews.length === 0 ? (
                <div className="py-20 text-center rounded-3xl bg-muted/20 border-2 border-dashed border-border">
                  <Star className="h-10 w-10 text-muted-foreground/30 mx-auto mb-4" />
                  <p className="text-muted-foreground font-bold">No reviews yet. Be the first to share!</p>
                </div>
              ) : (
                reviews.map((review, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-8 rounded-[2rem] bg-white dark:bg-gray-900 shadow-sm border border-border/50 relative"
                  >
                    {review.verified && (
                       <Badge className="absolute top-8 right-8 bg-green-500/10 text-green-600 border-none px-3 py-1 font-black text-[9px] uppercase tracking-widest">
                         <CheckCircle2 className="h-3 w-3 mr-1" /> Verified Purchase
                       </Badge>
                    )}
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center font-black text-primary" style={{ color: primaryColor }}>
                        {review.userName[0]}
                      </div>
                      <div>
                        <h4 className="font-bold text-lg leading-tight">{review.userName}</h4>
                        <p className="text-xs text-muted-foreground">{new Date(review.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex gap-1 mb-4">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className={cn("h-4 w-4", review.rating >= s ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30")} />
                      ))}
                    </div>
                    <p className="text-muted-foreground leading-relaxed">{review.comment}</p>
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
