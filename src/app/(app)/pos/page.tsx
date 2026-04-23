'use client';

import { useState, useEffect, useRef } from 'react';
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
  ShoppingCart, Plus, Minus, Trash2, Printer, Search, Clock, DollarSign,
  X, Save, History, Package, Calculator, FileText, Edit, Image as ImageIcon, Upload,
  Gift, Ticket, Scan, CreditCard, Settings, Palette, Building2, Ruler, Mail, Send, Download, Type, Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import Image from 'next/image';
import ReceiptTemplate from '@/components/pos/ReceiptTemplate';
import { storage } from '@/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import GiftCardsTab from './components/GiftCardsTab';
import CouponsTab from './components/CouponsTab';
import BarcodeScanner from '@/components/pos/BarcodeScanner';
import posReceiptService, { ReceiptSettings } from '@/services/posReceiptService';
import receiptThemeService from '@/services/receiptThemeService';
import { Switch } from '@/components/ui/switch';
import AIPOSAssistant from '@/components/pos/AIPOSAssistant';
import { optimizeImage, formatFileSize } from '@/lib/utils/imageOptimizer';
import lootopsStorageService from '@/services/lootopsStorageService';

// Product Dialog Component
function ProductDialog({ userId, onSuccess }: { userId: string; onSuccess: () => void }) {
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
            onSuccess();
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
  onUpdate
}: {
  product: POSProduct;
  userId: string;
  onUpdate: () => void;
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
        onUpdate();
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
                    <p className="text-xs font-bold text-purple-600 flex justify-between">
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
            <DialogTitle>Edit Product</DialogTitle>
            <DialogDescription>
              Update product information
            </DialogDescription>
          </DialogHeader>
          <ProductForm
            userId={userId}
            product={product}
            onSuccess={() => {
              onUpdate();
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

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label>Product Name *</Label>
        <Input
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Enter product name"
          required
          disabled={isSubmitting}
          className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label>Buy Cost</Label>
          <Input
            type="number"
            step="0.01"
            value={formData.buyPrice || ''}
            onChange={(e) => setFormData({ ...formData, buyPrice: parseFloat(e.target.value) || 0 })}
            placeholder="0.00"
            min="0"
            disabled={isSubmitting}
            className="flex w-full h-11 min-h-[44px] border border-blue-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
          />
        </div>
        <div>
          <Label>Sell Price *</Label>
          <Input
            type="number"
            step="0.01"
            value={formData.price || ''}
            onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
            placeholder="0.00"
            required
            min="0"
            disabled={isSubmitting}
            className="flex w-full h-11 min-h-[44px] border border-green-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
          />
        </div>
        <div>
          <Label>Category</Label>
          <Input
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            placeholder="e.g., Electronics"
            disabled={isSubmitting}
            className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Barcode</Label>
          <Input
            value={formData.barcode}
            onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
            placeholder="Barcode"
            disabled={isSubmitting}
            className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
        <div>
          <Label>SKU</Label>
          <Input
            value={formData.sku}
            onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
            placeholder="SKU"
            disabled={isSubmitting}
            className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
      </div>
      <div>
        <Label>Description</Label>
        <Textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Product description"
          rows={3}
          disabled={isSubmitting}
        />
      </div>
      <div>
        <Label>Product Image</Label>
        <div className="space-y-2">
          {imagePreview ? (
            <div className="relative w-full h-48 border rounded-lg overflow-hidden">
              <Image
                src={imagePreview}
                alt="Product preview"
                fill
                className="object-cover"
              />
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="absolute top-2 right-2"
                onClick={() => {
                  setImagePreview(null);
                  setFormData({ ...formData, image: '' });
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="border-2 border-dashed rounded-lg p-8 text-center">
              <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground mb-2">No image uploaded</p>
            </div>
          )}
          <Input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            disabled={isSubmitting || uploadingImage}
            className="cursor-pointer"
          />
          {uploadingImage && (
            <p className="text-xs text-muted-foreground">Uploading image...</p>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Stock Quantity</Label>
          <Input
            type="number"
            value={formData.stock || ''}
            onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })}
            placeholder="0"
            min="0"
            disabled={isSubmitting}
            className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
          />
        </div>
        <div>
          <Label>Supplier Name</Label>
          <Input
            value={formData.purchaseSource}
            onChange={(e) => setFormData({ ...formData, purchaseSource: e.target.value })}
            placeholder="e.g. Alibaba"
            disabled={isSubmitting}
            className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Purchase Link (URL)</Label>
          <Input
            value={formData.purchaseLink}
            onChange={(e) => setFormData({ ...formData, purchaseLink: e.target.value })}
            placeholder="https://..."
            disabled={isSubmitting}
            className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
          />
        </div>
        <div>
          <Label>Supplier Email</Label>
          <Input
            type="email"
            value={formData.purchaseEmail}
            onChange={(e) => setFormData({ ...formData, purchaseEmail: e.target.value })}
            placeholder="supplier@example.com"
            disabled={isSubmitting}
            className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
          />
        </div>
      </div>
      <div className="flex gap-2 pt-2">
        <Button
          type="submit"
          className="flex-1"
          disabled={isSubmitting || uploadingImage}
        >
          <div className="icon-with-text">
            <Save className="h-4 w-4" />
            <span>
              {(isSubmitting || uploadingImage)
                ? (product?.id ? 'Updating...' : 'Creating...')
                : (product?.id ? 'Update Product' : 'Create Product')
              }
            </span>
          </div>
        </Button>
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isSubmitting}
          >
            <div className="icon-with-text">
              <X className="h-4 w-4" />
              <span>Cancel</span>
            </div>
          </Button>
        )}
      </div>
    </form>
  );
}

export default function POSPage() {
  const { user, businessId, isOwner, isStaff, role } = useBusinessUser();
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [isSearchingBarcode, setIsSearchingBarcode] = useState(false);
  const [activeTab, setActiveTab] = useState('sales');
  const [cart, setCart] = useState<POSItem[]>([]);
  const [products, setProducts] = useState<POSProduct[]>([]);
  const [transactions, setTransactions] = useState<POSTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [taxRate, setTaxRate] = useState(0.08); // 8% default
  const [discount, setDiscount] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [giftCardNumber, setGiftCardNumber] = useState('');
  const [giftCardPIN, setGiftCardPIN] = useState('');
  const [appliedGiftCard, setAppliedGiftCard] = useState<GiftCard | null>(null);
  const [giftCardAmount, setGiftCardAmount] = useState(0);
  const [barcodeInput, setBarcodeInput] = useState('');
  const barcodeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastBarcodeTimeRef = useRef<number>(0);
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
  const [selectedThemeId, setSelectedThemeId] = useState<string>('professional-1');
  const [receiptSize, setReceiptSize] = useState<'58mm' | '80mm' | 'a4' | 'custom'>('80mm');
  const [customWidth, setCustomWidth] = useState(80);
  const [customHeight, setCustomHeight] = useState(200);
  const [savingSettings, setSavingSettings] = useState(false);
  const [activeSettingSection, setActiveSettingSection] = useState<string>('business');
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    if (businessId) {
      loadProducts();
      loadTransactions();
      loadReceiptSettings();
    }
  }, [businessId]);

  const loadReceiptSettings = async () => {
    if (!user || !businessId) return;
    try {
      const settings = await posReceiptService.getReceiptSettings(businessId);
      if (settings) {
        setReceiptSettings(settings);
        setSelectedThemeId(settings.receiptThemeId || 'professional-1');
        setReceiptSize(settings.receiptSize || '80mm');
        if (settings.customReceiptWidth) setCustomWidth(settings.customReceiptWidth);
        if (settings.customReceiptHeight) setCustomHeight(settings.customReceiptHeight);
      }
    } catch (error) {
      console.error('Error loading receipt settings:', error);
    }
  };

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

  const loadProducts = async () => {
    if (!user || !businessId) return;
    setLoading(true);
    try {
      const prods = await posService.getProducts(businessId);
      setProducts(prods);
    } catch (error) {
      console.error('Error loading products:', error);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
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
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
      setCart(cart.map(item =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, {
        id: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        category: product.category,
        barcode: product.barcode,
        sku: product.sku,
        isInventorySystem: product.isInventorySystem,
      }]);
    }
    toast.success(`${product.name} added to cart`);
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    setCart(cart.map(item =>
      item.id === itemId ? { ...item, quantity } : item
    ));
  };

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter(item => item.id !== itemId));
  };

  const clearCart = () => {
    setCart([]);
    setDiscount(0);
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
    if (!user || !businessId || !barcode.trim() || isSearchingBarcode) return;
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
    if (!user || !businessId || cart.length === 0) {
      toast.error('Cart is empty');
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

    if (paymentMethod === 'cash' && !cashReceived) {
      toast.error('Please enter cash received amount');
      return;
    }

    try {
      const now = new Date();
      const itemsWithTimestamp = cart.map(item => ({
        itemId: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.price * item.quantity,
        timestamp: now,
      }));

      const totals = posService.calculateTotals(cart, taxRate, discount);
      const giftCardDiscount = giftCardAmount || 0;
      const finalTotal = totals.total - giftCardDiscount;

      // Apply gift card if used
      if (appliedGiftCard && giftCardAmount > 0) {
        const useResult = await giftCardService.useGiftCard(
          businessId,
          appliedGiftCard.id!,
          giftCardAmount
        );
        if (!useResult.success) {
          toast.error(useResult.error || 'Failed to use gift card');
          return;
        }
      }

      // Apply coupon if used
      if (appliedCoupon) {
        await couponService.applyCoupon(businessId, appliedCoupon.id!);
      }

      let cashReceivedAmount = 0;
      let changeAmount = 0;
      if (paymentMethod === 'cash' && cashReceived) {
        cashReceivedAmount = parseFloat(cashReceived);
        changeAmount = cashReceivedAmount - finalTotal;
        if (changeAmount < 0) {
          toast.error('Cash received is less than total amount');
          return;
        }
      }

      // Build transaction object, omitting undefined values
      const transactionData: any = {
        items: itemsWithTimestamp,
        subtotal: totals.subtotal,
        tax: totals.tax,
        discount: totals.discount + giftCardDiscount, // Include gift card as discount
        total: finalTotal,
        paymentMethod,
        status: 'completed',
      };

      // Add coupon and gift card info to notes
      const notes = [];
      if (appliedCoupon) {
        notes.push(`Coupon: ${appliedCoupon.code}`);
      }
      if (appliedGiftCard && giftCardAmount > 0) {
        notes.push(`Gift Card: ${appliedGiftCard.cardNumber} ($${giftCardAmount.toFixed(2)})`);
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

      const result = await posService.createTransaction(businessId!, transaction);

      if (result.success && result.id) {
        const fullTransaction = await posService.getTransaction(businessId!, result.id);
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

          clearCart();
          loadTransactions();
          loadProducts(); // Reload products to update stock
        }
      } else {
        toast.error(result.error || 'Failed to complete transaction');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to complete transaction');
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
        loadProducts(); // Reload to update stock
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
      const includePNG = receiptSettings?.emailIncludePNG !== false;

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

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.barcode?.includes(searchQuery) ||
    product.sku?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totals = posService.calculateTotals(cart, taxRate, discount);
  const change = paymentMethod === 'cash' && cashReceived
    ? Math.max(0, parseFloat(cashReceived) - totals.total)
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      <div className="container mx-auto py-6 px-4 max-w-7xl">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="p-2.5 sm:p-3 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 shadow-md">
              <ShoppingCart className="h-6 w-6 sm:h-7 sm:w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900">
                Point of Sale
              </h1>
              <p className="text-gray-600 text-sm sm:text-base mt-0.5">
                Process sales, track transactions, and print receipts
              </p>
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="inline-flex h-12 sm:h-14 items-center justify-start rounded-lg bg-gray-100 p-1.5 text-gray-600 w-full overflow-x-auto">
            <TabsTrigger
              value="sales"
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md px-4 sm:px-6 py-2.5 text-sm sm:text-base font-semibold ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm data-[state=inactive]:hover:text-gray-900"
            >
              Sales
            </TabsTrigger>
            <TabsTrigger
              value="products"
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md px-4 sm:px-6 py-2.5 text-sm sm:text-base font-semibold ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm data-[state=inactive]:hover:text-gray-900"
            >
              Products
            </TabsTrigger>
            <TabsTrigger
              value="history"
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md px-4 sm:px-6 py-2.5 text-sm sm:text-base font-semibold ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm data-[state=inactive]:hover:text-gray-900"
            >
              <span className="hidden sm:inline">Transaction History</span>
              <span className="sm:hidden">History</span>
            </TabsTrigger>
            <TabsTrigger
              value="settings"
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md px-4 sm:px-6 py-2.5 text-sm sm:text-base font-semibold ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm data-[state=inactive]:hover:text-gray-900"
            >
              Settings
            </TabsTrigger>
          </TabsList>

          {/* Sales Tab */}
          <TabsContent value="sales" className="space-y-4 sm:space-y-6 mt-4 sm:mt-6">
            {/* AI Assistant */}
            {user && (
              <AIPOSAssistant
                userId={businessId || ''}
                currentCart={cart.map(item => ({
                  id: item.id!,
                  name: item.name,
                  category: products.find(p => p.id === item.id)?.category,
                }))}
                customerEmail={customerEmail}
                customerName={customerName}
                onProductAdd={(productId) => {
                  const product = products.find(p => p.id === productId);
                  if (product) {
                    addToCart(product);
                  }
                }}
              />
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
              {/* Products Grid */}
              <div className="lg:col-span-2 order-2 lg:order-1">
                <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                  <div className="p-5 sm:p-6 border-b border-gray-200">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div>
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Products</h2>
                        <p className="text-sm text-gray-500 mt-1">Select a product to add to cart</p>
                      </div>
                      <div className="w-full sm:max-w-sm">
                        <div className="relative">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 z-10 h-5 w-5 text-gray-400 pointer-events-none md:hidden" />
                          <Input
                            placeholder="Search products..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full h-12 border border-gray-300 rounded-lg bg-white pr-4 pl-11 md:pl-4 py-0 text-sm placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-5 sm:p-6">
                    {loading ? (
                      <div className="flex items-center justify-center py-20">
                        <div className="text-center">
                          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                          <p className="text-gray-600">Loading products...</p>
                        </div>
                      </div>
                    ) : filteredProducts.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-20">
                        <div className="p-4 rounded-full bg-gray-100 mb-4">
                          <Package className="h-12 w-12 text-gray-400" />
                        </div>
                        <p className="text-gray-900 font-semibold text-lg">No products found</p>
                        <p className="text-sm text-gray-500 mt-1">Try adjusting your search query</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                        {filteredProducts.map((product) => {
                          const isOutOfStock = product.stock !== undefined && product.stock <= 0;
                          const isLowStock = product.stock !== undefined && product.stock > 0 && product.stock <= 5;
                          return (
                            <div
                              key={product.id}
                              className={`relative bg-white rounded-lg border-2 transition-all duration-200 overflow-hidden group ${isOutOfStock
                                ? 'opacity-60 cursor-not-allowed border-gray-200'
                                : 'cursor-pointer border-gray-200 hover:border-blue-500 hover:shadow-lg'
                                }`}
                              onClick={() => !isOutOfStock && addToCart(product)}
                            >
                              {/* Product Image */}
                              <div className="relative w-full aspect-square bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden">
                                {product.image ? (
                                  <Image
                                    src={product.image}
                                    alt={product.name}
                                    fill
                                    className="object-cover group-hover:scale-105 transition-transform duration-200"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100">
                                    <Package className="h-12 w-12 text-blue-400" />
                                  </div>
                                )}
                                {isOutOfStock && (
                                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                    <span className="text-white font-semibold text-xs bg-red-600 px-3 py-1.5 rounded">OUT OF STOCK</span>
                                  </div>
                                )}
                                {isLowStock && !isOutOfStock && (
                                  <div className="absolute top-2 right-2">
                                    <span className="bg-red-500 text-white text-xs font-semibold px-2 py-1 rounded shadow-md">Low Stock</span>
                                  </div>
                                )}
                                {!isOutOfStock && (
                                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100">
                                    <div className="bg-white rounded-full p-2 shadow-lg">
                                      <Plus className="h-5 w-5 text-blue-600" />
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Product Info */}
                              <div className="p-3">
                                <h3 className="font-semibold text-sm text-gray-900 line-clamp-2 mb-1.5 leading-tight">{product.name}</h3>
                                <div className="flex items-center justify-between mt-2">
                                  <span className="text-lg font-bold text-blue-600">${product.price.toFixed(2)}</span>
                                  {product.stock !== undefined && (
                                    <span className={`text-xs font-semibold px-2 py-0.5 rounded ${isOutOfStock
                                      ? 'bg-red-100 text-red-700'
                                      : isLowStock
                                        ? 'bg-orange-100 text-orange-700'
                                        : 'bg-green-100 text-green-700'
                                      }`}>
                                      {product.stock} left
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Cart */}
              <div className="lg:col-span-1 order-1 lg:order-2">
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 lg:sticky lg:top-4">
                  <div className="p-4 border-b border-gray-200 bg-gray-50">
                    <div className="flex items-center gap-2">
                      <ShoppingCart className="h-5 w-5 text-blue-600" />
                      <h3 className="font-bold text-lg text-gray-900">Cart ({cart.length})</h3>
                    </div>
                  </div>
                  <div className="p-4 space-y-4">
                    {/* Items List Area */}
                    <div className="space-y-4">
                      {cart.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-10 px-4 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl transition-all duration-300">
                          <div className="p-3 bg-white rounded-full shadow-sm mb-3">
                            <ShoppingCart className="h-8 w-8 text-slate-300" />
                          </div>
                          <p className="text-slate-600 font-bold text-sm tracking-tight">Cart is empty</p>
                          <p className="text-[10px] text-slate-400 font-medium uppercase mt-1 tracking-widest">Scan items to start sale</p>
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-[35vh] overflow-y-auto pr-1">
                          {cart.map((item) => {
                            const product = products.find(p => p.id === item.id);
                            return (
                              <div key={item.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200 hover:border-blue-300 transition-all duration-200 group">
                                {/* Product Image */}
                                <div className="relative w-12 h-12 flex-shrink-0 rounded-lg overflow-hidden bg-white shadow-sm">
                                  {product?.image ? (
                                    <Image src={product.image} alt={item.name} fill className="object-cover" />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                      <Package className="h-5 w-5 text-gray-300" />
                                    </div>
                                  )}
                                </div>

                                {/* Item Details */}
                                <div className="flex-1 min-w-0">
                                  <div className="font-bold text-xs text-slate-800 line-clamp-1 mb-1">{item.name}</div>
                                  <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-md px-1.5 py-0.5">
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-4 w-4 text-slate-400 hover:text-blue-600 p-0"
                                        onClick={() => updateQuantity(item.id!, item.quantity - 1)}
                                      >
                                        <Minus className="h-2.5 w-2.5" />
                                      </Button>
                                      <input
                                        type="number"
                                        value={item.quantity}
                                        onChange={(e) => {
                                          const val = parseInt(e.target.value) || 1;
                                          const prod = products.find(p => p.id === item.id);
                                          if (prod && prod.stock !== undefined && val > prod.stock) {
                                            toast.error(`Limit: ${prod.stock}`);
                                            updateQuantity(item.id!, prod.stock);
                                          } else {
                                            updateQuantity(item.id!, Math.max(1, val));
                                          }
                                        }}
                                        className="text-[10px] font-bold text-slate-700 w-6 text-center bg-transparent border-none focus:outline-none p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                      />
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-4 w-4 text-slate-400 hover:text-blue-600 p-0"
                                        onClick={() => {
                                          const prod = products.find(p => p.id === item.id);
                                          if (prod && prod.stock !== undefined && item.quantity + 1 > prod.stock) {
                                            toast.error(`Only ${prod.stock} available`);
                                            return;
                                          }
                                          updateQuantity(item.id!, item.quantity + 1);
                                        }}
                                      >
                                        <Plus className="h-2.5 w-2.5" />
                                      </Button>
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-400">×</span>
                                    <span className="text-[10px] font-bold text-blue-600">${item.price.toFixed(2)}</span>
                                  </div>
                                </div>
                                <div className="text-right flex flex-col items-end gap-1">
                                  <div className="font-bold text-xs text-slate-900">${(item.price * item.quantity).toFixed(2)}</div>
                                  <button
                                    onClick={() => removeFromCart(item.id!)}
                                    className="p-1 text-slate-300 hover:text-red-500 transition-colors"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Order Controls - ALWAYS VISIBLE */}
                    <div className="space-y-4 pt-2">
                      <div className="space-y-2">
                        {/* Totals Summary */}
                        <div className="space-y-1.5 px-1">
                          <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            <span>Subtotal</span>
                            <span className="text-slate-900">${totals.subtotal.toFixed(2)}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Tax Rate (%)</Label>
                            <Input
                              type="number"
                              step="0.01"
                              value={(taxRate * 100).toFixed(2)}
                              onChange={(e) => setTaxRate(parseFloat(e.target.value) / 100 || 0)}
                              className="w-24 h-8 text-xs font-bold text-right border-slate-200 rounded-lg focus:ring-blue-100 bg-white"
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Extra Disc ($)</Label>
                            <Input
                              type="number"
                              step="0.01"
                              value={discount.toFixed(2)}
                              onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                              className="w-24 h-8 text-xs font-bold text-right border-slate-200 rounded-lg focus:ring-blue-100 bg-white"
                            />
                          </div>
                        </div>

                        {/* Barcode Scanner - PRIMARY ENTRY */}
                        <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100/50">
                          <Label className="text-[10px] font-bold uppercase tracking-widest text-blue-600 mb-2 block ml-1">Quick Scan</Label>
                          <div className="flex gap-2">
                            <div className="relative flex-1 group">
                              {isSearchingBarcode ? (
                                <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-500 animate-spin" />
                              ) : (
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                              )}
                              <Input
                                placeholder={isSearchingBarcode ? "Searching..." : "Scan or type barcode..."}
                                value={barcodeInput}
                                onChange={(e) => setBarcodeInput(e.target.value)}
                                onKeyDown={(e) => {
                                  const now = Date.now();
                                  const timeSinceLastKey = now - lastBarcodeTimeRef.current;
                                  
                                  if (barcodeTimeoutRef.current) {
                                    clearTimeout(barcodeTimeoutRef.current);
                                  }

                                  if (e.key === 'Enter') {
                                    if (barcodeInput.trim()) {
                                      e.preventDefault();
                                      handleBarcodeScan(barcodeInput);
                                    }
                                    return;
                                  }

                                  // Detect rapid hardware scanning (keys arriving < 50ms apart)
                                  if (timeSinceLastKey < 50 && barcodeInput.length > 3) {
                                    barcodeTimeoutRef.current = setTimeout(() => {
                                      if (barcodeInput.length >= 5) {
                                        handleBarcodeScan(barcodeInput);
                                      }
                                    }, 100);
                                  }
                                  
                                  lastBarcodeTimeRef.current = now;
                                }}
                                className={`w-full h-10 pl-9 border-slate-200 rounded-lg bg-white text-xs placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-50 transition-all font-medium`}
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

                        {/* Additional Options Toggle */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowMoreOptions(!showMoreOptions)}
                          className="w-full flex items-center justify-between py-2.5 h-auto text-slate-500 hover:text-blue-600 hover:bg-blue-50/50 border border-transparent hover:border-blue-100 rounded-xl group transition-all"
                        >
                          <div className="flex items-center gap-2">
                            <div className="p-1 rounded-md bg-slate-100 group-hover:bg-blue-100 transition-colors">
                              <Settings className="h-3 w-3 opacity-70 group-hover:rotate-45 transition-transform duration-300" />
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-widest">More Options</span>
                          </div>
                          {showMoreOptions ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </Button>

                        {/* Collapsible Options Area */}
                        {showMoreOptions && (
                          <div className="space-y-3 pt-1 animate-in fade-in slide-in-from-top-2 duration-300">
                            {/* Coupon Section */}
                            <div className="p-3 bg-purple-50/30 rounded-xl border border-purple-100/50">
                              <Label className="text-[10px] mb-2 flex items-center gap-1.5 text-purple-600 font-bold uppercase tracking-wider">
                                <Ticket className="h-3 w-3" />
                                Coupon
                              </Label>
                              {appliedCoupon ? (
                                <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-purple-200 shadow-sm">
                                  <div className="flex-1">
                                    <div className="font-bold text-[11px] text-purple-700 uppercase">{appliedCoupon.code}</div>
                                    <div className="text-[9px] text-purple-500 font-bold">
                                      {appliedCoupon.discountType === 'percentage' ? `${appliedCoupon.discountValue}% OFF` : `$${appliedCoupon.discountValue.toFixed(2)} OFF`}
                                    </div>
                                  </div>
                                  <Button size="icon" variant="ghost" onClick={removeCoupon} className="h-6 w-6 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full"><X className="h-3 w-3" /></Button>
                                </div>
                              ) : (
                                <div className="flex gap-2">
                                  <Input placeholder="Enter code" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && applyCoupon()} className="h-8 border-purple-100 rounded-lg text-xs placeholder:text-purple-300" />
                                  <Button size="sm" onClick={() => applyCoupon()} className="h-8 px-3 bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-bold uppercase tracking-wider">Apply</Button>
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
                        )}

                        {/* Final Summary Card */}
                        <div className="space-y-3">
                          <div className="flex justify-between items-center bg-blue-600 text-white px-5 py-4 rounded-2xl shadow-lg shadow-blue-200 transition-all duration-300 hover:translate-y-[-2px] active:translate-y-[0px]">
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">Total Due</span>
                              <span className="text-2xl font-black">${(totals.total - (giftCardAmount || 0)).toFixed(2)}</span>
                            </div>
                            <div className="h-10 w-10 flex items-center justify-center bg-white/20 rounded-xl backdrop-blur-md">
                              <Calculator className="h-6 w-6 text-white" />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div className="flex flex-col gap-1">
                              <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Payment</Label>
                              <Select value={paymentMethod} onValueChange={(v: any) => setPaymentMethod(v)}>
                                <SelectTrigger className="h-10 border-slate-200 rounded-xl text-xs font-bold capitalize">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="cash">💵 Cash</SelectItem>
                                  <SelectItem value="card">💳 Card</SelectItem>
                                  <SelectItem value="digital">📱 Digital</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            {paymentMethod === 'cash' && (
                              <div className="flex flex-col gap-1">
                                <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Received</Label>
                                <Input type="number" step="0.01" value={cashReceived} onChange={(e) => setCashReceived(e.target.value)} placeholder="0.00" className="h-10 border-blue-200 bg-blue-50/50 rounded-xl text-xs font-bold focus:border-blue-500" />
                              </div>
                            )}
                          </div>

                          {paymentMethod === 'cash' && change > 0 && (
                            <div className="flex justify-between items-center p-3 bg-green-50 border border-green-200 rounded-xl animate-in zoom-in-95 duration-200">
                              <span className="text-[10px] font-bold uppercase text-green-600 tracking-wider">Change Due</span>
                              <span className="text-sm font-black text-green-700">${change.toFixed(2)}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Sticky Action Buttons */}
                      <div className="flex gap-2 pt-2">
                        <Button
                          onClick={handleCheckout}
                          disabled={cart.length === 0}
                          className="flex-1 h-14 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-black text-lg shadow-xl shadow-blue-500/20 rounded-2xl transition-all duration-300 disabled:opacity-50 disabled:grayscale"
                        >
                          Checkout
                        </Button>
                        <Button
                          variant="outline"
                          onClick={clearCart}
                          className="h-14 w-14 border-2 border-slate-200 hover:border-red-200 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-2xl transition-all"
                        >
                          <Trash2 className="h-6 w-6" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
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
              <CardHeader className="bg-gradient-to-r from-blue-50 to-purple-50 border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl font-bold text-gray-900">Manage Products</CardTitle>
                    <CardDescription className="text-sm mt-1">Add and manage products for POS</CardDescription>
                  </div>
                  <ProductDialog userId={businessId!} onSuccess={loadProducts} />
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
                    <div className="p-6 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 mb-6 shadow-lg">
                      <Package className="h-16 w-16 text-blue-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">No products yet</h3>
                    <p className="text-muted-foreground text-center mb-6 max-w-md">
                      Get started by adding your first product to the POS system. You can add products with images, prices, and stock levels.
                    </p>
                    <ProductDialog userId={businessId!} onSuccess={loadProducts} />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {products.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        userId={businessId!}
                        onUpdate={loadProducts}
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
          <TabsContent value="settings" className="mt-6">
            <div className="flex flex-col lg:flex-row gap-6">
              {/* Sidebar Navigation */}
              <div className="w-full lg:w-64 flex-shrink-0">
                <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
                  <CardHeader className="border-b pb-3">
                    <CardTitle className="text-lg font-bold">Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 p-0">
                    <nav className="space-y-1">
                      <button
                        onClick={() => setActiveSettingSection('business')}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all ${activeSettingSection === 'business'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4" />
                          <span className="font-medium">Business Info</span>
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveSettingSection('receipt')}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all ${activeSettingSection === 'receipt'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          <span className="font-medium">Receipt</span>
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveSettingSection('display')}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all ${activeSettingSection === 'display'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          <span className="font-medium">Display Options</span>
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveSettingSection('formatting')}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all ${activeSettingSection === 'formatting'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <Edit className="h-4 w-4" />
                          <span className="font-medium">Formatting</span>
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveSettingSection('font')}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all ${activeSettingSection === 'font'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <Type className="h-4 w-4" />
                          <span className="font-medium">Font & Spacing</span>
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveSettingSection('alignment')}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all ${activeSettingSection === 'alignment'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <Settings className="h-4 w-4" />
                          <span className="font-medium">Alignment</span>
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveSettingSection('logo')}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all ${activeSettingSection === 'logo'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <ImageIcon className="h-4 w-4" />
                          <span className="font-medium">Logo</span>
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveSettingSection('barcode')}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all ${activeSettingSection === 'barcode'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <Scan className="h-4 w-4" />
                          <span className="font-medium">Barcode & QR</span>
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveSettingSection('email')}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all ${activeSettingSection === 'email'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4" />
                          <span className="font-medium">Email</span>
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveSettingSection('footer')}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all ${activeSettingSection === 'footer'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          <span className="font-medium">Footer</span>
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveSettingSection('theme')}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all ${activeSettingSection === 'theme'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <Palette className="h-4 w-4" />
                          <span className="font-medium">Themes</span>
                        </div>
                      </button>
                      <button
                        onClick={() => setActiveSettingSection('giftcards')}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all ${activeSettingSection === 'giftcards'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-gray-700 hover:bg-gray-100'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <Gift className="h-4 w-4" />
                          <span className="font-medium">Gift Cards</span>
                        </div>
                      </button>
                    </nav>
                  </CardContent>
                </Card>
              </div>

              {/* Main Content Area */}
              <div className="flex-1 space-y-6">
                {/* Save Settings Button - Top */}
                <div className="flex justify-end">
                  <Button
                    onClick={async () => {
                      if (!businessId || !receiptSettings) return;
                      setSavingSettings(true);
                      try {
                        const settingsToSave = {
                          ...receiptSettings,
                          receiptThemeId: selectedThemeId,
                          receiptSize: receiptSize,
                          customReceiptWidth: receiptSize === 'custom' ? customWidth : undefined,
                          customReceiptHeight: receiptSize === 'custom' ? customHeight : undefined,
                        };
                        const result = await posReceiptService.saveReceiptSettings(settingsToSave);
                        if (result.success) {
                          toast.success('Settings saved successfully!');
                        } else {
                          toast.error(result.error || 'Failed to save settings');
                        }
                      } catch (error: any) {
                        toast.error(error.message || 'Failed to save settings');
                      } finally {
                        setSavingSettings(false);
                      }
                    }}
                    disabled={savingSettings || !receiptSettings}
                    className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg"
                  >
                    {savingSettings ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Save All Settings
                      </>
                    )}
                  </Button>
                </div>

                {/* Conditional Content Based on Active Section */}
                <div className="space-y-6">
                  {/* Gift Cards & Coupons Management */}
                  {activeSettingSection === 'giftcards' && (
                    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                      <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
                            <Gift className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-xl font-bold">Gift Cards & Coupons</CardTitle>
                            <CardDescription>Create, manage, and send gift cards and coupons</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-200">
                            <div className="flex items-center gap-3">
                              <Gift className="h-5 w-5 text-purple-600" />
                              <div>
                                <p className="font-semibold text-gray-900">Gift Cards</p>
                                <p className="text-sm text-gray-600">Create and send gift cards to customers</p>
                              </div>
                            </div>
                            <Button onClick={() => setActiveTab('giftcards')} variant="outline">
                              <Gift className="h-4 w-4 mr-2" />
                              Manage
                            </Button>
                          </div>
                          <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border border-blue-200">
                            <div className="flex items-center gap-3">
                              <Ticket className="h-5 w-5 text-blue-600" />
                              <div>
                                <p className="font-semibold text-gray-900">Coupons</p>
                                <p className="text-sm text-gray-600">Create discount coupons and promotional codes</p>
                              </div>
                            </div>
                            <Button onClick={() => setActiveTab('coupons')} variant="outline">
                              <Ticket className="h-4 w-4 mr-2" />
                              Manage
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Receipt Theme Customization */}
                  {activeSettingSection === 'theme' && (
                    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                      <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500">
                            <Palette className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-xl font-bold">Receipt Themes</CardTitle>
                            <CardDescription>Choose from 50+ professional receipt themes</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div className="space-y-3">
                          <Label className="text-sm font-semibold">Select Theme</Label>
                          <Select value={selectedThemeId} onValueChange={setSelectedThemeId}>
                            <SelectTrigger className="w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 py-0 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50">
                              <SelectValue placeholder="Select a theme" />
                            </SelectTrigger>
                            <SelectContent className="max-h-[300px]">
                              {receiptThemeService.getCategories().map(category => (
                                <div key={category}>
                                  <div className="px-2 py-1.5 text-xs font-semibold text-gray-500 uppercase">
                                    {category}
                                  </div>
                                  {receiptThemeService.getThemesByCategory(category as any).map(theme => (
                                    <SelectItem key={theme.id} value={theme.id}>
                                      <div className="flex items-center gap-2">
                                        <div
                                          className="w-4 h-4 rounded border"
                                          style={{ backgroundColor: theme.preview.primaryColor }}
                                        />
                                        {theme.name}
                                      </div>
                                    </SelectItem>
                                  ))}
                                </div>
                              ))}
                            </SelectContent>
                          </Select>
                          {selectedThemeId && (() => {
                            const theme = receiptThemeService.getThemeById(selectedThemeId);
                            return theme ? (
                              <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                                <div className="flex items-center gap-3 mb-2">
                                  <div
                                    className="w-12 h-12 rounded-lg border-2"
                                    style={{
                                      background: theme.styles.header.background,
                                      borderColor: theme.styles.header.borderColor,
                                    }}
                                  />
                                  <div>
                                    <p className="font-semibold">{theme.name}</p>
                                    <p className="text-xs text-gray-600">{theme.description}</p>
                                  </div>
                                </div>
                              </div>
                            ) : null;
                          })()}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Email Settings */}
                  {activeSettingSection === 'email' && (
                    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                      <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
                            <Mail className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-xl font-bold">Email Settings</CardTitle>
                            <CardDescription>Customize email receipt appearance and attachments</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div className="space-y-4">
                          <div>
                            <Label className="text-sm font-semibold">Email Theme</Label>
                            <Select
                              value={receiptSettings?.emailTheme || 'professional'}
                              onValueChange={(value) => setReceiptSettings({
                                ...receiptSettings!,
                                emailTheme: value as any,
                              } as ReceiptSettings)}
                            >
                              <SelectTrigger className="min-h-[44px] touch-manipulation mt-2">
                                <SelectValue placeholder="Select email theme" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="simple">Simple</SelectItem>
                                <SelectItem value="professional">Professional</SelectItem>
                                <SelectItem value="modern">Modern</SelectItem>
                                <SelectItem value="elegant">Elegant</SelectItem>
                                <SelectItem value="minimal">Minimal</SelectItem>
                              </SelectContent>
                            </Select>
                            <p className="text-xs text-gray-500 mt-1">Choose the visual style for email receipts</p>
                          </div>

                          <div>
                            <Label className="text-sm font-semibold">Email Subject</Label>
                            <Input
                              placeholder="Receipt #{{transactionNumber}} from {{storeName}}"
                              value={receiptSettings?.emailSubject || ''}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                emailSubject: e.target.value,
                              } as ReceiptSettings)}
                              className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                            />
                            <p className="text-xs text-gray-500 mt-1">Use {'{{transactionNumber}}'} and {'{{storeName}}'} as variables</p>
                          </div>

                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="emailIncludePNG"
                              checked={receiptSettings?.emailIncludePNG !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                emailIncludePNG: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="emailIncludePNG" className="text-sm font-medium cursor-pointer">
                              Include PNG attachment
                            </Label>
                          </div>
                          <p className="text-xs text-gray-500">Attach receipt as PNG image to email</p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Barcode & QR Code Settings */}
                  {activeSettingSection === 'barcode' && (
                    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                      <CardHeader className="bg-gradient-to-r from-indigo-50 to-blue-50 border-b">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-indigo-500 to-blue-500">
                            <Scan className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-xl font-bold">Barcode & QR Code</CardTitle>
                            <CardDescription>Control barcode and QR code display and size</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div className="space-y-4">
                          {/* Show Barcode Toggle */}
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showBarcode"
                              checked={receiptSettings?.showBarcode !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showBarcode: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showBarcode" className="text-sm font-medium cursor-pointer">
                              Show Barcode
                            </Label>
                          </div>

                          {/* Barcode Size */}
                          {receiptSettings?.showBarcode !== false && (
                            <div>
                              <Label className="text-sm font-semibold">Barcode Size</Label>
                              <Select
                                value={receiptSettings?.barcodeSize || 'medium'}
                                onValueChange={(value) => setReceiptSettings({
                                  ...receiptSettings!,
                                  barcodeSize: value as any,
                                } as ReceiptSettings)}
                              >
                                <SelectTrigger className="min-h-[44px] touch-manipulation mt-2">
                                  <SelectValue placeholder="Select barcode size" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="small">Small</SelectItem>
                                  <SelectItem value="medium">Medium</SelectItem>
                                  <SelectItem value="large">Large</SelectItem>
                                  <SelectItem value="custom">Custom</SelectItem>
                                </SelectContent>
                              </Select>
                              {receiptSettings?.barcodeSize === 'custom' && (
                                <Input
                                  type="number"
                                  placeholder="Font size in pixels (e.g., 12)"
                                  value={receiptSettings?.barcodeCustomSize || ''}
                                  onChange={(e) => setReceiptSettings({
                                    ...receiptSettings!,
                                    barcodeCustomSize: parseInt(e.target.value) || undefined,
                                  } as ReceiptSettings)}
                                  className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                                />
                              )}
                            </div>
                          )}

                          {/* Show QR Code Toggle */}
                          <div className="flex items-center space-x-2 pt-2 border-t">
                            <input
                              type="checkbox"
                              id="showQRCode"
                              checked={receiptSettings?.showQRCode !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showQRCode: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showQRCode" className="text-sm font-medium cursor-pointer">
                              Show QR Code
                            </Label>
                          </div>

                          {/* QR Code Size */}
                          {receiptSettings?.showQRCode !== false && (
                            <div>
                              <Label className="text-sm font-semibold">QR Code Size</Label>
                              <Select
                                value={receiptSettings?.qrCodeSize || 'medium'}
                                onValueChange={(value) => setReceiptSettings({
                                  ...receiptSettings!,
                                  qrCodeSize: value as any,
                                } as ReceiptSettings)}
                              >
                                <SelectTrigger className="min-h-[44px] touch-manipulation mt-2">
                                  <SelectValue placeholder="Select QR code size" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="small">Small</SelectItem>
                                  <SelectItem value="medium">Medium</SelectItem>
                                  <SelectItem value="large">Large</SelectItem>
                                  <SelectItem value="custom">Custom</SelectItem>
                                </SelectContent>
                              </Select>
                              {receiptSettings?.qrCodeSize === 'custom' && (
                                <Input
                                  type="number"
                                  placeholder="Size in pixels (e.g., 150)"
                                  value={receiptSettings?.qrCodeCustomSize || ''}
                                  onChange={(e) => setReceiptSettings({
                                    ...receiptSettings!,
                                    qrCodeCustomSize: parseInt(e.target.value) || undefined,
                                  } as ReceiptSettings)}
                                  className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                                />
                              )}
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Display Options */}
                  {activeSettingSection === 'display' && (
                    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                      <CardHeader className="bg-gradient-to-r from-cyan-50 to-teal-50 border-b">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-cyan-500 to-teal-500">
                            <FileText className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-xl font-bold">Display Options</CardTitle>
                            <CardDescription>Control which elements appear on receipts</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showDate"
                              checked={receiptSettings?.showDate !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showDate: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showDate" className="text-sm cursor-pointer">Date</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showTime"
                              checked={receiptSettings?.showTime !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showTime: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showTime" className="text-sm cursor-pointer">Time</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showReceiptNumber"
                              checked={receiptSettings?.showReceiptNumber !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showReceiptNumber: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showReceiptNumber" className="text-sm cursor-pointer">Receipt #</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showCashier"
                              checked={receiptSettings?.showCashier !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showCashier: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showCashier" className="text-sm cursor-pointer">Cashier</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showCustomerName"
                              checked={receiptSettings?.showCustomerName !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showCustomerName: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showCustomerName" className="text-sm cursor-pointer">Customer Name</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showItemDescription"
                              checked={receiptSettings?.showItemDescription !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showItemDescription: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showItemDescription" className="text-sm cursor-pointer">Item Description</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showItemTimestamp"
                              checked={receiptSettings?.showItemTimestamp === true}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showItemTimestamp: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showItemTimestamp" className="text-sm cursor-pointer">Item Timestamp</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showSubtotal"
                              checked={receiptSettings?.showSubtotal !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showSubtotal: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showSubtotal" className="text-sm cursor-pointer">Subtotal</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showTax"
                              checked={receiptSettings?.showTax !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showTax: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showTax" className="text-sm cursor-pointer">Tax</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showDiscount"
                              checked={receiptSettings?.showDiscount !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showDiscount: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showDiscount" className="text-sm cursor-pointer">Discount</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showPaymentMethod"
                              checked={receiptSettings?.showPaymentMethod !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showPaymentMethod: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showPaymentMethod" className="text-sm cursor-pointer">Payment Method</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showCashReceived"
                              checked={receiptSettings?.showCashReceived !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showCashReceived: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showCashReceived" className="text-sm cursor-pointer">Cash Received</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showChange"
                              checked={receiptSettings?.showChange !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showChange: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showChange" className="text-sm cursor-pointer">Change</Label>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Formatting & Labels */}
                  {activeSettingSection === 'formatting' && (
                    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                      <CardHeader className="bg-gradient-to-r from-violet-50 to-purple-50 border-b">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-violet-500 to-purple-500">
                            <Edit className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-xl font-bold">Formatting & Labels</CardTitle>
                            <CardDescription>Customize labels and formatting options</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <Label className="text-sm font-semibold">Date Format</Label>
                            <Select
                              value={receiptSettings?.dateFormat || 'MM/DD/YYYY'}
                              onValueChange={(value) => setReceiptSettings({
                                ...receiptSettings!,
                                dateFormat: value,
                              } as ReceiptSettings)}
                            >
                              <SelectTrigger className="min-h-[44px] mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                                <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                                <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                                <SelectItem value="DD-MM-YYYY">DD-MM-YYYY</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-sm font-semibold">Time Format</Label>
                            <Select
                              value={receiptSettings?.timeFormat || '12h'}
                              onValueChange={(value) => setReceiptSettings({
                                ...receiptSettings!,
                                timeFormat: value as any,
                              } as ReceiptSettings)}
                            >
                              <SelectTrigger className="min-h-[44px] mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="12h">12 Hour (AM/PM)</SelectItem>
                                <SelectItem value="24h">24 Hour</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-sm font-semibold">Currency Symbol</Label>
                            <Input
                              placeholder="$"
                              value={receiptSettings?.currencySymbol || '$'}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                currencySymbol: e.target.value,
                              } as ReceiptSettings)}
                              className="min-h-[44px] mt-2"
                              maxLength={5}
                            />
                          </div>
                          <div>
                            <Label className="text-sm font-semibold">Currency Position</Label>
                            <Select
                              value={receiptSettings?.currencyPosition || 'before'}
                              onValueChange={(value) => setReceiptSettings({
                                ...receiptSettings!,
                                currencyPosition: value as any,
                              } as ReceiptSettings)}
                            >
                              <SelectTrigger className="min-h-[44px] mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="before">Before ($100)</SelectItem>
                                <SelectItem value="after">After (100$)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-sm font-semibold">Decimal Places</Label>
                            <Input
                              type="number"
                              min="0"
                              max="4"
                              value={receiptSettings?.numberDecimals ?? 2}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                numberDecimals: parseInt(e.target.value) || 2,
                              } as ReceiptSettings)}
                              className="min-h-[44px] mt-2"
                            />
                          </div>
                        </div>

                        <div className="pt-4 border-t">
                          <Label className="text-sm font-semibold mb-3 block">Custom Labels</Label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <Label className="text-xs text-gray-600">Date Label</Label>
                              <Input
                                placeholder="Date"
                                value={receiptSettings?.labelDate || 'Date'}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  labelDate: e.target.value,
                                } as ReceiptSettings)}
                                className="min-h-[40px] mt-1"
                              />
                            </div>
                            <div>
                              <Label className="text-xs text-gray-600">Time Label</Label>
                              <Input
                                placeholder="Time"
                                value={receiptSettings?.labelTime || 'Time'}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  labelTime: e.target.value,
                                } as ReceiptSettings)}
                                className="min-h-[40px] mt-1"
                              />
                            </div>
                            <div>
                              <Label className="text-xs text-gray-600">Receipt # Label</Label>
                              <Input
                                placeholder="Receipt #"
                                value={receiptSettings?.labelReceiptNumber || 'Receipt #'}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  labelReceiptNumber: e.target.value,
                                } as ReceiptSettings)}
                                className="min-h-[40px] mt-1"
                              />
                            </div>
                            <div>
                              <Label className="text-xs text-gray-600">Cashier Label</Label>
                              <Input
                                placeholder="Cashier"
                                value={receiptSettings?.labelCashier || 'Cashier'}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  labelCashier: e.target.value,
                                } as ReceiptSettings)}
                                className="min-h-[40px] mt-1"
                              />
                            </div>
                            <div>
                              <Label className="text-xs text-gray-600">Subtotal Label</Label>
                              <Input
                                placeholder="Subtotal"
                                value={receiptSettings?.labelSubtotal || 'Subtotal'}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  labelSubtotal: e.target.value,
                                } as ReceiptSettings)}
                                className="min-h-[40px] mt-1"
                              />
                            </div>
                            <div>
                              <Label className="text-xs text-gray-600">Tax Label</Label>
                              <Input
                                placeholder="Tax"
                                value={receiptSettings?.labelTax || 'Tax'}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  labelTax: e.target.value,
                                } as ReceiptSettings)}
                                className="min-h-[40px] mt-1"
                              />
                            </div>
                            <div>
                              <Label className="text-xs text-gray-600">Total Label</Label>
                              <Input
                                placeholder="TOTAL"
                                value={receiptSettings?.labelTotal || 'TOTAL'}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  labelTotal: e.target.value,
                                } as ReceiptSettings)}
                                className="min-h-[40px] mt-1"
                              />
                            </div>
                            <div>
                              <Label className="text-xs text-gray-600">Payment Label</Label>
                              <Input
                                placeholder="Payment"
                                value={receiptSettings?.labelPayment || 'Payment'}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  labelPayment: e.target.value,
                                } as ReceiptSettings)}
                                className="min-h-[40px] mt-1"
                              />
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Font & Spacing */}
                  {activeSettingSection === 'font' && (
                    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                      <CardHeader className="bg-gradient-to-r from-amber-50 to-orange-50 border-b">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500">
                            <Calculator className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-xl font-bold">Font & Spacing</CardTitle>
                            <CardDescription>Adjust font sizes and spacing</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <Label className="text-sm font-semibold">Header Font Size</Label>
                            <Select
                              value={receiptSettings?.headerFontSize || 'large'}
                              onValueChange={(value) => setReceiptSettings({
                                ...receiptSettings!,
                                headerFontSize: value as any,
                              } as ReceiptSettings)}
                            >
                              <SelectTrigger className="min-h-[44px] mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="small">Small</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="large">Large</SelectItem>
                                <SelectItem value="custom">Custom</SelectItem>
                              </SelectContent>
                            </Select>
                            {receiptSettings?.headerFontSize === 'custom' && (
                              <Input
                                type="number"
                                placeholder="Font size in pixels"
                                value={receiptSettings?.headerCustomFontSize || ''}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  headerCustomFontSize: parseInt(e.target.value) || undefined,
                                } as ReceiptSettings)}
                                className="min-h-[44px] mt-2"
                              />
                            )}
                          </div>
                          <div>
                            <Label className="text-sm font-semibold">Body Font Size</Label>
                            <Select
                              value={receiptSettings?.bodyFontSize || 'medium'}
                              onValueChange={(value) => setReceiptSettings({
                                ...receiptSettings!,
                                bodyFontSize: value as any,
                              } as ReceiptSettings)}
                            >
                              <SelectTrigger className="min-h-[44px] mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="small">Small</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="large">Large</SelectItem>
                                <SelectItem value="custom">Custom</SelectItem>
                              </SelectContent>
                            </Select>
                            {receiptSettings?.bodyFontSize === 'custom' && (
                              <Input
                                type="number"
                                placeholder="Font size in pixels"
                                value={receiptSettings?.bodyCustomFontSize || ''}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  bodyCustomFontSize: parseInt(e.target.value) || undefined,
                                } as ReceiptSettings)}
                                className="min-h-[44px] mt-2"
                              />
                            )}
                          </div>
                          <div>
                            <Label className="text-sm font-semibold">Total Font Size</Label>
                            <Select
                              value={receiptSettings?.totalFontSize || 'large'}
                              onValueChange={(value) => setReceiptSettings({
                                ...receiptSettings!,
                                totalFontSize: value as any,
                              } as ReceiptSettings)}
                            >
                              <SelectTrigger className="min-h-[44px] mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="small">Small</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="large">Large</SelectItem>
                                <SelectItem value="custom">Custom</SelectItem>
                              </SelectContent>
                            </Select>
                            {receiptSettings?.totalFontSize === 'custom' && (
                              <Input
                                type="number"
                                placeholder="Font size in pixels"
                                value={receiptSettings?.totalCustomFontSize || ''}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  totalCustomFontSize: parseInt(e.target.value) || undefined,
                                } as ReceiptSettings)}
                                className="min-h-[44px] mt-2"
                              />
                            )}
                          </div>
                          <div>
                            <Label className="text-sm font-semibold">Line Spacing</Label>
                            <Select
                              value={receiptSettings?.lineSpacing || 'normal'}
                              onValueChange={(value) => setReceiptSettings({
                                ...receiptSettings!,
                                lineSpacing: value as any,
                              } as ReceiptSettings)}
                            >
                              <SelectTrigger className="min-h-[44px] mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="tight">Tight</SelectItem>
                                <SelectItem value="normal">Normal</SelectItem>
                                <SelectItem value="loose">Loose</SelectItem>
                                <SelectItem value="custom">Custom</SelectItem>
                              </SelectContent>
                            </Select>
                            {receiptSettings?.lineSpacing === 'custom' && (
                              <Input
                                type="number"
                                placeholder="Line spacing value"
                                value={receiptSettings?.customLineSpacing || ''}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  customLineSpacing: parseFloat(e.target.value) || undefined,
                                } as ReceiptSettings)}
                                className="min-h-[44px] mt-2"
                              />
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Alignment & Layout */}
                  {activeSettingSection === 'alignment' && (
                    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                      <CardHeader className="bg-gradient-to-r from-rose-50 to-pink-50 border-b">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-rose-500 to-pink-500">
                            <Settings className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-xl font-bold">Alignment & Layout</CardTitle>
                            <CardDescription>Control text alignment for different sections</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <Label className="text-sm font-semibold">Header Alignment</Label>
                            <Select
                              value={receiptSettings?.headerAlignment || 'center'}
                              onValueChange={(value) => setReceiptSettings({
                                ...receiptSettings!,
                                headerAlignment: value as any,
                              } as ReceiptSettings)}
                            >
                              <SelectTrigger className="min-h-[44px] mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="left">Left</SelectItem>
                                <SelectItem value="center">Center</SelectItem>
                                <SelectItem value="right">Right</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-sm font-semibold">Item Alignment</Label>
                            <Select
                              value={receiptSettings?.itemAlignment || 'left'}
                              onValueChange={(value) => setReceiptSettings({
                                ...receiptSettings!,
                                itemAlignment: value as any,
                              } as ReceiptSettings)}
                            >
                              <SelectTrigger className="min-h-[44px] mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="left">Left</SelectItem>
                                <SelectItem value="center">Center</SelectItem>
                                <SelectItem value="right">Right</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-sm font-semibold">Total Alignment</Label>
                            <Select
                              value={receiptSettings?.totalAlignment || 'right'}
                              onValueChange={(value) => setReceiptSettings({
                                ...receiptSettings!,
                                totalAlignment: value as any,
                              } as ReceiptSettings)}
                            >
                              <SelectTrigger className="min-h-[44px] mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="left">Left</SelectItem>
                                <SelectItem value="center">Center</SelectItem>
                                <SelectItem value="right">Right</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-sm font-semibold">Footer Alignment</Label>
                            <Select
                              value={receiptSettings?.footerAlignment || 'center'}
                              onValueChange={(value) => setReceiptSettings({
                                ...receiptSettings!,
                                footerAlignment: value as any,
                              } as ReceiptSettings)}
                            >
                              <SelectTrigger className="min-h-[44px] mt-2">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="left">Left</SelectItem>
                                <SelectItem value="center">Center</SelectItem>
                                <SelectItem value="right">Right</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Logo Settings */}
                  {activeSettingSection === 'logo' && (
                    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                      <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500">
                            <ImageIcon className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-xl font-bold">Logo Settings</CardTitle>
                            <CardDescription>Configure logo display and size</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id="showLogo"
                            checked={receiptSettings?.showLogo === true}
                            onChange={(e) => setReceiptSettings({
                              ...receiptSettings!,
                              showLogo: e.target.checked,
                            } as ReceiptSettings)}
                            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <Label htmlFor="showLogo" className="text-sm font-medium cursor-pointer">
                            Show Logo
                          </Label>
                        </div>

                        {/* Logo Upload Section */}
                        <div className="space-y-2">
                          <Label className="text-sm font-semibold">Company Logo</Label>
                          <div className="space-y-2">
                            {receiptSettings?.storeLogo ? (
                              <div className="relative w-32 h-32 border rounded-lg overflow-hidden bg-gray-50">
                                <Image
                                  src={receiptSettings.storeLogo}
                                  alt="Company Logo"
                                  fill
                                  className="object-contain p-2"
                                />
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  className="absolute top-2 right-2"
                                  onClick={() => setReceiptSettings({
                                    ...receiptSettings!,
                                    storeLogo: undefined,
                                  } as ReceiptSettings)}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            ) : (
                              <div className="border-2 border-dashed rounded-lg p-8 text-center bg-gray-50">
                                <ImageIcon className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                                <p className="text-sm text-gray-500 mb-2">No logo uploaded</p>
                                <p className="text-xs text-gray-400">Upload your company logo to display on receipts</p>
                              </div>
                            )}
                            <div className="relative">
                              <Input
                                type="file"
                                accept="image/*"
                                onChange={handleLogoUpload}
                                disabled={uploadingLogo}
                                className="cursor-pointer"
                              />
                              {uploadingLogo && (
                                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                  Uploading logo...
                                </p>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Recommended: PNG or JPG, max 2MB. Logo will appear on all receipts.
                            </p>
                          </div>
                        </div>

                        {receiptSettings?.showLogo && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <Label className="text-sm font-semibold">Logo Size</Label>
                              <Select
                                value={receiptSettings?.logoSize || 'medium'}
                                onValueChange={(value) => setReceiptSettings({
                                  ...receiptSettings!,
                                  logoSize: value as any,
                                } as ReceiptSettings)}
                              >
                                <SelectTrigger className="min-h-[44px] mt-2">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="small">Small</SelectItem>
                                  <SelectItem value="medium">Medium</SelectItem>
                                  <SelectItem value="large">Large</SelectItem>
                                  <SelectItem value="custom">Custom</SelectItem>
                                </SelectContent>
                              </Select>
                              {receiptSettings?.logoSize === 'custom' && (
                                <Input
                                  type="number"
                                  placeholder="Size in pixels (e.g., 100)"
                                  value={receiptSettings?.logoCustomSize || ''}
                                  onChange={(e) => setReceiptSettings({
                                    ...receiptSettings!,
                                    logoCustomSize: parseInt(e.target.value) || undefined,
                                  } as ReceiptSettings)}
                                  className="min-h-[44px] mt-2"
                                />
                              )}
                            </div>
                            <div>
                              <Label className="text-sm font-semibold">Logo Position</Label>
                              <Select
                                value={receiptSettings?.logoPosition || 'center'}
                                onValueChange={(value) => setReceiptSettings({
                                  ...receiptSettings!,
                                  logoPosition: value as any,
                                } as ReceiptSettings)}
                              >
                                <SelectTrigger className="min-h-[44px] mt-2">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="left">Left</SelectItem>
                                  <SelectItem value="center">Center</SelectItem>
                                  <SelectItem value="right">Right</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Footer Customization */}
                  {activeSettingSection === 'footer' && (
                    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                      <CardHeader className="bg-gradient-to-r from-emerald-50 to-green-50 border-b">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-emerald-500 to-green-500">
                            <FileText className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-xl font-bold">Footer Customization</CardTitle>
                            <CardDescription>Customize footer messages and policies</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div className="space-y-4">
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showFooterMessage"
                              checked={receiptSettings?.showFooterMessage !== false}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showFooterMessage: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showFooterMessage" className="text-sm font-medium cursor-pointer">
                              Show Footer Message
                            </Label>
                          </div>
                          {receiptSettings?.showFooterMessage !== false && (
                            <div>
                              <Label className="text-sm font-semibold">Footer Message</Label>
                              <Textarea
                                placeholder="Thank you for your purchase!"
                                value={receiptSettings?.footerMessage || ''}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  footerMessage: e.target.value,
                                } as ReceiptSettings)}
                                className="min-h-[80px] mt-2"
                                rows={3}
                              />
                            </div>
                          )}
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showReturnPolicy"
                              checked={receiptSettings?.showReturnPolicy === true}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showReturnPolicy: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showReturnPolicy" className="text-sm font-medium cursor-pointer">
                              Show Return Policy
                            </Label>
                          </div>
                          {receiptSettings?.showReturnPolicy && (
                            <div>
                              <Label className="text-sm font-semibold">Return Policy</Label>
                              <Textarea
                                placeholder="Enter return policy text..."
                                value={receiptSettings?.returnPolicy || ''}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  returnPolicy: e.target.value,
                                } as ReceiptSettings)}
                                className="min-h-[80px] mt-2"
                                rows={3}
                              />
                            </div>
                          )}
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="showWarrantyInfo"
                              checked={receiptSettings?.showWarrantyInfo === true}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                showWarrantyInfo: e.target.checked,
                              } as ReceiptSettings)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <Label htmlFor="showWarrantyInfo" className="text-sm font-medium cursor-pointer">
                              Show Warranty Info
                            </Label>
                          </div>
                          {receiptSettings?.showWarrantyInfo && (
                            <div>
                              <Label className="text-sm font-semibold">Warranty Information</Label>
                              <Textarea
                                placeholder="Enter warranty information..."
                                value={receiptSettings?.warrantyInfo || ''}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  warrantyInfo: e.target.value,
                                } as ReceiptSettings)}
                                className="min-h-[80px] mt-2"
                                rows={3}
                              />
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Business Information */}
                  {activeSettingSection === 'business' && (
                    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                      <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500">
                            <Building2 className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-xl font-bold">Business Information</CardTitle>
                            <CardDescription>Configure your business details for receipts</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div className="space-y-4">
                          <div>
                            <Label className="text-sm font-semibold">Business Number</Label>
                            <Input
                              placeholder="Enter business number"
                              value={receiptSettings?.businessNumber || ''}
                              onChange={(e) => setReceiptSettings({
                                ...receiptSettings!,
                                businessNumber: e.target.value,
                              } as ReceiptSettings)}
                              className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label className="text-sm font-semibold">GST Number</Label>
                              <Input
                                placeholder="GST Number"
                                value={receiptSettings?.gstNumber || ''}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  gstNumber: e.target.value,
                                } as ReceiptSettings)}
                                className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-semibold">HST Number</Label>
                              <Input
                                placeholder="HST Number"
                                value={receiptSettings?.hstNumber || ''}
                                onChange={(e) => setReceiptSettings({
                                  ...receiptSettings!,
                                  hstNumber: e.target.value,
                                } as ReceiptSettings)}
                                className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                              />
                            </div>
                          </div>
                          <div>
                            <Label className="text-sm font-semibold">Tax Rate (%)</Label>
                            <Input
                              type="number"
                              step="0.01"
                              value={(taxRate * 100).toFixed(2)}
                              onChange={(e) => setTaxRate(parseFloat(e.target.value) / 100 || 0)}
                              placeholder="8.00"
                              className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Receipt Size Settings - Show in receipt section */}
                  {activeSettingSection === 'receipt' && (
                    <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                      <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500">
                            <Ruler className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <CardTitle className="text-xl font-bold">Receipt Size</CardTitle>
                            <CardDescription>Configure receipt dimensions</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-4">
                        <div>
                          <Label className="text-sm font-semibold">Receipt Size</Label>
                          <Select value={receiptSize} onValueChange={(value: any) => setReceiptSize(value)}>
                            <SelectTrigger className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="58mm">58mm (Standard Thermal)</SelectItem>
                              <SelectItem value="80mm">80mm (Wide Thermal)</SelectItem>
                              <SelectItem value="a4">A4 (Standard Paper)</SelectItem>
                              <SelectItem value="custom">Custom Size</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {receiptSize === 'custom' && (
                          <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                            <div>
                              <Label className="text-sm font-semibold">Width (mm)</Label>
                              <Input
                                type="number"
                                value={customWidth}
                                onChange={(e) => setCustomWidth(parseInt(e.target.value) || 80)}
                                placeholder="80"
                                className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-semibold">Height (mm)</Label>
                              <Input
                                type="number"
                                value={customHeight}
                                onChange={(e) => setCustomHeight(parseInt(e.target.value) || 200)}
                                placeholder="200"
                                className="flex w-full h-11 min-h-[44px] border border-gray-200 rounded-xl bg-background px-3 pr-4 text-sm leading-[44px] placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                              />
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Receipt Template */}
      {showReceipt && currentTransaction && (
        <ReceiptTemplate
          transaction={currentTransaction}
          storeName={user?.displayName || user?.email?.split('@')[0] || 'Your Store Name'}
          storeAddress="123 Main Street, City"
          storePhone="+1 123-456-7890"
          cashierName={user?.displayName || user?.email || 'Cashier'}
          printerSize="80mm"
          onClose={() => setShowReceipt(false)}
        />
      )}
    </div>
  );
}

