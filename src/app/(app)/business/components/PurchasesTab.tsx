'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, doc, deleteDoc, updateDoc, getDoc, runTransaction, increment } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { 
  ShoppingCart, 
  Plus, 
  Search, 
  Trash2, 
  Calendar, 
  Box, 
  ArrowRight,
  ClipboardList,
  CheckCircle2,
  Clock,
  XCircle,
  TrendingUp,
  DollarSign,
  Loader2,
  PackageCheck,
  Edit,
  Sparkles,
  Zap,
  History,
  Bot
} from 'lucide-react';
import { toast } from 'sonner';
import roleService from '@/services/roleService';
import { generateSmartReplenishmentPlan } from '@/lib/services/ai-insights';
import ReactMarkdown from 'react-markdown';

interface PurchaseOrder {
  id: string;
  productId: string;
  productName: string;
  supplierId: string;
  supplierName: string;
  quantity: number;
  unitCost: number;
  taxPercentage: number;
  taxAmount: number;
  processingFee: number;
  totalCost: number;
  status: 'pending' | 'received' | 'cancelled';
  date: string;
  receivedAt?: string;
  notes?: string;
}

export default function PurchasesTab() {
  const { user } = useUser();
  const [ownerId, setOwnerId] = useState<string | null>(null);

  useEffect(() => {
    const getOwnerId = async () => {
      if (!user) return;
      const userRole = await roleService.getUserRole(user.uid);
      const id = userRole === 'owner' ? user.uid : (await roleService.getOwnerId(user.uid)) || user.uid;
      setOwnerId(id);
    };
    getOwnerId();
  }, [user]);

  const { data: purchases, loading: purchasesLoading } = useCollection(
    ownerId ? `users/${ownerId}/purchases` : null,
    { limitCount: 50, orderByField: 'date' }
  );

  const { data: products } = useCollection(
    ownerId ? `users/${ownerId}/inventory` : null
  );

  const { data: suppliers } = useCollection(
    ownerId ? `users/${ownerId}/suppliers` : null
  );

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<PurchaseOrder | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [smartPlan, setSmartPlan] = useState<string | null>(null);

  // Form State
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitCost, setUnitCost] = useState('');
  const [taxPercentage, setTaxPercentage] = useState('0');
  const [processingFee, setProcessingFee] = useState('0');
  const [notes, setNotes] = useState('');
  const [totalPaidInput, setTotalPaidInput] = useState('');
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [newProductName, setNewProductName] = useState('');

  const handleSubmitPurchase = async () => {
    if (!ownerId || !selectedProductId || !selectedSupplierId || !quantity || !unitCost) {
      toast.error('Please fill in all required fields');
      return;
    }
    
    const product = products?.find(p => p.id === selectedProductId);
    const supplier = suppliers?.find(s => s.id === selectedSupplierId);

    if (!product || !supplier) {
      toast.error('Product or Supplier not found');
      return;
    }

    setIsSaving(true);
    try {
      const q = parseInt(quantity);
      const cost = parseFloat(unitCost);
      const taxRate = parseFloat(taxPercentage || '0');
      const fee = parseFloat(processingFee || '0');
      
      const subtotal = q * cost;
      const taxAmount = subtotal * (taxRate / 100);
      const totalCost = subtotal + taxAmount + fee;

      const purchaseData = {
        productId: selectedProductId,
        productName: product.name,
        supplierId: selectedSupplierId,
        supplierName: supplier.name,
        quantity: q,
        unitCost: cost,
        taxPercentage: taxRate,
        taxAmount: taxAmount,
        processingFee: fee,
        totalCost: totalCost,
        notes: notes || null,
        updatedAt: new Date().toISOString()
      };

      if (editingPurchase) {
        await updateDoc(doc(db, `users/${ownerId}/purchases`, editingPurchase.id), purchaseData);
        toast.success('Purchase order updated');
      } else {
        let finalProductId = selectedProductId;
        let finalProductName = product?.name || newProductName;

        // If it's a new product, create a placeholder in inventory first
        if (selectedProductId === 'new') {
          const inventoryRef = await addDoc(collection(db, `users/${ownerId}/inventory`), {
            name: newProductName,
            quantity: 0,
            buyPrice: cost,
            taxPercentage: taxRate,
            processingFee: fee,
            status: 'draft',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
          finalProductId = inventoryRef.id;
        }
        await addDoc(collection(db, `users/${ownerId}/purchases`), {
          ...purchaseData,
          productId: finalProductId,
          productName: finalProductName,
          status: 'pending',
          date: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          createdBy: user?.uid
        });

        // Automated Supplier Update: Increment orders and set last date
        try {
          const supplierRef = doc(db, `users/${ownerId}/suppliers`, selectedSupplierId);
          await updateDoc(supplierRef, {
            totalOrders: increment(1),
            lastOrderDate: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        } catch (supErr) {
          console.error('Failed to update supplier stats:', supErr);
        }

        toast.success('Purchase order created');
      }

      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error(editingPurchase ? 'Failed to update purchase' : 'Failed to create purchase');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTotalPaidChange = (value: string) => {
    setTotalPaidInput(value);
    const totalPaid = parseFloat(value);
    const q = parseInt(quantity);
    const taxRate = parseFloat(taxPercentage || '0');
    const fee = parseFloat(processingFee || '0');

    if (!isNaN(totalPaid) && q > 0) {
      // Formula: Total = (Qty * UnitCost * (1 + Tax/100)) + Fee
      // So: UnitCost = (Total - Fee) / (1 + Tax/100) / Qty
      const baseTotal = totalPaid - fee;
      const subtotal = baseTotal / (1 + (taxRate / 100));
      const calculatedUnitCost = subtotal / q;
      setUnitCost(calculatedUnitCost.toFixed(4));
    }
  };

  const handleUpdateStatus = async (purchase: PurchaseOrder, newStatus: 'received' | 'cancelled') => {
    if (!ownerId) return;

    try {
      if (newStatus === 'received') {
        // Atomic transaction to update both purchase status and inventory quantity
        await runTransaction(db, async (transaction) => {
          const productRef = doc(db, `users/${ownerId}/inventory`, purchase.productId);
          const productDoc = await transaction.get(productRef);
          
          if (!productDoc.exists()) {
            throw new Error("Product no longer exists in inventory");
          }

          const currentQty = productDoc.data().quantity || 0;
          const newQty = currentQty + purchase.quantity;

          // Update product qty AND costs for auto-sync
          transaction.update(productRef, { 
            quantity: newQty,
            buyPrice: purchase.unitCost,
            taxPercentage: purchase.taxPercentage,
            processingFee: purchase.processingFee,
            updatedAt: new Date().toISOString()
          });
          
          // Update purchase status
          const purchaseRef = doc(db, `users/${ownerId}/purchases`, purchase.id);
          transaction.update(purchaseRef, { 
            status: 'received',
            receivedAt: new Date().toISOString()
          });

          // Automated Supplier Update: Add to total spent
          const supplierRef = doc(db, `users/${ownerId}/suppliers`, purchase.supplierId);
          transaction.update(supplierRef, {
            totalSpent: increment(purchase.totalCost),
            updatedAt: new Date().toISOString()
          });

          // Log Activity for live dashboard
          const activityService = (await import('@/services/activityService')).default;
          activityService.logPurchase(ownerId, purchase.productName, purchase.supplierName, purchase.totalCost);
        });
        toast.success(`Inventory & Supplier updated! +${purchase.quantity} added to ${purchase.productName}`);
      } else {
        await updateDoc(doc(db, `users/${ownerId}/purchases`, purchase.id), { 
          status: newStatus 
        });
        toast.success('Purchase order cancelled');
      }
    } catch (error: any) {
      toast.error('Action failed: ' + error.message);
    }
  };

  const resetForm = () => {
    setSelectedProductId('');
    setSelectedSupplierId('');
    setQuantity('1');
    setUnitCost('');
    setTaxPercentage('0');
    setProcessingFee('0');
    setNotes('');
    setTotalPaidInput('');
    setEditingPurchase(null);
  };

  const handleEditPurchase = (purchase: PurchaseOrder) => {
    setEditingPurchase(purchase);
    setSelectedProductId(purchase.productId);
    setSelectedSupplierId(purchase.supplierId);
    setQuantity(purchase.quantity.toString());
    setUnitCost(purchase.unitCost.toString());
    setTaxPercentage(purchase.taxPercentage.toString());
    setProcessingFee(purchase.processingFee.toString());
    setNotes(purchase.notes || '');
    setTotalPaidInput(purchase.totalCost.toString());
    setIsDialogOpen(true);
  };

  const calculateTotalPreview = () => {
    const q = parseInt(quantity) || 0;
    const cost = parseFloat(unitCost) || 0;
    const taxRate = parseFloat(taxPercentage || '0') || 0;
    const fee = parseFloat(processingFee || '0') || 0;
    
    const subtotal = q * cost;
    const taxAmount = subtotal * (taxRate / 100);
    return subtotal + taxAmount + fee;
  };

  const filteredPurchases = purchases?.filter(p => 
    p.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.supplierName.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'received': return <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200">Received</Badge>;
      case 'cancelled': return <Badge variant="secondary" className="bg-gray-100 text-gray-700">Cancelled</Badge>;
      default: return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200 animate-pulse">Pending</Badge>;
    }
  };

  const handleSmartAnalysis = async () => {
    if (!products || products.length === 0) {
      toast.error('No inventory data to analyze');
      return;
    }
    
    const lowStock = products.filter(p => (p.quantity || 0) <= (p.lowStockThreshold || 5));
    if (lowStock.length === 0) {
      toast.success('Inventory looks healthy! No immediate replenishment needed.');
      return;
    }

    setIsAnalyzing(true);
    try {
      const plan = await generateSmartReplenishmentPlan(
        lowStock.map(p => ({
          name: p.name,
          quantity: p.quantity || 0,
          buyPrice: p.buyPrice || 0,
          price: p.price || 0,
          category: p.category || 'general'
        })),
        suppliers?.map(s => ({
          name: s.name,
          category: s.category || 'other',
          rating: s.rating || 3
        })) || []
      );
      setSmartPlan(plan);
      toast.success('Smart replenishment plan generated!');
    } catch (error) {
      toast.error('AI analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-indigo-600" />
            Purchases & Procurement
          </h2>
          <p className="text-sm text-muted-foreground">Order products from suppliers and restock your inventory</p>
        </div>

        <div className="flex gap-2">
          <Button 
            variant="outline" 
            className="border-indigo-200 text-indigo-700 hover:bg-indigo-50"
            onClick={handleSmartAnalysis}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
            Smart Analysis
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md">
                <Plus className="h-4 w-4 mr-2" />
                New Purchase
              </Button>
            </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{editingPurchase ? 'Edit Purchase Order' : 'Create Purchase Order'}</DialogTitle>
              <DialogDescription>
                {editingPurchase ? 'Update the details of this purchase order.' : 'Select product and supplier to record a new purchase.'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Select Product *</Label>
                <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select product to buy" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new" className="text-indigo-600 font-bold">+ Add New Product</SelectItem>
                    {products?.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.name} (Current: {p.quantity})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedProductId === 'new' && (
                <div className="space-y-2 p-3 bg-indigo-50 rounded-xl border border-indigo-100 animate-in fade-in slide-in-from-top-2">
                  <Label className="text-indigo-700">New Product Name *</Label>
                  <Input 
                    value={newProductName} 
                    onChange={(e) => setNewProductName(e.target.value)} 
                    placeholder="Enter item name to create"
                    className="bg-white"
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label>Select Supplier *</Label>
                <Select value={selectedSupplierId} onValueChange={setSelectedSupplierId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select supplier" />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers?.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.name} ({s.category})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Quantity *</Label>
                  <Input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Cost per Unit ($) *</Label>
                  <Input type="number" step="0.01" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} placeholder="0.00" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Tax (%)</Label>
                  <Input type="number" step="0.1" value={taxPercentage} onChange={(e) => setTaxPercentage(e.target.value)} placeholder="0" />
                </div>
                <div className="space-y-2">
                  <Label>Processing Fee ($)</Label>
                  <Input type="number" step="0.01" value={processingFee} onChange={(e) => setProcessingFee(e.target.value)} placeholder="0.00" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Notes</Label>
                <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tracking number, reference, etc." />
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-dashed" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase">
                  <span className="bg-white px-2 text-muted-foreground font-bold tracking-widest">OR USE REVERSE CALCULATOR</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-indigo-600 font-bold flex items-center gap-2">
                  <DollarSign className="h-3 w-3" />
                  Total Paid (Auto-calculate Unit Cost)
                </Label>
                <Input 
                  type="number" 
                  step="0.01" 
                  value={totalPaidInput} 
                  onChange={(e) => handleTotalPaidChange(e.target.value)} 
                  placeholder="Enter final bill amount"
                  className="border-indigo-200 focus:ring-indigo-500 bg-indigo-50/30"
                />
                <p className="text-[10px] text-muted-foreground italic">Enter the final amount from your invoice to automatically set the per-unit cost.</p>
              </div>

              <div className="mt-4 p-4 rounded-xl bg-indigo-50 border border-indigo-100 dark:bg-indigo-900/20 dark:border-indigo-900/30">
                <div className="flex justify-between items-center text-sm mb-1">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="font-medium">${((parseInt(quantity) || 0) * (parseFloat(unitCost) || 0)).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-sm mb-1">
                  <span className="text-muted-foreground">Tax ({taxPercentage || '0'}%):</span>
                  <span className="font-medium">${(((parseInt(quantity) || 0) * (parseFloat(unitCost) || 0)) * (parseFloat(taxPercentage || '0') / 100)).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-sm mb-2 border-b border-indigo-100 dark:border-indigo-900/30 pb-2">
                  <span className="text-muted-foreground">Fees:</span>
                  <span className="font-medium">${(parseFloat(processingFee || '0') || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-lg font-bold text-indigo-900 dark:text-indigo-100">
                  <span>Total Amount:</span>
                  <span>${calculateTotalPreview().toFixed(2)}</span>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setIsDialogOpen(false); resetForm(); }}>Cancel</Button>
              <Button onClick={handleSubmitPurchase} disabled={isSaving}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : (editingPurchase ? 'Update Purchase' : 'Create Purchase')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>

      {smartPlan && (
        <Card className="border-indigo-200 bg-indigo-50/30 overflow-hidden animate-in fade-in slide-in-from-top-4 duration-500">
           <CardHeader className="bg-indigo-600 text-white py-3">
             <div className="flex items-center justify-between">
               <div className="flex items-center gap-2">
                 <Bot className="h-5 w-5" />
                 <CardTitle className="text-base font-bold">AI Replenishment Strategy</CardTitle>
               </div>
               <Button variant="ghost" size="sm" className="h-7 text-white hover:bg-white/20" onClick={() => setSmartPlan(null)}>
                 Hide Plan
               </Button>
             </div>
           </CardHeader>
           <CardContent className="p-6">
              <div className="prose prose-indigo prose-sm max-w-none dark:prose-invert">
                <ReactMarkdown>{smartPlan}</ReactMarkdown>
              </div>
              <div className="mt-6 flex items-center gap-4 p-4 bg-white rounded-2xl border border-indigo-100 shadow-sm">
                 <div className="p-3 bg-yellow-100 rounded-xl">
                   <TrendingUp className="h-6 w-6 text-yellow-700" />
                 </div>
                 <div>
                   <p className="text-sm font-bold text-gray-900">Profit Maximization Mode</p>
                   <p className="text-[10px] text-muted-foreground">The AI is currently prioritizing items with the highest margin and lowest stock levels.</p>
                 </div>
              </div>
           </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-indigo-50 border-indigo-100">
          <CardHeader className="py-4">
            <CardTitle className="text-sm font-medium text-indigo-800">Total Spent</CardTitle>
          </CardHeader>
          <CardContent>
             <div className="text-2xl font-bold text-indigo-900">
               ${purchases?.filter(p => p.status === 'received').reduce((acc, p) => acc + (p.totalCost || 0), 0).toFixed(2)}
             </div>
             <p className="text-xs text-indigo-600 mt-1">From all received purchases</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-100">
          <CardHeader className="py-4">
            <CardTitle className="text-sm font-medium text-blue-800">Pending Orders</CardTitle>
          </CardHeader>
          <CardContent>
             <div className="text-2xl font-bold text-blue-900">
               {purchases?.filter(p => p.status === 'pending').length || 0}
             </div>
             <p className="text-xs text-blue-600 mt-1">Awaiting delivery</p>
          </CardContent>
        </Card>
        <Card className="bg-green-50 border-green-100">
          <CardHeader className="py-4">
            <CardTitle className="text-sm font-medium text-green-800">Items Received</CardTitle>
          </CardHeader>
          <CardContent>
             <div className="text-2xl font-bold text-green-900">
               {purchases?.filter(p => p.status === 'received').reduce((acc, p) => acc + (p.quantity || 0), 0) || 0}
             </div>
             <p className="text-xs text-green-600 mt-1">Added to inventory</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="relative w-full sm:max-w-md">
            <Input 
              placeholder="Search by product or supplier..." 
              className="pl-10 sm:pl-10" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground z-10" />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {purchasesLoading ? (
            <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin text-indigo-500" /></div>
          ) : filteredPurchases.length === 0 ? (
            <div className="text-center py-20">
              <ClipboardList className="h-16 w-16 text-gray-200 mx-auto mb-4" />
              <h3 className="text-lg font-semibold">No purchase history</h3>
              <p className="text-muted-foreground max-w-xs mx-auto">Create a new purchase order when you buy stock from suppliers.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-900/40 text-[11px] uppercase tracking-wider font-bold text-muted-foreground border-b border-gray-100 dark:border-gray-800">
                    <th className="px-6 py-4">Item & Supplier</th>
                    <th className="px-6 py-4">Order Details</th>
                    <th className="px-6 py-4">Total Cost</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40">
                  {filteredPurchases.map((purchase) => (
                    <tr key={purchase.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-900/20 transition-colors">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-bold text-sm text-indigo-900 dark:text-indigo-100">{purchase.productName}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            from {purchase.supplierName}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-sm font-medium">Qty: {purchase.quantity}</span>
                          <span className="text-[10px] text-muted-foreground">Unit Cost: ${purchase.unitCost.toFixed(2)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-mono font-bold text-sm">${purchase.totalCost.toFixed(2)}</span>
                          {(purchase.taxAmount > 0 || purchase.processingFee > 0) && (
                            <span className="text-[9px] text-muted-foreground leading-tight">
                              Sub: ${(purchase.quantity * purchase.unitCost).toFixed(2)} 
                              {purchase.taxAmount > 0 && ` + Tax: $${purchase.taxAmount.toFixed(2)}`}
                              {purchase.processingFee > 0 && ` + Fee: $${purchase.processingFee.toFixed(2)}`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(purchase.status)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {purchase.status === 'pending' ? (
                          <div className="flex justify-end gap-2 text-xs">
                             <Button 
                              size="sm" 
                              className="h-8 bg-green-600 hover:bg-green-700 text-white gap-1.5"
                              onClick={() => handleUpdateStatus(purchase, 'received')}
                            >
                              <PackageCheck className="h-3.5 w-3.5" />
                              Mark Received
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-8 gap-1.5"
                              onClick={() => handleEditPurchase(purchase)}
                            >
                              <Edit className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              className="h-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                              onClick={() => handleUpdateStatus(purchase, 'cancelled')}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-muted-foreground flex items-center justify-end gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(purchase.status === 'received' ? purchase.receivedAt! : purchase.date).toLocaleDateString()}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
