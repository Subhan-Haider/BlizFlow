'use client';

import { InvoiceDesigner } from '@/components/InvoiceDesigner';
import { readDesign } from '@/lib/invoice-design';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, X, Upload, Download, ArrowLeft, Bot, Zap, RefreshCw, Loader2, Save, Send, Trash2, Image as ImageIcon } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { downloadInvoiceAsPDF, downloadInvoiceAsHTML } from '@/lib/utils/invoice-pdf';
import Link from 'next/link';
import { uploadInvoiceLogo } from '@/lib/utils/uploadInvoiceLogo';
import { callOpenRouter } from '@/lib/api/openrouter';

interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  productId?: string;
  variantId?: string;
  maxQuantity?: number;
}

interface Client {
  id: string;
  name: string;
  email: string;
}

export default function EditInvoicePage() {
  const { user } = useUser();
  const router = useRouter();
  const params = useParams();
  const invoiceId = params?.invoiceId as string;

  // Fetch clients using useCollection hook
  const { data: clients, loading: clientsLoading } = useCollection(
    user ? `users/${user.uid}/clients` : null,
    { limitCount: 100 }
  );

  // Get owner ID for fetching products (for staff, use ownerId; for owner, use own uid)
  const [ownerId, setOwnerId] = useState<string | null>(null);
  useEffect(() => {
    const getOwnerId = async () => {
      if (!user) return;
      const roleService = (await import('@/services/roleService')).default;
      const userRole = await roleService.getUserRole(user.uid);
      const id = userRole === 'owner' ? user.uid : (await roleService.getOwnerId(user.uid)) || user.uid;
      setOwnerId(id);
    };
    getOwnerId();
  }, [user]);

  // Fetch products from inventory
  const { data: products, loading: productsLoading } = useCollection(
    ownerId ? `users/${ownerId}/inventory` : null,
    { limitCount: 500 }
  );

  const [loading, setLoading] = useState(true);
  const [clientId, setClientId] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [design, setDesign] = useState(() => readDesign());
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [lineItems, setLineItems] = useState<LineItem[]>([
    { description: '', quantity: 1, unitPrice: 0, total: 0 }
  ]);
  const [isSaving, setIsSaving] = useState(false);
  const [isClientDialogOpen, setIsClientDialogOpen] = useState(false);

  // New client form state
  const [newClientName, setNewClientName] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientCompany, setNewClientCompany] = useState('');
  const [newClientAddress, setNewClientAddress] = useState('');
  const [newClientNotes, setNewClientNotes] = useState('');
  const [isAddingClient, setIsAddingClient] = useState(false);

  // Company information (optional)
  const [companyName, setCompanyName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [companyTaxId, setCompanyTaxId] = useState('');

  // Customer information (optional - can override client data)
  const [customerName, setCustomerName] = useState('');
  const [customerCompany, setCustomerCompany] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');

  // Discount and tax settings
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState<string>('0');
  const [taxRate, setTaxRate] = useState<string>('10');
  const [isTaxFree, setIsTaxFree] = useState(false);
  const [notes, setNotes] = useState('');
  const [generatingNotes, setGeneratingNotes] = useState(false);

  // Currency and payment options
  const [currency, setCurrency] = useState('USD');
  const [enableRecurring, setEnableRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState<'monthly' | 'weekly' | 'quarterly' | 'yearly'>('monthly');
  const [recurringEndDate, setRecurringEndDate] = useState('');
  const [enablePartialPayments, setEnablePartialPayments] = useState(false);
  const [enablePaymentReminders, setEnablePaymentReminders] = useState(true);
  const [reminderDays, setReminderDays] = useState([7, 3, 1]);
  const [status, setStatus] = useState('sent');

  // Load invoice data
  useEffect(() => {
    const loadInvoice = async () => {
      if (!user || !invoiceId) return;

      setLoading(true);
      try {
        const invoiceDoc = await getDoc(doc(db, `users/${user.uid}/invoices`, invoiceId));

        if (!invoiceDoc.exists()) {
          toast.error('Invoice not found');
          router.push('/invoices');
          return;
        }

        const invoice = invoiceDoc.data();

        // Set all form fields from invoice data
        setInvoiceNumber(invoice.invoiceNumber || invoice.invoice_number || '');
        setClientId(invoice.clientId || invoice.client_id || '');
        setIssueDate(invoice.issueDate || invoice.issue_date || new Date().toISOString().split('T')[0]);
        setDueDate(invoice.dueDate || invoice.due_date || '');
        setDesign(readDesign(invoice.invoiceDesign, invoice.showBranding));
        setLogoUrl(invoice.logoUrl || invoice.logo_url || null);
        setLineItems(invoice.lineItems || invoice.line_items || [{ description: '', quantity: 1, unitPrice: 0, total: 0 }]);
        setCompanyName(invoice.companyName || invoice.company_name || '');
        setCompanyAddress(invoice.companyAddress || invoice.company_address || '');
        setCompanyPhone(invoice.companyPhone || invoice.company_phone || '');
        setCompanyEmail(invoice.companyEmail || invoice.company_email || '');
        setCompanyWebsite(invoice.companyWebsite || invoice.company_website || '');
        setCompanyTaxId(invoice.companyTaxId || invoice.company_tax_id || '');
        setCustomerName(invoice.customerName || invoice.customer_name || invoice.clientName || invoice.client_name || '');
        setCustomerCompany(invoice.customerCompany || invoice.customer_company || '');
        setCustomerAddress(invoice.customerAddress || invoice.customer_address || '');
        setCustomerPhone(invoice.customerPhone || invoice.customer_phone || '');
        setCustomerEmail(invoice.customerEmail || invoice.customer_email || invoice.clientEmail || invoice.client_email || '');
        setDiscountType(invoice.discountType || invoice.discount_type || 'percent');
        setDiscountValue(String(invoice.discountValue || invoice.discount_value || 0));
        setTaxRate(String(invoice.taxRate || invoice.tax_rate || 10));
        setIsTaxFree(invoice.isTaxFree || invoice.is_tax_free || false);
        setNotes(invoice.notes || '');
        setCurrency(invoice.currency || 'USD');
        setEnableRecurring(invoice.enableRecurring || invoice.enable_recurring || false);
        setRecurringFrequency(invoice.recurringFrequency || invoice.recurring_frequency || 'monthly');
        setRecurringEndDate(invoice.recurringEndDate || invoice.recurring_end_date || '');
        setEnablePartialPayments(invoice.enablePartialPayments || invoice.enable_partial_payments || false);
        setEnablePaymentReminders(invoice.enablePaymentReminders !== false);
        setReminderDays(invoice.reminderDays || invoice.reminder_days || [7, 3, 1]);
        setStatus(invoice.status || 'sent');
      } catch (error) {
        console.error('Error loading invoice:', error);
        toast.error('Failed to load invoice');
        router.push('/invoices');
      } finally {
        setLoading(false);
      }
    };

    loadInvoice();
  }, [user, invoiceId, router]);

  // Calculate totals whenever line items change
  useEffect(() => {
    setLineItems(items =>
      items.map(item => ({
        ...item,
        total: item.quantity * item.unitPrice
      }))
    );
  }, [lineItems.map(i => `${i.quantity}-${i.unitPrice}`).join(',')]);

  // Calculate invoice totals
  const subtotal = lineItems.reduce((sum, item) => sum + item.total, 0);

  const discountNum = parseFloat(discountValue) || 0;
  const taxRateNum = parseFloat(taxRate) || 0;

  // Calculate discount
  const discountAmount = discountType === 'percent'
    ? (subtotal * discountNum / 100)
    : discountNum;

  const subtotalAfterDiscount = Math.max(0, subtotal - discountAmount);

  // Calculate tax (only if not tax-free)
  const tax = isTaxFree ? 0 : (subtotalAfterDiscount * taxRateNum / 100);

  const total = subtotalAfterDiscount + tax;

  // Handle logo upload
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    e.currentTarget.value = '';
    setUploadingLogo(true);
    try {
      setLogoUrl(await uploadInvoiceLogo(file));
      toast.success('Logo saved to server storage');
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      toast.error(error.message || 'Failed to upload logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  // Add new client
  const handleAddClient = async () => {
    if (!user || !newClientName || !newClientEmail) return;

    setIsAddingClient(true);
    try {
      const { addDoc, collection } = await import('firebase/firestore');
      const newClient = {
        name: newClientName,
        email: newClientEmail,
        phone: newClientPhone || null,
        company: newClientCompany || null,
        address: newClientAddress || null,
        notes: newClientNotes || null,
        createdAt: new Date().toISOString(),
      };

      const docRef = await addDoc(
        collection(db, `users/${user.uid}/clients`),
        newClient
      );

      setClientId(docRef.id);
      setNewClientName('');
      setNewClientEmail('');
      setNewClientPhone('');
      setNewClientCompany('');
      setNewClientAddress('');
      setNewClientNotes('');
      setIsClientDialogOpen(false);
      toast.success('Client added successfully');
    } catch (error) {
      console.error('Error adding client:', error);
      toast.error('Failed to add client');
    } finally {
      setIsAddingClient(false);
    }
  };

  // Add line item
  const addLineItem = () => {
    setLineItems([...lineItems, {
      description: '',
      quantity: 1,
      unitPrice: 0,
      total: 0
    }]);
  };

  // Remove line item
  const removeLineItem = (index: number) => {
    if (lineItems.length > 1) {
      setLineItems(lineItems.filter((_, i) => i !== index));
    }
  };

  // Update line item
  const updateLineItem = (index: number, field: keyof LineItem, value: any) => {
    setLineItems(items =>
      items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  // Generate notes with AI
  const handleGenerateNotes = async () => {
    if (!clientId && !customerName) {
      toast.error('Please select a client or enter customer name first');
      return;
    }

    if (!user) {
      toast.error('Please sign in to generate notes');
      return;
    }

    setGeneratingNotes(true);
    try {
      const selectedClient = clients?.find(c => c.id === clientId);
      const clientName = customerName || selectedClient?.name || 'the client';
      const invoiceTotal = total.toFixed(2);
      const dueDateFormatted = dueDate ? new Date(dueDate).toLocaleDateString() : 'the due date';

      // Get auth token
      const token = await user.getIdToken();

      // Determine invoice type based on line items
      let invoiceType: 'standard' | 'services' | 'products' | 'recurring' | 'project' = 'standard';
      if (lineItems.some((item: any) => item.description?.toLowerCase().includes('service'))) {
        invoiceType = 'services';
      } else if (lineItems.some((item: any) => item.description?.toLowerCase().includes('product'))) {
        invoiceType = 'products';
      } else if (lineItems.some((item: any) => item.description?.toLowerCase().includes('subscription'))) {
        invoiceType = 'recurring';
      } else if (lineItems.some((item: any) => item.description?.toLowerCase().includes('project'))) {
        invoiceType = 'project';
      }

      const promptData = {
        client: clientName,
        total: `$${invoiceTotal}`,
        due: dueDateFormatted,
        type: invoiceType,
        items: lineItems.map((item: any) => item.description).filter(Boolean).join(', '),
      };

      const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
        {
          role: 'system',
          content: 'You are a professional billing assistant. Generate a brief, polite "Notes" section for an invoice. Keep it 1-3 sentences. Express gratitude and clearly state the payment terms based on the provided details. Output ONLY the notes text directly without quotes.'
        },
        {
          role: 'user',
          content: `Write invoice notes. Client: ${promptData.client}. Total: ${promptData.total}. Due: ${promptData.due}. Items: ${promptData.items}.`
        }
      ];

      // Use central OpenRouter API service
      const content = await callOpenRouter(messages);

      if (content) {
        setNotes(content);
        toast.success(`Notes generated successfully!`);
      } else {
        throw new Error('The AI assistant was unable to generate notes at this time.');
      }
    } catch (error: any) {
      console.error('Error in handleGenerateNotes:', error);
      toast.error(error.message || 'Failed to generate notes. Please write them manually.');
    } finally {
      setGeneratingNotes(false);
    }
  };

  // Update invoice
  const handleUpdateInvoice = async () => {
    if (!user) {
      toast.error('You must be logged in to update an invoice');
      return;
    }

    if (!customerName && !clientId) {
      toast.error('Please enter customer name or select a client');
      return;
    }

    if (!invoiceNumber) {
      toast.error('Please enter an invoice number');
      return;
    }

    if (!issueDate) {
      toast.error('Please select an issue date');
      return;
    }

    if (lineItems.some(item => !item.description || item.quantity <= 0 || item.unitPrice <= 0)) {
      toast.error('Please fill in all line items correctly');
      return;
    }

    setIsSaving(true);

    try {
      const selectedClient = clients?.find(c => c.id === clientId);

      const invoiceData = {
        invoiceNumber,
        clientId,
        clientName: customerName || selectedClient?.name || '',
        clientEmail: customerEmail || selectedClient?.email || '',
        issueDate,
        dueDate,
        status,
        lineItems: lineItems.map(({ total, ...rest }) => ({
          ...rest,
          total: rest.quantity * rest.unitPrice
        })),
        subtotal,
        discountType,
        discountValue,
        discountAmount,
        subtotalAfterDiscount,
        taxRate,
        isTaxFree,
        tax,
        total,
        invoiceDesign: design,
        logoUrl: logoUrl || null,
        notes: notes || null,
        // Company information
        companyName: companyName || null,
        companyAddress: companyAddress || null,
        companyPhone: companyPhone || null,
        companyEmail: companyEmail || null,
        companyWebsite: companyWebsite || null,
        companyTaxId: companyTaxId || null,
        // Customer information
        customerName: customerName || null,
        customerCompany: customerCompany || null,
        customerAddress: customerAddress || null,
        customerPhone: customerPhone || null,
        customerEmail: customerEmail || null,
        // Payment options
        currency: currency || 'USD',
        enableRecurring: enableRecurring || false,
        recurringFrequency: enableRecurring ? recurringFrequency : null,
        recurringEndDate: enableRecurring && recurringEndDate ? recurringEndDate : null,
        enablePartialPayments: enablePartialPayments || false,
        enablePaymentReminders: enablePaymentReminders !== false,
        reminderDays: enablePaymentReminders ? reminderDays : [],
        updatedAt: new Date().toISOString(),
      };

      await updateDoc(doc(db, `users/${user.uid}/invoices`, invoiceId), invoiceData);

      toast.success('Invoice updated successfully!');

      // Send email notification to customer if email provided and invoice was changed significantly
      if (invoiceData.customerEmail) {
        try {
          const { emailNotifications } = await import('@/lib/utils/emailNotifications');
          await emailNotifications.invoiceCreated({
            to: invoiceData.customerEmail,
            invoiceNumber: invoiceData.invoiceNumber || '',
            amount: invoiceData.total ? invoiceData.total.toFixed(2) : '0.00',
            dueDate: invoiceData.dueDate || '',
            variables: {
              name: invoiceData.customerName || 'Customer',
              companyName: invoiceData.companyName || 'BizFlow',
              invoiceId: invoiceId,
              userId: user.uid,
            },
          });
        } catch (emailError) {
          console.error('Failed to send invoice update email:', emailError);
          // Don't fail if email fails
        }
      }

      router.push('/invoices');
    } catch (error) {
      console.error('Error updating invoice:', error);
      toast.error('Failed to update invoice. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading...</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading invoice...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl py-3 sm:py-6">
      <header className="mb-6">
        <Link href="/invoices" className="inline-flex items-center gap-2 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="size-4" /> Invoices
        </Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Edit invoice</h1>
      </header>

      <Card className="rounded-xl border-border/80 bg-card shadow-sm">
        <CardContent className="space-y-6 p-4 sm:p-6">
          <InvoiceDesigner design={design} onChange={setDesign} companyName={companyName} logoUrl={logoUrl} ownerId={user?.uid} />
          {/* Logo Upload */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 p-3 sm:px-4">
            <div>
              <p className="text-sm font-semibold">Company logo</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Optional. Appears on this invoice.</p>
            </div>
            <div>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleLogoUpload}
                disabled={uploadingLogo}
                className="peer sr-only"
                id="logo-upload"
              />
              <label
                htmlFor="logo-upload"
                className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-600"
              >
                {uploadingLogo ? (
                  <RefreshCw aria-hidden="true" className="size-4 animate-spin" />
                ) : logoUrl && failedLogoUrl !== logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt="" className="size-7 object-contain" onError={() => setFailedLogoUrl(logoUrl)} />
                ) : (
                  <Upload aria-hidden="true" className="size-4" />
                )}
                {uploadingLogo ? 'Uploading…' : logoUrl ? 'Replace logo' : 'Upload logo'}
              </label>
            </div>
          </div>

          {/* Customer Information Section */}
          <section aria-labelledby="invoice-customer" className="border-b border-border/70 pb-6">
            <h2 id="invoice-customer" className="mb-4 text-lg font-semibold tracking-tight">Customer details</h2>
            <div className="mb-4">
              <Label htmlFor="client">Select Existing Client (Optional)</Label>
              <div className="flex gap-2 mt-2">
                <select
                  id="client"
                  value={clientId}
                  onChange={(e) => {
                    setClientId(e.target.value);
                    const selected = clients?.find(c => c.id === e.target.value);
                    if (selected) {
                      setCustomerName(selected.name);
                      setCustomerEmail(selected.email);
                    }
                  }}
                  className="flex-1 h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  disabled={clientsLoading}
                >
                  <option value="">Select a client (optional)</option>
                  {clients?.map(client => (
                    <option key={client.id} value={client.id}>
                      {client.name} ({client.email})
                    </option>
                  ))}
                </select>
                <Dialog open={isClientDialogOpen} onOpenChange={setIsClientDialogOpen}>
                  <DialogTrigger asChild>
                    <Button type="button" variant="outline" size="icon">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add New Client</DialogTitle>
                      <DialogDescription>
                        Add a new client to your database
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div>
                        <Label htmlFor="client-name">Name *</Label>
                        <Input
                          id="client-name"
                          value={newClientName}
                          onChange={(e) => setNewClientName(e.target.value)}
                          placeholder="Client name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="client-email">Email *</Label>
                        <Input
                          id="client-email"
                          type="email"
                          value={newClientEmail}
                          onChange={(e) => setNewClientEmail(e.target.value)}
                          placeholder="client@example.com"
                        />
                      </div>
                      <div>
                        <Label htmlFor="client-phone">Phone</Label>
                        <Input
                          id="client-phone"
                          value={newClientPhone}
                          onChange={(e) => setNewClientPhone(e.target.value)}
                          placeholder="Phone number"
                        />
                      </div>
                      <div>
                        <Label htmlFor="client-company">Company</Label>
                        <Input
                          id="client-company"
                          value={newClientCompany}
                          onChange={(e) => setNewClientCompany(e.target.value)}
                          placeholder="Company name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="client-address">Address</Label>
                        <Input
                          id="client-address"
                          value={newClientAddress}
                          onChange={(e) => setNewClientAddress(e.target.value)}
                          placeholder="Address"
                        />
                      </div>
                      <div>
                        <Label htmlFor="client-notes">Notes</Label>
                        <Textarea
                          id="client-notes"
                          value={newClientNotes}
                          onChange={(e) => setNewClientNotes(e.target.value)}
                          placeholder="Internal notes about this client..."
                          className="min-h-[100px] resize-none"
                        />
                      </div>
                      <Button
                        onClick={handleAddClient}
                        disabled={!newClientName || !newClientEmail || isAddingClient}
                        className="w-full"
                      >
                        {isAddingClient ? 'Adding...' : 'Add Client'}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
            <div className="grid gap-4 rounded-lg border border-border/70 bg-muted/20 p-3 sm:grid-cols-2 sm:p-4">
              <div>
                <Label htmlFor="customer-name" className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Customer Name</Label>
                <Input
                  id="customer-name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer full name"
                  className="mt-1 h-10 bg-white dark:bg-gray-900"
                />
              </div>
              <div>
                <Label htmlFor="customer-company" className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Customer Company</Label>
                <Input
                  id="customer-company"
                  value={customerCompany}
                  onChange={(e) => setCustomerCompany(e.target.value)}
                  placeholder="Customer company name"
                  className="mt-1 h-10 bg-white dark:bg-gray-900"
                />
              </div>
              <div>
                <Label htmlFor="customer-email" className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Customer Email</Label>
                <Input
                  id="customer-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="customer@example.com"
                  className="mt-1 h-10 bg-white dark:bg-gray-900"
                />
              </div>
              <div>
                <Label htmlFor="customer-phone" className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Customer Phone</Label>
                <Input
                  id="customer-phone"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+1 (555) 123-4567"
                  className="mt-1 h-10 bg-white dark:bg-gray-900"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="customer-address" className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Customer Address</Label>
                <Input
                  id="customer-address"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="123 Main St, City, State, ZIP"
                  className="mt-1 h-10 bg-white dark:bg-gray-900"
                />
              </div>
            </div>
          </section>

          <section aria-labelledby="invoice-details" className="border-b border-border/70 pb-6">
            <h2 id="invoice-details" className="mb-4 text-lg font-semibold tracking-tight">Invoice details</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 [&_input]:mt-1 [&_select]:mt-1">
            <div>
              <Label htmlFor="invoice-number">Invoice Number *</Label>
              <Input
                id="invoice-number"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="INV-2024-001"
              />
            </div>
            <div>
              <Label htmlFor="issue-date">Issue Date *</Label>
              <Input
                id="issue-date"
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="due-date">Due Date <span className="text-muted-foreground font-normal text-xs">(Optional)</span></Label>
              <Input
                id="due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
              <p className="text-[10px] text-muted-foreground mt-1">Leave empty if no due date applies</p>
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="draft">Draft</option>
                <option value="sent">Sent</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            </div>
          </section>

          {/* Line Items */}
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold tracking-tight">Line items</h2>
              <Button type="button" onClick={addLineItem} variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add item
              </Button>
            </div>
            {/* Header for Desktop */}
            <div className="mb-2 hidden grid-cols-12 gap-3 rounded-md bg-muted/60 px-3 py-2 xl:grid">
              <div className="col-span-5">
                <p className="text-sm font-medium text-muted-foreground">Description / Product</p>
              </div>
              <div className="col-span-2">
                <p className="text-sm font-medium text-muted-foreground">Quantity</p>
              </div>
              <div className="col-span-2">
                <p className="text-sm font-medium text-muted-foreground">Unit Price</p>
              </div>
              <div className="col-span-2">
                <p className="text-sm font-medium text-muted-foreground">Total</p>
              </div>
              <div className="col-span-1"></div>
            </div>

            <div className="space-y-4">
              {lineItems.map((item, index) => (
                <div key={index} className="grid grid-cols-12 items-end gap-3 rounded-lg border border-border/70 bg-muted/20 p-3 xl:items-center">
                  <div className="col-span-12 xl:col-span-5 min-w-0">
                    <Label className="xl:hidden mb-2 block">Description / Product</Label>
                    <div className="grid min-w-0 gap-2">
                      <select
                        value={item.productId || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val) {
                            const selectedProduct = products?.find((p: any) => p.id === val);
                            if (selectedProduct) {
                              const hasVariants = selectedProduct.variants && selectedProduct.variants.length > 0;
                              
                              if (!hasVariants) {
                                const isAlreadyAdded = lineItems.some((li, i) => i !== index && li.productId === val && !li.variantId);
                                if (isAlreadyAdded) {
                                  toast.error('This product is already added to the invoice.');
                                  return;
                                }
                                updateLineItem(index, 'productId', selectedProduct.id);
                                updateLineItem(index, 'variantId', undefined);
                                updateLineItem(index, 'description', selectedProduct.name || '');
                                updateLineItem(index, 'unitPrice', selectedProduct.price || 0);
                                updateLineItem(index, 'maxQuantity', selectedProduct.quantity || 0);
                                
                                const currentQty = Number(item.quantity) || 0;
                                if (selectedProduct.quantity !== undefined && currentQty > selectedProduct.quantity) {
                                  toast.error(`Only ${selectedProduct.quantity} units available in stock. Quantity updated.`);
                                  updateLineItem(index, 'quantity', selectedProduct.quantity);
                                }
                              } else {
                                updateLineItem(index, 'productId', selectedProduct.id);
                                updateLineItem(index, 'variantId', '');
                                updateLineItem(index, 'description', selectedProduct.name || '');
                                updateLineItem(index, 'unitPrice', selectedProduct.price || 0);
                                updateLineItem(index, 'maxQuantity', undefined);
                              }
                            }
                          } else {
                            updateLineItem(index, 'productId', undefined);
                            updateLineItem(index, 'variantId', undefined);
                            updateLineItem(index, 'maxQuantity', undefined);
                          }
                        }}
                        className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                        disabled={productsLoading || !products || products.length === 0}
                        title="Select a product from inventory"
                        aria-label="Select a product from inventory"
                      >
                        <option value="">Select Product (Optional)</option>
                        {products?.map((product: any) => (
                          <option key={product.id} value={product.id}>
                            {product.name} - ${product.price?.toFixed(2) || '0.00'} {product.sku ? `(${product.sku})` : ''}
                          </option>
                        ))}
                      </select>

                      {(() => {
                        const selectedProduct = products?.find((p: any) => p.id === item.productId);
                        if (selectedProduct?.variants && selectedProduct.variants.length > 0) {
                          return (
                            <select
                              value={item.variantId || ""}
                              onChange={(e) => {
                                const vId = e.target.value;
                                if (!vId) {
                                  updateLineItem(index, 'variantId', undefined);
                                  updateLineItem(index, 'maxQuantity', undefined);
                                  return;
                                }
                                
                                const isAlreadyAdded = lineItems.some((li, i) => i !== index && li.productId === item.productId && li.variantId === vId);
                                if (isAlreadyAdded) {
                                  toast.error('This model is already added to the invoice.');
                                  return;
                                }

                                const variant = selectedProduct.variants.find((v: any) => v.id === vId);
                                if (variant) {
                                  updateLineItem(index, 'variantId', vId);
                                  updateLineItem(index, 'description', `${selectedProduct.name} - ${variant.name}`);
                                  updateLineItem(index, 'unitPrice', variant.price || selectedProduct.price || 0);
                                  updateLineItem(index, 'maxQuantity', variant.quantity || 0);
                                  
                                  const currentQty = Number(item.quantity) || 0;
                                  if (variant.quantity !== undefined && currentQty > variant.quantity) {
                                    toast.error(`Only ${variant.quantity} units available in stock. Quantity updated.`);
                                    updateLineItem(index, 'quantity', variant.quantity);
                                  }
                                }
                              }}
                              className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 transition-all outline-none"
                            >
                              <option value="">Select Model...</option>
                              {selectedProduct.variants.map((v: any) => (
                                <option key={v.id} value={v.id}>
                                  {v.name} - ${v.price || selectedProduct.price} ({v.quantity} in stock)
                                </option>
                              ))}
                            </select>
                          );
                        }
                        return null;
                      })()}
                      <Textarea
                        aria-label="Item description"
                        value={item.description}
                        onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                        placeholder="Or enter description manually"
                        className="w-full min-w-0 min-h-[42px] py-2 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700"
                        rows={1}
                        autoResize={true}
                      />
                    </div>
                  </div>
                  <div className="col-span-6 xl:col-span-2">
                    <Label className="xl:hidden mb-2 block">Quantity {item.maxQuantity !== undefined && <span className="text-xs text-muted-foreground">(Max: {item.maxQuantity})</span>}</Label>
                    <Input
                      type="number"
                      min="1"
                      max={item.maxQuantity}
                      aria-label="Quantity"
                      value={item.quantity}
                      onChange={(e) => {
                        let val = Number(e.target.value) || 0;
                        if (item.maxQuantity !== undefined && item.productId) {
                          const otherItemsTotal = lineItems.reduce((acc, currentItem, currentIdx) => {
                            if (currentIdx !== index && currentItem.productId === item.productId && currentItem.variantId === item.variantId) {
                              return acc + (Number(currentItem.quantity) || 0);
                            }
                            return acc;
                          }, 0);
                          
                          if (val + otherItemsTotal > item.maxQuantity) {
                            const maxAllowedHere = Math.max(0, item.maxQuantity - otherItemsTotal);
                            toast.error(`Only ${item.maxQuantity} total units of this product/model available in stock.`);
                            val = maxAllowedHere;
                          }
                        } else if (item.maxQuantity !== undefined && val > item.maxQuantity) {
                           toast.error(`Only ${item.maxQuantity} units available.`);
                           val = item.maxQuantity;
                        }
                        updateLineItem(index, 'quantity', val);
                      }}
                      onFocus={(e) => e.target.select()}
                      className="h-10 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700"
                    />
                  </div>
                  <div className="col-span-6 xl:col-span-2">
                    <Label className="xl:hidden mb-2 block">Unit Price</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      aria-label="Unit price"
                      value={item.unitPrice}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateLineItem(index, 'unitPrice', val === '' ? 0 : Number(val));
                      }}
                      className="h-10 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700"
                    />
                  </div>
                  <div className="col-span-9 xl:col-span-2">
                    <Label className="xl:hidden mb-2 block">Total</Label>
                    <div className="h-10 flex items-center px-3 border rounded-md bg-muted/30 font-semibold text-gray-900 dark:text-gray-100">
                      ${item.total.toFixed(2)}
                    </div>
                  </div>
                  <div className="col-span-3 xl:col-span-1 flex justify-end">
                    {lineItems.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeLineItem(index)}
                        aria-label={`Remove line item ${index + 1}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals Section */}
          <div className="border-t pt-6">
            <div className="ml-auto max-w-xl space-y-3 rounded-lg border border-border/70 bg-muted/20 p-4 text-sm">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Label>Discount:</Label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                    className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option value="percent">%</option>
                    <option value="fixed">$</option>
                  </select>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    onBlur={(e) => {
                      const parsed = parseFloat(e.target.value);
                      setDiscountValue(isNaN(parsed) ? '0' : String(parsed));
                    }}
                    className="w-24"
                  />
                </div>
                <span>-${discountAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Subtotal after discount:</span>
                <span>${subtotalAfterDiscount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Label>Tax Rate:</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    onBlur={(e) => {
                      const parsed = parseFloat(e.target.value);
                      setTaxRate(isNaN(parsed) ? '0' : String(parsed));
                    }}
                    className="w-24"
                    disabled={isTaxFree}
                  />
                  <span>%</span>
                  <Label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isTaxFree}
                      onChange={(e) => setIsTaxFree(e.target.checked)}
                    />
                    Tax Free
                  </Label>
                </div>
                <span>${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xl font-bold border-t pt-2">
                <span>Total:</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleGenerateNotes}
                disabled={(!clientId && !customerName) || generatingNotes}
                className="h-8"
              >
                <Zap className="h-3 w-3 mr-1" />
                {generatingNotes ? 'Generating...' : 'Generate with AI'}
              </Button>
            </div>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional notes or terms..."
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              rows={4}
            />
          </div>

          {/* Company Information Section */}
          <div className="border-t pt-6">
            <h2 className="text-xl font-semibold mb-4">Company Information (Optional)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="company-name">Company Name</Label>
                <Input
                  id="company-name"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Your company name"
                />
              </div>
              <div>
                <Label htmlFor="company-email">Company Email</Label>
                <Input
                  id="company-email"
                  type="email"
                  value={companyEmail}
                  onChange={(e) => setCompanyEmail(e.target.value)}
                  placeholder="company@example.com"
                />
              </div>
              <div>
                <Label htmlFor="company-phone">Company Phone</Label>
                <Input
                  id="company-phone"
                  value={companyPhone}
                  onChange={(e) => setCompanyPhone(e.target.value)}
                  placeholder="+1 (555) 123-4567"
                />
              </div>
              <div>
                <Label htmlFor="company-website">Company Website</Label>
                <Input
                  id="company-website"
                  value={companyWebsite}
                  onChange={(e) => setCompanyWebsite(e.target.value)}
                  placeholder="https://example.com"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="company-address">Company Address</Label>
                <Input
                  id="company-address"
                  value={companyAddress}
                  onChange={(e) => setCompanyAddress(e.target.value)}
                  placeholder="123 Main St, City, State, ZIP"
                />
              </div>
              <div>
                <Label htmlFor="company-tax-id">Tax ID</Label>
                <Input
                  id="company-tax-id"
                  value={companyTaxId}
                  onChange={(e) => setCompanyTaxId(e.target.value)}
                  placeholder="Tax ID or EIN"
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border/70 pt-4">
            <Link href="/invoices" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-accent">
              Cancel
            </Link>
            <Button
              onClick={handleUpdateInvoice}
              disabled={isSaving}
              className="gap-2 rounded-lg bg-emerald-800 text-white hover:bg-emerald-900"
            >
              {isSaving ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <Save aria-hidden="true" className="size-4" />}
              {isSaving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

