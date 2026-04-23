'use client';

import { useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, addDoc, setDoc, doc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Upload, FileText, Database, CheckCircle2 } from 'lucide-react';

const importableCollections = [
  { id: 'users', name: 'Users' },
  { id: 'products', name: 'Products' },
  { id: 'customers', name: 'Customers' },
  { id: 'invoices', name: 'Invoices' },
];

export default function DataImportPage() {
  const { user } = useUser();
  const [importing, setImporting] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState('');
  const [importResults, setImportResults] = useState<any>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!selectedCollection) {
      toast.error('Please select a collection first');
      return;
    }

    setImporting(true);
    setImportResults(null);

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      let imported = 0;
      let errors = 0;

      if (Array.isArray(data)) {
        // Array of objects
        for (const item of data) {
          try {
            if (item.id) {
              await setDoc(doc(db, selectedCollection, item.id), item);
            } else {
              await addDoc(collection(db, selectedCollection), item);
            }
            imported++;
          } catch (error: any) {
            console.error('Import error:', error);
            errors++;
          }
        }
      } else if (typeof data === 'object') {
        // Object with collection keys
        for (const [collectionId, items] of Object.entries(data)) {
          if (Array.isArray(items)) {
            for (const item of items) {
              try {
                if (item.id) {
                  await setDoc(doc(db, collectionId, item.id), item);
                } else {
                  await addDoc(collection(db, collectionId), item);
                }
                imported++;
              } catch (error: any) {
                errors++;
              }
            }
          }
        }
      }

      setImportResults({ imported, errors, total: imported + errors });
      toast.success(`Imported ${imported} records${errors > 0 ? `, ${errors} errors` : ''}`);
    } catch (error: any) {
      console.error('Import error:', error);
      toast.error(`Failed to import: ${error.message}`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Upload className="h-10 w-10 text-green-600" />
            Data Import
          </h1>
          <p className="text-gray-600 mt-2">Import data from JSON files</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Import Data</CardTitle>
            <CardDescription>Upload a JSON file to import data into Firestore</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Target Collection</Label>
              <select
                value={selectedCollection}
                onChange={(e) => setSelectedCollection(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
              >
                <option value="">Select collection...</option>
                {importableCollections.map(col => (
                  <option key={col.id} value={col.id}>{col.name}</option>
                ))}
              </select>
            </div>

            <div>
              <Label>JSON File</Label>
              <Input
                type="file"
                accept=".json"
                onChange={handleFileUpload}
                disabled={!selectedCollection || importing}
                className="cursor-pointer"
              />
              <p className="text-xs text-gray-500 mt-1">
                Upload a JSON file. Can be an array of objects or an object with collection keys.
              </p>
            </div>

            {importResults && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <span className="font-semibold">Import Complete</span>
                </div>
                <div className="space-y-1 text-sm">
                  <p>Total records: {importResults.total}</p>
                  <p className="text-green-600">Imported: {importResults.imported}</p>
                  {importResults.errors > 0 && (
                    <p className="text-red-600">Errors: {importResults.errors}</p>
                  )}
                </div>
              </div>
            )}

            {importing && (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
                <p className="mt-2 text-gray-600">Importing data...</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Import Format</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <p className="font-semibold mb-2">Format 1: Array of Objects</p>
                <pre className="bg-gray-100 p-3 rounded text-xs overflow-x-auto">
{`[
  { "id": "1", "name": "Item 1" },
  { "id": "2", "name": "Item 2" }
]`}
                </pre>
              </div>
              <div>
                <p className="font-semibold mb-2">Format 2: Object with Collection Keys</p>
                <pre className="bg-gray-100 p-3 rounded text-xs overflow-x-auto">
{`{
  "users": [
    { "id": "1", "email": "user@example.com" }
  ],
  "products": [
    { "id": "1", "name": "Product 1" }
  ]
}`}
                </pre>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

