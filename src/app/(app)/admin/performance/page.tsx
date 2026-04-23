'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Gauge, Zap, Database, Globe, RefreshCw, TrendingUp, TrendingDown } from 'lucide-react';

export default function PerformancePage() {
  const [metrics, setMetrics] = useState({
    responseTime: 0,
    uptime: 100,
    errorRate: 0,
    requestsPerSecond: 0,
    databaseLatency: 0,
    cacheHitRate: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMetrics();
    const interval = setInterval(loadMetrics, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const loadMetrics = async () => {
    setLoading(true);
    try {
      // Simulate performance metrics
      // In production, these would come from monitoring services
      setMetrics({
        responseTime: Math.random() * 200 + 50,
        uptime: 99.9,
        errorRate: Math.random() * 2,
        requestsPerSecond: Math.random() * 100 + 50,
        databaseLatency: Math.random() * 50 + 10,
        cacheHitRate: Math.random() * 20 + 80,
      });
    } catch (error: any) {
      console.error('Error loading metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <Gauge className="h-10 w-10 text-blue-600" />
              Performance Monitoring
            </h1>
            <p className="text-gray-600 mt-2">Real-time system performance metrics</p>
          </div>
          <Button onClick={loadMetrics} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Response Time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {metrics.responseTime.toFixed(0)}ms
              </div>
              <p className="text-sm text-gray-500 mt-1">Average API response</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Globe className="h-4 w-4" />
                Uptime
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {metrics.uptime.toFixed(2)}%
              </div>
              <p className="text-sm text-gray-500 mt-1">System availability</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Error Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-bold ${metrics.errorRate < 1 ? 'text-green-600' : 'text-red-600'}`}>
                {metrics.errorRate.toFixed(2)}%
              </div>
              <p className="text-sm text-gray-500 mt-1">Failed requests</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Requests/Second</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {metrics.requestsPerSecond.toFixed(0)}
              </div>
              <p className="text-sm text-gray-500 mt-1">Current load</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Database className="h-4 w-4" />
                Database Latency
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {metrics.databaseLatency.toFixed(0)}ms
              </div>
              <p className="text-sm text-gray-500 mt-1">Query response time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Cache Hit Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">
                {metrics.cacheHitRate.toFixed(1)}%
              </div>
              <p className="text-sm text-gray-500 mt-1">Cache efficiency</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Response Time Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center text-gray-400">
                Chart visualization would go here
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Error Rate Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center text-gray-400">
                Chart visualization would go here
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

