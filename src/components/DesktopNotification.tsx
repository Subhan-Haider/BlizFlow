'use client';

import { useEffect } from 'react';
import { showNotification } from '@/lib/desktop';

interface DesktopNotificationProps {
  title: string;
  body: string;
  show: boolean;
}

export function DesktopNotification({ title, body, show }: DesktopNotificationProps) {
  useEffect(() => {
    if (show) {
      showNotification(title, body);
    }
  }, [show, title, body]);

  return null;
}

