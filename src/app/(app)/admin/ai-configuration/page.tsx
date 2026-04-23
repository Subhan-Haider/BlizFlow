'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  Brain,
  Settings,
  FileText,
  Users,
  BarChart3,
  CheckSquare,
  Zap,
  BookOpen,
  User,
  Save,
  Plus,
  Trash2,
  Edit,
} from 'lucide-react';

interface AIConfig {
  behavior: {
    level: 'conservative' | 'balanced' | 'creative';
    temperature: number; // 0-1
    tone: 'professional' | 'friendly' | 'casual' | 'formal';
  };
  autoGeneration: {
    invoices: boolean;
    clientSummaries: boolean;
    reports: boolean;
    tasks: boolean;
  };
  promptTemplates: Array<{
    id: string;
    name: string;
    type: 'invoice' | 'summary' | 'report' | 'task' | 'custom';
    template: string;
  }>;
  automations: Array<{
    id: string;
    name: string;
    trigger: string;
    action: string;
    enabled: boolean;
  }>;
  knowledgeBase: {
    enabled: boolean;
    documents: Array<{
      id: string;
      name: string;
      content: string;
    }>;
  };
  personalization: {
    enabled: boolean;
    userPreferences: boolean;
    learningEnabled: boolean;
  };
}

export default function AIConfigurationPage() {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('behavior');
  
  const [config, setConfig] = useState<AIConfig>({
    behavior: {
      level: 'balanced',
      temperature: 0.7,
      tone: 'professional',
    },
    autoGeneration: {
      invoices: false,
      clientSummaries: false,
      reports: false,
      tasks: false,
    },
    promptTemplates: [],
    automations: [],
    knowledgeBase: {
      enabled: false,
      documents: [],
    },
    personalization: {
      enabled: false,
      userPreferences: false,
      learningEnabled: false,
    },
  });

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const configRef = doc(db, 'systemSettings', 'aiConfiguration');
      const configDoc = await getDoc(configRef);
      
      if (configDoc.exists()) {
        setConfig({ ...config, ...configDoc.data() });
      }
    } catch (error: any) {
      console.error('Error loading config:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async () => {
    setSaving(true);
    try {
      const configRef = doc(db, 'systemSettings', 'aiConfiguration');
      await setDoc(configRef, {
        ...config,
        updatedAt: new Date().toISOString(),
      });
      
      toast.success('AI configuration saved successfully');
    } catch (error: any) {
      toast.error('Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'behavior', label: 'AI Behavior', icon: Brain },
    { id: 'generation', label: 'Auto-Generation', icon: Zap },
    { id: 'templates', label: 'Prompt Templates', icon: FileText },
    { id: 'automations', label: 'AI Automations', icon: Zap },
    { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
    { id: 'personalization', label: 'Personalization', icon: User },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">Loading AI configuration...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Brain className="h-10 w-10 text-purple-600" />
            Custom AI Model Configuration
          </h1>
          <p className="text-gray-600 mt-2">Configure AI behavior, auto-generation, and personalization</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b overflow-x-auto">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-purple-600 text-purple-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* AI Behavior Tab */}
        {activeTab === 'behavior' && (
          <Card>
            <CardHeader>
              <CardTitle>AI Behavior Settings</CardTitle>
              <CardDescription>Adjust AI behavior level, temperature, and tone</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label>Behavior Level</Label>
                <select
                  value={config.behavior.level}
                  onChange={(e) => setConfig({
                    ...config,
                    behavior: { ...config.behavior, level: e.target.value as any },
                  })}
                  className="w-full px-3 py-2 border rounded-md mt-1"
                >
                  <option value="conservative">Conservative (More accurate, less creative)</option>
                  <option value="balanced">Balanced (Recommended)</option>
                  <option value="creative">Creative (More varied, less predictable)</option>
                </select>
              </div>

              <div>
                <Label>Temperature: {config.behavior.temperature}</Label>
                <Input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={config.behavior.temperature}
                  onChange={(e) => setConfig({
                    ...config,
                    behavior: { ...config.behavior, temperature: parseFloat(e.target.value) },
                  })}
                  className="mt-1"
                />
                <p className="text-xs text-gray-500 mt-1">Lower = More focused, Higher = More creative</p>
              </div>

              <div>
                <Label>Tone of Voice</Label>
                <select
                  value={config.behavior.tone}
                  onChange={(e) => setConfig({
                    ...config,
                    behavior: { ...config.behavior, tone: e.target.value as any },
                  })}
                  className="w-full px-3 py-2 border rounded-md mt-1"
                >
                  <option value="professional">Professional</option>
                  <option value="friendly">Friendly</option>
                  <option value="casual">Casual</option>
                  <option value="formal">Formal</option>
                </select>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Auto-Generation Tab */}
        {activeTab === 'generation' && (
          <Card>
            <CardHeader>
              <CardTitle>AI Auto-Generation</CardTitle>
              <CardDescription>Enable AI to automatically generate content</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-blue-600" />
                  <div>
                    <Label>Auto-Generate Invoices</Label>
                    <p className="text-sm text-gray-500">AI creates invoices automatically</p>
                  </div>
                </div>
                <Switch
                  checked={config.autoGeneration.invoices}
                  onCheckedChange={(checked) => setConfig({
                    ...config,
                    autoGeneration: { ...config.autoGeneration, invoices: checked },
                  })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-green-600" />
                  <div>
                    <Label>Auto-Generate Client Summaries</Label>
                    <p className="text-sm text-gray-500">AI creates client summaries automatically</p>
                  </div>
                </div>
                <Switch
                  checked={config.autoGeneration.clientSummaries}
                  onCheckedChange={(checked) => setConfig({
                    ...config,
                    autoGeneration: { ...config.autoGeneration, clientSummaries: checked },
                  })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <BarChart3 className="h-5 w-5 text-purple-600" />
                  <div>
                    <Label>Auto-Generate Reports</Label>
                    <p className="text-sm text-gray-500">AI creates reports automatically</p>
                  </div>
                </div>
                <Switch
                  checked={config.autoGeneration.reports}
                  onCheckedChange={(checked) => setConfig({
                    ...config,
                    autoGeneration: { ...config.autoGeneration, reports: checked },
                  })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CheckSquare className="h-5 w-5 text-orange-600" />
                  <div>
                    <Label>Auto-Generate Tasks</Label>
                    <p className="text-sm text-gray-500">AI creates tasks automatically</p>
                  </div>
                </div>
                <Switch
                  checked={config.autoGeneration.tasks}
                  onCheckedChange={(checked) => setConfig({
                    ...config,
                    autoGeneration: { ...config.autoGeneration, tasks: checked },
                  })}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Prompt Templates Tab */}
        {activeTab === 'templates' && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Prompt Templates</CardTitle>
                  <CardDescription>Create and manage AI prompt templates</CardDescription>
                </div>
                <Button onClick={() => {
                  const newTemplate = {
                    id: Math.random().toString(36).substr(2, 9),
                    name: 'New Template',
                    type: 'custom' as any,
                    template: '',
                  };
                  setConfig({
                    ...config,
                    promptTemplates: [...config.promptTemplates, newTemplate],
                  });
                }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Template
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {config.promptTemplates.map((template) => (
                <Card key={template.id}>
                  <CardContent className="pt-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <Input
                        value={template.name}
                        onChange={(e) => {
                          const updated = config.promptTemplates.map(t =>
                            t.id === template.id ? { ...t, name: e.target.value } : t
                          );
                          setConfig({ ...config, promptTemplates: updated });
                        }}
                        placeholder="Template Name"
                      />
                      <select
                        value={template.type}
                        onChange={(e) => {
                          const updated = config.promptTemplates.map(t =>
                            t.id === template.id ? { ...t, type: e.target.value as any } : t
                          );
                          setConfig({ ...config, promptTemplates: updated });
                        }}
                        className="px-3 py-2 border rounded-md ml-2"
                      >
                        <option value="invoice">Invoice</option>
                        <option value="summary">Summary</option>
                        <option value="report">Report</option>
                        <option value="task">Task</option>
                        <option value="custom">Custom</option>
                      </select>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setConfig({
                            ...config,
                            promptTemplates: config.promptTemplates.filter(t => t.id !== template.id),
                          });
                        }}
                        className="ml-2"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <Textarea
                      value={template.template}
                      onChange={(e) => {
                        const updated = config.promptTemplates.map(t =>
                          t.id === template.id ? { ...t, template: e.target.value } : t
                        );
                        setConfig({ ...config, promptTemplates: updated });
                      }}
                      rows={5}
                      placeholder="Enter prompt template..."
                    />
                  </CardContent>
                </Card>
              ))}
            </CardContent>
          </Card>
        )}

        {/* AI Automations Tab */}
        {activeTab === 'automations' && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>AI Automations</CardTitle>
                  <CardDescription>Create AI-powered automation workflows</CardDescription>
                </div>
                <Button onClick={() => {
                  const newAutomation = {
                    id: Math.random().toString(36).substr(2, 9),
                    name: 'New Automation',
                    trigger: '',
                    action: '',
                    enabled: true,
                  };
                  setConfig({
                    ...config,
                    automations: [...config.automations, newAutomation],
                  });
                }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Automation
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {config.automations.map((automation) => (
                <Card key={automation.id}>
                  <CardContent className="pt-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <Input
                        value={automation.name}
                        onChange={(e) => {
                          const updated = config.automations.map(a =>
                            a.id === automation.id ? { ...a, name: e.target.value } : a
                          );
                          setConfig({ ...config, automations: updated });
                        }}
                        placeholder="Automation Name"
                      />
                      <Switch
                        checked={automation.enabled}
                        onCheckedChange={(checked) => {
                          const updated = config.automations.map(a =>
                            a.id === automation.id ? { ...a, enabled: checked } : a
                          );
                          setConfig({ ...config, automations: updated });
                        }}
                        className="ml-4"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setConfig({
                            ...config,
                            automations: config.automations.filter(a => a.id !== automation.id),
                          });
                        }}
                        className="ml-2"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div>
                      <Label>Trigger</Label>
                      <Input
                        value={automation.trigger}
                        onChange={(e) => {
                          const updated = config.automations.map(a =>
                            a.id === automation.id ? { ...a, trigger: e.target.value } : a
                          );
                          setConfig({ ...config, automations: updated });
                        }}
                        placeholder="e.g., When invoice is created"
                      />
                    </div>
                    <div>
                      <Label>Action</Label>
                      <Input
                        value={automation.action}
                        onChange={(e) => {
                          const updated = config.automations.map(a =>
                            a.id === automation.id ? { ...a, action: e.target.value } : a
                          );
                          setConfig({ ...config, automations: updated });
                        }}
                        placeholder="e.g., Generate summary and send email"
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Knowledge Base Tab */}
        {activeTab === 'knowledge' && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>AI Knowledge Base</CardTitle>
                  <CardDescription>Add documents for AI to learn from</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={config.knowledgeBase.enabled}
                    onCheckedChange={(checked) => setConfig({
                      ...config,
                      knowledgeBase: { ...config.knowledgeBase, enabled: checked },
                    })}
                  />
                  <Label>Enable Knowledge Base</Label>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button onClick={() => {
                const newDoc = {
                  id: Math.random().toString(36).substr(2, 9),
                  name: 'New Document',
                  content: '',
                };
                setConfig({
                  ...config,
                  knowledgeBase: {
                    ...config.knowledgeBase,
                    documents: [...config.knowledgeBase.documents, newDoc],
                  },
                });
              }}>
                <Plus className="h-4 w-4 mr-2" />
                Add Document
              </Button>
              {config.knowledgeBase.documents.map((doc) => (
                <Card key={doc.id}>
                  <CardContent className="pt-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <Input
                        value={doc.name}
                        onChange={(e) => {
                          const updated = config.knowledgeBase.documents.map(d =>
                            d.id === doc.id ? { ...d, name: e.target.value } : d
                          );
                          setConfig({
                            ...config,
                            knowledgeBase: { ...config.knowledgeBase, documents: updated },
                          });
                        }}
                        placeholder="Document Name"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setConfig({
                            ...config,
                            knowledgeBase: {
                              ...config.knowledgeBase,
                              documents: config.knowledgeBase.documents.filter(d => d.id !== doc.id),
                            },
                          });
                        }}
                        className="ml-2"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <Textarea
                      value={doc.content}
                      onChange={(e) => {
                        const updated = config.knowledgeBase.documents.map(d =>
                          d.id === doc.id ? { ...d, content: e.target.value } : d
                        );
                        setConfig({
                          ...config,
                          knowledgeBase: { ...config.knowledgeBase, documents: updated },
                        });
                      }}
                      rows={5}
                      placeholder="Document content..."
                    />
                  </CardContent>
                </Card>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Personalization Tab */}
        {activeTab === 'personalization' && (
          <Card>
            <CardHeader>
              <CardTitle>AI Personalization</CardTitle>
              <CardDescription>Enable AI to learn and personalize for users</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Enable Personalization</Label>
                  <p className="text-sm text-gray-500">AI adapts to user preferences</p>
                </div>
                <Switch
                  checked={config.personalization.enabled}
                  onCheckedChange={(checked) => setConfig({
                    ...config,
                    personalization: { ...config.personalization, enabled: checked },
                  })}
                />
              </div>

              {config.personalization.enabled && (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>User Preferences</Label>
                      <p className="text-sm text-gray-500">AI learns from user preferences</p>
                    </div>
                    <Switch
                      checked={config.personalization.userPreferences}
                      onCheckedChange={(checked) => setConfig({
                        ...config,
                        personalization: { ...config.personalization, userPreferences: checked },
                      })}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Learning Enabled</Label>
                      <p className="text-sm text-gray-500">AI continuously learns and improves</p>
                    </div>
                    <Switch
                      checked={config.personalization.learningEnabled}
                      onCheckedChange={(checked) => setConfig({
                        ...config,
                        personalization: { ...config.personalization, learningEnabled: checked },
                      })}
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        <div className="mt-6">
          <Button onClick={saveConfig} disabled={saving} size="lg">
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Saving...' : 'Save Configuration'}
          </Button>
        </div>
      </div>
    </div>
  );
}

