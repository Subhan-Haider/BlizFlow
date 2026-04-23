'use client';

import { useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Upload, Download, File, Folder, Search, Grid, List } from 'lucide-react';
import { toast } from 'sonner';
import { FeatureLock } from '@/components/FeatureLock';

export default function FileManagerPage() {
  return (
    <FeatureLock feature="file_manager" featureName="File Manager" requiredPlan="basic">
      <FileManagerContent />
    </FeatureLock>
  );
}

function FileManagerContent() {
  const { user } = useUser();
  const { data: files, loading } = useCollection(
    user ? `users/${user.uid}/files` : null,
    { limitCount: 100 }
  );
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileCategory, setFileCategory] = useState('General');

  const categories = ['General', 'Documents', 'Images', 'Videos', 'Other'];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!user || !selectedFile) {
      toast.error('Please select a file');
      return;
    }

    setUploading(true);
    try {
      const lootopsStorageService = (await import('@/services/lootopsStorageService')).default;
      const result = await lootopsStorageService.uploadFile(selectedFile);

      if (!result.success || !result.url) {
         throw new Error(result.error || 'Failed to upload file');
      }
      
      const downloadURL = result.url;

      await addDoc(collection(db, 'users', user.uid, 'files'), {
        name: selectedFile.name,
        size: selectedFile.size,
        type: selectedFile.type,
        category: fileCategory,
        url: downloadURL,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      toast.success('File uploaded successfully');
      setSelectedFile(null);
      setShowUploadDialog(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteFile = async (fileId: string, fileName: string) => {
    if (!user) return;
    try {
      // Delete from Firestore
      await deleteDoc(doc(db, 'users', user.uid, 'files', fileId));
      toast.success('File deleted successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete file');
    }
  };

  const handleDownload = (url: string, name: string) => {
    window.open(url, '_blank');
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const filteredFiles = (files || []).filter((file: any) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (file.name || '').toLowerCase().includes(query);
  });

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">File Manager</h1>
          <p className="text-muted-foreground">Organize and manage your files</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
          >
            {viewMode === 'grid' ? <List className="h-4 w-4" /> : <Grid className="h-4 w-4" />}
          </Button>
          <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
            <DialogTrigger asChild>
              <Button>
                <Upload className="h-4 w-4 mr-2" />
                Upload File
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Upload File</DialogTitle>
                <DialogDescription>Upload a new file to your storage</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="file">Select File *</Label>
                  <Input
                    id="file"
                    type="file"
                    onChange={handleFileSelect}
                    className="mt-2"
                  />
                  {selectedFile && (
                    <p className="text-sm text-muted-foreground mt-2">
                      Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select value={fileCategory} onValueChange={setFileCategory}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleUpload} className="w-full" disabled={!selectedFile || uploading}>
                  {uploading ? 'Uploading...' : 'Upload File'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredFiles.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <Folder className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No files found</p>
            </div>
          ) : (
            filteredFiles.map((file: any) => (
              <Card key={file.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-4">
                  <div className="flex flex-col items-center text-center">
                    <File className="h-12 w-12 text-muted-foreground mb-2" />
                    <h3 className="font-medium text-sm truncate w-full">{file.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatFileSize(file.size || 0)}
                    </p>
                    {file.category && (
                      <span className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full mt-2">
                        {file.category}
                      </span>
                    )}
                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(file.url, file.name)}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteFile(file.id, file.name)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y">
              {filteredFiles.length === 0 ? (
                <div className="text-center py-12">
                  <Folder className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No files found</p>
                </div>
              ) : (
                filteredFiles.map((file: any) => (
                  <div key={file.id} className="flex items-center justify-between p-4 hover:bg-muted/50">
                    <div className="flex items-center gap-4 flex-1">
                      <File className="h-5 w-5 text-muted-foreground" />
                      <div className="flex-1">
                        <h3 className="font-medium">{file.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {formatFileSize(file.size || 0)} • {file.category || 'General'}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(file.url, file.name)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteFile(file.id, file.name)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

