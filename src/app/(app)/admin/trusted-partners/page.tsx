'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Plus, Edit, Trash2, Image as ImageIcon, ArrowUp, ArrowDown, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import trustedPartnersService, { TrustedPartner } from '@/services/trustedPartnersService';
import superAdminService from '@/services/superAdminService';
import Image from 'next/image';

export default function TrustedPartnersPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [partners, setPartners] = useState<TrustedPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<TrustedPartner | null>(null);
  const [uploading, setUploading] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [order, setOrder] = useState(0);

  useEffect(() => {
    const checkAdmin = async () => {
      if (user) {
        const isAdmin = await superAdminService.isSuperAdmin(user.uid);
        setIsSuperAdmin(isAdmin);
        if (isAdmin) {
          loadPartners();
        } else {
          router.push('/dashboard');
        }
      }
    };
    checkAdmin();
  }, [user, router]);

  const loadPartners = async () => {
    setLoading(true);
    try {
      const partnersList = await trustedPartnersService.getTrustedPartners(false);
      setPartners(partnersList);
    } catch (error) {
      console.error('Error loading trusted partners:', error);
      toast.error('Failed to load trusted partners');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB before optimization)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    setUploading(true);
    try {
      // Optimize image before upload (logos should be smaller)
      const { optimizeImage, formatFileSize } = await import('@/lib/utils/imageOptimizer');
      
      if (file.size > 500 * 1024) {
        toast.info('Optimizing logo image...', { duration: 1500 });
      }

      const optimizedFile = await optimizeImage(file, {
        maxWidth: 600, // Reduced for faster uploads
        maxHeight: 600,
        quality: 0.6, // More aggressive compression
        maxSizeKB: 100, // Target 100KB max (reduced from 200KB)
        aggressiveCompression: true,
      });

      const optimizedSize = formatFileSize(optimizedFile.size);
      
      // Upload optimized image using Lootops Storage
      const lootopsStorageService = (await import('@/services/lootopsStorageService')).default;
      const result = await lootopsStorageService.uploadImage(optimizedFile);
      
      if (!result.success || !result.url) {
        throw new Error(result.error || 'Failed to upload image');
      }
      
      const downloadURL = result.url;
      
      setLogoUrl(downloadURL);
      toast.success(`Logo uploaded successfully! (${optimizedSize})`);
    } catch (error: any) {
      console.error('Error uploading image:', error);
      toast.error(error.message || 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!name || !logoUrl) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      if (editingPartner) {
        await trustedPartnersService.updateTrustedPartner(editingPartner.id!, {
          name,
          logoUrl,
          websiteUrl,
          enabled,
          order: parseInt(order.toString()) || 0,
        });
        toast.success('Trusted partner updated');
      } else {
        await trustedPartnersService.createTrustedPartner({
          name,
          logoUrl,
          websiteUrl,
          enabled,
          order: parseInt(order.toString()) || 0,
        });
        toast.success('Trusted partner created');
      }
      
      setIsDialogOpen(false);
      resetForm();
      loadPartners();
    } catch (error: any) {
      console.error('Error saving trusted partner:', error);
      toast.error(error.message || 'Failed to save trusted partner');
    }
  };

  const handleEdit = (partner: TrustedPartner) => {
    setEditingPartner(partner);
    setName(partner.name);
    setLogoUrl(partner.logoUrl);
    setWebsiteUrl(partner.websiteUrl || '');
    setEnabled(partner.enabled);
    setOrder(partner.order || 0);
    setIsDialogOpen(true);
  };

  const handleDelete = async (partnerId: string) => {
    if (!confirm('Are you sure you want to delete this trusted partner?')) return;

    try {
      await trustedPartnersService.deleteTrustedPartner(partnerId);
      toast.success('Trusted partner deleted');
      loadPartners();
    } catch (error: any) {
      console.error('Error deleting trusted partner:', error);
      toast.error('Failed to delete trusted partner');
    }
  };

  const handleMove = async (partnerId: string, direction: 'up' | 'down') => {
    const index = partners.findIndex(p => p.id === partnerId);
    if (index === -1) return;

    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= partners.length) return;

    const partner = partners[index];
    const swapPartner = partners[newIndex];

    try {
      await Promise.all([
        trustedPartnersService.updateTrustedPartner(partnerId, { order: swapPartner.order || 0 }),
        trustedPartnersService.updateTrustedPartner(swapPartner.id!, { order: partner.order || 0 }),
      ]);
      loadPartners();
    } catch (error: any) {
      console.error('Error moving partner:', error);
      toast.error('Failed to move partner');
    }
  };

  const resetForm = () => {
    setEditingPartner(null);
    setName('');
    setLogoUrl('');
    setWebsiteUrl('');
    setEnabled(true);
    setOrder(0);
  };

  if (!isSuperAdmin) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-600">You don't have permission to access this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Trusted Partners</h1>
          <p className="text-gray-600 mt-2">Manage company logos displayed on the homepage</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button onClick={() => {
              resetForm();
              setIsDialogOpen(true);
            }}>
              <Plus className="h-4 w-4 mr-2" />
              Add Partner
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingPartner ? 'Edit' : 'Add'} Trusted Partner</DialogTitle>
              <DialogDescription>
                Add a company logo to display in the "Trusted By" section on the homepage
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Company Name *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., TechCorp"
                />
              </div>

              <div>
                <Label htmlFor="logo">Logo Image *</Label>
                <div className="mt-2 space-y-2">
                  {logoUrl && (
                    <div className="relative h-24 w-48 border rounded-lg overflow-hidden bg-gray-50">
                      <Image
                        src={logoUrl}
                        alt={name || 'Logo preview'}
                        fill
                        className="object-contain p-2"
                      />
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Input
                      id="logo"
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploading}
                      className="flex-1"
                    />
                    {uploading && (
                      <div className="text-sm text-gray-500">Uploading...</div>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">Upload an image (max 2MB). Recommended: transparent PNG, 200x100px</p>
                </div>
              </div>

              <div>
                <Label htmlFor="websiteUrl">Website URL (Optional)</Label>
                <Input
                  id="websiteUrl"
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://example.com"
                />
                <p className="text-xs text-gray-500 mt-1">If provided, the logo will be clickable</p>
              </div>

              <div>
                <Label htmlFor="order">Display Order</Label>
                <Input
                  id="order"
                  type="number"
                  value={order}
                  onChange={(e) => setOrder(parseInt(e.target.value) || 0)}
                  placeholder="0"
                />
                <p className="text-xs text-gray-500 mt-1">Lower numbers appear first</p>
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="enabled">Enabled</Label>
                <Switch
                  id="enabled"
                  checked={enabled}
                  onCheckedChange={setEnabled}
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => {
                  setIsDialogOpen(false);
                  resetForm();
                }}>
                  Cancel
                </Button>
                <Button onClick={handleSave} disabled={uploading}>
                  {editingPartner ? 'Update' : 'Create'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-600">Loading...</p>
          </CardContent>
        </Card>
      ) : partners.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <ImageIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">No trusted partners yet</p>
              <Button onClick={() => {
                resetForm();
                setIsDialogOpen(true);
              }}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Partner
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {partners.map((partner, index) => (
            <Card key={partner.id}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="relative h-16 w-32 border rounded-lg overflow-hidden bg-gray-50 flex-shrink-0">
                      <Image
                        src={partner.logoUrl}
                        alt={partner.name}
                        fill
                        className="object-contain p-2"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-lg">{partner.name}</h3>
                      {partner.websiteUrl && (
                        <a
                          href={partner.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:underline"
                        >
                          {partner.websiteUrl}
                        </a>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                        <span>Order: {partner.order || 0}</span>
                        <span className={partner.enabled ? 'text-green-600' : 'text-gray-400'}>
                          {partner.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleMove(partner.id!, 'up')}
                      disabled={index === 0}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleMove(partner.id!, 'down')}
                      disabled={index === partners.length - 1}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleEdit(partner)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleDelete(partner.id!)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

