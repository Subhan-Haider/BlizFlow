'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import documentScannerService, { ScannedDocument } from '@/services/documentScannerService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
    Scan,
    Upload,
    FileText,
    Loader2,
    Eye,
    Download,
    Copy,
    Trash2
} from 'lucide-react';
import { FeatureLock } from '@/components/FeatureLock';

export default function DocumentScannerTab() {
    return (
        <FeatureLock feature="document_scanner" featureName="Document Scanner" requiredPlan="standard">
            <DocumentScannerContent />
        </FeatureLock>
    );
}

function DocumentScannerContent() {
    const { user } = useUser();
    const [documents, setDocuments] = useState<ScannedDocument[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [showUploadDialog, setShowUploadDialog] = useState(false);
    const [selectedDocument, setSelectedDocument] = useState<ScannedDocument | null>(null);
    const [showViewDialog, setShowViewDialog] = useState(false);

    const [uploadForm, setUploadForm] = useState({
        name: '',
        type: 'document' as ScannedDocument['type'],
        category: '',
        tags: '',
        notes: '',
    });

    useEffect(() => {
        if (user) {
            loadDocuments();
        }
    }, [user]);

    const loadDocuments = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const docs = await documentScannerService.getDocuments(user.uid, {
                search: searchQuery || undefined,
            });
            setDocuments(docs);
        } catch (error) {
            console.error('Error loading documents:', error);
            toast.error('Failed to load documents');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user) {
            loadDocuments();
        }
    }, [searchQuery, user]);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setSelectedFile(file);
            if (!uploadForm.name) {
                setUploadForm(prev => ({ ...prev, name: file.name }));
            }
        }
    };

    const handleUpload = async () => {
        if (!user || !selectedFile) {
            toast.error('Please select a file');
            return;
        }

        setUploading(true);
        try {
            const result = await documentScannerService.scanDocument(user.uid, selectedFile, {
                name: uploadForm.name || selectedFile.name,
                type: uploadForm.type,
                category: uploadForm.category || undefined,
                tags: uploadForm.tags ? uploadForm.tags.split(',').map(t => t.trim()) : undefined,
                notes: uploadForm.notes || undefined,
            });

            if (result.success && result.document) {
                toast.success('Document scanned successfully!');
                setShowUploadDialog(false);
                setSelectedFile(null);
                setUploadForm({
                    name: '',
                    type: 'document',
                    category: '',
                    tags: '',
                    notes: '',
                });
                loadDocuments();
            } else {
                throw new Error(result.error || 'Failed to scan document');
            }
        } catch (error: any) {
            console.error('Error uploading document:', error);
            toast.error(error.message || 'Failed to scan document');
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (documentId: string) => {
        if (!user) return;
        if (!confirm('Are you sure you want to delete this document?')) return;

        try {
            const result = await documentScannerService.deleteDocument(user.uid, documentId);
            if (result.success) {
                toast.success('Document deleted successfully');
                loadDocuments();
            } else {
                throw new Error(result.error || 'Failed to delete document');
            }
        } catch (error: any) {
            console.error('Error deleting document:', error);
            toast.error(error.message || 'Failed to delete document');
        }
    };

    const filteredDocuments = documents.filter(doc =>
        !searchQuery ||
        doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.ocrText?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Search & Action Bar */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-xl shadow-sm border">

                <div className="relative flex-1 w-full md:max-w-md">
                    <Input
                        placeholder="Search scanned files by name, tags, or content..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="h-11 bg-gray-50 border-gray-200 focus:bg-white transition-all"
                    />
                </div>

                <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
                    <DialogTrigger asChild>
                        <Button className="h-11 px-6 bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20 transition-all w-full md:w-auto">
                            <Scan className="h-4 w-4 mr-2" />
                            Scan New Document
                        </Button>
                    </DialogTrigger>

                    <DialogContent className="max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>Scan Document</DialogTitle>
                            <DialogDescription>
                                Upload a document to extract text and analyze content. Supports PDF, JPG, PNG.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-5 py-4">
                            <div className="space-y-2">
                                <Label>File Upload</Label>
                                <div className="border-2 border-dashed border-gray-200 rounded-lg p-8 text-center hover:bg-gray-50 transition-colors relative">
                                    <Input
                                        type="file"
                                        accept="image/*,application/pdf"
                                        onChange={handleFileSelect}
                                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                    />
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="p-3 bg-blue-50 rounded-full text-blue-600">
                                            <Upload className="h-6 w-6" />
                                        </div>
                                        <div>
                                            <span className="text-base font-medium text-gray-700 block">
                                                {selectedFile ? selectedFile.name : 'Click or drop file to upload'}
                                            </span>
                                            <span className="text-xs text-gray-400 mt-1 block">
                                                Max file size: 10MB
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Document Name</Label>
                                    <Input
                                        value={uploadForm.name}
                                        onChange={(e) => setUploadForm(prev => ({ ...prev, name: e.target.value }))}
                                        placeholder="e.g. Scanned Contract"
                                        className="h-10"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Category</Label>
                                    <Input
                                        value={uploadForm.category}
                                        onChange={(e) => setUploadForm(prev => ({ ...prev, category: e.target.value }))}
                                        placeholder="e.g. Legal"
                                        className="h-10"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Type</Label>
                                    <Select
                                        value={uploadForm.type}
                                        onValueChange={(value) => setUploadForm(prev => ({ ...prev, type: value as ScannedDocument['type'] }))}
                                    >
                                        <SelectTrigger className="h-10">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="document">Document</SelectItem>
                                            <SelectItem value="receipt">Receipt</SelectItem>
                                            <SelectItem value="invoice">Invoice</SelectItem>
                                            <SelectItem value="contract">Contract</SelectItem>
                                            <SelectItem value="other">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Tags</Label>
                                    <Input
                                        value={uploadForm.tags}
                                        onChange={(e) => setUploadForm(prev => ({ ...prev, tags: e.target.value }))}
                                        placeholder="Comma separated"
                                        className="h-10"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>Notes</Label>
                                <Textarea
                                    value={uploadForm.notes}
                                    onChange={(e) => setUploadForm(prev => ({ ...prev, notes: e.target.value }))}
                                    placeholder="Optional notes..."
                                    rows={2}
                                    className="resize-none"
                                />
                            </div>

                            <div className="pt-2 flex justify-end gap-3">
                                <Button variant="outline" onClick={() => setShowUploadDialog(false)} className="h-10">
                                    Cancel
                                </Button>
                                <Button onClick={handleUpload} disabled={uploading || !selectedFile} className="h-10 bg-blue-600 hover:bg-blue-700">
                                    {uploading ? (
                                        <>
                                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                            Processing...
                                        </>
                                    ) : (
                                        <>
                                            <Scan className="h-4 w-4 mr-2" />
                                            Start Scan
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            {loading ? (
                <div className="flex justify-center items-center h-48">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredDocuments.map((doc) => (
                        <Card key={doc.id} className="hover:shadow-md transition-shadow">
                            <CardContent className="p-6">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="p-2 bg-blue-100 rounded-lg">
                                        <FileText className="h-6 w-6 text-blue-600" />
                                    </div>
                                    {doc.category && <Badge variant="secondary">{doc.category}</Badge>}
                                </div>
                                <h3 className="font-semibold text-lg mb-2">{doc.name}</h3>
                                <p className="text-sm text-gray-500 mb-4 line-clamp-2">
                                    {doc.ocrText || 'No extracted text available'}
                                </p>
                                <div className="flex items-center justify-between text-sm text-gray-500">
                                    <span>{doc.scannedAt?.toDate ? new Date(doc.scannedAt.toDate()).toLocaleDateString() : 'N/A'}</span>
                                    <div className="flex gap-2">
                                        <Button variant="ghost" size="sm" onClick={() => {
                                            setSelectedDocument(doc);
                                            setShowViewDialog(true);
                                        }}>
                                            View
                                        </Button>
                                        <Button variant="ghost" size="sm" onClick={() => handleDelete(doc.id!)} className="text-red-500 hover:text-red-700 hover:bg-red-50">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                    {filteredDocuments.length === 0 && (
                        <div className="col-span-full text-center py-12 text-gray-500">
                            No documents found
                        </div>
                    )}
                </div>
            )}

            <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{selectedDocument?.name}</DialogTitle>
                        <DialogDescription>
                            Document Details
                        </DialogDescription>
                    </DialogHeader>
                    {selectedDocument && (
                        <div className="space-y-4">
                            {selectedDocument.fileUrl && (
                                <div>
                                    <Label>Document Preview</Label>
                                    {selectedDocument.fileUrl.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                                        <img
                                            src={selectedDocument.fileUrl}
                                            alt={selectedDocument.name}
                                            className="w-full rounded-lg border"
                                        />
                                    ) : (
                                        <iframe
                                            src={selectedDocument.fileUrl}
                                            className="w-full h-96 rounded-lg border"
                                            title={selectedDocument.name}
                                        />
                                    )}
                                </div>
                            )}
                            {selectedDocument.ocrText && (
                                <div>
                                    <Label>Extracted Text</Label>
                                    <Textarea
                                        value={selectedDocument.ocrText}
                                        readOnly
                                        rows={10}
                                        className="font-mono text-sm"
                                    />
                                </div>
                            )}
                            {selectedDocument.extractedData && (
                                <div>
                                    <Label>Extracted Data</Label>
                                    <pre className="bg-gray-50 p-4 rounded text-sm overflow-auto">
                                        {JSON.stringify(selectedDocument.extractedData, null, 2)}
                                    </pre>
                                </div>
                            )}
                            {selectedDocument.notes && (
                                <div>
                                    <Label>Notes</Label>
                                    <p className="text-sm text-gray-700">{selectedDocument.notes}</p>
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div >
    );
}
