'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ExternalLink, Download, Laptop, Smartphone, Puzzle } from 'lucide-react';
import Link from 'next/link';

export interface DownloadLink {
  id?: string;
  type: string;
  name: string;
  description?: string;
  url: string;
  icon?: string;
  enabled: boolean;
  order: number;
  fileSize?: string;
  version?: string;
  releaseDate?: any;
  downloadCount?: number;
  createdAt: any;
  updatedAt: any;
}

export default function DownloadLinksPreview() {
  const [downloadLinks, setDownloadLinks] = useState<DownloadLink[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDownloadLinks();
  }, []);

  const loadDownloadLinks = async () => {
    try {
      // Dynamic import to avoid webpack loading issues
      const downloadLinksService = (await import('@/services/downloadLinksService')).default;
      const links = await downloadLinksService.getDownloadLinks();
      // Filter only enabled links
      const enabledLinks = links.filter(link => link.enabled);
      // Sort by order
      enabledLinks.sort((a, b) => (a.order || 0) - (b.order || 0));
      setDownloadLinks(enabledLinks);
    } catch (error) {
      console.error('Error loading download links:', error);
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'desktop':
        return <Laptop className="h-5 w-5" />;
      case 'mobile':
      case 'android':
      case 'ios':
        return <Smartphone className="h-5 w-5" />;
      case 'chrome extension':
      case 'edge extension':
      case 'firefox extension':
      case 'extension':
        return <Puzzle className="h-5 w-5" />;
      default:
        return <Download className="h-5 w-5" />;
    }
  };

  if (loading) {
    return <div className="text-center py-8 text-muted-foreground">Loading download links...</div>;
  }

  if (downloadLinks.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground mb-4">No download links configured yet.</p>
        <Link href="/admin/download-links">
          <Button>Add Download Links</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {downloadLinks.map((link) => (
        <Card key={link.id} className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="text-muted-foreground">
                  {getIcon(link.type)}
                </div>
                <div>
                  <h3 className="font-semibold">{link.name}</h3>
                  <p className="text-sm text-muted-foreground">{link.type}</p>
                </div>
              </div>
            </div>
            {link.description && (
              <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                {link.description}
              </p>
            )}
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
              {link.version && <span>v{link.version}</span>}
              {link.fileSize && <span>{link.fileSize}</span>}
              {link.downloadCount !== undefined && (
                <span>{link.downloadCount} downloads</span>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={async () => {
                if (link.url) {
                  window.open(link.url, '_blank');
                  try {
                    // Dynamic import to avoid webpack loading issues
                    const downloadLinksService = (await import('@/services/downloadLinksService')).default;
                    await downloadLinksService.incrementDownloadCount(link.id!);
                  } catch (error) {
                    console.error('Error incrementing download count:', error);
                  }
                }
              }}
            >
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

