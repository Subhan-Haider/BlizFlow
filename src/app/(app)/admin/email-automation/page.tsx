'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import emailAutomationService, { AutomatedEmail, EmailTrigger, EMAIL_TRIGGERS } from '@/services/emailAutomationService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Mail, Plus, Edit, Trash2, Save, X, CheckCircle2, AlertCircle, Send, Eye, Palette, Sparkles, ArrowLeft } from 'lucide-react';
import { ALL_EMAIL_THEMES, getThemesByCategory, getThemesByTrigger, getCategories, EmailTheme } from '@/services/emailTemplateGenerator';

// EMAIL_TRIGGERS is now imported from the service

export default function EmailAutomationPage() {
  const { user } = useUser();
  const router = useRouter();
  const [automations, setAutomations] = useState<AutomatedEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAutomation, setSelectedAutomation] = useState<AutomatedEmail | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [showThemeSelector, setShowThemeSelector] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [previewTheme, setPreviewTheme] = useState<EmailTheme | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    loadAutomations();
  }, []);

  const loadAutomations = async () => {
    setLoading(true);
    try {
      const allAutomations = await emailAutomationService.getAllAutomations();
      setAutomations(allAutomations);
    } catch (error) {
      console.error('Error loading automations:', error);
      toast.error('Failed to load email automations');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAutomation = (trigger: EmailTrigger) => {
    if (!user) return;
    
    // Get themes for this trigger
    const triggerThemes = getThemesByTrigger(trigger);
    
    // Use first theme if available, otherwise use default template
    let defaultAutomation = emailAutomationService.getDefaultEmailTemplate(trigger);
    
    if (triggerThemes.length > 0) {
      // Use the first theme for this trigger
      const theme = triggerThemes[0];
      defaultAutomation = {
        ...defaultAutomation,
        html: theme.html,
        text: theme.text,
        variables: theme.variables,
      };
    }

    const newAutomation: AutomatedEmail = {
      ...defaultAutomation,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: user.uid,
    } as AutomatedEmail;

    setSelectedAutomation(newAutomation);
    setShowEditor(true);
  };

  const handleSaveAutomation = async (automation: AutomatedEmail) => {
    if (!user) return;
    try {
      const result = await emailAutomationService.saveAutomation({
        ...automation,
        createdBy: user.uid,
      });
      if (result.success) {
        toast.success('Email automation saved successfully!');
        setShowEditor(false);
        setSelectedAutomation(null);
        loadAutomations();
      } else {
        toast.error(result.error || 'Failed to save automation');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save automation');
    }
  };

  const handleDeleteAutomation = async (automationId: string) => {
    if (!confirm('Are you sure you want to delete this email automation?')) return;
    try {
      // Note: We need to add delete method to service
      toast.info('Delete functionality coming soon');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete automation');
    }
  };

  const handleTestEmail = async (automation: AutomatedEmail) => {
    if (!user?.email) {
      toast.error('You must be logged in to test emails');
      return;
    }

    try {
      const result = await emailAutomationService.triggerEmail(
        automation.trigger,
        user.email,
        {
          name: user.displayName || 'Test User',
          email: user.email,
          appUrl: window.location.origin,
        }
      );

      if (result.success) {
        toast.success('Test email queued! Check your inbox.');
      } else {
        toast.error(result.error || 'Failed to send test email');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to send test email');
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading email automations...</div>;
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <Button variant="ghost" onClick={() => router.push('/admin')} className="mb-6">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Admin Panel
      </Button>
      <div className="mb-8">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Mail className="h-8 w-8" /> Email Automation
        </h1>
        <p className="text-gray-600 mt-2">Manage automated emails for various triggers</p>
      </div>

      {/* Theme Library */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-6 w-6 text-purple-600" />
                100+ Email Themes Library
              </CardTitle>
              <CardDescription>Choose from professional email templates</CardDescription>
            </div>
            <Button
              variant="outline"
              onClick={() => setShowThemeSelector(!showThemeSelector)}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              {showThemeSelector ? 'Hide' : 'Browse'} Themes
            </Button>
          </div>
        </CardHeader>
        {showThemeSelector && (
          <CardContent>
            <div className="mb-4">
              <div className="flex gap-2 flex-wrap">
                <Button
                  variant={selectedCategory === 'All' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory('All')}
                >
                  All ({ALL_EMAIL_THEMES.length})
                </Button>
                {getCategories().map(category => {
                  const count = getThemesByCategory(category).length;
                  return (
                    <Button
                      key={category}
                      variant={selectedCategory === category ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedCategory(category)}
                    >
                      {category} ({count})
                    </Button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
              {(selectedCategory === 'All' ? ALL_EMAIL_THEMES : getThemesByCategory(selectedCategory)).map(theme => (
                <Card key={theme.id} className="hover:shadow-lg transition-shadow cursor-pointer">
                  <CardHeader>
                    <CardTitle className="text-sm">{theme.name}</CardTitle>
                    <CardDescription className="text-xs">{theme.description}</CardDescription>
                    <Badge variant="outline" className="mt-2 w-fit">{theme.category}</Badge>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          // Show preview
                          setPreviewTheme(theme);
                          setShowPreview(true);
                        }}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        Preview
                      </Button>
                      <Button
                        size="sm"
                        variant="default"
                        className="flex-1"
                        onClick={() => {
                          // Apply theme to selected automation or create new one
                          if (selectedAutomation) {
                            // Update existing automation
                            const updated = {
                              ...selectedAutomation,
                              html: theme.html,
                              text: theme.text,
                              variables: theme.variables,
                            };
                            setSelectedAutomation(updated);
                            setShowThemeSelector(false);
                            toast.success(`Theme "${theme.name}" applied to automation`);
                          } else {
                            // Create new automation with this theme
                            // First, show trigger selection or use a default trigger
                            const defaultTrigger = EMAIL_TRIGGERS.find(t => 
                              theme.category.toLowerCase().includes(t.value.toLowerCase()) ||
                              t.value === 'user_signup'
                            ) || EMAIL_TRIGGERS[0];
                            
                            const newAutomation: AutomatedEmail = {
                              trigger: defaultTrigger.value,
                              name: `${theme.name} - ${defaultTrigger.label}`,
                              subject: emailAutomationService.getDefaultEmailTemplate(defaultTrigger.value).subject,
                              html: theme.html,
                              text: theme.text,
                              enabled: true,
                              variables: theme.variables || [],
                              createdAt: new Date(),
                              updatedAt: new Date(),
                              createdBy: user?.uid || '',
                            };
                            
                            setSelectedAutomation(newAutomation);
                            setShowEditor(true);
                            setShowThemeSelector(false);
                            toast.success(`Created automation with "${theme.name}" theme`);
                          }
                        }}
                      >
                        Use
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Available Triggers */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Available Email Triggers</CardTitle>
          <CardDescription>Create automated emails for these events</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {EMAIL_TRIGGERS.map((trigger) => {
              const existing = automations.find(a => a.trigger === trigger.value);
              return (
                <Card key={trigger.value} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{trigger.label}</CardTitle>
                      {existing ? (
                        <Badge className="bg-green-100 text-green-800">Configured</Badge>
                      ) : (
                        <Badge variant="outline">Not Set</Badge>
                      )}
                    </div>
                    <CardDescription>{trigger.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {existing ? (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => {
                            setSelectedAutomation(existing);
                            setShowEditor(true);
                          }}
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleTestEmail(existing)}
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => handleCreateAutomation(trigger.value)}
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Create
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Existing Automations */}
      {automations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Configured Automations</CardTitle>
            <CardDescription>All your email automations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {automations.map((automation) => (
                <Card key={automation.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">{automation.name}</CardTitle>
                        <CardDescription>
                          Trigger: {EMAIL_TRIGGERS.find(t => t.value === automation.trigger)?.label || automation.trigger}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        {automation.enabled ? (
                          <Badge className="bg-green-100 text-green-800">Enabled</Badge>
                        ) : (
                          <Badge variant="outline">Disabled</Badge>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedAutomation(automation);
                          setShowEditor(true);
                        }}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTestEmail(automation)}
                      >
                        <Send className="h-4 w-4 mr-1" />
                        Test
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteAutomation(automation.id!)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {showEditor && selectedAutomation && (
        <EmailAutomationEditor
          automation={selectedAutomation}
          onClose={() => {
            setShowEditor(false);
            setSelectedAutomation(null);
          }}
          onSave={handleSaveAutomation}
        />
      )}

      {/* Theme Preview Dialog */}
      {showPreview && previewTheme && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-lg max-w-5xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-2xl font-bold">{previewTheme.name}</h2>
                <p className="text-muted-foreground">{previewTheme.description}</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="default"
                  onClick={() => {
                    // Apply theme to selected automation or create new one
                    if (selectedAutomation) {
                      const updated = {
                        ...selectedAutomation,
                        html: previewTheme.html,
                        text: previewTheme.text,
                        variables: previewTheme.variables,
                      };
                      setSelectedAutomation(updated);
                      setShowPreview(false);
                      setPreviewTheme(null);
                      setShowThemeSelector(false);
                      toast.success(`Theme "${previewTheme.name}" applied to automation`);
                    } else {
                      // Create new automation with this theme
                      const defaultTrigger = EMAIL_TRIGGERS.find(t => 
                        previewTheme.category.toLowerCase().includes(t.value.toLowerCase()) ||
                        t.value === 'user_signup'
                      ) || EMAIL_TRIGGERS[0];
                      
                      const newAutomation: AutomatedEmail = {
                        trigger: defaultTrigger.value,
                        name: `${previewTheme.name} - ${defaultTrigger.label}`,
                        subject: emailAutomationService.getDefaultEmailTemplate(defaultTrigger.value).subject,
                        html: previewTheme.html,
                        text: previewTheme.text,
                        enabled: true,
                        variables: previewTheme.variables || [],
                        createdAt: new Date(),
                        updatedAt: new Date(),
                        createdBy: user?.uid || '',
                      };
                      
                      setSelectedAutomation(newAutomation);
                      setShowEditor(true);
                      setShowPreview(false);
                      setPreviewTheme(null);
                      setShowThemeSelector(false);
                      toast.success(`Created automation with "${previewTheme.name}" theme`);
                    }
                  }}
                >
                  Use This Theme
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowPreview(false);
                    setPreviewTheme(null);
                  }}
                >
                  <X className="h-4 w-4 mr-2" />
                  Close
                </Button>
              </div>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <Badge variant="outline">{previewTheme.category}</Badge>
              </div>
              <div className="border rounded-lg p-4 bg-gray-50">
                <div className="bg-white rounded p-4 shadow-sm">
                  <div 
                    className="email-preview"
                    dangerouslySetInnerHTML={{ __html: previewTheme.html }}
                    style={{ 
                      maxWidth: '100%',
                      overflow: 'auto'
                    }}
                  />
                </div>
              </div>
              {previewTheme.variables && previewTheme.variables.length > 0 && (
                <div className="mt-4">
                  <h3 className="font-semibold mb-2">Available Variables:</h3>
                  <div className="flex flex-wrap gap-2">
                    {previewTheme.variables.map((variable) => (
                      <Badge key={variable} variant="outline">
                        {`{{${variable}}}`}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EmailAutomationEditor({ automation, onClose, onSave }: { automation: AutomatedEmail; onClose: () => void; onSave: (automation: AutomatedEmail) => void }) {
  const [automationData, setAutomationData] = useState<AutomatedEmail>(automation);
  const [previewVariables, setPreviewVariables] = useState<Record<string, string>>({});
  const [showThemeSelector, setShowThemeSelector] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  useEffect(() => {
    const vars: Record<string, string> = {};
    automationData.variables?.forEach(v => {
      vars[v] = `Sample ${v}`;
    });
    setPreviewVariables(vars);
  }, [automationData.variables]);

  const renderPreview = () => {
    let html = automationData.html;
    let subject = automationData.subject;
    
    Object.entries(previewVariables).forEach(([key, value]) => {
      const regex = new RegExp(`{{${key}}}`, 'g');
      html = html.replace(regex, value);
      subject = subject.replace(regex, value);
    });

    return { html, subject };
  };

  const preview = renderPreview();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-lg max-w-7xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex-1">
            <Input
              value={automationData.name}
              onChange={(e) => setAutomationData({ ...automationData, name: e.target.value })}
              placeholder="Automation Name"
              className="text-2xl font-bold border-0 p-0 mb-2"
            />
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch
                checked={automationData.enabled}
                onCheckedChange={(checked) => setAutomationData({ ...automationData, enabled: checked })}
              />
              <Label>Enabled</Label>
            </div>
            <Button onClick={() => onSave(automationData)}>
              <Save className="h-4 w-4 mr-2" />
              Save
            </Button>
            <Button variant="outline" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 p-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Email Configuration</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowThemeSelector(!showThemeSelector)}
              >
                <Palette className="h-4 w-4 mr-2" />
                Browse Themes
              </Button>
            </div>
            {showThemeSelector && (
              <div className="mb-4 p-4 border rounded-lg bg-gray-50 max-h-64 overflow-y-auto">
                <div className="mb-2">
                  <div className="flex gap-2 flex-wrap">
                    <Button
                      variant={selectedCategory === 'All' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedCategory('All')}
                    >
                      All
                    </Button>
                    {getCategories().map(category => (
                      <Button
                        key={category}
                        variant={selectedCategory === category ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedCategory(category)}
                      >
                        {category}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  {(selectedCategory === 'All' ? ALL_EMAIL_THEMES : getThemesByCategory(selectedCategory))
                    .filter(theme => !automationData.trigger || theme.trigger === automationData.trigger || !theme.trigger)
                    .slice(0, 10)
                    .map(theme => (
                      <div
                        key={theme.id}
                        className="p-2 border rounded cursor-pointer hover:bg-white"
                        onClick={() => {
                          setAutomationData({
                            ...automationData,
                            html: theme.html,
                            text: theme.text,
                            variables: theme.variables,
                          });
                          setShowThemeSelector(false);
                        }}
                      >
                        <div className="font-medium text-sm">{theme.name}</div>
                        <div className="text-xs text-gray-500">{theme.category}</div>
                      </div>
                    ))}
                </div>
              </div>
            )}
            <div className="space-y-4">
              <div>
                <Label>Trigger</Label>
                <Select
                  value={automationData.trigger}
                  onValueChange={(value: EmailTrigger) => setAutomationData({ ...automationData, trigger: value })}
                  disabled={!!automationData.id}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EMAIL_TRIGGERS.map(trigger => (
                      <SelectItem key={trigger.value} value={trigger.value}>
                        {trigger.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Subject</Label>
                <Input
                  value={automationData.subject}
                  onChange={(e) => setAutomationData({ ...automationData, subject: e.target.value })}
                  placeholder="Email Subject"
                />
              </div>
              <div>
                <Label>HTML Content</Label>
                <Textarea
                  value={automationData.html}
                  onChange={(e) => setAutomationData({ ...automationData, html: e.target.value })}
                  rows={15}
                  className="font-mono text-sm"
                />
              </div>
              <div>
                <Label>Available Variables (comma-separated)</Label>
                <Input
                  value={automationData.variables?.join(', ') || ''}
                  onChange={(e) => setAutomationData({
                    ...automationData,
                    variables: e.target.value.split(',').map(v => v.trim()).filter(Boolean),
                  })}
                  placeholder="name, email, appUrl"
                />
                <p className="text-xs text-gray-500 mt-1">Use {'{{variable}}'} in your template</p>
              </div>
              <div>
                <Label>Delay (minutes)</Label>
                <Input
                  type="number"
                  value={automationData.delay || 0}
                  onChange={(e) => setAutomationData({ ...automationData, delay: parseInt(e.target.value) || 0 })}
                  placeholder="0"
                />
                <p className="text-xs text-gray-500 mt-1">Delay before sending email</p>
              </div>
            </div>
          </div>
          <div>
            <h3 className="font-semibold mb-4">Preview</h3>
            <div className="border rounded-lg p-4 bg-gray-50">
              <div className="mb-2 text-sm font-semibold">{preview.subject}</div>
              <div
                dangerouslySetInnerHTML={{ __html: preview.html }}
                className="bg-white p-4 rounded border"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

