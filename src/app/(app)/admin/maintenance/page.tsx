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
import { Settings, ArrowLeft, Save, Wrench, AlertTriangle, Clock } from 'lucide-react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import Link from 'next/link';

export default function AdminMaintenancePage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [maintenance, setMaintenance] = useState({
    enabled: false,
    message: 'We are currently performing maintenance. Please check back soon.',
    scheduledStart: '',
    scheduledEnd: '',
    allowAdmins: true,
    allowSuperAdmins: true,
  });

  useEffect(() => {
    checkSuperAdmin();
    loadMaintenanceSettings();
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

  const loadMaintenanceSettings = async () => {
    try {
      const maintenanceRef = doc(db, 'systemSettings', 'maintenance');
      const maintenanceDoc = await getDoc(maintenanceRef);
      
      if (maintenanceDoc.exists()) {
        setMaintenance(prev => ({
          ...prev,
          ...maintenanceDoc.data(),
        }));
      }
    } catch (error) {
      console.error('Error loading maintenance settings:', error);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const maintenanceRef = doc(db, 'systemSettings', 'maintenance');
      await setDoc(maintenanceRef, {
        ...maintenance,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid,
      }, { merge: true });

      toast.success('Maintenance settings saved successfully!');
    } catch (error: any) {
      console.error('Error saving maintenance settings:', error);
      toast.error(error.message || 'Failed to save maintenance settings');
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
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-6">
        <Link href="/admin">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin Panel
          </Button>
        </Link>
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Wrench className="h-8 w-8" />
          Maintenance Mode
        </h1>
        <p className="text-gray-600">Control maintenance mode and scheduled downtime</p>
      </div>

      <div className="space-y-6">
        {/* Maintenance Toggle */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Enable Maintenance Mode
            </CardTitle>
            <CardDescription>
              When enabled, regular users will see the maintenance message
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base font-semibold">Maintenance Mode</Label>
                <p className="text-sm text-gray-500">
                  {maintenance.enabled ? 'Currently active' : 'Currently disabled'}
                </p>
              </div>
              <Switch
                checked={maintenance.enabled}
                onCheckedChange={(checked) =>
                  setMaintenance(prev => ({ ...prev, enabled: checked }))
                }
              />
            </div>
            
            {maintenance.enabled && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <p className="text-sm text-orange-800">
                  <strong>⚠️ Maintenance mode is active!</strong> Regular users will see the maintenance message.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Maintenance Message */}
        <Card>
          <CardHeader>
            <CardTitle>Maintenance Message</CardTitle>
            <CardDescription>Message shown to users during maintenance</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label>Message</Label>
              <Textarea
                value={maintenance.message}
                onChange={(e) => setMaintenance(prev => ({ ...prev, message: e.target.value }))}
                placeholder="We are currently performing maintenance..."
                rows={4}
              />
            </div>
          </CardContent>
        </Card>

        {/* Scheduled Maintenance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Scheduled Maintenance
            </CardTitle>
            <CardDescription>Schedule maintenance windows</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date & Time</Label>
                <Input
                  type="datetime-local"
                  value={maintenance.scheduledStart}
                  onChange={(e) => setMaintenance(prev => ({ ...prev, scheduledStart: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>End Date & Time</Label>
                <Input
                  type="datetime-local"
                  value={maintenance.scheduledEnd}
                  onChange={(e) => setMaintenance(prev => ({ ...prev, scheduledEnd: e.target.value }))}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Access Control */}
        <Card>
          <CardHeader>
            <CardTitle>Access Control</CardTitle>
            <CardDescription>Who can access the app during maintenance</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Allow Admins</Label>
                <p className="text-sm text-gray-500">Admins can access during maintenance</p>
              </div>
              <Switch
                checked={maintenance.allowAdmins}
                onCheckedChange={(checked) =>
                  setMaintenance(prev => ({ ...prev, allowAdmins: checked }))
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Allow Super Admins</Label>
                <p className="text-sm text-gray-500">Super admins can always access</p>
              </div>
              <Switch
                checked={maintenance.allowSuperAdmins}
                onCheckedChange={(checked) =>
                  setMaintenance(prev => ({ ...prev, allowSuperAdmins: checked }))
                }
              />
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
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
                Save Settings
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

