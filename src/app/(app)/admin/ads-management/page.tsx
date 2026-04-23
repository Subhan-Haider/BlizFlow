'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc, collection, getDocs, query, orderBy, deleteDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Megaphone, Plus, Edit, Trash2, Save, X, Eye, EyeOff, BarChart3, DollarSign, Target, Settings } from 'lucide-react';

interface Ad {
  id: string;
  title: string;
  description: string;
  adType: 'banner' | 'interstitial' | 'rewarded' | 'native';
  platform: 'google' | 'facebook' | 'custom';
  adUnitId: string;
  enabled: boolean;
  position: string;
  targetAudience?: string[];
  schedule?: {
    startDate?: string;
    endDate?: string;
    daysOfWeek?: number[];
    timeSlots?: Array<{ start: string; end: string }>;
  };
  budget?: {
    daily?: number;
    total?: number;
    spent?: number;
  };
  impressions?: number;
  clicks?: number;
  ctr?: number;
  createdAt: any;
}

interface AdSettings {
  adsEnabled: boolean;
  adFrequency: number;
  adPlacements: string[];
  adBlocking: {
    enabled: boolean;
    blockedCategories: string[];
  };
  revenue: {
    totalRevenue: number;
    monthlyRevenue: number;
  };
}

export default function AdsManagementPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('ads');
  
  const [settings, setSettings] = useState<AdSettings>({
    adsEnabled: false,
    adFrequency: 1,
    adPlacements: ['header', 'sidebar', 'footer'],
    adBlocking: {
      enabled: false,
      blockedCategories: [],
    },
    revenue: {
      totalRevenue: 0,
      monthlyRevenue: 0,
    },
  });

  const [ads, setAds] = useState<Ad[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    adType: 'banner' as 'banner' | 'interstitial' | 'rewarded' | 'native',
    platform: 'google' as 'google' | 'facebook' | 'custom',
    adUnitId: '',
    position: 'header',
    targetAudience: [] as string[],
    enabled: true,
  });

  useEffect(() => {
    loadSettings();
    loadAds();
  }, []);

  const loadSettings = async () => {
    try {
      const settingsRef = doc(db, 'systemSettings', 'adsManagement');
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        setSettings({ ...settings, ...settingsDoc.data() });
      }
    } catch (error: any) {
      console.error('Error loading settings:', error);
      toast.error('Failed to load ads settings');
    } finally {
      setLoading(false);
    }
  };

  const loadAds = async () => {
    try {
      const adsRef = collection(db, 'ads');
      const q = query(adsRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      
      const adsData: Ad[] = [];
      snapshot.forEach((doc) => {
        adsData.push({
          id: doc.id,
          ...doc.data(),
        } as Ad);
      });
      
      setAds(adsData);
    } catch (error: any) {
      console.error('Error loading ads:', error);
      toast.error('Failed to load ads');
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'adsManagement');
      await setDoc(settingsRef, {
        ...settings,
        updatedAt: new Date().toISOString(),
      });
      
      toast.success('Ads settings saved successfully');
    } catch (error: any) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAd = async () => {
    if (!formData.title || !formData.adUnitId) {
      toast.error('Title and Ad Unit ID are required');
      return;
    }

    setSaving(true);
    try {
      const adData = {
        ...formData,
        createdAt: editingId ? ads.find(a => a.id === editingId)?.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        impressions: editingId ? ads.find(a => a.id === editingId)?.impressions || 0 : 0,
        clicks: editingId ? ads.find(a => a.id === editingId)?.clicks || 0 : 0,
        ctr: 0,
      };

      if (editingId) {
        await setDoc(doc(db, 'ads', editingId), adData);
        toast.success('Ad updated successfully');
      } else {
        const newDoc = doc(collection(db, 'ads'));
        await setDoc(newDoc, adData);
        toast.success('Ad created successfully');
      }

      setShowCreate(false);
      setEditingId(null);
      setFormData({
        title: '',
        description: '',
        adType: 'banner',
        platform: 'google',
        adUnitId: '',
        position: 'header',
        targetAudience: [],
        enabled: true,
      });
      loadAds();
    } catch (error: any) {
      toast.error('Failed to save ad');
    } finally {
      setSaving(false);
    }
  };

  const toggleAd = async (id: string, enabled: boolean) => {
    try {
      await setDoc(doc(db, 'ads', id), { enabled: !enabled }, { merge: true });
      toast.success(`Ad ${!enabled ? 'enabled' : 'disabled'}`);
      loadAds();
    } catch (error: any) {
      toast.error('Failed to toggle ad');
    }
  };

  const deleteAd = async (id: string) => {
    if (!confirm('Are you sure you want to delete this ad?')) return;

    try {
      await deleteDoc(doc(db, 'ads', id));
      toast.success('Ad deleted successfully');
      loadAds();
    } catch (error: any) {
      toast.error('Failed to delete ad');
    }
  };

  const adTypes = [
    { value: 'banner', label: 'Banner Ad' },
    { value: 'interstitial', label: 'Interstitial Ad' },
    { value: 'rewarded', label: 'Rewarded Ad' },
    { value: 'native', label: 'Native Ad' },
  ];

  const platforms = [
    { value: 'google', label: 'Google AdMob' },
    { value: 'facebook', label: 'Facebook Ads' },
    { value: 'custom', label: 'Custom Ad Network' },
  ];

  const positions = [
    { value: 'header', label: 'Header' },
    { value: 'sidebar', label: 'Sidebar' },
    { value: 'footer', label: 'Footer' },
    { value: 'content', label: 'Content Area' },
    { value: 'popup', label: 'Popup' },
  ];

  const adCategories = [
    'Technology', 'Finance', 'Health', 'Education', 'Entertainment',
    'Shopping', 'Travel', 'Food', 'Sports', 'News',
  ];

  const tabs = [
    { id: 'ads', label: 'Ads', icon: Megaphone },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading ads management...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <Megaphone className="h-10 w-10 text-orange-600" />
              Ads Management
            </h1>
            <p className="text-gray-600 mt-2">Manage advertisements and ad settings</p>
          </div>
          {activeTab === 'ads' && (
            <Button onClick={() => {
              setShowCreate(true);
              setEditingId(null);
              setFormData({
                title: '',
                description: '',
                adType: 'banner',
                platform: 'google',
                adUnitId: '',
                position: 'header',
                targetAudience: [],
                enabled: true,
              });
            }}>
              <Plus className="h-4 w-4 mr-2" />
              Create Ad
            </Button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-orange-600 text-orange-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Ads Tab */}
        {activeTab === 'ads' && (
          <div className="space-y-6">
            {showCreate && (
              <Card>
                <CardHeader>
                  <CardTitle>{editingId ? 'Edit Ad' : 'Create New Ad'}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Ad Title *</Label>
                      <Input
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder="e.g., Premium Subscription Banner"
                      />
                    </div>
                    <div>
                      <Label>Ad Type</Label>
                      <select
                        value={formData.adType}
                        onChange={(e) => setFormData({ ...formData, adType: e.target.value as any })}
                        className="w-full px-3 py-2 border rounded-md"
                      >
                        {adTypes.map(type => (
                          <option key={type.value} value={type.value}>{type.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <Label>Platform</Label>
                      <select
                        value={formData.platform}
                        onChange={(e) => setFormData({ ...formData, platform: e.target.value as any })}
                        className="w-full px-3 py-2 border rounded-md"
                      >
                        {platforms.map(platform => (
                          <option key={platform.value} value={platform.value}>{platform.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <Label>Position</Label>
                      <select
                        value={formData.position}
                        onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                        className="w-full px-3 py-2 border rounded-md"
                      >
                        {positions.map(pos => (
                          <option key={pos.value} value={pos.value}>{pos.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <Label>Ad Unit ID *</Label>
                      <Input
                        value={formData.adUnitId}
                        onChange={(e) => setFormData({ ...formData, adUnitId: e.target.value })}
                        placeholder="ca-app-pub-xxxxx/xxxxx"
                      />
                    </div>
                    <div className="col-span-2">
                      <Label>Description</Label>
                      <Textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        rows={3}
                        placeholder="Ad description..."
                      />
                    </div>
                    <div className="col-span-2">
                      <Label>Target Audience (Categories)</Label>
                      <div className="grid grid-cols-5 gap-2 mt-2">
                        {adCategories.map(category => (
                          <label key={category} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.targetAudience.includes(category)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setFormData({
                                    ...formData,
                                    targetAudience: [...formData.targetAudience, category],
                                  });
                                } else {
                                  setFormData({
                                    ...formData,
                                    targetAudience: formData.targetAudience.filter(c => c !== category),
                                  });
                                }
                              }}
                              className="h-4 w-4"
                            />
                            <span className="text-sm">{category}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="col-span-2 flex items-center gap-2">
                      <Switch
                        checked={formData.enabled}
                        onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
                      />
                      <Label>Enabled</Label>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleSaveAd} disabled={saving}>
                      <Save className="h-4 w-4 mr-2" />
                      {saving ? 'Saving...' : 'Save Ad'}
                    </Button>
                    <Button variant="outline" onClick={() => {
                      setShowCreate(false);
                      setEditingId(null);
                    }}>
                      <X className="h-4 w-4 mr-2" />
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>All Ads ({ads.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {ads.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">No ads found. Create your first ad.</div>
                ) : (
                  <div className="space-y-4">
                    {ads.map((ad) => (
                      <div key={ad.id} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold">{ad.title}</h3>
                              {ad.enabled ? (
                                <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">Enabled</span>
                              ) : (
                                <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs">Disabled</span>
                              )}
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">{ad.adType}</span>
                              <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs">{ad.platform}</span>
                            </div>
                            <p className="text-sm text-gray-600 mb-2">{ad.description || 'No description'}</p>
                            <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                              <span>Position: {ad.position}</span>
                              <span>•</span>
                              <span>Unit ID: {ad.adUnitId}</span>
                              {ad.impressions && (
                                <>
                                  <span>•</span>
                                  <span>Impressions: {ad.impressions.toLocaleString()}</span>
                                </>
                              )}
                              {ad.clicks && (
                                <>
                                  <span>•</span>
                                  <span>Clicks: {ad.clicks.toLocaleString()}</span>
                                </>
                              )}
                              {ad.ctr && (
                                <>
                                  <span>•</span>
                                  <span>CTR: {ad.ctr.toFixed(2)}%</span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => toggleAd(ad.id, ad.enabled)}
                            >
                              {ad.enabled ? (
                                <>
                                  <EyeOff className="h-4 w-4 mr-1" />
                                  Disable
                                </>
                              ) : (
                                <>
                                  <Eye className="h-4 w-4 mr-1" />
                                  Enable
                                </>
                              )}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingId(ad.id);
                                setFormData({
                                  title: ad.title,
                                  description: ad.description || '',
                                  adType: ad.adType,
                                  platform: ad.platform,
                                  adUnitId: ad.adUnitId,
                                  position: ad.position,
                                  targetAudience: ad.targetAudience || [],
                                  enabled: ad.enabled,
                                });
                                setShowCreate(true);
                              }}
                            >
                              <Edit className="h-4 w-4 mr-1" />
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deleteAd(ad.id)}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Delete
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <Card>
            <CardHeader>
              <CardTitle>Ads Settings</CardTitle>
              <CardDescription>Configure global ads settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Enable Ads System</Label>
                  <p className="text-sm text-gray-500">Turn on/off all advertisements</p>
                </div>
                <Switch
                  checked={settings.adsEnabled}
                  onCheckedChange={(checked) => setSettings({ ...settings, adsEnabled: checked })}
                />
              </div>

              {settings.adsEnabled && (
                <>
                  <div>
                    <Label>Ad Frequency</Label>
                    <Input
                      type="number"
                      value={settings.adFrequency}
                      onChange={(e) => setSettings({ ...settings, adFrequency: parseInt(e.target.value) || 1 })}
                      min="1"
                      max="10"
                    />
                    <p className="text-xs text-gray-500 mt-1">Number of ads per page view</p>
                  </div>

                  <div>
                    <Label>Ad Placements</Label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                      {positions.map(pos => (
                        <label key={pos.value} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settings.adPlacements.includes(pos.value)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSettings({
                                  ...settings,
                                  adPlacements: [...settings.adPlacements, pos.value],
                                });
                              } else {
                                setSettings({
                                  ...settings,
                                  adPlacements: settings.adPlacements.filter(p => p !== pos.value),
                                });
                              }
                            }}
                            className="h-4 w-4"
                          />
                          <span className="text-sm">{pos.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Ad Blocking</Label>
                      <p className="text-sm text-gray-500">Block certain ad categories</p>
                    </div>
                    <Switch
                      checked={settings.adBlocking.enabled}
                      onCheckedChange={(checked) => setSettings({
                        ...settings,
                        adBlocking: { ...settings.adBlocking, enabled: checked },
                      })}
                    />
                  </div>

                  {settings.adBlocking.enabled && (
                    <div>
                      <Label>Blocked Categories</Label>
                      <div className="grid grid-cols-5 gap-2 mt-2">
                        {adCategories.map(category => (
                          <label key={category} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={settings.adBlocking.blockedCategories.includes(category)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSettings({
                                    ...settings,
                                    adBlocking: {
                                      ...settings.adBlocking,
                                      blockedCategories: [...settings.adBlocking.blockedCategories, category],
                                    },
                                  });
                                } else {
                                  setSettings({
                                    ...settings,
                                    adBlocking: {
                                      ...settings.adBlocking,
                                      blockedCategories: settings.adBlocking.blockedCategories.filter(c => c !== category),
                                    },
                                  });
                                }
                              }}
                              className="h-4 w-4"
                            />
                            <span className="text-sm">{category}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              <Button onClick={saveSettings} disabled={saving}>
                <Save className="h-4 w-4 mr-2" />
                {saving ? 'Saving...' : 'Save Settings'}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Total Revenue
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">
                  ${settings.revenue.totalRevenue.toLocaleString()}
                </div>
                <p className="text-sm text-gray-500 mt-1">All time</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Monthly Revenue
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">
                  ${settings.revenue.monthlyRevenue.toLocaleString()}
                </div>
                <p className="text-sm text-gray-500 mt-1">This month</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Total Impressions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {ads.reduce((sum, ad) => sum + (ad.impressions || 0), 0).toLocaleString()}
                </div>
                <p className="text-sm text-gray-500 mt-1">All ads</p>
              </CardContent>
            </Card>
            <Card className="col-span-3">
              <CardHeader>
                <CardTitle>Ad Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {ads.map((ad) => (
                    <div key={ad.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-semibold">{ad.title}</p>
                        <p className="text-sm text-gray-500">{ad.platform} • {ad.adType}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-semibold">{ad.impressions || 0}</p>
                          <p className="text-xs text-gray-500">Impressions</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold">{ad.clicks || 0}</p>
                          <p className="text-xs text-gray-500">Clicks</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold">{ad.ctr ? `${ad.ctr.toFixed(2)}%` : '0%'}</p>
                          <p className="text-xs text-gray-500">CTR</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

