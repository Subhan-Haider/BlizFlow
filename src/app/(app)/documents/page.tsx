'use client';

import DocumentsList from './components/DocumentsList';
import DocumentScannerTab from './components/DocumentScannerTab';
import ReceiptScannerTab from './components/ReceiptScannerTab';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PremiumPageLayout } from '@/components/professional/PremiumPageLayout';
import { FileText, Scan, Receipt, FolderOpen } from 'lucide-react';

export default function DocumentsPage() {
  return (
    <PremiumPageLayout
      title="Documents"
      subtitle="Manage all your business documents, scans, and receipts in one place"
      icon={FolderOpen}
    >
      <Tabs defaultValue="documents" className="w-full">
        <TabsList className="mb-8 w-full justify-start h-auto p-1 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm rounded-xl">
          <TabsTrigger value="documents" className="flex items-center gap-2 py-3 px-6 text-sm font-medium rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:shadow-sm">
            <FileText className="w-4 h-4" />
            My Documents
          </TabsTrigger>
          <TabsTrigger value="scanner" className="flex items-center gap-2 py-3 px-6 text-sm font-medium rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:shadow-sm">
            <Scan className="w-4 h-4" />
            Document Scanner
          </TabsTrigger>
          <TabsTrigger value="receipts" className="flex items-center gap-2 py-3 px-6 text-sm font-medium rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:shadow-sm">
            <Receipt className="w-4 h-4" />
            Receipt Scanner
          </TabsTrigger>
        </TabsList>

        <TabsContent value="documents" className="mt-0 space-y-4">
          <DocumentsList />
        </TabsContent>

        <TabsContent value="scanner" className="mt-0 space-y-4">
          <DocumentScannerTab />
        </TabsContent>

        <TabsContent value="receipts" className="mt-0 space-y-4">
          <ReceiptScannerTab />
        </TabsContent>
      </Tabs>
    </PremiumPageLayout>
  );
}
