'use client';

import { useEffect, useState } from 'react';
import { Archive, Package, ShoppingCart, Store, Truck, Users } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import OrdersTab from './components/OrdersTab';
import ProductPagesTab from './components/ProductPagesTab';
import VaultTab from './components/VaultTab';
import SuppliersTab from './components/SuppliersTab';
import CustomersTab from './components/CustomersTab';
import PurchasesTab from './components/PurchasesTab';

const sections = [
  { id: 'orders', label: 'Orders', icon: Package, Component: OrdersTab },
  { id: 'products', label: 'Storefront', icon: Store, Component: ProductPagesTab },
  { id: 'customers', label: 'Customers', icon: Users, Component: CustomersTab },
  { id: 'purchases', label: 'Purchases', icon: ShoppingCart, Component: PurchasesTab },
  { id: 'suppliers', label: 'Suppliers', icon: Truck, Component: SuppliersTab },
  { id: 'vault', label: 'Vault', icon: Archive, Component: VaultTab },
];

export default function BusinessPage() {
  const [activeTab, setActiveTab] = useState('orders');

  useEffect(() => {
    const syncTab = () => {
      const tab = new URLSearchParams(window.location.search).get('tab');
      setActiveTab(sections.find(section => section.id === tab)?.id ?? 'orders');
    };
    syncTab();
    window.addEventListener('popstate', syncTab);
    return () => window.removeEventListener('popstate', syncTab);
  }, []);

  function selectTab(tab: string) {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    if (tab !== activeTab) url.searchParams.delete('id');
    window.history.replaceState(null, '', url);
    setActiveTab(tab);
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <header className="mb-5">
        <h1 className="text-3xl font-semibold tracking-tight">Business</h1>
      </header>
      <Tabs value={activeTab} onValueChange={selectTab} className="min-w-0">
        <TabsList aria-label="Business sections" className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl border bg-muted/60 p-1 min-[360px]:grid-cols-3 lg:flex lg:w-fit lg:flex-wrap">
          {sections.map(({ id, label, icon: Icon }) => (
            <TabsTrigger key={id} value={id} className="min-h-10 gap-2 rounded-lg px-3 text-xs sm:text-sm data-[state=active]:bg-background data-[state=active]:text-emerald-800 dark:data-[state=active]:text-emerald-300">
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {sections.map(({ id, Component }) => (
          <TabsContent key={id} value={id} className="mt-5 min-w-0">
            <Component />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
