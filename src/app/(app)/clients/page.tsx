'use client';

import { useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Mail, Phone, Trash2, Building, Send, Sparkles, Loader2, X, Users, User, MapPin, StickyNote, Pencil, Eye, Edit } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';
import { FeatureLock } from '@/components/FeatureLock';
import { generateClientNotes, type ClientData } from '@/lib/services/ai-insights';
import { callOpenRouter } from '@/lib/api/openrouter';
import { updateDoc } from 'firebase/firestore';

export default function ClientsPage() {
  return (
    <FeatureLock feature="clients" featureName="Clients">
      <ClientsContent />
    </FeatureLock>
  );
}

function ClientsContent() {
  const { user } = useUser();
  const { data: clients, loading } = useCollection(
    user ? `users/${user.uid}/clients` : null,
    { limitCount: 50 } // Reduced to 50 for 60-80% less data loaded
  );
  const { data: invoices } = useCollection(
    user ? `users/${user.uid}/invoices` : null,
    { limitCount: 100 }
  );

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState<any>(null);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailContent, setEmailContent] = useState('');
  const [showClientNotesModal, setShowClientNotesModal] = useState(false);
  const [selectedClientForNotes, setSelectedClientForNotes] = useState<any>(null);
  const [clientNotes, setClientNotes] = useState<string | null>(null);
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);
  const [isGeneratingEmail, setIsGeneratingEmail] = useState(false);
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editForm, setEditForm] = useState<any>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [emailAttachments, setEmailAttachments] = useState<Array<{ filename: string; content: string; type: string }>>([]);

  const handleAddClient = async () => {
    if (!user || !name || !email) {
      toast.error('Please fill in name and email');
      return;
    }

    setIsSaving(true);
    try {
      await addDoc(collection(db, `users/${user.uid}/clients`), {
        name,
        email,
        phone: phone || null,
        company: company || null,
        address: address || null,
        notes: notes || null,
        createdAt: new Date().toISOString(),
      });

      toast.success('Client added successfully!');
      setIsDialogOpen(false);
      setName('');
      setEmail('');
      setPhone('');
      setCompany('');
      setAddress('');
      setNotes('');
    } catch (error) {
      console.error('Error adding client:', error);
      toast.error('Failed to add client');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteClient = async (clientId: string) => {
    if (!user) return;
    if (!confirm('Are you sure you want to delete this client?')) return;

    try {
      await deleteDoc(doc(db, `users/${user.uid}/clients`, clientId));
      toast.success('Client deleted successfully!');
    } catch (error) {
      console.error('Error deleting client:', error);
      toast.error('Failed to delete client');
    }
  };

  const handleEditClick = (client: any) => {
    setEditForm({
      id: client.id,
      name: client.name || '',
      email: client.email || '',
      phone: client.phone || '',
      company: client.company || '',
      address: client.address || '',
      notes: client.notes || '',
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateClient = async () => {
    if (!user || !editForm?.id || !editForm?.name || !editForm?.email) {
      toast.error('Please fill in name and email');
      return;
    }

    setIsUpdating(true);
    try {
      const clientRef = doc(db, `users/${user.uid}/clients`, editForm.id);
      await updateDoc(clientRef, {
        name: editForm.name,
        email: editForm.email,
        phone: editForm.phone || null,
        company: editForm.company || null,
        address: editForm.address || null,
        notes: editForm.notes || null,
        updatedAt: new Date().toISOString(),
      });

      toast.success('Client updated successfully!');
      setIsEditDialogOpen(false);
      setEditForm(null);
    } catch (error) {
      console.error('Error updating client:', error);
      toast.error('Failed to update client');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleGenerateClientNotes = async (client: any) => {
    setSelectedClientForNotes(client);
    setShowClientNotesModal(true);
    setClientNotes(null);
    setIsGeneratingNotes(true);

    try {
      const clientData: ClientData = {
        id: client.id,
        name: client.name,
        email: client.email,
        phone: client.phone,
        company: client.company,
        address: client.address,
      };

      // Get related invoices for this client
      const relatedInvoices = invoices?.filter((inv: any) => inv.clientId === client.id || inv.clientName === client.name) || [];

      const notes = await generateClientNotes(clientData, relatedInvoices);
      setClientNotes(notes);
    } catch (error: any) {
      console.error('Error generating client notes:', error);
      toast.error(error.message || 'Failed to generate client notes. Please check your AI API configuration.');
    } finally {
      setIsGeneratingNotes(false);
    }
  };

  const handleGenerateEmailDraft = async () => {
    if (!selectedClient) return;
    setIsGeneratingEmail(true);
    
    try {
      const messages = [
        {
          role: 'system' as const,
          content: 'You are a professional business assistant. Write a short, friendly, and professional email to a client. Use proper formatting. Do not include subject line placeholders like [Subject: ...], just write the email body.'
        },
        {
          role: 'user' as const,
          content: `Write a short, friendly check-in email to my client, ${selectedClient.name}. We use BlizFlow for our business management.`
        }
      ];
      
      const content = await callOpenRouter(messages);
      if (content) {
        setEmailContent(content);
        if (!emailSubject) {
          setEmailSubject(`Following up - ${user?.displayName || 'Your Team'}`);
        }
        toast.success('Email draft generated!');
      }
    } catch (error: any) {
      console.error('Error generating email draft:', error);
      toast.error('Failed to generate draft. Please try again.');
    } finally {
      setIsGeneratingEmail(false);
    }
  };

  const handleSaveClientNotes = async () => {
    if (!selectedClientForNotes || !user || !clientNotes) return;
    setIsSavingNotes(true);
    
    try {
      const clientRef = doc(db, `users/${user.uid}/clients`, selectedClientForNotes.id);
      
      // Combine existing notes with new AI notes if there are existing notes
      const existingNotes = selectedClientForNotes.notes ? selectedClientForNotes.notes + '\n\n' : '';
      const newNotes = existingNotes + '--- AI Notes ---\n' + clientNotes;
      
      await updateDoc(clientRef, {
        notes: newNotes,
        updatedAt: new Date().toISOString(),
      });
      
      toast.success('Notes saved to client profile!');
      setShowClientNotesModal(false);
      setSelectedClientForNotes(null);
      setClientNotes(null);
    } catch (error: any) {
      console.error('Error saving client notes:', error);
      toast.error('Failed to save notes.');
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    // Check total size limit (10MB)
    const totalSize = files.reduce((acc, file) => acc + file.size, 0);
    if (totalSize > 10 * 1024 * 1024) {
      toast.error('Total attachments size cannot exceed 10MB');
      // Reset input
      e.target.value = '';
      return;
    }

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          // Extract base64 part only
          const base64Content = result.split(',')[1];
          setEmailAttachments(prev => [...prev, {
            filename: file.name,
            content: base64Content,
            type: file.type || 'application/octet-stream'
          }]);
        }
      };
      reader.readAsDataURL(file);
    });
    // Reset input so the same file can be selected again if removed
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20">
      <div className="container mx-auto py-6 lg:py-8 px-4 sm:px-6 max-w-7xl">
        {/* Header Section */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Clients
              </h1>
              <p className="text-muted-foreground mt-2 text-sm sm:text-base">Manage and organize your client relationships</p>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Client
                </Button>
              </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Client</DialogTitle>
              <DialogDescription>Add a new client to your database</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <div className="relative w-full">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground md:hidden">
                    <User className="w-5 h-5" />
                  </span>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Client name"
                    className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <div className="relative w-full">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground md:hidden">
                    <Mail className="w-5 h-5" />
                  </span>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="client@example.com"
                    className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <div className="relative w-full">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground md:hidden">
                    <Phone className="w-5 h-5" />
                  </span>
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone number"
                    className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="company">Company</Label>
                <div className="relative w-full">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground md:hidden">
                    <Building className="w-5 h-5" />
                  </span>
                  <Input
                    id="company"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Company name"
                    className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <div className="relative w-full">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground md:hidden">
                    <MapPin className="w-5 h-5" />
                  </span>
                  <Input
                    id="address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Address"
                    className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional notes about this client..."
                  className="min-h-[100px] resize-none"
                />
              </div>
              <Button type="button" onClick={handleAddClient} disabled={isSaving} className="w-full">
                {isSaving ? 'Adding...' : 'Add Client'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
          </div>
        </div>

      {loading ? (
        <Card className="bg-white dark:bg-gray-800/50 shadow-lg border-0">
          <CardContent className="py-12">
            <div className="flex flex-col items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400 mb-4" />
              <p className="text-center text-muted-foreground">Loading clients...</p>
            </div>
          </CardContent>
        </Card>
      ) : !clients || clients.length === 0 ? (
        <Card className="bg-white dark:bg-gray-800/50 shadow-lg border-0">
          <CardContent className="py-16 text-center">
            <div className="max-w-md mx-auto">
              <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-full flex items-center justify-center">
                <Users className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">No clients yet</h3>
              <p className="text-muted-foreground mb-6">Get started by adding your first client</p>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Your First Client
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Client</DialogTitle>
                    <DialogDescription>Add a new client to your database</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="name-empty">Name *</Label>
                      <Input
                        id="name-empty"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Client name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email-empty">Email *</Label>
                      <Input
                        id="email-empty"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="client@example.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone-empty">Phone</Label>
                      <Input
                        id="phone-empty"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Phone number"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="company-empty">Company</Label>
                      <Input
                        id="company-empty"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Company name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address-empty">Address</Label>
                      <Input
                        id="address-empty"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Address"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notes-empty">Notes</Label>
                      <Textarea
                        id="notes-empty"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Additional notes about this client..."
                        className="min-h-[80px] resize-none"
                      />
                    </div>
                    <Button type="button" onClick={handleAddClient} disabled={isSaving} className="w-full">
                      {isSaving ? 'Adding...' : 'Add Client'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {clients.map((client: any) => (
            <Card 
              key={client.id}
              className="bg-white dark:bg-gray-800/50 shadow-md hover:shadow-lg transition-all duration-200 border-l-4 border-l-blue-500 dark:border-l-blue-400 group"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {client.name}
                    </CardTitle>
                    <CardDescription className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      {client.company || 'No company'}
                    </CardDescription>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-600 dark:text-blue-400 font-semibold text-sm">
                      {client.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2.5 mb-4">
                  {client.email && (
                    <div className="flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-300">
                      <div className="p-1.5 bg-blue-50 dark:bg-blue-900/20 rounded-md">
                        <Mail className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <span className="truncate">{client.email}</span>
                    </div>
                  )}
                  {client.phone && (
                    <div className="flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-300">
                      <div className="p-1.5 bg-green-50 dark:bg-green-900/20 rounded-md">
                        <Phone className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
                      </div>
                      <span>{client.phone}</span>
                    </div>
                  )}
                  {client.company && (
                    <div className="flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-300">
                      <div className="p-1.5 bg-purple-50 dark:bg-purple-900/20 rounded-md">
                        <Building className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                      </div>
                      <span className="truncate">{client.company}</span>
                    </div>
                  )}
                  {client.notes && (
                    <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2 mb-1.5">
                        <StickyNote className="h-3.5 w-3.5 text-slate-500" />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Notes</span>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-3 leading-relaxed">
                        {client.notes}
                      </p>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-200 dark:border-gray-700">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleGenerateClientNotes(client)}
                    className="flex-1 bg-gradient-to-r from-purple-50 to-purple-100 hover:from-purple-100 hover:to-purple-200 dark:from-purple-900/20 dark:to-purple-900/30 dark:hover:from-purple-900/30 dark:hover:to-purple-900/40 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700 font-medium"
                  >
                    <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                    AI Notes
                  </Button>
                  {client.email && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedClient(client);
                        setEmailSubject(`Hello ${client.name}`);
                        setEmailContent(`Dear ${client.name},\n\nI hope this email finds you well.\n\nBest regards,\n${user?.displayName || 'Your Team'}`);
                        setEmailAttachments([]);
                        setShowEmailModal(true);
                      }}
                      className="flex-1 bg-gradient-to-r from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200 dark:from-blue-900/20 dark:to-blue-900/30 dark:hover:from-blue-900/30 dark:hover:to-blue-900/40 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700 font-medium"
                    >
                      <Mail className="h-3.5 w-3.5 mr-2" />
                      Email
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEditClick(client)}
                    className="text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteClient(client.id)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 border-red-200 dark:border-red-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Send Email Modal */}
      {showEmailModal && selectedClient && (
        <Dialog open={showEmailModal} onOpenChange={setShowEmailModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Send Email to {selectedClient.name}
              </DialogTitle>
              <DialogDescription>
                Send an email to {selectedClient.email}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>Subject *</Label>
                <Input
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Email subject"
                />
              </div>
              <div>
                <Label>Message *</Label>
                <div className="relative">
                  <Textarea
                    value={emailContent}
                    onChange={(e) => setEmailContent(e.target.value)}
                    rows={8}
                    placeholder="Your message here..."
                    className="resize-y"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute bottom-2 right-2 h-8 text-xs bg-purple-100/50 hover:bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:hover:bg-purple-900/50 dark:text-purple-300"
                    onClick={handleGenerateEmailDraft}
                    disabled={isGeneratingEmail}
                  >
                    {isGeneratingEmail ? (
                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    ) : (
                      <Sparkles className="h-3 w-3 mr-1" />
                    )}
                    {isGeneratingEmail ? 'Drafting...' : 'AI Draft'}
                  </Button>
                </div>
              </div>
              <div>
                <Label>Attachments</Label>
                <div className="mt-2 space-y-2">
                  <Input 
                    type="file" 
                    multiple 
                    onChange={handleFileUpload} 
                    className="cursor-pointer file:cursor-pointer file:bg-blue-50 file:text-blue-700 file:border-0 file:rounded-md file:px-4 file:py-1 file:mr-4 hover:file:bg-blue-100 dark:file:bg-blue-900/30 dark:file:text-blue-300"
                  />
                  {emailAttachments.length > 0 && (
                    <div className="flex flex-col gap-2 mt-2 max-h-[150px] overflow-y-auto pr-2">
                      {emailAttachments.map((att, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-900/50 rounded-md border border-slate-100 dark:border-slate-800 text-sm">
                          <span className="truncate max-w-[80%]">{att.filename}</span>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-6 w-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                            onClick={() => setEmailAttachments(prev => prev.filter((_, i) => i !== index))}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setShowEmailModal(false);
                    setSelectedClient(null);
                    setEmailSubject('');
                    setEmailContent('');
                    setEmailAttachments([]);
                  }}
                  disabled={sendingEmailId === selectedClient.id}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                  onClick={async () => {
                    if (!emailSubject || !emailContent) {
                      toast.error('Please fill in subject and message');
                      return;
                    }

                    if (!user?.email) {
                      toast.error('You must be logged in to send emails');
                      return;
                    }

                    setSendingEmailId(selectedClient.id);
                    try {
                      const response = await fetch('/api/emails/bulk-send', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                          recipients: [selectedClient.email],
                          subject: emailSubject,
                          html: emailContent.replace(/\n/g, '<br>'),
                          text: emailContent,
                          emailPurpose: 'notifications',
                          attachments: emailAttachments.length > 0 ? emailAttachments : undefined,
                        }),
                      });

                      const result = await response.json();
                      
                      if (result.success) {
                        toast.success(`Email sent to ${selectedClient.name}!`);
                        setShowEmailModal(false);
                        setSelectedClient(null);
                        setEmailSubject('');
                        setEmailContent('');
                        setEmailAttachments([]);
                      } else {
                        toast.error(result.error || 'Failed to send email');
                      }
                    } catch (error: any) {
                      console.error('Error sending email:', error);
                      toast.error(error.message || 'Failed to send email');
                    } finally {
                      setSendingEmailId(null);
                    }
                  }}
                  disabled={sendingEmailId === selectedClient.id || !emailSubject || !emailContent}
                >
                  {sendingEmailId === selectedClient.id ? (
                    <>
                      <Send className="h-4 w-4 mr-2 animate-pulse" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Send Email
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* AI Client Notes Modal */}
      <AIClientNotesModal
        isOpen={showClientNotesModal}
        onClose={() => {
          setShowClientNotesModal(false);
          setSelectedClientForNotes(null);
          setClientNotes(null);
        }}
        client={selectedClientForNotes}
        clientNotes={clientNotes}
        setClientNotes={setClientNotes}
        isGenerating={isGeneratingNotes}
        onRegenerate={() => handleGenerateClientNotes(selectedClientForNotes)}
        onSave={handleSaveClientNotes}
        isSaving={isSavingNotes}
      />

      {/* Edit Client Modal */}
      {isEditDialogOpen && editForm && (
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Client</DialogTitle>
              <DialogDescription>Update client information</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Name *</Label>
                <div className="relative w-full">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground md:hidden">
                    <User className="w-5 h-5" />
                  </span>
                  <Input
                    id="edit-name"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    placeholder="Client name"
                    className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email *</Label>
                <div className="relative w-full">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground md:hidden">
                    <Mail className="w-5 h-5" />
                  </span>
                  <Input
                    id="edit-email"
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    placeholder="client@example.com"
                    className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Phone</Label>
                <div className="relative w-full">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground md:hidden">
                    <Phone className="w-5 h-5" />
                  </span>
                  <Input
                    id="edit-phone"
                    type="tel"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    placeholder="Phone number"
                    className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-company">Company</Label>
                <div className="relative w-full">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground md:hidden">
                    <Building className="w-5 h-5" />
                  </span>
                  <Input
                    id="edit-company"
                    value={editForm.company}
                    onChange={(e) => setEditForm({ ...editForm, company: e.target.value })}
                    placeholder="Company name"
                    className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-address">Address</Label>
                <div className="relative w-full">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground md:hidden">
                    <MapPin className="w-5 h-5" />
                  </span>
                  <Input
                    id="edit-address"
                    value={editForm.address}
                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                    placeholder="Address"
                    className="w-full h-12 min-h-[49px] rounded-md border border-input bg-background pl-10 md:pl-4 pr-4 text-sm md:text-base leading-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-notes">Notes</Label>
                <Textarea
                  id="edit-notes"
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  placeholder="Additional notes about this client..."
                  className="min-h-[100px] resize-none"
                />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} disabled={isUpdating} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={handleUpdateClient} disabled={isUpdating} className="flex-1">
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
      </div>
    </div>
  );
}


interface AIClientNotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: any;
  clientNotes: string | null;
  setClientNotes: (notes: string) => void;
  isGenerating: boolean;
  onRegenerate: () => void;
  onSave: () => void;
  isSaving: boolean;
}

function AIClientNotesModal({
  isOpen,
  onClose,
  client,
  clientNotes,
  setClientNotes,
  isGenerating,
  onRegenerate,
  onSave,
  isSaving
}: AIClientNotesModalProps) {
  const [notesMode, setNotesMode] = useState<"edit" | "preview">("preview");

  if (!client) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col p-0">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            AI-Generated Notes: {client.name}
          </DialogTitle>
          <DialogDescription>
            AI-powered summary and talking points for your client meeting
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {isGenerating ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-purple-600 mb-4" />
              <p className="text-muted-foreground">Generating client notes...</p>
            </div>
          ) : clientNotes ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex bg-muted p-1 rounded-md">
                  <Button 
                    variant={notesMode === "preview" ? "secondary" : "ghost"} 
                    size="sm" 
                    className="h-8 text-xs px-3"
                    onClick={() => setNotesMode("preview")}
                  >
                    <Eye className="h-3 w-3 mr-1.5" />
                    Preview
                  </Button>
                  <Button 
                    variant={notesMode === "edit" ? "secondary" : "ghost"} 
                    size="sm" 
                    className="h-8 text-xs px-3"
                    onClick={() => setNotesMode("edit")}
                  >
                    <Edit className="h-3 w-3 mr-1.5" />
                    Edit
                  </Button>
                </div>
              </div>

              <div className="bg-muted/50 rounded-lg border border-border/50 min-h-[350px] flex flex-col">
                {notesMode === "edit" ? (
                  <Textarea 
                    value={clientNotes || ""}
                    onChange={(e) => setClientNotes(e.target.value)}
                    className="flex-1 min-h-[350px] text-sm leading-relaxed border-none bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 resize-none p-6"
                    placeholder="AI generated notes..."
                  />
                ) : (
                  <div className="flex-1 p-6 prose prose-sm dark:prose-invert max-w-none overflow-y-auto bg-white/50 dark:bg-gray-900/20">
                    <ReactMarkdown>
                      {(clientNotes || "*No notes generated yet.*")
                        .replace(/<br\s*\/?>/gi, "\n")
                        .replace(/\\n/g, "\n")}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Failed to generate notes. Please try again.</p>
            </div>
          )}
        </div>

        <div className="p-6 pt-2 border-t mt-auto bg-muted/20">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="flex-1 min-w-[100px]"
              onClick={onClose}
            >
              Close
            </Button>
            <Button
              variant="secondary"
              className="flex-1 min-w-[120px] bg-purple-100 hover:bg-purple-200 text-purple-700 dark:bg-purple-900/30 dark:hover:bg-purple-900/50 dark:text-purple-300"
              onClick={onRegenerate}
              disabled={isGenerating || isSaving}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Regenerate
            </Button>
            <Button
              variant="default"
              className="flex-[2] min-w-[140px] bg-purple-600 hover:bg-purple-700 text-white"
              onClick={onSave}
              disabled={isSaving || !clientNotes}
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <StickyNote className="h-4 w-4 mr-2" />
                  Save to Client
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
