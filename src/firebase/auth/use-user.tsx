'use client';

import { useSyncExternalStore } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/firebase/client';

const initialState: { user: User | null; loading: boolean } = { user: null, loading: true };
let currentState = initialState;
let listening = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (!listening) {
    onAuthStateChanged(auth, user => {
      currentState = { user, loading: false };
      listeners.forEach(notify => notify());
    });
    listening = true;
  }

  return () => { listeners.delete(listener); };
}

export function useUser() {
  return useSyncExternalStore(subscribe, () => currentState, () => initialState);
}

