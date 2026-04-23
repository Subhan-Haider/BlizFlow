'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import superAdminService from '@/services/superAdminService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { ArrowLeft, Play, Copy, CheckCircle2, XCircle, Clock, Code, Send, Loader2, Trash2, Save, FileText } from 'lucide-react';
import { auth } from '@/firebase';

interface ApiEndpoint {
  name: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  description: string;
  category: string;
  requiresAuth: boolean;
  bodyExample?: any;
  queryParams?: { [key: string]: string };
}

const API_ENDPOINTS: ApiEndpoint[] = [
  // Health & System
  { name: 'Health Check', path: '/api/health', method: 'GET', description: 'Check API health status', category: 'System', requiresAuth: false },
  
  // Authentication
  { name: 'Passkey Auth', path: '/api/auth/passkey', method: 'POST', description: 'Authenticate with passkey', category: 'Auth', requiresAuth: false, bodyExample: { userId: 'user-id', credentialId: 'credential-id' } },
  
  // Admin
  { name: 'Test API', path: '/api/admin/test-api', method: 'POST', description: 'Test external API connections', category: 'Admin', requiresAuth: true, bodyExample: { openRouterApiKey: 'test-key' }, queryParams: { api: 'openrouter' } },
  { name: 'Test Email', path: '/api/admin/test-email', method: 'POST', description: 'Test email sending', category: 'Admin', requiresAuth: true, bodyExample: { to: 'test@example.com', subject: 'Test', body: 'Test email' } },
  { name: 'Test Payment', path: '/api/admin/test-payment', method: 'POST', description: 'Test payment processing', category: 'Admin', requiresAuth: true },
  { name: 'Test Webhook', path: '/api/admin/test-webhook', method: 'POST', description: 'Test webhook delivery', category: 'Admin', requiresAuth: true },
  { name: 'Create Admin', path: '/api/admin/create-admin', method: 'POST', description: 'Create admin account', category: 'Admin', requiresAuth: true, bodyExample: { email: 'admin@example.com', password: 'password123' } },
  
  // Invoices
  { name: 'Send Invoice Email', path: '/api/send-invoice-email', method: 'POST', description: 'Send invoice via email', category: 'Invoices', requiresAuth: true, bodyExample: { invoiceId: 'invoice-id', recipientEmail: 'client@example.com' } },
  { name: 'Generate Invoice PDF', path: '/api/generate-invoice-pdf', method: 'POST', description: 'Generate PDF for invoice', category: 'Invoices', requiresAuth: true, bodyExample: { invoiceId: 'invoice-id' } },
  
  // Email
  { name: 'Send OTP', path: '/api/send-otp', method: 'POST', description: 'Send OTP code', category: 'Email', requiresAuth: false, bodyExample: { email: 'user@example.com' } },
  { name: 'Send Automated Email', path: '/api/send-automated-email', method: 'POST', description: 'Send automated email', category: 'Email', requiresAuth: true, bodyExample: { to: 'user@example.com', subject: 'Subject', html: '<p>Content</p>' } },
  { name: 'Send Marketing Email', path: '/api/send-marketing-email', method: 'POST', description: 'Send marketing email', category: 'Email', requiresAuth: true, bodyExample: { to: 'user@example.com', subject: 'Subject', html: '<p>Content</p>' } },
  { name: 'Process Email Queue', path: '/api/email/process-queue', method: 'POST', description: 'Process queued emails', category: 'Email', requiresAuth: true },
  
  // SMTP
  { name: 'SMTP Accounts', path: '/api/smtp-accounts', method: 'GET', description: 'Get SMTP accounts', category: 'SMTP', requiresAuth: true },
  { name: 'Test SMTP Account', path: '/api/smtp-accounts/test', method: 'POST', description: 'Test SMTP connection', category: 'SMTP', requiresAuth: true, bodyExample: { accountId: 'account-id' } },
  
  // Payments
  { name: 'Create Checkout', path: '/api/payments/create-checkout', method: 'POST', description: 'Create payment checkout', category: 'Payments', requiresAuth: true, bodyExample: { amount: 1000, currency: 'usd' } },
  { name: 'Create Payment Intent', path: '/api/payments/create-intent', method: 'POST', description: 'Create payment intent', category: 'Payments', requiresAuth: true, bodyExample: { amount: 1000, currency: 'usd' } },
  { name: 'Verify Payment', path: '/api/payments/verify', method: 'POST', description: 'Verify payment', category: 'Payments', requiresAuth: true, bodyExample: { paymentId: 'payment-id' } },
  
  // Subscriptions
  { name: 'Renew Subscription', path: '/api/subscriptions/renew', method: 'POST', description: 'Renew user subscription', category: 'Subscriptions', requiresAuth: true, bodyExample: { userId: 'user-id' } },
  
  // Newsletter
  { name: 'Subscribe Newsletter', path: '/api/newsletter/subscribe', method: 'POST', description: 'Subscribe to newsletter', category: 'Newsletter', requiresAuth: false, bodyExample: { email: 'user@example.com' } },
  
  // Contact
  { name: 'Contact Form', path: '/api/contact', method: 'POST', description: 'Submit contact form', category: 'Contact', requiresAuth: false, bodyExample: { name: 'John Doe', email: 'john@example.com', message: 'Hello' } },
  
  // Extension
  { name: 'Extension Stats', path: '/api/extension/stats', method: 'GET', description: 'Get extension statistics', category: 'Extension', requiresAuth: true },
  { name: 'Create Invoice (Extension)', path: '/api/extension/create-invoice', method: 'POST', description: 'Create invoice from extension', category: 'Extension', requiresAuth: true, bodyExample: { clientId: 'client-id', items: [] } },
  { name: 'Add Client (Extension)', path: '/api/extension/add-client', method: 'POST', description: 'Add client from extension', category: 'Extension', requiresAuth: true, bodyExample: { name: 'Client Name', email: 'client@example.com' } },
];

export default function ApiTestPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedEndpoint, setSelectedEndpoint] = useState<ApiEndpoint | null>(null);
  const [requestBody, setRequestBody] = useState('');
  const [queryParams, setQueryParams] = useState<{ [key: string]: string }>({});
  const [response, setResponse] = useState<any>(null);
  const [responseTime, setResponseTime] = useState<number | null>(null);
  const [testing, setTesting] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [savedTests, setSavedTests] = useState<any[]>([]);

  useEffect(() => {
    checkSuperAdmin();
  }, [user]);

  useEffect(() => {
    if (user && isSuperAdmin) {
      loadAuthToken();
      loadSavedTests();
    }
  }, [user, isSuperAdmin]);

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

  const loadAuthToken = async () => {
    if (user) {
      try {
        const token = await user.getIdToken();
        setAuthToken(token);
      } catch (error) {
        console.error('Error getting auth token:', error);
      }
    }
  };

  const loadSavedTests = () => {
    try {
      const saved = localStorage.getItem('api-test-saved');
      if (saved) {
        setSavedTests(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Error loading saved tests:', error);
    }
  };

  const saveTest = () => {
    if (!selectedEndpoint) return;
    
    const test = {
      id: Date.now().toString(),
      endpoint: selectedEndpoint,
      requestBody,
      queryParams,
      timestamp: new Date().toISOString(),
    };

    const updated = [...savedTests, test];
    setSavedTests(updated);
    localStorage.setItem('api-test-saved', JSON.stringify(updated));
    toast.success('Test saved!');
  };

  const deleteSavedTest = (id: string) => {
    const updated = savedTests.filter(t => t.id !== id);
    setSavedTests(updated);
    localStorage.setItem('api-test-saved', JSON.stringify(updated));
    toast.success('Test deleted!');
  };

  const loadSavedTest = (test: any) => {
    setSelectedEndpoint(test.endpoint);
    setRequestBody(test.requestBody || '');
    setQueryParams(test.queryParams || {});
  };

  const handleTestEndpoint = async () => {
    if (!selectedEndpoint) {
      toast.error('Please select an endpoint');
      return;
    }

    if (selectedEndpoint.requiresAuth && !authToken) {
      toast.error('Authentication required. Please sign in.');
      return;
    }

    setTesting(true);
    setResponse(null);
    setResponseTime(null);

    const startTime = Date.now();

    try {
      let url = selectedEndpoint.path;
      
      // Add query parameters
      if (Object.keys(queryParams).length > 0 || selectedEndpoint.queryParams) {
        const params = new URLSearchParams();
        Object.entries({ ...selectedEndpoint.queryParams, ...queryParams }).forEach(([key, value]) => {
          if (value) params.append(key, value);
        });
        url += `?${params.toString()}`;
      }

      const options: RequestInit = {
        method: selectedEndpoint.method,
        headers: {
          'Content-Type': 'application/json',
        },
      };

      if (selectedEndpoint.requiresAuth && authToken) {
        options.headers = {
          ...options.headers,
          'Authorization': `Bearer ${authToken}`,
        };
      }

      if (selectedEndpoint.method !== 'GET' && requestBody) {
        try {
          const parsed = JSON.parse(requestBody);
          options.body = JSON.stringify(parsed);
        } catch {
          // If not valid JSON, send as string
          options.body = requestBody;
        }
      }

      const res = await fetch(url, options);
      const endTime = Date.now();
      setResponseTime(endTime - startTime);

      let responseData: any;
      const contentType = res.headers.get('content-type');
      
      if (contentType && contentType.includes('application/json')) {
        responseData = await res.json();
      } else {
        responseData = await res.text();
      }

      setResponse({
        status: res.status,
        statusText: res.statusText,
        headers: Object.fromEntries(res.headers.entries()),
        data: responseData,
        success: res.ok,
      });

      if (res.ok) {
        toast.success('API test successful!');
      } else {
        toast.error(`API test failed: ${res.status} ${res.statusText}`);
      }
    } catch (error: any) {
      const endTime = Date.now();
      setResponseTime(endTime - startTime);
      
      setResponse({
        error: error.message,
        success: false,
      });
      
      toast.error(`API test failed: ${error.message}`);
    } finally {
      setTesting(false);
    }
  };

  const copyResponse = () => {
    if (response) {
      navigator.clipboard.writeText(JSON.stringify(response, null, 2));
      toast.success('Response copied to clipboard!');
    }
  };

  const formatJson = (obj: any) => {
    try {
      return JSON.stringify(obj, null, 2);
    } catch {
      return String(obj);
    }
  };

  const categories = Array.from(new Set(API_ENDPOINTS.map(e => e.category)));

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
            <Code className="h-10 w-10 text-blue-600" />
            API Testing
          </h1>
          <p className="text-gray-600 mt-2">Test and debug API endpoints</p>
        </div>

        <Tabs defaultValue="test" className="space-y-4">
          <TabsList>
            <TabsTrigger value="test">Test API</TabsTrigger>
            <TabsTrigger value="saved">Saved Tests</TabsTrigger>
          </TabsList>

          <TabsContent value="test" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Endpoint Selection */}
              <div className="lg:col-span-1 space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Select Endpoint</CardTitle>
                    <CardDescription>Choose an API endpoint to test</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {categories.map(category => (
                      <div key={category} className="space-y-2">
                        <Label className="text-sm font-semibold text-gray-700">{category}</Label>
                        <div className="space-y-1">
                          {API_ENDPOINTS.filter(e => e.category === category).map(endpoint => (
                            <Button
                              key={endpoint.path}
                              variant={selectedEndpoint?.path === endpoint.path ? 'default' : 'outline'}
                              className="w-full justify-start text-left"
                              onClick={() => {
                                setSelectedEndpoint(endpoint);
                                setRequestBody(endpoint.bodyExample ? formatJson(endpoint.bodyExample) : '');
                                setQueryParams(endpoint.queryParams || {});
                                setResponse(null);
                              }}
                            >
                              <div className="flex-1 text-left">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-xs">
                                    {endpoint.method}
                                  </Badge>
                                  <span className="font-medium">{endpoint.name}</span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">{endpoint.path}</p>
                              </div>
                            </Button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              {/* Request Configuration */}
              <div className="lg:col-span-2 space-y-4">
                {selectedEndpoint && (
                  <>
                    <Card>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div>
                            <CardTitle>{selectedEndpoint.name}</CardTitle>
                            <CardDescription>{selectedEndpoint.description}</CardDescription>
                          </div>
                          <Button onClick={saveTest} variant="outline" size="sm">
                            <Save className="h-4 w-4 mr-2" />
                            Save
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex items-center gap-2">
                          <Badge>{selectedEndpoint.method}</Badge>
                          <code className="text-sm bg-gray-100 px-2 py-1 rounded">{selectedEndpoint.path}</code>
                          {selectedEndpoint.requiresAuth && (
                            <Badge variant="outline" className="text-orange-600">
                              Auth Required
                            </Badge>
                          )}
                        </div>

                        {/* Query Parameters */}
                        {(selectedEndpoint.queryParams || Object.keys(queryParams).length > 0) && (
                          <div className="space-y-2">
                            <Label>Query Parameters</Label>
                            {Object.entries({ ...selectedEndpoint.queryParams, ...queryParams }).map(([key, value]) => (
                              <div key={key} className="flex gap-2">
                                <Input
                                  value={key}
                                  disabled
                                  className="flex-1"
                                  placeholder="Parameter name"
                                />
                                <Input
                                  value={queryParams[key] || value || ''}
                                  onChange={(e) => setQueryParams({ ...queryParams, [key]: e.target.value })}
                                  className="flex-1"
                                  placeholder="Parameter value"
                                />
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Request Body */}
                        {selectedEndpoint.method !== 'GET' && (
                          <div className="space-y-2">
                            <Label>Request Body (JSON)</Label>
                            <Textarea
                              value={requestBody}
                              onChange={(e) => setRequestBody(e.target.value)}
                              placeholder={selectedEndpoint.bodyExample ? formatJson(selectedEndpoint.bodyExample) : '{}'}
                              rows={12}
                              className="font-mono text-sm"
                            />
                            {selectedEndpoint.bodyExample && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setRequestBody(formatJson(selectedEndpoint.bodyExample))}
                              >
                                <FileText className="h-4 w-4 mr-2" />
                                Load Example
                              </Button>
                            )}
                          </div>
                        )}

                        <Button
                          onClick={handleTestEndpoint}
                          disabled={testing}
                          className="w-full"
                          size="lg"
                        >
                          {testing ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Testing...
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4 mr-2" />
                              Test Endpoint
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Response */}
                    {response && (
                      <Card>
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle>Response</CardTitle>
                            <div className="flex items-center gap-2">
                              {responseTime && (
                                <Badge variant="outline" className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {responseTime}ms
                                </Badge>
                              )}
                              <Button onClick={copyResponse} variant="outline" size="sm">
                                <Copy className="h-4 w-4 mr-2" />
                                Copy
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {response.status && (
                              <div className="flex items-center gap-2">
                                <span className="font-semibold">Status:</span>
                                {response.success ? (
                                  <Badge className="bg-green-100 text-green-800">
                                    <CheckCircle2 className="h-3 w-3 mr-1" />
                                    {response.status} {response.statusText}
                                  </Badge>
                                ) : (
                                  <Badge className="bg-red-100 text-red-800">
                                    <XCircle className="h-3 w-3 mr-1" />
                                    {response.status} {response.statusText}
                                  </Badge>
                                )}
                              </div>
                            )}

                            {response.error && (
                              <div className="p-3 bg-red-50 border border-red-200 rounded">
                                <p className="text-red-800 font-semibold">Error:</p>
                                <p className="text-red-600">{response.error}</p>
                              </div>
                            )}

                            {response.data && (
                              <div className="space-y-2">
                                <Label>Response Data:</Label>
                                <pre className="bg-gray-50 p-4 rounded-lg overflow-auto max-h-96 text-sm">
                                  {formatJson(response.data)}
                                </pre>
                              </div>
                            )}

                            {response.headers && (
                              <div className="space-y-2">
                                <Label>Response Headers:</Label>
                                <pre className="bg-gray-50 p-4 rounded-lg overflow-auto max-h-48 text-xs">
                                  {formatJson(response.headers)}
                                </pre>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </>
                )}

                {!selectedEndpoint && (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <Code className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                      <p className="text-gray-600">Select an endpoint to start testing</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="saved" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Saved Tests</CardTitle>
                <CardDescription>Your saved API test configurations</CardDescription>
              </CardHeader>
              <CardContent>
                {savedTests.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-600">No saved tests yet</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {savedTests.map(test => (
                      <div key={test.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Badge>{test.endpoint.method}</Badge>
                            <span className="font-semibold">{test.endpoint.name}</span>
                          </div>
                          <code className="text-sm text-gray-600">{test.endpoint.path}</code>
                          <p className="text-xs text-gray-500 mt-1">
                            Saved: {new Date(test.timestamp).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={() => loadSavedTest(test)} variant="outline" size="sm">
                            <Play className="h-4 w-4 mr-2" />
                            Load
                          </Button>
                          <Button onClick={() => deleteSavedTest(test.id)} variant="outline" size="sm" className="text-red-600">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

