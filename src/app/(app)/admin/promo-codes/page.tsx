'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Edit, Trash2, Copy, Gift, Users, Calendar, DollarSign, Tag, Mail, Send } from 'lucide-react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, where } from 'firebase/firestore';
import { db } from '@/firebase';

interface PromoCode {
  id?: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minPurchase?: number;
  maxDiscount?: number;
  validFrom: string;
  validUntil: string;
  usageLimit?: number;
  usedCount: number;
  isActive: boolean;
  applicableTo: 'all' | 'subscription' | 'invoice' | 'product';
  customerIds?: string[]; // Specific customers who can use this
  createdAt: string;
  createdBy: string;
}

export default function PromoCodesPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCode, setEditingCode] = useState<PromoCode | null>(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [selectedCode, setSelectedCode] = useState<PromoCode | null>(null);
  const [emailRecipients, setEmailRecipients] = useState<string>('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [formData, setFormData] = useState<Partial<PromoCode>>({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: 0,
    minPurchase: 0,
    maxDiscount: 0,
    validFrom: new Date().toISOString().split('T')[0],
    validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    usageLimit: 0,
    usedCount: 0,
    isActive: true,
    applicableTo: 'all',
    customerIds: [],
  });

  useEffect(() => {
    checkSuperAdmin();
  }, [user]);

  useEffect(() => {
    if (isSuperAdmin) {
      loadPromoCodes();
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

  const loadPromoCodes = async () => {
    setLoading(true);
    try {
      const promoCodesRef = collection(db, 'promoCodes');
      const snapshot = await getDocs(promoCodesRef);
      const codes: PromoCode[] = [];

      snapshot.forEach((doc) => {
        codes.push({
          id: doc.id,
          ...doc.data(),
        } as PromoCode);
      });

      setPromoCodes(codes.sort((a, b) => 
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      ));
    } catch (error: any) {
      toast.error(error.message || 'Failed to load promo codes');
    } finally {
      setLoading(false);
    }
  };

  const generateCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData({ ...formData, code });
  };

  const handleCreate = async () => {
    if (!formData.code || !formData.description || !formData.discountValue) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!user) return;

    setLoading(true);
    try {
      const promoCodeData: Omit<PromoCode, 'id'> = {
        code: formData.code.toUpperCase(),
        description: formData.description,
        discountType: formData.discountType || 'percentage',
        discountValue: formData.discountValue,
        minPurchase: formData.minPurchase || 0,
        maxDiscount: formData.maxDiscount || 0,
        validFrom: formData.validFrom || new Date().toISOString(),
        validUntil: formData.validUntil || new Date().toISOString(),
        usageLimit: formData.usageLimit || 0,
        usedCount: 0,
        isActive: formData.isActive ?? true,
        applicableTo: formData.applicableTo || 'all',
        customerIds: formData.customerIds || [],
        createdAt: new Date().toISOString(),
        createdBy: user.uid,
      };

      await addDoc(collection(db, 'promoCodes'), promoCodeData);
      toast.success('Promo code created successfully!');
      setShowCreateModal(false);
      resetForm();
      loadPromoCodes();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create promo code');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingCode?.id) return;
    if (!formData.code || !formData.description || !formData.discountValue) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      await updateDoc(doc(db, 'promoCodes', editingCode.id), {
        code: formData.code.toUpperCase(),
        description: formData.description,
        discountType: formData.discountType,
        discountValue: formData.discountValue,
        minPurchase: formData.minPurchase || 0,
        maxDiscount: formData.maxDiscount || 0,
        validFrom: formData.validFrom,
        validUntil: formData.validUntil,
        usageLimit: formData.usageLimit || 0,
        isActive: formData.isActive,
        applicableTo: formData.applicableTo,
        customerIds: formData.customerIds || [],
        updatedAt: new Date().toISOString(),
      });

      toast.success('Promo code updated successfully!');
      setEditingCode(null);
      resetForm();
      loadPromoCodes();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update promo code');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (codeId: string) => {
    if (!confirm('Are you sure you want to delete this promo code?')) {
      return;
    }

    setLoading(true);
    try {
      await deleteDoc(doc(db, 'promoCodes', codeId));
      toast.success('Promo code deleted successfully!');
      loadPromoCodes();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete promo code');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (code: PromoCode) => {
    setEditingCode(code);
    setFormData({
      code: code.code,
      description: code.description,
      discountType: code.discountType,
      discountValue: code.discountValue,
      minPurchase: code.minPurchase,
      maxDiscount: code.maxDiscount,
      validFrom: code.validFrom.split('T')[0],
      validUntil: code.validUntil.split('T')[0],
      usageLimit: code.usageLimit,
      isActive: code.isActive,
      applicableTo: code.applicableTo,
      customerIds: code.customerIds || [],
    });
    setShowCreateModal(true);
  };

  const resetForm = () => {
    setFormData({
      code: '',
      description: '',
      discountType: 'percentage',
      discountValue: 0,
      minPurchase: 0,
      maxDiscount: 0,
      validFrom: new Date().toISOString().split('T')[0],
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      usageLimit: 0,
      usedCount: 0,
      isActive: true,
      applicableTo: 'all',
      customerIds: [],
    });
    setEditingCode(null);
  };

  const copyCode = async (code: string) => {
    try {
      // Check if clipboard API is available
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        toast.success('Promo code copied to clipboard!');
      } else {
        // Fallback for browsers that don't support Clipboard API
        const textArea = document.createElement('textarea');
        textArea.value = code;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
          const successful = document.execCommand('copy');
          if (successful) {
            toast.success('Promo code copied to clipboard!');
          } else {
            toast.error('Failed to copy promo code. Please copy manually.');
          }
        } catch (err) {
          toast.error('Failed to copy promo code. Please copy manually.');
        } finally {
          document.body.removeChild(textArea);
        }
      }
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      toast.error('Failed to copy promo code. Please copy manually.');
    }
  };

  const handleSendPromoCodeEmail = async () => {
    if (!selectedCode || !emailRecipients.trim()) {
      toast.error('Please enter email recipients');
      return;
    }

    if (!user?.email) {
      toast.error('You must be logged in to send emails');
      return;
    }

    setSendingEmail(true);
    try {
      const recipients = emailRecipients.split(',').map(e => e.trim()).filter(Boolean);
      
      // Generate promo code email HTML
      const discountText = selectedCode.discountType === 'percentage' 
        ? `${selectedCode.discountValue}% OFF`
        : `$${selectedCode.discountValue} OFF`;
      
      const emailHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; }
    .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 50px 20px; text-align: center; }
    .content { padding: 40px 30px; }
    .discount-box { background: #fff3cd; border: 2px solid #ffc107; padding: 30px; border-radius: 10px; margin: 30px 0; text-align: center; }
    .code-box { background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0; text-align: center; border: 2px dashed #667eea; }
    .code { font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 3px; }
    .button { display: inline-block; padding: 14px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
    .footer { background: #f5f5f5; padding: 20px; text-align: center; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 Special Offer Just For You!</h1>
    </div>
    <div class="content">
      <p>Hello,</p>
      <p>We're excited to offer you an exclusive promotional code!</p>
      <div class="discount-box">
        <p style="font-size: 48px; font-weight: bold; margin: 0; color: #f5576c;">${discountText}</p>
        <p style="margin-top: 10px; font-size: 18px;">${selectedCode.description}</p>
      </div>
      <div class="code-box">
        <p style="margin: 0 0 10px 0; font-weight: bold;">Your Promo Code:</p>
        <div class="code">${selectedCode.code}</div>
      </div>
      <p><strong>Valid Until:</strong> ${new Date(selectedCode.validUntil).toLocaleDateString()}</p>
      ${selectedCode.minPurchase ? `<p><strong>Minimum Purchase:</strong> $${selectedCode.minPurchase}</p>` : ''}
      <a href="${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}/subscription" class="button">Use Promo Code</a>
      <p>Thank you for being a valued customer!</p>
      <p>Best regards,<br>The BlizFlow Team</p>
    </div>
    <div class="footer">
      <p>© 2024 BlizFlow. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;

      const emailText = `Special Offer Just For You!

Hello,

We're excited to offer you an exclusive promotional code!

${discountText}
${selectedCode.description}

Your Promo Code: ${selectedCode.code}

Valid Until: ${new Date(selectedCode.validUntil).toLocaleDateString()}
${selectedCode.minPurchase ? `Minimum Purchase: $${selectedCode.minPurchase}` : ''}

Use your promo code at: ${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}/subscription

Thank you for being a valued customer!

Best regards,
The BlizFlow Team`;

      // Send emails via bulk email API
      const response = await fetch('/api/emails/bulk-send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipients,
          subject: `🎉 Exclusive Promo Code: ${selectedCode.code} - ${discountText}`,
          html: emailHTML,
          text: emailText,
          emailPurpose: 'promoCodes',
          from: user.email, // Add from email
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        if (result.failed > 0) {
          toast.warning(`Promo code sent to ${result.sent} recipient(s), but ${result.failed} failed. ${result.errors ? result.errors.slice(0, 3).join(', ') : ''}`);
        } else {
          toast.success(`Promo code sent to ${result.sent} recipient(s)!`);
        }
        setShowEmailModal(false);
        setEmailRecipients('');
        setSelectedCode(null);
      } else {
        // Show detailed error message
        const errorMsg = result.error || result.message || 'Failed to send promo code emails';
        toast.error(errorMsg);
        console.error('Promo code email error:', result);
      }
    } catch (error: any) {
      console.error('Error sending promo code email:', error);
      toast.error(error.message || 'Failed to send promo code emails');
    } finally {
      setSendingEmail(false);
    }
  };

  const isExpired = (validUntil: string) => {
    return new Date(validUntil) < new Date();
  };

  const isActive = (code: PromoCode) => {
    if (!code.isActive) return false;
    if (isExpired(code.validUntil)) return false;
    if (code.usageLimit && code.usedCount >= code.usageLimit) return false;
    return true;
  };

  if (loading && !promoCodes.length) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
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

        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Gift className="h-8 w-8" />
              Promo Codes Management
            </h1>
            <p className="text-gray-600 mt-2">Create and manage promotional codes for customers</p>
          </div>
          <Button onClick={() => {
            resetForm();
            setShowCreateModal(true);
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Create Promo Code
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Codes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{promoCodes.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Active Codes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {promoCodes.filter(c => isActive(c)).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Uses</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">
                {promoCodes.reduce((sum, c) => sum + (c.usedCount || 0), 0)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Expired Codes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">
                {promoCodes.filter(c => isExpired(c.validUntil)).length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Promo Codes List */}
        <Card>
          <CardHeader>
            <CardTitle>All Promo Codes</CardTitle>
            <CardDescription>Manage all promotional codes</CardDescription>
          </CardHeader>
          <CardContent>
            {promoCodes.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No promo codes found. Create your first one!</p>
            ) : (
              <div className="space-y-4">
                {promoCodes.map((code) => (
                  <div
                    key={code.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="flex items-center gap-2">
                          <Tag className="h-5 w-5 text-blue-600" />
                          <span className="font-bold text-lg">{code.code}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyCode(code.code)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          isActive(code)
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {isActive(code) ? 'Active' : 'Inactive'}
                        </span>
                        {isExpired(code.validUntil) && (
                          <span className="px-2 py-1 rounded text-xs font-semibold bg-red-100 text-red-800">
                            Expired
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{code.description}</p>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-4 w-4" />
                          {code.discountType === 'percentage' 
                            ? `${code.discountValue}% off`
                            : `$${code.discountValue} off`
                          }
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-4 w-4" />
                          {code.usedCount || 0} / {code.usageLimit || '∞'} uses
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          Until {new Date(code.validUntil).toLocaleDateString()}
                        </span>
                        <span className="text-xs">
                          {code.applicableTo === 'all' ? 'All Products' : 
                           code.applicableTo === 'subscription' ? 'Subscriptions Only' :
                           code.applicableTo === 'invoice' ? 'Invoices Only' : 'Products Only'}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedCode(code);
                          setShowEmailModal(true);
                        }}
                        className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-300"
                      >
                        <Mail className="h-4 w-4 mr-2" />
                        Send Email
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(code)}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => code.id && handleDelete(code.id)}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Send Email Modal */}
        {showEmailModal && selectedCode && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Send Promo Code Email
                </CardTitle>
                <CardDescription>
                  Send promo code <strong>{selectedCode.code}</strong> to recipients
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Email Recipients *</Label>
                  <Textarea
                    value={emailRecipients}
                    onChange={(e) => setEmailRecipients(e.target.value)}
                    placeholder="user1@example.com, user2@example.com"
                    rows={4}
                    className="mt-2"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Enter email addresses separated by commas
                  </p>
                </div>
                <div className="bg-blue-50 p-3 rounded-lg">
                  <p className="text-sm font-semibold mb-1">Promo Code Details:</p>
                  <p className="text-sm"><strong>Code:</strong> {selectedCode.code}</p>
                  <p className="text-sm"><strong>Discount:</strong> {
                    selectedCode.discountType === 'percentage' 
                      ? `${selectedCode.discountValue}% OFF`
                      : `$${selectedCode.discountValue} OFF`
                  }</p>
                  <p className="text-sm"><strong>Valid Until:</strong> {new Date(selectedCode.validUntil).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setShowEmailModal(false);
                      setEmailRecipients('');
                      setSelectedCode(null);
                    }}
                    disabled={sendingEmail}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="flex-1 bg-blue-600 hover:bg-blue-700"
                    onClick={handleSendPromoCodeEmail}
                    disabled={sendingEmail || !emailRecipients.trim()}
                  >
                    {sendingEmail ? (
                      <>
                        <Send className="h-4 w-4 mr-2 animate-pulse" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Send Email
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Create/Edit Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <CardHeader>
                <CardTitle>{editingCode ? 'Edit Promo Code' : 'Create New Promo Code'}</CardTitle>
                <CardDescription>
                  {editingCode ? 'Update promo code details' : 'Create a new promotional code for customers'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Promo Code *</Label>
                    <div className="flex gap-2">
                      <Input
                        value={formData.code}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                        placeholder="SAVE20"
                        required
                      />
                      <Button type="button" variant="outline" onClick={generateCode}>
                        Generate
                      </Button>
                    </div>
                  </div>
                  <div>
                    <Label>Status</Label>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-sm">Active</span>
                      <Switch
                        checked={formData.isActive ?? true}
                        onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <Label>Description *</Label>
                  <Input
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="20% off on all subscriptions"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Discount Type *</Label>
                    <select
                      value={formData.discountType}
                      onChange={(e) => setFormData({ ...formData, discountType: e.target.value as 'percentage' | 'fixed' })}
                      className="w-full px-3 py-2 border rounded-md"
                      title="Select discount type"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount ($)</option>
                    </select>
                  </div>
                  <div>
                    <Label>Discount Value *</Label>
                    <Input
                      type="number"
                      value={formData.discountValue}
                      onChange={(e) => setFormData({ ...formData, discountValue: parseFloat(e.target.value) || 0 })}
                      placeholder="20"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Minimum Purchase ($)</Label>
                    <Input
                      type="number"
                      value={formData.minPurchase || 0}
                      onChange={(e) => setFormData({ ...formData, minPurchase: parseFloat(e.target.value) || 0 })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label>Max Discount ($) - For % only</Label>
                    <Input
                      type="number"
                      value={formData.maxDiscount || 0}
                      onChange={(e) => setFormData({ ...formData, maxDiscount: parseFloat(e.target.value) || 0 })}
                      placeholder="0 = no limit"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Valid From *</Label>
                    <Input
                      type="date"
                      value={formData.validFrom}
                      onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label>Valid Until *</Label>
                    <Input
                      type="date"
                      value={formData.validUntil}
                      onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Usage Limit</Label>
                    <Input
                      type="number"
                      value={formData.usageLimit || 0}
                      onChange={(e) => setFormData({ ...formData, usageLimit: parseInt(e.target.value) || 0 })}
                      placeholder="0 = unlimited"
                    />
                  </div>
                  <div>
                    <Label>Applicable To</Label>
                    <select
                      value={formData.applicableTo}
                      onChange={(e) => setFormData({ ...formData, applicableTo: e.target.value as any })}
                      className="w-full px-3 py-2 border rounded-md"
                      title="Select where promo code applies"
                    >
                      <option value="all">All</option>
                      <option value="subscription">Subscriptions Only</option>
                      <option value="invoice">Invoices Only</option>
                      <option value="product">Products Only</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setShowCreateModal(false);
                      resetForm();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={editingCode ? handleUpdate : handleCreate}
                    disabled={loading}
                  >
                    {loading ? 'Saving...' : editingCode ? 'Update' : 'Create'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

