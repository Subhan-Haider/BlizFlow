'use client';

import { PRODUCTION_ORIGIN } from '@/config/domain';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { FileText, Save, Image, Globe, Mail, Upload, Loader2 } from 'lucide-react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import lootopsStorageService from '@/services/lootopsStorageService';

export function ContentTab({ user }: { user: any }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);

  const [content, setContent] = useState({
    // App Branding
    appName: 'BlizFlow',
    appTagline: 'Business Management Made Simple',
    appLogo: '',
    appFavicon: '',
    primaryColor: '#3b82f6',
    secondaryColor: '#14b8a6',

    // Homepage Content
    homepageTitle: 'Welcome to BlizFlow',
    homepageDescription: 'Manage your business efficiently with our all-in-one platform',
    homepageHeroImage: '',

    // Email Templates
    emailFromName: 'BlizFlow',
    emailFromAddress: 'info@blizflow.online',
    emailFooter: '© 2025 BlizFlow. All rights reserved.',

    // Terms & Policies
    termsOfService: `Terms of Service
Last Updated: July 2025

1. ACCEPTANCE OF TERMS
By accessing or using BlizFlow ("the Service"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Service.

2. DESCRIPTION OF SERVICE
BlizFlow is a business management platform providing tools for e-commerce, point-of-sale (POS), inventory management, staff management, and supply chain automation. The Service is provided on a subscription basis with various plan tiers.

3. USER ACCOUNTS
- You must provide accurate and complete information when creating an account.
- You are responsible for maintaining the confidentiality of your login credentials.
- You are responsible for all activities that occur under your account.
- You must be at least 18 years of age to use this Service.
- BlizFlow reserves the right to terminate accounts that violate these terms.

4. SUBSCRIPTION & PAYMENTS
- Subscriptions are billed in advance on a monthly or annual basis.
- All fees are non-refundable except as expressly stated in our Refund Policy.
- BlizFlow reserves the right to change pricing with 30 days' notice.
- Failure to pay may result in suspension or termination of your account.

5. ACCEPTABLE USE
You agree not to use the Service to:
- Violate any applicable laws or regulations.
- Transmit harmful, offensive, or fraudulent content.
- Attempt to gain unauthorized access to any part of the Service.
- Interfere with or disrupt the Service's infrastructure.
- Resell or sublicense the Service without written permission.

6. INTELLECTUAL PROPERTY
All content, features, and functionality of BlizFlow are owned by BlizFlow and are protected by copyright, trademark, and other intellectual property laws.

7. DATA & PRIVACY
Your use of the Service is also governed by our Privacy Policy. By using the Service, you consent to the collection and use of data as described therein.

8. LIMITATION OF LIABILITY
BlizFlow shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the Service.

9. TERMINATION
BlizFlow may terminate or suspend your account at any time for violation of these Terms. Upon termination, your right to use the Service will cease immediately.

10. GOVERNING LAW
These Terms shall be governed by the laws of the jurisdiction in which BlizFlow operates, without regard to conflict of law provisions.

11. CONTACT
For questions about these Terms, contact us at: hello@subhanh.com`,

    privacyPolicy: `Privacy Policy
Last Updated: July 2025

1. INTRODUCTION
BlizFlow ("we," "our," or "us") is committed to protecting your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your data when you use our platform.

2. INFORMATION WE COLLECT
a) Account Information: Name, email address, phone number, business details provided during registration.
b) Usage Data: Pages visited, features used, time spent, device and browser information, IP address.
c) Transaction Data: Payment details (processed securely via Stripe), billing address, purchase history.
d) Business Data: Inventory records, customer lists, invoices, staff data, and other content you upload.

3. HOW WE USE YOUR INFORMATION
- To provide, maintain, and improve the Service.
- To process payments and manage your subscription.
- To send transactional emails (invoices, receipts, account alerts).
- To send product updates and newsletters (you may opt out at any time).
- To analyze usage patterns and improve user experience.
- To detect and prevent fraud, abuse, and security incidents.
- To comply with legal obligations.

4. SHARING OF INFORMATION
We do not sell your personal data. We may share data with:
- Service providers (payment processors, cloud infrastructure, email delivery).
- Legal authorities when required by law.
- Business successors in the event of a merger or acquisition.

5. DATA RETENTION
We retain your data for as long as your account is active or as needed to provide services. You may request deletion of your data by contacting support.

6. SECURITY
We implement industry-standard security measures including encryption, access controls, and regular audits. However, no system is 100% secure.

7. COOKIES
We use cookies and similar technologies as described in our Cookie Policy.

8. YOUR RIGHTS
Depending on your location, you may have rights to:
- Access, correct, or delete your personal data.
- Object to or restrict processing of your data.
- Data portability.
- Withdraw consent at any time.

9. CHILDREN'S PRIVACY
The Service is not intended for users under 18. We do not knowingly collect data from minors.

10. CONTACT
For privacy inquiries: hello@subhanh.com`,

    refundPolicy: `Refund Policy
Last Updated: July 2025

1. SUBSCRIPTION REFUNDS
BlizFlow offers a 7-day money-back guarantee for new subscribers on their first billing period. If you are not satisfied, contact us within 7 days of your initial payment for a full refund.

2. ELIGIBILITY
Refunds are available if:
- Your request is submitted within 7 days of the original purchase.
- You have not exceeded reasonable usage of the platform.
- Your account is in good standing (no violations of our Terms of Service).

3. NON-REFUNDABLE ITEMS
The following are not eligible for refunds:
- Subscription renewals (monthly or annual) after the initial 7-day window.
- Add-on services or one-time purchases.
- Accounts terminated due to Terms of Service violations.

4. HOW TO REQUEST A REFUND
Email hello@subhanh.com with:
- Your account email address.
- The reason for your refund request.
- Your order or invoice number.

We will process eligible refund requests within 5–10 business days. Refunds will be issued to the original payment method.

5. SUBSCRIPTION CANCELLATIONS
You may cancel your subscription at any time. Cancellation will take effect at the end of your current billing period. You will continue to have access to the Service until the end of the paid period.

6. CONTACT
For refund inquiries: hello@subhanh.com`,

    cookiePolicy: `Cookie Policy
Last Updated: July 2025

1. WHAT ARE COOKIES?
Cookies are small text files placed on your device when you visit a website. They help us provide a better experience by remembering your preferences and analyzing how you use our Service.

2. TYPES OF COOKIES WE USE

a) Essential Cookies
Required for the Service to function. These cannot be disabled.
- Session management (keeping you logged in).
- Security tokens (CSRF protection).
- Load balancing and performance routing.

b) Functional Cookies
Enhance your experience by remembering your preferences.
- Language and region settings.
- Dashboard layout preferences.
- Recently viewed items or records.

c) Analytics Cookies
Help us understand how users interact with the Service so we can improve it.
- Page views and navigation paths.
- Feature usage statistics.
- Error and performance monitoring.

d) Marketing Cookies (Optional)
Used to deliver relevant content and measure campaign effectiveness. These are only set with your consent.

3. THIRD-PARTY COOKIES
Some features of our Service use third-party services that may set their own cookies:
- Stripe (payment processing).
- Firebase (authentication and data storage).
- Vercel Analytics (performance monitoring).

4. MANAGING COOKIES
You can control cookies through your browser settings. Please note that disabling essential cookies may impact the functionality of the Service.

5. CONSENT
By using BlizFlow, you consent to our use of cookies as described in this policy. You may withdraw consent for non-essential cookies at any time via your account settings.

6. UPDATES
We may update this Cookie Policy periodically. We will notify you of significant changes via email or an in-app notice.

7. CONTACT
For cookie-related questions: hello@subhanh.com`,

    // Help & Support
    helpCenterUrl: `${PRODUCTION_ORIGIN}/help-center`,
    supportEmail: 'hello@subhanh.com',
    supportPhone: '',
    supportHours: 'Monday - Friday, 9 AM - 6 PM',

    // Social Media
    facebookUrl: '',
    twitterUrl: '',
    instagramUrl: '',
    linkedinUrl: '',
    youtubeUrl: '',

  });

  useEffect(() => {
    loadContent();
  }, [user]);

  const loadContent = async () => {
    try {
      const contentRef = doc(db, 'systemSettings', 'content');
      const contentDoc = await getDoc(contentRef);
      if (contentDoc.exists()) {
        setContent(prev => ({ ...prev, ...contentDoc.data() }));
      }
    } catch (error) {
      console.error('Error loading content:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>, field: string) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingImage(field);
    try {
      const result = await lootopsStorageService.uploadFile(file);
      if (result.success && result.url) {
        setContent(prev => ({ ...prev, [field]: result.url as string }));
        toast.success('Image uploaded successfully!');
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload image');
    } finally {
      setUploadingImage(null);
      // Reset the file input
      event.target.value = '';
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const contentRef = doc(db, 'systemSettings', 'content');
      await setDoc(contentRef, {
        ...content,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid,
      }, { merge: true });
      toast.success('Content saved successfully!');
    } catch (error: any) {
      console.error('Error saving content:', error);
      toast.error(error.message || 'Failed to save content');
    } finally {
      setSaving(false);
    }
  };

  const ImageUploadField = ({ label, field, placeholder }: { label: string; field: string; placeholder: string }) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Input
          value={(content as any)[field]}
          onChange={(e) => setContent(prev => ({ ...prev, [field]: e.target.value }))}
          placeholder={placeholder}
        />
        <label className="relative">
          <input
            type="file"
            accept="image/*"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            onChange={(e) => handleFileUpload(e, field)}
            disabled={uploadingImage === field}
          />
          <Button type="button" variant="outline" size="sm" disabled={uploadingImage === field} className="pointer-events-none">
            {uploadingImage === field ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
          </Button>
        </label>
      </div>
      {(content as any)[field] && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={(content as any)[field]} alt={label} className="h-12 w-auto rounded border object-contain" />
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <FileText className="h-8 w-8" />
          Content Management
        </h1>
        <p className="text-muted-foreground">Manage app branding, content, and messaging</p>
      </div>

      <div className="space-y-6">
        {/* App Branding */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Image className="h-5 w-5" />
              App Branding
            </CardTitle>
            <CardDescription>Customize your app's appearance and branding</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>App Name</Label>
                <Input
                  value={content.appName}
                  onChange={(e) => setContent(prev => ({ ...prev, appName: e.target.value }))}
                  placeholder="BlizFlow"
                />
              </div>
              <div className="space-y-2">
                <Label>App Tagline</Label>
                <Input
                  value={content.appTagline}
                  onChange={(e) => setContent(prev => ({ ...prev, appTagline: e.target.value }))}
                  placeholder="Business Management Made Simple"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ImageUploadField label="Logo" field="appLogo" placeholder="https://example.com/logo.svg" />
              <ImageUploadField label="Favicon" field="appFavicon" placeholder="https://example.com/favicon.ico" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Primary Color</Label>
                <div className="flex gap-2 items-center">
                  <Input
                    type="color"
                    value={content.primaryColor}
                    onChange={(e) => setContent(prev => ({ ...prev, primaryColor: e.target.value }))}
                    className="w-14 h-10 p-1 cursor-pointer"
                  />
                  <Input
                    value={content.primaryColor}
                    onChange={(e) => setContent(prev => ({ ...prev, primaryColor: e.target.value }))}
                    placeholder="#3b82f6"
                    className="flex-1"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Secondary Color</Label>
                <div className="flex gap-2 items-center">
                  <Input
                    type="color"
                    value={content.secondaryColor}
                    onChange={(e) => setContent(prev => ({ ...prev, secondaryColor: e.target.value }))}
                    className="w-14 h-10 p-1 cursor-pointer"
                  />
                  <Input
                    value={content.secondaryColor}
                    onChange={(e) => setContent(prev => ({ ...prev, secondaryColor: e.target.value }))}
                    placeholder="#14b8a6"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Homepage Content */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Homepage Content
            </CardTitle>
            <CardDescription>Manage homepage content and messaging</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Homepage Title</Label>
              <Input
                value={content.homepageTitle}
                onChange={(e) => setContent(prev => ({ ...prev, homepageTitle: e.target.value }))}
                placeholder="Welcome to BlizFlow"
              />
            </div>
            <div className="space-y-2">
              <Label>Homepage Description</Label>
              <Textarea
                value={content.homepageDescription}
                onChange={(e) => setContent(prev => ({ ...prev, homepageDescription: e.target.value }))}
                placeholder="Manage your business efficiently..."
                rows={3}
              />
            </div>
            <ImageUploadField label="Hero Image" field="homepageHeroImage" placeholder="https://example.com/hero.jpg" />
          </CardContent>
        </Card>

        {/* Email Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Email Settings
            </CardTitle>
            <CardDescription>Configure email sender information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>From Name</Label>
                <Input
                  value={content.emailFromName}
                  onChange={(e) => setContent(prev => ({ ...prev, emailFromName: e.target.value }))}
                  placeholder="BlizFlow"
                />
              </div>
              <div className="space-y-2">
                <Label>From Address</Label>
                <Input
                  type="email"
                  value={content.emailFromAddress}
                  onChange={(e) => setContent(prev => ({ ...prev, emailFromAddress: e.target.value }))}
                  placeholder="info@blizflow.online"
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Email Footer</Label>
                <Textarea
                  value={content.emailFooter}
                  onChange={(e) => setContent(prev => ({ ...prev, emailFooter: e.target.value }))}
                  placeholder="© 2025 BlizFlow. All rights reserved."
                  rows={2}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Support Information */}
        <Card>
          <CardHeader>
            <CardTitle>Support Information</CardTitle>
            <CardDescription>Manage support contact details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Support Email</Label>
                <Input
                  type="email"
                  value={content.supportEmail}
                  onChange={(e) => setContent(prev => ({ ...prev, supportEmail: e.target.value }))}
                  placeholder="hello@subhanh.com"
                />
              </div>
              <div className="space-y-2">
                <Label>Support Phone</Label>
                <Input
                  value={content.supportPhone}
                  onChange={(e) => setContent(prev => ({ ...prev, supportPhone: e.target.value }))}
                  placeholder="+1 234 567 8900"
                />
              </div>
              <div className="space-y-2">
                <Label>Support Hours</Label>
                <Input
                  value={content.supportHours}
                  onChange={(e) => setContent(prev => ({ ...prev, supportHours: e.target.value }))}
                  placeholder="Monday - Friday, 9 AM - 6 PM"
                />
              </div>
              <div className="space-y-2">
                <Label>Help Center URL</Label>
                <Input
                  value={content.helpCenterUrl}
                  onChange={(e) => setContent(prev => ({ ...prev, helpCenterUrl: e.target.value }))}
                  placeholder={`${PRODUCTION_ORIGIN}/help-center`}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Social Media */}
        <Card>
          <CardHeader>
            <CardTitle>Social Media Links</CardTitle>
            <CardDescription>Add your social media profiles</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Facebook</Label>
                <Input value={content.facebookUrl} onChange={(e) => setContent(prev => ({ ...prev, facebookUrl: e.target.value }))} placeholder="https://facebook.com/yourpage" />
              </div>
              <div className="space-y-2">
                <Label>Twitter / X</Label>
                <Input value={content.twitterUrl} onChange={(e) => setContent(prev => ({ ...prev, twitterUrl: e.target.value }))} placeholder="https://twitter.com/yourhandle" />
              </div>
              <div className="space-y-2">
                <Label>Instagram</Label>
                <Input value={content.instagramUrl} onChange={(e) => setContent(prev => ({ ...prev, instagramUrl: e.target.value }))} placeholder="https://instagram.com/yourprofile" />
              </div>
              <div className="space-y-2">
                <Label>LinkedIn</Label>
                <Input value={content.linkedinUrl} onChange={(e) => setContent(prev => ({ ...prev, linkedinUrl: e.target.value }))} placeholder="https://linkedin.com/company/yourcompany" />
              </div>
              <div className="space-y-2">
                <Label>YouTube</Label>
                <Input value={content.youtubeUrl} onChange={(e) => setContent(prev => ({ ...prev, youtubeUrl: e.target.value }))} placeholder="https://youtube.com/@yourchannel" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Policies */}
        <Card>
          <CardHeader>
            <CardTitle>Terms &amp; Policies</CardTitle>
            <CardDescription>Manage legal documents and policies</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Terms of Service</Label>
              <Textarea value={content.termsOfService} onChange={(e) => setContent(prev => ({ ...prev, termsOfService: e.target.value }))} placeholder="Enter terms of service..." rows={5} />
            </div>
            <div className="space-y-2">
              <Label>Privacy Policy</Label>
              <Textarea value={content.privacyPolicy} onChange={(e) => setContent(prev => ({ ...prev, privacyPolicy: e.target.value }))} placeholder="Enter privacy policy..." rows={5} />
            </div>
            <div className="space-y-2">
              <Label>Refund Policy</Label>
              <Textarea value={content.refundPolicy} onChange={(e) => setContent(prev => ({ ...prev, refundPolicy: e.target.value }))} placeholder="Enter refund policy..." rows={5} />
            </div>
            <div className="space-y-2">
              <Label>Cookie Policy</Label>
              <Textarea value={content.cookiePolicy} onChange={(e) => setContent(prev => ({ ...prev, cookiePolicy: e.target.value }))} placeholder="Enter cookie policy..." rows={5} />
            </div>
          </CardContent>
        </Card>


        {/* Save Button */}
        <div className="flex justify-end gap-4 pb-8">
          <Button onClick={handleSave} disabled={saving} className="min-w-[150px]">
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save All Changes
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
