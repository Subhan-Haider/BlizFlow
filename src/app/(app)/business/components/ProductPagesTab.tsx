'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { uploadImage } from '@/lib/utils/imageUpload';
import { Plus, Edit, Trash2, Eye, Copy, Palette, Layout, Package } from 'lucide-react';
import { toast } from 'sonner';
import productPageService, { ProductPageConfig } from '@/services/productPageService';
import ProductPageAIAssistant from '@/components/business/ProductPageAIAssistant';
import roleService from '@/services/roleService';
import { useRouter } from 'next/navigation';
import { FeatureLock } from '@/components/FeatureLock';

export default function ProductPagesTab() {
  return (
    <FeatureLock feature="product_pages" featureName="Product Pages" requiredPlan="basic">
      <ProductPagesTabContent />
    </FeatureLock>
  );
}

function ProductPagesTabContent() {
  const { user } = useUser();
  const router = useRouter();
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [shopSlug, setShopSlug] = useState<string | null>(null);
  const [pages, setPages] = useState<ProductPageConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<ProductPageConfig | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [footerDescription, setFooterDescription] = useState('');
  const [layout, setLayout] = useState<'grid' | 'list' | 'carousel' | 'bento' | 'showcase'>('grid');
  const [primaryColor, setPrimaryColor] = useState('#3B82F6');
  const [backgroundColor, setBackgroundColor] = useState('#FFFFFF');
  const [textColor, setTextColor] = useState('#000000');
  const [cardStyle, setCardStyle] = useState<'minimal' | 'modern' | 'classic'>('modern');
  const [showPrices, setShowPrices] = useState(true);
  const [showDescriptions, setShowDescriptions] = useState(true);
  const [showImages, setShowImages] = useState(true);
  const [enableSearch, setEnableSearch] = useState(true);
  const [enableFilters, setEnableFilters] = useState(true);
  const [enableNewsletter, setEnableNewsletter] = useState(true);
  const [published, setPublished] = useState(false);
  const [trackVisits, setTrackVisits] = useState(true);
  const [notifyOnVisit, setNotifyOnVisit] = useState(false);
  const [notifyOnOrder, setNotifyOnOrder] = useState(true);
  const [categoriesList, setCategoriesList] = useState('Trending, New Arrivals, Featured, Promotions');
  const [aboutEnabled, setAboutEnabled] = useState(true);
  const [aboutTitle, setAboutTitle] = useState('WHAT WE ARE ABOUT');
  const [aboutHeading, setAboutHeading] = useState('WE ARE PASSIONATE ABOUT DIGITAL EXCELLENCE');
  const [aboutFeature1Title, setAboutFeature1Title] = useState('Beautiful Storefront');
  const [aboutFeature1Desc, setAboutFeature1Desc] = useState('Crafted with attention to detail and a commitment to deliver exceptional experiences.');
  const [aboutFeature2Title, setAboutFeature2Title] = useState('Measurable Impact');
  const [aboutFeature2Desc, setAboutFeature2Desc] = useState('Built with a deep focus on measurable impact and conversion, blending performance with design.');
  const [aboutImageUrl, setAboutImageUrl] = useState('');
  const [isUploadingAboutImage, setIsUploadingAboutImage] = useState(false);
  const [categoryImages, setCategoryImages] = useState<Record<string, string>>({});
  const [isUploadingCategoryImage, setIsUploadingCategoryImage] = useState<string | null>(null);
  const [shippingPolicy, setShippingPolicy] = useState('');
  const [returnsPolicy, setReturnsPolicy] = useState('');
  const [privacyPolicy, setPrivacyPolicy] = useState('');
  const [termsPolicy, setTermsPolicy] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [businessLocation, setBusinessLocation] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [showNameInHeader, setShowNameInHeader] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [banners, setBanners] = useState<any[]>([]);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  interface DiscountCode {
    code: string;
    type: 'percentage' | 'fixed';
    value: number;
    minPurchase?: number;
    maxDiscount?: number;
    expiryDate?: string;
    usageLimit?: number;
    description?: string;
  }
  
  const [discountCodes, setDiscountCodes] = useState<DiscountCode[]>([]);
  const [enableDiscountCodes, setEnableDiscountCodes] = useState(false);
  const [newDiscountCode, setNewDiscountCode] = useState('');
  const [newDiscountType, setNewDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [newDiscountValue, setNewDiscountValue] = useState<number>(10);
  const [newDiscountMinPurchase, setNewDiscountMinPurchase] = useState<number>(0);
  const [newDiscountMaxDiscount, setNewDiscountMaxDiscount] = useState<number>(0);
  const [newDiscountExpiry, setNewDiscountExpiry] = useState<string>('');
  const [newDiscountUsageLimit, setNewDiscountUsageLimit] = useState<number>(0);
  const [newDiscountDescription, setNewDiscountDescription] = useState<string>('');
  const [editingDiscountIndex, setEditingDiscountIndex] = useState<number | null>(null);

  useEffect(() => {
    const getOwnerId = async () => {
      if (!user) return;
      
      const { doc, getDoc } = await import('firebase/firestore');
      const { db } = await import('@/firebase');
      
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const userData = userDoc.data();
      const role = userData?.role || 'owner';
      
      const id = role === 'owner' ? user.uid : (await roleService.getOwnerId(user.uid)) || user.uid;
      setOwnerId(id);

      // Fetch shopSlug
      if (role === 'owner') {
        setShopSlug(userData?.shopSlug || null);
      } else {
        const ownerDoc = await getDoc(doc(db, 'users', id));
        setShopSlug(ownerDoc.data()?.shopSlug || null);
      }
    };
    getOwnerId();
  }, [user]);

  useEffect(() => {
    if (ownerId) {
      loadPages();
    }
  }, [ownerId]);

  useEffect(() => {
    if (name && !editingPage) {
      const generatedSlug = productPageService.generateSlug(name);
      setSlug(generatedSlug);
    }
  }, [name, editingPage]);

  const loadPages = async () => {
    if (!ownerId) return;
    setLoading(true);
    try {
      const productPages = await productPageService.getProductPages(ownerId);
      setPages(productPages);
    } catch (error) {
      console.error('Error loading product pages:', error);
      toast.error('Failed to load product pages');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!ownerId || !name || !slug) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      if (editingPage) {
        await productPageService.updateProductPage(ownerId, editingPage.id!, {
          name,
          slug,
          description,
          layout,
          theme: {
            primaryColor,
            backgroundColor,
            textColor,
            cardStyle,
          },
          showPrices,
          showDescriptions,
          showImages,
          enableSearch,
          enableFilters,
          enableNewsletter,
          published,
          trackVisits,
          notifyOnVisit,
          notifyOnOrder,
          categoriesList: categoriesList.split(',').map(s => s.trim()).filter(Boolean),
          categoryImages,
          about: {
            enabled: aboutEnabled,
            title: aboutTitle,
            heading: aboutHeading,
            feature1Title: aboutFeature1Title,
            feature1Desc: aboutFeature1Desc,
            feature2Title: aboutFeature2Title,
            feature2Desc: aboutFeature2Desc,
            imageUrl: aboutImageUrl
          },
          policies: {
            shipping: shippingPolicy,
            returns: returnsPolicy,
            privacy: privacyPolicy,
            terms: termsPolicy,
          },
          businessPhone,
          businessEmail,
          businessLocation,
          logoUrl,
          showNameInHeader,
          banners,
          footerDescription,
          discountCodes: discountCodes as any, // Cast to match service interface
          enableDiscountCodes
        });
        toast.success('Product page updated');
      } else {
        await productPageService.createProductPage(ownerId, {
          name,
          slug,
          description,
          layout,
          theme: {
            primaryColor,
            backgroundColor,
            textColor,
            cardStyle,
          },
          showPrices,
          showDescriptions,
          showImages,
          enableSearch,
          enableFilters,
          enableNewsletter,
          published,
          trackVisits,
          notifyOnVisit,
          notifyOnOrder,
          categoriesList: categoriesList.split(',').map(s => s.trim()).filter(Boolean),
          categoryImages,
          about: {
            enabled: aboutEnabled,
            title: aboutTitle,
            heading: aboutHeading,
            feature1Title: aboutFeature1Title,
            feature1Desc: aboutFeature1Desc,
            feature2Title: aboutFeature2Title,
            feature2Desc: aboutFeature2Desc,
            imageUrl: aboutImageUrl
          },
          policies: {
            shipping: shippingPolicy,
            returns: returnsPolicy,
            privacy: privacyPolicy,
            terms: termsPolicy,
          },
          businessPhone,
          businessEmail,
          businessLocation,
          logoUrl,
          showNameInHeader,
          banners,
          footerDescription,
          discountCodes: discountCodes as any, // Cast to match service interface
          enableDiscountCodes
        });
        toast.success('Product page created');
      }

      setIsDialogOpen(false);
      resetForm();
      loadPages();
    } catch (error: any) {
      console.error('Error saving product page:', error);
      toast.error(error.message || 'Failed to save product page');
    }
  };

  const handleEdit = (page: ProductPageConfig) => {
    setEditingPage(page);
    setName(page.name);
    setSlug(page.slug);
    setDescription(page.description || '');
    setLayout(page.layout);
    setPrimaryColor(page.theme.primaryColor);
    setBackgroundColor(page.theme.backgroundColor);
    setTextColor(page.theme.textColor);
    setCardStyle(page.theme.cardStyle);
    setShowPrices(page.showPrices);
    setShowDescriptions(page.showDescriptions);
    setShowImages(page.showImages);
    setEnableSearch(page.enableSearch);
    setEnableFilters(page.enableFilters);
    setEnableNewsletter(page.enableNewsletter ?? true);
    setPublished(page.published);
    setTrackVisits(page.trackVisits ?? true);
    setNotifyOnVisit(page.notifyOnVisit ?? false);
    setNotifyOnOrder(page.notifyOnOrder ?? true);
    setCategoriesList(page.categoriesList?.join(', ') || 'Trending, New Arrivals, Featured, Promotions');
    setAboutEnabled(page.about?.enabled ?? true);
    setAboutTitle(page.about?.title || 'WHAT WE ARE ABOUT');
    setAboutHeading(page.about?.heading || 'WE ARE PASSIONATE ABOUT DIGITAL EXCELLENCE');
    setAboutFeature1Title(page.about?.feature1Title || 'Beautiful Storefront');
    setAboutFeature1Desc(page.about?.feature1Desc || 'Crafted with attention to detail and a commitment to deliver exceptional experiences.');
    setAboutFeature2Title(page.about?.feature2Title || 'Measurable Impact');
    setAboutFeature2Desc(page.about?.feature2Desc || 'Built with a deep focus on measurable impact and conversion, blending performance with design.');
    setAboutImageUrl(page.about?.imageUrl || '');
    setCategoryImages(page.categoryImages || {});
    setShippingPolicy(page.policies?.shipping || '');
    setReturnsPolicy(page.policies?.returns || '');
    setPrivacyPolicy(page.policies?.privacy || '');
    setTermsPolicy(page.policies?.terms || '');
    setBusinessPhone(page.businessPhone || '');
    setBusinessEmail(page.businessEmail || '');
    setBusinessLocation(page.businessLocation || '');
    setLogoUrl(page.logoUrl || '');
    setShowNameInHeader(page.showNameInHeader || false);
    setBanners(page.banners || []);
    setFooterDescription(page.footerDescription || '');
    
    // Handle both old string array and new object array format
    if (page.discountCodes && page.discountCodes.length > 0) {
      if (typeof page.discountCodes[0] === 'string') {
        // Convert old format to new format
        setDiscountCodes((page.discountCodes as string[]).map(code => ({
          code,
          type: 'percentage' as const,
          value: 10
        })));
      } else {
        setDiscountCodes(page.discountCodes as DiscountCode[]);
      }
    } else {
      setDiscountCodes([]);
    }
    setEnableDiscountCodes(page.enableDiscountCodes || false);
    setIsDialogOpen(true);
  };

  const handleDelete = async (pageId: string) => {
    if (!ownerId) return;
    if (!confirm('Are you sure you want to delete this product page?')) return;

    try {
      await productPageService.deleteProductPage(ownerId, pageId);
      toast.success('Product page deleted');
      loadPages();
    } catch (error: any) {
      console.error('Error deleting product page:', error);
      toast.error('Failed to delete product page');
    }
  };

  const handleView = (page: ProductPageConfig) => {
    const identifier = shopSlug || ownerId;
    window.open(`/store/${identifier}/${page.slug}`, '_blank');
  };

  const handleCopyLink = (page: ProductPageConfig) => {
    const identifier = shopSlug || ownerId;
    const url = `${window.location.origin}/store/${identifier}/${page.slug}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url);
      toast.success('Link copied to clipboard');
    } else {
      // Fallback for non-secure contexts
      const textArea = document.createElement("textarea");
      textArea.value = url;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        toast.success('Link copied to clipboard');
      } catch (err) {
        toast.error('Failed to copy link');
      }
      document.body.removeChild(textArea);
    }
  };

  const resetForm = () => {
    setEditingPage(null);
    setName('');
    setSlug('');
    setLogoUrl('');
    setDescription('');
    setLayout('grid');
    setPrimaryColor('#3B82F6');
    setBackgroundColor('#FFFFFF');
    setTextColor('#000000');
    setCardStyle('modern');
    setShowPrices(true);
    setShowDescriptions(true);
    setShowImages(true);
    setEnableSearch(true);
    setEnableFilters(true);
    setEnableNewsletter(true);
    setPublished(false);
    setTrackVisits(true);
    setNotifyOnVisit(false);
    setNotifyOnOrder(true);
    setCategoriesList('Trending, New Arrivals, Featured, Promotions');
    setAboutEnabled(true);
    setAboutTitle('WHAT WE ARE ABOUT');
    setAboutHeading('WE ARE PASSIONATE ABOUT DIGITAL EXCELLENCE');
    setAboutFeature1Title('Beautiful Storefront');
    setAboutFeature1Desc('Crafted with attention to detail and a commitment to deliver exceptional experiences.');
    setAboutFeature2Title('Measurable Impact');
    setAboutFeature2Desc('Built with a deep focus on measurable impact and conversion, blending performance with design.');
    setAboutImageUrl('');
    setCategoryImages({});
    setShippingPolicy('');
    setReturnsPolicy('');
    setPrivacyPolicy('');
    setTermsPolicy('');
    setBusinessPhone('');
    setBusinessEmail('');
    setBusinessLocation('');
    setLogoUrl('');
    setShowNameInHeader(false);
    setBanners([]);
    setFooterDescription('');
    setDiscountCodes([]);
    setEnableDiscountCodes(false);
    setNewDiscountCode('');
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingLogo(true);
    try {
      const result = await uploadImage(file, { path: `users/${ownerId}/productPages/logos/` });
      if (result.success && result.url) {
        setLogoUrl(result.url);
        toast.success('Logo uploaded successfully');
      } else {
        toast.error(result.error || 'Failed to upload logo');
      }
    } catch (error) {
      console.error('Error uploading logo:', error);
      toast.error('Failed to upload logo');
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleCategoryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, category: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingCategoryImage(category);
    try {
      const result = await uploadImage(file, { path: `users/${ownerId}/productPages/categories/` });
      if (result.success && result.url) {
        setCategoryImages(prev => ({ ...prev, [category]: result.url! }));
        toast.success(`${category} image uploaded`);
      } else {
        toast.error(result.error || 'Failed to upload image');
      }
    } catch (error) {
      console.error('Error uploading category image:', error);
      toast.error('Failed to upload image');
    } finally {
      setIsUploadingCategoryImage(null);
    }
  };

  const handleAboutImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAboutImage(true);
    try {
      const result = await uploadImage(file, { path: `users/${ownerId}/productPages/about/` });
      if (result.success && result.url) {
        setAboutImageUrl(result.url);
        toast.success('About section image uploaded');
      } else {
        toast.error(result.error || 'Failed to upload image');
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error('Failed to upload image');
    } finally {
      setIsUploadingAboutImage(false);
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (banners.length >= 2) {
      toast.error('You can only upload up to 2 banners.');
      return;
    }

    setIsUploadingBanner(true);
    try {
      const result = await uploadImage(file, { path: `users/${ownerId}/productPages/banners/` });
      if (result.success && result.url) {
        setBanners([...banners, { 
          url: result.url,
          title: '',
          subtitle: '',
          buttonText: '',
          buttonLink: ''
        }]);
        toast.success('Banner uploaded successfully');
      } else {
        toast.error(result.error || 'Failed to upload banner');
      }
    } catch (error) {
      console.error('Error uploading banner:', error);
      toast.error('Failed to upload banner');
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const removeBanner = (index: number) => {
    const newBanners = [...banners];
    newBanners.splice(index, 1);
    setBanners(newBanners);
  };

  if (!user || !ownerId) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">Product Pages</h2>
          <p className="text-muted-foreground text-sm">
            Create no-code product pages for your customers
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Create Product Page</span>
              <span className="sm:hidden">Create</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl lg:max-w-5xl xl:max-w-6xl max-h-[90vh] overflow-y-auto w-[95vw] sm:w-full mx-4 sm:mx-0">
            <DialogHeader>
              <DialogTitle>{editingPage ? 'Edit' : 'Create'} Product Page</DialogTitle>
              <DialogDescription>
                Build a custom product page without coding
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 lg:space-y-6 py-4 lg:py-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Page Name *</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., My Store"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="slug">URL Slug *</Label>
                  <Input
                    id="slug"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="e.g., my-store"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6 border-t border-b py-4">
                <div className="space-y-4">
                  <Label className="font-semibold text-base">Store Logo</Label>
                  <p className="text-xs text-muted-foreground -mt-2">Upload a logo to appear in your store's header.</p>
                  <div className="flex gap-4 items-center">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      disabled={isUploadingLogo}
                      className="cursor-pointer file:bg-primary file:text-primary-foreground file:border-0 file:rounded-xl file:mr-4 file:px-4 file:py-1 file:text-xs file:font-black hover:file:opacity-90 w-full"
                    />
                    {isUploadingLogo && <span className="text-sm text-primary animate-pulse whitespace-nowrap font-bold">Uploading...</span>}
                  </div>
                  {logoUrl && (
                    <div className="relative group rounded-xl overflow-hidden border border-border/50 max-w-[200px] bg-muted/20 p-4 flex items-center justify-center">
                      <img src={logoUrl} alt="Logo preview" className="h-16 w-auto object-contain drop-shadow-sm" />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        onClick={() => setLogoUrl('')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
                <div className="space-y-4 flex flex-col justify-center">
                  <div className="flex items-center justify-between p-4 border rounded-xl bg-muted/5 shadow-sm">
                    <div className="space-y-1">
                      <Label htmlFor="showNameInHeader" className="font-bold">Show Name in Header</Label>
                      <p className="text-xs text-muted-foreground mr-4">Display the store name text alongside or instead of the logo.</p>
                    </div>
                    <Switch
                      id="showNameInHeader"
                      checked={showNameInHeader}
                      onCheckedChange={setShowNameInHeader}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="description">Description</Label>
                  <ProductPageAIAssistant
                    pageName={name || 'Your Page'}
                    businessName={name}
                    onContentGenerated={(type, content) => {
                      if (type === 'description') setDescription(content);
                    }}
                  />
                </div>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Page description"
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="layout">Layout</Label>
                <Select value={layout} onValueChange={(value: 'grid' | 'list' | 'carousel' | 'bento' | 'showcase') => setLayout(value)}>
                  <SelectTrigger id="layout">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="grid">Grid (Standard)</SelectItem>
                    <SelectItem value="list">List</SelectItem>
                    <SelectItem value="carousel">Carousel (Swipe)</SelectItem>
                    <SelectItem value="bento">Bento Box (Modern)</SelectItem>
                    <SelectItem value="showcase">Showcase (Large)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-4 border-t pt-4">
                <div className="flex items-center gap-2">
                  <Palette className="h-5 w-5" />
                  <Label className="text-base font-semibold">Theme</Label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="primaryColor">Primary Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="primaryColor"
                        type="color"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        className="w-16 h-10"
                      />
                      <Input
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        placeholder="#3B82F6"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="backgroundColor">Background Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="backgroundColor"
                        type="color"
                        value={backgroundColor}
                        onChange={(e) => setBackgroundColor(e.target.value)}
                        className="w-16 h-10"
                      />
                      <Input
                        value={backgroundColor}
                        onChange={(e) => setBackgroundColor(e.target.value)}
                        placeholder="#FFFFFF"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="textColor">Text Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="textColor"
                        type="color"
                        value={textColor}
                        onChange={(e) => setTextColor(e.target.value)}
                        className="w-16 h-10"
                      />
                      <Input
                        value={textColor}
                        onChange={(e) => setTextColor(e.target.value)}
                        placeholder="#000000"
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cardStyle">Card Style</Label>
                  <Select value={cardStyle} onValueChange={(value: 'minimal' | 'modern' | 'classic') => setCardStyle(value)}>
                    <SelectTrigger id="cardStyle">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="minimal">Minimal</SelectItem>
                      <SelectItem value="modern">Modern</SelectItem>
                      <SelectItem value="classic">Classic</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-4 border-t pt-4">
                <div className="flex items-center gap-2">
                  <Layout className="h-5 w-5" />
                  <Label className="text-base font-semibold">Display Options</Label>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="showPrices">Show Prices</Label>
                    <Switch
                      id="showPrices"
                      checked={showPrices}
                      onCheckedChange={setShowPrices}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="showDescriptions">Show Descriptions</Label>
                    <Switch
                      id="showDescriptions"
                      checked={showDescriptions}
                      onCheckedChange={setShowDescriptions}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="showImages">Show Images</Label>
                    <Switch
                      id="showImages"
                      checked={showImages}
                      onCheckedChange={setShowImages}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="enableSearch">Enable Search</Label>
                    <Switch
                      id="enableSearch"
                      checked={enableSearch}
                      onCheckedChange={setEnableSearch}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="enableFilters">Enable Filters</Label>
                    <Switch
                      id="enableFilters"
                      checked={enableFilters}
                      onCheckedChange={setEnableFilters}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="enableNewsletter">Enable Newsletter Section</Label>
                    <Switch
                      id="enableNewsletter"
                      checked={enableNewsletter}
                      onCheckedChange={setEnableNewsletter}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="published">Published</Label>
                    <Switch
                      id="published"
                      checked={published}
                      onCheckedChange={setPublished}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="trackVisits">Track Page Visits</Label>
                      <p className="text-xs text-muted-foreground">Record visitor counts</p>
                    </div>
                    <Switch
                      id="trackVisits"
                      checked={trackVisits}
                      onCheckedChange={setTrackVisits}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="notifyOnVisit">Notify on Visit</Label>
                      <p className="text-xs text-muted-foreground">Email when someone views the page</p>
                    </div>
                    <Switch
                      id="notifyOnVisit"
                      checked={notifyOnVisit}
                      onCheckedChange={setNotifyOnVisit}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="notifyOnOrder">Notify on Order</Label>
                      <p className="text-xs text-muted-foreground">Email when someone places an order</p>
                    </div>
                    <Switch
                      id="notifyOnOrder"
                      checked={notifyOnOrder}
                      onCheckedChange={setNotifyOnOrder}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 border-t pt-4">
                <div className="flex items-center gap-2">
                  <Layout className="h-5 w-5" />
                  <Label className="text-base font-semibold">Custom Content</Label>
                </div>
                <div className="space-y-4">
                  <div className="space-y-4">
                    <Label className="text-base font-semibold">Category Gallery</Label>
                    <div className="space-y-2">
                      <Label htmlFor="categoriesList">Categories (Comma separated)</Label>
                      <Input
                        id="categoriesList"
                        value={categoriesList}
                        onChange={(e) => setCategoriesList(e.target.value)}
                        placeholder="Trending, New Arrivals, Featured..."
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                      {categoriesList.split(',').map(s => s.trim()).filter(Boolean).map((cat) => (
                        <div key={cat} className="space-y-2 p-3 border rounded-lg bg-muted/5 relative group">
                          <Label className="text-xs uppercase font-bold tracking-wider opacity-70">{cat} Display Image</Label>
                          <div className="flex gap-2 items-center">
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleCategoryImageUpload(e, cat)}
                              disabled={isUploadingCategoryImage === cat}
                              className="h-8 text-[10px] cursor-pointer"
                            />
                            {isUploadingCategoryImage === cat && <span className="text-[10px] text-primary animate-pulse whitespace-nowrap">...</span>}
                          </div>
                          {categoryImages[cat] && (
                            <div className="mt-2 relative rounded-md overflow-hidden aspect-[4/3] border">
                              <img src={categoryImages[cat]} alt={cat} className="w-full h-full object-cover" />
                              <Button
                                variant="destructive"
                                size="icon"
                                className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => {
                                  const newImages = { ...categoryImages };
                                  delete newImages[cat];
                                  setCategoryImages(newImages);
                                }}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4 border-t pt-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-base font-semibold">About Section Module</Label>
                      <Switch id="aboutEnabled" checked={aboutEnabled} onCheckedChange={setAboutEnabled} />
                    </div>
                    {aboutEnabled && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-6 border rounded-lg p-4 bg-muted/10">
                        <div className="space-y-2 col-span-1 sm:col-span-2">
                          <Label htmlFor="aboutTitle">Eyebrow Title</Label>
                          <Input id="aboutTitle" value={aboutTitle} onChange={(e) => setAboutTitle(e.target.value)} placeholder="WHAT WE ARE ABOUT" />
                        </div>
                        <div className="space-y-2 col-span-1 sm:col-span-2">
                          <Label htmlFor="aboutHeading">Main Heading</Label>
                          <Input id="aboutHeading" value={aboutHeading} onChange={(e) => setAboutHeading(e.target.value)} placeholder="WE ARE PASSIONATE ABOUT..." />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="aboutFeature1Title">Feature 1 Title</Label>
                          <Input id="aboutFeature1Title" value={aboutFeature1Title} onChange={(e) => setAboutFeature1Title(e.target.value)} placeholder="Beautiful Storefront" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="aboutFeature1Desc">Feature 1 Description</Label>
                          <Textarea id="aboutFeature1Desc" value={aboutFeature1Desc} onChange={(e) => setAboutFeature1Desc(e.target.value)} rows={2} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="aboutFeature2Title">Feature 2 Title</Label>
                          <Input id="aboutFeature2Title" value={aboutFeature2Title} onChange={(e) => setAboutFeature2Title(e.target.value)} placeholder="Measurable Impact" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="aboutFeature2Desc">Feature 2 Description</Label>
                          <Textarea id="aboutFeature2Desc" value={aboutFeature2Desc} onChange={(e) => setAboutFeature2Desc(e.target.value)} rows={2} />
                        </div>
                        <div className="space-y-2 col-span-1 sm:col-span-2">
                          <Label>About Image</Label>
                          <div className="flex gap-4 items-center">
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={handleAboutImageUpload}
                              disabled={isUploadingAboutImage}
                              className="cursor-pointer"
                            />
                            {isUploadingAboutImage && <span className="text-sm text-primary animate-pulse">Uploading...</span>}
                          </div>
                          {aboutImageUrl && (
                            <div className="mt-2 relative group rounded-lg overflow-hidden border w-full h-32">
                              <img src={aboutImageUrl} alt="About preview" className="w-full h-full object-cover" />
                              <Button
                                variant="destructive"
                                size="icon"
                                className="absolute top-2 right-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => setAboutImageUrl('')}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4 border-t pt-4">
                    <Label className="text-base font-semibold">Storefront Banners (Max 2)</Label>
                    <div className="space-y-3">
                      <div className="flex gap-4 items-end">
                        <Input
                          id="bannerUpload"
                          type="file"
                          accept="image/*"
                          onChange={handleBannerUpload}
                          disabled={isUploadingBanner || banners.length >= 2}
                          className="cursor-pointer file:bg-primary file:text-primary-foreground file:border-0 file:rounded-md file:mr-4 file:px-3 file:py-1 file:text-xs file:font-bold hover:file:opacity-90"
                        />
                        {isUploadingBanner && <span className="text-sm text-primary animate-pulse whitespace-nowrap">Uploading...</span>}
                      </div>
                      {banners.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 bg-muted/10 p-4 rounded-xl border">
                          {banners.map((banner, index) => {
                            const url = typeof banner === 'string' ? banner : banner.url;
                            return (
                              <div key={index} className="space-y-4 p-4 rounded-xl border bg-muted/5 shadow-sm group relative">
                                <div className="relative h-32 rounded-lg overflow-hidden border">
                                  <img 
                                    src={url} 
                                    alt={`Banner ${index + 1}`} 
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                    crossOrigin="anonymous"
                                  />
                                  <Button 
                                    variant="destructive" 
                                    size="icon" 
                                    type="button"
                                    className="absolute top-2 right-2 rounded-full h-8 w-8 shadow-lg z-10"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      removeBanner(index);
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                                
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div className="space-y-1">
                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Title</Label>
                                    <Input 
                                      value={banner.title || ''} 
                                      onChange={(e) => {
                                        const newBanners = [...banners];
                                        if (typeof newBanners[index] === 'string') newBanners[index] = { url: newBanners[index] };
                                        newBanners[index].title = e.target.value;
                                        setBanners(newBanners);
                                      }}
                                      placeholder="Main Headline"
                                      className="h-8 text-sm"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Subtitle</Label>
                                    <Input 
                                      value={banner.subtitle || ''} 
                                      onChange={(e) => {
                                        const newBanners = [...banners];
                                        if (typeof newBanners[index] === 'string') newBanners[index] = { url: newBanners[index] };
                                        newBanners[index].subtitle = e.target.value;
                                        setBanners(newBanners);
                                      }}
                                      placeholder="Subtext description"
                                      className="h-8 text-sm"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Button Text</Label>
                                    <Input 
                                      value={banner.buttonText || ''} 
                                      onChange={(e) => {
                                        const newBanners = [...banners];
                                        if (typeof newBanners[index] === 'string') newBanners[index] = { url: newBanners[index] };
                                        newBanners[index].buttonText = e.target.value;
                                        setBanners(newBanners);
                                      }}
                                      placeholder="Explore Now"
                                      className="h-8 text-sm"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Button Link</Label>
                                    <Input 
                                      value={banner.buttonLink || ''} 
                                      onChange={(e) => {
                                        const newBanners = [...banners];
                                        if (typeof newBanners[index] === 'string') newBanners[index] = { url: newBanners[index] };
                                        newBanners[index].buttonLink = e.target.value;
                                        setBanners(newBanners);
                                      }}
                                      placeholder="https://..."
                                      className="h-8 text-sm"
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 border-t pt-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="footerDescription">Footer "About Us" Description</Label>
                      <ProductPageAIAssistant
                        pageName={name || 'Your Page'}
                        businessName={name}
                        onContentGenerated={(type, content) => {
                          if (type === 'description') setFooterDescription(content);
                        }}
                      />
                    </div>
                    <Textarea
                      id="footerDescription"
                      value={footerDescription}
                      onChange={(e) => setFooterDescription(e.target.value)}
                      placeholder="Enter a detailed description about your store for the footer..."
                      rows={4}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6 border-t pt-4 lg:pt-6">
                    <div className="space-y-2">
                      <Label htmlFor="businessPhone">Public Phone Number</Label>
                      <Input
                        id="businessPhone"
                        value={businessPhone}
                        onChange={(e) => setBusinessPhone(e.target.value)}
                        placeholder="+1 234 567 890"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="businessEmail">Public Email</Label>
                      <Input
                        id="businessEmail"
                        type="email"
                        value={businessEmail}
                        onChange={(e) => setBusinessEmail(e.target.value)}
                        placeholder="contact@example.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="businessLocation">Public Location/Address</Label>
                      <Input
                        id="businessLocation"
                        value={businessLocation}
                        onChange={(e) => setBusinessLocation(e.target.value)}
                        placeholder="123 Street, City, Country"
                      />
                    </div>
                  </div>
                  <div className="space-y-4 border-t pt-4">
                    <div className="flex items-center justify-between">
                      <Label className="font-bold">Customer Service Policies</Label>
                      <ProductPageAIAssistant
                        pageName={name || 'Your Page'}
                        businessName={name}
                        onContentGenerated={(type, content) => {
                          if (type === 'shipping') setShippingPolicy(content);
                          else if (type === 'returns') setReturnsPolicy(content);
                          else if (type === 'privacy') setPrivacyPolicy(content);
                          else if (type === 'terms') setTermsPolicy(content);
                        }}
                      />
                    </div>
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <Label htmlFor="shippingPolicy">Shipping Policy</Label>
                        <Textarea id="shippingPolicy" value={shippingPolicy} onChange={(e) => setShippingPolicy(e.target.value)} rows={4} placeholder="**Shipping Policy**&#10;&#10;We offer fast and reliable shipping on all orders.&#10;&#10;**Processing Time:** Orders are processed within 1-2 business days.&#10;**Shipping Methods:** Standard (5-7 days): $5.99 | Express (2-3 days): $12.99 | Overnight: $24.99&#10;**Free Shipping:** Available on orders over $50.&#10;**Tracking:** You'll receive a tracking number via email once your order ships." />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="returnsPolicy">Returns & Exchanges</Label>
                        <Textarea id="returnsPolicy" value={returnsPolicy} onChange={(e) => setReturnsPolicy(e.target.value)} rows={4} placeholder="**Returns & Exchanges**&#10;&#10;**30-Day Return Window:** We accept returns within 30 days of delivery.&#10;**Eligibility:** Items must be unused, in original packaging with tags attached.&#10;**Process:** Contact us → Receive return label → Ship back → Refund in 5-7 days&#10;**Exchanges:** Happy to exchange for different sizes or colors.&#10;**Non-Returnable:** Sale items, personalized products, opened hygiene items." />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="privacyPolicy">Privacy Policy</Label>
                        <Textarea id="privacyPolicy" value={privacyPolicy} onChange={(e) => setPrivacyPolicy(e.target.value)} rows={4} placeholder="**Privacy Policy**&#10;&#10;We respect your privacy and protect your personal information.&#10;**We Collect:** Name, email, shipping address, payment info (encrypted)&#10;**We Use It For:** Processing orders, sending updates, improving service&#10;**We Protect:** Industry-standard encryption, never sell your data&#10;**Your Rights:** Access, update, or delete your data anytime. Opt-out of marketing." />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="termsPolicy">Terms of Service</Label>
                        <Textarea id="termsPolicy" value={termsPolicy} onChange={(e) => setTermsPolicy(e.target.value)} rows={4} placeholder="**Terms of Service**&#10;&#10;By using our service, you agree to:&#10;**Use:** Must be 18+, provide accurate info, use lawfully&#10;**Products:** Prices subject to change, products subject to availability&#10;**Orders:** All orders subject to acceptance&#10;**Liability:** Not liable for indirect damages&#10;**Changes:** We may update these terms; continued use = acceptance" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Discount Codes Section */}
              <div className="space-y-4 border-t pt-4">
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  <Label className="text-base font-semibold">Discount Codes</Label>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="enableDiscountCodes">Enable Discount Codes</Label>
                    <Switch
                      id="enableDiscountCodes"
                      checked={enableDiscountCodes}
                      onCheckedChange={setEnableDiscountCodes}
                    />
                  </div>

                  {enableDiscountCodes && (
                    <div className="space-y-4 border rounded-lg p-4">
                      <Label className="text-sm font-medium">Available Discount Codes</Label>

                      {/* Add/Edit Discount Code Form */}
                      <div className="space-y-3 lg:space-y-4 border rounded-lg p-4 lg:p-6 bg-gray-50 dark:bg-gray-900">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="discountCode">Code *</Label>
                            <Input
                              id="discountCode"
                              placeholder="SAVE10, WELCOME20..."
                              value={newDiscountCode}
                              onChange={(e) => setNewDiscountCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                              className="font-mono"
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="discountType">Discount Type *</Label>
                            <Select
                              value={newDiscountType}
                              onValueChange={(value: 'percentage' | 'fixed') => setNewDiscountType(value)}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="percentage">Percentage (%)</SelectItem>
                                <SelectItem value="fixed">Fixed Amount ($)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <Label htmlFor="discountValue">
                              {newDiscountType === 'percentage' ? 'Discount Percentage (%) *' : 'Discount Amount ($) *'}
                            </Label>
                            <Input
                              id="discountValue"
                              type="number"
                              min="0"
                              max={newDiscountType === 'percentage' ? '100' : undefined}
                              step={newDiscountType === 'percentage' ? '1' : '0.01'}
                              value={newDiscountValue}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value) || 0;
                                if (newDiscountType === 'percentage' && val > 100) {
                                  setNewDiscountValue(100);
                                } else {
                                  setNewDiscountValue(val);
                                }
                              }}
                              placeholder={newDiscountType === 'percentage' ? '10' : '5.00'}
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="minPurchase">Minimum Purchase ($)</Label>
                            <Input
                              id="minPurchase"
                              type="number"
                              min="0"
                              step="0.01"
                              value={newDiscountMinPurchase || ''}
                              onChange={(e) => setNewDiscountMinPurchase(parseFloat(e.target.value) || 0)}
                              placeholder="0.00"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
                          {newDiscountType === 'percentage' && (
                            <div className="space-y-2">
                              <Label htmlFor="maxDiscount">Maximum Discount ($)</Label>
                              <Input
                                id="maxDiscount"
                                type="number"
                                min="0"
                                step="0.01"
                                value={newDiscountMaxDiscount || ''}
                                onChange={(e) => setNewDiscountMaxDiscount(parseFloat(e.target.value) || 0)}
                                placeholder="No limit"
                              />
                            </div>
                          )}

                          <div className="space-y-2">
                            <Label htmlFor="expiryDate">Expiry Date</Label>
                            <Input
                              id="expiryDate"
                              type="date"
                              value={newDiscountExpiry}
                              onChange={(e) => setNewDiscountExpiry(e.target.value)}
                              min={new Date().toISOString().split('T')[0]}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="usageLimit">Usage Limit</Label>
                            <Input
                              id="usageLimit"
                              type="number"
                              min="0"
                              value={newDiscountUsageLimit || ''}
                              onChange={(e) => setNewDiscountUsageLimit(parseInt(e.target.value) || 0)}
                              placeholder="Unlimited"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="logo" className="text-sm font-semibold">Store Logo</Label>
                            <div className="flex items-center gap-4">
                              <div className="h-16 w-16 rounded-xl border-2 border-dashed border-border/60 flex items-center justify-center bg-muted/20 overflow-hidden shrink-0">
                                {logoUrl ? (
                                  <img src={logoUrl} alt="Logo Preview" className="h-full w-full object-contain" />
                                ) : (
                                  <Palette className="h-6 w-6 text-muted-foreground/40" />
                                )}
                              </div>
                              <div className="flex-1">
                                <Input
                                  id="logo"
                                  type="file"
                                  accept="image/*"
                                  onChange={handleLogoUpload}
                                  className="cursor-pointer h-10 file:bg-primary file:text-primary-foreground file:border-0 file:rounded-md file:mr-4 file:px-3 file:py-1 file:text-xs file:font-bold hover:file:opacity-90"
                                  disabled={isUploadingLogo}
                                />
                                {isUploadingLogo && <p className="text-[10px] text-primary animate-pulse mt-1">Uploading logo...</p>}
                                <p className="text-[10px] text-muted-foreground mt-1">Recommended: Square or horizontal logo. PNG or SVG preferred.</p>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between p-3 border rounded-xl bg-muted/5">
                            <div className="space-y-1">
                              <Label htmlFor="showNameInHeader" className="text-sm font-semibold">Show Name with Logo</Label>
                              <p className="text-xs text-muted-foreground italic">Display store name text even if logo is present</p>
                            </div>
                            <Switch
                              id="showNameInHeader"
                              checked={showNameInHeader}
                              onCheckedChange={setShowNameInHeader}
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="discountDescription">Description</Label>
                            <Input
                              id="discountDescription"
                              value={newDiscountDescription}
                              onChange={(e) => setNewDiscountDescription(e.target.value)}
                              placeholder="Optional description..."
                            />
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="default"
                            size="sm"
                            onClick={() => {
                              if (!newDiscountCode.trim()) {
                                toast.error('Please enter a discount code');
                                return;
                              }
                              if (newDiscountValue <= 0) {
                                toast.error('Please enter a valid discount value');
                                return;
                              }
                              if (discountCodes.some(dc => dc.code === newDiscountCode.trim())) {
                                toast.error('This discount code already exists');
                                return;
                              }

                              const newCode: DiscountCode = {
                                code: newDiscountCode.trim(),
                                type: newDiscountType,
                                value: newDiscountValue,
                                minPurchase: newDiscountMinPurchase > 0 ? newDiscountMinPurchase : undefined,
                                maxDiscount: newDiscountMaxDiscount > 0 ? newDiscountMaxDiscount : undefined,
                                expiryDate: newDiscountExpiry || undefined,
                                usageLimit: newDiscountUsageLimit > 0 ? newDiscountUsageLimit : undefined,
                                description: newDiscountDescription.trim() || undefined,
                              };

                              if (editingDiscountIndex !== null) {
                                const updated = [...discountCodes];
                                updated[editingDiscountIndex] = newCode;
                                setDiscountCodes(updated);
                                setEditingDiscountIndex(null);
                                toast.success('Discount code updated');
                              } else {
                                setDiscountCodes([...discountCodes, newCode]);
                                toast.success('Discount code added');
                              }

                              // Reset form
                              setNewDiscountCode('');
                              setNewDiscountType('percentage');
                              setNewDiscountValue(10);
                              setNewDiscountMinPurchase(0);
                              setNewDiscountMaxDiscount(0);
                              setNewDiscountExpiry('');
                              setNewDiscountUsageLimit(0);
                              setNewDiscountDescription('');
                            }}
                            disabled={!newDiscountCode.trim() || newDiscountValue <= 0}
                            title={editingDiscountIndex !== null ? 'Update Code' : 'Add Code'}
                          >
                            <span className="hidden sm:inline">{editingDiscountIndex !== null ? 'Update' : 'Add'} Code</span>
                            <span className="sm:hidden">{editingDiscountIndex !== null ? 'Update' : 'Add'}</span>
                          </Button>
                          {editingDiscountIndex !== null && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="w-full sm:w-auto"
                              onClick={() => {
                                setEditingDiscountIndex(null);
                                setNewDiscountCode('');
                                setNewDiscountType('percentage');
                                setNewDiscountValue(10);
                                setNewDiscountMinPurchase(0);
                                setNewDiscountMaxDiscount(0);
                                setNewDiscountExpiry('');
                                setNewDiscountUsageLimit(0);
                                setNewDiscountDescription('');
                              }}
                              title="Cancel"
                            >
                              <span className="hidden sm:inline">Cancel</span>
                              <span className="sm:hidden">✕</span>
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Display Codes */}
                      {discountCodes.length > 0 && (
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Active Discount Codes</Label>
                          <div className="space-y-2">
                            {discountCodes.map((discount, index) => (
                              <div
                                key={index}
                                className="flex items-start justify-between p-3 border rounded-lg bg-white dark:bg-gray-800"
                              >
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <Badge variant="secondary" className="font-mono font-bold">
                                      {discount.code}
                                    </Badge>
                                    <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                                      {discount.type === 'percentage'
                                        ? `${discount.value}% OFF`
                                        : `$${discount.value.toFixed(2)} OFF`}
                                    </span>
                                  </div>
                                  <div className="text-xs text-muted-foreground space-y-1">
                                    {discount.minPurchase && discount.minPurchase > 0 && (
                                      <div>Min purchase: ${discount.minPurchase.toFixed(2)}</div>
                                    )}
                                    {discount.maxDiscount && discount.maxDiscount > 0 && (
                                      <div>Max discount: ${discount.maxDiscount.toFixed(2)}</div>
                                    )}
                                    {discount.expiryDate && (
                                      <div>Expires: {new Date(discount.expiryDate).toLocaleDateString()}</div>
                                    )}
                                    {discount.usageLimit && discount.usageLimit > 0 && (
                                      <div>Usage limit: {discount.usageLimit} times</div>
                                    )}
                                    {discount.description && (
                                      <div className="italic">{discount.description}</div>
                                    )}
                                  </div>
                                </div>
                                <div className="flex gap-1">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      setEditingDiscountIndex(index);
                                      setNewDiscountCode(discount.code);
                                      setNewDiscountType(discount.type);
                                      setNewDiscountValue(discount.value);
                                      setNewDiscountMinPurchase(discount.minPurchase || 0);
                                      setNewDiscountMaxDiscount(discount.maxDiscount || 0);
                                      setNewDiscountExpiry(discount.expiryDate || '');
                                      setNewDiscountUsageLimit(discount.usageLimit || 0);
                                      setNewDiscountDescription(discount.description || '');
                                    }}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      setDiscountCodes(discountCodes.filter((_, i) => i !== index));
                                      toast.success('Discount code removed');
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <p className="text-xs text-muted-foreground">
                        Customers can apply these discount codes at checkout. Configure the discount amount, type, and restrictions.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <Button onClick={handleSave} className="w-full">
                <span className="hidden sm:inline">{editingPage ? 'Update' : 'Create'} Product Page</span>
                <span className="sm:hidden">{editingPage ? 'Update' : 'Create'}</span>
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-8">
            <p className="text-center text-muted-foreground">Loading product pages...</p>
          </CardContent>
        </Card>
      ) : pages.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Layout className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No product pages created yet</p>
            <Button onClick={() => setIsDialogOpen(true)} className="mt-4">
              <Plus className="h-4 w-4 mr-2" />
              Create Product Page
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
          {pages.map((page) => (
            <Card key={page.id} className="hover:shadow-lg hover:scale-[1.02] transition-all duration-200 cursor-pointer">
              <CardHeader className="pb-4 lg:pb-6">
                <div className="flex items-center justify-between gap-4">
                  <CardTitle className="text-lg lg:text-xl">{page.name}</CardTitle>
                  {page.published ? (
                    <Badge variant="default">Published</Badge>
                  ) : (
                    <Badge variant="secondary">Draft</Badge>
                  )}
                </div>
                {page.description && (
                  <CardDescription className="mt-2">{page.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-4 lg:space-y-6 pt-4 lg:pt-6">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Layout className="h-4 w-4" />
                  <span className="capitalize">{page.layout}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleView(page)}
                    className="flex-1 sm:flex-initial"
                    disabled={!page.published}
                    title="View Page"
                  >
                    <Eye className="h-4 w-4 sm:mr-1" />
                    <span className="hidden sm:inline">View</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyLink(page)}
                    className="flex-1 sm:flex-initial"
                    disabled={!page.published}
                    title="Copy Link"
                  >
                    <Copy className="h-4 w-4 sm:mr-1" />
                    <span className="hidden sm:inline">Copy Link</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => page.id && handleEdit(page)}
                    title="Edit"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => page.id && handleDelete(page.id)}
                    className="text-red-500 hover:text-red-700"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

