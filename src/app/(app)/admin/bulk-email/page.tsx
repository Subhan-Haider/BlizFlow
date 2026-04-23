'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import bulkEmailService, { BulkEmailCampaign } from '@/services/bulkEmailService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Mail, Plus, Send, Trash2, Play, Pause, CheckCircle2, XCircle, Clock, Users, ArrowLeft, Loader2, Save } from 'lucide-react';

export default function BulkEmailPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState<BulkEmailCampaign[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [sending, setSending] = useState(false);

  // Form state
  const [campaignName, setCampaignName] = useState('');
  const [subject, setSubject] = useState('');
  const [htmlContent, setHtmlContent] = useState('');
  const [textContent, setTextContent] = useState('');
  const [recipientList, setRecipientList] = useState('');
  const [emailPurpose, setEmailPurpose] = useState('marketing');

  useEffect(() => {
    checkSuperAdmin();
  }, [user]);

  useEffect(() => {
    if (isSuperAdmin) {
      loadCampaigns();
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

  const loadCampaigns = async () => {
    setLoading(true);
    try {
      const allCampaigns = await bulkEmailService.getCampaigns();
      setCampaigns(allCampaigns.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() || 0;
        const bTime = b.createdAt?.toMillis?.() || 0;
        return bTime - aTime;
      }));
    } catch (error) {
      console.error('Error loading campaigns:', error);
      toast.error('Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCampaign = async () => {
    if (!campaignName || !subject || !htmlContent) {
      toast.error('Please fill in all required fields');
      return;
    }

    const recipients = recipientList
      .split('\n')
      .map(email => email.trim())
      .filter(email => email && email.includes('@'));

    if (recipients.length === 0) {
      toast.error('Please add at least one recipient email address');
      return;
    }

    setSending(true);
    try {
      const result = await bulkEmailService.createCampaign({
        name: campaignName,
        subject,
        html: htmlContent,
        text: textContent || htmlContent.replace(/<[^>]*>/g, ''),
        recipientList: recipients,
        status: 'draft',
        totalRecipients: recipients.length,
        createdBy: user?.uid || '',
        emailPurpose,
      });

      if (result.success) {
        toast.success('Campaign created successfully!');
        setIsDialogOpen(false);
        resetForm();
        loadCampaigns();
      } else {
        toast.error(result.error || 'Failed to create campaign');
      }
    } catch (error: any) {
      console.error('Error creating campaign:', error);
      toast.error('Failed to create campaign');
    } finally {
      setSending(false);
    }
  };

  const handleStartCampaign = async (campaignId: string) => {
    if (!confirm('Are you sure you want to start sending this campaign?')) {
      return;
    }

    setSending(true);
    try {
      const result = await bulkEmailService.startCampaign(campaignId);
      if (result.success) {
        toast.success('Campaign started! Emails are being sent.');
        loadCampaigns();
      } else {
        toast.error(result.error || 'Failed to start campaign');
      }
    } catch (error: any) {
      console.error('Error starting campaign:', error);
      toast.error('Failed to start campaign');
    } finally {
      setSending(false);
    }
  };

  const handleCancelCampaign = async (campaignId: string) => {
    if (!confirm('Are you sure you want to cancel this campaign?')) {
      return;
    }

    try {
      const result = await bulkEmailService.cancelCampaign(campaignId);
      if (result.success) {
        toast.success('Campaign cancelled');
        loadCampaigns();
      } else {
        toast.error(result.error || 'Failed to cancel campaign');
      }
    } catch (error: any) {
      console.error('Error cancelling campaign:', error);
      toast.error('Failed to cancel campaign');
    }
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    if (!confirm('Are you sure you want to delete this campaign? This action cannot be undone.')) {
      return;
    }

    try {
      const result = await bulkEmailService.deleteCampaign(campaignId);
      if (result.success) {
        toast.success('Campaign deleted');
        loadCampaigns();
      } else {
        toast.error(result.error || 'Failed to delete campaign');
      }
    } catch (error: any) {
      console.error('Error deleting campaign:', error);
      toast.error('Failed to delete campaign');
    }
  };

  const resetForm = () => {
    setCampaignName('');
    setSubject('');
    setHtmlContent('');
    setTextContent('');
    setRecipientList('');
    setEmailPurpose('marketing');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"><CheckCircle2 className="h-3 w-3 mr-1" />Completed</Badge>;
      case 'sending':
        return <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"><Loader2 className="h-3 w-3 mr-1 animate-spin" />Sending</Badge>;
      case 'scheduled':
        return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"><Clock className="h-3 w-3 mr-1" />Scheduled</Badge>;
      case 'draft':
        return <Badge className="bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200">Draft</Badge>;
      case 'paused':
        return <Badge className="bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"><Pause className="h-3 w-3 mr-1" />Paused</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"><XCircle className="h-3 w-3 mr-1" />Cancelled</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading...</div>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return null;
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <Button variant="ghost" onClick={() => router.push('/admin')} className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Admin Panel
        </Button>

        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Mail className="h-10 w-10 text-blue-600" />
            Bulk Email Campaigns
          </h1>
          <p className="text-gray-600 mt-2">Create and manage bulk email campaigns</p>
        </div>

        <div className="mb-6 flex justify-end">
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Campaign
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Bulk Email Campaign</DialogTitle>
                <DialogDescription>
                  Create a new email campaign to send to multiple recipients
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="campaignName">Campaign Name *</Label>
                  <Input
                    id="campaignName"
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder="e.g., Monthly Newsletter"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emailPurpose">Email Purpose</Label>
                  <Select value={emailPurpose} onValueChange={setEmailPurpose}>
                    <SelectTrigger id="emailPurpose">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="marketing">Marketing</SelectItem>
                      <SelectItem value="notification">Notification</SelectItem>
                      <SelectItem value="transactional">Transactional</SelectItem>
                      <SelectItem value="newsletter">Newsletter</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subject">Subject *</Label>
                  <Input
                    id="subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Email subject line"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="htmlContent">HTML Content *</Label>
                  <Textarea
                    id="htmlContent"
                    value={htmlContent}
                    onChange={(e) => setHtmlContent(e.target.value)}
                    placeholder="<html>Email content here...</html>"
                    rows={10}
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-gray-500">
                    You can use variables like {'{{email}}'} for recipient email, {'{{name}}'} for recipient name, etc.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="textContent">Plain Text Content (Optional)</Label>
                  <Textarea
                    id="textContent"
                    value={textContent}
                    onChange={(e) => setTextContent(e.target.value)}
                    placeholder="Plain text version of the email"
                    rows={6}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="recipientList">Recipient Email Addresses *</Label>
                  <Textarea
                    id="recipientList"
                    value={recipientList}
                    onChange={(e) => setRecipientList(e.target.value)}
                    placeholder="Enter email addresses, one per line:&#10;user1@example.com&#10;user2@example.com&#10;user3@example.com"
                    rows={8}
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-gray-500">
                    Enter one email address per line. Current count: {recipientList.split('\n').filter(e => e.trim() && e.includes('@')).length}
                  </p>
                </div>

                <Button onClick={handleCreateCampaign} disabled={sending} className="w-full">
                  {sending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Create Campaign
                    </>
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {campaigns.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Mail className="h-16 w-16 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600">No campaigns yet. Create your first campaign to get started.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {campaigns.map((campaign) => (
              <Card key={campaign.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <CardTitle className="flex items-center gap-2">
                        {campaign.name}
                        {getStatusBadge(campaign.status)}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {campaign.subject}
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      {campaign.status === 'draft' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => campaign.id && handleStartCampaign(campaign.id)}
                          disabled={sending}
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Start
                        </Button>
                      )}
                      {(campaign.status === 'sending' || campaign.status === 'scheduled') && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => campaign.id && handleCancelCampaign(campaign.id)}
                        >
                          <Pause className="h-4 w-4 mr-2" />
                          Cancel
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => campaign.id && handleDeleteCampaign(campaign.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Recipients</p>
                      <p className="text-lg font-semibold flex items-center gap-1">
                        <Users className="h-4 w-4" />
                        {campaign.totalRecipients}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Sent</p>
                      <p className="text-lg font-semibold text-green-600">
                        {campaign.sentCount || 0}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Failed</p>
                      <p className="text-lg font-semibold text-red-600">
                        {campaign.failedCount || 0}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Created</p>
                      <p className="text-sm">
                        {campaign.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}
                      </p>
                    </div>
                  </div>
                  {campaign.status === 'sending' && (
                    <div className="mt-4">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all"
                          style={{
                            width: `${campaign.totalRecipients > 0 ? ((campaign.sentCount || 0) / campaign.totalRecipients) * 100 : 0}%`
                          }}
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Progress: {campaign.sentCount || 0} / {campaign.totalRecipients}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

