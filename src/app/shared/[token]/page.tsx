'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, FileText, FolderKanban, Eye, Edit, AlertCircle, Download } from 'lucide-react';
import { toast } from 'sonner';
import sharingService from '@/services/sharingService';

export default function SharedResourcePage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useUser();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState('');
  const [passwordRequired, setPasswordRequired] = useState(false);
  const [resource, setResource] = useState<any>(null);
  const [shareLink, setShareLink] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (token) {
      verifyAccess();
    }
  }, [token]);

  // Screenshot and video recording blocking (only if enabled)
  useEffect(() => {
    if (!resource || passwordRequired) return;
    // Only apply screenshot blocking if blockScreenshots is true
    if (shareLink?.blockScreenshots === false) return;

    // Disable right-click context menu
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      toast.error('Right-click is disabled for security');
      return false;
    };

    // Disable keyboard shortcuts for screenshots
    const handleKeyDown = (e: KeyboardEvent) => {
      // Block Print Screen, Windows + Shift + S, etc.
      if (
        e.key === 'PrintScreen' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'S' || e.key === 's')) ||
        (e.metaKey && e.shiftKey && (e.key === 'S' || e.key === 's'))
      ) {
        e.preventDefault();
        toast.error('Screenshots are disabled for security');
        return false;
      }
    };

    // Disable text selection
    const handleSelectStart = (e: Event) => {
      e.preventDefault();
      return false;
    };

    // Disable drag and drop
    const handleDragStart = (e: DragEvent) => {
      e.preventDefault();
      return false;
    };

    // Add event listeners
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('selectstart', handleSelectStart);
    document.addEventListener('dragstart', handleDragStart);

    // CSS to prevent text selection and add watermark
    const style = document.createElement('style');
    style.textContent = `
      body {
        -webkit-user-select: none !important;
        -moz-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
        -webkit-touch-callout: none !important;
      }
      body::before {
        content: 'CONFIDENTIAL - DO NOT SHARE';
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) rotate(-45deg);
        font-size: 3rem;
        color: rgba(255, 0, 0, 0.1);
        pointer-events: none;
        z-index: 9999;
        font-weight: bold;
        white-space: nowrap;
      }
      img, video, iframe {
        -webkit-user-select: none !important;
        -moz-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
        pointer-events: none;
      }
    `;
    document.head.appendChild(style);

    // Cleanup
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('selectstart', handleSelectStart);
      document.removeEventListener('dragstart', handleDragStart);
      document.head.removeChild(style);
    };
  }, [resource, passwordRequired, shareLink?.blockScreenshots]);

  const verifyAccess = async () => {
    setLoading(true);
    setError(null);

    try {
      // Get share link
      const link = await sharingService.getShareLinkByToken(token);
      
      if (!link) {
        setError('Share link not found or invalid');
        setLoading(false);
        return;
      }

      setShareLink(link);

      // Check expiration first
      if (link.expiresAt) {
        const expiresAt = new Date(link.expiresAt);
        if (expiresAt < new Date()) {
          setError('This share link has expired');
          setLoading(false);
          return;
        }
      }

      if ((link as any).linkExpiresAt) {
        const linkExpiresAt = new Date((link as any).linkExpiresAt);
        if (linkExpiresAt < new Date()) {
          setError('This share link has expired');
          setLoading(false);
          return;
        }
      }

      // Check if password is required
      if (link.passwordProtected) {
        setPasswordRequired(true);
        setLoading(false);
        return;
      }

      // Load resource
      await loadResource(link);
    } catch (error: any) {
      console.error('Error verifying access:', error);
      setError(error.message || 'Failed to verify access');
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!password.trim()) {
      toast.error('Please enter the password');
      return;
    }

    setLoading(true);
    try {
      const result = await sharingService.verifyShareAccess(token, password);
      
      if (!result.valid) {
        setError(result.error || 'Invalid password');
        setLoading(false);
        return;
      }

      setPasswordRequired(false);
      await loadResource(result.shareLink!);
    } catch (error: any) {
      console.error('Error verifying password:', error);
      setError(error.message || 'Failed to verify password');
      setLoading(false);
    }
  };

  const loadResource = async (link: any) => {
    try {
      // Check expiration again before loading
      if (link.expiresAt) {
        const expiresAt = new Date(link.expiresAt);
        if (expiresAt < new Date()) {
          setError('This share link has expired');
          setLoading(false);
          return;
        }
      }

      if ((link as any).linkExpiresAt) {
        const linkExpiresAt = new Date((link as any).linkExpiresAt);
        if (linkExpiresAt < new Date()) {
          setError('This share link has expired');
          setLoading(false);
          return;
        }
      }

      // Use API route to fetch shared resource (bypasses client-side Firestore rules)
      const response = await fetch(`/api/shared/${token}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 410) {
          setError('This share link has expired');
        } else {
          setError(errorData.error || 'Failed to load resource');
        }
        setLoading(false);
        return;
      }

      const data = await response.json();
      if (data.success && data.resource) {
        setResource(data.resource);
        // Update shareLink with settings from API response
        if (data.shareLink && shareLink) {
          setShareLink((prev: any) => ({
            ...prev,
            allowDownload: data.shareLink.allowDownload !== undefined ? data.shareLink.allowDownload : true,
            maxViews: data.shareLink.maxViews,
            blockScreenshots: data.shareLink.blockScreenshots !== undefined ? data.shareLink.blockScreenshots : true,
            accessCount: data.shareLink.accessCount || 0,
          }));
        }
        setLoading(false);
      } else {
        setError('Resource not found');
        setLoading(false);
      }
    } catch (error: any) {
      console.error('Error loading resource:', error);
      setError(error.message || 'Failed to load resource');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading shared resource...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="max-w-md w-full">
          <CardHeader>
            <div className="flex items-center gap-2 text-red-600 mb-2">
              <AlertCircle className="h-5 w-5" />
              <CardTitle>Access Denied</CardTitle>
            </div>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push('/')} className="w-full">
              Go to Homepage
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (passwordRequired) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Card className="max-w-md w-full">
          <CardHeader>
            <div className="flex items-center gap-2 mb-2">
              <Lock className="h-5 w-5" />
              <CardTitle>Password Required</CardTitle>
            </div>
            <CardDescription>
              This shared {shareLink?.resourceType} is password protected
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                />
              </div>
              <Button type="submit" className="w-full">
                Access Resource
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!resource) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Resource not found</p>
      </div>
    );
  }

  const isDocument = shareLink?.resourceType === 'document';
  const canEdit = shareLink?.permission === 'edit';
  const allowDownload = shareLink?.allowDownload !== undefined ? shareLink.allowDownload : true; // Default to true for backward compatibility
  const maxViews = shareLink?.maxViews;
  const currentViews = shareLink?.accessCount || 0;
  const viewsRemaining = maxViews ? Math.max(0, maxViews - currentViews) : null;

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isDocument ? (
                <FileText className="h-8 w-8 text-blue-600" />
              ) : (
                <FolderKanban className="h-8 w-8 text-emerald-600" />
              )}
              <div>
                <CardTitle>{resource.name}</CardTitle>
                <CardDescription>
                  Shared {isDocument ? 'Document' : 'Project'}
                  {canEdit ? ' (You can edit)' : ' (View only)'}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {canEdit ? (
                <Edit className="h-4 w-4 text-green-600" />
              ) : (
                <Eye className="h-4 w-4 text-blue-600" />
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* View Limit Display */}
          {maxViews && maxViews > 0 && (
            <div className={`p-4 border rounded-lg ${
              viewsRemaining === 0 
                ? 'border-red-200 bg-red-50' 
                : viewsRemaining && viewsRemaining <= 3 
                ? 'border-yellow-200 bg-yellow-50' 
                : 'border-blue-200 bg-blue-50'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Eye className={`h-5 w-5 ${
                    viewsRemaining === 0 
                      ? 'text-red-600' 
                      : viewsRemaining && viewsRemaining <= 3 
                      ? 'text-yellow-600' 
                      : 'text-blue-600'
                  }`} />
                  <div>
                    <p className={`text-sm font-semibold ${
                      viewsRemaining === 0 
                        ? 'text-red-800' 
                        : viewsRemaining && viewsRemaining <= 3 
                        ? 'text-yellow-800' 
                        : 'text-blue-800'
                    }`}>
                      {viewsRemaining === 0 
                        ? 'Maximum View Limit Reached' 
                        : 'View Limit'}
                    </p>
                    <p className={`text-xs mt-1 ${
                      viewsRemaining === 0 
                        ? 'text-red-700' 
                        : viewsRemaining && viewsRemaining <= 3 
                        ? 'text-yellow-700' 
                        : 'text-blue-700'
                    }`}>
                      {viewsRemaining === 0 
                        ? 'This document can no longer be accessed.' 
                        : `${viewsRemaining} of ${maxViews} views remaining`}
                    </p>
                  </div>
                </div>
                <div className={`text-right ${
                  viewsRemaining === 0 
                    ? 'text-red-800' 
                    : viewsRemaining && viewsRemaining <= 3 
                    ? 'text-yellow-800' 
                    : 'text-blue-800'
                }`}>
                  <div className="text-2xl font-bold">
                    {viewsRemaining === 0 ? '0' : viewsRemaining}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    / {maxViews} limit
                  </div>
                </div>
              </div>
              {/* Progress Bar */}
              {viewsRemaining !== 0 && (
                <div className="mt-3 w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all ${
                      viewsRemaining && viewsRemaining <= 3 
                        ? 'bg-yellow-500' 
                        : 'bg-blue-500'
                    }`}
                    style={{ 
                      width: `${((maxViews - (viewsRemaining || 0)) / maxViews) * 100}%` 
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Resource Details */}
          {resource.description && (
            <div>
              <Label className="text-sm font-semibold mb-2 block">Description</Label>
              <p className="text-muted-foreground">{resource.description}</p>
            </div>
          )}

          {/* Document Specific */}
          {isDocument && (
            <>
              {resource.category && (
                <div>
                  <Label className="text-sm font-semibold mb-2 block">Category</Label>
                  <p className="text-muted-foreground">{resource.category}</p>
                </div>
              )}
              {resource.uploadedAt && (
                <div>
                  <Label className="text-sm font-semibold mb-2 block">Uploaded</Label>
                  <p className="text-muted-foreground">
                    {new Date(resource.uploadedAt).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </p>
                </div>
              )}
              {resource.fileUrl ? (
                <div className="space-y-3">
                  <Button 
                    onClick={() => {
                      try {
                        // Handle data URLs (base64) and regular URLs
                        if (resource.fileUrl && resource.fileUrl.startsWith('data:')) {
                          // For data URLs, create a blob and open it
                          const base64Data = resource.fileUrl.split(',')[1];
                          const mimeType = resource.fileUrl.split(',')[0].split(':')[1].split(';')[0];
                          
                          // Convert base64 to blob
                          const byteCharacters = atob(base64Data);
                          const byteNumbers = new Array(byteCharacters.length);
                          for (let i = 0; i < byteCharacters.length; i++) {
                            byteNumbers[i] = byteCharacters.charCodeAt(i);
                          }
                          const byteArray = new Uint8Array(byteNumbers);
                          const blob = new Blob([byteArray], { type: mimeType });
                          const blobUrl = URL.createObjectURL(blob);
                          
                          // Open in new window
                          const newWindow = window.open(blobUrl, '_blank', 'noopener,noreferrer');
                          if (!newWindow) {
                            // If popup blocked and download is allowed, create download link
                            if (allowDownload) {
                              const link = document.createElement('a');
                              link.href = blobUrl;
                              link.download = resource.name || 'document';
                              link.click();
                              URL.revokeObjectURL(blobUrl);
                              toast.info('Popup blocked. Document will download instead.');
                            } else {
                              URL.revokeObjectURL(blobUrl);
                              toast.error('Popup blocked and download is disabled.');
                            }
                          }
                        } else if (resource.fileUrl) {
                          // For regular URLs, open directly
                          window.open(resource.fileUrl, '_blank', 'noopener,noreferrer');
                        }
                      } catch (error) {
                        console.error('Error opening document:', error);
                        toast.error('Failed to open document. Please try downloading it.');
                      }
                    }}
                    className="w-full"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    View Document
                  </Button>
                  {allowDownload ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (resource.fileUrl) {
                          try {
                            if (resource.fileUrl.startsWith('data:')) {
                              const base64Data = resource.fileUrl.split(',')[1];
                              const mimeType = resource.fileUrl.split(',')[0].split(':')[1].split(';')[0];
                              const byteCharacters = atob(base64Data);
                              const byteNumbers = new Array(byteCharacters.length);
                              for (let i = 0; i < byteCharacters.length; i++) {
                                byteNumbers[i] = byteCharacters.charCodeAt(i);
                              }
                              const byteArray = new Uint8Array(byteNumbers);
                              const blob = new Blob([byteArray], { type: mimeType });
                              const blobUrl = URL.createObjectURL(blob);
                              const link = document.createElement('a');
                              link.href = blobUrl;
                              link.download = resource.name || 'document';
                              link.click();
                              URL.revokeObjectURL(blobUrl);
                              toast.success('Document downloaded!');
                            } else {
                              const link = document.createElement('a');
                              link.href = resource.fileUrl;
                              link.download = resource.name || 'document';
                              link.target = '_blank';
                              link.click();
                              toast.success('Document downloaded!');
                            }
                          } catch (error) {
                            console.error('Error downloading document:', error);
                            toast.error('Failed to download document.');
                          }
                        }
                      }}
                      className="w-full"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download Document
                    </Button>
                  ) : (
                    <div className="p-3 border border-blue-200 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-800 text-center">
                        <Lock className="h-4 w-4 inline mr-2" />
                        Download is disabled for this document
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 border border-yellow-200 bg-yellow-50 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    <AlertCircle className="h-4 w-4 inline mr-2" />
                    This document doesn't have a file attached yet.
                  </p>
                </div>
              )}
            </>
          )}

          {/* Project Specific */}
          {!isDocument && (
            <>
              {resource.status && (
                <div>
                  <Label className="text-sm font-semibold mb-2 block">Status</Label>
                  <p className="text-muted-foreground">{resource.status}</p>
                </div>
              )}
              {resource.clientName && (
                <div>
                  <Label className="text-sm font-semibold mb-2 block">Client</Label>
                  <p className="text-muted-foreground">{resource.clientName}</p>
                </div>
              )}
              {resource.budget > 0 && (
                <div>
                  <Label className="text-sm font-semibold mb-2 block">Budget</Label>
                  <p className="text-muted-foreground">${resource.budget.toFixed(2)}</p>
                </div>
              )}
            </>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t">
            {user ? (
              <Button onClick={() => router.push(`/${isDocument ? 'documents' : 'projects'}`)}>
                View All {isDocument ? 'Documents' : 'Projects'}
              </Button>
            ) : (
              <Button onClick={() => router.push('/sign-up')}>
                Sign Up to Access More
              </Button>
            )}
            <Button variant="outline" onClick={() => router.push('/')}>
              Go to Homepage
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

