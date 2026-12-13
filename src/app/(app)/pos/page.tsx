'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useBusinessUser } from '@/hooks/useBusinessUser';
import posService, { POSItem, POSTransaction, POSProduct } from '@/services/posService';
import giftCardService, { GiftCard } from '@/services/giftCardService';
import couponService, { Coupon } from '@/services/couponService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  Plus, Minus, Trash2, Printer, Search, Clock, X, Save, History, Package,
  Edit, Image as ImageIcon, Upload, Gift, Ticket, Scan, Settings, Building2, Mail, Send, Download, Loader2,
} from 'lucide-react';
import Image from 'next/image';
import ReceiptTemplate from '@/components/pos/ReceiptTemplate';
import GiftCardsTab from './components/GiftCardsTab';
import CouponsTab from './components/CouponsTab';
import BarcodeScanner from '@/components/pos/BarcodeScanner';
import RegisterHardware from '@/components/pos/RegisterHardware';
import posReceiptService, { ReceiptSettings } from '@/services/posReceiptService';
import { Switch } from '@/components/ui/switch';

import { optimizeImage, formatFileSize } from '@/lib/utils/imageOptimizer';
import lootopsStorageService from '@/services/lootopsStorageService';

// Product Dialog Component
function ProductDialog({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="whitespace-nowrap">
          <Plus className="h-4 w-4 mr-2" />
          <span>Add Product</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New Product</DialogTitle>
          <DialogDescription>
            Create a new product for POS sales
          </DialogDescription>
        </DialogHeader>
        <ProductForm
          userId={userId}
          onSuccess={() => {
            setOpen(false);
          }}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

// Product Card Component
function ProductCard({
  product,
  userId,
}: {
  product: POSProduct;
  userId: string;
}) {
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleDelete = async () => {
    if (!product.id) return;

    if (!confirm(`Are you sure you want to delete "${product.name}"?`)) {
      return;
    }

    try {
      const result = await posService.deleteProduct(userId, product.id, product.isInventorySystem);
      if (result.success) {
        toast.success('Product deleted');
      } else {
        toast.error(result.error || 'Failed to delete product');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete product');
    }
    setShowDeleteDialog(false);
  };

  return (
    <>
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="font-semibold">{product.name}</h3>
              <p className="text-sm text-muted-foreground">{product.category || 'Uncategorized'}</p>
                {product.buyPrice !== undefined && (
                  <div className="mt-1 space-y-0.5">
                    <p className="text-xs text-muted-foreground flex justify-between">
                      <span>Buy Price:</span>
                      <span>${product.buyPrice.toFixed(2)}</span>
                    </p>
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 flex justify-between bg-blue-50 dark:bg-blue-900/30 px-1.5 py-0.5 rounded">
                      <span>Total Buy Cost:</span>
                      <span>${(product.buyPrice * (product.stock || 0)).toFixed(2)}</span>
                    </p>
                    <p className="text-xs font-bold text-emerald-600 flex justify-between">
                      <span>Unit Profit:</span>
                      <span>${(product.price - product.buyPrice).toFixed(2)}</span>
                    </p>
                  </div>
                )}
                {product.stock !== undefined && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Stock: {product.stock} {product.stock <= 5 && product.stock > 0 && (
                      <span className="text-orange-600 font-semibold">(Low Stock)</span>
                    )}
                    {product.stock === 0 && (
                      <span className="text-red-600 font-semibold">(Out of Stock)</span>
                    )}
                  </p>
                )}
                {product.sku && (
                  <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                )}
                {product.purchaseSource && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    <span className="text-[10px] text-muted-foreground bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">Source: {product.purchaseSource}</span>
                    {product.purchaseLink && (
                      <a href={product.purchaseLink} target="_blank" rel="noopener noreferrer" className="text-[10px] text-blue-600 hover:underline">Buy Link</a>
                    )}
                  </div>
                )}
              </div>
            <div className="flex gap-1 ml-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowEditDialog(true)}
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDeleteDialog(true)}
              >
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit product</DialogTitle>
            <DialogDescription>
              Update product information
            </DialogDescription>
          </DialogHeader>
          <ProductForm
            userId={userId}
            product={product}
            onSuccess={() => {
              setShowEditDialog(false);
            }}
            onCancel={() => setShowEditDialog(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{product.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              <div className="icon-with-text">
                <Trash2 className="h-4 w-4" />
                <span>Delete</span>
              </div>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Product Form Component
function ProductForm({
  userId,
  product,
  onSuccess,
  onCancel
}: {
  userId: string;
  product?: POSProduct;
  onSuccess: () => void;
  onCancel?: () => void;
}) {
  const [formData, setFormData] = useState({
    name: product?.name || '',
    price: product?.price || 0,
    category: product?.category || '',
    barcode: product?.barcode || '',
    sku: product?.sku || '',
    description: product?.description || '',
    stock: product?.stock || 0,
    buyPrice: product?.buyPrice || 0,
    purchaseSource: product?.purchaseSource || '',
    purchaseLink: product?.purchaseLink || '',
    purchaseEmail: product?.purchaseEmail || '',
    image: product?.image || '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(product?.image || null);

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || '',
        price: product.price || 0,
        category: product.category || '',
        barcode: product.barcode || '',
        sku: product.sku || '',
        description: product.description || '',
        stock: product.stock || 0,
        buyPrice: product.buyPrice || 0,
        purchaseSource: product.purchaseSource || '',
        purchaseLink: product.purchaseLink || '',
        purchaseEmail: product.purchaseEmail || '',
        image: product.image || '',
      });
      setImagePreview(product.image || null);
    }
  }, [product]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image size must be less than 10MB');
      return;
    }

    setUploadingImage(true);
    try {
      // Optimize image before upload

      if (file.size > 1024 * 1024) {
        toast.info('Optimizing image for faster upload...', { duration: 2000 });
      }

      const optimizedFile = await optimizeImage(file, {
        maxWidth: 1200, // Reduced for faster uploads
        maxHeight: 1200,
        quality: 0.65, // More aggressive compression
        maxSizeKB: 250, // Target 250KB max
        aggressiveCompression: true,
      });

      const optimizedSize = formatFileSize(optimizedFile.size);

      // Create preview from optimized file
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(optimizedFile);

      // Upload optimized image using Lootops Storage
      toast.info('Uploading image...', { duration: 2000 });

      const result = await lootopsStorageService.uploadImage(optimizedFile);

      if (!result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload image');
      }

      const downloadURL = result.url;

      setFormData({ ...formData, image: downloadURL });
      setImagePreview(downloadURL);
      toast.success(`Image uploaded successfully! (${optimizedSize})`);
    } catch (error: any) {
      console.error('Error uploading image:', error);
      setImagePreview(null);
      let errorMessage = 'Failed to upload image';

      if (error.code === 'storage/unauthorized') {
        errorMessage = 'You do not have permission to upload images. Please check Firebase Storage rules.';
      } else if (error.code === 'storage/quota-exceeded') {
        errorMessage = 'Storage quota exceeded. Please contact support.';
      } else if (error.code === 'storage/canceled') {
        errorMessage = 'Upload was canceled.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || formData.price <= 0) {
      toast.error('Please fill in product name and price');
      return;
    }

    setIsSubmitting(true);
    try {
      if (product?.id) {
        // Update existing product
        const result = await posService.updateProduct(userId, product.id, {
          ...formData,
          enabled: product.enabled,
        }, product.isInventorySystem);

        if (result.success) {
          toast.success('Product updated successfully');
          onSuccess();
          if (onCancel) {
            onCancel();
          }
        } else {
          toast.error(result.error || 'Failed to update product');
        }
      } else {
        // Create new product
        const result = await posService.createProduct(userId, {
          ...formData,
          enabled: true,
        });

        if (result.success) {
          toast.success('Product created successfully');
          setFormData({
            name: '',
            price: 0,
            category: '',
            barcode: '',
            sku: '',
            description: '',
            stock: 0,
            buyPrice: 0,
            purchaseSource: '',
            purchaseLink: '',
            purchaseEmail: '',
            image: '',
          });
          setImagePreview(null);
          onSuccess();
          if (onCancel) {
            onCancel();
          }
        } else {
          toast.error(result.error || 'Failed to create product');
        }
      }
    } catch (error: any) {
      toast.error(error.message || `Failed to ${product?.id ? 'update' : 'create'} product`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      name: '',
      price: 0,
      category: '',
      barcode: '',
      sku: '',
      description: '',
      stock: 0,
      buyPrice: 0,
      purchaseSource: '',
      purchaseLink: '',
      purchaseEmail: '',
      image: '',
    });
    setImagePreview(null);
    if (onCancel) {
      onCancel();
    }
  };

  const saving = isSubmitting || uploadingImage;

  return (
    <form onSubmit={handleSubmit} className="min-w-0">
      <fieldset disabled={saving} className="min-w-0 space-y-5">
        <section aria-labelledby="pos-product-details" className="space-y-4">
          <h3 id="pos-product-details" className="text-sm font-semibold">Product details</h3>
          <div className="space-y-1.5">
            <Label htmlFor="pos-product-name">Product name</Label>
            <Input id="pos-product-name" value={formData.name} required
              onChange={event => setFormData({ ...formData, name: event.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {([
              ['price', 'Sell price', '0.01'],
              ['buyPrice', 'Buy cost', '0.01'],
              ['stock', 'Stock quantity', '1'],
            ] as const).map(([field, label, step]) => (
              <div key={field} className="space-y-1.5">
                <Label htmlFor={'pos-product-' + field}>{label}</Label>
                <Input id={'pos-product-' + field} type="number" min="0" step={step}
                  required={field === 'price'} inputMode={field === 'stock' ? 'numeric' : 'decimal'}
                  value={field === 'price' ? formData.price || '' : formData[field]} placeholder="0.00"
                  onChange={event => setFormData({ ...formData, [field]: Number(event.target.value) || 0 })} />
              </div>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {([
              ['category', 'Category'],
              ['sku', 'SKU'],
              ['barcode', 'Barcode'],
            ] as const).map(([field, label]) => (
              <div key={field} className="space-y-1.5">
                <Label htmlFor={'pos-product-' + field}>{label}</Label>
                <Input id={'pos-product-' + field} value={formData[field]}
                  onChange={event => setFormData({ ...formData, [field]: event.target.value })} />
              </div>
            ))}
          </div>
        </section>

        <div className="grid gap-4 border-t pt-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-1.5">
            <Label htmlFor="pos-product-description">Description</Label>
            <Textarea id="pos-product-description" value={formData.description} rows={4}
              onChange={event => setFormData({ ...formData, description: event.target.value })} />
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="pos-product-image">Product image</Label>
            <div className="flex min-w-0 items-center gap-3 rounded-lg border p-2">
              <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-md bg-muted">
                {imagePreview ? (
                  <Image src={imagePreview} alt="Product preview" fill sizes="64px" className="object-contain" />
                ) : <ImageIcon className="size-5 text-muted-foreground" aria-hidden="true" />}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <Input key={imagePreview ? 'with-image' : 'without-image'} id="pos-product-image" type="file" accept="image/*"
                  onChange={handleImageUpload} className="h-auto min-h-9 cursor-pointer" />
                {imagePreview && (
                  <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-muted-foreground" onClick={() => {
                    setImagePreview(null);
                    setFormData({ ...formData, image: '' });
                  }}>Remove image</Button>
                )}
                {uploadingImage && <p role="status" className="text-xs text-muted-foreground">Uploading image…</p>}
              </div>
            </div>
          </div>
        </div>

        <details className="rounded-lg border px-3 py-2">
          <summary className="cursor-pointer py-1 text-sm font-medium">Supplier details</summary>
          <div className="grid gap-3 py-2 sm:grid-cols-2">
            {([
              ['purchaseSource', 'Supplier name', 'text'],
              ['purchaseEmail', 'Supplier email', 'email'],
              ['purchaseLink', 'Purchase link', 'text'],
            ] as const).map(([field, label, type]) => (
              <div key={field} className="space-y-1.5">
                <Label htmlFor={'pos-product-' + field}>{label}</Label>
                <Input id={'pos-product-' + field} type={type} value={formData[field]}
                  onChange={event => setFormData({ ...formData, [field]: event.target.value })} />
              </div>
            ))}
          </div>
        </details>
      </fieldset>

      <div className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">
        {onCancel && <Button type="button" variant="outline" onClick={handleCancel} disabled={saving}>Cancel</Button>}
        <Button type="submit" disabled={saving}>
          {isSubmitting ? 'Saving…' : product?.id ? 'Save changes' : 'Add product'}
        </Button>
      </div>
    </form>
  );
}

export default function POSPage() {
  const { user, businessId, isOwner, isStaff, role } = useBusinessUser();
  const [isSearchingBarcode, setIsSearchingBarcode] = useState(false);
  const [activeTab, setActiveTab] = useState('sales');

  useEffect(() => {
    const openSettingsFromLink = () => {
      if (window.location.hash === '#settings') setActiveTab('settings');
    };
    openSettingsFromLink();
    window.addEventListener('hashchange', openSettingsFromLink);
    return () => window.removeEventListener('hashchange', openSettingsFromLink);
  }, []);
  const checkoutLock = useRef(false);
  const [completingSale, setCompletingSale] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [externalPaymentConfirmed, setExternalPaymentConfirmed] = useState(false);
  const [cart, setCart] = useState<POSItem[]>([]);
  const [products, setProducts] = useState<POSProduct[]>([]);
  const [transactions, setTransactions] = useState<POSTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [saleTaxRate, setSaleTaxRate] = useState<number | null>(null);
  const [defaultTaxPercent, setDefaultTaxPercent] = useState('8');
  const [savedReceiptSettings, setSavedReceiptSettings] = useState<ReceiptSettings | null>(null);
  const taxRate = saleTaxRate ?? savedReceiptSettings?.defaultTaxRate ?? 0.08;
  const [discount, setDiscount] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [giftCardNumber, setGiftCardNumber] = useState('');
  const [giftCardPIN, setGiftCardPIN] = useState('');
  const [appliedGiftCard, setAppliedGiftCard] = useState<GiftCard | null>(null);
  const [giftCardAmount, setGiftCardAmount] = useState(0);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'digital' | 'other'>('cash');
  const [cashReceived, setCashReceived] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [sendEmailReceipt, setSendEmailReceipt] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [currentTransaction, setCurrentTransaction] = useState<POSTransaction | null>(null);

  // Settings state
  const [receiptSettings, setReceiptSettings] = useState<ReceiptSettings | null>(null);
  const [receiptSize, setReceiptSize] = useState<'58mm' | '80mm' | 'letter' | 'a4' | 'custom'>('80mm');
  const [customWidth, setCustomWidth] = useState(80);
  const [customHeight, setCustomHeight] = useState(200);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    if (businessId) {
      loadTransactions();
    }
  }, [businessId]);

  useEffect(() => {
    setProducts([]);
    setCatalogError(false);
    setLoading(Boolean(businessId));
    if (!businessId) return;
    return posService.watchProducts(businessId, (updated, error) => {
      setProducts(updated);
      setCatalogError(Boolean(error));
      setLoading(false);
      if (error) console.error('POS catalog sync failed:', error);
    });
  }, [businessId]);

  useEffect(() => {
    setSavedReceiptSettings(null);
    setReceiptSettings(null);
    setSaleTaxRate(null);
    if (!businessId) return;
    return posReceiptService.watchReceiptSettings(businessId, setSavedReceiptSettings, error => {
      console.error('Unable to sync POS settings:', error);
      toast.error('Could not sync register settings');
    });
  }, [businessId]);

  useEffect(() => {
    if (!savedReceiptSettings || activeTab === 'settings' && receiptSettings) return;
    setReceiptSettings(savedReceiptSettings);
    setDefaultTaxPercent(String((savedReceiptSettings.defaultTaxRate ?? 0.08) * 100));
    setReceiptSize(savedReceiptSettings.receiptSize ?? '80mm');
    setCustomWidth(savedReceiptSettings.customReceiptWidth ?? 80);
    setCustomHeight(savedReceiptSettings.customReceiptHeight ?? 200);
  }, [savedReceiptSettings, activeTab, receiptSettings]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !businessId) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image size must be less than 2MB');
      return;
    }

    setUploadingLogo(true);
    try {
      const result = await lootopsStorageService.uploadImage(file);

      if (!result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload logo');
      }

      const downloadURL = result.url;

      setReceiptSettings(prev => prev ? { ...prev, storeLogo: downloadURL } : null);
      toast.success('Logo uploaded successfully!');
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      toast.error(error.message || 'Failed to upload logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const loadTransactions = async () => {
    if (!user || !businessId) return;
    try {
      const trans = await posService.getTransactions(businessId);
      setTransactions(trans);
    } catch (error) {
      console.error('Error loading transactions:', error);
    }
  };

  const addToCart = (product: POSProduct) => {
    if (checkoutLock.current || (product.stock !== undefined && product.stock < 1)) return;
    setCart(items => {
      const current = items.find(item => item.id === product.id);
      if (!current) return [...items, {
        id: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        isInventorySystem: product.isInventorySystem,
      }];
      if (product.stock !== undefined && current.quantity >= product.stock) return items;
      return items.map(item => item === current ? { ...item, quantity: item.quantity + 1 } : item);
    });
  };

  const updateQuantity = (itemId: string, delta: number) => {
    if (checkoutLock.current) return;
    const stock = products.find(item => item.id === itemId)?.stock;
    setCart(items => items.flatMap(item => {
      if (item.id !== itemId) return [item];
      const quantity = item.quantity + delta;
      if (quantity < 1) return [];
      if (delta > 0 && stock !== undefined && quantity > stock) return [item];
      return [{ ...item, quantity }];
    }));
  };

  const removeFromCart = (itemId: string) => {
    if (!checkoutLock.current) setCart(items => items.filter(item => item.id !== itemId));
  };

  const clearCart = () => {
    setCart([]);
    setDiscount(0);
    setSaleTaxRate(null);
    setCouponCode('');
    setAppliedCoupon(null);
    setGiftCardNumber('');
    setGiftCardPIN('');
    setAppliedGiftCard(null);
    setGiftCardAmount(0);
    setBarcodeInput('');
    setCashReceived('');
    setCustomerName('');
    setCustomerEmail('');
    setCustomerPhone('');
    setSendEmailReceipt(false);
    setPaymentMethod('cash');
  };

  // Handle barcode scanning
  const handleBarcodeScan = async (barcode: string) => {
    if (checkoutLock.current || !user || !businessId || !barcode.trim() || isSearchingBarcode) return;
    const cleanBarcode = barcode.trim();
    
    // 1. FAST LOCAL SEARCH FIRST
    const product = products.find(p => p.barcode === cleanBarcode || p.sku === cleanBarcode);
    if (product) {
      addToCart(product);
      setBarcodeInput('');
      return;
    }

    // 2. CLOUD SEARCH IN PARALLEL
    setIsSearchingBarcode(true);
    try {
      // Define searches to run in parallel
      const searches: Promise<boolean>[] = [];

      // Gift Card search if it has prefix
      if (cleanBarcode.startsWith('GC-')) {
        searches.push(
          giftCardService.getGiftCardByNumber(businessId, cleanBarcode)
            .then(giftCard => {
              if (giftCard && giftCard.status === 'active' && giftCard.balance > 0) {
                setGiftCardNumber(cleanBarcode);
                setAppliedGiftCard(giftCard);
                toast.success(`Gift card found: $${giftCard.balance.toFixed(2)}`);
                return true;
              }
              return false;
            })
            .catch(() => false)
        );
      } else {
        // If not GC-, it could still be a coupon or maybe a product that didn't load yet
        searches.push(
          couponService.getCouponByCode(businessId, cleanBarcode)
            .then(async (coupon) => {
              if (coupon && coupon.status === 'active') {
                if (cart.length === 0) {
                  setCouponCode(cleanBarcode);
                  toast.info('Coupon saved. It will apply when items are added to cart.');
                } else {
                  await applyCoupon(cleanBarcode);
                }
                return true;
              }
              return false;
            })
            .catch(() => false)
        );
      }

      const results = await Promise.all(searches);
      const found = results.some(r => r === true);

      if (!found) {
        toast.error('Code not recognized');
      }
      
    } catch (error) {
      console.error('Barcode processing error:', error);
    } finally {
      setIsSearchingBarcode(false);
      setBarcodeInput('');
    }
  };

  // Apply coupon
  const applyCoupon = async (code?: string) => {
    if (checkoutLock.current) return;
    if (!user || !businessId || cart.length === 0) {
      toast.error('Add an item before completing the sale');
      return;
    }

    const codeToUse = code || couponCode;
    if (!codeToUse.trim()) {
      toast.error('Please enter a coupon code');
      return;
    }

    const subtotal = posService.calculateTotals(cart, 0, 0).subtotal;
    const validation = await couponService.validateCoupon(
      businessId!,
      codeToUse.trim(),
      subtotal,
      cart.map(item => ({ category: products.find(p => p.id === item.id)?.category, id: item.id }))
    );

    if (validation.valid && validation.coupon && validation.discount) {
      setAppliedCoupon(validation.coupon);
      setDiscount(validation.discount);
      setCouponCode(codeToUse.trim());
      toast.success(`Coupon applied! Discount: $${validation.discount.toFixed(2)}`);
    } else {
      toast.error(validation.error || 'Invalid coupon');
      setAppliedCoupon(null);
      setDiscount(0);
    }
  };

  // Apply gift card
  const applyGiftCard = async () => {
    if (!user || !businessId || !giftCardNumber.trim()) {
      toast.error('Please enter gift card number');
      return;
    }

    const giftCard = await giftCardService.getGiftCardByNumber(
      businessId!,
      giftCardNumber.trim(),
      giftCardPIN.trim() || undefined
    );

    if (!giftCard) {
      toast.error('Gift card not found or invalid PIN');
      return;
    }

    if (giftCard.status !== 'active') {
      toast.error('Gift card is not active');
      return;
    }

    if (giftCard.balance <= 0) {
      toast.error('Gift card has no balance');
      return;
    }

    setAppliedGiftCard(giftCard);
    toast.success(`Gift card applied! Balance: $${giftCard.balance.toFixed(2)}`);
  };

  // Remove gift card
  const removeGiftCard = () => {
    setAppliedGiftCard(null);
    setGiftCardNumber('');
    setGiftCardPIN('');
    setGiftCardAmount(0);
  };

  // Remove coupon
  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setDiscount(0);
  };

  const handleCheckout = async () => {
    if (!user || !businessId || cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    if (cartNeedsReview) return;
    if (paymentMethod !== 'cash' && !externalPaymentConfirmed) return;
    if (paymentMethod === 'cash' && (!validCash || cash < amountDue)) {
      toast.error('Enter enough cash to cover the amount due');
      return;
    }

    checkoutLock.current = true;
    setCompletingSale(true);
    try {
      if (appliedCoupon) {
        const validation = await couponService.validateCoupon(
          businessId,
          appliedCoupon.code,
          totals.subtotal,
          cart.map(item => ({ category: products.find(product => product.id === item.id)?.category, id: item.id }))
        );
        if (!validation.valid) {
          removeCoupon();
          toast.error(validation.error || 'Coupon is no longer valid');
          return;
        }
        if (Math.round((validation.discount ?? 0) * 100) !== Math.round(discount * 100)) {
          setDiscount(validation.discount ?? 0);
          setExternalPaymentConfirmed(false);
          toast.info('The coupon amount changed. Review the new total before completing the sale.');
          return;
        }
      }

      const now = new Date();
      const itemsWithTimestamp = cart.map(item => ({
        ...(item.id ? { itemId: item.id } : {}),
        ...(item.isInventorySystem ? { isInventorySystem: true } : {}),
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        subtotal: Math.round(item.price * 100) * item.quantity / 100,
        timestamp: now,
      }));
      const cashReceivedAmount = paymentMethod === 'cash' ? cash : 0;
      const changeAmount = paymentMethod === 'cash' ? change : 0;
      const giftCardDiscount = giftCardTender;

      // Build transaction object, omitting undefined values
      const transactionData: any = {
        items: itemsWithTimestamp,
        subtotal: totals.subtotal,
        tax: totals.tax,
        discount: totals.discount + giftCardDiscount, // Include gift card as discount
        total: amountDue,
        paymentMethod,
        status: 'completed',
      };

      // Add coupon and gift card info to notes
      const notes = [];
      if (appliedCoupon) {
        notes.push(`Coupon: ${appliedCoupon.code}`);
      }
      if (appliedGiftCard && giftCardTender > 0) {
        notes.push(`Gift Card: ${appliedGiftCard.cardNumber} ($${giftCardTender.toFixed(2)})`);
      }
      if (notes.length > 0) {
        transactionData.notes = notes.join(', ');
      }

      // Only add optional fields if they have values
      if (cashReceivedAmount > 0) {
        transactionData.cashReceived = cashReceivedAmount;
      }
      if (changeAmount > 0) {
        transactionData.change = changeAmount;
      }
      if (customerName && customerName.trim()) {
        transactionData.customerName = customerName.trim();
      }
      if (customerEmail && customerEmail.trim()) {
        transactionData.customerEmail = customerEmail.trim();
      }
      if (customerPhone && customerPhone.trim()) {
        transactionData.customerPhone = customerPhone.trim();
      }

      const transaction: Omit<POSTransaction, 'id' | 'userId' | 'transactionNumber' | 'createdAt' | 'createdBy'> = transactionData;

      const result = await posService.createTransaction(businessId, transaction, {
        couponId: appliedCoupon?.id,
        giftCard: appliedGiftCard?.id && giftCardTender > 0
          ? { id: appliedGiftCard.id, amount: giftCardTender }
          : undefined,
      });

      if (result.success && result.id) {
        setPaymentOpen(false);
        clearCart();
        void loadTransactions();
        const fullTransaction: POSTransaction = {
          ...transaction,
          id: result.id,
          userId: businessId,
          transactionNumber: result.transactionNumber!,
          createdAt: now,
          createdBy: businessId,
        };
        if (fullTransaction) {
          setCurrentTransaction(fullTransaction);
          setShowReceipt(true);

          // Send email receipt if requested and email is provided
          if (sendEmailReceipt && customerEmail && customerEmail.trim()) {
            try {
              const emailResult = await posService.sendEmailReceipt(businessId!, result.id, customerEmail.trim());
              if (emailResult.success) {
                toast.success('Transaction completed! Receipt sent to email.');
              } else {
                toast.warning(`Transaction completed, but email failed: ${emailResult.error}`);
              }
            } catch (emailError: any) {
              console.error('Error sending email receipt:', emailError);
              toast.warning('Transaction completed, but email receipt failed to send');
            }
          }

          // Send SMS receipt link if phone number is provided
          if (customerPhone && customerPhone.trim()) {
            try {
              const posReceiptService = (await import('@/services/posReceiptService')).default;
              const smsResult = await posReceiptService.sendSMSReceipt(
                businessId!,
                result.id,
                customerPhone.trim(),
                fullTransaction.transactionNumber
              );
              if (smsResult.success) {
                toast.success('Receipt link sent via SMS!');
              } else {
                console.warn('SMS receipt failed:', smsResult.error);
              }
            } catch (smsError: any) {
              console.error('Error sending SMS receipt:', smsError);
              // Don't show error to user, SMS is optional
            }
          }

          if (!sendEmailReceipt && !customerPhone) {
            toast.success('Transaction completed!');
          }

        }
      } else {
        toast.error(result.error || 'Failed to complete transaction');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to complete transaction');
    } finally {
      checkoutLock.current = false;
      setCompletingSale(false);
    }
  };

  const handlePrintReceipt = () => {
    if (currentTransaction) {
      posService.printReceipt(currentTransaction, user?.displayName || 'Your Company');
    }
  };

  const handleRefund = async (transaction: POSTransaction) => {
    if (!user || !businessId || !transaction.id) return;

    if (!confirm(`Are you sure you want to refund transaction ${transaction.transactionNumber}?`)) {
      return;
    }

    const reason = prompt('Enter refund reason (optional):');
    if (reason === null && reason !== '') return; // User cancelled

    try {
      // For now, refund all items - can be enhanced for partial refunds
      const refundItems = transaction.items.map(item => ({
        itemId: item.itemId,
        ...(item.isInventorySystem ? { isInventorySystem: true } : {}),
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.subtotal,
      }));

      const result = await posService.createRefund(
        businessId!,
        transaction.id,
        refundItems,
        transaction.total,
        reason || undefined
      );

      if (result.success) {
        toast.success('Refund processed successfully');
        loadTransactions();
      } else {
        toast.error(result.error || 'Failed to process refund');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to process refund');
    }
  };

  const handleDownloadTransactionPNG = async (transaction: POSTransaction) => {
    if (!user) return;

    try {
      // Open receipt in modal temporarily to capture it
      setCurrentTransaction(transaction);
      setShowReceipt(true);

      // Wait a bit for the modal to render
      await new Promise(resolve => setTimeout(resolve, 500));

      // Find the receipt element
      let receiptElement = document.querySelector('[data-receipt-content]') as HTMLElement;
      if (!receiptElement) {
        // Try alternative selector
        const altElement = document.querySelector('.font-mono') as HTMLElement;
        if (!altElement) {
          toast.error('Receipt not found. Please try again.');
          setShowReceipt(false);
          return;
        }
        receiptElement = altElement;
      }

      // Dynamically import html2canvas
      const html2canvas = (await import('html2canvas')).default;

      const canvas = await html2canvas(receiptElement, {
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true,
        allowTaint: true,
        width: receiptElement.scrollWidth,
        height: receiptElement.scrollHeight,
        windowWidth: receiptElement.scrollWidth,
        windowHeight: receiptElement.scrollHeight,
      } as any);

      // Convert canvas to blob and download
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `receipt-${transaction.transactionNumber}-${Date.now()}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
          toast.success('Receipt downloaded as PNG');
        }
        setShowReceipt(false);
      }, 'image/png');
    } catch (error: any) {
      console.error('Error downloading PNG:', error);
      toast.error('Failed to download receipt. Please try again.');
      setShowReceipt(false);
    }
  };

  const handleEmailTransaction = async (transaction: POSTransaction) => {
    if (!user || !transaction.id) {
      toast.error('Unable to send email. Please try again.');
      return;
    }

    // Get customer email
    const customerEmail = transaction.customerEmail;
    if (!customerEmail) {
      const email = prompt('Enter customer email address:');
      if (!email || !email.trim()) {
        return;
      }

      await sendEmailWithPNG(transaction, email.trim());
    } else {
      await sendEmailWithPNG(transaction, customerEmail);
    }
  };

  const sendEmailWithPNG = async (transaction: POSTransaction, email: string) => {
    try {
      // Check if PNG attachment is enabled (default to true if not set)
      const includePNG = savedReceiptSettings?.emailIncludePNG !== false;

      let pngAttachment: { content: string; filename: string } | undefined;

      if (includePNG) {
        // Open receipt in modal temporarily to capture it
        setCurrentTransaction(transaction);
        setShowReceipt(true);

        // Wait for modal to render and images to load
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Find the receipt element
        let receiptElement = document.querySelector('[data-receipt-content]') as HTMLElement;
        if (!receiptElement) {
          const altElement = document.querySelector('.font-mono') as HTMLElement;
          if (!altElement) {
            console.warn('Receipt element not found. Sending email without PNG attachment.');
            setShowReceipt(false);
            // Continue to send email without PNG
          } else {
            receiptElement = altElement;
          }
        }

        if (receiptElement) {
          try {
            // Wait for all images to load
            const images = receiptElement.querySelectorAll('img');
            await Promise.all(Array.from(images).map(img => {
              if (img.complete) return Promise.resolve();
              return new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = resolve; // Continue even if image fails
                setTimeout(resolve, 2000); // Timeout after 2 seconds
              });
            }));

            // Generate PNG with high quality settings
            const html2canvas = (await import('html2canvas')).default;
            const canvas = await html2canvas(receiptElement, {
              backgroundColor: '#ffffff',
              logging: false,
              useCORS: true,
              allowTaint: true,
              imageTimeout: 15000,
              removeContainer: false,
              width: receiptElement.scrollWidth,
              height: receiptElement.scrollHeight,
              windowWidth: receiptElement.scrollWidth,
              windowHeight: receiptElement.scrollHeight,
            } as any);

            // Convert to base64 with maximum quality
            const pngDataUrl = canvas.toDataURL('image/png', 1.0);
            const base64Content = pngDataUrl.split(',')[1]; // Remove data:image/png;base64, prefix

            // Validate base64 content
            if (!base64Content || base64Content.length < 100) {
              throw new Error('Generated PNG is too small or invalid');
            }

            pngAttachment = {
              content: base64Content,
              filename: `receipt-${transaction.transactionNumber || transaction.id}.png`
            };
          } catch (pngError) {
            console.warn('Failed to generate PNG, sending email without attachment:', pngError);
            pngAttachment = undefined;
          }
        }

        // Close modal
        setShowReceipt(false);
      }

      // Send email with or without PNG attachment
      if (!transaction.id) {
        throw new Error('Transaction ID is required');
      }
      const result = await posService.sendEmailReceipt(
        user?.uid || '',
        transaction.id,
        email,
        pngAttachment
      );

      if (result.success) {
        if (pngAttachment) {
          toast.success('Receipt with PNG attachment sent to email successfully!');
        } else {
          toast.success('Receipt sent to email successfully!');
        }
      } else {
        toast.error(result.error || 'Failed to send email receipt');
      }
    } catch (error: any) {
      console.error('Error sending email receipt:', error);
      toast.error('Failed to send email receipt. Please try again.');
      setShowReceipt(false);
    }
  };

  const search = searchQuery.trim().toLowerCase();
  const filteredProducts = products.filter(product =>
    [product.name, product.category, product.barcode, product.sku].some(value => value?.toLowerCase().includes(search))
  );
  const cartAvailability = cart.map(item => {
    const product = products.find(candidate => candidate.id === item.id && Boolean(candidate.isInventorySystem) === Boolean(item.isInventorySystem));
    return { item, product };
  });
  const cartNeedsReview = cartAvailability.some(({ item, product }) =>
    !product || (product.stock !== undefined && product.stock < item.quantity) || Math.round(product.price * 100) !== Math.round(item.price * 100)
  );

  const refreshSale = () => {
    setCart(cartAvailability.flatMap(({ item, product }) => {
      if (!product || (product.stock !== undefined && product.stock <= 0)) return [];
      return [{ ...item, name: product.name, price: product.price, quantity: Math.min(item.quantity, product.stock ?? item.quantity) }];
    }));
    removeCoupon();
    setCashReceived('');
    setExternalPaymentConfirmed(false);
    setPaymentOpen(false);
  };

  const totals = posService.calculateTotals(cart, taxRate, discount);
  const giftCardTender = Math.round(Math.max(0, Math.min(giftCardAmount, appliedGiftCard?.balance ?? 0, totals.total)) * 100) / 100;
  const amountDue = Math.round((totals.total - giftCardTender) * 100) / 100;
  const cash = Number(cashReceived);
  const validCash = Number.isFinite(cash) && cash >= 0 && /^\d*(?:\.\d{0,2})?$/.test(cashReceived) && (cashReceived.trim() !== '' || amountDue === 0);
  const change = validCash ? Math.max(0, Math.round((cash - amountDue) * 100) / 100) : 0;
  const cashPresets = [5, 10, 20, 50, 100].filter(value => value > amountDue).slice(0, 3);
  const previewTax = Math.round(2500 * (Math.min(100, Math.max(0, Number(defaultTaxPercent) || 0)) / 100)) / 100;
  const previewDate = new Date(2026, 0, 15, 12);
  const sampleReceipt: POSTransaction = {
    transactionNumber: 'SAMPLE-001',
    userId: businessId ?? '',
    createdBy: '',
    createdAt: previewDate,
    items: [{ name: 'Sample item', quantity: 2, price: 12.50, subtotal: 25, timestamp: previewDate }],
    subtotal: 25,
    discount: 0,
    tax: previewTax,
    total: 25 + previewTax,
    paymentMethod: 'cash',
    status: 'completed',
  };
  const itemCount = cart.reduce((count, item) => count + item.quantity, 0);
  const money = (value: number) => '$' + value.toFixed(2);

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:py-8">
        <header className="mb-5">
          <h1 className="text-3xl font-semibold tracking-tight">Point of sale</h1>
        </header>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-4 flex h-auto w-fit max-w-full flex-wrap justify-start gap-1 p-1">
            <TabsTrigger value="sales">
              Sales
            </TabsTrigger>
            <TabsTrigger value="products">
              Products
            </TabsTrigger>
            <TabsTrigger value="history">
              <span className="hidden sm:inline">Transaction History</span>
              <span className="sm:hidden">History</span>
            </TabsTrigger>
            <TabsTrigger value="hardware">Hardware</TabsTrigger>
            <TabsTrigger value="settings">
              Settings
            </TabsTrigger>
          </TabsList>


          <TabsContent value="sales">
            <fieldset disabled={completingSale} className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(340px,420px)]">
              <section aria-labelledby="pos-products" className="min-w-0 rounded-xl border bg-card">
                <div className="space-y-3 border-b p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 id="pos-products" className="text-lg font-semibold">Products</h2>
                      <Link href="/inventory" className="text-xs font-medium text-muted-foreground hover:underline">Manage inventory</Link>
                    </div>
                    <a href="#pos-sale" className="py-2 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-300 lg:hidden">
                      View sale ({itemCount})
                    </a>
                  </div>
                  <div className="grid gap-2 xl:grid-cols-2">
                    <div className="relative">
                      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input aria-label="Search products" placeholder="Search products" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} className="h-10 pl-9" />
                    </div>
                    {/* Barcode Scanner - PRIMARY ENTRY */}
                    <div>
                      <div className="flex gap-2">
                        <div className="relative flex-1 group">
                          {isSearchingBarcode ? (
                            <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-500 animate-spin" />
                          ) : (
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                          )}
                          <Input
                            aria-label="Scan barcode or SKU"
                            placeholder={isSearchingBarcode ? "Searching..." : "Scan or type barcode..."}
                            value={barcodeInput}
                            onChange={(e) => setBarcodeInput(e.target.value)}
                            onKeyDown={(event) => {
                              if (event.key !== 'Enter' || !barcodeInput.trim()) return;
                              event.preventDefault();
                              void handleBarcodeScan(barcodeInput);
                            }}
                            className="h-10 pl-9"
                          />
                        </div>
                        <BarcodeScanner
                          onScan={handleBarcodeScan}
                          buttonText=""
                          buttonVariant="outline"
                          buttonSize="sm"
                        />
                      </div>
                    </div>


                  </div>
                </div>
                <div className="p-4">
                  {catalogError && <p role="alert" className="mb-3 text-sm text-destructive">Some products could not sync. Reload the page to reconnect.</p>}
                  {loading ? <p role="status" className="py-10 text-center text-muted-foreground">Loading products…</p>
                    : filteredProducts.length === 0 ? (
                      <p className="py-10 text-center text-muted-foreground">{search ? 'No matching products.' : 'Add a product from the Products tab to start selling.'}</p>
                    ) : (
                      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-4">
                        {filteredProducts.map(product => {
                          const inCart = cart.find(item => item.id === product.id)?.quantity ?? 0;
                          const unavailable = product.stock !== undefined && inCart >= product.stock;
                          return (
                            <li key={product.id}>
                              <button type="button" disabled={unavailable} onClick={() => addToCart(product)}
                                className="flex h-full min-h-24 w-full flex-col justify-between gap-2 rounded-lg border bg-background p-3 text-left hover:border-emerald-600 hover:bg-emerald-50/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:opacity-50">
                                <span className="break-words text-sm font-medium">{product.name}</span>
                                <span className="flex w-full flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                                  <span className="text-sm font-semibold tabular-nums">{money(product.price)}</span>
                                  {product.stock !== undefined && <span className="text-xs text-muted-foreground">{product.stock <= 0 ? 'Sold out' : product.stock + ' in stock'}</span>}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                </div>
              </section>

              <section aria-labelledby="pos-sale" className="min-w-0 rounded-xl border bg-card lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
                <header className="flex items-center justify-between gap-2 border-b p-4">
                  <div>
                    <h2 id="pos-sale" className="scroll-mt-24 text-lg font-semibold">Current sale</h2>
                    <p className="text-xs text-muted-foreground">{itemCount} {itemCount === 1 ? 'item' : 'items'}</p>
                  </div>
                  {itemCount > 0 && <Button type="button" variant="ghost" size="sm" onClick={clearCart}>Clear sale</Button>}
                </header>
                {cart.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">Select a product or scan a barcode to begin.</p> : (
                  <ul className="max-h-64 divide-y overflow-y-auto">
                    {cart.map(item => (
                      <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-4 py-3">
                        <div className="min-w-0">
                          <p className="break-words text-sm font-medium">{item.name}</p>
                          <p className="text-xs text-muted-foreground">{money(item.price)} each</p>
                        </div>
                        <p className="text-right text-sm font-semibold tabular-nums">{money(item.price * item.quantity)}</p>
                        <div className="col-span-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label={'Decrease ' + item.name} onClick={() => updateQuantity(item.id!, -1)}><Minus className="h-3.5 w-3.5" /></Button>
                            <span className="min-w-5 text-center text-sm tabular-nums">{item.quantity}</span>
                            <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label={'Increase ' + item.name} disabled={(products.find(product => product.id === item.id)?.stock ?? Infinity) <= item.quantity} onClick={() => updateQuantity(item.id!, 1)}><Plus className="h-3.5 w-3.5" /></Button>
                          </div>
                          <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={'Remove ' + item.name} onClick={() => removeFromCart(item.id!)}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="space-y-4 border-t p-4">
                  <details className="rounded-lg border px-3 py-2">
                    <summary className="cursor-pointer text-sm font-medium">Sale options</summary>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <label className="space-y-1 text-xs">Tax rate (%)<Input type="number" min="0" max="100" step="0.01" value={Math.round(taxRate * 10000) / 100} onChange={event => setSaleTaxRate(Math.min(100, Math.max(0, Number(event.target.value) || 0)) / 100)} /></label>
                      <label className="space-y-1 text-xs">Discount ($)<Input type="number" min="0" step="0.01" disabled={Boolean(appliedCoupon)} value={discount || ''} onChange={event => setDiscount(Math.max(0, Number(event.target.value) || 0))} /></label>
                    </div>
                    <div className="mt-3 space-y-2">
                      {/* Coupon Section */}
                      <div className="p-3 bg-emerald-50/30 rounded-xl border border-emerald-100/50">
                        <Label className="text-[10px] mb-2 flex items-center gap-1.5 text-emerald-600 font-bold uppercase tracking-wider">
                          <Ticket className="h-3 w-3" />
                          Coupon
                        </Label>
                        {appliedCoupon ? (
                          <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-emerald-200 shadow-sm">
                            <div className="flex-1">
                              <div className="font-bold text-[11px] text-emerald-700 uppercase">{appliedCoupon.code}</div>
                              <div className="text-[9px] text-emerald-500 font-bold">
                                {appliedCoupon.discountType === 'percentage' ? `${appliedCoupon.discountValue}% OFF` : `$${appliedCoupon.discountValue.toFixed(2)} OFF`}
                              </div>
                            </div>
                            <Button size="icon" variant="ghost" onClick={removeCoupon} className="h-6 w-6 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full"><X className="h-3 w-3" /></Button>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <Input placeholder="Enter code" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && applyCoupon()} className="h-8 border-emerald-100 rounded-lg text-xs placeholder:text-emerald-300" />
                            <Button size="sm" onClick={() => applyCoupon()} className="h-8 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider">Apply</Button>
                          </div>
                        )}
                      </div>

                      {/* Gift Card Section */}
                      <div className="p-3 bg-pink-50/30 rounded-xl border border-pink-100/50">
                        <Label className="text-[10px] mb-2 flex items-center gap-1.5 text-pink-600 font-bold uppercase tracking-wider">
                          <Gift className="h-3 w-3" />
                          Gift Card
                        </Label>
                        {appliedGiftCard ? (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-pink-200 shadow-sm">
                              <div className="flex-1">
                                <div className="font-bold text-[10px] text-pink-700 uppercase">{appliedGiftCard.cardNumber}</div>
                                <div className="text-[9px] text-pink-500 font-bold">Bal: ${appliedGiftCard.balance.toFixed(2)}</div>
                              </div>
                              <Button size="icon" variant="ghost" onClick={removeGiftCard} className="h-6 w-6 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full"><X className="h-3 w-3" /></Button>
                            </div>
                            <Input type="number" step="0.01" placeholder="Use amount" value={giftCardAmount || ''} onChange={(e) => setGiftCardAmount(Math.min(parseFloat(e.target.value) || 0, appliedGiftCard.balance, totals.total))} className="h-8 border-pink-100 rounded-lg text-xs" />
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <Input placeholder="Card #" value={giftCardNumber} onChange={(e) => setGiftCardNumber(e.target.value)} className="h-8 border-pink-100 rounded-lg text-xs" />
                            <div className="flex gap-2">
                              <Input type="password" placeholder="PIN" value={giftCardPIN} onChange={(e) => setGiftCardPIN(e.target.value)} className="flex-1 h-8 border-pink-100 rounded-lg text-xs" />
                              <Button size="sm" onClick={applyGiftCard} className="h-8 bg-pink-600 hover:bg-pink-700 text-white text-[10px] font-bold uppercase tracking-wider">Apply</Button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Customer Section */}
                      <div className="p-3 bg-slate-100/50 rounded-xl border border-slate-200/50 space-y-2">
                        <Label className="text-[10px] flex items-center gap-1.5 text-slate-600 font-bold uppercase tracking-widest">
                          <Building2 className="h-3 w-3" />
                          Customer
                        </Label>
                        <Input placeholder="Customer Name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="h-9 border-slate-200 rounded-lg text-xs" />
                        <div className="space-y-2">
                          <Input placeholder="Email Address" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="h-9 border-slate-200 rounded-lg text-xs" />
                          {customerEmail && (
                            <div className="flex items-center gap-2 px-1">
                              <Switch id="email-receipt" checked={sendEmailReceipt} onCheckedChange={setSendEmailReceipt} className="scale-75 origin-left" />
                              <Label htmlFor="email-receipt" className="text-[9px] font-bold uppercase text-blue-500 tracking-tighter">Auto-Email Receipt</Label>
                            </div>
                          )}
                        </div>
                        <Input placeholder="Phone Number" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="h-9 border-slate-200 rounded-lg text-xs" />
                      </div>
                    </div>
                  </details>
                  <dl className="space-y-1 text-sm tabular-nums">
                    <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(totals.subtotal)}</dd></div>
                    <div className="flex justify-between"><dt>Tax ({Math.round(taxRate * 10000) / 100}%)</dt><dd>{money(totals.tax)}</dd></div>
                    {totals.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{money(totals.discount)}</dd></div>}
                    {giftCardTender > 0 && <div className="flex justify-between"><dt>Gift card</dt><dd>−{money(giftCardTender)}</dd></div>}
                    <div className="flex items-baseline justify-between border-t pt-2 text-lg font-semibold"><dt>Amount due</dt><dd>{money(amountDue)}</dd></div>
                  </dl>
                  {cartNeedsReview && !loading && !catalogError && (
                    <div role="status" className="space-y-2 rounded-lg border p-3 text-sm">
                      <p>Prices or stock changed while this sale was open.</p>
                      <Button type="button" variant="outline" size="sm" onClick={refreshSale}>Update sale from inventory</Button>
                    </div>
                  )}
                  <Button
                    type="button"
                    className="h-12 w-full justify-between px-4 font-semibold"
                    disabled={!cart.length || completingSale || isSearchingBarcode || cartNeedsReview}
                    onClick={() => {
                      setPaymentMethod('cash');
                      setCashReceived('');
                      setExternalPaymentConfirmed(false);
                      setPaymentOpen(true);
                    }}
                  >
                    <span>Take payment</span>
                    <span className="tabular-nums">{money(amountDue)}</span>
                  </Button>
                  <Dialog open={paymentOpen} onOpenChange={open => {
                    if (!checkoutLock.current) setPaymentOpen(open);
                  }}>
                    <DialogContent role="dialog" aria-modal="true" aria-labelledby="pos-payment-title" className="max-h-[90dvh] overflow-y-auto sm:max-w-lg" onKeyDown={event => { if (event.key === "Escape" && !checkoutLock.current) setPaymentOpen(false); }}>
                      <DialogHeader>
                        <DialogTitle id="pos-payment-title">Take payment</DialogTitle>
                        <DialogDescription>{itemCount} {itemCount === 1 ? 'item' : 'items'} in this sale</DialogDescription>
                      </DialogHeader>
                      <div className="rounded-lg border bg-muted/50 p-4">
                        <p className="text-sm text-muted-foreground">Amount due</p>
                        <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">{money(amountDue)}</p>
                      </div>
                      <form className="space-y-4" onSubmit={event => {
                        event.preventDefault();
                        void handleCheckout();
                      }}>
                        <fieldset disabled={completingSale} className="space-y-4">
                          <legend className="mb-2 text-sm font-medium">Payment method</legend>
                          <div className="grid grid-cols-3 gap-2">
                            {(['cash', 'card', 'digital'] as const).map(method => (
                              <Button type="button" key={method} variant={paymentMethod === method ? 'default' : 'outline'} aria-pressed={paymentMethod === method} className="h-11 capitalize" onClick={() => {
                                setPaymentMethod(method);
                                setExternalPaymentConfirmed(false);
                              }}>{method}</Button>
                            ))}
                          </div>
                          {paymentMethod === 'cash' ? (
                            <div className="space-y-3">
                              <Label htmlFor="pos-cash">Cash received</Label>
                              <Input id="pos-cash" autoFocus className="h-12 text-lg tabular-nums" inputMode="decimal" type="number" min="0" step="0.01" value={cashReceived} onChange={event => setCashReceived(event.target.value)} placeholder="0.00" />
                              <div className="flex flex-wrap gap-2">
                                <Button type="button" variant="outline" onClick={() => setCashReceived(amountDue.toFixed(2))}>Exact cash</Button>
                                {cashPresets.map(value => (
                                  <Button type="button" variant="outline" key={value} onClick={() => setCashReceived(value.toFixed(2))}>{money(value)}</Button>
                                ))}
                              </div>
                              <div className="flex justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm font-medium tabular-nums" role="status">
                                <span>{validCash && cash >= amountDue ? 'Change due' : 'Cash still due'}</span>
                                <span>{money(validCash && cash >= amountDue ? change : amountDue - (validCash ? cash : 0))}</span>
                              </div>
                            </div>
                          ) : (
                            <label className="flex items-start gap-3 rounded-lg border p-3 text-sm">
                              <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-emerald-700" checked={externalPaymentConfirmed} onChange={event => setExternalPaymentConfirmed(event.target.checked)} />
                              <span>I confirmed payment on the {paymentMethod === 'card' ? 'card terminal' : 'payment app'}.</span>
                            </label>
                          )}
                        </fieldset>
                        {cartNeedsReview && <p role="alert" className="text-sm text-destructive">Close payment and update the sale to use the current prices and stock.</p>}
                        <Button type="submit" className="h-12 w-full font-semibold" disabled={completingSale || cartNeedsReview || (paymentMethod === 'cash' ? !validCash || cash < amountDue : !externalPaymentConfirmed)}>
                          {completingSale ? 'Saving sale…' : paymentMethod === 'cash' ? 'Complete cash sale' : 'Record payment'}
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </section>
            </fieldset>
          </TabsContent>

          {/* Gift Cards Tab */}
          <TabsContent value="giftcards" className="space-y-4">
            <GiftCardsTab />
          </TabsContent>

          {/* Coupons Tab */}
          <TabsContent value="coupons" className="space-y-4">
            <CouponsTab />
          </TabsContent>

          {/* Products Tab */}
          <TabsContent value="products" className="space-y-4">
            <Card className="border-0 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-emerald-50 border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl font-bold text-gray-900">Manage Products</CardTitle>
                    <CardDescription className="text-sm mt-1">Add and manage products for POS</CardDescription>
                  </div>
                  <ProductDialog userId={businessId!} />
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                {loading ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                      <p className="text-muted-foreground">Loading products...</p>
                    </div>
                  </div>
                ) : products.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 px-4">
                    <div className="p-6 rounded-full bg-gradient-to-br from-blue-100 to-emerald-100 mb-6 shadow-lg">
                      <Package className="h-16 w-16 text-blue-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">No products yet</h3>
                    <p className="text-muted-foreground text-center mb-6 max-w-md">
                      Get started by adding your first product to the POS system. You can add products with images, prices, and stock levels.
                    </p>
                    <ProductDialog userId={businessId!} />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {products.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        userId={businessId!}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Transaction History Tab */}
          <TabsContent value="history" className="mt-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="p-5 sm:p-6 border-b border-gray-200">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Transaction History</h2>
                <p className="text-sm text-gray-500 mt-1">View all past transactions with item details and timestamps</p>
              </div>
              <div className="p-5 sm:p-6">
                {transactions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20">
                    <div className="p-4 rounded-full bg-gray-100 mb-4">
                      <History className="h-12 w-12 text-gray-400" />
                    </div>
                    <p className="text-gray-900 font-semibold text-lg">No transactions yet</p>
                    <p className="text-sm text-gray-500 mt-1">Your transaction history will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {transactions.map((transaction) => (
                      <div
                        key={transaction.id}
                        className="bg-white border-2 border-gray-200 rounded-lg p-5 sm:p-6 hover:border-blue-300 hover:shadow-md transition-all"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start gap-5">
                          {/* Main Content */}
                          <div className="flex-1 min-w-0">
                            {/* Header */}
                            <div className="flex items-start justify-between mb-4">
                              <div>
                                <div className="flex items-center gap-3 mb-2">
                                  <h3 className="font-bold text-lg text-gray-900">{transaction.transactionNumber}</h3>
                                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${transaction.status === 'completed'
                                    ? 'bg-blue-100 text-blue-700'
                                    : transaction.status === 'refunded'
                                      ? 'bg-gray-100 text-gray-700'
                                      : 'bg-yellow-100 text-yellow-700'
                                    }`}>
                                    {transaction.status}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                  <Clock className="h-4 w-4" />
                                  <span>{transaction.createdAt.toLocaleString()}</span>
                                </div>
                              </div>
                            </div>

                            {/* Items */}
                            <div className="mb-4">
                              <div className="text-xs font-semibold text-gray-500 uppercase mb-2">Items</div>
                              <div className="space-y-2">
                                {transaction.items.map((item, index) => {
                                  const itemTime = item.timestamp instanceof Date
                                    ? item.timestamp
                                    : new Date(item.timestamp);
                                  return (
                                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                                      <div className="flex-1">
                                        <div className="font-semibold text-gray-900 mb-1">{item.name}</div>
                                        <div className="flex items-center gap-3 text-xs text-gray-600">
                                          <span className="flex items-center gap-1">
                                            <Clock className="h-3 w-3" />
                                            {itemTime.toLocaleTimeString('en-US', {
                                              hour: '2-digit',
                                              minute: '2-digit',
                                              hour12: true
                                            })}
                                          </span>
                                          <span>Qty: {item.quantity}</span>
                                          <span>@ ${item.price.toFixed(2)}</span>
                                        </div>
                                      </div>
                                      <div className="font-bold text-gray-900 ml-4">${item.subtotal.toFixed(2)}</div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Totals */}
                            <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                              <div className="space-y-1 text-sm">
                                <div className="text-gray-600">Subtotal: <span className="font-semibold text-gray-900">${transaction.subtotal.toFixed(2)}</span></div>
                                {transaction.tax > 0 && (
                                  <div className="text-gray-600">Tax: <span className="font-semibold text-gray-900">${transaction.tax.toFixed(2)}</span></div>
                                )}
                                {transaction.discount > 0 && (
                                  <div className="text-gray-600">Discount: <span className="font-semibold text-red-600">-${transaction.discount.toFixed(2)}</span></div>
                                )}
                              </div>
                              <div className="text-right">
                                <div className={`font-bold text-2xl ${transaction.status === 'refunded' ? 'text-red-600' : 'text-gray-900'
                                  }`}>
                                  {transaction.status === 'refunded' ? '-' : ''}${Math.abs(transaction.total).toFixed(2)}
                                </div>
                                <div className="text-xs text-gray-500 mt-1 capitalize">{transaction.paymentMethod}</div>
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex flex-wrap gap-2 lg:flex-col lg:min-w-[140px] overflow-visible">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDownloadTransactionPNG(transaction)}
                              className="flex-1 lg:w-full min-w-fit whitespace-nowrap"
                              title="Download as PNG"
                            >
                              <Download className="h-4 w-4 mr-2 flex-shrink-0" />
                              <span className="hidden sm:inline">Download</span>
                              <span className="sm:hidden">DL</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEmailTransaction(transaction)}
                              className="flex-1 lg:w-full min-w-fit whitespace-nowrap"
                              title="Email receipt"
                            >
                              <Mail className="h-4 w-4 mr-2 flex-shrink-0" />
                              <span className="hidden sm:inline">Email</span>
                              <span className="sm:hidden">Mail</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setCurrentTransaction(transaction);
                                setShowReceipt(true);
                              }}
                              className="flex-1 lg:w-full min-w-fit whitespace-nowrap"
                            >
                              <Printer className="h-4 w-4 mr-2 flex-shrink-0" />
                              <span>Print</span>
                            </Button>
                            {transaction.status === 'completed' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRefund(transaction)}
                                className="flex-1 lg:w-full min-w-fit whitespace-nowrap text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                              >
                                <History className="h-4 w-4 mr-2 flex-shrink-0" />
                                <span>Refund</span>
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="hardware" className="mt-6"><RegisterHardware /></TabsContent>
          <TabsContent value="settings" className="mt-5">
            <div className="mx-auto grid max-w-6xl items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <form
              className="min-w-0 space-y-4"
              onSubmit={async event => {
                event.preventDefault();
                if (!businessId || !receiptSettings || savingSettings || uploadingLogo) return;
                const percent = Number(defaultTaxPercent);
                if (defaultTaxPercent.trim() === '' || !Number.isFinite(percent) || percent < 0 || percent > 100) {
                  toast.error('Enter a default tax rate from 0 to 100');
                  return;
                }
                setSavingSettings(true);
                const settingsToSave = {
                  ...receiptSettings,
                  userId: businessId,
                  defaultTaxRate: percent / 100,
                  receiptSize,
                  customReceiptWidth: receiptSize === 'custom' ? customWidth : receiptSettings.customReceiptWidth,
                  customReceiptHeight: receiptSize === 'custom' ? customHeight : receiptSettings.customReceiptHeight,
                };
                try {
                  const result = await posReceiptService.saveReceiptSettings(settingsToSave);
                  if (!result.success) {
                    toast.error(result.error || 'Unable to save POS settings');
                    return;
                  }
                  setSavedReceiptSettings(settingsToSave);
                  toast.success('POS settings saved');
                } finally {
                  setSavingSettings(false);
                }
              }}
            >
              <header className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold tracking-tight">Register settings</h2>
                <Button type="submit" disabled={!receiptSettings || savingSettings || uploadingLogo}>
                  {savingSettings ? 'Saving…' : 'Save settings'}
                </Button>
              </header>

              <fieldset disabled={!receiptSettings || savingSettings} className="space-y-4">
                <section className="rounded-xl border bg-card p-4 sm:p-5">
                  <h3 className="font-semibold">Store and tax</h3>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {([
                      ['storeName', 'Store name', 'text'],
                      ['storeAddress', 'Store address', 'text'],
                      ['storePhone', 'Store phone', 'tel'],
                      ['storeEmail', 'Store email', 'email'],
                    ] as const).map(([field, label, type]) => (
                      <div key={field} className="space-y-1.5">
                        <Label htmlFor={'pos-' + field}>{label}</Label>
                        <Input id={'pos-' + field} type={type} placeholder={field === 'storeName' ? 'BlizFlow' : undefined} value={field === 'storeName' && receiptSettings?.storeName === 'Your Store Name' ? '' : receiptSettings?.[field] ?? ''} onChange={event => {
                          const value = event.target.value;
                          setReceiptSettings(current => current ? { ...current, [field]: value } : current);
                        }} />
                      </div>
                    ))}
                    <div className="space-y-1.5">
                      <Label htmlFor="pos-default-tax">Default tax rate (%)</Label>
                      <Input id="pos-default-tax" type="number" min="0" max="100" step="0.01" value={defaultTaxPercent} onChange={event => setDefaultTaxPercent(event.target.value)} />
                    </div>
                  </div>
                  <details className="mt-4 border-t pt-3">
                    <summary className="cursor-pointer text-sm font-medium">Business and tax numbers</summary>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      {([
                        ['businessNumber', 'Business number'],
                        ['gstNumber', 'GST number'],
                        ['hstNumber', 'HST number'],
                      ] as const).map(([field, label]) => (
                        <div key={field} className="space-y-1.5">
                          <Label htmlFor={'pos-' + field}>{label}</Label>
                          <Input id={'pos-' + field} value={receiptSettings?.[field] ?? ''} onChange={event => {
                            const value = event.target.value;
                            setReceiptSettings(current => current ? { ...current, [field]: value } : current);
                          }} />
                        </div>
                      ))}
                    </div>
                  </details>
                </section>

                <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
                  <h3 className="font-semibold">Receipts</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="pos-receipt-paper">Default paper size</Label>
                      <select id="pos-receipt-paper" value={receiptSize} onChange={event => setReceiptSize(event.target.value as typeof receiptSize)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                        <option value="58mm">58 mm thermal</option>
                        <option value="80mm">80 mm thermal</option>
                        <option value="letter">US Letter</option>
                        <option value="a4">A4</option>
                        <option value="custom">Custom</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pos-receipt-footer">Footer message</Label>
                      <Input id="pos-receipt-footer" value={receiptSettings?.footerMessage ?? ''} onChange={event => {
                        const footerMessage = event.target.value;
                        setReceiptSettings(current => current ? { ...current, footerMessage } : current);
                      }} />
                    </div>
                    {receiptSize === 'custom' && (
                      <>
                        <div className="space-y-1.5"><Label htmlFor="pos-paper-width">Width (mm)</Label><Input id="pos-paper-width" type="number" min="30" max="300" required value={customWidth || ''} onChange={event => setCustomWidth(Number(event.target.value))} /></div>
                        <div className="space-y-1.5"><Label htmlFor="pos-paper-height">Height (mm)</Label><Input id="pos-paper-height" type="number" min="40" max="1000" required value={customHeight || ''} onChange={event => setCustomHeight(Number(event.target.value))} /></div>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                    {([['showBarcode', 'Barcode'], ['showQRCode', 'Receipt QR code'], ['showLogo', 'Store logo']] as const).map(([field, label]) => (
                      <div className="flex items-center gap-2" key={field}>
                        <Switch id={'pos-' + field} className="data-[state=checked]:bg-emerald-700" checked={Boolean(receiptSettings?.[field])} onCheckedChange={value => setReceiptSettings(current => current ? { ...current, [field]: value } : current)} />
                        <Label htmlFor={'pos-' + field}>{label}</Label>
                      </div>
                    ))}
                  </div>
                  {receiptSettings?.showLogo && (
                    <div className="space-y-1.5">
                      <Label htmlFor="pos-receipt-logo">Upload receipt logo</Label>
                      <Input id="pos-receipt-logo" type="file" accept="image/*" disabled={uploadingLogo} onChange={handleLogoUpload} />
                      {receiptSettings.storeLogo && <p className="text-xs text-muted-foreground">Logo is set.</p>}
                    </div>
                  )}
                  <details className="border-t pt-3">
                    <summary className="cursor-pointer text-sm font-medium">Email receipts</summary>
                    <div className="mt-3 space-y-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="pos-email-subject">Email subject</Label>
                        <Input id="pos-email-subject" value={receiptSettings?.emailSubject ?? ''} onChange={event => {
                          const emailSubject = event.target.value;
                          setReceiptSettings(current => current ? { ...current, emailSubject } : current);
                        }} />
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch id="pos-email-image" className="data-[state=checked]:bg-emerald-700" checked={receiptSettings?.emailIncludePNG !== false} onCheckedChange={emailIncludePNG => setReceiptSettings(current => current ? { ...current, emailIncludePNG } : current)} />
                        <Label htmlFor="pos-email-image">Attach receipt image when available</Label>
                      </div>
                    </div>
                  </details>
                </section>
              </fieldset>

              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={() => setActiveTab('hardware')}>Hardware setup</Button>
                <Button type="button" variant="outline" onClick={() => setActiveTab('giftcards')}>Gift cards</Button>
                <Button type="button" variant="outline" onClick={() => setActiveTab('coupons')}>Coupons</Button>
              </div>
            </form>
            <aside aria-labelledby="pos-receipt-preview-title" className="min-w-0 rounded-xl border bg-card p-4 lg:sticky lg:top-20">
              <h3 id="pos-receipt-preview-title" className="font-semibold">Receipt preview</h3>
              <p className="mb-3 mt-1 text-sm text-muted-foreground">Sample sale · Updates as you edit</p>
              {receiptSettings ? (
                <ReceiptTemplate
                  preview
                  transaction={sampleReceipt}
                  storeName="BlizFlow"
                  printerSize={receiptSize}
                  receiptSettings={{
                    ...receiptSettings,
                    customReceiptWidth: customWidth,
                    customReceiptHeight: customHeight,
                  }}
                />
              ) : (
                <p role="status" className="text-sm text-muted-foreground">Loading receipt settings…</p>
              )}
            </aside>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Receipt Template */}
      {showReceipt && currentTransaction && (
        <ReceiptTemplate
          transaction={currentTransaction}
          storeName={user?.displayName || user?.email?.split('@')[0] || 'Your Store Name'}
          receiptSettings={savedReceiptSettings ?? undefined}
          cashierName={user?.displayName || user?.email || 'Cashier'}
          printerSize={savedReceiptSettings?.receiptSize ?? '80mm'}
          onClose={() => setShowReceipt(false)}
        />
      )}
    </div>
  );
}

