'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  MessageSquare, 
  Globe, 
  Mail, 
  Phone, 
  Star, 
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  ExternalLink,
  Store,
  Truck,
  Building2,
  Loader2,
  Share2,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';
import roleService from '@/services/roleService';

type SupplierCategory = 'manufacturer' | 'wholesaler' | 'dropshipper' | 'agent' | 'other';

interface Supplier {
  id: string;
  name: string;
  category: SupplierCategory;
  website?: string;
  whatsapp?: string;
  email?: string;
  rating: number;
  notes?: string;
  totalOrders?: number;
  totalSpent?: number;
  lastOrderDate?: string;
  createdAt: string;
}

export default function SuppliersTab() {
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

  const { data: suppliers, loading } = useCollection(
    ownerId ? `users/${ownerId}/suppliers` : null,
    { limitCount: 50 }
  );

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState<SupplierCategory>('wholesaler');
  const [website, setWebsite] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [rating, setRating] = useState('5');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!ownerId || !name) {
      toast.error('Supplier name is required');
      return;
    }

    setIsSaving(true);
    try {
      const supplierData = {
        name,
        category,
        website: website || null,
        whatsapp: whatsapp || null,
        email: email || null,
        rating: parseInt(rating),
        notes: notes || null,
        updatedAt: new Date().toISOString()
      };

      if (editingSupplier) {
        await updateDoc(doc(db, `users/${ownerId}/suppliers`, editingSupplier.id), supplierData);
        toast.success('Supplier updated');
      } else {
        await addDoc(collection(db, `users/${ownerId}/suppliers`), {
          ...supplierData,
          createdAt: new Date().toISOString()
        });
        toast.success('Supplier added');
      }

      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error('Failed to save supplier');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!ownerId || !confirm('Are you sure?')) return;
    try {
      await deleteDoc(doc(db, `users/${ownerId}/suppliers`, id));
      toast.success('Supplier removed');
    } catch (error) {
      toast.error('Delete failed');
    }
  };

  const resetForm = () => {
    setName('');
    setCategory('wholesaler');
    setWebsite('');
    setWhatsapp('');
    setEmail('');
    setRating('5');
    setNotes('');
    setEditingSupplier(null);
  };

  const openEdit = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setName(supplier.name);
    setCategory(supplier.category);
    setWebsite(supplier.website || '');
    setWhatsapp(supplier.whatsapp || '');
    setEmail(supplier.email || '');
    setRating(supplier.rating.toString());
    setNotes(supplier.notes || '');
    setIsDialogOpen(true);
  };

  const filteredSuppliers = suppliers?.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.notes?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'manufacturer': return <Building2 className="h-4 w-4" />;
      case 'wholesaler': return <Store className="h-4 w-4" />;
      case 'dropshipper': return <Truck className="h-4 w-4" />;
      default: return <Users className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            Supplier Directory
            <Badge variant="outline" className="text-[9px] bg-green-50 text-green-600 border-green-200 animate-pulse">
              LIVE SYNC
            </Badge>
          </h2>
          <p className="text-sm text-muted-foreground">Manage your sourcing partners and manufacturers</p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-md">
              <Plus className="h-4 w-4 mr-2" />
              Add Supplier
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{editingSupplier ? 'Edit Supplier' : 'Add New Supplier'}</DialogTitle>
              <DialogDescription>Save contact details for your business partners.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Company Name *</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Shenzhen Tech Co." />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={(val: any) => setCategory(val)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manufacturer">Manufacturer</SelectItem>
                      <SelectItem value="wholesaler">Wholesaler</SelectItem>
                      <SelectItem value="dropshipper">Drop-shipper</SelectItem>
                      <SelectItem value="agent">Sourcing Agent</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Website</Label>
                  <div className="relative">
                    <Input className="pl-10 sm:pl-10" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." />
                    <Globe className="absolute left-3 top-3 h-4 w-4 text-muted-foreground z-10" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>WhatsApp / Phone</Label>
                  <div className="relative">
                    <Input className="pl-10 sm:pl-10" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+86..." />
                    <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground z-10" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <div className="relative">
                    <Input className="pl-10 sm:pl-10" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="contact@..." />
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground z-10" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Reliability Rating (1-5)</Label>
                  <Select value={rating} onValueChange={setRating}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">⭐⭐⭐⭐⭐ Excellent</SelectItem>
                      <SelectItem value="4">⭐⭐⭐⭐ Good</SelectItem>
                      <SelectItem value="3">⭐⭐⭐ Reliable</SelectItem>
                      <SelectItem value="2">⭐⭐ Fair</SelectItem>
                      <SelectItem value="1">⭐ Poor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Notes / Terms</Label>
                <Textarea 
                  value={notes} 
                  onChange={(e) => setNotes(e.target.value)} 
                  placeholder="Lead times, MOQ, payment terms..." 
                  className="min-h-[100px]"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : (editingSupplier ? 'Update' : 'Save')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-0 shadow-lg bg-white/50 backdrop-blur-sm">
        <CardHeader className="pb-3 border-b border-gray-100 dark:border-gray-800">
          <div className="relative w-full sm:max-w-md">
            <Input 
              placeholder="Search suppliers by name or notes..." 
              className="pl-10 sm:pl-10 bg-white dark:bg-gray-900" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground z-10" />
          </div>
        </CardHeader>
        <CardContent className="p-0 sm:p-6">
          {loading ? (
            <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin text-blue-500" /></div>
          ) : filteredSuppliers.length === 0 ? (
            <div className="text-center py-20">
              <Store className="h-16 w-16 text-gray-200 mx-auto mb-4" />
              <h3 className="text-lg font-semibold">No suppliers listed</h3>
              <p className="text-muted-foreground max-w-xs mx-auto">Keep your supply chain organized by adding your sourcing partners.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 sm:p-0">
              {filteredSuppliers.map((supplier) => (
                <Card key={supplier.id} className="group hover:ring-2 hover:ring-blue-500/20 transition-all border-gray-100 dark:border-gray-800 shadow-sm">
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600">
                          {getCategoryIcon(supplier.category)}
                        </div>
                        <div>
                          <h4 className="font-bold text-lg">{supplier.name}</h4>
                          <span className="text-[10px] uppercase font-bold text-blue-600 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded tracking-wider">
                            {supplier.category}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-blue-600" onClick={() => openEdit(supplier)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-red-500" onClick={() => handleDelete(supplier.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mb-4">
                      <div className="bg-gray-50 dark:bg-gray-900/40 p-2 rounded-lg text-center">
                        <p className="text-[9px] text-muted-foreground uppercase font-black">Spent</p>
                        <p className="text-xs font-bold mt-1 text-indigo-600">${(supplier.totalSpent || 0).toLocaleString()}</p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-900/40 p-2 rounded-lg text-center">
                        <p className="text-[9px] text-muted-foreground uppercase font-black">Orders</p>
                        <p className="text-xs font-bold mt-1 text-blue-600">{supplier.totalOrders || 0}</p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-900/40 p-2 rounded-lg text-center">
                        <p className="text-[9px] text-muted-foreground uppercase font-black">Rating</p>
                        <div className="flex justify-center mt-1">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className={`h-2.5 w-2.5 ${i < supplier.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                          ))}
                        </div>
                      </div>
                    </div>

                    {supplier.lastOrderDate && (
                      <div className="flex items-center gap-2 mb-4 text-[10px] text-muted-foreground bg-blue-50/50 dark:bg-blue-900/20 p-2 rounded-lg border border-blue-100/50">
                        <Clock className="h-3 w-3 text-blue-500" />
                        <span>Last order: {new Date(supplier.lastOrderDate).toLocaleDateString()}</span>
                      </div>
                    )}

                    {supplier.notes && (
                      <p className="text-xs text-muted-foreground mb-4 line-clamp-2 italic px-2 border-l-2 border-blue-200">
                        "{supplier.notes}"
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                       {supplier.whatsapp && (
                        <Button size="sm" variant="outline" className="flex-1 text-[11px] h-9 gap-2 border-green-200 text-green-700 hover:bg-green-50" asChild>
                          <a href={`https://wa.me/${supplier.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">
                            <MessageSquare className="h-3.5 w-3.5" />
                            WhatsApp
                          </a>
                        </Button>
                      )}
                      {supplier.website && (
                        <Button size="sm" variant="outline" className="flex-1 text-[11px] h-9 gap-2" asChild>
                          <a href={supplier.website} target="_blank" rel="noopener noreferrer">
                            <Globe className="h-3.5 w-3.5" />
                            Website
                          </a>
                        </Button>
                      )}
                      {supplier.email && (
                        <Button size="sm" variant="ghost" className="h-9 w-9 p-0" asChild>
                          <a href={`mailto:${supplier.email}`}>
                            <Mail className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
