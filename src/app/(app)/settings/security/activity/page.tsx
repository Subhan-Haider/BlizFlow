'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Shield, AlertTriangle, CheckCircle, XCircle, MapPin, Monitor, Search, Download } from 'lucide-react';
import { FeatureLock } from '@/components/FeatureLock';

export default function SecurityActivityPage() {
  return (
    <FeatureLock feature="login_history" featureName="Login History" requiredPlan="basic">
      <SecurityActivityContent />
    </FeatureLock>
  );
}

function SecurityActivityContent() {
  const { user } = useUser();
  const { data: loginHistory, loading } = useCollection(
    user ? `users/${user.uid}/loginHistory` : null,
    { limitCount: 100 }
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'success' | 'failed' | 'suspicious'>('all');

  const filteredHistory = (loginHistory || []).filter((entry: any) => {
    const matchesSearch = !searchQuery || 
      (entry.ipAddress || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (entry.location || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (entry.device || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesFilter = filterStatus === 'all' || entry.status === filterStatus;
    
    return matchesSearch && matchesFilter;
  }).sort((a: any, b: any) => {
    const dateA = new Date(a.timestamp?.toDate?.() || a.timestamp || 0);
    const dateB = new Date(b.timestamp?.toDate?.() || b.timestamp || 0);
    return dateB.getTime() - dateA.getTime();
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-500"><CheckCircle className="h-3 w-3 mr-1" />Success</Badge>;
      case 'failed':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Failed</Badge>;
      case 'suspicious':
        return <Badge className="bg-orange-500"><AlertTriangle className="h-3 w-3 mr-1" />Suspicious</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Security Activity</h1>
        <p className="text-muted-foreground">Monitor your login history and security events</p>
      </div>

      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Logins</p>
                <p className="text-2xl font-bold">{loginHistory?.length || 0}</p>
              </div>
              <Shield className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Successful</p>
                <p className="text-2xl font-bold text-green-600">
                  {(loginHistory || []).filter((e: any) => e.status === 'success').length}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Suspicious</p>
                <p className="text-2xl font-bold text-orange-600">
                  {(loginHistory || []).filter((e: any) => e.status === 'suspicious').length}
                </p>
              </div>
              <AlertTriangle className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Login History</CardTitle>
              <CardDescription>Recent login attempts and security events</CardDescription>
            </div>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="success">Success</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="suspicious">Suspicious</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Loading...</p>
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="text-center py-8">
              <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No login history found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredHistory.map((entry: any) => (
                <div key={entry.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50">
                  <div className="flex items-center gap-4 flex-1">
                    {getStatusBadge(entry.status || 'unknown')}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Monitor className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{entry.device || 'Unknown Device'}</span>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        {entry.ipAddress && (
                          <span className="flex items-center gap-1">
                            <span>IP:</span>
                            <code className="text-xs bg-muted px-2 py-1 rounded">{entry.ipAddress}</code>
                          </span>
                        )}
                        {entry.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {entry.location}
                          </span>
                        )}
                        {entry.timestamp && (
                          <span>
                            {new Date(entry.timestamp.toDate?.() || entry.timestamp).toLocaleString()}
                          </span>
                        )}
                      </div>
                      {entry.reason && (
                        <p className="text-sm text-orange-600 mt-2">{entry.reason}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

