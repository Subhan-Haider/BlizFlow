'use client';

import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Download, Loader2, AlertCircle } from 'lucide-react';
import { downloadInvoiceAsPDF } from '@/lib/utils/invoice-pdf';
import MarkdownContent from '@/components/MarkdownContent';

export default function PublicInvoicePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const invoiceId = params?.id as string;
  const token = searchParams?.get('token');

  const [loading, setLoading] = useState(true);
  const [invoice, setInvoice] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (invoiceId && token) {
      loadInvoice();
    } else {
      setError('Invalid invoice link');
      setLoading(false);
    }
  }, [invoiceId, token]);

  const loadInvoice = async () => {
    if (!invoiceId || !token) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/invoices/public/${invoiceId}?token=${token}`);

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.error || 'Invoice not found');
        setLoading(false);
        return;
      }

      const data = await response.json();
      setInvoice(data.invoice);
    } catch (err: any) {
      console.error('Error loading invoice:', err);
      setError(err.message || 'Failed to load invoice');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!invoice) return;

    try {
      await downloadInvoiceAsPDF(invoice);
    } catch (error) {
      console.error('Error downloading PDF:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Loading invoice...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Card className="max-w-md w-full">
          <CardHeader>
            <div className="flex items-center gap-2 text-red-600">
              <AlertCircle className="h-5 w-5" />
              <CardTitle>Error</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 dark:text-gray-400">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!invoice) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <Card className="shadow-lg">
          <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <FileText className="h-6 w-6" />
                  Invoice {invoice.invoiceNumber || invoiceId}
                </CardTitle>
                <CardDescription className="text-blue-100 mt-2">
                  {invoice.clientName || 'Customer'}
                </CardDescription>
              </div>
              <Button
                onClick={handleDownloadPDF}
                variant="secondary"
                className="bg-white text-blue-600 hover:bg-blue-50"
              >
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            {/* Invoice Details */}
            <div className="grid grid-cols-2 gap-6 mb-6">
              <div>
                <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">Bill From</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {invoice.companyName || 'Company Name'}
                  {invoice.companyAddress && (
                    <>
                      <br />
                      {invoice.companyAddress}
                    </>
                  )}
                  {invoice.companyEmail && (
                    <>
                      <br />
                      {invoice.companyEmail}
                    </>
                  )}
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">Bill To</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {invoice.clientName || 'Client Name'}
                  {invoice.clientEmail && (
                    <>
                      <br />
                      {invoice.clientEmail}
                    </>
                  )}
                  {invoice.customerAddress && (
                    <>
                      <br />
                      {invoice.customerAddress}
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Invoice Info */}
            <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Issue Date</p>
                <p className="font-semibold">
                  {invoice.issueDate
                    ? new Date(invoice.issueDate).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                    : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Due Date</p>
                <p className="font-semibold">
                  {invoice.dueDate
                    ? new Date(invoice.dueDate).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                    : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Status</p>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${invoice.status === 'paid'
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                      : invoice.status === 'overdue'
                        ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                        : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                    }`}
                >
                  {invoice.status === 'paid' ? 'Paid' : invoice.status === 'overdue' ? 'Overdue' : 'Sent'}
                </span>
              </div>
            </div>

            {/* Line Items */}
            <div className="mb-6">
              <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-4">Items</h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-800">
                      <th className="text-left p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Description</th>
                      <th className="text-center p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Quantity</th>
                      <th className="text-right p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Unit Price</th>
                      <th className="text-right p-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.lineItems && invoice.lineItems.length > 0 ? (
                      invoice.lineItems.map((item: any, index: number) => (
                        <tr key={index} className="border-b border-gray-200 dark:border-gray-700">
                          <td className="p-3 text-sm">{item.description || 'Item'}</td>
                          <td className="p-3 text-sm text-center">{item.quantity || 0}</td>
                          <td className="p-3 text-sm text-right">${(item.unitPrice || 0).toFixed(2)}</td>
                          <td className="p-3 text-sm text-right font-semibold">${(item.total || 0).toFixed(2)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="p-3 text-center text-gray-500">
                          No items found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Totals */}
            <div className="flex justify-end mb-6">
              <div className="w-64">
                <div className="flex justify-between py-2">
                  <span className="text-gray-600 dark:text-gray-400">Subtotal:</span>
                  <span className="font-semibold">${(invoice.subtotal || 0).toFixed(2)}</span>
                </div>
                {invoice.tax > 0 && (
                  <div className="flex justify-between py-2">
                    <span className="text-gray-600 dark:text-gray-400">Tax:</span>
                    <span className="font-semibold">${(invoice.tax || 0).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between py-3 border-t-2 border-gray-300 dark:border-gray-600">
                  <span className="text-lg font-bold">Total:</span>
                  <span className="text-lg font-bold">${(invoice.total || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Notes */}
            {invoice.notes && (
              <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-lg">
                <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">Notes</h3>
                <MarkdownContent content={invoice.notes} className="text-sm text-gray-600 dark:text-gray-400" />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

