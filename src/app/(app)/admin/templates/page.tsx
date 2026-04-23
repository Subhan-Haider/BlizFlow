'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, getDocs, doc, setDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { FileText, Plus, Edit, Trash2, Save, X, Copy } from 'lucide-react';

interface Template {
  id: string;
  name: string;
  category: string;
  content: string;
  variables?: string[];
  createdAt: any;
}

const templateCategories = [
  'invoice', 'email', 'sms', 'notification', 'report', 'contract', 'quote', 'receipt'
];

export default function TemplatesPage() {
  const { user } = useUser();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'email',
    content: '',
    variables: [] as string[],
  });

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const templatesRef = collection(db, 'templates');
      const q = query(templatesRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      
      const templatesData: Template[] = [];
      snapshot.forEach((doc) => {
        templatesData.push({
          id: doc.id,
          ...doc.data(),
        } as Template);
      });
      
      setTemplates(templatesData);
    } catch (error: any) {
      console.error('Error loading templates:', error);
      toast.error('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.content.trim()) {
      toast.error('Name and content are required');
      return;
    }

    try {
      const templateData = {
        ...formData,
        createdAt: editingId ? templates.find(t => t.id === editingId)?.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (editingId) {
        await setDoc(doc(db, 'templates', editingId), templateData);
        toast.success('Template updated successfully');
      } else {
        const newDoc = doc(collection(db, 'templates'));
        await setDoc(newDoc, templateData);
        toast.success('Template created successfully');
      }

      setShowCreate(false);
      setEditingId(null);
      setFormData({ name: '', category: 'email', content: '', variables: [] });
      loadTemplates();
    } catch (error: any) {
      toast.error('Failed to save template');
    }
  };

  const duplicateTemplate = async (template: Template) => {
    try {
      const newDoc = doc(collection(db, 'templates'));
      await setDoc(newDoc, {
        ...template,
        name: `${template.name} (Copy)`,
        createdAt: new Date().toISOString(),
      });
      toast.success('Template duplicated');
      loadTemplates();
    } catch (error: any) {
      toast.error('Failed to duplicate template');
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <FileText className="h-10 w-10 text-blue-600" />
              Templates
            </h1>
            <p className="text-gray-600 mt-2">Manage document and message templates</p>
          </div>
          <Button onClick={() => {
            setShowCreate(true);
            setEditingId(null);
            setFormData({ name: '', category: 'email', content: '', variables: [] });
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Create Template
          </Button>
        </div>

        {showCreate && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{editingId ? 'Edit Template' : 'Create New Template'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Template Name *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Invoice Template"
                  />
                </div>
                <div>
                  <Label>Category</Label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    {templateCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <Label>Template Content *</Label>
                <Textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Template content with {{variables}}..."
                  rows={10}
                  className="font-mono text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Use {'{{variable}}'} for dynamic content
                </p>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSave}>
                  <Save className="h-4 w-4 mr-2" />
                  Save
                </Button>
                <Button variant="outline" onClick={() => {
                  setShowCreate(false);
                  setEditingId(null);
                }}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            <div className="col-span-3 text-center py-8">Loading templates...</div>
          ) : templates.length === 0 ? (
            <div className="col-span-3 text-center py-8 text-gray-500">No templates found. Create your first template.</div>
          ) : (
            templates.map((template) => (
              <Card key={template.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{template.name}</CardTitle>
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                      {template.category}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-3">
                    {template.content.substring(0, 100)}...
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => {
                      setEditingId(template.id);
                      setFormData({
                        name: template.name,
                        category: template.category,
                        content: template.content,
                        variables: template.variables || [],
                      });
                      setShowCreate(true);
                    }}>
                      <Edit className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => duplicateTemplate(template)}>
                      <Copy className="h-4 w-4 mr-1" />
                      Duplicate
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => {
                      deleteDoc(doc(db, 'templates', template.id));
                      toast.success('Template deleted');
                      loadTemplates();
                    }}>
                      <Trash2 className="h-4 w-4 mr-1" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

