'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Clock, Calendar, CheckSquare } from 'lucide-react';
import TimeTrackingTab from './components/TimeTrackingTab';
import CalendarTab from './components/CalendarTab';
import TasksTab from './components/TasksTab';

export default function ProductivityPage() {
  const [activeTab, setActiveTab] = useState('time-tracking');

  return (
    <div className="container mx-auto py-4 sm:py-6 lg:py-8 px-3 sm:px-4">
      <div className="mb-4 sm:mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold">Productivity</h1>
        <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base">
          Manage your time, calendar, and tasks
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="time-tracking" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Time Tracking
          </TabsTrigger>
          <TabsTrigger value="calendar" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Calendar
          </TabsTrigger>
          <TabsTrigger value="tasks" className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4" />
            Tasks
          </TabsTrigger>
        </TabsList>

        <TabsContent value="time-tracking" className="mt-6">
          <TimeTrackingTab />
        </TabsContent>

        <TabsContent value="calendar" className="mt-6">
          <CalendarTab />
        </TabsContent>

        <TabsContent value="tasks" className="mt-6">
          <TasksTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

