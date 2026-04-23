'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Trash2, Clock, Play, Square, Timer } from 'lucide-react';
import { toast } from 'sonner';
import { FeatureLock } from '@/components/FeatureLock';

export default function TimeTrackingTab() {
  return (
    <FeatureLock feature="time_tracking" featureName="Time Tracking" requiredPlan="basic">
      <TimeTrackingTabContent />
    </FeatureLock>
  );
}

function TimeTrackingTabContent() {
  const { user } = useUser();
  const { data: timeEntries, loading } = useCollection(
    user ? `users/${user.uid}/timeEntries` : null,
    { limitCount: 50 }
  );
  const { data: projects } = useCollection(
    user ? `users/${user.uid}/projects` : null,
    { limitCount: 50 }
  );

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [isSaving, setIsSaving] = useState(false);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartTimer = () => {
    setIsTimerRunning(true);
  };

  const handleStopTimer = () => {
    setIsTimerRunning(false);
    const totalMinutes = Math.floor(timerSeconds / 60);
    setHours(Math.floor(totalMinutes / 60).toString());
    setMinutes((totalMinutes % 60).toString());
    setTimerSeconds(0);
  };

  const handleAddTimeEntry = async () => {
    if (!user || !description) {
      toast.error('Please fill in description');
      return;
    }

    const totalMinutes = (parseInt(hours) || 0) * 60 + (parseInt(minutes) || 0);
    if (totalMinutes === 0) {
      toast.error('Please enter time');
      return;
    }

    setIsSaving(true);
    try {
      await addDoc(collection(db, `users/${user.uid}/timeEntries`), {
        description,
        projectId: projectId || null,
        projectName: projects?.find((p: any) => p.id === projectId)?.name || null,
        duration: totalMinutes,
        date,
        createdAt: new Date().toISOString(),
      });

      toast.success('Time entry added successfully!');
      setIsDialogOpen(false);
      setDescription('');
      setProjectId('');
      setHours('');
      setMinutes('');
      setDate(new Date().toISOString().split('T')[0]);
    } catch (error) {
      console.error('Error adding time entry:', error);
      toast.error('Failed to add time entry');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!user) return;
    if (!confirm('Are you sure you want to delete this time entry?')) return;

    try {
      await deleteDoc(doc(db, `users/${user.uid}/timeEntries`, entryId));
      toast.success('Time entry deleted successfully!');
    } catch (error) {
      console.error('Error deleting entry:', error);
      toast.error('Failed to delete entry');
    }
  };

  const totalHours = timeEntries?.reduce((sum: number, entry: any) => sum + (entry.duration || 0), 0) / 60 || 0;
  const todayHours = timeEntries?.filter((entry: any) => {
    const entryDate = new Date(entry.date);
    const today = new Date();
    return entryDate.toDateString() === today.toDateString();
  }).reduce((sum: number, entry: any) => sum + (entry.duration || 0), 0) / 60 || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">Time Tracking</h2>
          <p className="text-muted-foreground text-sm">
            Track time spent on projects and tasks
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Time Entry
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Time Entry</DialogTitle>
              <DialogDescription>Record time spent on a task or project</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Input
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What did you work on?"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="project">Project (Optional)</Label>
                <select
                  id="project"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  aria-label="Project selection"
                >
                  <option value="">No project</option>
                  {projects?.map((project: any) => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="hours">Hours</Label>
                  <Input
                    id="hours"
                    type="number"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="minutes">Minutes</Label>
                  <Input
                    id="minutes"
                    type="number"
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <Button onClick={handleAddTimeEntry} disabled={isSaving} className="w-full">
                {isSaving ? 'Adding...' : 'Add Time Entry'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Timer */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Timer className="h-5 w-5" />
            Timer
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <div className="text-5xl font-mono font-bold mb-6">
              {formatTime(timerSeconds)}
            </div>
            <div className="flex gap-4 justify-center">
              {!isTimerRunning ? (
                <Button onClick={handleStartTimer} size="lg">
                  <Play className="h-4 w-4 mr-2" />
                  Start Timer
                </Button>
              ) : (
                <Button onClick={handleStopTimer} size="lg" variant="destructive">
                  <Square className="h-4 w-4 mr-2" />
                  Stop Timer
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalHours.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">All time entries</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayHours.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">Hours today</p>
          </CardContent>
        </Card>
      </div>

      {/* Time Entries List */}
      {loading ? (
        <Card>
          <CardContent className="py-8">
            <p className="text-center text-muted-foreground">Loading time entries...</p>
          </CardContent>
        </Card>
      ) : !timeEntries || timeEntries.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">No time entries yet</p>
            <Button onClick={() => setIsDialogOpen(true)}>Add Your First Time Entry</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {timeEntries.map((entry: any) => (
            <Card key={entry.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold">{entry.description}</h3>
                    <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                      {entry.projectName && (
                        <span>Project: {entry.projectName}</span>
                      )}
                      <span>{new Date(entry.date).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xl font-bold">
                      {(entry.duration / 60).toFixed(1)}h
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteEntry(entry.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

