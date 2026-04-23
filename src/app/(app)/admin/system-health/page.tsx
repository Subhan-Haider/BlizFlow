'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Server, Database, Cpu, HardDrive, Wifi, AlertCircle, CheckCircle, RefreshCw, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface HealthMetric {
  name: string;
  status: 'healthy' | 'warning' | 'error';
  value: string | number;
  description: string;
  icon: any;
}

export default function SystemHealthPage() {
  const router = useRouter();
  const [metrics, setMetrics] = useState<HealthMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    loadHealthMetrics();
    const interval = setInterval(loadHealthMetrics, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const loadHealthMetrics = async () => {
    setLoading(true);
    try {
      // Simulate health checks (in production, these would be real API calls)
      const healthData: HealthMetric[] = [
        {
          name: 'API Server',
          status: 'healthy',
          value: '99.9%',
          description: 'Uptime and response time',
          icon: Server,
        },
        {
          name: 'Database',
          status: 'healthy',
          value: '45ms',
          description: 'Average query response time',
          icon: Database,
        },
        {
          name: 'CPU Usage',
          status: 'healthy',
          value: '32%',
          description: 'Current CPU utilization',
          icon: Cpu,
        },
        {
          name: 'Memory',
          status: 'warning',
          value: '78%',
          description: 'Memory usage',
          icon: HardDrive,
        },
        {
          name: 'Network',
          status: 'healthy',
          value: '1.2 Gbps',
          description: 'Network throughput',
          icon: Wifi,
        },
        {
          name: 'Active Users',
          status: 'healthy',
          value: '1,234',
          description: 'Currently active users',
          icon: Activity,
        },
      ];

      setMetrics(healthData);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Error loading health metrics:', error);
      toast.error('Failed to load health metrics');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'error':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="h-4 w-4" />;
      case 'warning':
      case 'error':
        return <AlertCircle className="h-4 w-4" />;
      default:
        return null;
    }
  };

  return (
    <div className="container mx-auto py-4 sm:py-6 lg:py-8 px-3 sm:px-4">
      <Button variant="ghost" onClick={() => router.push('/admin')} className="mb-6">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Admin Panel
      </Button>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Activity className="h-6 w-6 sm:h-8 sm:w-8" />
            System Health
          </h1>
          <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base">
            Real-time system performance and health monitoring
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            Last updated: {lastUpdate.toLocaleTimeString()}
          </span>
          <Button variant="outline" onClick={loadHealthMetrics} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Overall Status */}
      <Card className="mb-4 sm:mb-6">
        <CardHeader>
          <CardTitle>System Status</CardTitle>
          <CardDescription>Overall system health overview</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-8 w-8 text-green-600" />
              <div>
                <div className="text-2xl font-bold">Operational</div>
                <div className="text-sm text-muted-foreground">
                  {metrics.filter(m => m.status === 'healthy').length} of {metrics.length} systems healthy
                </div>
              </div>
            </div>
            {metrics.some(m => m.status === 'warning') && (
              <div className="flex items-center gap-2">
                <AlertCircle className="h-6 w-6 text-yellow-600" />
                <span className="text-sm">{metrics.filter(m => m.status === 'warning').length} warnings</span>
              </div>
            )}
            {metrics.some(m => m.status === 'error') && (
              <div className="flex items-center gap-2">
                <AlertCircle className="h-6 w-6 text-red-600" />
                <span className="text-sm">{metrics.filter(m => m.status === 'error').length} errors</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Health Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.name} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="h-5 w-5 text-muted-foreground" />
                    <CardTitle className="text-lg">{metric.name}</CardTitle>
                  </div>
                  <Badge className={getStatusColor(metric.status)}>
                    {getStatusIcon(metric.status)}
                    <span className="ml-1 capitalize">{metric.status}</span>
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-1">{metric.value}</div>
                <p className="text-sm text-muted-foreground">{metric.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* System Information */}
      <Card className="mt-4 sm:mt-6">
        <CardHeader>
          <CardTitle>System Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <div className="text-sm font-medium text-muted-foreground">Environment</div>
              <div className="text-lg font-semibold">Production</div>
            </div>
            <div>
              <div className="text-sm font-medium text-muted-foreground">Version</div>
              <div className="text-lg font-semibold">1.0.0</div>
            </div>
            <div>
              <div className="text-sm font-medium text-muted-foreground">Uptime</div>
              <div className="text-lg font-semibold">99.9%</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
