'use client';

import { useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Trash2, Edit, Save, X, Search, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { FeatureLock } from '@/components/FeatureLock';

export default function NotesPage() {
  return (
    <FeatureLock feature="notes" featureName="Notes" requiredPlan="basic">
      <NotesContent />
    </FeatureLock>
  );
}

function NotesContent() {
  const { user } = useUser();
  const { data: notes, loading } = useCollection(
    user ? `users/${user.uid}/notes` : null,
    { limitCount: 100 }
  );
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [newNote, setNewNote] = useState({
    title: '',
    content: '',
  });
  const [editNote, setEditNote] = useState({
    title: '',
    content: '',
  });

  const handleAddNote = async () => {
    if (!user || !newNote.title.trim()) {
      toast.error('Please enter a note title');
      return;
    }

    try {
      await addDoc(collection(db, 'users', user.uid, 'notes'), {
        ...newNote,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      toast.success('Note created successfully');
      setNewNote({ title: '', content: '' });
      setShowAddDialog(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create note');
    }
  };

  const handleEditNote = (note: any) => {
    setEditingNote(note.id);
    setEditNote({
      title: note.title || '',
      content: note.content || '',
    });
  };

  const handleSaveEdit = async (noteId: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'notes', noteId), {
        ...editNote,
        updatedAt: new Date(),
      });
      toast.success('Note updated successfully');
      setEditingNote(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update note');
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'notes', noteId));
      toast.success('Note deleted successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete note');
    }
  };

  const filteredNotes = (notes || []).filter((note: any) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      (note.title || '').toLowerCase().includes(query) ||
      (note.content || '').toLowerCase().includes(query)
    );
  });

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Notes</h1>
          <p className="text-muted-foreground">Create and manage your notes</p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Note
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Note</DialogTitle>
              <DialogDescription>Add a new note</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={newNote.title}
                  onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                  placeholder="Enter note title"
                />
              </div>
              <div>
                <Label htmlFor="content">Content</Label>
                <Textarea
                  id="content"
                  value={newNote.content}
                  onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
                  placeholder="Enter note content"
                  rows={8}
                />
              </div>
              <Button onClick={handleAddNote} className="w-full">
                Create Note
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredNotes.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No notes found</p>
          </div>
        ) : (
          filteredNotes.map((note: any) => (
            <Card key={note.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                {editingNote === note.id ? (
                  <div className="space-y-2">
                    <Input
                      value={editNote.title}
                      onChange={(e) => setEditNote({ ...editNote, title: e.target.value })}
                      placeholder="Note title"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleSaveEdit(note.id)}
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingNote(null)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">{note.title || 'Untitled'}</CardTitle>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditNote(note)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteNote(note.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                {editingNote === note.id ? (
                  <Textarea
                    value={editNote.content}
                    onChange={(e) => setEditNote({ ...editNote, content: e.target.value })}
                    placeholder="Note content"
                    rows={6}
                    className="min-h-[150px]"
                  />
                ) : (
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {note.content || 'No content'}
                  </p>
                )}
                {note.updatedAt && (
                  <p className="text-xs text-muted-foreground mt-4">
                    Updated: {new Date(note.updatedAt.toDate?.() || note.updatedAt).toLocaleDateString()}
                  </p>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

