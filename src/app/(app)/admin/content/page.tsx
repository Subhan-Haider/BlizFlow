'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { FileText, ArrowLeft, Save, Image, Globe, Mail } from 'lucide-react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import Link from 'next/link';

export default function AdminContentPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [content, setContent] = useState({
    // App Branding
    appName: 'BlizFlow',
    appTagline: 'Business Management Made Simple',
    appLogo: '',
    appFavicon: '',
    primaryColor: '#3b82f6',
    secondaryColor: '#8b5cf6',

    // Homepage Content
    homepageTitle: 'Welcome to BlizFlow',
    homepageDescription: 'Manage your business efficiently with our all-in-one platform',
    homepageHeroImage: '',

    // Email Templates
    emailFromName: 'BlizFlow',
    emailFromAddress: 'info@blizflow.online',
    emailFooter: '© 2025 BlizFlow. All rights reserved.',

    // Terms & Policies
    termsOfService: '',
    privacyPolicy: '',
    refundPolicy: '',
    cookiePolicy: '',

    // Help & Support
    helpCenterUrl: 'https://blizflow.online/help-center',
    supportEmail: 'support@blizflow.online',
    supportPhone: '',
    supportHours: 'Monday - Friday, 9 AM - 6 PM',

    // Social Media
    facebookUrl: '',
    twitterUrl: '',
    instagramUrl: '',
    linkedinUrl: '',
    youtubeUrl: '',

    // Maintenance Messages
    maintenanceMessage: 'We are currently performing maintenance. Please check back soon.',
    comingSoonMessage: 'This feature is coming soon!',
  });

  useEffect(() => {
    checkSuperAdmin();
    loadContent();
  }, [user]);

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

  const loadContent = async () => {
    try {
      const contentRef = doc(db, 'systemSettings', 'content');
      const contentDoc = await getDoc(contentRef);

      if (contentDoc.exists()) {
        setContent(prev => ({
          ...prev,
          ...contentDoc.data(),
        }));
      }
    } catch (error) {
      console.error('Error loading content:', error);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="mb-6">
        <Link href="/admin">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin Panel
          </Button>
        </Link>
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <FileText className="h-8 w-8" />
          Content Management
        </h1>
        <p className="text-gray-600">Manage app branding, content, and messaging</p>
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
              <div className="space-y-2">
                <Label>Logo URL</Label>
                <Input
                  value={content.appLogo}
                  onChange={(e) => setContent(prev => ({ ...prev, appLogo: e.target.value }))}
                  placeholder="https://example.com/logo.svg"
                />
              </div>
              <div className="space-y-2">
                <Label>Favicon URL</Label>
                <Input
                  value={content.appFavicon}
                  onChange={(e) => setContent(prev => ({ ...prev, appFavicon: e.target.value }))}
                  placeholder="https://example.com/favicon.ico"
                />
              </div>
              <div className="space-y-2">
                <Label>Primary Color</Label>
                <Input
                  type="color"
                  value={content.primaryColor}
                  onChange={(e) => setContent(prev => ({ ...prev, primaryColor: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Secondary Color</Label>
                <Input
                  type="color"
                  value={content.secondaryColor}
                  onChange={(e) => setContent(prev => ({ ...prev, secondaryColor: e.target.value }))}
                />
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
            <div className="space-y-2">
              <Label>Hero Image URL</Label>
              <Input
                value={content.homepageHeroImage}
                onChange={(e) => setContent(prev => ({ ...prev, homepageHeroImage: e.target.value }))}
                placeholder="https://example.com/hero.jpg"
              />
            </div>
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
                  placeholder="info@santabox.shop"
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
                  placeholder="support@blizflow.online"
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
                  placeholder="https://blizflow.online/help-center"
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
                <Label>Facebook URL</Label>
                <Input
                  value={content.facebookUrl}
                  onChange={(e) => setContent(prev => ({ ...prev, facebookUrl: e.target.value }))}
                  placeholder="https://facebook.com/yourpage"
                />
              </div>
              <div className="space-y-2">
                <Label>Twitter URL</Label>
                <Input
                  value={content.twitterUrl}
                  onChange={(e) => setContent(prev => ({ ...prev, twitterUrl: e.target.value }))}
                  placeholder="https://twitter.com/yourhandle"
                />
              </div>
              <div className="space-y-2">
                <Label>Instagram URL</Label>
                <Input
                  value={content.instagramUrl}
                  onChange={(e) => setContent(prev => ({ ...prev, instagramUrl: e.target.value }))}
                  placeholder="https://instagram.com/yourprofile"
                />
              </div>
              <div className="space-y-2">
                <Label>LinkedIn URL</Label>
                <Input
                  value={content.linkedinUrl}
                  onChange={(e) => setContent(prev => ({ ...prev, linkedinUrl: e.target.value }))}
                  placeholder="https://linkedin.com/company/yourcompany"
                />
              </div>
              <div className="space-y-2">
                <Label>YouTube URL</Label>
                <Input
                  value={content.youtubeUrl}
                  onChange={(e) => setContent(prev => ({ ...prev, youtubeUrl: e.target.value }))}
                  placeholder="https://youtube.com/@yourchannel"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Policies */}
        <Card>
          <CardHeader>
            <CardTitle>Terms & Policies</CardTitle>
            <CardDescription>Manage legal documents and policies</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Terms of Service</Label>
              <Textarea
                value={content.termsOfService}
                onChange={(e) => setContent(prev => ({ ...prev, termsOfService: e.target.value }))}
                placeholder="Enter terms of service..."
                rows={5}
              />
            </div>
            <div className="space-y-2">
              <Label>Privacy Policy</Label>
              <Textarea
                value={content.privacyPolicy}
                onChange={(e) => setContent(prev => ({ ...prev, privacyPolicy: e.target.value }))}
                placeholder="Enter privacy policy..."
                rows={5}
              />
            </div>
            <div className="space-y-2">
              <Label>Refund Policy</Label>
              <Textarea
                value={content.refundPolicy}
                onChange={(e) => setContent(prev => ({ ...prev, refundPolicy: e.target.value }))}
                placeholder="Enter refund policy..."
                rows={5}
              />
            </div>
          </CardContent>
        </Card>

        {/* Messages */}
        <Card>
          <CardHeader>
            <CardTitle>System Messages</CardTitle>
            <CardDescription>Customize system messages</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Maintenance Message</Label>
              <Textarea
                value={content.maintenanceMessage}
                onChange={(e) => setContent(prev => ({ ...prev, maintenanceMessage: e.target.value }))}
                placeholder="We are currently performing maintenance..."
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label>Coming Soon Message</Label>
              <Textarea
                value={content.comingSoonMessage}
                onChange={(e) => setContent(prev => ({ ...prev, comingSoonMessage: e.target.value }))}
                placeholder="This feature is coming soon!"
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button onClick={handleSave} disabled={saving} className="min-w-[120px]">
            {saving ? (
              <>
                <Save className="h-4 w-4 mr-2 animate-spin" />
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

