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
import { Plus, Edit, Trash2, Download, Laptop, Smartphone, Puzzle, ExternalLink, ArrowUp, ArrowDown, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import downloadLinksService, { DownloadLink, DownloadType } from '@/services/downloadLinksService';
import superAdminService from '@/services/superAdminService';

export default function DownloadLinksPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [downloadLinks, setDownloadLinks] = useState<DownloadLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<DownloadLink | null>(null);

  // Form state
  const [type, setType] = useState<DownloadType>('desktop');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [icon, setIcon] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [order, setOrder] = useState(0);
  const [fileSize, setFileSize] = useState('');
  const [version, setVersion] = useState('');

  useEffect(() => {
    const checkAdmin = async () => {
      if (user) {
        const isAdmin = await superAdminService.isSuperAdmin(user.uid);
        setIsSuperAdmin(isAdmin);
        if (isAdmin) {
          loadDownloadLinks();
        }
      }
    };
    checkAdmin();
  }, [user]);

  const loadDownloadLinks = async () => {
    setLoading(true);
    try {
      const links = await downloadLinksService.getDownloadLinks(false);
      setDownloadLinks(links);
    } catch (error) {
      console.error('Error loading download links:', error);
      toast.error('Failed to load download links');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!name || !url) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      if (editingLink) {
        await downloadLinksService.updateDownloadLink(editingLink.id!, {
          type,
          name,
          description,
          url,
          icon,
          enabled,
          order: parseInt(order.toString()) || 0,
          fileSize,
          version,
        });
        toast.success('Download link updated');
      } else {
        await downloadLinksService.createDownloadLink({
          type,
          name,
          description,
          url,
          icon,
          enabled,
          order: parseInt(order.toString()) || 0,
          fileSize,
          version,
        });
        toast.success('Download link created');
      }
      
      setIsDialogOpen(false);
      resetForm();
      loadDownloadLinks();
    } catch (error: any) {
      console.error('Error saving download link:', error);
      toast.error(error.message || 'Failed to save download link');
    }
  };

  const handleEdit = (link: DownloadLink) => {
    setEditingLink(link);
    setType(link.type);
    setName(link.name);
    setDescription(link.description || '');
    setUrl(link.url);
    setIcon(link.icon || '');
    setEnabled(link.enabled);
    setOrder(link.order || 0);
    setFileSize(link.fileSize || '');
    setVersion(link.version || '');
    setIsDialogOpen(true);
  };

  const handleDelete = async (linkId: string) => {
    if (!confirm('Are you sure you want to delete this download link?')) return;

    try {
      await downloadLinksService.deleteDownloadLink(linkId);
      toast.success('Download link deleted');
      loadDownloadLinks();
    } catch (error: any) {
      console.error('Error deleting download link:', error);
      toast.error('Failed to delete download link');
    }
  };

  const handleMove = async (linkId: string, direction: 'up' | 'down') => {
    const link = downloadLinks.find(l => l.id === linkId);
    if (!link) return;

    const currentOrder = link.order || 0;
    const newOrder = direction === 'up' ? currentOrder - 1 : currentOrder + 1;

    // Find link at new position
    const targetLink = downloadLinks.find(l => (l.order || 0) === newOrder);
    if (targetLink) {
      // Swap orders
      await downloadLinksService.updateDownloadLink(linkId, { order: newOrder });
      await downloadLinksService.updateDownloadLink(targetLink.id!, { order: currentOrder });
    } else {
      await downloadLinksService.updateDownloadLink(linkId, { order: newOrder });
    }

    loadDownloadLinks();
  };

  const resetForm = () => {
    setEditingLink(null);
    setType('desktop');
    setName('');
    setDescription('');
    setUrl('');
    setIcon('');
    setEnabled(true);
    setOrder(0);
    setFileSize('');
    setVersion('');
  };

  const getTypeIcon = (type: DownloadType) => {
    switch (type) {
      case 'desktop':
        return <Laptop className="h-5 w-5" />;
      case 'mobile':
      case 'android':
      case 'ios':
        return <Smartphone className="h-5 w-5" />;
      case 'extension_chrome':
      case 'extension_edge':
      case 'extension_firefox':
        return <Puzzle className="h-5 w-5" />;
      default:
        return <Download className="h-5 w-5" />;
    }
  };

  if (!user || !isSuperAdmin) {
    return (
      <div className="container mx-auto py-4 sm:py-6 lg:py-8 px-3 sm:px-4">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Access denied. Super admin only.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-4 sm:py-6 lg:py-8 px-3 sm:px-4">
      <Button variant="ghost" onClick={() => router.push('/admin')} className="mb-6">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Admin Panel
      </Button>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Download Links</h1>
          <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base">
            Manage download links for desktop, mobile, and extensions
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="h-4 w-4 mr-2" />
              Add Download Link
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingLink ? 'Edit' : 'Add'} Download Link</DialogTitle>
              <DialogDescription>
                Configure download links for your applications
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="type">Type *</Label>
                <Select value={type} onValueChange={(value: DownloadType) => setType(value)}>
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desktop">Desktop App</SelectItem>
                    <SelectItem value="mobile">Mobile App</SelectItem>
                    <SelectItem value="android">Android</SelectItem>
                    <SelectItem value="ios">iOS</SelectItem>
                    <SelectItem value="extension_chrome">Chrome Extension</SelectItem>
                    <SelectItem value="extension_edge">Edge Extension</SelectItem>
                    <SelectItem value="extension_firefox">Firefox Extension</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Windows Desktop App"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="url">Download URL *</Label>
                <Input
                  id="url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com/download/app.exe"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fileSize">File Size</Label>
                  <Input
                    id="fileSize"
                    value={fileSize}
                    onChange={(e) => setFileSize(e.target.value)}
                    placeholder="e.g., 50 MB"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="version">Version</Label>
                  <Input
                    id="version"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="e.g., 1.0.0"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="order">Display Order</Label>
                <Input
                  id="order"
                  type="number"
                  value={order}
                  onChange={(e) => setOrder(parseInt(e.target.value) || 0)}
                  placeholder="0"
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="enabled"
                  checked={enabled}
                  onCheckedChange={setEnabled}
                />
                <Label htmlFor="enabled">Enabled</Label>
              </div>

              <Button onClick={handleSave} className="w-full">
                {editingLink ? 'Update' : 'Create'} Download Link
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-8">
            <p className="text-center text-muted-foreground">Loading download links...</p>
          </CardContent>
        </Card>
      ) : downloadLinks.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Download className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No download links configured</p>
            <Button onClick={() => setIsDialogOpen(true)} className="mt-4">
              <Plus className="h-4 w-4 mr-2" />
              Add Download Link
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {downloadLinks.map((link) => (
            <Card key={link.id} className={!link.enabled ? 'opacity-60' : ''}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    {getTypeIcon(link.type)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{link.name}</h3>
                        <Badge variant="outline">{downloadLinksService.getTypeDisplayName(link.type)}</Badge>
                        {!link.enabled && <Badge variant="secondary">Disabled</Badge>}
                      </div>
                      {link.description && (
                        <p className="text-sm text-muted-foreground mt-1">{link.description}</p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        {link.fileSize && <span>Size: {link.fileSize}</span>}
                        {link.version && <span>Version: {link.version}</span>}
                        {link.downloadCount !== undefined && <span>Downloads: {link.downloadCount}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => link.id && handleMove(link.id, 'up')}
                      disabled={link.order === 0}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => link.id && handleMove(link.id, 'down')}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => link.url && window.open(link.url, '_blank')}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => link && handleEdit(link)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => link.id && handleDelete(link.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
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

