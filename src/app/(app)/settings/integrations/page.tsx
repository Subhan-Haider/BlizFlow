'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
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

  // PayPal Connection State
  const [paypalModalOpen, setPaypalModalOpen] = useState(false);
  const [paypalClientId, setPaypalClientId] = useState('');
  const [paypalSecret, setPaypalSecret] = useState('');
  const [isSandbox, setIsSandbox] = useState(true);
  const [verifyingPaypal, setVerifyingPaypal] = useState(false);

  // Stripe Connection State
  const [stripeModalOpen, setStripeModalOpen] = useState(false);
  const [stripePublishableKey, setStripePublishableKey] = useState('');
  const [stripeSecretKey, setStripeSecretKey] = useState('');
  const [stripeRestrictedKey, setStripeRestrictedKey] = useState('');
  const [verifyingStripe, setVerifyingStripe] = useState(false);

  useEffect(() => {
    if (user) {
      loadIntegrations();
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
      const config = await stripeIntegrationService.getConfig(user.uid);
      if (config?.enabled) {
        setStripeConnected(true);
        setStripePublishableKey(config.publishableKey || '');
        setStripeSecretKey(config.secretKey || '');
        setStripeRestrictedKey(config.restrictedKey || '');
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
      const config = await payPalService.getConfig(user.uid);
      if (config?.enabled) {
        setPaypalConnected(true);
        setPaypalClientId(config.clientId || '');
        setPaypalSecret(config.clientSecret || '');
        setIsSandbox(config.isSandbox !== false);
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
    if (!user) return;

    try {
      // Load user-specific integrations
      const userIntegrationsRef = collection(db, 'userIntegrations');
      const q = query(userIntegrationsRef, where('userId', '==', user.uid));
      const snapshot = await getDocs(q);

      const userIntegrations: Record<string, Integration> = {};
      snapshot.forEach((doc) => {
        const data = doc.data();
        userIntegrations[data.integrationId] = {
          id: doc.id,
          name: integrations.find(i => i.id === data.integrationId)?.name || data.integrationId,
          enabled: data.enabled || false,
          apiKey: data.apiKey,
          apiSecret: data.apiSecret,
          config: data.config,
        };
      });

      setIntegrationsData(userIntegrations);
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
            id: prev['google-drive']?.id || '',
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
      sessionStorage.setItem('googleDriveRedirect', '/settings/integrations');
      window.location.href = authUrl;
    } catch (error: any) {
      toast.error('Failed to initiate Google Drive connection');
      console.error('Error connecting to Google Drive:', error);
    }
  };

  const handleDisconnectGoogleDrive = async () => {
    if (!user) return;

    if (!confirm('Are you sure you want to disconnect Google Drive?')) {
      return;
    }

    setSaving(true);
    try {
      const disconnected = await googleDriveService.disconnect(user.uid);

      if (disconnected) {
        setGoogleDriveConnected(false);
        setIntegrationsData(prev => ({
          ...prev,
          'google-drive': {
            ...prev['google-drive'],
            id: prev['google-drive']?.id || '',
            name: 'Google Drive',
            enabled: false,
          },
        }));

        // Also update userIntegrations collection
        const userIntegrationsRef = collection(db, 'userIntegrations');
        const q = query(userIntegrationsRef, where('userId', '==', user.uid), where('integrationId', '==', 'google-drive'));
        const snapshot = await getDocs(q);

        if (!snapshot.empty) {
          const existingDoc = snapshot.docs[0];
          await setDoc(doc(db, 'userIntegrations', existingDoc.id), {
            enabled: false,
            updatedAt: new Date().toISOString(),
          }, { merge: true });
        }

        toast.success('Google Drive disconnected successfully');
      } else {
        toast.error('Failed to disconnect Google Drive');
      }
    } catch (error: any) {
      toast.error('Failed to disconnect Google Drive');
      console.error('Error disconnecting Google Drive:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleConnectDropbox = () => {
    try {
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

      // Update userIntegrations record
      const userIntegrationsRef = collection(db, 'userIntegrations');
      const q = query(userIntegrationsRef, where('userId', '==', user.uid), where('integrationId', '==', 'dropbox'));
      const snapshot = await getDocs(q);

      if (!snapshot.empty) {
        const existingDoc = snapshot.docs[0];
        await setDoc(doc(db, 'userIntegrations', existingDoc.id), {
          enabled: false,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }

      toast.success('Dropbox disconnected');
    } catch (error) {
      toast.error('Failed to disconnect Dropbox');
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
        // Save to Firestore
        await payPalService.saveCredentials(user.uid, {
          clientId: paypalClientId,
          clientSecret: paypalSecret,
          isSandbox,
        });

        setPaypalConnected(true);
        setPaypalModalOpen(false);
        toast.success('PayPal connected successfully!');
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
    if (!confirm('Are you sure you want to disconnect PayPal?')) return;

    setSaving(true);
    try {
      await payPalService.disconnect(user.uid);
      setPaypalConnected(false);
      setPaypalClientId('');
      setPaypalSecret('');
      toast.success('PayPal disconnected');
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
        // Save to Firestore
        await stripeIntegrationService.saveCredentials(user.uid, {
          publishableKey: stripePublishableKey,
          secretKey: stripeSecretKey,
          restrictedKey: stripeRestrictedKey,
        });

        setStripeConnected(true);
        setStripeModalOpen(false);
        toast.success('Stripe connected successfully!');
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
    if (!confirm('Are you sure you want to disconnect Stripe?')) return;

    setSaving(true);
    try {
      await stripeIntegrationService.disconnect(user.uid);
      setStripeConnected(false);
      setStripePublishableKey('');
      setStripeSecretKey('');
      setStripeRestrictedKey('');
      toast.success('Stripe disconnected');
    } catch (error) {
      toast.error('Failed to disconnect Stripe');
    } finally {
      setSaving(false);
    }
  };

  const handleConnectOneDrive = () => {
    try {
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
      setOneDriveConnected(connected => false);

      const userIntegrationsRef = collection(db, 'userIntegrations');
      const q = query(userIntegrationsRef, where('userId', '==', user.uid), where('integrationId', '==', 'onedrive'));
      const snapshot = await getDocs(q);

      if (!snapshot.empty) {
        const existingDoc = snapshot.docs[0];
        await setDoc(doc(db, 'userIntegrations', existingDoc.id), {
          enabled: false,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }

      toast.success('OneDrive disconnected');
    } catch (error) {
      toast.error('Failed to disconnect OneDrive');
    } finally {
      setSaving(false);
    }
  };

  const toggleIntegration = async (id: string, enabled: boolean) => {
    if (!user) return;

    setSaving(true);
    try {
      // Check if integration already exists for this user
      const userIntegrationsRef = collection(db, 'userIntegrations');
      const q = query(userIntegrationsRef, where('userId', '==', user.uid), where('integrationId', '==', id));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        // Create new integration record
        const newDoc = doc(collection(db, 'userIntegrations'));
        await setDoc(newDoc, {
          userId: user.uid,
          integrationId: id,
          name: integrations.find(i => i.id === id)?.name || id,
          enabled: !enabled,
          createdAt: new Date().toISOString(),
        });
      } else {
        // Update existing integration
        const existingDoc = snapshot.docs[0];
        await setDoc(doc(db, 'userIntegrations', existingDoc.id), {
          enabled: !enabled,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }

      setIntegrationsData(prev => ({
        ...prev,
        [id]: {
          ...prev[id],
          id: prev[id]?.id || '',
          name: integrations.find(i => i.id === id)?.name || id,
          enabled: !enabled,
        },
      }));

      toast.success(`${integrations.find(i => i.id === id)?.name} ${!enabled ? 'connected' : 'disconnected'}`);
    } catch (error: any) {
      toast.error('Failed to update integration');
    } finally {
      setSaving(false);
      loadIntegrations();
    }
  };

  const saveIntegrationConfig = async (id: string, config: any) => {
    if (!user) return;

    setSaving(true);
    try {
      const userIntegrationsRef = collection(db, 'userIntegrations');
      const q = query(userIntegrationsRef, where('userId', '==', user.uid), where('integrationId', '==', id));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        const newDoc = doc(collection(db, 'userIntegrations'));
        await setDoc(newDoc, {
          userId: user.uid,
          integrationId: id,
          name: integrations.find(i => i.id === id)?.name || id,
          enabled: true,
          ...config,
          createdAt: new Date().toISOString(),
        });
      } else {
        const existingDoc = snapshot.docs[0];
        await setDoc(doc(db, 'userIntegrations', existingDoc.id), {
          ...config,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }

      setIntegrationsData(prev => ({
        ...prev,
        [id]: {
          ...prev[id],
          id: prev[id]?.id || '',
          name: integrations.find(i => i.id === id)?.name || id,
          enabled: prev[id]?.enabled || false,
          ...config,
        },
      }));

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
            Integrations
          </h1>
          <p className="text-gray-600 mt-2">Connect third-party services to extend functionality</p>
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
                              : `Connect ${integration.name} to your account`}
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
                            onCheckedChange={(checked) => toggleIntegration(integration.id, integrationData?.enabled || false)}
                          />
                        )}
                      </div>
                    </div>
                    {isEnabled && !isSpecial && (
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
              <DialogTitle>Connect PayPal</DialogTitle>
              <DialogDescription>
                Enter your PayPal REST API credentials. You can find these in the PayPal Developer Dashboard.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="sandbox-mode"
                  checked={isSandbox}
                  onCheckedChange={setIsSandbox}
                />
                <Label htmlFor="sandbox-mode">Sandbox Mode</Label>
              </div>
              <div className="space-y-2">
                <Label htmlFor="client-id">Client ID</Label>
                <Input
                  id="client-id"
                  placeholder="Enter your PayPal Client ID"
                  value={paypalClientId}
                  onChange={(e) => setPaypalClientId(e.target.value)}
                  type="password"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="client-secret">Secret Key</Label>
                <Input
                  id="client-secret"
                  placeholder="Enter your PayPal Secret"
                  value={paypalSecret}
                  onChange={(e) => setPaypalSecret(e.target.value)}
                  type="password"
                />
              </div>
              <p className="text-xs text-gray-500 bg-blue-50 p-2 rounded border border-blue-100">
                Tip: Your credentials are encrypted and stored securely. We use them only to process payments for your business.
              </p>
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
                ) : 'Connect Account'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Stripe Configuration Modal */}
        <Dialog open={stripeModalOpen} onOpenChange={setStripeModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Connect Stripe</DialogTitle>
              <DialogDescription>
                Enter your Stripe API keys. You can find these in the Stripe Dashboard under Developers {" > "} API keys.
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
              <p className="text-xs text-gray-500 bg-blue-50 p-2 rounded border border-blue-100">
                Tip: Use Restricted Keys for better security. We only need permissions for Charges and Payments.
              </p>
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
                ) : 'Connect Account'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
