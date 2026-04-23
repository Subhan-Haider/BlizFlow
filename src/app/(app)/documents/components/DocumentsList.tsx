'use client';

import { useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, deleteDoc, doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
    Plus, Trash2,
    Share2,
    Filter,
    FileIcon,
    Upload,
    Folder,
    Calendar,
    FileText,
    FolderOpen,
    Loader2,
    Eye
} from 'lucide-react';
import { toast } from 'sonner';
import dynamic from 'next/dynamic';
import { FeatureLock } from '@/components/FeatureLock';

const ShareDialog = dynamic(
    () => import('@/components/ShareDialog').catch((err) => {
        console.warn('Failed to load ShareDialog:', err);
        return { default: () => null };
    }),
    {
        ssr: false,
        loading: () => null
    }
);

const documentCategories = [
    'Contracts',
    'Invoices',
    'Receipts',
    'Reports',
    'Legal',
    'Financial',
    'Other'
];

export default function DocumentsList() {
    return (
        <FeatureLock feature="documents" featureName="Documents" requiredPlan="basic">
            <DocumentsListContent />
        </FeatureLock>
    );
}

function DocumentsListContent() {
    const { user } = useUser();
    const { data: documents, loading } = useCollection(
        user ? `users/${user.uid}/documents` : null,
        { limitCount: 50 }
    );

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [documentName, setDocumentName] = useState('');
    const [category, setCategory] = useState(documentCategories[0]);
    const [description, setDescription] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [shareDialogOpen, setShareDialogOpen] = useState(false);
    const [selectedDocument, setSelectedDocument] = useState<any>(null);

    const handleAddDocument = async () => {
        if (!user || !documentName || !selectedFile) {
            toast.error('Please fill in document name and select a file');
            return;
        }

        setIsSaving(true);
        setUploadProgress(10);
        try {
            // 1. Upload to Lootops Storage
            setUploadProgress(30);
            
            const lootopsStorageService = (await import('@/services/lootopsStorageService')).default;
            const result = await lootopsStorageService.uploadFile(selectedFile);
            
            if (!result.success || !result.url) {
                throw new Error(result.error || 'Failed to upload document');
            }
            
            setUploadProgress(70);
            const downloadUrl = result.url;
            const timestamp = Date.now();
            const storagePath = `lootops/${user.uid}/documents/${timestamp}_${selectedFile.name}`;

            // 2. Save to Firestore
            await addDoc(collection(db, `users/${user.uid}/documents`), {
                name: documentName,
                category,
                description: description || null,
                fileUrl: downloadUrl,
                storagePath: storagePath,
                fileType: selectedFile.type,
                fileSize: selectedFile.size,
                uploadedAt: new Date().toISOString(),
                createdAt: new Date().toISOString(),
            });

            setUploadProgress(100);
            toast.success('Document uploaded successfully!');
            setIsDialogOpen(false);
            setDocumentName('');
            setCategory(documentCategories[0]);
            setDescription('');
            setSelectedFile(null);
        } catch (error: any) {
            console.error('Error uploading document:', error);
            toast.error(error.message || 'Failed to upload document');
        } finally {
            setIsSaving(false);
            setUploadProgress(0);
        }
    };

    const handleDeleteDocument = async (documentId: string, storagePath?: string) => {
        if (!user) return;
        if (!confirm('Are you sure you want to delete this document?')) return;

        try {
            // Delete from Firestore
            await deleteDoc(doc(db, `users/${user.uid}/documents`, documentId));
            toast.success('Document deleted successfully!');
        } catch (error) {
            console.error('Error deleting document:', error);
            toast.error('Failed to delete document');
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setSelectedFile(file);
            toast.success('File selected: ' + file.name);
        }
    };

    const documentsByCategory = documents?.reduce((acc: any, doc: any) => {
        acc[doc.category] = (acc[doc.category] || 0) + 1;
        return acc;
    }, {}) || {};

    const stats = [
        {
            title: "Total Documents",
            value: documents?.length || 0,
            icon: FileText,
            color: "text-blue-600",
            bg: "bg-blue-100",
        },
        {
            title: "Categories",
            value: Object.keys(documentsByCategory).length,
            icon: FolderOpen,
            color: "text-purple-600",
            bg: "bg-purple-100",
        },
        {
            title: "This Month",
            value: documents?.filter(d => {
                const docDate = new Date(d.createdAt?.toDate ? d.createdAt.toDate() : d.createdAt);
                const now = new Date();
                return docDate.getMonth() === now.getMonth() && docDate.getFullYear() === now.getFullYear();
            }).length || 0,
            icon: Calendar,
            color: "text-emerald-600",
            bg: "bg-emerald-100",
        },
    ];

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Stats Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {stats.map((stat, i) => (
                    <Card key={i} className="border-none shadow-md hover:shadow-lg transition-all duration-300">
                        <CardContent className="p-6 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground mb-1">{stat.title}</p>
                                <h3 className="text-3xl font-bold text-gray-900">{stat.value}</h3>
                            </div>
                            <div className={`p-4 rounded-xl ${stat.bg}`}>
                                <stat.icon className={`h-6 w-6 ${stat.color}`} />
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Toolbar & Filters */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-xl shadow-sm border">

                <div className="relative flex-1 w-full md:max-w-md">
                    <Input
                        placeholder="Search documents by name or category..."
                        className="h-11 bg-gray-50 border-gray-200 focus:bg-white transition-all"
                        disabled
                    />
                </div>
                <div className="flex items-center gap-3 w-full md:w-auto">
                    <Button variant="outline" className="h-11 px-4 border-gray-200 hover:bg-gray-50 text-gray-600">
                        <Filter className="h-4 w-4 mr-2" />
                        Filter
                    </Button>
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button className="h-11 px-6 bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20 transition-all">
                                <Plus className="h-4 w-4 mr-2" />
                                Upload Document
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[500px]">
                            <DialogHeader>
                                <DialogTitle>Upload New Document</DialogTitle>
                                <DialogDescription>Add a document to your secure business library</DialogDescription>
                            </DialogHeader>
                            <div className="space-y-5 py-4">
                                <div className="space-y-2">
                                    <Label htmlFor="documentName">Document Name *</Label>
                                    <Input
                                        id="documentName"
                                        value={documentName}
                                        onChange={(e) => setDocumentName(e.target.value)}
                                        placeholder="e.g. Sales Contract 2024"
                                        className="h-10"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="category">Category</Label>
                                    <select
                                        id="category"
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                    >
                                        {documentCategories.map((cat) => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="description">Description</Label>
                                    <textarea
                                        id="description"
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        placeholder="Add brief details..."
                                        rows={3}
                                        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="file">Upload File</Label>
                                    <div className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center hover:bg-gray-50 transition-colors cursor-pointer relative">
                                        <Input
                                            id="file"
                                            type="file"
                                            onChange={handleFileSelect}
                                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                        />
                                        <div className="flex flex-col items-center gap-2">
                                            <Upload className="h-8 w-8 text-gray-400" />
                                            <span className="text-sm font-medium text-gray-600">
                                                {selectedFile ? selectedFile.name : 'Click to select or drag file here'}
                                            </span>
                                            {selectedFile && <span className="text-xs text-green-600 font-medium">✓ File selected ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)</span>}
                                        </div>
                                    </div>
                                </div>
                                <Button onClick={handleAddDocument} disabled={isSaving} className="w-full h-11 bg-blue-600 hover:bg-blue-700">
                                    {isSaving ? (
                                        <>
                                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                            Uploading...
                                        </>
                                    ) : 'Upload Document'}
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            {/* Documents Grid/List */}
            <div>
                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
                    </div>
                ) : Object.keys(documentsByCategory).length === 0 ? (
                    <div className="text-center py-20 bg-gray-50/50 rounded-2xl border-2 border-dashed border-gray-200">
                        <div className="bg-white p-4 rounded-full w-fit mx-auto shadow-sm mb-4">
                            <FileIcon className="h-8 w-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">No documents yet</h3>
                        <p className="text-muted-foreground max-w-sm mx-auto mt-2">
                            Upload your first document to get started with secure file management.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-8">
                        {Object.entries(documentsByCategory).map(([cat, count]) => (
                            <div key={cat} className="space-y-4">
                                <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
                                    <FolderOpen className="h-5 w-5 text-blue-600" />
                                    <h2 className="text-lg font-semibold text-gray-800">{cat}</h2>
                                    <span className="text-xs font-medium px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                                        {count as number}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {documents
                                        ?.filter((doc: any) => doc.category === cat)
                                        .map((doc: any) => (
                                            <Card key={doc.id} className="group hover:shadow-lg transition-all duration-300 border-gray-200/60 overflow-hidden">
                                                <CardContent className="p-0">
                                                    <div className="p-5 flex items-start gap-4">
                                                        <div className="p-3 bg-blue-50 text-blue-600 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300">
                                                            <FileText className="h-6 w-6" />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <h3 className="font-semibold text-gray-900 truncate pr-4" title={doc.name}>
                                                                {doc.name}
                                                            </h3>
                                                            <p className="text-sm text-gray-500 mt-1 line-clamp-1">{doc.description || "No description"}</p>

                                                            <div className="flex items-center gap-3 mt-4 text-xs text-gray-400">
                                                                <span className="flex items-center">
                                                                    <Calendar className="h-3 w-3 mr-1" />
                                                                    {doc.createdAt?.toDate ? doc.createdAt.toDate().toLocaleDateString() : 'Just now'}
                                                                </span>
                                                                {doc.shared && (
                                                                    <span className="flex items-center text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                                                                        <Share2 className="h-3 w-3 mr-1" />
                                                                        Shared
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="px-5 py-3 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                                        <div className="flex gap-2">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="text-gray-600 hover:text-blue-600 hover:bg-blue-50 h-8"
                                                                onClick={() => {
                                                                    try {
                                                                        if (doc.fileUrl && doc.fileUrl.startsWith('data:')) {
                                                                            const base64Data = doc.fileUrl.split(',')[1];
                                                                            const mimeType = doc.fileUrl.split(',')[0].split(':')[1].split(';')[0];
                                                                            const byteCharacters = atob(base64Data);
                                                                            const byteNumbers = new Array(byteCharacters.length);
                                                                            for (let i = 0; i < byteCharacters.length; i++) {
                                                                                byteNumbers[i] = byteCharacters.charCodeAt(i);
                                                                            }
                                                                            const byteArray = new Uint8Array(byteNumbers);
                                                                            const blob = new Blob([byteArray], { type: mimeType });
                                                                            const blobUrl = URL.createObjectURL(blob);
                                                                            const newWindow = window.open(blobUrl, '_blank', 'noopener,noreferrer');
                                                                            if (!newWindow) {
                                                                                const link = document.createElement('a');
                                                                                link.href = blobUrl;
                                                                                link.download = doc.name || 'document';
                                                                                link.click();
                                                                                URL.revokeObjectURL(blobUrl);
                                                                                toast.info('Popup blocked. Document will download instead.');
                                                                            } else {
                                                                                setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
                                                                            }
                                                                        } else if (doc.fileUrl) {
                                                                            window.open(doc.fileUrl, '_blank', 'noopener,noreferrer');
                                                                        }
                                                                    } catch (error) {
                                                                        console.error('Error opening document:', error);
                                                                        toast.error('Failed to open document. Please try downloading it.');
                                                                    }
                                                                }}
                                                            >
                                                                <Eye className="h-3.5 w-3.5 mr-1.5" />
                                                                View
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="text-gray-600 hover:text-blue-600 hover:bg-blue-50 h-8"
                                                                onClick={() => {
                                                                    setSelectedDocument(doc);
                                                                    setShareDialogOpen(true);
                                                                }}
                                                            >
                                                                <Share2 className="h-3.5 w-3.5 mr-1.5" />
                                                                Share
                                                            </Button>
                                                        </div>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8 text-gray-400 hover:text-red-600 hover:bg-red-50"
                                                            onClick={() => handleDeleteDocument(doc.id, doc.storagePath)}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {selectedDocument && (
                    <ShareDialog
                        open={shareDialogOpen}
                        onOpenChange={setShareDialogOpen}
                        resourceType="document"
                        resourceId={selectedDocument.id}
                        resourceName={selectedDocument.name}
                        currentSharing={selectedDocument.sharing}
                        onSharingUpdated={() => window.location.reload()}
                    />
                )}
            </div>
        </div>
    );
}
