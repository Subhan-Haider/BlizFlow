'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Package, Layout, Archive, Users, UserCircle, ShoppingCart, Sparkles } from 'lucide-react';
import OrdersTab from './components/OrdersTab';
import ProductPagesTab from './components/ProductPagesTab';
import VaultTab from './components/VaultTab';
import SuppliersTab from './components/SuppliersTab';
import CustomersTab from './components/CustomersTab';
import PurchasesTab from './components/PurchasesTab';
import SmartInsightsTab from './components/SmartInsightsTab';

export default function BusinessPage() {
  const [activeTab, setActiveTab] = useState('orders');

  return (
    <div className="container mx-auto py-4 sm:py-6 lg:py-8 px-3 sm:px-4">
      <div className="mb-4 sm:mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold">Business Management</h1>
        <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base">
          Manage orders and product pages
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="flex flex-wrap h-auto p-1 bg-gray-50/50 dark:bg-gray-900/40 rounded-xl border border-gray-100 dark:border-gray-800">
          <TabsTrigger value="orders" className="flex-1 flex items-center gap-2 text-xs py-2.5 px-3 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-sm rounded-lg transition-all">
            <Package className="h-4 w-4 text-blue-600" />
            <span className="hidden sm:inline font-semibold">Orders</span>
          </TabsTrigger>
          <TabsTrigger value="products" className="flex-1 flex items-center gap-2 text-xs py-2.5 px-3 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-sm rounded-lg transition-all">
            <Layout className="h-4 w-4 text-purple-600" />
            <span className="hidden sm:inline font-semibold">Storefront</span>
          </TabsTrigger>
          <TabsTrigger value="purchases" className="flex-1 flex items-center gap-2 text-xs py-2.5 px-3 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-sm rounded-lg transition-all">
            <ShoppingCart className="h-4 w-4 text-indigo-600" />
            <span className="hidden sm:inline font-semibold">Purchases</span>
          </TabsTrigger>
          <TabsTrigger value="vault" className="flex-1 flex items-center gap-2 text-xs py-2.5 px-3 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-sm rounded-lg transition-all">
            <Archive className="h-4 w-4 text-orange-600" />
            <span className="hidden sm:inline font-semibold">Vault</span>
          </TabsTrigger>
          <TabsTrigger value="suppliers" className="flex-1 flex items-center gap-2 text-xs py-2.5 px-3 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-sm rounded-lg transition-all">
            <UserCircle className="h-4 w-4 text-green-600" />
            <span className="hidden sm:inline font-semibold">Suppliers</span>
          </TabsTrigger>
          <TabsTrigger value="customers" className="flex-1 flex items-center gap-2 text-xs py-2.5 px-3 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-sm rounded-lg transition-all">
            <Users className="h-4 w-4 text-pink-600" />
            <span className="hidden sm:inline font-semibold">Customers</span>
          </TabsTrigger>
          <TabsTrigger value="insights" className="flex-1 flex items-center gap-2 text-xs py-2.5 px-3 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-800 data-[state=active]:shadow-sm rounded-lg transition-all">
            <Sparkles className="h-4 w-4 text-yellow-500" />
            <span className="hidden sm:inline font-semibold">Smart Insights</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="mt-6">
          <OrdersTab />
        </TabsContent>

        <TabsContent value="products" className="mt-6">
          <ProductPagesTab />
        </TabsContent>

        <TabsContent value="purchases" className="mt-6">
          <PurchasesTab />
        </TabsContent>

        <TabsContent value="vault" className="mt-6">
          <VaultTab />
        </TabsContent>

        <TabsContent value="suppliers" className="mt-6">
          <SuppliersTab />
        </TabsContent>

        <TabsContent value="customers" className="mt-6">
          <CustomersTab />
        </TabsContent>
        <TabsContent value="insights" className="mt-6">
          <SmartInsightsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
