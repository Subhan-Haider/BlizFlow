'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import receiptScannerService, { ScannedReceipt } from '@/services/receiptScannerService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Scan, Upload, Receipt, Trash2, Eye, DollarSign, Calendar, Building2, Loader2, Plus } from 'lucide-react';
import { FeatureLock } from '@/components/FeatureLock';
import { motion } from 'framer-motion';

export default function ReceiptScannerTab() {
    return (
        <FeatureLock feature="receipt_scanner" featureName="Receipt Scanner" requiredPlan="standard">
            <ReceiptScannerContent />
        </FeatureLock>
    );
}

function ReceiptScannerContent() {
    const { user } = useUser();
    const [receipts, setReceipts] = useState<ScannedReceipt[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [showUploadDialog, setShowUploadDialog] = useState(false);
    const [selectedReceipt, setSelectedReceipt] = useState<ScannedReceipt | null>(null);
    const [showViewDialog, setShowViewDialog] = useState(false);
    const [showExpenseDialog, setShowExpenseDialog] = useState(false);
    const [creatingExpense, setCreatingExpense] = useState(false);

    const [uploadForm, setUploadForm] = useState({
        category: 'Other',
        tags: '',
        notes: '',
    });

    const [expenseForm, setExpenseForm] = useState({
        description: '',
        amount: '',
        category: 'Other',
        date: new Date().toISOString().split('T')[0],
        vendor: '',
    });

    useEffect(() => {
        if (user) {
            loadReceipts();
        }
    }, [user]);

    const loadReceipts = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const recs = await receiptScannerService.getReceipts(user.uid, {
                search: searchQuery || undefined,
            });
            setReceipts(recs);
        } catch (error) {
            console.error('Error loading receipts:', error);
            toast.error('Failed to load receipts');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user) {
            loadReceipts();
        }
    }, [searchQuery, user]);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (!file.type.startsWith('image/')) {
                toast.error('Please select an image file');
                return;
            }
            setSelectedFile(file);
        }
    };

    const handleUpload = async () => {
        if (!user || !selectedFile) {
            toast.error('Please select a receipt image');
            return;
        }

        setUploading(true);
        try {
            const result = await receiptScannerService.scanReceipt(user.uid, selectedFile, {
                category: uploadForm.category,
                tags: uploadForm.tags ? uploadForm.tags.split(',').map(t => t.trim()) : undefined,
                notes: uploadForm.notes || undefined,
            });

            if (result.success && result.receipt) {
                toast.success('Receipt scanned successfully!');
                setShowUploadDialog(false);
                setSelectedFile(null);
                setUploadForm({
                    category: 'Other',
                    tags: '',
                    notes: '',
                });
                loadReceipts();
            } else {
                throw new Error(result.error || 'Failed to scan receipt');
            }
        } catch (error) {
            console.error('Error scanning receipt:', error);
            toast.error(error instanceof Error ? error.message : 'Failed to scan receipt');
        } finally {
            setUploading(false);
        }
    };

    const handleCreateExpense = async () => {
        if (!user || !selectedReceipt) return;

        setCreatingExpense(true);
        try {
            const result = await receiptScannerService.createExpenseFromReceipt(
                user.uid,
                selectedReceipt.id!,
                {
                    description: expenseForm.description,
                    amount: parseFloat(expenseForm.amount) || selectedReceipt.extractedData.total,
                    category: expenseForm.category,
                    date: expenseForm.date,
                    vendor: expenseForm.vendor || selectedReceipt.extractedData.vendor,
                }
            );

            if (result.success) {
                toast.success('Expense created successfully!');
                setShowExpenseDialog(false);
                setShowViewDialog(false);
                loadReceipts();
            } else {
                throw new Error(result.error || 'Failed to create expense');
            }
        } catch (error) {
            console.error('Error creating expense:', error);
            toast.error(error instanceof Error ? error.message : 'Failed to create expense');
        } finally {
            setCreatingExpense(false);
        }
    };

    const handleDelete = async (receiptId: string) => {
        if (!user) return;
        if (!confirm('Are you sure you want to delete this receipt?')) return;

        try {
            const result = await receiptScannerService.deleteReceipt(user.uid, receiptId);
            if (result.success) {
                toast.success('Receipt deleted successfully');
                loadReceipts();
            } else {
                throw new Error(result.error || 'Failed to delete receipt');
            }
        } catch (error) {
            console.error('Error deleting receipt:', error);
            toast.error(error instanceof Error ? error.message : 'Failed to delete receipt');
        }
    };

    const filteredReceipts = receipts.filter(receipt =>
        !searchQuery ||
        receipt.extractedData.vendor?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        receipt.category?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const totalAmount = receipts.reduce((sum, r) => sum + (r.extractedData.total || 0), 0);
    const categories = new Set(receipts.map(r => r.category)).size;

    const stats = [
        {
            title: "Total Receipts",
            value: receipts.length,
            icon: Receipt,
            color: "text-blue-600",
            bg: "from-blue-500/10 to-blue-600/20",
            iconBg: "bg-gradient-to-br from-blue-500 to-blue-600",
        },
        {
            title: "Total Expenses",
            value: `$${totalAmount.toFixed(2)}`,
            icon: DollarSign,
            color: "text-emerald-600",
            bg: "from-emerald-500/10 to-emerald-600/20",
            iconBg: "bg-gradient-to-br from-emerald-500 to-emerald-600",
        },
        {
            title: "Categories",
            value: categories,
            icon: Building2,
            color: "text-purple-600",
            bg: "from-purple-500/10 to-purple-600/20",
            iconBg: "bg-gradient-to-br from-purple-500 to-purple-600",
        },
    ];

    return (
        <div className="space-y-8">
            {/* Stats Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {stats.map((stat, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: i * 0.1 }}
                    >
                        <Card className="relative overflow-hidden border-none shadow-lg hover:shadow-xl transition-all duration-300 group">
                            <div className={`absolute inset-0 bg-gradient-to-br ${stat.bg} opacity-60`} />
                            <CardContent className="relative p-6 flex items-center justify-between">
                                <div className="z-10">
                                    <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
                                    <h3 className="text-3xl font-bold text-gray-900">{stat.value}</h3>
                                </div>
                                <div className={`p-4 rounded-2xl ${stat.iconBg} shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                                    <stat.icon className="h-6 w-6 text-white" />
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-xl shadow-sm border">

                <div className="relative flex-1 w-full md:max-w-md">
                    <Input
                        placeholder="Search receipts using vendor, category, or amount..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="h-11 bg-gray-50 border-gray-200 focus:bg-white transition-all"
                    />
                </div>
                <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
                    <DialogTrigger asChild>
                        <Button className="h-11 px-6 bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20 transition-all w-full md:w-auto">
                            <Scan className="h-4 w-4 mr-2" />
                            Scan New Receipt
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Scan Receipt</DialogTitle>
                            <DialogDescription>
                                Upload a receipt image to automatically extract details
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label>Receipt Image</Label>
                                <div className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center hover:bg-gray-50 transition-colors relative cursor-pointer">
                                    <Input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileSelect}
                                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                    />
                                    <div className="flex flex-col items-center gap-2">
                                        <Upload className="h-8 w-8 text-gray-400" />
                                        <span className="text-sm font-medium text-gray-600">
                                            {selectedFile ? selectedFile.name : 'Click to select or drag file here'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Category</Label>
                                <Select
                                    value={uploadForm.category}
                                    onValueChange={(value) => setUploadForm(prev => ({ ...prev, category: value }))}
                                >
                                    <SelectTrigger className="h-10">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Travel">Travel</SelectItem>
                                        <SelectItem value="Meals">Meals</SelectItem>
                                        <SelectItem value="Office Supplies">Office Supplies</SelectItem>
                                        <SelectItem value="Utilities">Utilities</SelectItem>
                                        <SelectItem value="Other">Other</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Tags & Notes</Label>
                                <div className="grid grid-cols-1 gap-3">
                                    <Input
                                        value={uploadForm.tags}
                                        onChange={(e) => setUploadForm(prev => ({ ...prev, tags: e.target.value }))}
                                        placeholder="Tags (comma separated)"
                                        className="h-10"
                                    />
                                    <Textarea
                                        value={uploadForm.notes}
                                        onChange={(e) => setUploadForm(prev => ({ ...prev, notes: e.target.value }))}
                                        placeholder="Add notes..."
                                        rows={2}
                                        className="resize-none"
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end gap-3 pt-2">
                                <Button variant="outline" onClick={() => setShowUploadDialog(false)} className="h-10">
                                    Cancel
                                </Button>
                                <Button onClick={handleUpload} disabled={uploading || !selectedFile} className="h-10 bg-blue-600 hover:bg-blue-700">
                                    {uploading ? (
                                        <>
                                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                            Scanning...
                                        </>
                                    ) : 'Scan Receipt'}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            {loading ? (
                <div className="flex justify-center items-center h-64">
                    <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
                </div>
            ) : filteredReceipts.length === 0 ? (
                <div className="text-center py-20 bg-gray-50/50 rounded-2xl border-2 border-dashed border-gray-200">
                    <div className="bg-white p-4 rounded-full w-fit mx-auto shadow-sm mb-4">
                        <Receipt className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">No receipts found</h3>
                    <p className="text-muted-foreground max-w-sm mx-auto mt-2">
                        Scan your receipts to track expenses automatically.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredReceipts.map((receipt, index) => (
                        <motion.div
                            key={receipt.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: index * 0.05 }}
                        >
                            <Card className="group hover:shadow-2xl transition-all duration-300 border-gray-200/60 overflow-hidden flex flex-col hover:scale-[1.02]">
                                <CardContent className="p-0 flex flex-col flex-1">
                                    <div className="p-5 flex items-start gap-4">
                                        <div className="p-3 bg-gradient-to-br from-indigo-500 to-indigo-600 text-white rounded-xl shadow-md group-hover:shadow-lg transition-shadow">
                                            <Building2 className="h-6 w-6" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-bold text-gray-900 truncate" title={receipt.extractedData.vendor}>
                                                {receipt.extractedData.vendor || 'Unknown Vendor'}
                                            </h3>
                                            <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                                                <Calendar className="h-3 w-3" />
                                                {receipt.extractedData.date || 'No Date'}
                                            </p>
                                        </div>
                                        <Badge variant="outline" className="bg-gradient-to-r from-gray-50 to-gray-100 font-medium border-gray-200">
                                            {receipt.category}
                                        </Badge>
                                    </div>

                                    <div className="px-5 pb-4">
                                        <div className="flex items-baseline gap-1 mb-2">
                                            <span className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                                                ${receipt.extractedData.total?.toFixed(2) || '0.00'}
                                            </span>
                                        </div>
                                        {receipt.expenseId ? (
                                            <p className="text-xs text-green-600 flex items-center gap-1 font-medium bg-gradient-to-r from-green-50 to-emerald-50 w-fit px-3 py-1 rounded-full border border-green-200">
                                                <DollarSign className="h-3 w-3" />
                                                Expense Created
                                            </p>
                                        ) : (
                                            <p className="text-xs text-amber-600 flex items-center gap-1 font-medium bg-gradient-to-r from-amber-50 to-yellow-50 w-fit px-3 py-1 rounded-full border border-amber-200">
                                                Not Expensed
                                            </p>
                                        )}
                                    </div>

                                    <div className="mt-auto px-5 py-3 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between opacity-90 group-hover:opacity-100 transition-opacity">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-gray-600 hover:text-blue-600 h-8 px-2"
                                            onClick={() => {
                                                setSelectedReceipt(receipt);
                                                setShowViewDialog(true);
                                            }}
                                        >
                                            <Eye className="h-3.5 w-3.5 mr-1.5" />
                                            Details
                                        </Button>

                                        <div className="flex items-center gap-1">
                                            {!receipt.expenseId && (
                                                <Button
                                                    size="sm"
                                                    className="h-8 bg-black hover:bg-gray-800 text-white text-xs px-3"
                                                    onClick={() => {
                                                        setSelectedReceipt(receipt);
                                                        setExpenseForm({
                                                            description: receipt.extractedData.vendor || '',
                                                            amount: receipt.extractedData.total?.toString() || '',
                                                            category: receipt.category || 'Other',
                                                            date: receipt.extractedData.date || new Date().toISOString().split('T')[0],
                                                            vendor: receipt.extractedData.vendor || '',
                                                        });
                                                        setShowExpenseDialog(true);
                                                    }}
                                                >
                                                    <Plus className="h-3 w-3 mr-1" />
                                                    Add Expense
                                                </Button>
                                            )}
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-gray-400 hover:text-red-600 hover:bg-red-50 h-8 w-8 p-0"
                                                onClick={() => handleDelete(receipt.id!)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}
                </div>
            )}

            <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Receipt Details</DialogTitle>
                    </DialogHeader>
                    {selectedReceipt && (
                        <div className="space-y-4">
                            {selectedReceipt.receiptUrl && (
                                <div>
                                    <Label>Receipt Image</Label>
                                    <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted/20">
                                        <img
                                            src={selectedReceipt.receiptUrl.startsWith('http') ? selectedReceipt.receiptUrl : `https://storage.lootops.me/uploads/${selectedReceipt.receiptUrl}`}
                                            alt="Receipt"
                                            className="h-full w-full object-contain"
                                            onError={(e) => {
                                                const target = e.target as HTMLImageElement;
                                                if (!target.src.includes('placeholder')) {
                                                    target.src = 'https://placehold.co/600x400?text=Receipt+Image+Unavailable';
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label>Vendor</Label>
                                    <p className="text-sm">{selectedReceipt.extractedData.vendor || 'N/A'}</p>
                                </div>
                                <div>
                                    <Label>Total</Label>
                                    <p className="text-sm">${selectedReceipt.extractedData.total?.toFixed(2) || '0.00'}</p>
                                </div>
                                <div>
                                    <Label>Date</Label>
                                    <p className="text-sm">{selectedReceipt.extractedData.date || 'N/A'}</p>
                                </div>
                                <div>
                                    <Label>Category</Label>
                                    <p className="text-sm">{selectedReceipt.category}</p>
                                </div>
                            </div>
                            {selectedReceipt.notes && (
                                <div>
                                    <Label>Notes</Label>
                                    <p className="text-sm text-gray-700">{selectedReceipt.notes}</p>
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <Dialog open={showExpenseDialog} onOpenChange={setShowExpenseDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Create Expense from Receipt</DialogTitle>
                        <DialogDescription>
                            Review and confirm expense details
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <Label>Description</Label>
                            <Input
                                value={expenseForm.description}
                                onChange={(e) => setExpenseForm(prev => ({ ...prev, description: e.target.value }))}
                                className="min-h-[44px]"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label>Amount</Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    value={expenseForm.amount}
                                    onChange={(e) => setExpenseForm(prev => ({ ...prev, amount: e.target.value }))}
                                    className="min-h-[44px]"
                                />
                            </div>
                            <div>
                                <Label>Date</Label>
                                <Input
                                    type="date"
                                    value={expenseForm.date}
                                    onChange={(e) => setExpenseForm(prev => ({ ...prev, date: e.target.value }))}
                                    className="min-h-[44px]"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label>Category</Label>
                                <Select
                                    value={expenseForm.category}
                                    onValueChange={(value) => setExpenseForm(prev => ({ ...prev, category: value }))}
                                >
                                    <SelectTrigger className="min-h-[44px]">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Travel">Travel</SelectItem>
                                        <SelectItem value="Meals">Meals</SelectItem>
                                        <SelectItem value="Office Supplies">Office Supplies</SelectItem>
                                        <SelectItem value="Utilities">Utilities</SelectItem>
                                        <SelectItem value="Other">Other</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Vendor</Label>
                                <Input
                                    value={expenseForm.vendor}
                                    onChange={(e) => setExpenseForm(prev => ({ ...prev, vendor: e.target.value }))}
                                    className="min-h-[44px]"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setShowExpenseDialog(false)}>
                                Cancel
                            </Button>
                            <Button onClick={handleCreateExpense} disabled={creatingExpense}>
                                {creatingExpense ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <Plus className="h-4 w-4 mr-2" />
                                        Create Expense
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
