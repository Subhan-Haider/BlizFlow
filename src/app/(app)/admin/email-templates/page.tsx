'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Mail, Plus, Edit, Trash2, Save, X } from 'lucide-react';

interface EmailTemplate {
  id?: string;
  name: string;
  subject: string;
  body: string;
  type: 'invoice' | 'welcome' | 'password-reset' | 'notification' | 'marketing' | 'other';
  variables?: string[];
}

export default function AdminEmailTemplatesPage() {
  const { user } = useUser();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [formData, setFormData] = useState<EmailTemplate>({
    name: '',
    subject: '',
    body: '',
    type: 'other',
    variables: [],
  });

  useEffect(() => {
    if (user) {
      loadTemplates();
    }
  }, [user]);

  const loadTemplates = async () => {
    try {
      const templatesRef = collection(db, 'emailTemplates');
      const snapshot = await getDocs(templatesRef);
      const templatesList: EmailTemplate[] = [];

      snapshot.forEach((doc) => {
        templatesList.push({
          id: doc.id,
          ...doc.data(),
        } as EmailTemplate);
      });

      setTemplates(templatesList);
    } catch (error: any) {
      console.error('Error loading templates:', error);
      toast.error('Failed to load email templates');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name || !formData.subject || !formData.body) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      if (editingTemplate?.id) {
        // Update existing template
        await updateDoc(doc(db, 'emailTemplates', editingTemplate.id), {
          ...formData,
          updatedAt: new Date(),
        });
        toast.success('Template updated successfully');
      } else {
        // Create new template
        await addDoc(collection(db, 'emailTemplates'), {
          ...formData,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        toast.success('Template created successfully');
      }

      setShowForm(false);
      setEditingTemplate(null);
      setFormData({
        name: '',
        subject: '',
        body: '',
        type: 'other',
        variables: [],
      });
      loadTemplates();
    } catch (error: any) {
      console.error('Error saving template:', error);
      toast.error('Failed to save template');
    }
  };

  const handleEdit = (template: EmailTemplate) => {
    setEditingTemplate(template);
    setFormData(template);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return;

    try {
      await deleteDoc(doc(db, 'emailTemplates', id));
      toast.success('Template deleted successfully');
      loadTemplates();
    } catch (error: any) {
      console.error('Error deleting template:', error);
      toast.error('Failed to delete template');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingTemplate(null);
    setFormData({
      name: '',
      subject: '',
      body: '',
      type: 'other',
      variables: [],
    });
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Email Templates</h1>
            <p className="text-gray-600 mt-1">Manage email templates for automated emails</p>
          </div>
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Template
          </Button>
        </div>

        {showForm && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>{editingTemplate ? 'Edit Template' : 'Create New Template'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Template Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Welcome Email"
                  />
                </div>
                <div>
                  <Label htmlFor="type">Template Type</Label>
                  <select
                    id="type"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="invoice">Invoice</option>
                    <option value="welcome">Welcome</option>
                    <option value="password-reset">Password Reset</option>
                    <option value="notification">Notification</option>
                    <option value="marketing">Marketing</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <Label htmlFor="subject">Email Subject</Label>
                <Input
                  id="subject"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="Welcome to BlizFlow!"
                />
              </div>
              <div>
                <Label htmlFor="body">Email Body (HTML supported)</Label>
                <Textarea
                  id="body"
                  value={formData.body}
                  onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                  placeholder="<h1>Welcome!</h1><p>Thank you for joining...</p>"
                  rows={10}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Use variables like {'{{name}}'}, {'{{email}}'}, {'{{invoiceNumber}}'} etc.
                </p>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSave}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Template
                </Button>
                <Button variant="outline" onClick={handleCancel}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => (
            <Card key={template.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{template.name}</CardTitle>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(template)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(template.id!)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>
                <CardDescription>
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                    {template.type}
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm font-semibold mb-2">{template.subject}</p>
                <p className="text-xs text-gray-600 line-clamp-3">
                  {template.body.replace(/<[^>]*>/g, '').substring(0, 100)}...
                </p>
              </CardContent>
            </Card>
          ))}
          {templates.length === 0 && !loading && (
            <div className="col-span-full text-center py-12 text-gray-500">
              <Mail className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No email templates yet</p>
              <Button onClick={() => setShowForm(true)} className="mt-4" variant="outline">
                Create Your First Template
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

