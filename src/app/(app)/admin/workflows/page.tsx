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
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Workflow, Plus, Play, Pause, Trash2, Edit, Save, X } from 'lucide-react';

interface WorkflowRule {
  id: string;
  name: string;
  description: string;
  trigger: string;
  conditions: any[];
  actions: any[];
  enabled: boolean;
  createdAt: any;
}

export default function WorkflowsPage() {
  const { user } = useUser();
  const [workflows, setWorkflows] = useState<WorkflowRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    trigger: 'event',
    conditions: [] as any[],
    actions: [] as any[],
    enabled: true,
  });

  const triggers = [
    { value: 'event', label: 'On Event' },
    { value: 'schedule', label: 'Scheduled' },
    { value: 'webhook', label: 'Webhook' },
    { value: 'condition', label: 'Condition Met' },
  ];

  const actions = [
    { value: 'email', label: 'Send Email' },
    { value: 'sms', label: 'Send SMS' },
    { value: 'notification', label: 'Push Notification' },
    { value: 'update', label: 'Update Record' },
    { value: 'create', label: 'Create Record' },
    { value: 'webhook', label: 'Call Webhook' },
  ];

  useEffect(() => {
    loadWorkflows();
  }, []);

  const loadWorkflows = async () => {
    setLoading(true);
    try {
      const workflowsRef = collection(db, 'workflows');
      const q = query(workflowsRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      
      const workflowsData: WorkflowRule[] = [];
      snapshot.forEach((doc) => {
        workflowsData.push({
          id: doc.id,
          ...doc.data(),
        } as WorkflowRule);
      });
      
      setWorkflows(workflowsData);
    } catch (error: any) {
      console.error('Error loading workflows:', error);
      toast.error('Failed to load workflows');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error('Workflow name is required');
      return;
    }

    try {
      const workflowData = {
        ...formData,
        createdAt: editingId ? workflows.find(w => w.id === editingId)?.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (editingId) {
        await setDoc(doc(db, 'workflows', editingId), workflowData);
        toast.success('Workflow updated successfully');
      } else {
        const newDoc = doc(collection(db, 'workflows'));
        await setDoc(newDoc, workflowData);
        toast.success('Workflow created successfully');
      }

      setShowCreate(false);
      setEditingId(null);
      setFormData({ name: '', description: '', trigger: 'event', conditions: [], actions: [], enabled: true });
      loadWorkflows();
    } catch (error: any) {
      toast.error('Failed to save workflow');
    }
  };

  const toggleWorkflow = async (id: string, enabled: boolean) => {
    try {
      await setDoc(doc(db, 'workflows', id), { enabled: !enabled }, { merge: true });
      toast.success(`Workflow ${!enabled ? 'enabled' : 'disabled'}`);
      loadWorkflows();
    } catch (error: any) {
      toast.error('Failed to toggle workflow');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this workflow?')) return;

    try {
      await deleteDoc(doc(db, 'workflows', id));
      toast.success('Workflow deleted successfully');
      loadWorkflows();
    } catch (error: any) {
      toast.error('Failed to delete workflow');
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <Workflow className="h-10 w-10 text-purple-600" />
              Automation Workflows
            </h1>
            <p className="text-gray-600 mt-2">Create automated workflows and triggers</p>
          </div>
          <Button onClick={() => {
            setShowCreate(true);
            setEditingId(null);
            setFormData({ name: '', description: '', trigger: 'event', conditions: [], actions: [], enabled: true });
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Create Workflow
          </Button>
        </div>

        {showCreate && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{editingId ? 'Edit Workflow' : 'Create New Workflow'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Workflow Name *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Welcome New User, Low Stock Alert"
                />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe what this workflow does..."
                  rows={3}
                />
              </div>
              <div>
                <Label>Trigger Type</Label>
                <select
                  value={formData.trigger}
                  onChange={(e) => setFormData({ ...formData, trigger: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  {triggers.map(trigger => (
                    <option key={trigger.value} value={trigger.value}>{trigger.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.enabled}
                  onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
                />
                <Label>Enabled</Label>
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {loading ? (
            <div className="col-span-2 text-center py-8">Loading workflows...</div>
          ) : workflows.length === 0 ? (
            <div className="col-span-2 text-center py-8 text-gray-500">No workflows found. Create your first workflow.</div>
          ) : (
            workflows.map((workflow) => (
              <Card key={workflow.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{workflow.name}</CardTitle>
                    <div className="flex items-center gap-2">
                      {workflow.enabled ? (
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded flex items-center gap-1">
                          <Play className="h-3 w-3" />
                          Active
                        </span>
                      ) : (
                        <span className="text-xs bg-gray-100 text-gray-800 px-2 py-1 rounded flex items-center gap-1">
                          <Pause className="h-3 w-3" />
                          Paused
                        </span>
                      )}
                    </div>
                  </div>
                  <CardDescription>{workflow.description || 'No description'}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-sm"><strong>Trigger:</strong> {workflow.trigger}</p>
                    <p className="text-sm"><strong>Actions:</strong> {workflow.actions?.length || 0}</p>
                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleWorkflow(workflow.id, workflow.enabled)}
                      >
                        {workflow.enabled ? (
                          <>
                            <Pause className="h-4 w-4 mr-1" />
                            Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4 mr-1" />
                            Activate
                          </>
                        )}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => {
                        setEditingId(workflow.id);
                        setFormData({
                          name: workflow.name,
                          description: workflow.description,
                          trigger: workflow.trigger,
                          conditions: workflow.conditions || [],
                          actions: workflow.actions || [],
                          enabled: workflow.enabled,
                        });
                        setShowCreate(true);
                      }}>
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDelete(workflow.id)}>
                        <Trash2 className="h-4 w-4 mr-1" />
                        Delete
                      </Button>
                    </div>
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

