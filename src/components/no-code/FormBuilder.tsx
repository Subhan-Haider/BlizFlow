'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import formBuilderService, { Form, FormField, FieldType } from '@/services/formBuilderService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Plus, Trash2, Edit, Save, GripVertical, Eye, Copy, X, CheckCircle2, FileText } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function FormBuilderTab() {
  const { user } = useUser();
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedForm, setSelectedForm] = useState<Form | null>(null);
  const [showFormEditor, setShowFormEditor] = useState(false);
  const [showSubmissions, setShowSubmissions] = useState(false);

  useEffect(() => {
    loadForms();
  }, []);

  const loadForms = async () => {
    setLoading(true);
    try {
      const allForms = await formBuilderService.getAllForms();
      setForms(allForms);
    } catch (error) {
      console.error('Error loading forms:', error);
      toast.error('Failed to load forms');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateForm = () => {
    if (!user) return;
    const newForm: Form = {
      name: 'New Form',
      description: '',
      fields: [],
      settings: {
        submitButtonText: 'Submit',
        successMessage: 'Thank you! Your submission has been received.',
        storeSubmissions: true,
        emailNotifications: false,
      },
      published: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: user.uid,
    };
    setSelectedForm(newForm);
    setShowFormEditor(true);
  };

  const handleSaveForm = async (form: Form) => {
    if (!user) return;
    try {
      const result = await formBuilderService.saveForm({
        ...form,
        createdBy: user.uid,
      });
      if (result.success) {
        toast.success('Form saved successfully!');
        setShowFormEditor(false);
        setSelectedForm(null);
        loadForms();
      } else {
        toast.error(result.error || 'Failed to save form');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save form');
    }
  };

  const handleDeleteForm = async (formId: string) => {
    if (!confirm('Are you sure you want to delete this form?')) return;
    try {
      const result = await formBuilderService.deleteForm(formId);
      if (result.success) {
        toast.success('Form deleted successfully!');
        loadForms();
      } else {
        toast.error(result.error || 'Failed to delete form');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete form');
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading forms...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Form Builder (No Code)</CardTitle>
              <CardDescription>Create custom forms without coding</CardDescription>
            </div>
            <Button onClick={handleCreateForm}>
              <Plus className="h-4 w-4 mr-2" />
              Create Form
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {forms.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No forms yet. Create your first form.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {forms.map((form) => (
                <Card key={form.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{form.name}</CardTitle>
                      {form.published ? (
                        <Badge className="bg-green-100 text-green-800">Published</Badge>
                      ) : (
                        <Badge variant="outline">Draft</Badge>
                      )}
                    </div>
                    <CardDescription>{form.description || 'No description'}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                      <span>{form.fields.length} fields</span>
                      <span>{form.settings.storeSubmissions ? 'Stores submissions' : 'No storage'}</span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setSelectedForm(form);
                          setShowFormEditor(true);
                        }}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedForm(form);
                          setShowSubmissions(true);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteForm(form.id!)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {showFormEditor && selectedForm && (
        <FormEditor
          form={selectedForm}
          onClose={() => {
            setShowFormEditor(false);
            setSelectedForm(null);
          }}
          onSave={handleSaveForm}
        />
      )}

      {showSubmissions && selectedForm && (
        <FormSubmissionsDialog
          formId={selectedForm.id!}
          onClose={() => {
            setShowSubmissions(false);
            setSelectedForm(null);
          }}
        />
      )}
    </div>
  );
}

function FormEditor({ form, onClose, onSave }: { form: Form; onClose: () => void; onSave: (form: Form) => void }) {
  const [formData, setFormData] = useState<Form>(form);
  const [selectedField, setSelectedField] = useState<FormField | null>(null);
  const [draggedField, setDraggedField] = useState<string | null>(null);

  const fieldTypes: { value: FieldType; label: string; icon: string }[] = [
    { value: 'text', label: 'Text Input', icon: '📝' },
    { value: 'email', label: 'Email', icon: '📧' },
    { value: 'number', label: 'Number', icon: '🔢' },
    { value: 'textarea', label: 'Textarea', icon: '📄' },
    { value: 'select', label: 'Dropdown', icon: '📋' },
    { value: 'checkbox', label: 'Checkbox', icon: '☑️' },
    { value: 'radio', label: 'Radio', icon: '🔘' },
    { value: 'date', label: 'Date', icon: '📅' },
    { value: 'file', label: 'File Upload', icon: '📎' },
    { value: 'rating', label: 'Rating', icon: '⭐' },
  ];

  const addField = (type: FieldType) => {
    const newField: FormField = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      label: `New ${type} field`,
      required: false,
      order: formData.fields.length,
      width: 'full',
    };
    if (type === 'select' || type === 'radio' || type === 'checkbox') {
      newField.options = ['Option 1', 'Option 2'];
    }
    setFormData({
      ...formData,
      fields: [...formData.fields, newField],
    });
    setSelectedField(newField);
  };

  const updateField = (fieldId: string, updates: Partial<FormField>) => {
    setFormData({
      ...formData,
      fields: formData.fields.map(f => f.id === fieldId ? { ...f, ...updates } : f),
    });
  };

  const deleteField = (fieldId: string) => {
    setFormData({
      ...formData,
      fields: formData.fields.filter(f => f.id !== fieldId),
    });
    if (selectedField?.id === fieldId) {
      setSelectedField(null);
    }
  };

  const moveField = (fieldId: string, direction: 'up' | 'down') => {
    const index = formData.fields.findIndex(f => f.id === fieldId);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === formData.fields.length - 1) return;

    const newFields = [...formData.fields];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newFields[index], newFields[targetIndex]] = [newFields[targetIndex], newFields[index]];
    
    setFormData({
      ...formData,
      fields: newFields.map((f, i) => ({ ...f, order: i })),
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-lg max-w-7xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex-1">
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Form Name"
              className="text-2xl font-bold border-0 p-0 mb-2"
            />
            <Textarea
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Form Description"
              className="border-0 p-0"
              rows={1}
            />
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch
                checked={formData.published}
                onCheckedChange={(checked) => setFormData({ ...formData, published: checked })}
              />
              <Label>Published</Label>
            </div>
            <Button onClick={() => onSave(formData)}>
              <Save className="h-4 w-4 mr-2" />
              Save Form
            </Button>
            <Button variant="outline" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-6 p-6">
          {/* Field Types Sidebar */}
          <div className="col-span-1 border-r pr-4">
            <h3 className="font-semibold mb-4">Add Fields</h3>
            <div className="space-y-2">
              {fieldTypes.map((type) => (
                <Button
                  key={type.value}
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => addField(type.value)}
                >
                  <span className="mr-2">{type.icon}</span>
                  {type.label}
                </Button>
              ))}
            </div>

            {/* Form Settings */}
            <div className="mt-8">
              <h3 className="font-semibold mb-4">Form Settings</h3>
              <div className="space-y-4">
                <div>
                  <Label>Submit Button Text</Label>
                  <Input
                    value={formData.settings.submitButtonText}
                    onChange={(e) => setFormData({
                      ...formData,
                      settings: { ...formData.settings, submitButtonText: e.target.value },
                    })}
                  />
                </div>
                <div>
                  <Label>Success Message</Label>
                  <Textarea
                    value={formData.settings.successMessage}
                    onChange={(e) => setFormData({
                      ...formData,
                      settings: { ...formData.settings, successMessage: e.target.value },
                    })}
                    rows={3}
                  />
                </div>
                <div>
                  <Label>Redirect URL (optional)</Label>
                  <Input
                    value={formData.settings.redirectUrl || ''}
                    onChange={(e) => setFormData({
                      ...formData,
                      settings: { ...formData.settings, redirectUrl: e.target.value },
                    })}
                    placeholder="/thank-you"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.settings.storeSubmissions}
                    onCheckedChange={(checked) => setFormData({
                      ...formData,
                      settings: { ...formData.settings, storeSubmissions: checked },
                    })}
                  />
                  <Label>Store Submissions</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.settings.emailNotifications || false}
                    onCheckedChange={(checked) => setFormData({
                      ...formData,
                      settings: { ...formData.settings, emailNotifications: checked },
                    })}
                  />
                  <Label>Email Notifications</Label>
                </div>
                {formData.settings.emailNotifications && (
                  <div>
                    <Label>Notification Email</Label>
                    <Input
                      value={formData.settings.notificationEmail || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        settings: { ...formData.settings, notificationEmail: e.target.value },
                      })}
                      type="email"
                      placeholder="admin@example.com"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Form Preview */}
          <div className="col-span-2 border-r pr-4">
            <h3 className="font-semibold mb-4">Form Preview</h3>
            <div className="space-y-4 bg-gray-50 p-6 rounded-lg">
              {formData.fields.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <p>No fields yet. Add fields from the sidebar.</p>
                </div>
              ) : (
                formData.fields.map((field) => (
                  <div
                    key={field.id}
                    className={`bg-white p-4 rounded border-2 ${
                      selectedField?.id === field.id ? 'border-blue-500' : 'border-gray-200'
                    } cursor-pointer`}
                    onClick={() => setSelectedField(field)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Label className="font-semibold">
                        {field.label}
                        {field.required && <span className="text-red-500 ml-1">*</span>}
                      </Label>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(field.id, 'up');
                          }}
                        >
                          ↑
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveField(field.id, 'down');
                          }}
                        >
                          ↓
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteField(field.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    {renderFieldPreview(field)}
                  </div>
                ))
              )}
              <Button className="w-full mt-4">
                {formData.settings.submitButtonText}
              </Button>
            </div>
          </div>

          {/* Field Properties */}
          <div className="col-span-1">
            <h3 className="font-semibold mb-4">Field Properties</h3>
            {selectedField ? (
              <div className="space-y-4">
                <div>
                  <Label>Field Label</Label>
                  <Input
                    value={selectedField.label}
                    onChange={(e) => updateField(selectedField.id, { label: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Placeholder</Label>
                  <Input
                    value={selectedField.placeholder || ''}
                    onChange={(e) => updateField(selectedField.id, { placeholder: e.target.value })}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={selectedField.required}
                    onCheckedChange={(checked) => updateField(selectedField.id, { required: checked })}
                  />
                  <Label>Required</Label>
                </div>
                <div>
                  <Label>Width</Label>
                  <Select
                    value={selectedField.width || 'full'}
                    onValueChange={(value: 'full' | 'half' | 'third' | 'quarter') =>
                      updateField(selectedField.id, { width: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="full">Full Width</SelectItem>
                      <SelectItem value="half">Half Width</SelectItem>
                      <SelectItem value="third">Third Width</SelectItem>
                      <SelectItem value="quarter">Quarter Width</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {(selectedField.type === 'select' || selectedField.type === 'radio' || selectedField.type === 'checkbox') && (
                  <div>
                    <Label>Options (one per line)</Label>
                    <Textarea
                      value={selectedField.options?.join('\n') || ''}
                      onChange={(e) => updateField(selectedField.id, {
                        options: e.target.value.split('\n').filter(o => o.trim()),
                      })}
                      rows={5}
                    />
                  </div>
                )}
              </div>
            ) : (
              <p className="text-gray-400 text-sm">Select a field to edit properties</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function renderFieldPreview(field: FormField) {
  switch (field.type) {
    case 'text':
    case 'email':
    case 'number':
    case 'date':
      return <Input type={field.type} placeholder={field.placeholder} disabled />;
    case 'textarea':
      return <Textarea placeholder={field.placeholder} disabled rows={3} />;
    case 'select':
      return (
        <Select disabled>
          <SelectTrigger>
            <SelectValue placeholder={field.placeholder || 'Select...'} />
          </SelectTrigger>
          <SelectContent>
            {field.options?.map((opt, i) => (
              <SelectItem key={i} value={opt}>{opt}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case 'radio':
      return (
        <div className="space-y-2">
          {field.options?.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="radio" disabled />
              <Label>{opt}</Label>
            </div>
          ))}
        </div>
      );
    case 'checkbox':
      return (
        <div className="space-y-2">
          {field.options?.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="checkbox" disabled />
              <Label>{opt}</Label>
            </div>
          ))}
        </div>
      );
    case 'file':
      return <Input type="file" disabled />;
    case 'rating':
      return <div className="flex gap-1">⭐⭐⭐⭐⭐</div>;
    default:
      return <Input placeholder={field.placeholder} disabled />;
  }
}

function FormSubmissionsDialog({ formId, onClose }: { formId: string; onClose: () => void }) {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSubmissions();
  }, [formId]);

  const loadSubmissions = async () => {
    setLoading(true);
    try {
      const data = await formBuilderService.getFormSubmissions(formId);
      setSubmissions(data);
    } catch (error) {
      console.error('Error loading submissions:', error);
      toast.error('Failed to load submissions');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Form Submissions</DialogTitle>
          <DialogDescription>View all submissions for this form</DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="text-center py-8">Loading submissions...</div>
        ) : submissions.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No submissions yet</div>
        ) : (
          <div className="space-y-4">
            {submissions.map((submission, index) => (
              <Card key={submission.id || index}>
                <CardHeader>
                  <CardTitle className="text-sm">
                    Submission #{index + 1} - {submission.submittedAt?.toDate?.()?.toLocaleString() || 'Unknown date'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {Object.entries(submission.data || {}).map(([key, value]) => (
                      <div key={key} className="flex">
                        <span className="font-semibold w-32">{key}:</span>
                        <span className="flex-1">{String(value)}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

