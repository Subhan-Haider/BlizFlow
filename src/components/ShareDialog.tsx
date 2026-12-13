'use client';

import { emailStyles, renderPremiumEmail } from '@/lib/utils/premium-email';
import { emailRequest } from '@/lib/email-request';
import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Share2, Copy, Check, X, UserPlus, Lock, Calendar, Eye, Edit, Download, Shield } from 'lucide-react';
import { toast } from 'sonner';
import sharingService, { SharePermission, ShareType } from '@/services/sharingService';

interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resourceType: ShareType;
  resourceId: string;
  resourceName: string;
  currentSharing?: any;
  onSharingUpdated?: () => void;
}

export function ShareDialog({
  open,
  onOpenChange,
  resourceType,
  resourceId,
  resourceName,
  currentSharing,
  onSharingUpdated,
}: ShareDialogProps) {
  const { user } = useUser();
  const [enabled, setEnabled] = useState(currentSharing?.enabled || false);
  const [permission, setPermission] = useState<SharePermission>(currentSharing?.permission || 'view');
  const [shareableLink, setShareableLink] = useState(currentSharing?.shareableLink || '');
  const [passwordProtected, setPasswordProtected] = useState(currentSharing?.passwordProtected || false);
  const [password, setPassword] = useState('');
  const [expiresInDays, setExpiresInDays] = useState<number | ''>('');
  const [allowDownload, setAllowDownload] = useState(currentSharing?.allowDownload !== undefined ? currentSharing.allowDownload : true);
  const [maxViews, setMaxViews] = useState<number | ''>(currentSharing?.maxViews || '');
  const [blockScreenshots, setBlockScreenshots] = useState(currentSharing?.blockScreenshots !== undefined ? currentSharing.blockScreenshots : true);
  const [sharedUsers, setSharedUsers] = useState(currentSharing?.sharedWith || []);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (currentSharing) {
      setEnabled(currentSharing.enabled || false);
      setPermission(currentSharing.permission || 'view');
      setShareableLink(currentSharing.shareableLink || '');
      setPasswordProtected(currentSharing.passwordProtected || false);
      setPassword(currentSharing.password || ''); // Load existing password
      setAllowDownload(currentSharing.allowDownload !== undefined ? currentSharing.allowDownload : true);
      setMaxViews(currentSharing.maxViews || '');
      setBlockScreenshots(currentSharing.blockScreenshots !== undefined ? currentSharing.blockScreenshots : true);
      setSharedUsers(currentSharing.sharedWith || []);
    }
  }, [currentSharing, open]);

  const handleEnableSharing = async () => {
    if (!user) {
      toast.error('You must be logged in to share');
      return;
    }

    setIsLoading(true);
    try {
      const shareLink = await sharingService.enableSharing(
        user.uid,
        resourceType,
        resourceId,
        permission,
        {
          expiresInDays: expiresInDays ? Number(expiresInDays) : undefined,
          passwordProtected,
          password: passwordProtected ? (password || undefined) : undefined, // Only include password if passwordProtected is true
          allowDownload,
          maxViews: maxViews ? Number(maxViews) : undefined,
          blockScreenshots,
        }
      );

      setShareableLink(sharingService.getShareUrl(shareLink.token));
      setEnabled(true);
      toast.success('Sharing enabled!');
      onSharingUpdated?.();
    } catch (error: any) {
      console.error('Error enabling sharing:', error);
      toast.error(error.message || 'Failed to enable sharing');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisableSharing = async () => {
    if (!user) {
      return;
    }

    setIsLoading(true);
    try {
      await sharingService.disableSharing(user.uid, resourceType, resourceId);
      setEnabled(false);
      setShareableLink('');
      toast.success('Sharing disabled');
      onSharingUpdated?.();
    } catch (error: any) {
      console.error('Error disabling sharing:', error);
      toast.error(error.message || 'Failed to disable sharing');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareableLink) return;

    try {
      // Try modern clipboard API first
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareableLink);
        setCopied(true);
        toast.success('Link copied to clipboard!');
        setTimeout(() => setCopied(false), 2000);
      } else {
        // Fallback for older browsers or non-secure contexts
        const textArea = document.createElement('textarea');
        textArea.value = shareableLink;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
          document.execCommand('copy');
          setCopied(true);
          toast.success('Link copied to clipboard!');
          setTimeout(() => setCopied(false), 2000);
        } catch (err) {
          toast.error('Failed to copy link. Please copy manually.');
        }
        document.body.removeChild(textArea);
      }
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      toast.error('Failed to copy link. Please copy manually.');
    }
  };

  const handleAddUser = async () => {
    if (!user || !newUserEmail.trim()) {
      toast.error('Please enter an email address');
      return;
    }

    setIsLoading(true);
    try {
      // Share with the user
      await sharingService.shareWithUsers(
        user.uid,
        resourceType,
        resourceId,
        [{ userId: '', email: newUserEmail, name: newUserEmail }],
        permission
      );

      const newSharedUser = {
        userId: '',
        email: newUserEmail,
        permission,
        sharedAt: new Date().toISOString(),
        sharedBy: user.uid,
      };

      setSharedUsers([...sharedUsers, newSharedUser]);

      // Send email notification with share link
      try {
        // Ensure sharing is enabled and get the share link
        let shareLink = shareableLink || currentSharing?.shareableLink || '';

        // If no share link exists, enable sharing first
        if (!shareLink && !enabled) {
          const newShareLink = await sharingService.enableSharing(
            user.uid,
            resourceType,
            resourceId,
            permission,
            {
              expiresInDays: expiresInDays ? Number(expiresInDays) : undefined,
              passwordProtected,
              password: passwordProtected ? password : undefined,
            }
          );
          shareLink = sharingService.getShareUrl(newShareLink.token);
          setShareableLink(shareLink);
          setEnabled(true);
        }

        if (shareLink) {
          const emailSubject = `${user.displayName || user.email || 'Someone'} shared a ${resourceType} with you`;
          const emailHtml = renderPremiumEmail(`
              <div class="container" style="${emailStyles.container}">
                <div class="header" style="${emailStyles.header}">
                  <h1 style="${emailStyles.heading}">${resourceType === 'document' ? 'Document' : 'Project'} Shared With You</h1>
                </div>
                <div class="content" style="${emailStyles.content}">
                  <p>Hello,</p>
                  <p><strong>${user.displayName || user.email || 'Someone'}</strong> has shared a <strong>${resourceType}</strong> with you:</p>
                  <p><strong>${resourceName}</strong></p>
                  <p>Permission: <strong>${permission === 'edit' ? 'Can Edit' : 'View Only'}</strong></p>
                  <p>Click the button below to access it:</p>
                  <a href="${shareLink}" class="button" style="${emailStyles.button}">View ${resourceType === 'document' ? 'Document' : 'Project'}</a>
                  <p>Or copy and paste this link into your browser:</p>
                  <div class="link-box" style="${emailStyles.panel}">
                    <code>${shareLink}</code>
                  </div>
                  ${passwordProtected && password ? `<p><strong>Password:</strong> <code>${password}</code></p>` : ''}
                  <p>If you didn't expect this ${resourceType}, you can safely ignore this email.</p>
                </div>
                <div class="footer" style="${emailStyles.footer}">
                  <p>This is an automated email from BlizFlow.</p>
                </div>
              </div>
            `, `<style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #047857 0%, #115e59 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                .button { display: inline-block; padding: 12px 30px; background: #047857; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
                .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
                .link-box { background: #e0f2f7; border: 1px solid #b3e5fc; padding: 15px; border-radius: 8px; margin-top: 20px; word-break: break-all; }
              </style>`);

          const emailText = `${user.displayName || user.email || 'Someone'} has shared a ${resourceType} with you: ${resourceName}

Permission: ${permission === 'edit' ? 'Can Edit' : 'View Only'}

Access link: ${shareLink}
${passwordProtected && password ? `Password: ${password}` : ''}

If you didn't expect this ${resourceType}, you can safely ignore this email.`;

          // Send email via API
          const response = await emailRequest('/api/send-invoice-email', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: user.email || 'noreply@blizflow.online',
              to: newUserEmail,
              subject: emailSubject,
              html: emailHtml,
              text: emailText,
            }),
          });

          if (response.ok) {
            toast.success(`User added and email sent to ${newUserEmail}!`);
          } else {
            // Email failed but sharing succeeded
            toast.success(`User added to shared access. Email could not be sent.`);
          }
        } else {
          toast.success('User added to shared access');
        }
      } catch (emailError) {
        console.error('Error sending share email:', emailError);
        // Sharing succeeded, email failed - still show success
        toast.success('User added to shared access. Email notification failed.');
      }

      setNewUserEmail('');
      onSharingUpdated?.();
    } catch (error: any) {
      console.error('Error adding user:', error);
      toast.error(error.message || 'Failed to add user');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveUser = async (userId: string) => {
    if (!user) return;

    setIsLoading(true);
    try {
      await sharingService.removeSharedUser(user.uid, resourceType, resourceId, userId);
      setSharedUsers(sharedUsers.filter((u: any) => u.userId !== userId));
      toast.success('User removed from shared access');
      onSharingUpdated?.();
    } catch (error: any) {
      console.error('Error removing user:', error);
      toast.error(error.message || 'Failed to remove user');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdatePermission = async (newPermission: SharePermission) => {
    if (!user) return;

    setIsLoading(true);
    try {
      await sharingService.updateSharePermission(user.uid, resourceType, resourceId, newPermission);
      setPermission(newPermission);
      toast.success('Permission updated');
      onSharingUpdated?.();
    } catch (error: any) {
      console.error('Error updating permission:', error);
      toast.error(error.message || 'Failed to update permission');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Share {resourceType === 'document' ? 'Document' : 'Project'}
          </DialogTitle>
          <DialogDescription>
            Share "{resourceName}" with others or create a shareable link
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Enable/Disable Sharing */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <Share2 className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label className="text-base font-semibold">Enable Sharing</Label>
                <p className="text-sm text-muted-foreground">
                  Allow others to access this {resourceType}
                </p>
              </div>
            </div>
            <Switch checked={enabled} onCheckedChange={(checked) => {
              setEnabled(checked);
              if (checked) {
                handleEnableSharing();
              } else {
                handleDisableSharing();
              }
            }} disabled={isLoading} />
          </div>

          {enabled && (
            <>
              {/* Permission Level */}
              <div className="space-y-3">
                <Label>Permission Level</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleUpdatePermission('view')}
                    className={`p-4 border rounded-lg text-left transition-all ${permission === 'view'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                      }`}
                    disabled={isLoading}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Eye className="h-4 w-4" />
                      <span className="font-semibold">View Only</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Users can view but not edit
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdatePermission('edit')}
                    className={`p-4 border rounded-lg text-left transition-all ${permission === 'edit'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                      }`}
                    disabled={isLoading}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Edit className="h-4 w-4" />
                      <span className="font-semibold">Can Edit</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Users can view and edit
                    </p>
                  </button>
                </div>
              </div>

              {/* Shareable Link */}
              {shareableLink && (
                <div className="space-y-3">
                  <Label>Shareable Link</Label>
                  <div className="flex gap-2">
                    <Input
                      value={shareableLink}
                      readOnly
                      className="flex-1 font-mono text-sm"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleCopyLink}
                      title="Copy link"
                    >
                      {copied ? (
                        <Check className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Anyone with this link can access the {resourceType}
                  </p>
                </div>
              )}

              {/* Security Options */}
              <div className="space-y-4 p-4 border rounded-lg">
                <Label className="text-base font-semibold">Security Options</Label>

                {/* Password Protection */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <Label>Password Protection</Label>
                      <p className="text-xs text-muted-foreground">
                        Require password to access
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={passwordProtected}
                    onCheckedChange={async (checked) => {
                      setPasswordProtected(checked);
                      // If sharing is already enabled, save the change immediately
                      if (enabled && user) {
                        setIsLoading(true);
                        try {
                          await sharingService.updateSharingSettings(
                            user.uid,
                            resourceType,
                            resourceId,
                            {
                              passwordProtected: checked,
                              password: checked && password ? password : undefined,
                            }
                          );
                          toast.success(checked ? 'Password protection enabled' : 'Password protection disabled');
                          onSharingUpdated?.();
                        } catch (error: any) {
                          console.error('Error updating password protection:', error);
                          toast.error(error.message || 'Failed to update password protection');
                          // Revert the toggle on error
                          setPasswordProtected(!checked);
                        } finally {
                          setIsLoading(false);
                        }
                      }
                    }}
                    disabled={isLoading || !enabled}
                  />
                </div>

                {passwordProtected && (
                  <div className="space-y-2 pl-6">
                    <Label htmlFor="share-password">Password</Label>
                    <Input
                      id="share-password"
                      type="password"
                      value={password}
                      onChange={async (e) => {
                        const newPassword = e.target.value;
                        setPassword(newPassword);
                        // Auto-save password if sharing is enabled and password protection is on
                        if (enabled && user && newPassword.length >= 4) {
                          try {
                            await sharingService.updateSharingSettings(
                              user.uid,
                              resourceType,
                              resourceId,
                              {
                                passwordProtected: true,
                                password: newPassword,
                              }
                            );
                          } catch (error) {
                            console.error('Error updating password:', error);
                          }
                        }
                      }}
                      placeholder="Enter password (min 4 characters)"
                      disabled={isLoading || !enabled}
                    />
                    <p className="text-xs text-muted-foreground">
                      Password will be saved automatically when you enter at least 4 characters
                    </p>
                  </div>
                )}

                {/* Expiration */}
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1">
                    <Label htmlFor="expires-in">Link Expires In (days)</Label>
                    <Input
                      id="expires-in"
                      type="number"
                      value={expiresInDays}
                      onChange={(e) => setExpiresInDays(e.target.value ? Number(e.target.value) : '')}
                      placeholder="Never expires"
                      min="1"
                    />
                  </div>
                </div>

                {/* Allow Download */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Download className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <Label>Allow Download</Label>
                      <p className="text-xs text-muted-foreground">
                        Allow users to download the {resourceType}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={allowDownload}
                    onCheckedChange={setAllowDownload}
                    disabled={isLoading}
                  />
                </div>
              </div>

              {/* Share with Specific Users */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Share with Users</Label>
                <div className="flex gap-2">
                  <Input
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="Enter email address"
                    type="email"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleAddUser();
                      }
                    }}
                  />
                  <Button onClick={handleAddUser} disabled={isLoading || !newUserEmail.trim()}>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Add
                  </Button>
                </div>

                {/* Shared Users List */}
                {sharedUsers.length > 0 && (
                  <div className="space-y-2 mt-4">
                    {sharedUsers.map((sharedUser: any, index: number) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                            <span className="text-sm font-semibold text-blue-600">
                              {sharedUser.email.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium">{sharedUser.email}</p>
                            <p className="text-xs text-muted-foreground">
                              {sharedUser.permission === 'edit' ? 'Can edit' : 'View only'}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveUser(sharedUser.userId)}
                          disabled={isLoading}
                        >
                          <X className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Export default for dynamic imports
export default ShareDialog;

