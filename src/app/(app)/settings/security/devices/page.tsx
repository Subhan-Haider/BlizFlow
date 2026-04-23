'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Monitor, Smartphone, Tablet, Laptop, Trash2, Shield, MapPin, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { FeatureLock } from '@/components/FeatureLock';

export default function DeviceManagementPage() {
  return (
    <FeatureLock feature="device_management" featureName="Device Management" requiredPlan="basic">
      <DeviceManagementContent />
    </FeatureLock>
  );
}

function DeviceManagementContent() {
  const { user } = useUser();
  const { data: devices, loading } = useCollection(
    user ? `users/${user.uid}/devices` : null,
    { limitCount: 50 }
  );
  const [revoking, setRevoking] = useState<string | null>(null);

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType?.toLowerCase()) {
      case 'mobile':
      case 'phone':
        return <Smartphone className="h-5 w-5" />;
      case 'tablet':
        return <Tablet className="h-5 w-5" />;
      case 'desktop':
      case 'laptop':
        return <Laptop className="h-5 w-5" />;
      default:
        return <Monitor className="h-5 w-5" />;
    }
  };

  const handleRevokeDevice = async (deviceId: string) => {
    if (!user) return;
    setRevoking(deviceId);
    try {
      await updateDoc(doc(db, 'users', user.uid, 'devices', deviceId), {
        revoked: true,
        revokedAt: new Date(),
      });
      toast.success('Device revoked successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to revoke device');
    } finally {
      setRevoking(null);
    }
  };

  const handleDeleteDevice = async (deviceId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'devices', deviceId));
      toast.success('Device removed successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove device');
    }
  };

  const activeDevices = (devices || []).filter((d: any) => !d.revoked);
  const revokedDevices = (devices || []).filter((d: any) => d.revoked);

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Device Management</h1>
        <p className="text-muted-foreground">Manage and monitor your trusted devices</p>
      </div>

      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Devices</p>
                <p className="text-2xl font-bold">{devices?.length || 0}</p>
              </div>
              <Monitor className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active</p>
                <p className="text-2xl font-bold text-green-600">{activeDevices.length}</p>
              </div>
              <Shield className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Revoked</p>
                <p className="text-2xl font-bold text-red-600">{revokedDevices.length}</p>
              </div>
              <Shield className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Devices */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Active Devices</CardTitle>
          <CardDescription>Devices currently trusted and active</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Loading...</p>
            </div>
          ) : activeDevices.length === 0 ? (
            <div className="text-center py-8">
              <Monitor className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No active devices</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeDevices.map((device: any) => (
                <div key={device.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="p-3 bg-primary/10 rounded-lg">
                      {getDeviceIcon(device.deviceType)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{device.name || device.deviceType || 'Unknown Device'}</span>
                        <Badge className="bg-green-500">Active</Badge>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        {device.ipAddress && (
                          <span>IP: <code className="text-xs bg-muted px-2 py-1 rounded">{device.ipAddress}</code></span>
                        )}
                        {device.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {device.location}
                          </span>
                        )}
                        {device.lastUsed && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Last used: {new Date(device.lastUsed.toDate?.() || device.lastUsed).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                          <Trash2 className="h-4 w-4 mr-2" />
                          Revoke
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Revoke Device?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will revoke access for this device. You'll need to sign in again on this device.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleRevokeDevice(device.id)}
                            className={revoking === device.id ? 'opacity-50 cursor-not-allowed' : ''}
                          >
                            {revoking === device.id ? 'Revoking...' : 'Revoke Device'}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Revoked Devices */}
      {revokedDevices.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Revoked Devices</CardTitle>
            <CardDescription>Devices that have been revoked</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {revokedDevices.map((device: any) => (
                <div key={device.id} className="flex items-center justify-between p-4 border rounded-lg opacity-60">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="p-3 bg-muted rounded-lg">
                      {getDeviceIcon(device.deviceType)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{device.name || device.deviceType || 'Unknown Device'}</span>
                        <Badge variant="destructive">Revoked</Badge>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        {device.revokedAt && (
                          <span>
                            Revoked: {new Date(device.revokedAt.toDate?.() || device.revokedAt).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteDevice(device.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

