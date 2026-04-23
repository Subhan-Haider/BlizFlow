'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import googleDriveService from '@/services/googleDriveService';
import dropboxService from '@/services/dropboxService';
import oneDriveService from '@/services/oneDriveService';
import payPalService from '@/services/payPalService';
import stripeIntegrationService from '@/services/stripeIntegrationService';
import { useSearchParams } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Plug,
  Cloud,
  CreditCard,
  MessageSquare,
  Calendar,
  Save,
  CheckCircle,
  XCircle,
  Link2,
  Unlink,
  Loader2,
} from 'lucide-react';

interface Integration {
  id: string;
  name: string;
  enabled: boolean;
  apiKey?: string;
  apiSecret?: string;
  config?: any;
}

const integrations = [
  { id: 'google-drive', name: 'Google Drive', icon: Cloud, category: 'Storage' },
  { id: 'dropbox', name: 'Dropbox', icon: Cloud, category: 'Storage' },
  { id: 'onedrive', name: 'OneDrive', icon: Cloud, category: 'Storage' },
  { id: 'paypal', name: 'PayPal', icon: CreditCard, category: 'Payment' },
  { id: 'stripe', name: 'Stripe', icon: CreditCard, category: 'Payment' },
];

export default function IntegrationsPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [integrationsData, setIntegrationsData] = useState<Record<string, Integration>>({});
  const [googleDriveConnected, setGoogleDriveConnected] = useState(false);
  const [dropboxConnected, setDropboxConnected] = useState(false);
  const [oneDriveConnected, setOneDriveConnected] = useState(false);
  const [paypalConnected, setPaypalConnected] = useState(false);
  const [stripeConnected, setStripeConnected] = useState(false);
  const [checkingDrive, setCheckingDrive] = useState(false);
  const [checkingDropbox, setCheckingDropbox] = useState(false);
  const [checkingOneDrive, setCheckingOneDrive] = useState(false);
  const [checkingPaypal, setCheckingPaypal] = useState(false);
  const [checkingStripe, setCheckingStripe] = useState(false);

  const searchParams = useSearchParams();

  // Modal States
  const [paypalModalOpen, setPaypalModalOpen] = useState(false);
  const [stripeModalOpen, setStripeModalOpen] = useState(false);

  // PayPal Connection State
  const [paypalClientId, setPaypalClientId] = useState('');
  const [paypalSecret, setPaypalSecret] = useState('');
  const [isSandbox, setIsSandbox] = useState(true);
  const [verifyingPaypal, setVerifyingPaypal] = useState(false);

  // Stripe Connection State
  const [stripePublishableKey, setStripePublishableKey] = useState('');
  const [stripeSecretKey, setStripeSecretKey] = useState('');
  const [stripeRestrictedKey, setStripeRestrictedKey] = useState('');
  const [verifyingStripe, setVerifyingStripe] = useState(false);

  useEffect(() => {
    loadIntegrations();
    if (user) {
      checkGoogleDriveConnection();
      checkDropboxConnection();
      checkOneDriveConnection();
      checkPaypalConnection();
      checkStripeConnection();
    }
  }, [user]);





  const checkStripeConnection = async () => {
    if (!user) return;
    setCheckingStripe(true);
    try {
      // Check system settings instead of user settings
      const settingsRef = doc(db, 'systemSettings', 'api');
      const docSnap = await getDoc(settingsRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.stripePublishableKey && data.stripeSecretKey) {
          setStripeConnected(true);
          setStripePublishableKey(data.stripePublishableKey);
          setStripeSecretKey(data.stripeSecretKey);
        }
      }
    } catch (error) {
      console.error('Error checking Stripe connection:', error);
    } finally {
      setCheckingStripe(false);
    }
  };

  const checkPaypalConnection = async () => {
    if (!user) return;
    setCheckingPaypal(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'api');
      const docSnap = await getDoc(settingsRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.paypalClientId && data.paypalSecret) {
          setPaypalConnected(true);
          setPaypalClientId(data.paypalClientId);
          setPaypalSecret(data.paypalSecret);
          setIsSandbox(data.paypalSandbox !== false);
        }
      }
    } catch (error) {
      console.error('Error checking PayPal connection:', error);
    } finally {
      setCheckingPaypal(false);
    }
  };

  const checkOneDriveConnection = async () => {
    if (!user) return;
    setCheckingOneDrive(true);
    try {
      const connected = await oneDriveService.isConnected(user.uid);
      setOneDriveConnected(connected);
    } catch (error) {
      console.error('Error checking OneDrive connection:', error);
    } finally {
      setCheckingOneDrive(false);
    }
  };

  const checkDropboxConnection = async () => {
    if (!user) return;
    setCheckingDropbox(true);
    try {
      const connected = await dropboxService.isConnected(user.uid);
      setDropboxConnected(connected);
    } catch (error) {
      console.error('Error checking Dropbox connection:', error);
    } finally {
      setCheckingDropbox(false);
    }
  };

  const loadIntegrations = async () => {
    try {
      const settingsRef = doc(db, 'systemSettings', 'integrations');
      const settingsDoc = await getDoc(settingsRef);

      if (settingsDoc.exists()) {
        setIntegrationsData(settingsDoc.data() as Record<string, Integration>);
      }
    } catch (error: any) {
      console.error('Error loading integrations:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkGoogleDriveConnection = async () => {
    if (!user) return;

    setCheckingDrive(true);
    try {
      const connected = await googleDriveService.isConnected();
      setGoogleDriveConnected(connected);

      // Update integration data if connected
      if (connected) {
        setIntegrationsData(prev => ({
          ...prev,
          'google-drive': {
            ...prev['google-drive'],
            id: 'google-drive',
            name: 'Google Drive',
            enabled: true,
          },
        }));
      }
    } catch (error) {
      console.error('Error checking Google Drive connection:', error);
      setGoogleDriveConnected(false);
    } finally {
      setCheckingDrive(false);
    }
  };

  const handleConnectGoogleDrive = () => {
    try {
      const authUrl = googleDriveService.getAuthUrl();
      // Store redirect path in sessionStorage
      sessionStorage.setItem('googleDriveRedirect', '/admin/integrations');
      window.location.href = authUrl;
    } catch (error: any) {
      toast.error('Failed to initiate Google Drive connection');
      console.error('Error connecting to Google Drive:', error);
    }
  };

  const handleDisconnectGoogleDrive = async () => {
    if (!user) return;
    if (!confirm('Are you sure you want to disconnect Google Drive?')) return;

    setSaving(true);
    try {
      await googleDriveService.disconnect(user.uid);
      setGoogleDriveConnected(false);
      toast.success('Google Drive disconnected');
    } catch (error) {
      toast.error('Failed to disconnect Google Drive');
    } finally {
      setSaving(false);
    }
  };

  const handleConnectDropbox = () => {
    try {
      // Store redirect path in sessionStorage
      sessionStorage.setItem('dropboxRedirect', '/admin/integrations');
      const authUrl = dropboxService.getAuthUrl();
      window.location.href = authUrl;
    } catch (error) {
      toast.error('Failed to initiate Dropbox connection');
    }
  };

  const handleDisconnectDropbox = async () => {
    if (!user) return;
    if (!confirm('Are you sure you want to disconnect Dropbox?')) return;

    setSaving(true);
    try {
      await dropboxService.disconnect(user.uid);
      setDropboxConnected(false);
      toast.success('Dropbox disconnected');
    } catch (error) {
      toast.error('Failed to disconnect Dropbox');
    } finally {
      setSaving(false);
    }
  };

  const handleConnectOneDrive = () => {
    try {
      // Store redirect path in sessionStorage
      sessionStorage.setItem('oneDriveRedirect', '/admin/integrations');
      const authUrl = oneDriveService.getAuthUrl();
      window.location.href = authUrl;
    } catch (error) {
      toast.error('Failed to initiate OneDrive connection');
    }
  };

  const handleDisconnectOneDrive = async () => {
    if (!user) return;
    if (!confirm('Are you sure you want to disconnect OneDrive?')) return;

    setSaving(true);
    try {
      await oneDriveService.disconnect(user.uid);
      setOneDriveConnected(false);
      toast.success('OneDrive disconnected');
    } catch (error) {
      toast.error('Failed to disconnect OneDrive');
    } finally {
      setSaving(false);
    }
  };

  const handleConnectPaypal = () => {
    setPaypalModalOpen(true);
  };

  const handleSavePaypalConfig = async () => {
    if (!user || !paypalClientId || !paypalSecret) {
      toast.error('Please enter both Client ID and Secret');
      return;
    }

    setVerifyingPaypal(true);
    try {
      // Validate with PayPal API
      const validation = await payPalService.validateCredentials(paypalClientId, paypalSecret, isSandbox);

      if (validation.success) {
        // Save to systemSettings/api
        const settingsRef = doc(db, 'systemSettings', 'api');
        await setDoc(settingsRef, {
          paypalClientId,
          paypalSecret,
          paypalSandbox: isSandbox,
          paypalEnabled: true,
          updatedAt: new Date().toISOString(),
          updatedBy: user.uid,
        }, { merge: true });

        // Also update Integrations Manager state
        await toggleIntegration('paypal', true);

        setPaypalConnected(true);
        setPaypalModalOpen(false);
        toast.success('PayPal connected and system settings updated!');
      } else {
        toast.error(`Validation failed: ${validation.error}`);
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to connect PayPal');
    } finally {
      setVerifyingPaypal(false);
    }
  };

  const handleDisconnectPaypal = async () => {
    if (!user) return;
    if (!confirm('Are you sure you want to disconnect PayPal from system settings?')) return;

    setSaving(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'api');
      await setDoc(settingsRef, {
        paypalEnabled: false,
        updatedAt: new Date().toISOString(),
        updatedBy: user.uid,
      }, { merge: true });

      await toggleIntegration('paypal', false);
      setPaypalConnected(false);
      toast.success('PayPal disabled in system settings');
    } catch (error) {
      toast.error('Failed to disconnect PayPal');
    } finally {
      setSaving(false);
    }
  };

  const handleConnectStripe = () => {
    setStripeModalOpen(true);
  };

  const handleSaveStripeConfig = async () => {
    if (!user || !stripePublishableKey || !stripeSecretKey) {
      toast.error('Please enter both Publishable Key and Secret Key');
      return;
    }

    setVerifyingStripe(true);
    try {
      // Validate with Stripe API
      const validation = await stripeIntegrationService.validateKeys(stripeSecretKey);

      if (validation.success) {
        // Save to systemSettings/api
        const settingsRef = doc(db, 'systemSettings', 'api');
        await setDoc(settingsRef, {
          stripePublishableKey,
          stripeSecretKey,
          stripeRestrictedKey,
          stripeEnabled: true,
          updatedAt: new Date().toISOString(),
          updatedBy: user.uid,
        }, { merge: true });

        // Also update Integrations Manager state
        await toggleIntegration('stripe', true);

        setStripeConnected(true);
        setStripeModalOpen(false);
        toast.success('Stripe connected and system settings updated!');
      } else {
        toast.error(`Validation failed: ${validation.error}`);
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to connect Stripe');
    } finally {
      setVerifyingStripe(false);
    }
  };

  const handleDisconnectStripe = async () => {
    if (!user) return;
    if (!confirm('Are you sure you want to disconnect Stripe from system settings?')) return;

    setSaving(true);
    try {
      const settingsRef = doc(db, 'systemSettings', 'api');
      await setDoc(settingsRef, {
        stripeEnabled: false,
        updatedAt: new Date().toISOString(),
        updatedBy: user.uid,
      }, { merge: true });

      await toggleIntegration('stripe', false);
      setStripeConnected(false);
      toast.success('Stripe disabled in system settings');
    } catch (error) {
      toast.error('Failed to disconnect Stripe');
    } finally {
      setSaving(false);
    }
  };



  const toggleIntegration = async (id: string, enabled: boolean) => {
    setSaving(true);
    try {
      const updated = {
        ...integrationsData,
        [id]: {
          ...integrationsData[id],
          id,
          name: integrations.find(i => i.id === id)?.name || id,
          enabled,
        },
      };

      await setDoc(doc(db, 'systemSettings', 'integrations'), updated);
      setIntegrationsData(updated);
      toast.success(`${integrations.find(i => i.id === id)?.name} ${enabled ? 'enabled' : 'disabled'}`);
    } catch (error: any) {
      toast.error('Failed to update integration');
    } finally {
      setSaving(false);
    }
  };

  const saveIntegrationConfig = async (id: string, config: any) => {
    setSaving(true);
    try {
      const updated = {
        ...integrationsData,
        [id]: {
          ...integrationsData[id],
          id,
          name: integrations.find(i => i.id === id)?.name || id,
          enabled: integrationsData[id]?.enabled || false,
          ...config,
        },
      };

      await setDoc(doc(db, 'systemSettings', 'integrations'), updated);
      setIntegrationsData(updated);
      toast.success('Integration configuration saved');
    } catch (error: any) {
      toast.error('Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const groupedIntegrations = integrations.reduce((acc, integration) => {
    if (!acc[integration.category]) {
      acc[integration.category] = [];
    }
    acc[integration.category].push(integration);
    return acc;
  }, {} as Record<string, typeof integrations>);

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading integrations...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Plug className="h-10 w-10 text-blue-600" />
            Integrations Manager
          </h1>
          <p className="text-gray-600 mt-2">Connect and manage third-party services</p>
        </div>

        {Object.entries(groupedIntegrations).map(([category, categoryIntegrations]) => (
          <Card key={category} className="mb-6">
            <CardHeader>
              <CardTitle>{category}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {categoryIntegrations.map((integration) => {
                const Icon = integration.icon;
                const integrationData = integrationsData[integration.id];
                const isGoogleDrive = integration.id === 'google-drive';
                const isDropbox = integration.id === 'dropbox';
                const isOneDrive = integration.id === 'onedrive';
                const isPaypal = integration.id === 'paypal';
                const isStripe = integration.id === 'stripe';
                const isEnabled = isGoogleDrive
                  ? googleDriveConnected
                  : isDropbox
                    ? dropboxConnected
                    : isOneDrive
                      ? oneDriveConnected
                      : isPaypal
                        ? paypalConnected
                        : isStripe
                          ? stripeConnected
                          : (integrationData?.enabled || false);

                const isSpecial = isGoogleDrive || isDropbox || isOneDrive || isPaypal || isStripe;

                return (
                  <div key={integration.id} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <Icon className="h-5 w-5" />
                        <div>
                          <Label className="text-lg">{integration.name}</Label>
                          <p className="text-sm text-gray-500">
                            {isGoogleDrive
                              ? 'Connect your Google Drive for file storage and backups'
                              : `Connect ${integration.name} to your app`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isEnabled ? (
                          <span className="flex items-center gap-1 text-green-600">
                            <CheckCircle className="h-4 w-4" />
                            Connected
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-gray-400">
                            <XCircle className="h-4 w-4" />
                            Disconnected
                          </span>
                        )}
                        {isSpecial ? (
                          <Button
                            variant={isEnabled ? "destructive" : "default"}
                            size="sm"
                            onClick={() => {
                              if (isGoogleDrive) {
                                isEnabled ? handleDisconnectGoogleDrive() : handleConnectGoogleDrive();
                              } else if (isDropbox) {
                                isEnabled ? handleDisconnectDropbox() : handleConnectDropbox();
                              } else if (isOneDrive) {
                                isEnabled ? handleDisconnectOneDrive() : handleConnectOneDrive();
                              } else if (isPaypal) {
                                isEnabled ? handleDisconnectPaypal() : handleConnectPaypal();
                              } else if (isStripe) {
                                isEnabled ? handleDisconnectStripe() : handleConnectStripe();
                              }
                            }}
                            disabled={saving || checkingDrive || checkingDropbox || checkingOneDrive || checkingPaypal || checkingStripe}
                          >
                            {isEnabled ? (
                              <>
                                <Unlink className="h-4 w-4 mr-2" />
                                Disconnect
                              </>
                            ) : (
                              <>
                                <Link2 className="h-4 w-4 mr-2" />
                                Connect
                              </>
                            )}
                          </Button>
                        ) : (
                          <Switch
                            checked={isEnabled}
                            onCheckedChange={(checked) => toggleIntegration(integration.id, checked)}
                          />
                        )}
                      </div>
                    </div>
                    {isEnabled && !isGoogleDrive && (
                      <div className="space-y-2 pt-4 border-t">
                        <div>
                          <Label>API Key (Optional)</Label>
                          <Input
                            type="password"
                            value={integrationData?.apiKey || ''}
                            onChange={(e) => saveIntegrationConfig(integration.id, { apiKey: e.target.value })}
                            placeholder="Enter API key"
                          />
                        </div>
                        <div>
                          <Label>API Secret (Optional)</Label>
                          <Input
                            type="password"
                            value={integrationData?.apiSecret || ''}
                            onChange={(e) => saveIntegrationConfig(integration.id, { apiSecret: e.target.value })}
                            placeholder="Enter API secret"
                          />
                        </div>
                      </div>
                    )}
                    {isEnabled && isGoogleDrive && (
                      <div className="pt-4 border-t">
                        <p className="text-sm text-gray-600">
                          Google Drive is connected. You can use it for backups and file storage.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ))}

        {/* PayPal Configuration Modal */}
        <Dialog open={paypalModalOpen} onOpenChange={setPaypalModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Connect PayPal (Platform)</DialogTitle>
              <DialogDescription>
                Enter the global PayPal credentials for service processing.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="paypal-sandbox">Sandbox Mode</Label>
                <Switch
                  id="paypal-sandbox"
                  checked={isSandbox}
                  onCheckedChange={setIsSandbox}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="paypal-client-id">Client ID</Label>
                <Input
                  id="paypal-client-id"
                  placeholder="Enter PayPal Client ID"
                  value={paypalClientId}
                  onChange={(e) => setPaypalClientId(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="paypal-secret">Client Secret</Label>
                <Input
                  id="paypal-secret"
                  placeholder="Enter PayPal Secret"
                  value={paypalSecret}
                  onChange={(e) => setPaypalSecret(e.target.value)}
                  type="password"
                />
              </div>
            </div>
            <DialogFooter className="flex sm:justify-between">
              <Button variant="ghost" onClick={() => setPaypalModalOpen(false)}>Cancel</Button>
              <Button
                onClick={handleSavePaypalConfig}
                disabled={verifyingPaypal}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {verifyingPaypal ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : 'Save System Configuration'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Stripe Configuration Modal */}
        <Dialog open={stripeModalOpen} onOpenChange={setStripeModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Connect Stripe (Platform)</DialogTitle>
              <DialogDescription>
                Enter the global Stripe keys for service processing. Find these in Stripe Dashboard under Developers {" > "} API keys.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="stripe-publishable">Publishable Key</Label>
                <Input
                  id="stripe-publishable"
                  placeholder="pk_test_..."
                  value={stripePublishableKey}
                  onChange={(e) => setStripePublishableKey(e.target.value)}
                  type="password"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="stripe-secret">Secret Key</Label>
                <Input
                  id="stripe-secret"
                  placeholder="sk_test_..."
                  value={stripeSecretKey}
                  onChange={(e) => setStripeSecretKey(e.target.value)}
                  type="password"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="stripe-restricted">Restricted Key (Optional)</Label>
                <Input
                  id="stripe-restricted"
                  placeholder="rk_test_..."
                  value={stripeRestrictedKey}
                  onChange={(e) => setStripeRestrictedKey(e.target.value)}
                  type="password"
                />
              </div>
            </div>
            <DialogFooter className="flex sm:justify-between">
              <Button variant="ghost" onClick={() => setStripeModalOpen(false)}>Cancel</Button>
              <Button
                onClick={handleSaveStripeConfig}
                disabled={verifyingStripe}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {verifyingStripe ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : 'Save System Configuration'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
