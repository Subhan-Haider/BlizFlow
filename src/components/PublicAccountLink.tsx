'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useUser } from '@/firebase/auth/use-user';

interface PublicAccountLinkProps {
  className: string;
  guestHref: '/sign-in' | '/sign-up';
  guestLabel: string;
  children?: ReactNode;
}

export function PublicAccountLink({ className, guestHref, guestLabel, children }: PublicAccountLinkProps) {
  const { user, loading } = useUser();

  if (loading) {
    return (
      <span role="status" className={className}>
        <span className="sr-only">Checking sign-in</span>
        <span aria-hidden="true" className="inline-block h-4 w-20 rounded bg-current opacity-20" />
      </span>
    );
  }

  return (
    <Link href={user ? '/dashboard' : guestHref} className={className}>
      {user ? 'Open dashboard' : guestLabel}
      {children}
    </Link>
  );
}
