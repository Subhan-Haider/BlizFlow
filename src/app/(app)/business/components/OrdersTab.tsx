'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Package, Search, Trash2, Edit, CreditCard, MapPin, Tag, Save, X, Calendar, DollarSign, Clock, Settings2, Mail, FileText, CheckCircle2, RotateCcw } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import orderService from '@/services/orderService';
import roleService from '@/services/roleService';
import { FeatureLock } from '@/components/FeatureLock';

export default function OrdersTab() {
  return (
    <FeatureLock feature="orders" featureName="Orders" requiredPlan="basic">
      <OrdersTabContent />
    </FeatureLock>
  );
}

function OrdersTabContent() {
  const { user } = useUser();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const loadOrders = async () => {
      if (!user) return;

      const userRole = await roleService.getUserRole(user.uid);
      const id = userRole === 'owner' ? user.uid : (await roleService.getOwnerId(user.uid)) || user.uid;
      setOwnerId(id);

      setLoading(true);
      try {
        const ownerOrders = await orderService.getOrders(id);
        setOrders(ownerOrders.sort((a: any, b: any) => {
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

  const handleUpdateOrder = async (orderId: string, updates: any) => {
    try {
      const result = await orderService.updateOrder(orderId, updates);
      if (result.success) {
        setOrders(orders.map(order =>
          order.id === orderId ? { ...order, ...updates } : order
        ));
        toast.success('Order updated successfully');
        return true;
      } else {
        toast.error(result.error || 'Failed to update order');
        return false;
      }
    } catch (error) {
      console.error('Error updating order:', error);
      toast.error('An unexpected error occurred');
      return false;
    }
  };

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    if (!orderId) return;
    try {
      const success = await orderService.updateOrderStatus(orderId, newStatus as any);
      if (success) {
        setOrders(orders.map(order =>
          order.id === orderId ? { ...order, status: newStatus } : order
        ));
        if (newStatus === 'cancelled') {
          toast.success('Order cancelled — stock has been restored automatically.');
        } else {
          toast.success(`Order status updated to ${newStatus}`);
        }
      } else {
        toast.error('Failed to update order status');
      }
    } catch (error) {
      console.error('Error updating order status:', error);
      toast.error('Failed to update order status');
    }
  };

  const handleRestoreStock = async (order: any) => {
    if (!ownerId) return;
    if (!confirm(`Manually restore inventory stock for order ${order.orderNumber}? This will add back the ordered quantities to your inventory.`)) return;

    try {
      const { doc, getDoc, updateDoc, increment } = await import('firebase/firestore');
      const { db: firestore } = await import('@/firebase');
      let restoredCount = 0;

      for (const item of (order.items || [])) {
        const isPos = item.source?.startsWith('pos_');
        let productId: string;
        let variantId: string | null;

        if (item.variantId) {
          productId = item.originalProductId || item.productId;
          variantId = item.variantId;
        } else if (item.originalProductId) {
          productId = item.originalProductId;
          const combinedId = item.productId;
          variantId = combinedId.startsWith(productId + '-')
            ? combinedId.slice(productId.length + 1)
            : null;
        } else {
          productId = item.productId;
          variantId = null;
        }

        const ownerRef = order.ownerId || order.userId || ownerId;

        try {
          if (isPos) {
            const ref = doc(firestore, 'posProducts', productId);
            await updateDoc(ref, { stock: increment(item.quantity) });
            restoredCount++;
          } else {
            const ref = doc(firestore, 'users', ownerRef, 'inventory', productId);
            if (variantId) {
              const snap = await getDoc(ref);
              if (snap.exists()) {
                const data = snap.data();
                const variants = data.variants || [];
                const updatedVariants = variants.map((v: any) =>
                  v.id === variantId ? { ...v, quantity: (v.quantity || 0) + item.quantity } : v
                );
                const totalQty = updatedVariants.reduce((s: number, v: any) => s + (v.quantity || 0), 0);
                await updateDoc(ref, { variants: updatedVariants, quantity: totalQty });
                restoredCount++;
              }
            } else {
              await updateDoc(ref, { quantity: increment(item.quantity) });
              restoredCount++;
            }
          }
        } catch (err) {
          console.error('Failed to restore item:', productId, err);
        }
      }

      toast.success(`✅ Stock restored for ${restoredCount} item(s) from order ${order.orderNumber}`);
    } catch (error) {
      console.error('Error restoring stock:', error);
      toast.error('Failed to restore stock. Please try again.');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!orderId) return;

    if (!confirm('Are you sure you want to delete this order? This action cannot be undone.')) {
      return;
    }

    try {
      const result = await orderService.deleteOrder(orderId);
      if (result.success) {
        setOrders(orders.filter(order => order.id !== orderId));
        // Show success message (you can use toast if available)
        console.log('Order deleted successfully');
      } else {
        console.error('Failed to delete order:', result.error);
        alert(result.error || 'Failed to delete order');
      }
    } catch (error) {
      console.error('Error deleting order:', error);
      alert('Failed to delete order');
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesStatus = filterStatus === 'all' || order.status === filterStatus;
    const matchesSearch = searchTerm === '' ||
      order.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerEmail?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered':
        return 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100';
      case 'shipped':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100';
      case 'processing':
        return 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100';
      case 'confirmed':
        return 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100';
      case 'cancelled':
        return 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100';
      case 'pending':
        return 'bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100 animate-pulse';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const totalRevenue = orders
    .filter((o: any) => o.status === 'delivered')
    .reduce((sum: number, o: any) => sum + (o.total || 0), 0);

  const pendingOrders = orders.filter((o: any) =>
    ['pending', 'confirmed', 'processing'].includes(o.status)
  ).length;

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Premium Dashboard Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6">
        <Card className="border-0 shadow-sm bg-blue-50/50 relative overflow-hidden group hover:shadow-md transition-all">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
             <Package className="h-16 w-16 text-blue-600" />
          </div>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold tracking-wide text-blue-800 uppercase flex items-center gap-2">
               <Package className="h-4 w-4" />
               Total Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-900">{orders.length}</div>
            <p className="text-xs font-medium text-blue-600 mt-1">Lifetime sales volume</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-amber-50/50 relative overflow-hidden group hover:shadow-md transition-all">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
             <Clock className="h-16 w-16 text-amber-600" />
          </div>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold tracking-wide text-amber-800 uppercase flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Pending Fulfillment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-900">{pendingOrders}</div>
            <p className="text-xs font-medium text-amber-600 mt-1">Awaiting processing</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-emerald-50/50 relative overflow-hidden group hover:shadow-md transition-all">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
             <DollarSign className="h-16 w-16 text-emerald-600" />
          </div>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold tracking-wide text-emerald-800 uppercase flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Delivered Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-900">${totalRevenue.toFixed(2)}</div>
            <p className="text-xs font-medium text-emerald-600 mt-1">Realized income</p>
          </CardContent>
        </Card>
      </div>

      {/* Advanced Filters */}
      <Card className="border-gray-100 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Input
                placeholder="Search orders by ID, name, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 sm:pl-10 bg-gray-50/50 border-gray-200"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
            </div>
            <div className="w-full sm:w-[220px]">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="bg-gray-50/50 border-gray-200">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Settings2 className="h-4 w-4" />
                    <SelectValue placeholder="All Status" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">⏳ Pending</SelectItem>
                  <SelectItem value="confirmed">✅ Confirmed</SelectItem>
                  <SelectItem value="processing">⚙️ Processing</SelectItem>
                  <SelectItem value="shipped">🚚 Shipped</SelectItem>
                  <SelectItem value="delivered">📦 Delivered</SelectItem>
                  <SelectItem value="cancelled">❌ Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modern Order List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center p-12 text-muted-foreground bg-gray-50/50 rounded-xl border border-dashed border-gray-200">
           <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4" />
           <p>Loading your orders...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 text-center bg-gray-50/50 rounded-xl border border-dashed border-gray-200">
          <FileText className="h-12 w-12 text-gray-300 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-1">No orders found</h3>
          <p className="text-sm text-gray-500">Adjust your search or filters to find what you're looking for.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((order: any) => (
            <Card key={order.id} className="overflow-hidden border-gray-200/60 shadow-sm hover:shadow-md transition-all duration-200">
              {/* Order Header / Highlight bar */}
              <div className="bg-gray-50/80 border-b border-gray-100 px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 shrink-0 flex items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 font-bold text-xs uppercase shadow-sm">
                    {order.customerName ? order.customerName.substring(0, 2) : <Package className="h-5 w-5" />}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm tracking-tight flex items-center gap-2">
                       {order.orderNumber}
                       {order.paymentStatus === 'paid' && (
                          <span className="bg-green-500 text-white text-[10px] px-1.5 py-0.5 rounded font-black tracking-wider shadow-sm uppercase">Paid</span>
                       )}
                    </h3>
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5 font-medium">
                      <Calendar className="h-3 w-3" />
                      {order.createdAt?.toDate ? order.createdAt.toDate().toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center">
                  <Badge variant="outline" className={`px-3 py-1 font-semibold uppercase tracking-wider text-[10px] ${getStatusColor(order.status)}`}>
                    {order.status}
                  </Badge>
                </div>
              </div>
              
              <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Column 1: Customer Profile */}
                <div className="lg:col-span-4 space-y-3">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest border-b border-gray-100 pb-1">Customer Profile</p>
                  <div>
                    <p className="text-sm font-semibold">{order.customerName || 'Guest User'}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1 border border-gray-100 bg-white inline-flex px-2 py-1 rounded-md shadow-sm">
                       <Mail className="h-3 w-3"/> {order.customerEmail || 'No email provided'}
                    </p>
                  </div>
                  {order.shippingAddress && (
                     <div className="bg-gray-50/80 p-2.5 rounded-lg border border-gray-100/80 mt-2">
                       <p className="text-xs text-gray-600 flex items-start gap-2 leading-relaxed">
                         <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-gray-400" />
                         {order.shippingAddress}
                       </p>
                     </div>
                  )}
                </div>
                
                {/* Column 2: Order Snapshot */}
                <div className="lg:col-span-5 space-y-3 lg:border-l lg:border-gray-100 lg:pl-6">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest border-b border-gray-100 pb-1">Order Summary</p>
                  <div className="space-y-2 max-h-[160px] overflow-y-auto pr-2 custom-scrollbar">
                    {order.items?.map((item: any, index: number) => (
                      <div key={index} className="flex justify-between items-start text-sm py-1.5 border-b border-gray-50 last:border-0">
                         <div className="flex items-start gap-2 pr-3">
                           <span className="bg-gray-100 text-gray-600 font-bold text-[10px] w-5 h-5 flex items-center justify-center rounded shrink-0 mt-0.5">{item.quantity}</span> 
                           <div className="flex flex-col">
                             <span className="tracking-tight font-medium text-gray-800 leading-snug">{item.productName}</span>
                             {item.variantName && (
                               <span className="text-[10px] uppercase font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 inline-block px-1.5 py-0.5 rounded mt-1 w-fit shadow-sm">
                                 Model: {item.variantName}
                               </span>
                             )}
                           </div>
                         </div>
                         <span className="font-semibold text-gray-700 whitespace-nowrap text-xs mt-0.5">${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-3 mt-3 border-t border-dashed border-gray-200 flex justify-between items-center bg-blue-50/30 p-2 rounded-lg">
                     <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Order Total</span>
                     <span className="font-extrabold text-lg text-indigo-700 tracking-tight">${order.total?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>

                {/* Column 3: Logistics & Actions */}
                <div className="lg:col-span-3 flex flex-col justify-between h-full pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l lg:border-gray-100 lg:pl-6 space-y-4 lg:space-y-0">
                   <div className="space-y-3">
                     <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest border-b border-gray-100 pb-1">Logistics</p>
                     <Select value={order.status} onValueChange={(value) => handleUpdateStatus(order.id, value)}>
                       <SelectTrigger className="w-full h-9 bg-white shadow-sm border-gray-200">
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent className="z-[150]">
                         <SelectItem value="pending">⏳ Pending</SelectItem>
                         <SelectItem value="confirmed">✅ Confirmed</SelectItem>
                         <SelectItem value="processing">⚙️ Processing</SelectItem>
                         <SelectItem value="shipped">🚚 Shipped</SelectItem>
                         <SelectItem value="delivered">📦 Delivered</SelectItem>
                         <SelectItem value="cancelled">❌ Cancelled</SelectItem>
                       </SelectContent>
                     </Select>
                   </div>

                   <div className="flex gap-2 w-full pt-4 lg:pt-2 mt-auto">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" className="flex-1 h-9 bg-white shadow-sm hover:bg-gray-50 text-xs font-semibold gap-1.5 transition-all">
                            <Edit className="h-3.5 w-3.5" />
                            Manage
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[500px] z-[120]">
                          <DialogHeader>
                            <DialogTitle>Order Management</DialogTitle>
                            <DialogDescription>
                              Edit financial and shipping details for <strong>{order.orderNumber}</strong>.
                            </DialogDescription>
                          </DialogHeader>
                          
                          <div className="space-y-5 py-4 px-1">
                            {/* Payment Status Dropdown inside Dialog */}
                            <div className="space-y-2">
                              <Label className="flex items-center gap-2 text-xs font-bold uppercase text-gray-500">
                                <CreditCard className="h-3.5 w-3.5" />
                                Payment Status
                              </Label>
                              <Select 
                                value={order.paymentStatus || 'pending'} 
                                onValueChange={(val) => handleUpdateOrder(order.id, { paymentStatus: val })}
                              >
                                <SelectTrigger className="bg-gray-50/50">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="z-[150]">
                                  <SelectItem value="pending">Pending</SelectItem>
                                  <SelectItem value="paid">Paid</SelectItem>
                                  <SelectItem value="failed">Failed</SelectItem>
                                  <SelectItem value="refunded">Refunded</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="space-y-2">
                              <Label className="flex items-center gap-2 text-xs font-bold uppercase text-gray-500">
                                <MapPin className="h-3.5 w-3.5" />
                                Shipping Address
                              </Label>
                              <Input 
                                className="bg-gray-50/50"
                                defaultValue={order.shippingAddress}
                                onBlur={(e) => {
                                  if (e.target.value !== order.shippingAddress) {
                                    handleUpdateOrder(order.id, { shippingAddress: e.target.value });
                                  }
                                }}
                              />
                            </div>

                            <div className="space-y-2">
                              <Label className="flex items-center gap-2 text-xs font-bold uppercase text-gray-500">
                                <Tag className="h-3.5 w-3.5" />
                                Modify Total Price
                              </Label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">$</span>
                                <Input 
                                  className="pl-8 bg-gray-50/50 font-medium text-indigo-700"
                                  type="number"
                                  step="0.01"
                                  defaultValue={order.total}
                                  onBlur={(e) => {
                                    const newVal = parseFloat(e.target.value);
                                    if (!isNaN(newVal) && newVal !== order.total) {
                                      handleUpdateOrder(order.id, { total: newVal });
                                    }
                                  }}
                                />
                              </div>
                              <p className="text-[10px] text-muted-foreground italic pl-1">
                                Apply manual discounts or shipping adjustments here.
                              </p>
                            </div>

                            <div className="space-y-2">
                              <Label className="text-xs font-bold uppercase text-gray-500">Internal Order Notes</Label>
                              <Input 
                                className="bg-gray-50/50"
                                placeholder="Tracking IDs, special requests, etc."
                                defaultValue={order.notes}
                                onBlur={(e) => {
                                  if (e.target.value !== order.notes) {
                                    handleUpdateOrder(order.id, { notes: e.target.value });
                                  }
                                }}
                              />
                            </div>
                          </div>
                          
                          <DialogFooter className="border-t border-gray-100 pt-3">
                            <p className="text-[11px] text-gray-400 flex items-center justify-center w-full gap-1.5 bg-gray-50 py-1.5 rounded-md">
                              <Save className="h-3 w-3" /> Auto-saves when you click out of a field
                            </p>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                           e.stopPropagation();
                           handleDeleteOrder(order.id);
                        }}
                        className="h-9 w-9 shrink-0 text-red-400 hover:text-red-700 hover:bg-red-50 border border-gray-200 transition-colors shadow-sm bg-white"
                        title="Delete order"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>

                      {order.status === 'cancelled' && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRestoreStock(order);
                          }}
                          className="h-9 w-9 shrink-0 text-orange-500 hover:text-orange-700 hover:bg-orange-50 border border-orange-200 transition-colors shadow-sm bg-white"
                          title="Restore inventory stock for this cancelled order"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </Button>
                      )}
                   </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

}

