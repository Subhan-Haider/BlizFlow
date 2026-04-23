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
import {
  Globe,
  Lock,
  RefreshCw,
  Save,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
} from 'lucide-react';

interface Domain {
  id: string;
  domain: string;
  sslEnabled: boolean;
  sslExpiry?: string;
  autoRenew: boolean;
  redirects: Array<{
    from: string;
    to: string;
    type: '301' | '302';
  }>;
}

export default function DomainSSLPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [newDomain, setNewDomain] = useState('');
  const [newRedirect, setNewRedirect] = useState({ from: '', to: '', type: '301' as '301' | '302' });

  useEffect(() => {
    loadDomains();
  }, []);

  const loadDomains = async () => {
    try {
      const settingsRef = doc(db, 'systemSettings', 'domainSSL');
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        setDomains(settingsDoc.data().domains || []);
      }
    } catch (error: any) {
      console.error('Error loading domains:', error);
    } finally {
      setLoading(false);
    }
  };

  const addDomain = async () => {
    if (!newDomain.trim()) {
      toast.error('Domain is required');
      return;
    }

    setSaving(true);
    try {
      const domain: Domain = {
        id: Math.random().toString(36).substr(2, 9),
        domain: newDomain.trim(),
        sslEnabled: false,
        autoRenew: false,
        redirects: [],
      };

      const updated = [...domains, domain];
      await setDoc(doc(db, 'systemSettings', 'domainSSL'), { domains: updated });
      setDomains(updated);
      setNewDomain('');
      toast.success('Domain added');
    } catch (error: any) {
      toast.error('Failed to add domain');
    } finally {
      setSaving(false);
    }
  };

  const updateDomain = async (id: string, updates: Partial<Domain>) => {
    setSaving(true);
    try {
      const updated = domains.map(d => d.id === id ? { ...d, ...updates } : d);
      await setDoc(doc(db, 'systemSettings', 'domainSSL'), { domains: updated });
      setDomains(updated);
      toast.success('Domain updated');
    } catch (error: any) {
      toast.error('Failed to update domain');
    } finally {
      setSaving(false);
    }
  };

  const addRedirect = async (domainId: string) => {
    if (!newRedirect.from || !newRedirect.to) {
      toast.error('From and To URLs are required');
      return;
    }

    const domain = domains.find(d => d.id === domainId);
    if (!domain) return;

    const updated = domains.map(d =>
      d.id === domainId
        ? { ...d, redirects: [...d.redirects, { ...newRedirect }] }
        : d
    );

    await setDoc(doc(db, 'systemSettings', 'domainSSL'), { domains: updated });
    setDomains(updated);
    setNewRedirect({ from: '', to: '', type: '301' });
    toast.success('Redirect added');
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading domain settings...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Globe className="h-10 w-10 text-blue-600" />
            Custom Domain + SSL Settings
          </h1>
          <p className="text-gray-600 mt-2">Manage custom domains and SSL certificates</p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Add Custom Domain</CardTitle>
            <CardDescription>Add and configure a custom domain for your app</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                placeholder="example.com"
              />
              <Button onClick={addDomain} disabled={saving}>
                <Plus className="h-4 w-4 mr-2" />
                Add Domain
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {domains.map((domain) => (
            <Card key={domain.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{domain.domain}</CardTitle>
                    <CardDescription>Manage SSL and redirects for this domain</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {domain.sslEnabled ? (
                      <span className="flex items-center gap-1 text-green-600">
                        <CheckCircle className="h-4 w-4" />
                        SSL Active
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-gray-400">
                        <XCircle className="h-4 w-4" />
                        SSL Inactive
                      </span>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Enable SSL</Label>
                    <p className="text-sm text-gray-500">Enable SSL certificate for this domain</p>
                  </div>
                  <Switch
                    checked={domain.sslEnabled}
                    onCheckedChange={(checked) => updateDomain(domain.id, { sslEnabled: checked })}
                  />
                </div>

                {domain.sslEnabled && (
                  <>
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Auto-Renew SSL Certificate</Label>
                        <p className="text-sm text-gray-500">Automatically renew SSL before expiry</p>
                      </div>
                      <Switch
                        checked={domain.autoRenew}
                        onCheckedChange={(checked) => updateDomain(domain.id, { autoRenew: checked })}
                      />
                    </div>
                    {domain.sslExpiry && (
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm">
                          <strong>SSL Expiry:</strong> {new Date(domain.sslExpiry).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                  </>
                )}

                <div className="pt-4 border-t">
                  <Label className="text-lg mb-4">URL Redirects</Label>
                  <div className="space-y-2 mb-4">
                    {domain.redirects.map((redirect, index) => (
                      <div key={index} className="p-3 bg-gray-50 rounded-lg flex items-center justify-between">
                        <div>
                          <p className="font-semibold">{redirect.from}</p>
                          <p className="text-sm text-gray-500">→ {redirect.to} ({redirect.type})</p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const updated = domains.map(d =>
                              d.id === domain.id
                                ? { ...d, redirects: d.redirects.filter((_, i) => i !== index) }
                                : d
                            );
                            setDoc(doc(db, 'systemSettings', 'domainSSL'), { domains: updated });
                            setDomains(updated);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      value={newRedirect.from}
                      onChange={(e) => setNewRedirect({ ...newRedirect, from: e.target.value })}
                      placeholder="Old URL"
                    />
                    <Input
                      value={newRedirect.to}
                      onChange={(e) => setNewRedirect({ ...newRedirect, to: e.target.value })}
                      placeholder="New URL"
                    />
                    <div className="flex gap-2">
                      <select
                        value={newRedirect.type}
                        onChange={(e) => setNewRedirect({ ...newRedirect, type: e.target.value as any })}
                        className="px-3 py-2 border rounded-md"
                      >
                        <option value="301">301 (Permanent)</option>
                        <option value="302">302 (Temporary)</option>
                      </select>
                      <Button onClick={() => addRedirect(domain.id)}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

