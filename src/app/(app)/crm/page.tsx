'use client';

import { useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Trash2, Phone, Mail, Building, User, Sparkles, Loader2, ShoppingCart, Globe } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import { FeatureLock } from '@/components/FeatureLock';
import { generateCRMSummary, type CRMMetrics } from '@/lib/services/ai-insights';

const dealStages = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost'];

export default function CRMPage() {
  return (
    <FeatureLock feature="crm" featureName="CRM" requiredPlan="basic">
      <CRMContent />
    </FeatureLock>
  );
}

function CRMContent() {
  const { user } = useUser();
  const { data: contacts, loading: contactsLoading } = useCollection(
    user ? `users/${user.uid}/contacts` : null,
    { limitCount: 50 } // Reduced for 60-80% less data loaded
  );
  const { data: deals, loading: dealsLoading } = useCollection(
    user ? `users/${user.uid}/deals` : null,
    { limitCount: 50 } // Reduced for 60-80% less data loaded
  );

  const [isContactDialogOpen, setIsContactDialogOpen] = useState(false);
  const [isDealDialogOpen, setIsDealDialogOpen] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactCompany, setContactCompany] = useState('');
  const [dealName, setDealName] = useState('');
  const [dealValue, setDealValue] = useState('');
  const [dealStage, setDealStage] = useState(dealStages[0]);
  const [dealContactId, setDealContactId] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  const handleAddContact = async () => {
    if (!user || !contactName || !contactEmail) {
      toast.error('Please fill in name and email');
      return;
    }

    setIsSaving(true);
    try {
      await addDoc(collection(db, `users/${user.uid}/contacts`), {
        name: contactName,
        email: contactEmail,
        phone: contactPhone || null,
        company: contactCompany || null,
        createdAt: new Date().toISOString(),
      });

      toast.success('Contact added successfully!');
      setIsContactDialogOpen(false);
      setContactName('');
      setContactEmail('');
      setContactPhone('');
      setContactCompany('');
    } catch (error) {
      console.error('Error adding contact:', error);
      toast.error('Failed to add contact');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddDeal = async () => {
    if (!user || !dealName || !dealValue) {
      toast.error('Please fill in deal name and value');
      return;
    }

    setIsSaving(true);
    try {
      const contact = contacts?.find((c: any) => c.id === dealContactId);
      await addDoc(collection(db, `users/${user.uid}/deals`), {
        name: dealName,
        value: parseFloat(dealValue),
        stage: dealStage,
        contactId: dealContactId || null,
        contactName: contact?.name || null,
        createdAt: new Date().toISOString(),
      });

      toast.success('Deal added successfully!');
      setIsDealDialogOpen(false);
      setDealName('');
      setDealValue('');
      setDealStage(dealStages[0]);
      setDealContactId('');
    } catch (error) {
      console.error('Error adding deal:', error);
      toast.error('Failed to add deal');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    if (!user) return;
    if (!confirm('Are you sure you want to delete this contact?')) return;

    try {
      await deleteDoc(doc(db, `users/${user.uid}/contacts`, contactId));
      toast.success('Contact deleted successfully!');
    } catch (error) {
      console.error('Error deleting contact:', error);
      toast.error('Failed to delete contact');
    }
  };

  const handleDeleteDeal = async (dealId: string) => {
    if (!user) return;
    if (!confirm('Are you sure you want to delete this deal?')) return;

    try {
      await deleteDoc(doc(db, `users/${user.uid}/deals`, dealId));
      toast.success('Deal deleted successfully!');
    } catch (error) {
      console.error('Error deleting deal:', error);
      toast.error('Failed to delete deal');
    }
  };

  const handleUpdateDealStage = async (dealId: string, newStage: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, `users/${user.uid}/deals`, dealId), {
        stage: newStage,
      });
      toast.success('Deal stage updated!');
    } catch (error) {
      console.error('Error updating deal:', error);
      toast.error('Failed to update deal');
    }
  };

  const totalDealValue = deals?.reduce((sum: number, deal: any) => sum + (deal.value || 0), 0) || 0;
  const wonDeals = deals?.filter((deal: any) => deal.stage === 'Closed Won').length || 0;
  const activeDeals = deals?.filter((deal: any) => deal.stage !== 'Closed Won' && deal.stage !== 'Closed Lost') || [];
  const closedWonDeals = deals?.filter((deal: any) => deal.stage === 'Closed Won') || [];
  const closedLostDeals = deals?.filter((deal: any) => deal.stage === 'Closed Lost') || [];
  const closedWonValue = closedWonDeals.reduce((sum: number, deal: any) => sum + (deal.value || 0), 0);
  const pipelineValue = activeDeals.reduce((sum: number, deal: any) => sum + (deal.value || 0), 0);
  const totalDeals = deals?.length || 0;
  const winRate = totalDeals > 0 ? ((closedWonDeals.length / (closedWonDeals.length + closedLostDeals.length)) * 100) || 0 : 0;
  const averageDealValue = totalDeals > 0 ? totalDealValue / totalDeals : 0;
  
  const handleGenerateAISummary = async () => {
    if (!contacts || contacts.length === 0 && (!deals || deals.length === 0)) {
      toast.error('No CRM data to analyze. Please add contacts or deals first.');
      return;
    }

    setIsGeneratingSummary(true);
    try {
      const crmMetrics: CRMMetrics = {
        totalContacts: contacts?.length || 0,
        totalDeals: totalDeals,
        activeDealsCount: activeDeals.length,
        pipelineValue: pipelineValue,
        closedWonCount: closedWonDeals.length,
        closedWonValue: closedWonValue,
        closedLostCount: closedLostDeals.length,
        winRate: winRate,
        averageDealValue: averageDealValue,
      };
      const summary = await generateCRMSummary(crmMetrics);
      setAiSummary(summary);
    } catch (error: any) {
      console.error('Error generating CRM summary:', error);
      toast.error(error.message || 'Failed to generate CRM summary. Please check your AI API configuration.');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">CRM</h1>
          <p className="text-muted-foreground mt-2">Manage contacts and sales pipeline</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={isContactDialogOpen} onOpenChange={setIsContactDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Add Contact
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Contact</DialogTitle>
                <DialogDescription>Add a new contact to your CRM</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="contactName">Name *</Label>
                  <Input
                    id="contactName"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Contact name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactEmail">Email *</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="email@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactPhone">Phone</Label>
                  <Input
                    id="contactPhone"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="Phone number"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactCompany">Company</Label>
                  <Input
                    id="contactCompany"
                    value={contactCompany}
                    onChange={(e) => setContactCompany(e.target.value)}
                    placeholder="Company name"
                  />
                </div>
                <Button onClick={handleAddContact} disabled={isSaving} className="w-full">
                  {isSaving ? 'Adding...' : 'Add Contact'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={isDealDialogOpen} onOpenChange={setIsDealDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Deal
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Deal</DialogTitle>
                <DialogDescription>Add a new deal to your pipeline</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="dealName">Deal Name *</Label>
                  <Input
                    id="dealName"
                    value={dealName}
                    onChange={(e) => setDealName(e.target.value)}
                    placeholder="Deal name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dealValue">Deal Value ($) *</Label>
                  <Input
                    id="dealValue"
                    type="number"
                    step="0.01"
                    value={dealValue}
                    onChange={(e) => setDealValue(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dealStage">Stage</Label>
                  <select
                    id="dealStage"
                    value={dealStage}
                    onChange={(e) => setDealStage(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {dealStages.map((stage) => (
                      <option key={stage} value={stage}>{stage}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dealContact">Contact (Optional)</Label>
                  <select
                    id="dealContact"
                    value={dealContactId}
                    onChange={(e) => setDealContactId(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">No contact</option>
                    {contacts?.map((contact: any) => (
                      <option key={contact.id} value={contact.id}>{contact.name}</option>
                    ))}
                  </select>
                </div>
                <Button onClick={handleAddDeal} disabled={isSaving} className="w-full">
                  {isSaving ? 'Adding...' : 'Add Deal'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* AI Summary Section */}
      {((contacts && contacts.length > 0) || (deals && deals.length > 0)) && (
        <Card className="mb-6">
          <CardHeader>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-purple-600" />
                  AI CRM Summary
                </CardTitle>
                <CardDescription>Get AI-powered insights about your CRM</CardDescription>
              </div>
              <Button
                onClick={handleGenerateAISummary}
                disabled={isGeneratingSummary}
                variant="outline"
              >
                {isGeneratingSummary ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate Summary
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          {aiSummary && (
            <CardContent className="prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown>
                {(aiSummary || '')
                  .replace(/<br\s*\/?>/gi, '\n')
                  .replace(/\\n/g, '\n')}
              </ReactMarkdown>
            </CardContent>
          )}
        </Card>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Contacts</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{contacts?.length || 0}</div>
            <p className="text-xs text-muted-foreground">All contacts</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pipeline Value</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalDealValue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">All deals</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Won Deals</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{wonDeals}</div>
            <p className="text-xs text-muted-foreground">Closed won</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Contacts */}
        <Card>
          <CardHeader>
            <CardTitle>Contacts</CardTitle>
            <CardDescription>Manage your contacts</CardDescription>
          </CardHeader>
          <CardContent>
            {contactsLoading ? (
              <p className="text-center text-muted-foreground py-8">Loading contacts...</p>
            ) : !contacts || contacts.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">No contacts yet</p>
                <Button onClick={() => setIsContactDialogOpen(true)}>Add Contact</Button>
              </div>
            ) : (
              <div className="space-y-3">
                {contacts.map((contact: any) => (
                  <div key={contact.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <h3 className="font-semibold">{contact.name}</h3>
                      <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                        {contact.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {contact.email}
                          </span>
                        )}
                        {contact.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {contact.phone}
                          </span>
                        )}
                        {contact.company && (
                          <span className="flex items-center gap-1">
                            <Building className="h-3 w-3" />
                            {contact.company}
                          </span>
                        )}
                        {contact.source === 'online_store' && (
                          <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-600 border-blue-200">
                            <Globe className="h-2 w-2 mr-1" /> Store
                          </Badge>
                        )}
                        {contact.totalOrders > 0 && (
                          <span className="flex items-center gap-1 text-green-600 font-medium">
                            <ShoppingCart className="h-3 w-3" />
                            {contact.totalOrders} orders (${contact.totalSpent?.toFixed(2)})
                          </span>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteContact(contact.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Deals Pipeline */}
        <Card>
          <CardHeader>
            <CardTitle>Sales Pipeline</CardTitle>
            <CardDescription>Track your deals</CardDescription>
          </CardHeader>
          <CardContent>
            {dealsLoading ? (
              <p className="text-center text-muted-foreground py-8">Loading deals...</p>
            ) : !deals || deals.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">No deals yet</p>
                <Button onClick={() => setIsDealDialogOpen(true)}>Add Deal</Button>
              </div>
            ) : (
              <div className="space-y-3">
                {deals.map((deal: any) => (
                  <div key={deal.id} className="p-3 border rounded-lg">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold">{deal.name}</h3>
                        {deal.contactName && (
                          <p className="text-sm text-muted-foreground">{deal.contactName}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={deal.stage}
                          onChange={(e) => handleUpdateDealStage(deal.id, e.target.value)}
                          className="text-xs px-2 py-1 rounded border"
                        >
                          {dealStages.map((stage) => (
                            <option key={stage} value={stage}>{stage}</option>
                          ))}
                        </select>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteDeal(deal.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                    <div className="text-lg font-bold">${deal.value?.toFixed(2) || '0.00'}</div>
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
