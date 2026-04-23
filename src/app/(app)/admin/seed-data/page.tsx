'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, Database, CheckCircle, XCircle, Info, Sprout, RefreshCw, Users } from 'lucide-react';
import { useUser } from '@/firebase/auth/use-user';
import { toast } from 'sonner';

interface SeedResult {
  seeded: number;
  skipped: number;
  errors: number;
}

interface SeedResults {
  [key: string]: SeedResult;
}

export default function SeedDataPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [checkLoading, setCheckLoading] = useState(false);
  const [results, setResults] = useState<SeedResults | null>(null);
  const [existingData, setExistingData] = useState<Record<string, number> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkExistingData = async () => {
    setCheckLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/seed', { method: 'GET' });
      const data = await response.json();
      
      if (data.success) {
        setExistingData(data.collections);
      } else {
        setError(data.error || 'Failed to check data');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to check data');
    } finally {
      setCheckLoading(false);
    }
  };

  const seedSystemData = async () => {
    setLoading(true);
    setError(null);
    setResults(null);
    
    try {
      const response = await fetch('/api/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      
      const data = await response.json();
      
      if (data.success) {
        setResults(data.results);
        toast.success(data.message);
        // Refresh existing data counts
        checkExistingData();
      } else {
        setError(data.error || 'Failed to seed data');
        toast.error(data.error || 'Failed to seed data');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to seed data');
      toast.error(err.message || 'Failed to seed data');
    } finally {
      setLoading(false);
    }
  };

  const seedDemoData = async () => {
    if (!user) {
      toast.error('You must be logged in to seed demo data');
      return;
    }
    
    setDemoLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/seed/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.uid }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success(data.message);
      } else {
        setError(data.error || 'Failed to seed demo data');
        toast.error(data.error || 'Failed to seed demo data');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to seed demo data');
      toast.error(err.message || 'Failed to seed demo data');
    } finally {
      setDemoLoading(false);
    }
  };

  const collections = [
    { key: 'subscriptionPlans', name: 'Subscription Plans', desc: 'Pricing plans for users' },
    { key: 'systemSettings', name: 'System Settings', desc: 'App configuration' },
    { key: 'emailTemplates', name: 'Email Templates', desc: 'Email templates for notifications' },
    { key: 'addons', name: 'Add-ons', desc: 'Available add-on modules' },
    { key: 'planFeatures', name: 'Plan Features', desc: 'Feature list for plans' },
    { key: 'helpArticles', name: 'Help Articles', desc: 'Help center articles' },
  ];

  return (
    <div className="container mx-auto py-6 px-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Database className="h-8 w-8 text-primary" />
            Seed Firestore Data
          </h1>
          <p className="text-muted-foreground mt-1">
            Initialize your Firestore database with default data
          </p>
        </div>
        <Button
          variant="outline"
          onClick={checkExistingData}
          disabled={checkLoading}
        >
          {checkLoading ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          Check Data
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <XCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Data Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sprout className="h-5 w-5 text-green-500" />
              System Data
            </CardTitle>
            <CardDescription>
              Seed default system data including plans, settings, templates, and add-ons.
              This data is required for the app to function properly.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {collections.map((col) => (
                <div key={col.key} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div>
                    <p className="font-medium text-sm">{col.name}</p>
                    <p className="text-xs text-muted-foreground">{col.desc}</p>
                  </div>
                  {existingData && (
                    <Badge variant={existingData[col.key] > 0 ? 'default' : 'secondary'}>
                      {existingData[col.key] || 0}
                    </Badge>
                  )}
                </div>
              ))}
            </div>

            {results && (
              <div className="mt-4 space-y-2">
                <p className="font-medium text-sm">Seed Results:</p>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(results).map(([key, result]) => (
                    <div key={key} className="flex items-center gap-2 text-sm">
                      {result.seeded > 0 ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : result.skipped > 0 ? (
                        <Info className="h-4 w-4 text-blue-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                      <span className="capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                      <span className="text-muted-foreground">
                        ({result.seeded} new, {result.skipped} skipped)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button
              onClick={seedSystemData}
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Seeding...
                </>
              ) : (
                <>
                  <Sprout className="h-4 w-4 mr-2" />
                  Seed System Data
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Demo Data Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              Demo Data
            </CardTitle>
            <CardDescription>
              Seed sample data for your account including clients, products, invoices,
              employees, and expenses. Great for testing and demos.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>Demo Data</AlertTitle>
              <AlertDescription>
                This will create sample data for your account ({user?.email}):
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>5 sample clients</li>
                  <li>6 sample products/services</li>
                  <li>4 sample invoices</li>
                  <li>5 sample employees</li>
                  <li>6 sample expenses</li>
                </ul>
              </AlertDescription>
            </Alert>

            <Button
              onClick={seedDemoData}
              disabled={demoLoading}
              variant="outline"
              className="w-full"
            >
              {demoLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Creating Demo Data...
                </>
              ) : (
                <>
                  <Users className="h-4 w-4 mr-2" />
                  Seed Demo Data for My Account
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Alternative: Command Line</CardTitle>
          <CardDescription>
            You can also seed data using the command line
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="bg-muted p-4 rounded-lg font-mono text-sm space-y-2">
            <p className="text-muted-foreground"># Install dependencies first</p>
            <p>npm install</p>
            <p className="text-muted-foreground mt-4"># Run the seed script</p>
            <p>npm run seed</p>
            <p className="text-muted-foreground mt-4"># Or use the API directly</p>
            <p>curl -X POST http://localhost:3000/api/seed</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

