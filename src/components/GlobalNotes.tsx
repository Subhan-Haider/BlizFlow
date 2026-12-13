'use client';

import { useState, useEffect, useRef } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, StickyNote, Trash2, Edit, Save, X, Search, FileText, GripVertical } from 'lucide-react';
import { toast } from 'sonner';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';

const ReactMarkdown = dynamic(() => import('react-markdown'));

export function GlobalNotes() {
  const { user } = useUser();
  const pathname = usePathname();
  const { hasAccess, loading: accessLoading } = useFeatureAccess('notes');
  const [isOpen, setIsOpen] = useState(false); // Closed by default as per user request
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const buttonRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const [drawerPosition, setDrawerPosition] = useState({ x: 0, y: 0 });
  const [isDraggingDrawer, setIsDraggingDrawer] = useState(false);
  const [drawerDragStart, setDrawerDragStart] = useState({ x: 0, y: 0 });
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });

  // Track window size
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });

      const handleResize = () => {
        setWindowSize({ width: window.innerWidth, height: window.innerHeight });
      };

      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, []);

  // Load saved position from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedPosition = localStorage.getItem('globalNotesPosition');
      if (savedPosition) {
        try {
          const pos = JSON.parse(savedPosition);
          // Validate position is within viewport
          const maxX = window.innerWidth - 80;
          const maxY = window.innerHeight - 80;
          setPosition({
            x: Math.max(0, Math.min(pos.x, maxX)),
            y: Math.max(0, Math.min(pos.y, maxY)),
          });
        } catch (e) {
          // Use default position: right side
          setPosition({ x: window.innerWidth - 100, y: window.innerHeight / 2 - 40 });
        }
      } else {
        // Default position: right side center
        setPosition({ x: window.innerWidth - 100, y: window.innerHeight / 2 - 40 });
      }

      // Load drawer position - default to right side
      const savedDrawerPosition = localStorage.getItem('globalNotesDrawerPosition');
      if (savedDrawerPosition) {
        try {
          const pos = JSON.parse(savedDrawerPosition);
          setDrawerPosition(pos);
        } catch (e) {
          // Default to right side
          setDrawerPosition({ x: 0, y: 0 });
        }
      } else {
        // Default drawer position: right side
        setDrawerPosition({ x: 0, y: 0 });
      }
    }
  }, []);

  // Save position to localStorage
  useEffect(() => {
    if (position.x !== 0 || position.y !== 0) {
      localStorage.setItem('globalNotesPosition', JSON.stringify(position));
    }
  }, [position]);

  // Save drawer position to localStorage
  useEffect(() => {
    if (drawerPosition.x !== 0 || drawerPosition.y !== 0) {
      localStorage.setItem('globalNotesDrawerPosition', JSON.stringify(drawerPosition));
    }
  }, [drawerPosition]);

  // Handle button dragging - improved for better movement
  const handleButtonMouseDown = (e: React.MouseEvent) => {
    // Allow dragging from anywhere on the button
    if (e.button !== 0) return; // Only left mouse button

    // Check if clicking on the button itself (not child elements that should trigger actions)
    const target = e.target as HTMLElement;
    if (target.closest('button') && !target.closest('[data-drag-handle]')) {
      // Small delay to distinguish between click and drag
      const startX = e.clientX;
      const startY = e.clientY;
      const startTime = Date.now();

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const deltaX = Math.abs(moveEvent.clientX - startX);
        const deltaY = Math.abs(moveEvent.clientY - startY);
        const deltaTime = Date.now() - startTime;

        // If moved more than 5px or took more than 100ms, it's a drag
        if (deltaX > 5 || deltaY > 5 || deltaTime > 100) {
          setIsDragging(true);
          setDragStart({
            x: moveEvent.clientX - position.x,
            y: moveEvent.clientY - position.y,
          });
          window.removeEventListener('mousemove', handleMouseMove);
        }
      };

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', () => {
        window.removeEventListener('mousemove', handleMouseMove);
      }, { once: true });
    } else {
      // Direct drag
      setIsDragging(true);
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      });
    }
    e.preventDefault();
  };

  const handleButtonTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    setIsDragging(true);
    setDragStart({
      x: touch.clientX - position.x,
      y: touch.clientY - position.y,
    });
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;

      // Constrain to viewport (button is 80x80 = h-20 w-20)
      const buttonSize = 80;
      const maxX = window.innerWidth - buttonSize;
      const maxY = window.innerHeight - buttonSize;

      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY)),
      });
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      const newX = touch.clientX - dragStart.x;
      const newY = touch.clientY - dragStart.y;

      const buttonSize = 80;
      const maxX = window.innerWidth - buttonSize;
      const maxY = window.innerHeight - buttonSize;

      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY)),
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchend', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [isDragging, dragStart]);

  // Handle drawer dragging
  const handleDrawerMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDraggingDrawer(true);
    setDrawerDragStart({
      x: e.clientX - drawerPosition.x,
      y: e.clientY - drawerPosition.y,
    });
    e.preventDefault();
  };

  const handleDrawerTouchStart = (e: React.TouchEvent) => {
    setIsDraggingDrawer(true);
    const touch = e.touches[0];
    setDrawerDragStart({
      x: touch.clientX - drawerPosition.x,
      y: touch.clientY - drawerPosition.y,
    });
  };

  useEffect(() => {
    if (!isDraggingDrawer) return;

    const handleMouseMove = (e: MouseEvent) => {
      const newX = e.clientX - drawerDragStart.x;
      const newY = e.clientY - drawerDragStart.y;

      const maxX = window.innerWidth - 400; // Drawer width
      const maxY = window.innerHeight - 100;

      setDrawerPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY)),
      });
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      const newX = touch.clientX - drawerDragStart.x;
      const newY = touch.clientY - drawerDragStart.y;

      const maxX = window.innerWidth - 400;
      const maxY = window.innerHeight - 100;

      setDrawerPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY)),
      });
    };

    const handleMouseUp = () => {
      setIsDraggingDrawer(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchend', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [isDraggingDrawer, drawerDragStart]);

  // Keyboard shortcut: Ctrl/Cmd + N to open notes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'n' && !e.shiftKey) {
        e.preventDefault();
        setIsOpen(true);
      }
      // Escape to close
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);
  const { data: notes, loading } = useCollection(
    user ? `users/${user.uid}/notes` : null,
    { limitCount: 50, enabled: isOpen && hasAccess }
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

  const handleQuickNote = async () => {
    if (!user) return;
    if (!newNote.content.trim()) {
      toast.error('Please enter note content');
      return;
    }

    try {
      await addDoc(collection(db, 'users', user.uid, 'notes'), {
        title: newNote.content.substring(0, 50) || 'Quick Note',
        content: newNote.content,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      toast.success('Quick note saved!');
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

  if (!user) return null;

  // Don't render GlobalNotes on subscription or billing page - hide to avoid showing feature lock card or UI clutter
  if (pathname === '/subscription' || pathname === '/billing') {
    return null;
  }

  // If user doesn't have access to notes feature, don't show the component at all
  // This prevents the Feature Locked card from appearing as a persistent element
  if (!accessLoading && !hasAccess) {
    return null;
  }

  // Show loading state while checking access
  if (accessLoading) {
    return null;
  }

  return (
    <>
      {/* Draggable Floating Button with Enhanced Design */}
      <div
        ref={buttonRef}
        className="fixed z-40 cursor-grab active:cursor-grabbing select-none touch-none group"
        style={{
          left: `${position.x}px`,
          top: `${position.y}px`,
          transform: isDragging ? 'scale(1.2) rotate(10deg)' : 'scale(1)',
          transition: isDragging ? 'none' : 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
        onMouseDown={handleButtonMouseDown}
        onTouchStart={handleButtonTouchStart}
        data-drag-handle="true"
      >


        {/* Main Button - Hidden when drawer is open to avoid overlap */}
        {!isOpen && (
          <Button
            size="icon"
            className="p-0 flex items-center justify-center rounded-full h-12 w-12 shadow-lg transition-all duration-300 relative bg-emerald-800 hover:bg-emerald-900 text-white border border-white/20 backdrop-blur-sm hover:scale-110 active:scale-95 group"
            aria-label="Open notes"
            onClick={(e) => {
              if (!isDragging) {
                setIsOpen(true);
              }
            }}
            onMouseDown={(e) => {
              // Prevent click when dragging
              if (isDragging) {
                e.preventDefault();
              }
            }}
          >
            {/* Note Icon */}
            <div className="relative w-full h-full flex items-center justify-center">
              <FileText
                className="h-5 w-5 text-white transition-all duration-300 group-hover:scale-110"
                strokeWidth={2}
              />
            </div>

            {/* Note Count Badge - smaller */}
            {notes && notes.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center border-2 border-white z-10">
                {notes.length > 9 ? '9+' : notes.length}
              </span>
            )}

            {/* Ripple effect on click */}
            <div className="absolute inset-0 rounded-full bg-white/20 scale-0 group-active:scale-150 opacity-0 group-active:opacity-100 transition-all duration-500 pointer-events-none" />
          </Button>
        )}

        {/* Tooltip on hover */}
        {!isOpen && (
          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-50">
            <div className="bg-gray-900 dark:bg-gray-800 text-white text-[10px] px-2 py-1 rounded shadow-lg whitespace-nowrap">
              Notes
            </div>
          </div>
        )}
      </div>

      {/* Notes Drawer - Draggable with Animations */}
      {isOpen && (
        <>
          <div
            ref={drawerRef}
            role="region"
            aria-labelledby="quick-notes-heading"
            className="fixed z-50 flex max-h-[min(85dvh,38rem)] flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-lg"
            style={{
              width: '90vw',
              maxWidth: '420px',
              right: drawerPosition.x === 0 && drawerPosition.y === 0 ? '20px' : 'auto',
              left: drawerPosition.x !== 0 || drawerPosition.y !== 0 ? `${drawerPosition.x}px` : 'auto',
              top: drawerPosition.y !== 0 ? `${drawerPosition.y}px` : (windowSize.width > 768 ? '50%' : '10%'),
              transform: isDraggingDrawer
                ? 'none'
                : drawerPosition.x === 0 && drawerPosition.y === 0
                  ? (windowSize.width > 768 ? 'translateY(-50%)' : 'none')
                  : 'none',
              transition: isDraggingDrawer ? 'none' : 'transform 150ms ease-out',
            }}
          >
            {/* Draggable Header with Animations */}
            <div
              className="shrink-0 cursor-move select-none border-b border-border px-4 py-2.5"
              onMouseDown={(e) => {
                // Only enable dragging if not clicking on the close button
                const target = e.target as HTMLElement;
                if (!target.closest('[data-close-button]')) {
                  handleDrawerMouseDown(e);
                }
              }}
              onTouchStart={(e) => {
                const target = e.target as HTMLElement;
                if (!target.closest('[data-close-button]')) {
                  handleDrawerTouchStart(e);
                }
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-md bg-emerald-100 p-2 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                    <StickyNote aria-hidden="true" className="size-4" />
                  </div>
                  <div>
                    <h2 id="quick-notes-heading" className="text-base font-semibold tracking-tight">
                      Quick Notes
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <GripVertical aria-hidden="true" className="size-4 text-muted-foreground" />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsOpen(false);
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                    data-close-button
                    className="size-9 min-h-9 min-w-9 rounded-lg p-0 text-muted-foreground hover:shadow-none"
                    aria-label="Close notes (Esc)"
                    title="Close notes (Esc)"
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
              {/* Quick Add Note with Animations */}
              <div className="space-y-2">
                <Label htmlFor="quickNote" className="sr-only">Note text</Label>
                <Textarea
                  id="quickNote"
                  value={newNote.content}
                  onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
                  placeholder="Write a note…"
                  rows={3}
                  className="resize-y rounded-lg bg-background focus-visible:ring-emerald-600"
                />
                <div className="flex gap-2">
                  <Button
                    onClick={handleQuickNote}
                    size="sm"
                    disabled={!newNote.content.trim()}
                    className="rounded-lg bg-emerald-800 text-white hover:bg-emerald-900"
                  >
                    <Plus className="mr-1.5 size-4" />
                    Save note
                  </Button>
                  <Button
                    onClick={() => setShowAddDialog(true)}
                    variant="outline"
                    size="sm"
                    className="rounded-lg hover:shadow-none"
                  >
                    Add title
                  </Button>
                </div>
              </div>

              {!!notes?.length && (
              <div className="relative">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search notes…"
                  aria-label="Search notes"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="rounded-lg bg-background pl-9 pr-10 focus-visible:ring-emerald-600"
                />
                {searchQuery && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear note search"
                      className="h-6 w-6 p-0 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>

              )}

              {/* Notes List */}
              <div className="space-y-3">
                {loading ? (
                  <p role="status" className="py-2 text-sm text-muted-foreground">Loading notes…</p>
                ) : filteredNotes.length === 0 ? (
                  <p className="border-t border-border pt-3 text-sm text-muted-foreground">
                    {notes?.length ? 'No matching notes.' : 'No saved notes yet.'}
                  </p>
                ) : (
                  filteredNotes.map((note: any, index: number) => (
                    <div
                      key={note.id}
                      className="group rounded-lg border border-border bg-background p-3"
                    >
                      {editingNote === note.id ? (
                        <div className="space-y-3">
                          <Input
                            value={editNote.title}
                            onChange={(e) => setEditNote({ ...editNote, title: e.target.value })}
                            placeholder="Note title"
                          />
                          <Textarea
                            value={editNote.content}
                            onChange={(e) => setEditNote({ ...editNote, content: e.target.value })}
                            placeholder="Note content"
                            rows={6}
                            className="resize-none"
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleSaveEdit(note.id)}
                              className="flex-1"
                            >
                              <Save className="h-4 w-4 mr-2" />
                              Save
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
                        <>
                          <div className="flex items-start justify-between mb-2">
                            <h3 className="font-semibold text-sm group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors duration-300">
                              {note.title || 'Untitled'}
                            </h3>
                            <div className="flex shrink-0 gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditNote(note)}
                                className="h-7 w-7 p-0 hover:bg-blue-100 dark:hover:bg-blue-900/20 hover:scale-110 active:scale-95 transition-all duration-300 rounded-full"
                              >
                                <Edit className="h-3 w-3 transition-transform duration-300 hover:rotate-12" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteNote(note.id)}
                                className="h-7 w-7 p-0 text-red-500 hover:text-red-700 hover:bg-red-100 dark:hover:bg-red-900/20 hover:scale-110 active:scale-95 transition-all duration-300 rounded-full"
                              >
                                <Trash2 className="h-3 w-3 transition-transform duration-300 hover:rotate-12" />
                              </Button>
                            </div>
                          </div>
                          <div className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-3 group-hover:text-gray-700 dark:group-hover:text-gray-300 transition-colors duration-300 prose prose-sm dark:prose-invert">
                            <ReactMarkdown>
                              {(note.content || 'No content')
                                .replace(/<br\s*\/?>/gi, '\n')
                                .replace(/\\n/g, '\n')}
                            </ReactMarkdown>
                          </div>
                          {note.updatedAt && (
                            <p className="mt-2 text-xs text-muted-foreground">
                              {new Date(note.updatedAt.toDate?.() || note.updatedAt).toLocaleDateString()}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Full Note Dialog with Animations */}
      {showAddDialog && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl border border-gray-200 dark:border-gray-700 animate-in zoom-in-95 slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Create New Note</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowAddDialog(false);
                  setNewNote({ title: '', content: '' });
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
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
              <div className="flex gap-2">
                <Button onClick={handleAddNote} className="flex-1">
                  Create Note
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowAddDialog(false);
                    setNewNote({ title: '', content: '' });
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default GlobalNotes;
