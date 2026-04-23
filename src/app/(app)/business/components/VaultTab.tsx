'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  Upload, 
  Trash2, 
  Download, 
  Search, 
  Plus, 
  Receipt, 
  ShieldCheck, 
  Calendar,
  DollarSign,
  Loader2,
  FileDown,
  Archive,
  Eye
} from 'lucide-react';
import { toast } from 'sonner';
import { uploadImage } from '@/lib/utils/imageUpload'; // Reusing this for general files if possible or specialized
import roleService from '@/services/roleService';

type DocumentCategory = 'supplier_invoice' | 'tax_document' | 'receipt' | 'business_expense' | 'other';

interface BusinessDocument {
  id: string;
  name: string;
  category: DocumentCategory;
  date: string;
  amount?: number;
  fileUrl: string;
  fileType: string;
  notes?: string;
  createdAt: string;
}

export default function VaultTab() {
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

  const { data: documents, loading } = useCollection(
    ownerId ? `users/${ownerId}/vault` : null,
    { limitCount: 100 }
  );

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');

  // Form State
  const [docName, setDocName] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('supplier_invoice');
  const [docDate, setDocDate] = useState(new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [fileUrl, setFileUrl] = useState('');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploading(true);
    try {
      // Reusing unified upload utility
      const result = await uploadImage(file, {
        path: `vault/${ownerId || user.uid}/`,
        optimization: {
          maxWidth: 2000,
          quality: 0.8,
        }
      });

      if (result.success && result.url) {
        setFileUrl(result.url);
        if (!docName) setDocName(file.name.split('.')[0]);
        toast.success('File uploaded successfully!');
      } else {
        toast.error('Upload failed: ' + result.error);
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveDocument = async () => {
    if (!ownerId || !docName || !fileUrl) {
      toast.error('Please provide a name and upload a file');
      return;
    }

    try {
      await addDoc(collection(db, `users/${ownerId}/vault`), {
        name: docName,
        category,
        date: docDate,
        amount: amount ? parseFloat(amount) : null,
        notes: notes || null,
        fileUrl,
        createdAt: new Date().toISOString(),
        createdBy: user?.uid
      });

      toast.success('Document saved to vault');
      setIsUploadOpen(false);
      resetForm();
    } catch (error) {
      toast.error('Failed to save document');
    }
  };

  const handleDelete = async (id: string) => {
    if (!ownerId || !confirm('Are you sure you want to remove this document?')) return;
    try {
      await deleteDoc(doc(db, `users/${ownerId}/vault`, id));
      toast.success('Document removed');
    } catch (error) {
      toast.error('Delete failed');
    }
  };

  const resetForm = () => {
    setDocName('');
    setCategory('supplier_invoice');
    setDocDate(new Date().toISOString().split('T')[0]);
    setAmount('');
    setNotes('');
    setFileUrl('');
  };

  const filteredDocs = documents?.filter(d => {
    const matchesSearch = d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         d.notes?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === 'all' || d.category === filterCategory;
    return matchesSearch && matchesCategory;
  }) || [];

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case 'supplier_invoice': return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Supplier Invoice</Badge>;
      case 'tax_document': return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">Tax Doc</Badge>;
      case 'receipt': return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Receipt</Badge>;
      case 'business_expense': return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">Expense</Badge>;
      default: return <Badge variant="outline">Other</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Archive className="h-5 w-5 text-indigo-600" />
            Business Vault
          </h2>
          <p className="text-sm text-muted-foreground">Secure storage for invoices, tax documents, and receipts</p>
        </div>

        <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
          <DialogTrigger asChild>
            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white">
              <Plus className="h-4 w-4 mr-2" />
              Add Document
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Upload to Vault</DialogTitle>
              <DialogDescription>Store your important business documents securely.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>File Selection</Label>
                <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg bg-gray-50 dark:bg-gray-900/40 border-gray-200 dark:border-gray-800">
                  {fileUrl ? (
                    <div className="text-center">
                      <FileText className="h-10 w-10 text-green-500 mx-auto mb-2" />
                      <p className="text-sm font-medium">File Ready</p>
                      <Button variant="ghost" size="sm" onClick={() => setFileUrl('')} className="mt-2 text-red-500">Change File</Button>
                    </div>
                  ) : (
                    <div className="text-center">
                      {uploading ? (
                        <Loader2 className="h-10 w-10 animate-spin text-indigo-500 mx-auto mb-2" />
                      ) : (
                        <Upload className="h-10 w-10 text-gray-400 mx-auto mb-2" />
                      )}
                      <p className="text-sm text-gray-600">Click to upload invoice or document</p>
                      <Input 
                        type="file" 
                        className="hidden" 
                        id="vault-upload" 
                        onChange={handleFileUpload} 
                        disabled={uploading}
                      />
                      <Button variant="outline" size="sm" className="mt-4" asChild>
                        <label htmlFor="vault-upload" className="cursor-pointer">Browse Files</label>
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Document Name</Label>
                  <Input value={docName} onChange={(e) => setDocName(e.target.value)} placeholder="e.g. Alibaba Invoice #123" />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={(val: any) => setCategory(val)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="supplier_invoice">Supplier Invoice</SelectItem>
                      <SelectItem value="tax_document">Tax Document</SelectItem>
                      <SelectItem value="receipt">Receipt</SelectItem>
                      <SelectItem value="business_expense">Business Expense</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input type="date" value={docDate} onChange={(e) => setDocDate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Amount (Optional)</Label>
                  <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Internal Notes</Label>
                <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add any details about this document..." />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsUploadOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveDocument} disabled={uploading || !fileUrl}>Save to Vault</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row gap-4 justify-between">
            <div className="relative flex-1">
            <Input 
              placeholder="Search documents..." 
              className="pl-10 sm:pl-10" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground z-10" />
            </div>
            <div className="flex gap-2">
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="supplier_invoice">Supplier Invoices</SelectItem>
                  <SelectItem value="tax_document">Tax Documents</SelectItem>
                  <SelectItem value="receipt">Receipts</SelectItem>
                  <SelectItem value="business_expense">Expenses</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-indigo-500" /></div>
          ) : filteredDocs.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed rounded-lg bg-gray-50 dark:bg-gray-900/20">
              <Archive className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">No documents found</h3>
              <p className="text-sm text-gray-500">Start building your business repository by adding your first document.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDocs.map((doc) => (
                <Card key={doc.id} className="overflow-hidden border-gray-200 dark:border-gray-800 hover:shadow-md transition-all group">
                  <div className="h-2 bg-indigo-500 opacity-50"></div>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg">
                          <FileText className="h-5 w-5 text-indigo-600" />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm line-clamp-1">{doc.name}</h4>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {doc.date}
                          </div>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleDelete(doc.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-2 mb-3">
                      {getCategoryBadge(doc.category)}
                      {doc.amount && (
                        <Badge variant="outline" className="bg-gray-50 font-mono">
                          ${doc.amount.toFixed(2)}
                        </Badge>
                      )}
                    </div>

                    {doc.notes && (
                      <p className="text-xs text-muted-foreground bg-gray-50 dark:bg-gray-900/40 p-2 rounded mb-4 italic line-clamp-2">
                        "{doc.notes}"
                      </p>
                    )}

                    <div className="flex gap-2">
                      <Button className="flex-1 text-xs h-8 bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200" variant="outline" asChild>
                        <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer">
                          <Eye className="h-3.5 w-3.5 mr-1.5" />
                          View File
                        </a>
                      </Button>
                      <Button className="text-xs h-8" variant="ghost" size="icon" asChild title="Download">
                        <a href={doc.fileUrl} download>
                          <FileDown className="h-4 w-4" />
                        </a>
                      </Button>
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

