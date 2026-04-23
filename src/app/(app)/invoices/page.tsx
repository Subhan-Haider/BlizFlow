'use client';

import { useState, useEffect, useMemo } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { deleteDoc, doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Plus, Download, Trash2, Mail, Edit, CheckCircle, XCircle, RefreshCw, Filter, Ban, Eye, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { downloadInvoiceAsPDF, downloadInvoiceAsHTML, generateInvoiceHTML } from '@/lib/utils/invoice-pdf';
import { sendInvoiceEmail, createMailtoLink } from '@/lib/utils/invoice-email';
import { toast } from 'sonner';
import { FeatureLock } from '@/components/FeatureLock';


export default function InvoicesPage() {
  return (
    <FeatureLock feature="invoices" featureName="Invoices">
      <InvoicesContent />
    </FeatureLock>
  );
}

type InvoiceStatus = 'all' | 'paid' | 'cancelled' | 'overdue' | 'draft' | 'sent';

// ── Invoice Preview Modal ──────────────────────────────────────────────────
function InvoicePreviewModal({ invoice, showBranding, onClose }: { invoice: any; showBranding: boolean; onClose: () => void }) {
  const [html, setHtml] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Build invoice data shape expected by generateInvoiceHTML
  const invoiceData = useMemo(() => ({
    invoiceNumber: invoice.invoiceNumber || invoice.invoice_number || '',
    clientName: invoice.clientName || invoice.client_name || '',
    clientEmail: invoice.clientEmail || invoice.client_email,
    issueDate: invoice.issueDate || invoice.issue_date || '',
    dueDate: invoice.dueDate || invoice.due_date || '',
    status: invoice.status || 'sent',
    lineItems: invoice.lineItems || invoice.line_items || [],
    subtotal: invoice.subtotal || 0,
    discountType: invoice.discountType || invoice.discount_type,
    discountValue: invoice.discountValue || invoice.discount_value,
    discountAmount: invoice.discountAmount || invoice.discount_amount,
    subtotalAfterDiscount: invoice.subtotalAfterDiscount || invoice.subtotal_after_discount,
    taxRate: invoice.taxRate || invoice.tax_rate,
    isTaxFree: invoice.isTaxFree || invoice.is_tax_free,
    tax: invoice.tax || 0,
    total: invoice.total || 0,
    notes: invoice.notes,
    logoUrl: invoice.logoUrl || invoice.logo_url,
    companyName: invoice.companyName || invoice.company_name,
    companyAddress: invoice.companyAddress || invoice.company_address,
    companyPhone: invoice.companyPhone || invoice.company_phone,
    companyEmail: invoice.companyEmail || invoice.company_email,
    companyWebsite: invoice.companyWebsite || invoice.company_website,
    companyTaxId: invoice.companyTaxId || invoice.company_tax_id,
    customerName: invoice.customerName || invoice.customer_name,
    customerCompany: invoice.customerCompany || invoice.customer_company,
    customerAddress: invoice.customerAddress || invoice.customer_address,
    customerPhone: invoice.customerPhone || invoice.customer_phone,
    customerEmail: invoice.customerEmail || invoice.customer_email,
    showBranding: showBranding,
  }), [invoice, showBranding]);

  // Generate HTML on mount
  useEffect(() => {
    generateInvoiceHTML(invoiceData).then((h) => {
      setHtml(h);
      setLoading(false);
    });
  }, [invoiceData]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Modal */}
      <div
        className="relative z-10 w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl overflow-hidden shadow-2xl border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <Eye className="h-4 w-4 opacity-90" />
            <span className="font-semibold text-sm">
              Invoice Preview — {invoice.invoiceNumber}
            </span>
            <Badge className="bg-white/20 text-white border-white/30 text-xs font-medium">
              {invoice.status || 'sent'}
            </Badge>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
            title="Close preview"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Preview Body */}
        <div className="flex-1 overflow-hidden bg-gray-100 dark:bg-gray-900">
          {loading ? (
            <div className="flex items-center justify-center h-72 gap-3 text-muted-foreground">
              <RefreshCw className="h-5 w-5 animate-spin text-blue-500" />
              <span className="text-sm">Generating preview…</span>
            </div>
          ) : (
            <iframe
              srcDoc={html || ''}
              className="w-full h-full border-0"
              style={{ minHeight: '72vh' }}
              title={`Invoice ${invoice.invoiceNumber} Preview`}
              sandbox="allow-same-origin"
            />
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 shrink-0">
          <span className="text-xs text-muted-foreground">
            ${(invoice.total || 0).toFixed(2)} · Due {invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadInvoiceAsPDF(invoiceData)}
              className="text-sm"
            >
              <Download className="h-3.5 w-3.5 mr-1.5" />
              Download PDF
            </Button>
            <Button
              size="sm"
              onClick={onClose}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white text-sm"
            >
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Content ──────────────────────────────────────────────────────────
function InvoicesContent() {
  const { user } = useUser();
  const { data: invoices, loading } = useCollection(
    user ? `users/${user.uid}/invoices` : null,
    { limitCount: 20 }
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus>('all');
  const [previewInvoice, setPreviewInvoice] = useState<any | null>(null);
  const [showBranding, setShowBranding] = useState(true);

  // Load branding preference from invoice settings
  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, `users/${user.uid}/settings`, 'invoice')).then((snap) => {
      if (snap.exists() && snap.data().showBranding !== undefined) {
        setShowBranding(snap.data().showBranding);
      }
    }).catch(() => {});
  }, [user]);

  const handleSendEmail = async (invoice: any) => {
    if (!invoice.clientEmail) {
      toast.error('Client email is not available for this invoice');
      return;
    }

    if (!user?.email) {
      toast.error('You must be logged in to send emails');
      return;
    }

    setSendingEmailId(invoice.id);
    try {
      const invoiceData = {
        invoiceNumber: invoice.invoiceNumber || invoice.invoice_number,
        clientName: invoice.clientName || invoice.client_name,
        clientEmail: invoice.clientEmail || invoice.client_email,
        issueDate: invoice.issueDate || invoice.issue_date,
        dueDate: invoice.dueDate || invoice.due_date,
        status: invoice.status || 'sent',
        lineItems: invoice.lineItems || invoice.line_items || [],
        subtotal: invoice.subtotal || 0,
        discountType: invoice.discountType || invoice.discount_type,
        discountValue: invoice.discountValue || invoice.discount_value,
        discountAmount: invoice.discountAmount || invoice.discount_amount,
        subtotalAfterDiscount: invoice.subtotalAfterDiscount || invoice.subtotal_after_discount,
        taxRate: invoice.taxRate || invoice.tax_rate,
        isTaxFree: invoice.isTaxFree || invoice.is_tax_free,
        tax: invoice.tax || 0,
        total: invoice.total || 0,
        notes: invoice.notes,
        logoUrl: invoice.logoUrl || invoice.logo_url,
        companyName: invoice.companyName || invoice.company_name,
        companyAddress: invoice.companyAddress || invoice.company_address,
        companyPhone: invoice.companyPhone || invoice.company_phone,
        companyEmail: invoice.companyEmail || invoice.company_email,
        companyWebsite: invoice.companyWebsite || invoice.company_website,
        companyTaxId: invoice.companyTaxId || invoice.company_tax_id,
        customerName: invoice.customerName || invoice.customer_name,
        customerCompany: invoice.customerCompany || invoice.customer_company,
        customerAddress: invoice.customerAddress || invoice.customer_address,
        customerPhone: invoice.customerPhone || invoice.customer_phone,
      };

      const emailSent = await sendInvoiceEmail(invoiceData, user.email, true);

      if (emailSent) {
        toast.success(`Invoice sent successfully to ${invoice.clientEmail}! PDF attached.`);
      } else {
        const mailtoLink = createMailtoLink(invoice, user.email);
        window.location.href = mailtoLink;
        toast.info('SMTP not configured. Opening email client...');
      }
    } catch (error: any) {
      console.error('Error sending email:', error);

      if (error.message?.includes('NODEMAILER_NOT_INSTALLED')) {
        toast.error('Nodemailer not installed. Please run: npm install nodemailer @types/nodemailer');
      } else if (error.message?.includes('SMTP_NOT_CONFIGURED')) {
        toast.error('SMTP not configured. Please add SMTP settings to .env.local. See SMTP_SETUP.md');
      } else {
        toast.error(`Email error: ${error.message || 'Unknown error'}`);
      }

      try {
        const mailtoLink = createMailtoLink(invoice, user.email);
        window.location.href = mailtoLink;
        toast.info('Opening email client as fallback...');
      } catch (mailtoError) {
        toast.error('Failed to send email. Please check client email address.');
      }
    } finally {
      setSendingEmailId(null);
    }
  };

  const handleTogglePaidStatus = async (invoice: any) => {
    if (!user) {
      toast.error('You must be logged in to update invoice status');
      return;
    }

    const newStatus = invoice.status === 'paid' ? 'sent' : 'paid';
    setUpdatingStatusId(invoice.id);

    try {
      await updateDoc(doc(db, `users/${user.uid}/invoices`, invoice.id), {
        status: newStatus,
        paidAt: newStatus === 'paid' ? new Date().toISOString() : null,
        updatedAt: new Date().toISOString(),
      });

      toast.success(`Invoice marked as ${newStatus === 'paid' ? 'paid' : 'unpaid'}`);

      if (newStatus === 'paid' && invoice.clientEmail) {
        try {
          const { emailNotifications } = await import('@/lib/utils/emailNotifications');
          await emailNotifications.invoicePaid({
            to: invoice.clientEmail,
            invoiceNumber: invoice.invoiceNumber || '',
            amount: (invoice.total || 0).toFixed(2),
            variables: {
              name: invoice.clientName || 'Customer',
              companyName: invoice.companyName || 'BlizFlow',
              invoiceId: invoice.id,
              userId: user.uid,
            },
          });
        } catch (emailError) {
          console.error('Failed to send payment confirmation email:', emailError);
        }
      }
    } catch (error) {
      console.error('Error updating invoice status:', error);
      toast.error('Failed to update invoice status. Please try again.');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleCancelInvoice = async (invoice: any) => {
    if (!user) {
      toast.error('You must be logged in to cancel invoices');
      return;
    }

    if (invoice.status === 'cancelled') {
      toast.info('This invoice is already cancelled');
      return;
    }

    if (!confirm(`Are you sure you want to cancel invoice ${invoice.invoiceNumber}?`)) {
      return;
    }

    setCancellingId(invoice.id);
    try {
      await updateDoc(doc(db, `users/${user.uid}/invoices`, invoice.id), {
        status: 'cancelled',
        cancelledAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      toast.success('Invoice cancelled successfully');

      if (invoice.clientEmail) {
        try {
          const { emailNotifications } = await import('@/lib/utils/emailNotifications');
          await emailNotifications.invoiceCancelled({
            to: invoice.clientEmail,
            invoiceNumber: invoice.invoiceNumber || '',
            variables: {
              name: invoice.clientName || 'Customer',
              companyName: invoice.companyName || 'BlizFlow',
            },
          });
        } catch (emailError) {
          console.error('Failed to send invoice cancellation email:', emailError);
        }
      }
    } catch (error) {
      console.error('Error cancelling invoice:', error);
      toast.error('Failed to cancel invoice. Please try again.');
    } finally {
      setCancellingId(null);
    }
  };

  const handleDeleteInvoice = async (invoiceId: string, invoiceNumber: string) => {
    if (!user) {
      toast.error('You must be logged in to delete invoices');
      return;
    }

    if (!confirm(`Are you sure you want to delete invoice ${invoiceNumber}? This action cannot be undone.`)) {
      return;
    }

    setDeletingId(invoiceId);
    try {
      await deleteDoc(doc(db, `users/${user.uid}/invoices`, invoiceId));
      toast.success('Invoice deleted successfully!');
    } catch (error) {
      console.error('Error deleting invoice:', error);
      toast.error('Failed to delete invoice. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredInvoices = invoices?.filter((invoice: any) => {
    if (statusFilter === 'all') return true;
    const invoiceStatus = (invoice.status || 'sent').toLowerCase();
    if (statusFilter === 'overdue') {
      if (invoiceStatus === 'paid' || invoiceStatus === 'cancelled') return false;
      if (invoice.dueDate) {
        const dueDate = new Date(invoice.dueDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return dueDate < today;
      }
      return false;
    }
    return invoiceStatus === statusFilter;
  }) || [];

  const statusCounts = {
    all: invoices?.length || 0,
    paid: invoices?.filter((inv: any) => (inv.status || 'sent').toLowerCase() === 'paid').length || 0,
    cancelled: invoices?.filter((inv: any) => (inv.status || 'sent').toLowerCase() === 'cancelled').length || 0,
    overdue: invoices?.filter((inv: any) => {
      const status = (inv.status || 'sent').toLowerCase();
      if (status === 'paid' || status === 'cancelled') return false;
      if (inv.dueDate) {
        const dueDate = new Date(inv.dueDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return dueDate < today;
      }
      return false;
    }).length || 0,
    draft: invoices?.filter((inv: any) => (inv.status || 'sent').toLowerCase() === 'draft').length || 0,
    sent: invoices?.filter((inv: any) => (inv.status || 'sent').toLowerCase() === 'sent').length || 0,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20">
      <div className="container mx-auto py-6 lg:py-8 px-4 sm:px-6 max-w-7xl">

        {/* Header Section */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Invoices
              </h1>
              <p className="text-muted-foreground mt-2 text-sm sm:text-base">Manage and track your invoices</p>
            </div>
            <Link href="/invoices/new" className="w-full sm:w-auto">
              <Button className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all">
                <Plus className="h-4 w-4 mr-2" />
                Create Invoice
              </Button>
            </Link>
          </div>

          {/* Status Filter Tabs */}
          {invoices && invoices.length > 0 && (
            <div className="bg-white dark:bg-gray-800/50 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2 mb-3">
                <Filter className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Filter by Status</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(['all', 'paid', 'cancelled', 'overdue', 'draft', 'sent'] as InvoiceStatus[]).map((status) => (
                  <Button
                    key={status}
                    variant={statusFilter === status ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStatusFilter(status)}
                    className={`capitalize transition-all ${statusFilter === status
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-md'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-700 border-gray-200 dark:border-gray-600'
                      }`}
                  >
                    {status === 'all' ? 'All' : status}
                    {statusCounts[status] > 0 && (
                      <Badge
                        variant={statusFilter === status ? 'secondary' : 'outline'}
                        className={`ml-2 ${statusFilter === status
                          ? 'bg-white/20 text-white border-white/30'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                          }`}
                      >
                        {statusCounts[status]}
                      </Badge>
                    )}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <Card className="bg-white dark:bg-gray-800/50 shadow-lg border-0">
            <CardContent className="py-12">
              <div className="flex flex-col items-center justify-center">
                <RefreshCw className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400 mb-4" />
                <p className="text-center text-muted-foreground">Loading invoices...</p>
              </div>
            </CardContent>
          </Card>
        ) : !invoices || invoices.length === 0 ? (
          <Card className="bg-white dark:bg-gray-800/50 shadow-lg border-0">
            <CardContent className="py-16 text-center">
              <div className="max-w-md mx-auto">
                <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-full flex items-center justify-center">
                  <Plus className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">No invoices yet</h3>
                <p className="text-muted-foreground mb-6">Get started by creating your first invoice</p>
                <Link href="/invoices/new">
                  <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Invoice
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : filteredInvoices.length === 0 ? (
          <Card className="bg-white dark:bg-gray-800/50 shadow-lg border-0">
            <CardContent className="py-16 text-center">
              <div className="max-w-md mx-auto">
                <Filter className="h-12 w-12 mx-auto mb-4 text-gray-400 dark:text-gray-500" />
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  No {statusFilter !== 'all' ? statusFilter : ''} invoices found
                </h3>
                {statusFilter !== 'all' && (
                  <Button
                    variant="outline"
                    onClick={() => setStatusFilter('all')}
                    className="mt-4"
                  >
                    Show All Invoices
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredInvoices.map((invoice: any) => (
              <Card
                key={invoice.id}
                className="group relative overflow-hidden backdrop-blur-md bg-white/60 dark:bg-gray-900/60 shadow-md hover:shadow-xl transition-all duration-300 border-border hover:border-blue-500/50"
              >
                <div className={`absolute left-0 top-0 bottom-0 w-1 transition-all group-hover:w-1.5 ${invoice.status === 'paid'
                    ? 'bg-gradient-to-b from-green-500 to-emerald-600'
                    : invoice.status === 'overdue'
                      ? 'bg-gradient-to-b from-red-500 to-rose-600'
                      : invoice.status === 'cancelled'
                        ? 'bg-gradient-to-b from-gray-400 to-gray-500'
                        : invoice.status === 'draft'
                          ? 'bg-gradient-to-b from-yellow-400 to-orange-500'
                          : 'bg-gradient-to-b from-blue-500 to-indigo-600'
                  }`} />
                <CardHeader className="pb-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <CardTitle className="text-lg font-bold text-gray-900 dark:text-gray-100">
                          {invoice.invoiceNumber}
                        </CardTitle>
                        <Badge
                          className={`${invoice.status === 'paid'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200 border-green-300 dark:border-green-700'
                            : invoice.status === 'overdue'
                              ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200 border-red-300 dark:border-red-700'
                              : invoice.status === 'cancelled'
                                ? 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200 border-gray-300 dark:border-gray-600'
                                : invoice.status === 'draft'
                                  ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200 border-yellow-300 dark:border-yellow-700'
                                  : 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200 border-blue-300 dark:border-blue-700'
                            } border font-semibold`}
                        >
                          {invoice.status || 'sent'}
                        </Badge>
                      </div>
                      <CardDescription className="text-base font-medium text-gray-700 dark:text-gray-300">
                        {invoice.clientName}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                        ${invoice.total?.toFixed(2) || '0.00'}
                      </p>
                      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                        <span>Issue: {invoice.issueDate ? new Date(invoice.issueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}</span>
                        {invoice.dueDate && (
                          <>
                            <span>•</span>
                            <span>Due: {new Date(invoice.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex flex-wrap gap-2">
                    {/* ── Paid toggle ── */}
                    <Button
                      type="button"
                      variant={invoice.status === 'paid' ? 'default' : 'outline'}
                      size="sm"
                      onClick={(e) => { e.preventDefault(); handleTogglePaidStatus(invoice); }}
                      disabled={updatingStatusId === invoice.id}
                      className={`${invoice.status === 'paid'
                        ? 'bg-green-600 hover:bg-green-700 text-white border-green-600 shadow-sm'
                        : 'border-green-600 text-green-700 hover:bg-green-50 hover:border-green-700 bg-white dark:bg-gray-800 dark:text-green-400 dark:border-green-600 dark:hover:bg-green-900/20'
                        } font-medium`}
                      title={invoice.status === 'paid' ? 'Mark as Unpaid' : 'Mark as Paid'}
                    >
                      {updatingStatusId === invoice.id ? (
                        <><RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />Updating...</>
                      ) : invoice.status === 'paid' ? (
                        <><CheckCircle className="h-3.5 w-3.5 mr-1.5" />Paid</>
                      ) : (
                        <><XCircle className="h-3.5 w-3.5 mr-1.5" />Mark Paid</>
                      )}
                    </Button>

                    {/* ── Preview ── */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewInvoice(invoice)}
                      className="border-purple-300 text-purple-700 hover:bg-purple-50 hover:border-purple-400 dark:text-purple-400 dark:border-purple-700 dark:hover:bg-purple-900/20 font-medium"
                    >
                      <Eye className="h-3.5 w-3.5 mr-1.5" />
                      Preview
                    </Button>

                    {/* ── Edit ── */}
                    <Link href={`/invoices/${invoice.id}/edit`}>
                      <Button
                        variant="default"
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <Edit className="h-3.5 w-3.5 mr-1.5" />
                        Edit
                      </Button>
                    </Link>

                    {/* ── PDF ── */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => await downloadInvoiceAsPDF({ ...invoice, showBranding })}
                      className="hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      <Download className="h-3.5 w-3.5 mr-1.5" />
                      PDF
                    </Button>

                    {/* ── HTML ── */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => await downloadInvoiceAsHTML(invoice)}
                      className="hidden md:flex hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      <Download className="h-3.5 w-3.5 mr-1.5" />
                      HTML
                    </Button>

                    {/* ── Email ── */}
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => handleSendEmail(invoice)}
                      disabled={sendingEmailId === invoice.id || !invoice.clientEmail}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Mail className="h-3.5 w-3.5 mr-2" />
                      {sendingEmailId === invoice.id ? 'Sending...' : 'Email'}
                    </Button>

                    {/* ── Cancel ── */}
                    {invoice.status !== 'cancelled' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancelInvoice(invoice)}
                        disabled={cancellingId === invoice.id}
                        className="text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-orange-900/20 border-orange-200 dark:border-orange-800"
                      >
                        <Ban className="h-3.5 w-3.5 mr-1.5" />
                        {cancellingId === invoice.id ? 'Cancelling...' : 'Cancel'}
                      </Button>
                    )}

                    {/* ── Delete ── */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteInvoice(invoice.id, invoice.invoiceNumber)}
                      disabled={deletingId === invoice.id}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 border-red-200 dark:border-red-800"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                      {deletingId === invoice.id ? 'Deleting...' : 'Delete'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Invoice Preview Modal */}
      {previewInvoice && (
        <InvoicePreviewModal
          invoice={previewInvoice}
          showBranding={showBranding}
          onClose={() => setPreviewInvoice(null)}
        />
      )}
    </div>
  );
}
