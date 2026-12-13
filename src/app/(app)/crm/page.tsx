'use client';

import { useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Trash2, Phone, Mail, Search } from 'lucide-react';
import { toast } from 'sonner';
import { FeatureLock } from '@/components/FeatureLock';


const dealStages = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost'];
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export default function CRMPage() {
  return (
    <FeatureLock feature="crm" featureName="CRM">
      <CRMContent />
    </FeatureLock>
  );
}

function CRMContent() {
  const { user } = useUser();
  const { data: contacts, loading: contactsLoading, error: contactsError } = useCollection(
    user ? `users/${user.uid}/contacts` : null,
    { limitCount: 50 } // Reduced for 60-80% less data loaded
  );
  const { data: deals, loading: dealsLoading, error: dealsError } = useCollection(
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
  const [activeTab, setActiveTab] = useState('pipeline');
  const [contactSearch, setContactSearch] = useState('');
  const [dealSearch, setDealSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');

  const handleAddContact = async () => {
    if (!user || isSaving || !contactName.trim() || !contactEmail.trim()) {
      toast.error('Please fill in name and email');
      return;
    }

    setIsSaving(true);
    try {
      await addDoc(collection(db, `users/${user.uid}/contacts`), {
        name: contactName.trim(),
        email: contactEmail.trim(),
        phone: contactPhone || null,
        company: contactCompany || null,
        createdAt: new Date().toISOString(),
      });

      toast.success('Contact added');
      setActiveTab('contacts');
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
    const value = Number(dealValue);
    if (!user || isSaving || !dealName.trim() || !dealValue.trim() || !Number.isFinite(value) || value < 0) {
      toast.error('Please fill in deal name and value');
      return;
    }

    setIsSaving(true);
    try {
      const contact = contacts?.find((c: any) => c.id === dealContactId);
      await addDoc(collection(db, `users/${user.uid}/deals`), {
        name: dealName.trim(),
        value,
        stage: dealStage,
        contactId: dealContactId || null,
        contactName: contact?.name || null,
        createdAt: new Date().toISOString(),
      });

      toast.success('Deal added');
      setActiveTab('pipeline');
      setStageFilter('all');
      setDealSearch('');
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

  const activeDeals = deals.filter(deal => deal.stage !== 'Closed Won' && deal.stage !== 'Closed Lost');
  const pipelineValue = activeDeals.reduce((total, deal) => total + (Number(deal.value) || 0), 0);
  const wonDeals = deals.filter(deal => deal.stage === 'Closed Won').length;
  const matches = (search: string, ...fields: unknown[]) =>
    fields.some(field => typeof field === 'string' && field.toLowerCase().includes(search.trim().toLowerCase()));
  const filteredDeals = deals.filter(deal => matches(dealSearch, deal.name, deal.contactName) &&
    (stageFilter === 'all' || (dealStages.includes(deal.stage) ? deal.stage : 'Lead') === stageFilter));
  const filteredContacts = contacts.filter(contact => matches(contactSearch, contact.name, contact.email, contact.phone, contact.company));

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">CRM</h1>
          <p className="mt-1 text-sm text-muted-foreground">Track contacts and sales opportunities.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Dialog open={isContactDialogOpen} onOpenChange={setIsContactDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Add contact
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add contact</DialogTitle>
                <DialogDescription>Save contact details and link them to deals.</DialogDescription>
              </DialogHeader>
              <form className="space-y-4 pt-2" onSubmit={event => { event.preventDefault(); void handleAddContact(); }}>
                <div className="space-y-2">
                  <Label htmlFor="contactName">Name *</Label>
                  <Input
                    id="contactName"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Contact name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactEmail">Email *</Label>
                  <Input
                    id="contactEmail"
                    required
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
                <Button type="submit" disabled={isSaving} className="w-full">
                  {isSaving ? 'Adding...' : 'Add contact'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
          <Dialog open={isDealDialogOpen} onOpenChange={setIsDealDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add deal
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add deal</DialogTitle>
                <DialogDescription>Enter a value and choose where the deal starts.</DialogDescription>
              </DialogHeader>
              <form className="space-y-4 pt-2" onSubmit={event => { event.preventDefault(); void handleAddDeal(); }}>
                <div className="space-y-2">
                  <Label htmlFor="dealName">Deal Name *</Label>
                  <Input
                    id="dealName"
                    required
                    value={dealName}
                    onChange={(e) => setDealName(e.target.value)}
                    placeholder="Deal name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dealValue">Deal Value ($) *</Label>
                  <Input
                    id="dealValue"
                    required
                    type="number"
                    min="0"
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
                <Button type="submit" disabled={isSaving} className="w-full">
                  {isSaving ? 'Adding...' : 'Add deal'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>



      <dl className="grid gap-2 sm:grid-cols-3">
        {[
          { label: 'Open pipeline', value: dealsLoading || dealsError ? '-' : money.format(pipelineValue), detail: activeDeals.length + ' open deals' },
          { label: 'Won deals', value: dealsLoading || dealsError ? '-' : wonDeals },
          { label: 'Contacts', value: contactsLoading || contactsError ? '-' : contacts.length },
        ].map(metric => (
          <div key={metric.label} className="rounded-xl border bg-card px-4 py-3">
            <dt className="text-sm text-muted-foreground">{metric.label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">{metric.value}</dd>
            {metric.detail && !dealsLoading && !dealsError && <p className="text-xs text-muted-foreground">{metric.detail}</p>}
          </div>
        ))}
      </dl>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="min-w-0">
        <TabsList aria-label="CRM views">
          <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
        </TabsList>
        <TabsContent value="pipeline" className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:max-w-xs">
              <Search aria-hidden="true" className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input aria-label="Search deals" placeholder="Search deals" className="h-10 pl-9" value={dealSearch} onChange={event => setDealSearch(event.target.value)} />
            </div>
            <select aria-label="Filter by deal stage" className="h-10 rounded-md border bg-background px-3 text-sm" value={stageFilter} onChange={event => setStageFilter(event.target.value)}>
              <option value="all">All stages</option>
              {dealStages.map(stage => <option key={stage}>{stage}</option>)}
            </select>
          </div>
          {dealsLoading ? <p role="status" className="p-5 text-sm text-muted-foreground">Loading deals…</p>
            : dealsError ? <p role="alert" className="p-5 text-sm text-destructive">Could not load deals.</p>
              : !deals.length ? (
                <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">No deals yet. Add a deal to start tracking your pipeline.</div>
              ) : !filteredDeals.length ? (
                <p role="status" className="rounded-xl border p-5 text-sm text-muted-foreground">No deals match these filters.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {(stageFilter === 'all' ? dealStages : [stageFilter]).map(stage => {
                    const stageDeals = filteredDeals.filter(deal => (dealStages.includes(deal.stage) ? deal.stage : 'Lead') === stage);
                    return (
                      <section key={stage} aria-label={stage} className="min-w-0 rounded-xl border bg-muted/30 p-3">
                        <header className="mb-3 flex items-center justify-between gap-2 px-1">
                          <h2 className="text-sm font-semibold">{stage}</h2>
                          <Badge variant="outline" className="tabular-nums">{stageDeals.length}</Badge>
                        </header>
                        {stageDeals.length ? <ul className="space-y-2">
                          {stageDeals.map(deal => (
                            <li key={deal.id} className="space-y-3 rounded-lg border bg-card p-3">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="break-words text-sm font-medium">{deal.name}</p>
                                  {deal.contactName && <p className="break-words text-xs text-muted-foreground">{deal.contactName}</p>}
                                </div>
                                <p className="shrink-0 text-sm font-semibold tabular-nums">{money.format(Number(deal.value) || 0)}</p>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <select aria-label={'Stage for ' + deal.name} className="min-w-0 rounded-md border bg-background px-2 py-1.5 text-xs" value={stage} onChange={event => void handleUpdateDealStage(deal.id, event.target.value)}>
                                  {dealStages.map(option => <option key={option}>{option}</option>)}
                                </select>
                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" aria-label={'Delete ' + deal.name} onClick={() => void handleDeleteDeal(deal.id)}><Trash2 className="h-4 w-4" /></Button>
                              </div>
                            </li>
                          ))}
                        </ul> : <p className="px-1 pb-2 text-xs text-muted-foreground">No deals</p>}
                      </section>
                    );
                  })}
                </div>
              )}
        </TabsContent>

        <TabsContent value="contacts" className="mt-4 space-y-4">
          <div className="relative w-full sm:max-w-xs">
            <Search aria-hidden="true" className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input aria-label="Search contacts" placeholder="Search contacts" className="h-10 pl-9" value={contactSearch} onChange={event => setContactSearch(event.target.value)} />
          </div>
          {contactsLoading ? <p role="status" className="p-5 text-sm text-muted-foreground">Loading contacts…</p>
            : contactsError ? <p role="alert" className="p-5 text-sm text-destructive">Could not load contacts.</p>
              : !filteredContacts.length ? <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">{contacts.length ? 'No contacts match your search.' : 'No contacts yet.'}</p>
                : <ul className="divide-y rounded-xl border bg-card">
                  {filteredContacts.map(contact => (
                    <li key={contact.id} className="flex items-start gap-3 p-4">
                      <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">{contact.name?.trim().charAt(0).toUpperCase() || '?'}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <h2 className="break-all text-sm font-semibold">{contact.name}</h2>
                          {contact.company && <span className="break-all text-sm text-muted-foreground">{contact.company}</span>}
                          {contact.source === 'online_store' && <Badge variant="outline">Online store</Badge>}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          {contact.email && <a href={'mailto:' + contact.email} className="inline-flex min-w-0 items-center gap-1 hover:underline"><Mail className="h-3.5 w-3.5 shrink-0" /><span className="break-all">{contact.email}</span></a>}
                          {contact.phone && <a href={'tel:' + contact.phone} className="inline-flex items-center gap-1 hover:underline"><Phone className="h-3.5 w-3.5" />{contact.phone}</a>}
                          {contact.totalOrders > 0 && <span>{contact.totalOrders} orders · {money.format(Number(contact.totalSpent) || 0)}</span>}
                        </div>
                      </div>
                      <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive" aria-label={'Delete ' + contact.name} onClick={() => void handleDeleteContact(contact.id)}><Trash2 className="h-4 w-4" /></Button>
                    </li>
                  ))}
                </ul>}
        </TabsContent>
      </Tabs>
    </div>
  );
}
