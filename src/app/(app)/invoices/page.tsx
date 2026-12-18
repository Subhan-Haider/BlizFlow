'use client';

import { useState, useEffect, useMemo } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { deleteDoc, doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Plus, FileSpreadsheet, Download, Trash2, Mail, Edit, CheckCircle, CircleDashed, FileCode2, Receipt, RefreshCw, Filter, Ban, Eye, X, Ellipsis, FileText } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { downloadInvoiceAsPDF, downloadInvoiceAsHTML, generateInvoiceHTML } from '@/lib/utils/invoice-pdf';
import { sendInvoiceEmail } from '@/lib/utils/invoice-email';
import { toast } from 'sonner';
import { InvoiceWelcome } from '@/components/InvoiceWelcome';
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
    invoiceDesign: invoice.invoiceDesign,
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
        className="relative z-10 flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3 text-card-foreground sm:px-5">
          <div className="flex items-center gap-2.5">
            <Eye aria-hidden="true" className="size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <span className="font-semibold text-sm">
              Invoice preview
            </span>
            <Badge className="border-transparent bg-emerald-200 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-100 text-xs font-medium">
              {invoice.status || 'sent'}
            </Badge>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 transition-colors hover:bg-muted"
            aria-label="Close preview"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Preview Body */}
        <div className="flex-1 overflow-hidden bg-gray-100 dark:bg-gray-900">
          {loading ? (
            <div className="flex items-center justify-center h-72 gap-3 text-muted-foreground">
              <RefreshCw className="size-5 animate-spin text-emerald-700" />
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
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-3 sm:px-5">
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
              variant="ghost"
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
  const { data: invoices, loading, error } = useCollection(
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
        invoiceDesign: invoice.invoiceDesign,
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

      const files = await sendInvoiceEmail(invoiceData);
      toast.success(`Invoice sent to ${invoiceData.clientEmail}`, { description: files.join(', ') });
    } catch (error: any) {
      toast.error(error.message || 'Failed to send invoice email');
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
              companyName: invoice.companyName || 'BizFlow',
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
              companyName: invoice.companyName || 'BizFlow',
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

  const [exporting, setExporting] = useState<'pdf' | 'xlsx' | null>(null);

  async function exportList(format: 'pdf' | 'xlsx') {
    if (exporting || !filteredInvoices.length) return;
    setExporting(format);
    try {
      const { createReport } = await import('@/lib/utils/invoice-report');
      const blob = await createReport(filteredInvoices, statusFilter, format);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `invoices-${statusFilter}-${new Date().toISOString().slice(0, 10)}.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      toast.error('Could not export invoices. Please try again.');
    } finally {
      setExporting(null);
    }
  }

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
    <div className="min-w-0">
      <div className="mx-auto w-full max-w-6xl py-3 sm:py-6">

        {/* Header Section */}
        <div className="mb-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Invoices
              </h1>
              <p className="text-muted-foreground mt-2 text-sm sm:text-base">Create invoices and track payments.</p>
            </div>
            {statusCounts.all > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" className="min-h-11" disabled={!!exporting || !filteredInvoices.length} onClick={() => exportList('pdf')} title="Download filtered invoices as PDF">
                  <FileText aria-hidden="true" /> {exporting === 'pdf' ? 'Preparing…' : 'PDF'}
                </Button>
                <Button variant="outline" className="min-h-11" disabled={!!exporting || !filteredInvoices.length} onClick={() => exportList('xlsx')} title="Download filtered invoices as Excel">
                  <FileSpreadsheet aria-hidden="true" /> {exporting === 'xlsx' ? 'Preparing…' : 'Excel'}
                </Button>
                <Link href="/invoices/new" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
                <Plus aria-hidden="true" className="size-4" />
                  Create invoice
                </Link>
              </div>
            )}
          </div>

          {/* Status Filter Tabs */}
          {invoices && invoices.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Status</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(['all', 'paid', 'cancelled', 'overdue', 'draft', 'sent'] as InvoiceStatus[]).map((status) => (
                  <Button
                    key={status}
                    variant="ghost"
                    aria-pressed={statusFilter === status}
                    size="sm"
                    onClick={() => setStatusFilter(status)}
                    className={`gap-2 whitespace-nowrap rounded-lg capitalize hover:shadow-none ${statusFilter === status
                      ? 'bg-emerald-100 text-emerald-950 hover:bg-emerald-200 dark:bg-emerald-950 dark:text-emerald-100 dark:hover:bg-emerald-900'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                  >
                    {status === 'all' ? 'All' : status}
                    {statusCounts[status] > 0 && (
                      <Badge
                        variant={statusFilter === status ? 'secondary' : 'outline'}
                        className={`${statusFilter === status
                          ? 'border-transparent bg-emerald-200 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-100'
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
          <Card className="rounded-2xl border-border/80 shadow-sm">
            <CardContent className="py-12">
              <div className="flex flex-col items-center justify-center">
                <RefreshCw className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400 mb-4" />
                <p className="text-center text-muted-foreground">Loading invoices...</p>
              </div>
            </CardContent>
          </Card>
        ) : error && !statusCounts.all ? (
          <p role="alert" className="rounded-xl border bg-card p-6 text-sm">Couldn’t load your invoices. Check your connection and refresh the page.</p>
        ) : !statusCounts.all ? (
          <InvoiceWelcome />
        ) : filteredInvoices.length === 0 ? (
          <Card className="rounded-2xl border-border/80 shadow-sm">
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
          <div className="rounded-xl border border-border/80 bg-card shadow-sm">
            <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1fr)_11rem_18rem] gap-5 rounded-t-xl border-b border-border/70 bg-muted/40 px-5 py-2.5 text-xs font-semibold text-muted-foreground lg:grid">
              <span>Invoice</span>
              <span className="text-right">Amount</span>
              <span className="text-right">Actions</span>
            </div>
            <ul aria-label="Invoices" className="divide-y divide-border/70">
            {filteredInvoices.map((invoice: any) => (
              <li key={invoice.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-5 lg:grid-cols-[minmax(0,1fr)_11rem_18rem] lg:gap-x-5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="hidden shrink-0 rounded-lg bg-emerald-50 p-2.5 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 sm:block">
                    <FileText aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="break-words text-sm font-semibold text-foreground sm:text-base">{invoice.invoiceNumber}</p>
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
                            } border font-medium capitalize`}
                        >
                          {invoice.status || 'sent'}
                        </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground" title={invoice.clientName}>{invoice.clientName}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-base font-semibold tabular-nums text-foreground sm:text-lg">
                    ${invoice.total?.toFixed(2) || '0.00'}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {invoice.issueDate ? 'Issued ' + new Date(invoice.issueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No issue date'}
                  </p>
                  {invoice.dueDate && (
                    <p className="text-xs text-muted-foreground">
                      Due {new Date(invoice.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  )}
                </div>
                <div className="col-span-2 flex flex-nowrap items-center gap-1 whitespace-nowrap border-t border-border/70 pt-2 lg:col-span-1 lg:justify-end lg:border-0 lg:pt-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewInvoice(invoice)}
                      className="shrink-0 whitespace-nowrap rounded-lg border-emerald-200 bg-emerald-50 font-medium text-emerald-900 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100 dark:hover:bg-emerald-900"
                    >
                      <Eye className="h-3.5 w-3.5 mr-1.5" />
                      Preview
                    </Button>

                    <Link href={`/invoices/${invoice.id}/edit`} className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-foreground hover:bg-accent">
                      <Edit aria-hidden="true" className="size-3.5" />
                      Edit
                    </Link>
                  <details className="relative group/actions" onKeyDown={event => {
                    if (event.key === "Escape") {
                      event.currentTarget.open = false;
                      event.currentTarget.querySelector("summary")?.focus();
                    }
                  }} onBlur={event => {
                    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
                  }}>
                    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-md px-3 text-sm font-medium hover:bg-accent group-open/actions:bg-accent [&::-webkit-details-marker]:hidden">
                      <Ellipsis aria-hidden="true" className="size-4" /> More
                    </summary>
                    <div className="absolute right-0 top-full z-30 mt-1.5 grid w-52 gap-0.5 rounded-2xl border border-border/80 bg-popover p-1.5 text-popover-foreground shadow-xl shadow-black/10 dark:shadow-black/40 [&_svg]:size-4 [&_svg]:shrink-0">
                      {invoice.status === 'paid' && (
                        <Link href={`/invoices/payment-success?invoice_id=${encodeURIComponent(invoice.id)}`}
                          className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-accent">
                          <Receipt aria-hidden="true" /> View receipt
                        </Link>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={(e) => { e.preventDefault(); handleTogglePaidStatus(invoice); }}
                        disabled={updatingStatusId === invoice.id}
                        className="w-full min-h-11 justify-start gap-3 rounded-xl px-3 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 hover:text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300 dark:hover:bg-emerald-900 dark:hover:text-emerald-100"
                        title={invoice.status === 'paid' ? 'Mark as Unpaid' : 'Mark as Paid'}
                      >
                        {updatingStatusId === invoice.id ? (
                          <><RefreshCw aria-hidden="true" className="animate-spin" />Updating...</>
                        ) : invoice.status === 'paid' ? (
                          <><CircleDashed aria-hidden="true" />Mark unpaid</>
                        ) : (
                          <><CheckCircle aria-hidden="true" />Mark paid</>
                        )}
                      </Button>

                      <div className="mx-2 my-1 h-px bg-border/80" />

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={async () => await downloadInvoiceAsPDF({ ...invoice, showBranding })}
                        className="w-full min-h-11 justify-start gap-3 rounded-xl px-3"
                      >
                        <FileText aria-hidden="true" /> Download PDF
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={async () => await downloadInvoiceAsHTML(invoice)}
                        className="w-full min-h-11 justify-start gap-3 rounded-xl px-3"
                      >
                        <FileCode2 aria-hidden="true" /> Download HTML
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSendEmail(invoice)}
                        disabled={sendingEmailId === invoice.id || !invoice.clientEmail}
                        className="w-full min-h-11 justify-start gap-3 rounded-xl px-3 font-medium"
                      >
                        <Mail aria-hidden="true" />
                        {sendingEmailId === invoice.id ? 'Sending...' : 'Email invoice'}
                      </Button>

                      <div className="mx-2 my-1 h-px bg-border/80" />

                      {invoice.status !== 'cancelled' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCancelInvoice(invoice)}
                          disabled={cancellingId === invoice.id}
                          className="w-full min-h-11 justify-start gap-3 rounded-xl px-3 text-orange-700 hover:text-orange-700 hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-orange-900/20"
                        >
                          <Ban aria-hidden="true" />
                          {cancellingId === invoice.id ? 'Cancelling...' : 'Cancel invoice'}
                        </Button>
                      )}

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteInvoice(invoice.id, invoice.invoiceNumber)}
                        disabled={deletingId === invoice.id}
                        className="w-full min-h-11 justify-start gap-3 rounded-xl px-3 text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        <Trash2 aria-hidden="true" />
                        {deletingId === invoice.id ? 'Deleting...' : 'Delete invoice'}
                      </Button>
                    </div>
                  </details>
                </div>
              </li>
            ))}
            </ul>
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
