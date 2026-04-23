'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import {
  Database,
  Plus,
  Trash2,
  Save,
  Edit,
  Tag,
} from 'lucide-react';

interface CustomField {
  id: string;
  table: 'clients' | 'invoices' | 'projects';
  name: string;
  type: 'text' | 'number' | 'email' | 'date' | 'select' | 'textarea';
  required: boolean;
  options?: string[]; // For select type
}

export default function DatabaseEditorPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedTable, setSelectedTable] = useState<'clients' | 'invoices' | 'projects'>('clients');
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [newField, setNewField] = useState({
    name: '',
    type: 'text' as 'text' | 'number' | 'email' | 'date' | 'select' | 'textarea',
    required: false,
    options: [] as string[],
  });

  useEffect(() => {
    loadFields();
  }, [selectedTable]);

  const loadFields = async () => {
    try {
      const fieldsRef = collection(db, 'customFields');
      const snapshot = await getDocs(fieldsRef);
      
      const fields: CustomField[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data.table === selectedTable) {
          fields.push({ id: doc.id, ...data } as CustomField);
        }
      });
      
      setCustomFields(fields);
    } catch (error: any) {
      console.error('Error loading fields:', error);
    } finally {
      setLoading(false);
    }
  };

  const addField = async () => {
    if (!newField.name.trim()) {
      toast.error('Field name is required');
      return;
    }

    setSaving(true);
    try {
      const fieldData: CustomField = {
        id: '',
        table: selectedTable,
        name: newField.name,
        type: newField.type,
        required: newField.required,
        options: newField.type === 'select' ? newField.options : undefined,
      };

      const newDoc = doc(collection(db, 'customFields'));
      await setDoc(newDoc, { ...fieldData, id: newDoc.id });

      toast.success('Custom field added');
      setNewField({ name: '', type: 'text', required: false, options: [] });
      loadFields();
    } catch (error: any) {
      toast.error('Failed to add field');
    } finally {
      setSaving(false);
    }
  };

  const deleteField = async (id: string) => {
    if (!confirm('Delete this custom field?')) return;

    try {
      await setDoc(doc(db, 'customFields', id), { deleted: true }, { merge: true });
      toast.success('Field deleted');
      loadFields();
    } catch (error: any) {
      toast.error('Failed to delete field');
    }
  };

  const fieldTypes = [
    { value: 'text', label: 'Text' },
    { value: 'number', label: 'Number' },
    { value: 'email', label: 'Email' },
    { value: 'date', label: 'Date' },
    { value: 'select', label: 'Dropdown' },
    { value: 'textarea', label: 'Text Area' },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading database editor...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Database className="h-10 w-10 text-green-600" />
            Database Table Editor
          </h1>
          <p className="text-gray-600 mt-2">Add custom fields to clients, invoices, and projects</p>
        </div>

        <div className="mb-6">
          <Label>Select Table</Label>
          <div className="flex gap-2 mt-2">
            {(['clients', 'invoices', 'projects'] as const).map((table) => (
              <Button
                key={table}
                variant={selectedTable === table ? 'default' : 'outline'}
                onClick={() => setSelectedTable(table)}
              >
                {table.charAt(0).toUpperCase() + table.slice(1)}
              </Button>
            ))}
          </div>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Add Custom Field</CardTitle>
            <CardDescription>Add a new field to the {selectedTable} table</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Field Name</Label>
                <Input
                  value={newField.name}
                  onChange={(e) => setNewField({ ...newField, name: e.target.value })}
                  placeholder="e.g., Client Industry"
                />
              </div>
              <div>
                <Label>Field Type</Label>
                <select
                  value={newField.type}
                  onChange={(e) => setNewField({ ...newField, type: e.target.value as any })}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  {fieldTypes.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>
            </div>
            {newField.type === 'select' && (
              <div>
                <Label>Options (comma-separated)</Label>
                <Input
                  value={newField.options.join(', ')}
                  onChange={(e) => setNewField({
                    ...newField,
                    options: e.target.value.split(',').map(s => s.trim()).filter(s => s),
                  })}
                  placeholder="e.g., Technology, Finance, Healthcare"
                />
              </div>
            )}
            <div className="flex items-center gap-2">
              <Switch
                checked={newField.required}
                onCheckedChange={(checked) => setNewField({ ...newField, required: checked })}
              />
              <Label>Required Field</Label>
            </div>
            <Button onClick={addField} disabled={saving}>
              <Plus className="h-4 w-4 mr-2" />
              {saving ? 'Adding...' : 'Add Field'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Custom Fields for {selectedTable.charAt(0).toUpperCase() + selectedTable.slice(1)}</CardTitle>
            <CardDescription>Manage custom fields in this table</CardDescription>
          </CardHeader>
          <CardContent>
            {customFields.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No custom fields yet. Add your first field above.</div>
            ) : (
              <div className="space-y-2">
                {customFields.map((field) => (
                  <div key={field.id} className="p-4 border rounded-lg flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{field.name}</span>
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">{field.type}</span>
                        {field.required && (
                          <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs">Required</span>
                        )}
                      </div>
                      {field.options && (
                        <p className="text-sm text-gray-500 mt-1">Options: {field.options.join(', ')}</p>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteField(field.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

