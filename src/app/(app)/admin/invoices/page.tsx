'use client';

import { emailRequest } from '@/lib/email-request';
import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, getDocs, doc, setDoc, deleteDoc, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { FileText, Plus, Edit, Trash2, Save, X, Download, Mail, Search, Filter, Calendar, User, CheckCircle, XCircle, Clock } from 'lucide-react';

interface Invoice {
  id: string;
  invoiceNumber: string;
  userId: string;
  userEmail?: string;
  customerName?: string;
  items: Array<{
    description: string;
    quantity: number;
    price: number;
    total: number;
  }>;
  subtotal: number;
  tax: number;
  total: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  dueDate?: any;
  createdAt: any;
  template?: string;
}

export default function AdminInvoicesPage() {
  const { user } = useUser();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    userId: '',
    status: '',
    startDate: '',
    endDate: '',
    search: '',
  });
  const [formData, setFormData] = useState({
    userId: '',
    userEmail: '',
    customerName: '',
    invoiceNumber: '',
    items: [{ description: '', quantity: 1, price: 0, total: 0 }],
    subtotal: 0,
    tax: 0,
    total: 0,
    status: 'draft' as 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled',
    dueDate: '',
    template: 'default',
  });

  useEffect(() => {
    loadInvoices();
  }, [filters]);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      let invoicesRef = collection(db, 'invoices');
      let q = query(invoicesRef, orderBy('createdAt', 'desc'));

      // Apply filters
      if (filters.userId) {
        q = query(q, where('userId', '==', filters.userId));
      }
      if (filters.status) {
        q = query(q, where('status', '==', filters.status));
      }

      const snapshot = await getDocs(q);
      const invoicesData: Invoice[] = [];
      
      snapshot.forEach((doc) => {
        const data = doc.data();
        invoicesData.push({
          id: doc.id,
          ...data,
        } as Invoice);
      });

      // Apply date and search filters in memory
      let filtered = invoicesData;
      
      if (filters.startDate) {
        const start = new Date(filters.startDate);
        filtered = filtered.filter(inv => {
          const invDate = inv.createdAt?.toDate?.() || new Date(inv.createdAt);
          return invDate >= start;
        });
      }
      
      if (filters.endDate) {
        const end = new Date(filters.endDate);
        end.setHours(23, 59, 59, 999);
        filtered = filtered.filter(inv => {
          const invDate = inv.createdAt?.toDate?.() || new Date(inv.createdAt);
          return invDate <= end;
        });
      }
      
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        filtered = filtered.filter(inv =>
          inv.invoiceNumber?.toLowerCase().includes(searchLower) ||
          inv.customerName?.toLowerCase().includes(searchLower) ||
          inv.userEmail?.toLowerCase().includes(searchLower)
        );
      }

      setInvoices(filtered);
    } catch (error: any) {
      console.error('Error loading invoices:', error);
      toast.error('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  const calculateTotals = (items: typeof formData.items) => {
    const subtotal = items.reduce((sum, item) => {
      const total = item.quantity * item.price;
      item.total = total;
      return sum + total;
    }, 0);
    const tax = subtotal * 0.1; // 10% tax (can be made configurable)
    const total = subtotal + tax;
    return { subtotal, tax, total };
  };

  const handleSave = async () => {
    if (!formData.userId || !formData.customerName || !formData.invoiceNumber) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (formData.items.length === 0 || formData.items.some(item => !item.description || item.price <= 0)) {
      toast.error('Please add at least one valid item');
      return;
    }

    try {
      const { subtotal, tax, total } = calculateTotals(formData.items);
      
      const invoiceData = {
        ...formData,
        subtotal,
        tax,
        total,
        createdAt: editingId ? invoices.find(i => i.id === editingId)?.createdAt : Timestamp.now(),
        updatedAt: Timestamp.now(),
        dueDate: formData.dueDate ? Timestamp.fromDate(new Date(formData.dueDate)) : null,
      };

      if (editingId) {
        await setDoc(doc(db, 'invoices', editingId), invoiceData);
        toast.success('Invoice updated successfully');
      } else {
        const newDoc = doc(collection(db, 'invoices'));
        await setDoc(newDoc, invoiceData);
        toast.success('Invoice created successfully');
      }

      setShowCreate(false);
      setEditingId(null);
      resetForm();
      loadInvoices();
    } catch (error: any) {
      toast.error('Failed to save invoice');
    }
  };

  const resetForm = () => {
    setFormData({
      userId: '',
      userEmail: '',
      customerName: '',
      invoiceNumber: '',
      items: [{ description: '', quantity: 1, price: 0, total: 0 }],
      subtotal: 0,
      tax: 0,
      total: 0,
      status: 'draft',
      dueDate: '',
      template: 'default',
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this invoice?')) return;

    try {
      await deleteDoc(doc(db, 'invoices', id));
      toast.success('Invoice deleted successfully');
      loadInvoices();
    } catch (error: any) {
      toast.error('Failed to delete invoice');
    }
  };

  const downloadPDF = async (invoice: Invoice) => {
    try {
      toast.info('Generating PDF...');
      const response = await fetch(`/api/invoices/${invoice.id}/pdf`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${invoice.invoiceNumber}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
        toast.success('PDF downloaded successfully');
      } else {
        toast.error('Failed to generate PDF');
      }
    } catch (error: any) {
      toast.error('Failed to download PDF');
    }
  };

  const sendInvoiceEmail = async (invoice: Invoice) => {
    try {
      toast.info('Sending invoice email...');
      const response = await emailRequest('/api/invoices/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceId: invoice.id }),
      });

      if (response.ok) {
        toast.success('Invoice email sent successfully');
      } else {
        toast.error('Failed to send invoice email');
      }
    } catch (error: any) {
      toast.error('Failed to send invoice email');
    }
  };

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { description: '', quantity: 1, price: 0, total: 0 }],
    }));
  };

  const removeItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const updateItem = (index: number, field: string, value: any) => {
    setFormData(prev => {
      const newItems = [...prev.items];
      newItems[index] = { ...newItems[index], [field]: value };
      const { subtotal, tax, total } = calculateTotals(newItems);
      return {
        ...prev,
        items: newItems,
        subtotal,
        tax,
        total,
      };
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'sent':
        return 'bg-blue-100 text-blue-800';
      case 'overdue':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="h-4 w-4" />;
      case 'sent':
        return <Mail className="h-4 w-4" />;
      case 'overdue':
        return <XCircle className="h-4 w-4" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <FileText className="h-10 w-10 text-blue-600" />
              Invoice Management
            </h1>
            <p className="text-gray-600 mt-2">Create, edit, and manage invoices for all users</p>
          </div>
          <Button onClick={() => {
            setShowCreate(true);
            setEditingId(null);
            resetForm();
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Create Invoice
          </Button>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <Label>Search</Label>
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none z-10" />
                  <Input
                    placeholder="Invoice #, Customer..."
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    className="pl-8"
                  />
                </div>
              </div>
              <div>
                <Label>User ID</Label>
                <Input
                  placeholder="User ID"
                  value={filters.userId}
                  onChange={(e) => setFilters({ ...filters, userId: e.target.value })}
                />
              </div>
              <div>
                <Label>Status</Label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  <option value="">All Statuses</option>
                  <option value="draft">Draft</option>
                  <option value="sent">Sent</option>
                  <option value="paid">Paid</option>
                  <option value="overdue">Overdue</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                />
              </div>
              <div>
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                />
              </div>
            </div>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => setFilters({ userId: '', status: '', startDate: '', endDate: '', search: '' })}
            >
              Clear Filters
            </Button>
          </CardContent>
        </Card>

        {/* Create/Edit Form */}
        {showCreate && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{editingId ? 'Edit Invoice' : 'Create New Invoice'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>User ID *</Label>
                  <Input
                    value={formData.userId}
                    onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                    placeholder="User ID"
                  />
                </div>
                <div>
                  <Label>User Email</Label>
                  <Input
                    value={formData.userEmail}
                    onChange={(e) => setFormData({ ...formData, userEmail: e.target.value })}
                    placeholder="user@example.com"
                    type="email"
                  />
                </div>
                <div>
                  <Label>Customer Name *</Label>
                  <Input
                    value={formData.customerName}
                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                    placeholder="Customer Name"
                  />
                </div>
                <div>
                  <Label>Invoice Number *</Label>
                  <Input
                    value={formData.invoiceNumber}
                    onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                    placeholder="INV-001"
                  />
                </div>
                <div>
                  <Label>Status</Label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="draft">Draft</option>
                    <option value="sent">Sent</option>
                    <option value="paid">Paid</option>
                    <option value="overdue">Overdue</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <Label>Due Date</Label>
                  <Input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Template</Label>
                  <select
                    value={formData.template}
                    onChange={(e) => setFormData({ ...formData, template: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="default">Default</option>
                    <option value="modern">Modern</option>
                    <option value="classic">Classic</option>
                    <option value="minimal">Minimal</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Items *</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addItem}>
                    <Plus className="h-4 w-4 mr-1" />
                    Add Item
                  </Button>
                </div>
                <div className="space-y-2">
                  {formData.items.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-5">
                        <Input
                          placeholder="Description"
                          value={item.description}
                          onChange={(e) => updateItem(index, 'description', e.target.value)}
                        />
                      </div>
                      <div className="col-span-2">
                        <Input
                          type="number"
                          placeholder="Qty"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 0)}
                          min="1"
                        />
                      </div>
                      <div className="col-span-2">
                        <Input
                          type="number"
                          placeholder="Price"
                          value={item.price}
                          onChange={(e) => updateItem(index, 'price', parseFloat(e.target.value) || 0)}
                          min="0"
                          step="0.01"
                        />
                      </div>
                      <div className="col-span-2">
                        <Input
                          value={`$${item.total.toFixed(2)}`}
                          disabled
                          className="bg-gray-50"
                        />
                      </div>
                      <div className="col-span-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeItem(index)}
                          disabled={formData.items.length === 1}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t pt-4">
                <div className="flex justify-end space-x-4">
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Subtotal: ${formData.subtotal.toFixed(2)}</p>
                    <p className="text-sm text-gray-600">Tax (10%): ${formData.tax.toFixed(2)}</p>
                    <p className="text-lg font-bold">Total: ${formData.total.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <Button onClick={handleSave}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Invoice
                </Button>
                <Button variant="outline" onClick={() => {
                  setShowCreate(false);
                  setEditingId(null);
                  resetForm();
                }}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Invoices List */}
        <Card>
          <CardHeader>
            <CardTitle>All Invoices ({invoices.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading invoices...</div>
            ) : invoices.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No invoices found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="mobile-records w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Invoice #</th>
                      <th className="text-left p-2">Customer</th>
                      <th className="text-left p-2">User Email</th>
                      <th className="text-left p-2">Amount</th>
                      <th className="text-left p-2">Status</th>
                      <th className="text-left p-2">Due Date</th>
                      <th className="text-left p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((invoice) => (
                      <tr key={invoice.id} className="border-b hover:bg-gray-50">
                        <td data-label="Invoice #" className="p-2 font-mono text-sm">{invoice.invoiceNumber}</td>
                        <td data-label="Customer" className="p-2">{invoice.customerName || 'N/A'}</td>
                        <td data-label="User email" className="p-2 text-sm text-gray-600">{invoice.userEmail || 'N/A'}</td>
                        <td data-label="Amount" className="p-2 font-semibold">${invoice.total?.toFixed(2) || '0.00'}</td>
                        <td data-label="Status" className="p-2">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs ${getStatusColor(invoice.status)}`}>
                            {getStatusIcon(invoice.status)}
                            {invoice.status}
                          </span>
                        </td>
                        <td data-label="Due date" className="p-2 text-sm">
                          {invoice.dueDate?.toDate?.()?.toLocaleDateString() || 'N/A'}
                        </td>
                        <td data-label="Actions" className="p-2">
                          <div className="flex gap-1">
                            <Button aria-label="Edit invoice" variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingId(invoice.id);
                                setFormData({
                                  userId: invoice.userId,
                                  userEmail: invoice.userEmail || '',
                                  customerName: invoice.customerName || '',
                                  invoiceNumber: invoice.invoiceNumber,
                                  items: invoice.items || [{ description: '', quantity: 1, price: 0, total: 0 }],
                                  subtotal: invoice.subtotal || 0,
                                  tax: invoice.tax || 0,
                                  total: invoice.total || 0,
                                  status: invoice.status,
                                  dueDate: invoice.dueDate?.toDate?.()?.toISOString().split('T')[0] || '',
                                  template: invoice.template || 'default',
                                });
                                setShowCreate(true);
                              }}
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button aria-label="Download invoice" variant="outline"
                              size="sm"
                              onClick={() => downloadPDF(invoice)}
                            >
                              <Download className="h-3 w-3" />
                            </Button>
                            <Button aria-label="Email invoice" variant="outline"
                              size="sm"
                              onClick={() => sendInvoiceEmail(invoice)}
                            >
                              <Mail className="h-3 w-3" />
                            </Button>
                            <Button aria-label="Delete invoice" variant="outline"
                              size="sm"
                              onClick={() => handleDelete(invoice.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

