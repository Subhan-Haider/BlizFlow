'use client';

import { useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Download, Database, FileText, FileSpreadsheet, Archive } from 'lucide-react';

const exportableCollections = [
  { id: 'users', name: 'Users', icon: Database },
  { id: 'subscriptions', name: 'Subscriptions', icon: FileText },
  { id: 'invoices', name: 'Invoices', icon: FileText },
  { id: 'orders', name: 'Orders', icon: FileText },
  { id: 'products', name: 'Products', icon: Database },
  { id: 'customers', name: 'Customers', icon: Database },
  { id: 'transactions', name: 'Transactions', icon: FileSpreadsheet },
];

export default function DataExportPage() {
  const { user } = useUser();
  const [exporting, setExporting] = useState<string | null>(null);
  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);

  const exportCollection = async (collectionId: string, format: 'json' | 'csv') => {
    setExporting(`${collectionId}-${format}`);
    try {
      const collectionRef = collection(db, collectionId);
      const snapshot = await getDocs(collectionRef);
      
      const data: any[] = [];
      snapshot.forEach((doc) => {
        data.push({
          id: doc.id,
          ...doc.data(),
        });
      });

      let blob: Blob;
      let filename: string;
      let mimeType: string;

      if (format === 'json') {
        blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        filename = `${collectionId}-${new Date().toISOString().split('T')[0]}.json`;
        mimeType = 'application/json';
      } else {
        // Convert to CSV
        if (data.length === 0) {
          toast.error('No data to export');
          return;
        }
        
        const headers = Object.keys(data[0]);
        const csvRows = [
          headers.join(','),
          ...data.map(row => 
            headers.map(header => {
              const value = row[header];
              if (value === null || value === undefined) return '';
              if (typeof value === 'object') return JSON.stringify(value);
              return String(value).replace(/"/g, '""');
            }).map(v => `"${v}"`).join(',')
          ),
        ];
        
        blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
        filename = `${collectionId}-${new Date().toISOString().split('T')[0]}.csv`;
        mimeType = 'text/csv';
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.success(`${collectionId} exported as ${format.toUpperCase()}`);
    } catch (error: any) {
      console.error('Export error:', error);
      toast.error(`Failed to export ${collectionId}`);
    } finally {
      setExporting(null);
    }
  };

  const exportAll = async (format: 'json' | 'csv') => {
    if (selectedCollections.length === 0) {
      toast.error('Please select at least one collection');
      return;
    }

    setExporting(`all-${format}`);
    try {
      const allData: any = {};
      
      for (const collectionId of selectedCollections) {
        const collectionRef = collection(db, collectionId);
        const snapshot = await getDocs(collectionRef);
        const data: any[] = [];
        snapshot.forEach((doc) => {
          data.push({
            id: doc.id,
            ...doc.data(),
          });
        });
        allData[collectionId] = data;
      }

      const blob = new Blob([JSON.stringify(allData, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `all-data-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.success('All selected collections exported');
    } catch (error: any) {
      toast.error('Failed to export data');
    } finally {
      setExporting(null);
    }
  };

  const toggleCollection = (id: string) => {
    setSelectedCollections(prev =>
      prev.includes(id)
        ? prev.filter(c => c !== id)
        : [...prev, id]
    );
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Archive className="h-10 w-10 text-blue-600" />
            Data Export
          </h1>
          <p className="text-gray-600 mt-2">Export data from Firestore collections</p>
        </div>

        {/* Bulk Export */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Bulk Export</CardTitle>
            <CardDescription>Select multiple collections to export at once</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Select Collections</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                  {exportableCollections.map(col => (
                    <label key={col.id} className="flex items-center gap-2 cursor-pointer p-2 border rounded hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={selectedCollections.includes(col.id)}
                        onChange={() => toggleCollection(col.id)}
                        className="h-4 w-4"
                      />
                      <span className="text-sm">{col.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => exportAll('json')}
                  disabled={selectedCollections.length === 0 || exporting !== null}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export All as JSON
                </Button>
                <Button
                  variant="outline"
                  onClick={() => exportAll('csv')}
                  disabled={selectedCollections.length === 0 || exporting !== null}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export All as CSV
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Individual Exports */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {exportableCollections.map((col) => {
            const Icon = col.icon;
            return (
              <Card key={col.id}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Icon className="h-5 w-5" />
                    {col.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => exportCollection(col.id, 'json')}
                      disabled={exporting === `${col.id}-json`}
                      className="flex-1"
                    >
                      {exporting === `${col.id}-json` ? (
                        'Exporting...'
                      ) : (
                        <>
                          <Download className="h-4 w-4 mr-1" />
                          JSON
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => exportCollection(col.id, 'csv')}
                      disabled={exporting === `${col.id}-csv`}
                      className="flex-1"
                    >
                      {exporting === `${col.id}-csv` ? (
                        'Exporting...'
                      ) : (
                        <>
                          <Download className="h-4 w-4 mr-1" />
                          CSV
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

