'use client';

import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import posReceiptService from '@/services/posReceiptService';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Eye, AlertCircle } from 'lucide-react';
import ReceiptTemplate from '@/components/pos/ReceiptTemplate';

import { POSTransaction } from '@/services/posService';

export default function ReceiptViewPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const [transaction, setTransaction] = useState<POSTransaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [receiptSettings, setReceiptSettings] = useState<any>(null);
  const [viewsRemaining, setViewsRemaining] = useState<number | null>(null);
  const [viewLimitReached, setViewLimitReached] = useState(false);

  useEffect(() => {
    const loadReceipt = async () => {
      if (!params.receiptId) return;

      try {
        // Verify token
        const token = searchParams.get('token');
        if (!token) {
          setError('Invalid receipt link');
          setLoading(false);
          return;
        }

        // Decode token
        let userId: string;
        let transactionId: string;
        try {
          const decoded = atob(token);
          [userId, transactionId] = decoded.split(':');
        } catch (err) {
          setError('Invalid receipt link');
          setLoading(false);
          return;
        }

        if (transactionId !== params.receiptId) {
          setError('Invalid receipt link');
          setLoading(false);
          return;
        }

        // Track view (public access with 3 view limit)
        const viewResult = await posReceiptService.trackReceiptView(transactionId, userId);

        if (!viewResult.success) {
          setViewLimitReached(true);
          setError(viewResult.error || 'Receipt view limit reached');
          setLoading(false);
          return;
        }

        setViewsRemaining(viewResult.viewsRemaining);

        // Load transaction (using API route that allows public access)
        const response = await fetch(`/api/pos/receipt/${transactionId}?token=${token}`);
        if (!response.ok) {
          const errorData = await response.json();
          setError(errorData.error || 'Receipt not found');
          setLoading(false);
          return;
        }

        const data = await response.json();

        // Convert ISO string back to Date object and ensure proper structure
        const trans: POSTransaction = {
          ...data.transaction,
          userId: data.transaction.userId || userId,
          createdBy: data.transaction.createdBy || userId,
          createdAt: data.transaction.createdAt ? new Date(data.transaction.createdAt) : new Date(),
          items: (data.transaction.items || []).map((item: any) => ({
            itemId: item.itemId || item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            subtotal: item.subtotal,
            timestamp: item.timestamp ? new Date(item.timestamp) : new Date(),
          })),
        };

        setTransaction(trans);

        // Use receipt settings from API response (always provided by API route)
        if (data.receiptSettings) {
          setReceiptSettings(data.receiptSettings);
        }
      } catch (err: any) {
        console.error('Error loading receipt:', err);
        setError(err.message || 'Failed to load receipt');
      } finally {
        setLoading(false);
      }
    };

    loadReceipt();
  }, [params.id, searchParams]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="py-12 text-center">
            <p className="text-gray-600">Loading receipt...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !transaction) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="py-12 text-center">
            <div className="mb-4">
              {viewLimitReached ? (
                <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
              ) : (
                <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              )}
            </div>
            <h2 className="text-xl font-bold mb-2">
              {viewLimitReached ? 'View Limit Reached' : 'Receipt Not Available'}
            </h2>
            <p className="text-gray-600 mb-6">
              {error || 'Receipt not found'}
            </p>
            {viewLimitReached && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                <p className="text-sm text-yellow-800">
                  This receipt has reached its view limit of 3 times. For additional access, please contact the store.
                </p>
              </div>
            )}
            <Button
              onClick={() => window.close()}
              className="min-w-fit whitespace-nowrap overflow-visible"
            >
              Close
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="container mx-auto max-w-2xl">
        {viewsRemaining !== null && viewsRemaining < 3 && (
          <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center gap-2">
            <Eye className="h-4 w-4 text-blue-600" />
            <p className="text-sm text-blue-800">
              {viewsRemaining === 0
                ? 'This is your last view of this receipt'
                : `You have ${viewsRemaining} view${viewsRemaining === 1 ? '' : 's'} remaining`}
            </p>
          </div>
        )}

        <ReceiptTemplate
          transaction={transaction}
          storeName={receiptSettings?.storeName}
          storeAddress={receiptSettings?.storeAddress}
          storePhone={receiptSettings?.storePhone}
          storeEmail={receiptSettings?.storeEmail}
          storeWebsite={receiptSettings?.storeWebsite}
          cashierName={transaction.customerName || undefined}
          printerSize={receiptSettings?.receiptSize || "80mm"}
          showQRCode={true}
          receiptSettings={receiptSettings}
        />
      </div>
    </div>
  );
}

