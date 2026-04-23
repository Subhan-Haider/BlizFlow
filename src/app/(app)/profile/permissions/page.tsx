'use client';

import { Suspense } from 'react';
import MyPermissionsContent from '@/components/profile/MyPermissionsContent';

export default function MyPermissionsPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto py-6 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-64 bg-gray-200 rounded"></div>
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    }>
      <MyPermissionsContent />
    </Suspense>
  );
}
