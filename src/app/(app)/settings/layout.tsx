'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Building2, Palette, Shield, User } from 'lucide-react';
import { RouteGuard } from '@/components/RouteGuard';
import { useUser } from '@/firebase/auth/use-user';
import roleService from '@/services/roleService';
import superAdminService from '@/services/superAdminService';

const settingsLinks = [
  { href: '/settings/profile', label: 'Profile', icon: User },
  { href: '/settings/security', label: 'Security', icon: Shield },
  { href: '/settings/appearance', label: 'Appearance', icon: Palette },
  { href: '/settings/notifications', label: 'Notifications', icon: Bell },
  { href: '/settings', label: 'Business', icon: Building2, businessOnly: true },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const userId = user?.uid;
  const pathname = usePathname();
  const [businessAccess, setBusinessAccess] = useState<{ uid: string; allowed: boolean } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    Promise.all([roleService.getUserRole(userId), superAdminService.isSuperAdmin(userId)])
      .then(([role, isSuperAdmin]) => {
        if (active) setBusinessAccess({ uid: userId, allowed: isSuperAdmin || role === 'owner' || role === 'admin' });
      })
      .catch(() => {
        if (active) setBusinessAccess({ uid: userId, allowed: false });
      });

    return () => { active = false; };
  }, [userId]);

  const showBusiness = businessAccess?.uid === userId && businessAccess?.allowed;

  return (
    <RouteGuard
      allowedRoles={['owner', 'admin', 'staff', 'customer']}
      restrictedPaths={['/settings']}
      redirectTo="/dashboard"
    >
      <div className="mx-auto w-full max-w-6xl py-3 sm:py-6">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Settings</h1>

        <nav aria-label="Settings" className="mt-4 border-b border-border/80">
          <ul className="flex flex-wrap gap-x-2 gap-y-1 pb-2">
            {settingsLinks.filter(({ businessOnly }) => !businessOnly || showBusiness).map(({ href, label, icon: Icon }) => {
              const isActive = pathname === href || (href !== '/settings' && pathname?.startsWith(href + '/'));
              return (
                <li key={href}>
                  <Link href={href} aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${isActive
                      ? 'bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                    <Icon aria-hidden="true" className="size-4" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-5 min-w-0">{children}</div>
      </div>
    </RouteGuard>
  );
}
