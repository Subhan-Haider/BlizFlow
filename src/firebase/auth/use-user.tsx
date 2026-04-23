'use client';

import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/firebase';

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('[useUser] 🔄 Initializing auth state listener...');

    // Check if we have any existing auth state in localStorage
    if (typeof window !== 'undefined') {
      const authUser = localStorage.getItem('firebase:authUser:AIzaSyAeNtTbMxVB8bXEnVEhAqVgAXT-TkyxSGU:[DEFAULT]');
      if (authUser) {
        console.log('[useUser] 📦 Found existing auth state in localStorage');
      } else {
        console.log('[useUser] 📦 No existing auth state in localStorage');
      }
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      console.log('[useUser] 👤 Auth state changed:', user ? `User(${user.uid})` : 'Null');
      console.log('[useUser] 📊 User email:', user?.email);
      console.log('[useUser] ⏰ Last sign in:', user?.metadata?.lastSignInTime);
      setUser(user);
      setLoading(false);
    });

    return () => {
      console.log('[useUser] 🛑 Unsubscribing from auth state listener');
      unsubscribe();
    };
  }, []);

  return { user, loading };
}

