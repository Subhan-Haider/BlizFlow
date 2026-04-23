'use client';

// Note: This file uses CSS custom properties (CSS variables) for dynamic ad dimensions
// CSS variables are set via refs and useEffect and consumed by CSS classes in globals.css
// The use of element.style.setProperty() is necessary for dynamically setting CSS custom properties based on user input.
// This is NOT inline styling - CSS custom properties are a standard way to pass dynamic values to external CSS.

import { useState, useEffect, useRef, useId } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useRouter } from 'next/navigation';
import superAdminService from '@/services/superAdminService';
import adsService, { Ad, AdType, AdPosition, SubscriptionPlan } from '@/services/adsService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  ArrowLeft, Plus, Edit, Trash2, Eye, EyeOff, BarChart3,
  TrendingUp, MousePointerClick, Calendar, Users, Settings,
  X, Save, Image as ImageIcon, Link as LinkIcon, Monitor, Smartphone, ExternalLink
} from 'lucide-react';

const AD_TYPES: { value: AdType; label: string }[] = [
  { value: 'banner', label: 'Banner' },
  { value: 'sidebar', label: 'Sidebar' },
  { value: 'popup', label: 'Popup' },
  { value: 'inline', label: 'Inline' },
  { value: 'video', label: 'Video' },
];

const AD_POSITIONS: { value: AdPosition; label: string }[] = [
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Bottom' },
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
  { value: 'center', label: 'Center' },
  { value: 'header', label: 'Header' },
  { value: 'footer', label: 'Footer' },
];

const SUBSCRIPTION_PLANS: { value: SubscriptionPlan; label: string }[] = [
  { value: 'free', label: 'Free' },
  { value: 'basic', label: 'Basic' },
  { value: 'standard', label: 'Standard' },
  { value: 'premium', label: 'Premium' },
];

export default function AdsManagementPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [ads, setAds] = useState<Ad[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAd, setEditingAd] = useState<Ad | null>(null);
  const [previewAd, setPreviewAd] = useState<Ad | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const modalInstanceIdRef = useRef<string>(`modal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);
  const showToPlansBaseId = useId();
  const hideFromPlansBaseId = useId();
  const [formData, setFormData] = useState<Partial<Ad>>({
    name: '',
    description: '',
    type: 'banner',
    position: 'top',
    content: '',
    imageUrl: '',
    linkUrl: '',
    enabled: true,
    showToPlans: [],
    hideFromPlans: [],
    showToUsers: [],
    hideFromUsers: [],
    showOnPages: [],
    hideOnPages: [],
    width: '',
    height: '',
    requireAdBlockerOff: false,
    adBlockerMessage: '',
  });

  useEffect(() => {
    checkSuperAdmin();
  }, [user]);

  useEffect(() => {
    if (isSuperAdmin) {
      loadAds();
    }
  }, [isSuperAdmin]);

  const checkSuperAdmin = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    const isSuper = await superAdminService.isSuperAdmin(user.uid);
    setIsSuperAdmin(isSuper);

    if (!isSuper) {
      router.push('/dashboard');
    } else {
      setLoading(false);
    }
  };

  const loadAds = async () => {
    setLoading(true);
    try {
      const allAds = await adsService.getAllAds();
      setAds(allAds.sort((a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ));
    } catch (error: any) {
      toast.error(error.message || 'Failed to load ads');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!formData.name) {
      toast.error('Please fill in ad name');
      return;
    }

    // Allow ads without content if they have imageUrl
    if (!formData.content && !formData.imageUrl) {
      toast.error('Please add either content or image URL');
      return;
    }

    if (!user) return;

    setLoading(true);
    try {
      const result = await adsService.createAd({
        ...formData,
        showToPlans: formData.showToPlans || [],
        hideFromPlans: formData.hideFromPlans || [],
        showToUsers: formData.showToUsers || [],
        hideFromUsers: formData.hideFromUsers || [],
        showOnPages: formData.showOnPages || [],
        hideOnPages: formData.hideOnPages || [],
        createdBy: user.uid,
      } as any);

      if (result.success) {
        toast.success('Ad created successfully!');
        setShowCreateModal(false);
        resetForm();
        loadAds();
      } else {
        toast.error(result.error || 'Failed to create ad');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to create ad');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingAd?.id) return;
    if (!formData.name) {
      toast.error('Please fill in ad name');
      return;
    }

    // Allow ads without content if they have imageUrl
    if (!formData.content && !formData.imageUrl) {
      toast.error('Please add either content or image URL');
      return;
    }

    setLoading(true);
    try {
      const result = await adsService.updateAd(editingAd.id, formData);

      if (result.success) {
        toast.success('Ad updated successfully!');
        setEditingAd(null);
        resetForm();
        loadAds();
      } else {
        toast.error(result.error || 'Failed to update ad');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update ad');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (adId: string) => {
    if (!confirm('Are you sure you want to delete this ad?')) {
      return;
    }

    setLoading(true);
    try {
      const result = await adsService.deleteAd(adId);
      if (result.success) {
        toast.success('Ad deleted successfully!');
        loadAds();
      } else {
        toast.error(result.error || 'Failed to delete ad');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete ad');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (ad: Ad) => {
    setEditingAd(ad);
    modalInstanceIdRef.current = `modal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setFormData({
      name: ad.name,
      description: ad.description,
      type: ad.type,
      position: ad.position,
      content: ad.content,
      imageUrl: ad.imageUrl || '',
      linkUrl: ad.linkUrl || '',
      enabled: ad.enabled,
      showToPlans: ad.showToPlans || [],
      hideFromPlans: ad.hideFromPlans || [],
      showToUsers: ad.showToUsers || [],
      hideFromUsers: ad.hideFromUsers || [],
      startDate: ad.startDate,
      endDate: ad.endDate,
      showOnPages: ad.showOnPages || [],
      hideOnPages: ad.hideOnPages || [],
      width: ad.width || '',
      height: ad.height || '',
      maxViews: ad.maxViews,
      maxClicks: ad.maxClicks,
      requireAdBlockerOff: ad.requireAdBlockerOff || false,
      adBlockerMessage: ad.adBlockerMessage || '',
    });
    setShowCreateModal(true);
  };

  const handleToggleEnabled = async (ad: Ad) => {
    try {
      const result = await adsService.updateAd(ad.id!, { enabled: !ad.enabled });
      if (result.success) {
        toast.success(`Ad ${!ad.enabled ? 'enabled' : 'disabled'} successfully!`);
        loadAds();
      } else {
        toast.error(result.error || 'Failed to update ad');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update ad');
    }
  };

  const resetForm = () => {
    modalInstanceIdRef.current = `modal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setFormData({
      name: '',
      description: '',
      type: 'banner',
      position: 'top',
      content: '',
      imageUrl: '',
      linkUrl: '',
      enabled: true,
      showToPlans: [],
      hideFromPlans: [],
      showToUsers: [],
      hideFromUsers: [],
      showOnPages: [],
      hideOnPages: [],
      width: '',
      height: '',
      requireAdBlockerOff: false,
      adBlockerMessage: '',
    });
    setEditingAd(null);
  };

  if (loading && !ads.length) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!isSuperAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="container mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <Button
              variant="ghost"
              onClick={() => router.push('/admin')}
              className="mb-4 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Admin Panel
            </Button>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold flex items-center gap-3 mb-2 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg shadow-lg">
                    <Monitor className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                  </div>
                  Ads Management
                </h1>
                <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">
                  Create and manage advertisements with subscription-based visibility controls
                </p>
              </div>
              <Button
                onClick={() => {
                  resetForm();
                  setShowCreateModal(true);
                }}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all"
                size="lg"
              >
                <Plus className="h-5 w-5 mr-2" />
                Create New Ad
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                  Total Ads
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl sm:text-4xl font-bold text-blue-600 dark:text-blue-400">
                  {ads.length}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">All advertisements</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                  Active Ads
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl sm:text-4xl font-bold text-green-600 dark:text-green-400">
                  {ads.filter(a => a.enabled).length}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Currently enabled</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                  Total Impressions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl sm:text-4xl font-bold text-purple-600 dark:text-purple-400">
                  {ads.reduce((sum, a) => sum + (a.impressions || 0), 0)}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Total views</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                  Total Clicks
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl sm:text-4xl font-bold text-orange-600 dark:text-orange-400">
                  {ads.reduce((sum, a) => sum + (a.clicks || 0), 0)}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">User interactions</p>
              </CardContent>
            </Card>
          </div>

          {/* Ads List */}
          <Card className="border-0 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-xl sm:text-2xl font-bold">All Advertisements</CardTitle>
                  <CardDescription className="mt-1">Manage and monitor all your ads</CardDescription>
                </div>
                <Badge variant="outline" className="text-sm px-3 py-1">
                  {ads.length} {ads.length === 1 ? 'Ad' : 'Ads'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-6">
              {ads.length === 0 ? (
                <div className="text-center py-12">
                  <div className="mx-auto w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                    <Monitor className="h-12 w-12 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">No ads yet</h3>
                  <p className="text-gray-500 dark:text-gray-400 mb-6">Create your first advertisement to get started</p>
                  <Button
                    onClick={() => {
                      resetForm();
                      setShowCreateModal(true);
                    }}
                    className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Ad
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {ads.map((ad) => (
                    <div
                      key={ad.id}
                      className="group relative p-5 border-2 border-gray-200 dark:border-gray-700 rounded-xl hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-lg transition-all bg-white dark:bg-gray-800"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-3">
                            <h3 className="font-bold text-lg sm:text-xl text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                              {ad.name}
                            </h3>
                            <Badge
                              variant={ad.enabled ? 'default' : 'secondary'}
                              className={ad.enabled ? 'bg-green-500 hover:bg-green-600' : ''}
                            >
                              {ad.enabled ? 'Active' : 'Inactive'}
                            </Badge>
                            <Badge variant="outline" className="border-blue-200 text-blue-700 dark:border-blue-700 dark:text-blue-300">
                              {ad.type}
                            </Badge>
                            <Badge variant="outline" className="border-purple-200 text-purple-700 dark:border-purple-700 dark:text-purple-300">
                              {ad.position}
                            </Badge>
                          </div>

                          {ad.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                              {ad.description}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-sm">
                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                              <div className="p-1.5 bg-blue-100 dark:bg-blue-900/30 rounded">
                                <Eye className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                              </div>
                              <span className="font-semibold">{ad.impressions || 0}</span>
                              <span className="text-gray-500">impressions</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                              <div className="p-1.5 bg-purple-100 dark:bg-purple-900/30 rounded">
                                <MousePointerClick className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                              </div>
                              <span className="font-semibold">{ad.clicks || 0}</span>
                              <span className="text-gray-500">clicks</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                              <div className="p-1.5 bg-green-100 dark:bg-green-900/30 rounded">
                                <TrendingUp className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
                              </div>
                              <span className="font-semibold">
                                {ad.clicks && ad.impressions ? ((ad.clicks / ad.impressions) * 100).toFixed(2) : '0.00'}%
                              </span>
                              <span className="text-gray-500">CTR</span>
                            </div>
                            {ad.showToPlans && ad.showToPlans.length > 0 && (
                              <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                                <div className="p-1.5 bg-orange-100 dark:bg-orange-900/30 rounded">
                                  <Users className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
                                </div>
                                <span className="text-gray-500">Plans:</span>
                                <span className="font-semibold">{ad.showToPlans.join(', ')}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setPreviewAd(ad);
                              setShowPreviewModal(true);
                            }}
                            className="hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-600"
                            title="Preview how this ad looks on your website"
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            <span className="hidden sm:inline">View</span>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggleEnabled(ad)}
                            className="hover:bg-gray-100 dark:hover:bg-gray-700"
                            title={ad.enabled ? 'Disable ad' : 'Enable ad'}
                          >
                            {ad.enabled ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(ad)}
                            className="hover:bg-purple-50 dark:hover:bg-purple-900/20 hover:border-purple-300 dark:hover:border-purple-600"
                          >
                            <Edit className="h-4 w-4 sm:mr-1" />
                            <span className="hidden sm:inline">Edit</span>
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => ad.id && handleDelete(ad.id)}
                            className="hover:bg-red-600"
                          >
                            <Trash2 className="h-4 w-4 sm:mr-1" />
                            <span className="hidden sm:inline">Delete</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Preview Modal */}
          {showPreviewModal && previewAd && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
              <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Ad Preview: {previewAd.name}</CardTitle>
                      <CardDescription>
                        This is how your ad will appear on your website
                      </CardDescription>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => {
                      setShowPreviewModal(false);
                      setPreviewAd(null);
                    }}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                      <p className="text-sm font-semibold mb-2">Ad Type: {previewAd.type} | Position: {previewAd.position}</p>
                      <div className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-800">
                        <AdPreviewComponent ad={previewAd} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <Label className="text-xs text-muted-foreground">Ad Name</Label>
                        <p className="font-semibold">{previewAd.name}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Status</Label>
                        <div>
                          <Badge variant={previewAd.enabled ? 'default' : 'secondary'}>
                            {previewAd.enabled ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                      </div>
                      {previewAd.description && (
                        <div className="col-span-2">
                          <Label className="text-xs text-muted-foreground">Description</Label>
                          <p>{previewAd.description}</p>
                        </div>
                      )}
                      {previewAd.linkUrl && (
                        <div className="col-span-2">
                          <Label className="text-xs text-muted-foreground">Link URL</Label>
                          <a
                            href={previewAd.linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline flex items-center gap-1"
                          >
                            {previewAd.linkUrl}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Create/Edit Modal */}
          {showCreateModal && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
              <Card className="w-full max-w-5xl max-h-[95vh] overflow-hidden shadow-2xl border-0">
                <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-600 text-white border-b-0">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-2xl font-bold text-white flex items-center gap-2">
                        {editingAd ? (
                          <>
                            <Edit className="h-6 w-6" />
                            Edit Advertisement
                          </>
                        ) : (
                          <>
                            <Plus className="h-6 w-6" />
                            Create New Advertisement
                          </>
                        )}
                      </CardTitle>
                      <CardDescription className="text-blue-100 mt-1">
                        {editingAd ? 'Update your ad details and settings' : 'Create a new advertisement for your website'}
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setShowCreateModal(false);
                        resetForm();
                      }}
                      className="text-white hover:bg-white/20 hover:text-white"
                    >
                      <X className="h-5 w-5" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-6 space-y-6 overflow-y-auto max-h-[calc(95vh-120px)]">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Ad Name *</Label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Summer Sale Banner"
                        required
                      />
                    </div>
                    <div>
                      <Label>Status</Label>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-sm">Enabled</span>
                        <Switch
                          checked={formData.enabled ?? true}
                          onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label>Description</Label>
                    <Input
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Brief description of the ad"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Ad Type *</Label>
                      <Select
                        value={formData.type}
                        onValueChange={(value: AdType) => setFormData({ ...formData, type: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {AD_TYPES.map(type => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Position *</Label>
                      <Select
                        value={formData.position}
                        onValueChange={(value: AdPosition) => setFormData({ ...formData, position: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {AD_POSITIONS.map(pos => (
                            <SelectItem key={pos.value} value={pos.value}>
                              {pos.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label>Ad Content (HTML) *</Label>
                    <Textarea
                      value={formData.content}
                      onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                      rows={6}
                      placeholder="<div>Your ad HTML content here</div>"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Image URL (Optional)</Label>
                      <Input
                        value={formData.imageUrl}
                        onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                        placeholder="https://example.com/image.jpg"
                      />
                    </div>
                    <div>
                      <Label>Link URL (Optional)</Label>
                      <Input
                        value={formData.linkUrl}
                        onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                        placeholder="https://example.com"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Width (e.g., 300px, 100%)</Label>
                      <Input
                        value={formData.width}
                        onChange={(e) => setFormData({ ...formData, width: e.target.value })}
                        placeholder="100%"
                      />
                    </div>
                    <div>
                      <Label>Height (e.g., 250px, auto)</Label>
                      <Input
                        value={formData.height}
                        onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                        placeholder="auto"
                      />
                    </div>
                  </div>

                  {/* Subscription Control */}
                  <div className="border-t pt-4">
                    <h3 className="font-semibold mb-3">Subscription Control</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Show to Plans (leave empty for all)</Label>
                        <div className="space-y-2 mt-2">
                          {SUBSCRIPTION_PLANS.map((plan, index) => {
                            const adIdentifier = editingAd?.id || modalInstanceIdRef.current;
                            return (
                              <Label
                                key={`show-to-${plan.value}-${adIdentifier}-${index}`}
                                className="flex items-center space-x-2 font-normal cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  aria-label={`Show ad to ${plan.label} plan users`}
                                  checked={formData.showToPlans?.includes(plan.value) || false}
                                  onChange={(e) => {
                                    const current = formData.showToPlans || [];
                                    if (e.target.checked) {
                                      setFormData({ ...formData, showToPlans: [...current, plan.value] });
                                    } else {
                                      setFormData({ ...formData, showToPlans: current.filter(p => p !== plan.value) });
                                    }
                                  }}
                                  className="rounded"
                                  title={`Show ad to ${plan.label} plan users`}
                                />
                                <span>{plan.label}</span>
                              </Label>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <Label>Hide from Plans</Label>
                        <div className="space-y-2 mt-2">
                          {SUBSCRIPTION_PLANS.map((plan, index) => {
                            const adIdentifier = editingAd?.id || modalInstanceIdRef.current;
                            return (
                              <Label
                                key={`hide-from-${plan.value}-${adIdentifier}-${index}`}
                                className="flex items-center space-x-2 font-normal cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  aria-label={`Hide ad from ${plan.label} plan users`}
                                  checked={formData.hideFromPlans?.includes(plan.value) || false}
                                  onChange={(e) => {
                                    const current = formData.hideFromPlans || [];
                                    if (e.target.checked) {
                                      setFormData({ ...formData, hideFromPlans: [...current, plan.value] });
                                    } else {
                                      setFormData({ ...formData, hideFromPlans: current.filter(p => p !== plan.value) });
                                    }
                                  }}
                                  className="rounded"
                                  title={`Hide ad from ${plan.label} plan users`}
                                />
                                <span>{plan.label}</span>
                              </Label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Ad Blocker Detection */}
                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="font-semibold">Ad Blocker Detection</h3>
                        <p className="text-sm text-gray-500">Show message if ad blocker is detected</p>
                      </div>
                      <Switch
                        checked={formData.requireAdBlockerOff || false}
                        onCheckedChange={(checked) => setFormData({ ...formData, requireAdBlockerOff: checked })}
                      />
                    </div>
                    {formData.requireAdBlockerOff && (
                      <div>
                        <Label>Ad Blocker Message</Label>
                        <Textarea
                          value={formData.adBlockerMessage}
                          onChange={(e) => setFormData({ ...formData, adBlockerMessage: e.target.value })}
                          rows={3}
                          placeholder="Please turn off your ad blocker to support our free service."
                        />
                      </div>
                    )}
                  </div>

                  {/* Limits */}
                  <div className="grid grid-cols-2 gap-4 border-t pt-4">
                    <div>
                      <Label>Max Views (0 = unlimited)</Label>
                      <Input
                        type="number"
                        value={formData.maxViews || ''}
                        onChange={(e) => setFormData({ ...formData, maxViews: parseInt(e.target.value) || undefined })}
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <Label>Max Clicks (0 = unlimited)</Label>
                      <Input
                        type="number"
                        value={formData.maxClicks || ''}
                        onChange={(e) => setFormData({ ...formData, maxClicks: parseInt(e.target.value) || undefined })}
                        placeholder="0"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4 border-t">
                    <Button
                      variant="outline"
                      className="flex-1 border-2 hover:bg-gray-50 dark:hover:bg-gray-800"
                      onClick={() => {
                        setShowCreateModal(false);
                        resetForm();
                      }}
                      disabled={loading}
                    >
                      Cancel
                    </Button>
                    <Button
                      className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg"
                      onClick={editingAd ? handleUpdate : handleCreate}
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <div className="h-4 w-4 mr-2 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          {editingAd ? 'Updating...' : 'Creating...'}
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          {editingAd ? 'Update Ad' : 'Create Ad'}
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Ad Preview Component - Renders ad as it would appear on the website
function AdPreviewComponent({ ad }: { ad: Ad }) {
  const bannerContainerRef = useRef<HTMLDivElement>(null);
  const sidebarContainerRef = useRef<HTMLDivElement>(null);
  const inlineContainerRef = useRef<HTMLDivElement>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const defaultContainerRef = useRef<HTMLDivElement>(null);
  const popupImageRef = useRef<HTMLImageElement>(null);
  const popupContentRef = useRef<HTMLDivElement>(null);

  // Set CSS variables via refs - CSS custom properties must be set dynamically
  // CSS variables cascade to children, so we set them on container elements
  // 
  // NOTE: Using element.style.setProperty() for CSS custom properties is necessary here because:
  // 1. CSS custom properties (--ad-width, --ad-height) must be set dynamically based on user input
  // 2. These values come from the database and cannot be moved to a static CSS file
  // 3. This is the standard React pattern for setting CSS custom properties programmatically
  // 4. CSS variables are consumed by CSS classes in globals.css, not as inline styles
  //
  // This is NOT inline styling - it's setting CSS custom properties that are used by external CSS.
  // The linter warning can be safely ignored as this is the correct approach for dynamic CSS variables.
  useEffect(() => {
    const setCSSVariables = (element: HTMLElement | null) => {
      if (!element) return;
      // Setting CSS custom properties (not inline styles) - required for dynamic user-configured dimensions
      if (ad.width) {
        element.style.setProperty('--ad-width', ad.width);
      } else {
        element.style.removeProperty('--ad-width');
      }
      if (ad.height) {
        element.style.setProperty('--ad-height', ad.height);
        element.style.removeProperty('--ad-min-height');
      } else {
        element.style.setProperty('--ad-min-height', '200px');
        element.style.removeProperty('--ad-height');
      }
    };

    // Set variables on all container refs
    setCSSVariables(bannerContainerRef.current);
    setCSSVariables(sidebarContainerRef.current);
    setCSSVariables(inlineContainerRef.current);
    setCSSVariables(videoContainerRef.current);
    setCSSVariables(defaultContainerRef.current);
    setCSSVariables(popupImageRef.current);
    setCSSVariables(popupContentRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ad.width, ad.height, ad.name]);

  const handleAdClick = () => {
    if (ad.linkUrl) {
      window.open(ad.linkUrl, '_blank', 'noopener,noreferrer');
    }
  };

  // Check if ad has content - more robust checking
  const hasContent = ad.content && typeof ad.content === 'string' && ad.content.trim().length > 0;
  const hasImage = ad.imageUrl && typeof ad.imageUrl === 'string' && ad.imageUrl.trim().length > 0;

  // Debug logging
  console.log('[AdPreviewComponent] Rendering ad:', {
    name: ad.name,
    type: ad.type,
    hasContent,
    hasImage,
    contentLength: ad.content?.length || 0,
    imageUrl: ad.imageUrl || 'none',
    contentPreview: hasContent ? ad.content.substring(0, 50) : 'none',
  });

  return (
    <div className="relative w-full">
      {ad.type === 'popup' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 max-w-md relative">
            {hasImage ? (
              <div className="relative w-full">
                <Image
                  ref={popupImageRef as any}
                  src={ad.imageUrl!}
                  alt={ad.name}
                  width={400}
                  height={400}
                  className="w-full h-auto cursor-pointer rounded ad-preview-image unoptimized"
                  onClick={handleAdClick}
                  unoptimized
                />
              </div>
            ) : hasContent ? (
              <div
                ref={popupContentRef}
                dangerouslySetInnerHTML={{ __html: ad.content }}
                onClick={handleAdClick}
                className="cursor-pointer ad-preview-content"
              />
            ) : (
              <div className="p-8 text-center text-gray-500">
                <p className="text-lg font-semibold mb-2">{ad.name}</p>
                <p className="text-sm">No content or image set for this ad</p>
                {ad.description && <p className="text-xs mt-2">{ad.description}</p>}
              </div>
            )}
          </div>
        </div>
      )}

      {ad.type === 'banner' && (
        <div
          ref={bannerContainerRef}
          className="relative border-2 border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden bg-white dark:bg-gray-800 min-h-[200px] ad-preview-container"
        >
          {hasImage ? (
            <>
              <Image
                src={ad.imageUrl!}
                alt={ad.name}
                width={800}
                height={200}
                className="w-full h-auto cursor-pointer unoptimized"
                onClick={handleAdClick}
                unoptimized
                onError={(e) => {
                  console.error('[AdPreview] Failed to load image:', ad.imageUrl);
                  // Hide image and show fallback using CSS classes instead of inline styles
                  const img = e.target as HTMLImageElement;
                  img.classList.add('hidden');
                  // Show fallback content (it already has flex classes, just remove hidden)
                  const fallback = img.nextElementSibling as HTMLElement;
                  if (fallback) {
                    fallback.classList.remove('hidden');
                  }
                }}
              />
              {/* Fallback if image fails */}
              <div className="hidden p-8 text-center text-gray-500 min-h-[200px] flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-600 rounded bg-gray-50 dark:bg-gray-900">
                <p className="text-lg font-semibold mb-2">{ad.name}</p>
                <p className="text-sm mb-4">Image failed to load</p>
                {ad.description && <p className="text-xs text-gray-400 mb-2">{ad.description}</p>}
                {ad.linkUrl && (
                  <a
                    href={ad.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 text-blue-600 hover:underline text-sm"
                  >
                    {ad.linkUrl}
                  </a>
                )}
                <p className="text-xs text-gray-400 mt-4">Please check the image URL</p>
              </div>
            </>
          ) : hasContent ? (
            <div
              dangerouslySetInnerHTML={{ __html: ad.content }}
              onClick={handleAdClick}
              className="cursor-pointer p-4 min-h-[200px]"
            />
          ) : (
            <div className="p-8 text-center text-gray-500 min-h-[200px] flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-600 rounded">
              <p className="text-lg font-semibold mb-2">{ad.name}</p>
              <p className="text-sm mb-4">No content or image set for this ad</p>
              {ad.description && <p className="text-xs text-gray-400 mb-2">{ad.description}</p>}
              {ad.linkUrl && (
                <a
                  href={ad.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 text-blue-600 hover:underline text-sm"
                >
                  {ad.linkUrl}
                </a>
              )}
              <p className="text-xs text-gray-400 mt-4">Please add content or an image URL to this ad</p>
            </div>
          )}
          {ad.linkUrl && (hasContent || hasImage) && (
            <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
              Click to visit
            </div>
          )}
        </div>
      )}

      {ad.type === 'sidebar' && (
        <div
          ref={sidebarContainerRef}
          className="relative border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-900 p-4 ad-preview-container"
        >
          {hasImage ? (
            <Image
              src={ad.imageUrl!}
              alt={ad.name}
              width={300}
              height={600}
              className="w-full h-auto cursor-pointer rounded unoptimized"
              onClick={handleAdClick}
              unoptimized
            />
          ) : hasContent ? (
            <div
              dangerouslySetInnerHTML={{ __html: ad.content }}
              onClick={handleAdClick}
              className="cursor-pointer"
            />
          ) : (
            <div className="p-6 text-center text-gray-500 min-h-[150px] flex flex-col items-center justify-center">
              <p className="font-semibold mb-2">{ad.name}</p>
              <p className="text-xs">No content or image set</p>
            </div>
          )}
          {ad.linkUrl && hasContent && (
            <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
              Click to visit
            </div>
          )}
        </div>
      )}

      {ad.type === 'inline' && (
        <div
          ref={inlineContainerRef}
          className="relative my-4 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-800 ad-preview-container"
          onClick={handleAdClick}
        >
          {hasImage ? (
            <Image
              src={ad.imageUrl!}
              alt={ad.name}
              width={600}
              height={150}
              className="w-full h-auto cursor-pointer unoptimized"
              unoptimized
            />
          ) : hasContent ? (
            <div
              dangerouslySetInnerHTML={{ __html: ad.content }}
              className="cursor-pointer p-4"
            />
          ) : (
            <div className="p-8 text-center text-gray-500 min-h-[200px] flex flex-col items-center justify-center">
              <p className="text-lg font-semibold mb-2">{ad.name}</p>
              <p className="text-sm">No content or image set for this ad</p>
            </div>
          )}
          {ad.linkUrl && hasContent && (
            <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
              Click to visit
            </div>
          )}
        </div>
      )}

      {ad.type === 'video' && (
        <div
          ref={videoContainerRef}
          className="relative border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-800 ad-preview-container"
          onClick={handleAdClick}
        >
          {hasContent ? (
            <div
              dangerouslySetInnerHTML={{ __html: ad.content }}
              className="cursor-pointer"
            />
          ) : (
            <div className="p-8 text-center text-gray-500 min-h-[200px] flex flex-col items-center justify-center">
              <p className="text-lg font-semibold mb-2">{ad.name}</p>
              <p className="text-sm">No video content set for this ad</p>
            </div>
          )}
          {ad.linkUrl && hasContent && (
            <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
              Click to visit
            </div>
          )}
        </div>
      )}

      {!ad.type && (
        <div
          ref={defaultContainerRef}
          className="relative border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-800 ad-preview-container"
          onClick={handleAdClick}
        >
          {hasImage ? (
            <Image
              src={ad.imageUrl!}
              alt={ad.name}
              width={400}
              height={400}
              className="w-full h-auto cursor-pointer rounded unoptimized"
              unoptimized
            />
          ) : hasContent ? (
            <div
              dangerouslySetInnerHTML={{ __html: ad.content }}
              className="cursor-pointer"
            />
          ) : (
            <div className="p-8 text-center text-gray-500 min-h-[200px] flex flex-col items-center justify-center">
              <p className="text-lg font-semibold mb-2">{ad.name}</p>
              <p className="text-sm mb-4">No content or image set for this ad</p>
              {ad.description && <p className="text-xs text-gray-400">{ad.description}</p>}
            </div>
          )}
          {ad.linkUrl && (
            <div className="mt-2 text-xs text-muted-foreground">
              Link: {ad.linkUrl}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

