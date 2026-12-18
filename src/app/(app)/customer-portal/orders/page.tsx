'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, ArrowRight, Package, CheckCircle, Clock, XCircle, Truck } from 'lucide-react';
import orderService from '@/services/orderService';
import Link from 'next/link';
import { useWorkspaceAccount } from '@/firebase/auth/workspace-account';

function EmptyParcel() {
  return (
    <svg aria-hidden="true" viewBox="0 0 240 160" className="mx-auto w-56 max-w-full">
      <circle cx="120" cy="80" r="74" className="fill-emerald-500/10" />
      <ellipse cx="120" cy="140" rx="67" ry="6" className="fill-emerald-900/10" />
      <g stroke="#075c50" strokeWidth="2" strokeLinejoin="round">
        <path fill="#a7f3d0" d="M69 69 53 48 104 30 120 51 136 30 187 48 171 69Z" />
        <path fill="#047857" d="M69 69 120 51 171 69 120 89Z" />
        <path fill="#d1fae5" d="M69 69 120 89 120 142 69 120Z" />
        <path fill="#34d399" d="M120 89 171 69 171 120 120 142Z" />
        <path fill="#ecfdf5" d="M69 69 120 89 102 109 50 87Z" />
        <path fill="#a7f3d0" d="M120 89 171 69 190 87 139 109Z" />
        <path d="m80 109 13 5m-13 1 8 3" strokeLinecap="round" />
      </g>
      <path fill="#10b981" d="m80 9 3 10 10 3-10 3-3 10-3-10-10-3 10-3Zm117 44 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" />
      <g fill="#fbbf24"><circle cx="43" cy="106" r="4" /><circle cx="166" cy="22" r="4" /></g>
    </svg>
  );
}

export default function CustomerOrdersPage() {
  const { user } = useUser();
  const { storeId } = useWorkspaceAccount();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadOrders = async () => {
      if (!user) return;
      
      setLoading(true);
      try {
        const customerOrders = await orderService.getCustomerOrders(user.uid);
        setOrders(customerOrders.sort((a: any, b: any) => {
          const aTime = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
          const bTime = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
          return bTime.getTime() - aTime.getTime();
        }));
      } catch (error) {
        console.error('Error loading orders:', error);
      } finally {
        setLoading(false);
      }
    };
    loadOrders();
  }, [user]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'delivered':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'shipped':
        return <Truck className="h-5 w-5 text-blue-500" />;
      case 'processing':
      case 'confirmed':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'cancelled':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Package className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'shipped':
        return 'bg-blue-100 text-blue-800';
      case 'processing':
      case 'confirmed':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-6 sm:px-6 lg:py-10">
      <div className="mb-4 sm:mb-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">My Orders</h1>
        <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base">
          Track deliveries and review past purchases.
        </p>
      </div>

      {loading ? (
        <Card className="rounded-2xl">
          <CardContent className="flex min-h-80 items-center justify-center">
            <p role="status" className="text-sm text-muted-foreground motion-safe:animate-pulse">Loading orders…</p>
          </CardContent>
        </Card>
      ) : orders.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl bg-gradient-to-b from-emerald-500/5 to-transparent shadow-sm">
          <CardContent className="py-12 text-center sm:py-16">
            <EmptyParcel />
            <h2 className="mt-6 text-xl font-semibold tracking-tight sm:text-2xl">No orders yet</h2>
            <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
              Once you place an order, you’ll see its details and delivery status here.
            </p>
            <Link href={storeId ? '/customer-portal' : '/dashboard'} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600">
              {!storeId && <ArrowLeft aria-hidden="true" className="size-4" />}
              {storeId ? 'Browse products' : 'Back to dashboard'}
              {storeId && <ArrowRight aria-hidden="true" className="size-4" />}
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3 sm:space-y-4">
          {orders.map((order: any) => (
            <Card key={order.id} className="overflow-hidden rounded-2xl shadow-sm">
              <CardHeader className="border-b bg-emerald-500/5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
                  <div className="min-w-0 break-words">
                    <CardTitle className="text-lg sm:text-xl">{order.orderNumber}</CardTitle>
                    <CardDescription>
                      {order.createdAt?.toDate
                        ? order.createdAt.toDate().toLocaleDateString()
                        : new Date(order.createdAt).toLocaleDateString()}
                    </CardDescription>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 capitalize">
                    {getStatusIcon(order.status)}
                    <Badge className={getStatusColor(order.status)}>
                      {order.status}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="space-y-3">
                  <div>
                    <div className="divide-y">
                      {order.items?.map((item: any, index: number) => (
                        <div
                          key={index}
                          className="flex items-center justify-between gap-4 py-3 tabular-nums"
                        >
                          <div className="min-w-0 break-words">
                            <p className="font-medium text-sm">{item.productName}</p>
                            <p className="text-xs text-muted-foreground">
                              Qty: {item.quantity} × ${item.price.toFixed(2)}
                            </p>
                          </div>
                          <p className="font-medium">${item.total.toFixed(2)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  {order.shippingAddress && (
                    <div>
                      <p className="text-sm font-medium mb-1">Shipping address</p>
                      <p className="text-sm text-muted-foreground">{order.shippingAddress}</p>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-4 border-t tabular-nums">
                    <span className="font-semibold">Order total</span>
                    <span className="text-xl font-bold">${order.total?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

