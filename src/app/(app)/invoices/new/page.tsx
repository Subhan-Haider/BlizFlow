'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, X, Upload, Download, ArrowLeft, Bot, Zap, RefreshCw, Loader2, Save, Send, Trash2, Image as ImageIcon, AlertCircle, Lock, ArrowUp } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { downloadInvoiceAsPDF, downloadInvoiceAsHTML } from '@/lib/utils/invoice-pdf';
import { generateInvoiceNumber } from '@/services/invoiceNumberService';
import { AIInvoiceAssistant } from '@/components/ai/AIInvoiceAssistant';
import { uploadImage } from '@/lib/utils/imageUpload';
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

export default function NewInvoicePage() {
  const { user } = useUser();
  const router = useRouter();
  const [invoiceLimit, setInvoiceLimit] = useState<{ currentCount: number; limit: number; canCreate: boolean } | null>(null);

  // Fetch clients using useCollection hook (which internally uses useMemoFirebase)
  const { data: clients, loading: clientsLoading } = useCollection(
    user ? `users/${user.uid}/clients` : null,
    { limitCount: 100 } // Limit clients in dropdown
  );

  // Check invoice limit for all plans
  const checkInvoiceLimit = async () => {
    if (!user) return;

    try {
      const subscriptionService = (await import('@/services/subscriptionService')).default;
      const freeSubscriptionService = (await import('@/services/freeSubscriptionService')).default;
      const plan = await subscriptionService.getCurrentPlan(user.uid);

      // Check invoice limit for all plans
      const limitCheck = await freeSubscriptionService.canCreateInvoice(user.uid);

      // Only show limit warning if there's an actual limit (not unlimited)
      if (limitCheck.limit > 0) {
        setInvoiceLimit({
          currentCount: limitCheck.currentCount,
          limit: limitCheck.limit,
          canCreate: limitCheck.canCreate,
        });
      } else {
        // Unlimited invoices - don't show limit warning
        setInvoiceLimit(null);
      }
    } catch (error) {
      console.error('Error checking invoice limit:', error);
    }
  };

  useEffect(() => {
    checkInvoiceLimit();

    // Refresh count when page regains focus (user might have created invoice in another tab)
    const handleFocus = () => {
      checkInvoiceLimit();
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [user]);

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

  // Pre-fill company settings
  useEffect(() => {
    const loadCompanySettings = async () => {
      if (!ownerId) return;
      try {
        const { getDoc, doc } = await import('firebase/firestore');
        const companyRef = doc(db, `users/${ownerId}/settings`, 'company');
        const companySnap = await getDoc(companyRef);
        if (companySnap.exists()) {
          const data = companySnap.data();
          if (data.logoUrl) setLogoUrl(data.logoUrl);
          if (data.companyName) setCompanyName(data.companyName);
          if (data.companyAddress) setCompanyAddress(data.companyAddress);
          if (data.companyPhone) setCompanyPhone(data.companyPhone);
          if (data.companyEmail) setCompanyEmail(data.companyEmail);
          if (data.companyWebsite) setCompanyWebsite(data.companyWebsite);
          if (data.companyTaxId) setCompanyTaxId(data.companyTaxId);
        }
        
        const invoiceRef = doc(db, `users/${ownerId}/settings`, 'invoice');
        const invoiceSnap = await getDoc(invoiceRef);
        if (invoiceSnap.exists()) {
          const data = invoiceSnap.data();
          if (data.defaultTaxRate !== undefined) setTaxRate(String(data.defaultTaxRate));
          if (data.paymentTerms) setNotes(data.paymentTerms);
          if (data.showBranding !== undefined) setShowBranding(data.showBranding);
        }
      } catch (error) {
        console.error('Error loading company settings:', error);
      }
    };
    loadCompanySettings();
  }, [ownerId]);

  // Fetch products from inventory
  const { data: products, loading: productsLoading } = useCollection(
    ownerId ? `users/${ownerId}/inventory` : null,
    { limitCount: 500 }
  );

  const [clientId, setClientId] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [isGeneratingNumber, setIsGeneratingNumber] = useState(false);
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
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
  const [taxRate, setTaxRate] = useState<string>('10'); // Default 10%
  const [isTaxFree, setIsTaxFree] = useState(false);
  const [notes, setNotes] = useState('');
  const [generatingNotes, setGeneratingNotes] = useState(false);

  // Currency and payment options
  const [currency, setCurrency] = useState('CAD');
  const [enableRecurring, setEnableRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState<'monthly' | 'weekly' | 'quarterly' | 'yearly'>('monthly');
  const [recurringEndDate, setRecurringEndDate] = useState('');
  const [enablePartialPayments, setEnablePartialPayments] = useState(false);
  const [enablePaymentReminders, setEnablePaymentReminders] = useState(true);
  const [reminderDays, setReminderDays] = useState([7, 3, 1]); // Days before due date
  const [showBranding, setShowBranding] = useState(true);

  // Calculate totals whenever line items change
  useEffect(() => {
    setLineItems(items =>
      items.map(item => ({
        ...item,
        total: item.quantity * item.unitPrice
      }))
    );
  }, [lineItems.map(i => `${i.quantity}-${i.unitPrice}`).join(',')]);

  // Auto-generate invoice number on mount or when issue date changes
  useEffect(() => {
    if (user && !invoiceNumber) {
      generateAutoInvoiceNumber();
    }
  }, [user, issueDate]);

  // Function to generate invoice number
  const generateAutoInvoiceNumber = async () => {
    if (!user) return;

    setIsGeneratingNumber(true);
    try {
      const generatedNumber = await generateInvoiceNumber(user.uid);
      setInvoiceNumber(generatedNumber);
    } catch (error) {
      console.error('Error generating invoice number:', error);
      // Fallback to simple format
      const fallback = `INV-${Date.now().toString().slice(-8)}`;
      setInvoiceNumber(fallback);
    } finally {
      setIsGeneratingNumber(false);
    }
  };

  // Due date is optional — no auto-set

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

    setUploadingLogo(true);
    try {
      const result = await uploadImage(file, {
        path: `branding/${user.uid}/`,
        optimization: {
          maxWidth: 400,
          maxHeight: 200,
          quality: 0.8,
        }
      });

      if (result.success && result.url) {
        setLogoUrl(result.url);
        toast.success('Logo uploaded successfully');
      } else {
        throw new Error(result.error || 'Failed to upload logo');
      }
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

      const messages: { role: 'system' | 'user' | 'assistant', content: string }[] = [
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

  // Save invoice
  const handleSaveInvoice = async () => {
    if (!user) {
      toast.error('You must be logged in to create an invoice');
      return;
    }

    // Check invoice limit for all plans
    try {
      const subscriptionService = (await import('@/services/subscriptionService')).default;
      const freeSubscriptionService = (await import('@/services/freeSubscriptionService')).default;
      const plan = await subscriptionService.getCurrentPlan(user.uid);

      // Check invoice limit for all plans
      const limitCheck = await freeSubscriptionService.canCreateInvoice(user.uid);
      if (!limitCheck.canCreate) {
        toast.error(limitCheck.message || `You've reached your monthly limit of ${limitCheck.limit} invoices.`);
        // Show upgrade/subscription page
        if (plan === 'free') {
          router.push('/subscription');
        }
        return;
      }
    } catch (error) {
      console.error('Error checking invoice limit:', error);
      // Continue with creation if check fails
    }

    if (!customerName && !clientId) {
      toast.error('Please enter customer name or select a client');
      return;
    }

    // Auto-generate invoice number if not provided
    let finalInvoiceNumber = invoiceNumber.trim();
    if (!finalInvoiceNumber) {
      setIsSaving(true);
      try {
        finalInvoiceNumber = await generateInvoiceNumber(user.uid);
        setInvoiceNumber(finalInvoiceNumber);
      } catch (error) {
        console.error('Error generating invoice number:', error);
        toast.error('Failed to generate invoice number. Please enter one manually.');
        setIsSaving(false);
        return;
      }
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
        invoiceNumber: finalInvoiceNumber,
        clientId,
        clientName: customerName || selectedClient?.name || '',
        clientEmail: customerEmail || selectedClient?.email || '',
        issueDate,
        dueDate,
        status: 'sent',
        lineItems: lineItems.map(({ total, ...rest }) => ({
          ...rest,
          total: rest.quantity * rest.unitPrice
        })),
        subtotal,
        discountType,
        discountValue: parseFloat(discountValue) || 0,
        discountAmount,
        subtotalAfterDiscount,
        taxRate: parseFloat(taxRate) || 0,
        isTaxFree,
        tax,
        total,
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
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const docRef = await addDoc(
        collection(db, `users/${user.uid}/invoices`),
        invoiceData
      );

      const invoiceId = docRef.id;

      // Refresh invoice limit count after creating invoice
      await checkInvoiceLimit();

      toast.success('Invoice created successfully!');

      // Send email notification to customer if email provided
      if (invoiceData.clientEmail) {
        try {
          const { emailNotifications } = await import('@/lib/utils/emailNotifications');
          await emailNotifications.invoiceCreated({
            to: invoiceData.clientEmail,
            invoiceNumber: finalInvoiceNumber,
            amount: total.toFixed(2),
            dueDate: dueDate,
            variables: {
              name: invoiceData.clientName || 'Customer',
              companyName: companyName || 'BlizFlow',
              invoiceId: invoiceId,
              userId: user.uid,
            },
          });
        } catch (emailError) {
          console.error('Failed to send invoice creation email:', emailError);
          // Don't fail the invoice creation if email fails
        }
      }

      router.push('/invoices');
    } catch (error) {
      console.error('Error saving invoice:', error);
      toast.error('Failed to save invoice. Please try again.');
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

  return (
    <div className="container mx-auto py-8 px-4 max-w-5xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Create New Invoice</h1>
        <p className="text-muted-foreground mt-2">
          Fill in the details below to create a new invoice
        </p>
      </div>

      {/* Invoice Limit Warning for Free Plan */}
      {invoiceLimit && invoiceLimit.limit > 0 && (
        <Card className={`mb-6 ${invoiceLimit.canCreate ? 'border-blue-200 bg-blue-50' : 'border-orange-200 bg-orange-50'}`}>
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              {invoiceLimit.canCreate ? (
                <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              ) : (
                <Lock className="h-5 w-5 text-orange-600 mt-0.5" />
              )}
              <div className="flex-1">
                <h3 className={`font-semibold mb-1 ${invoiceLimit.canCreate ? 'text-blue-900' : 'text-orange-900'}`}>
                  {invoiceLimit.canCreate ? 'Monthly Invoice Usage' : 'Invoice Limit Reached'}
                </h3>
                <p className={`text-sm ${invoiceLimit.canCreate ? 'text-blue-800' : 'text-orange-800'}`}>
                  {invoiceLimit.canCreate ? (
                    <>
                      You've created <strong>{invoiceLimit.currentCount}</strong> of <strong>{invoiceLimit.limit}</strong> invoices this month.
                      {invoiceLimit.currentCount >= invoiceLimit.limit * 0.8 && (
                        <span className="block mt-2">
                          You're approaching your limit. <button onClick={() => router.push('/subscription')} className="underline font-semibold hover:text-blue-900">Upgrade</button> to create unlimited invoices.
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      You've reached your monthly limit of <strong>{invoiceLimit.limit}</strong> invoices.
                      <Button
                        onClick={() => router.push('/subscription')}
                        className="mt-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                        size="sm"
                      >
                        <ArrowUp className="h-4 w-4 mr-2" />
                        Upgrade Plan
                      </Button>
                    </>
                  )}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Invoice Details</CardTitle>
          <CardDescription>Enter the information for your new invoice</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Logo Upload */}
          <div>
            <Label>Company Logo (Optional)</Label>
            <div className="mt-2">
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
                id="logo-upload"
              />
              <label
                htmlFor="logo-upload"
                className="flex items-center justify-center w-32 h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-50 relative"
              >
                {logoUrl ? (
                  <img src={logoUrl} alt="Logo" className="w-full h-full object-contain rounded-lg" />
                ) : (
                  <div className="text-center">
                    <Upload className="w-8 h-8 mx-auto text-gray-400" />
                    <p className="text-sm text-gray-500 mt-2">Upload Logo</p>
                  </div>
                )}
                {uploadingLogo && (
                  <div className="absolute inset-0 bg-white/50 flex items-center justify-center rounded-lg">
                    <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
                  </div>
                )}
              </label>
            </div>
          </div>

          {/* AI Invoice Assistant */}
          {clientId && (
            <div className="mb-6">
              <AIInvoiceAssistant
                clientId={clientId}
                onSuggestionApply={(field, value) => {
                  switch (field) {
                    case 'clientName':
                      setCustomerName(value);
                      break;
                    case 'clientEmail':
                      setCustomerEmail(value);
                      break;
                    case 'items':
                      if (Array.isArray(value) && value.length > 0) {
                        setLineItems(value.map((item: any) => ({
                          description: item.description || '',
                          quantity: item.quantity || 1,
                          unitPrice: item.price || 0,
                          total: (item.quantity || 1) * (item.price || 0),
                        })));
                      }
                      break;
                    case 'dueDate':
                      setDueDate(value);
                      break;
                    case 'terms':
                      setNotes(value);
                      break;
                    case 'taxRate':
                      setTaxRate(value);
                      break;
                    case 'notes':
                      setNotes(value);
                      break;
                  }
                }}
              />
            </div>
          )}

          {/* Customer Information Section */}
          <div className="border-b pb-6">
            <h2 className="text-xl font-semibold mb-4">Customer Information</h2>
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
                  aria-label="Select Existing Client"
                  title="Select Existing Client"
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="customer-name">Customer Name</Label>
                <Input
                  id="customer-name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer full name"
                />
              </div>
              <div>
                <Label htmlFor="customer-company">Customer Company</Label>
                <Input
                  id="customer-company"
                  value={customerCompany}
                  onChange={(e) => setCustomerCompany(e.target.value)}
                  placeholder="Customer company name"
                />
              </div>
              <div>
                <Label htmlFor="customer-email">Customer Email</Label>
                <Input
                  id="customer-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="customer@example.com"
                />
              </div>
              <div>
                <Label htmlFor="customer-phone">Customer Phone</Label>
                <Input
                  id="customer-phone"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+1 (555) 123-4567"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="customer-address">Customer Address</Label>
                <Input
                  id="customer-address"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="123 Main St, City, State, ZIP"
                />
              </div>
            </div>
          </div>

          {/* Invoice Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="invoice-number">Invoice Number</Label>
              <div className="flex gap-2">
                <Input
                  id="invoice-number"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="Leave empty to auto-generate"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={generateAutoInvoiceNumber}
                  disabled={isGeneratingNumber}
                  title="Generate invoice number automatically"
                >
                  <RefreshCw className={`h-4 w-4 ${isGeneratingNumber ? 'animate-spin' : ''}`} />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {invoiceNumber ? 'You can edit this number or leave empty to auto-generate' : 'Invoice number will be generated automatically if left empty'}
              </p>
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
              <div className="relative">
                <Input
                  id="due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
                {dueDate && (
                  <button
                    type="button"
                    onClick={() => setDueDate('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-red-500 transition-colors"
                    title="Clear due date"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Leave empty if no due date applies</p>
            </div>
          </div>

          {/* Line Items */}
          <div>
            <div className="flex justify-between items-center mb-4">
              <Label className="text-base font-semibold">Line Items</Label>
              <Button type="button" onClick={addLineItem} variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Item
              </Button>
            </div>

            {/* Header for Desktop */}
            <div className="hidden md:grid grid-cols-12 gap-4 mb-2 px-1">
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
                <div key={index} className="grid grid-cols-12 gap-4 items-start md:items-center bg-white dark:bg-gray-800/40 p-3 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm md:shadow-none md:border-none md:p-0">
                  <div className="col-span-12 md:col-span-5 min-w-0">
                    <Label className="md:hidden mb-2 block">Description / Product</Label>
                    <div className="flex flex-col sm:flex-row gap-2 min-w-0">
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
                        className="flex-1 min-w-0 w-full sm:w-auto h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 transition-all outline-none"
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
                              className="flex-1 min-w-0 w-full sm:w-auto h-10 rounded-md border border-input bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 transition-all outline-none"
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
                        value={item.description}
                        onChange={(e) =>
                          updateLineItem(index, 'description', e.target.value)
                        }
                        placeholder="Or enter description manually"
                        className="flex-[2] min-w-0 min-h-[42px] py-2 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700"
                        rows={1}
                        autoResize={true}
                      />
                    </div>
                  </div>
                  <div className="col-span-6 md:col-span-2">
                    <Label className="md:hidden mb-2 block">Quantity {item.maxQuantity !== undefined && <span className="text-xs text-muted-foreground">(Max: {item.maxQuantity})</span>}</Label>
                    <Input
                      type="number"
                      min="1"
                      max={item.maxQuantity}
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
                  <div className="col-span-6 md:col-span-2">
                    <Label className="md:hidden mb-2 block">Unit Price</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitPrice}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateLineItem(index, 'unitPrice', val === '' ? 0 : Number(val))
                      }}
                      className="h-10 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700"
                    />
                  </div>
                  <div className="col-span-9 md:col-span-2">
                    <Label className="md:hidden mb-2 block">Total</Label>
                    <div className="h-10 flex items-center px-3 border rounded-md bg-muted/30 font-semibold text-gray-900 dark:text-gray-100">
                      ${item.total.toFixed(2)}
                    </div>
                  </div>
                  <div className="col-span-3 md:col-span-1 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeLineItem(index)}
                      disabled={lineItems.length === 1}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Currency & Payment Options */}
          <div className="border-b pb-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Currency & Payment Options</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="currency">Currency</Label>
                <select
                  id="currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg mt-1"
                  aria-label="Currency"
                  title="Currency"
                >
                  <option value="CAD">CAD - Canadian Dollar (C$)</option>
                  <option value="USD">USD - US Dollar ($)</option>
                  <option value="EUR">EUR - Euro (€)</option>
                  <option value="GBP">GBP - British Pound (£)</option>
                  <option value="JPY">JPY - Japanese Yen (¥)</option>
                  <option value="AUD">AUD - Australian Dollar (A$)</option>
                  <option value="INR">INR - Indian Rupee (₹)</option>
                  <option value="CNY">CNY - Chinese Yuan (¥)</option>
                  <option value="MXN">MXN - Mexican Peso ($)</option>
                  <option value="BRL">BRL - Brazilian Real (R$)</option>
                  <option value="PKR">PKR - Pakistani Rupee (₨)</option>
                </select>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center h-5">
                    <Checkbox
                      id="enable-recurring"
                      checked={enableRecurring}
                      onCheckedChange={setEnableRecurring}
                    />
                  </div>
                  <Label htmlFor="enable-recurring" className="font-medium cursor-pointer">
                    Enable Recurring Billing
                  </Label>
                </div>

                {enableRecurring && (
                  <div className="ml-8 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl space-y-4 border border-gray-100 dark:border-gray-800">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="recurring-frequency" className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Frequency</Label>
                        <select
                          id="recurring-frequency"
                          value={recurringFrequency}
                          onChange={(e) => setRecurringFrequency(e.target.value as any)}
                          className="w-full px-3 py-2 border rounded-lg mt-1 h-10 bg-white dark:bg-gray-900"
                        >
                          <option value="weekly">Weekly</option>
                          <option value="monthly">Monthly</option>
                          <option value="quarterly">Quarterly</option>
                          <option value="yearly">Yearly</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="recurring-end-date" className="text-xs uppercase tracking-wider text-muted-foreground font-bold">End Date (Optional)</Label>
                        <Input
                          id="recurring-end-date"
                          type="date"
                          value={recurringEndDate}
                          onChange={(e) => setRecurringEndDate(e.target.value)}
                          className="mt-1 h-10"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center h-5">
                    <Checkbox
                      id="enable-partial"
                      checked={enablePartialPayments}
                      onCheckedChange={setEnablePartialPayments}
                    />
                  </div>
                  <Label htmlFor="enable-partial" className="font-medium cursor-pointer">
                    Allow Partial Payments
                  </Label>
                </div>

                <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center h-5">
                    <Checkbox
                      id="enable-reminders"
                      checked={enablePaymentReminders}
                      onCheckedChange={setEnablePaymentReminders}
                    />
                  </div>
                  <Label htmlFor="enable-reminders" className="font-medium cursor-pointer">
                    Enable Automatic Payment Reminders
                  </Label>
                </div>
              </div>
              {enablePaymentReminders && (
                <div className="ml-6">
                  <Label>Reminder Days Before Due Date</Label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      placeholder="7"
                      value={reminderDays[0] || ''}
                      onChange={(e) => {
                        const days = [...reminderDays];
                        days[0] = parseInt(e.target.value) || 0;
                        setReminderDays(days);
                      }}
                      className="w-20"
                    />
                    <Input
                      type="number"
                      placeholder="3"
                      value={reminderDays[1] || ''}
                      onChange={(e) => {
                        const days = [...reminderDays];
                        days[1] = parseInt(e.target.value) || 0;
                        setReminderDays(days);
                      }}
                      className="w-20"
                    />
                    <Input
                      type="number"
                      placeholder="1"
                      value={reminderDays[2] || ''}
                      onChange={(e) => {
                        const days = [...reminderDays];
                        days[2] = parseInt(e.target.value) || 0;
                        setReminderDays(days);
                      }}
                      className="w-20"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Send reminders X days before due date</p>
                </div>
              )}
            </div>
          </div>

          {/* Discount and Tax Settings */}
          <div className="border-b pb-6">
            <h2 className="text-xl font-semibold mb-4">Discount & Tax Settings</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="discount-type">Discount Type</Label>
                <select
                  id="discount-type"
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                  className="flex-1 h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  aria-label="Discount Type"
                  title="Discount Type"
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="fixed">Fixed Amount ($)</option>
                </select>
              </div>
              <div>
                <Label htmlFor="discount-value">
                  Discount {discountType === 'percent' ? '(%)' : '($)'}
                </Label>
                <Input
                  id="discount-value"
                  type="number"
                  min="0"
                  step={discountType === 'percent' ? '0.1' : '0.01'}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  onBlur={(e) => {
                    const parsed = parseFloat(e.target.value);
                    setDiscountValue(isNaN(parsed) ? '0' : String(parsed));
                  }}
                  placeholder={discountType === 'percent' ? '10' : '50.00'}
                />
              </div>
              <div>
                <Label htmlFor="tax-rate">Tax Rate (%)</Label>
                <Input
                  id="tax-rate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  onBlur={(e) => {
                    const parsed = parseFloat(e.target.value);
                    setTaxRate(isNaN(parsed) ? '0' : String(parsed));
                  }}
                  disabled={isTaxFree}
                />
              </div>
              <div className="flex items-end">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="tax-free"
                    checked={isTaxFree}
                    onChange={(e) => setIsTaxFree(e.target.checked)}
                    className="h-4 w-4"
                    aria-label="Tax-Free Invoice"
                    title="Tax-Free Invoice"
                  />
                  <Label htmlFor="tax-free" className="cursor-pointer">
                    Tax-Free Invoice
                  </Label>
                </div>
              </div>
            </div>
          </div>

          {/* Totals */}
          <div className="border-t pt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal:</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-sm text-green-600">
                <span>Discount ({discountType === 'percent' ? `${discountValue}%` : `$${discountNum.toFixed(2)}`}):</span>
                <span>-${discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal After Discount:</span>
              <span>${subtotalAfterDiscount.toFixed(2)}</span>
            </div>
            {!isTaxFree && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tax ({taxRate}%):</span>
                <span>${tax.toFixed(2)}</span>
              </div>
            )}
            {isTaxFree && (
              <div className="flex justify-between text-sm text-blue-600">
                <span>Tax:</span>
                <span>Tax-Free Invoice</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold pt-2 border-t">
              <span>Total:</span>
              <span>${total.toFixed(2)}</span>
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
                disabled={!clientId || generatingNotes}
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

          {/* Actions */}
          <div className="flex gap-4 pt-4">
            <Button
              onClick={handleSaveInvoice}
              disabled={isSaving}
              className="flex-1"
            >
              {isSaving ? 'Saving...' : 'Save Invoice'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                const selectedClient = clients?.find(c => c.id === clientId);
                if (!clientId || !invoiceNumber) {
                  toast.error('Please fill in client and invoice number first');
                  return;
                }
                await downloadInvoiceAsPDF({
                  invoiceNumber,
                  clientName: selectedClient?.name || '',
                  clientEmail: selectedClient?.email || '',
                  issueDate,
                  dueDate,
                  status: 'draft',
                  lineItems,
                  subtotal,
                  tax,
                  total,
                  logoUrl,
                  showBranding,
                });
              }}
              disabled={!clientId || !invoiceNumber}
            >
              <Download className="h-4 w-4 mr-2" />
              Preview PDF
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isSaving}
            >
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

