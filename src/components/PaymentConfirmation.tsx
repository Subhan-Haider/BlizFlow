'use client';

import { motion } from 'framer-motion';
import { FileText, Check, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface PaymentConfirmationProps {
  amount: string;
  invoiceNumber: string;
  paymentDate: string;
  onDownloadInvoice?: () => void;
  onDownloadReceipt?: () => void;
  viewDetailsHref?: string;
  showStripeFooter?: boolean;
}

export function PaymentConfirmation({
  amount,
  invoiceNumber,
  paymentDate,
  onDownloadInvoice,
  onDownloadReceipt,
  viewDetailsHref,
  showStripeFooter = true,
}: PaymentConfirmationProps) {
  const router = useRouter();

  const handleViewDetails = () => {
    if (viewDetailsHref) {
      router.push(viewDetailsHref);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md px-4"
      >
        {/* White Card */}
        <div className="bg-white rounded-lg p-8 shadow-xl border border-gray-100">
          {/* Icon with Checkmark */}
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="w-20 h-20 bg-gray-50 rounded-2xl flex items-center justify-center">
                <FileText className="w-10 h-10 text-gray-400" />
              </div>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                className="absolute -bottom-1 -right-1 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center border-4 border-white"
              >
                <Check className="w-4 h-4 text-white" />
              </motion.div>
            </div>
          </div>

          {/* Invoice Paid Text */}
          <h1 className="text-2xl font-bold text-center mb-2 text-gray-900">Invoice paid</h1>

          {/* Amount */}
          <p className="text-3xl break-words font-extrabold text-center mb-6 text-gray-900 tracking-tight">{amount}</p>

          {/* View Invoice Link */}
          {viewDetailsHref && (
          <motion.button
            onClick={handleViewDetails}
            className="w-full text-center text-blue-600 hover:text-blue-700 mb-8 flex items-center justify-center gap-1 font-medium"
            whileHover={{ x: 4 }}
          >
            <span>View invoice and payment details</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>
          )}

          {/* Invoice Details */}
          <div className="space-y-4 mb-8 pb-8 border-b border-gray-100">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Invoice number</span>
              <span className="font-medium text-gray-900">{invoiceNumber}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Payment date</span>
              <span className="font-medium text-gray-900">{paymentDate}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              variant="outline"
              className="flex-1 border-gray-200 hover:bg-gray-50 text-gray-700"
              onClick={onDownloadInvoice}
            >
              Download invoice
            </Button>
            <Button
              className="flex-1 bg-gray-900 hover:bg-gray-800 text-white shadow-lg shadow-gray-200"
              onClick={onDownloadReceipt}
            >
              Download receipt
            </Button>
          </div>
        </div>

        {/* Footer */}
        {showStripeFooter && (
          <div className="mt-8 text-center">
            <p className="text-gray-400 text-sm mb-2 font-medium">
              Powered by <span className="font-bold text-gray-900">stripe</span>
            </p>
            <div className="flex items-center justify-center gap-4 text-xs text-gray-500">
              <Link href="/terms" className="hover:text-gray-900 transition-colors">
                Terms
              </Link>
              <Link href="/privacy" className="hover:text-gray-900 transition-colors">
                Privacy
              </Link>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default PaymentConfirmation;

