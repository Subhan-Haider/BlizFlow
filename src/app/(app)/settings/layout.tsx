'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Settings, CreditCard, Layout, Users, Bell, Shield, Globe, Palette, FileText, Download, Mail, Lock, Smartphone, Monitor, User, MessageSquare, Archive, Store, Plug, Gift, HelpCircle, MessageCircle, Package, Receipt, Menu } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RouteGuard } from '@/components/RouteGuard';
import { useUser } from '@/firebase/auth/use-user';
import roleService from '@/services/roleService';
import superAdminService from '@/services/superAdminService';
import { Card, CardContent } from '@/components/ui/card';

const allSettingsLinks = [
  // Personal settings - available to all users
  { href: '/settings/profile', label: 'Profile', icon: User, roles: ['owner', 'admin', 'staff', 'customer'] },
  { href: '/settings/security', label: 'Security', icon: Shield, roles: ['owner', 'admin', 'staff', 'customer'] },
  { href: '/settings/notifications', label: 'Notifications', icon: Bell, roles: ['owner', 'admin', 'staff', 'customer'] },
  { href: '/settings/appearance', label: 'Appearance', icon: Palette, roles: ['owner', 'admin', 'staff', 'customer'] },

  // Business/Owner settings - only for owners/admins
  { href: '/settings', label: 'General', icon: Settings, roles: ['owner', 'admin'] },
  { href: '/settings/payment-methods', label: 'Payment Methods', icon: CreditCard, roles: ['owner', 'admin'] },

  { href: '/settings/backup-restore', label: 'Backup & Restore', icon: Archive, roles: ['owner', 'admin', 'staff', 'customer'] },

  // Support & Help - Restored but restricted to Super Admin
  { href: '/settings/help-center', label: 'Help Center', icon: HelpCircle, roles: ['super_admin'] },



  // Data export - available to owners/admins (business data)
  { href: '/settings/export', label: 'Export Data', icon: Download, roles: ['owner', 'admin'] },
];


export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const pathname = usePathname();
  const [userRole, setUserRole] = useState<string>('customer');
  const [isSuper, setIsSuper] = useState(false);
  const [filteredLinks, setFilteredLinks] = useState(allSettingsLinks);


  useEffect(() => {
    if (!user) return;

    const loadUserRole = async () => {
      try {
        const role = await roleService.getUserRole(user.uid);
        const isSuperAdmin = await superAdminService.isSuperAdmin(user.uid);
        const roleValue = role || 'customer';
        console.log('[SettingsLayout] User role:', roleValue, 'isSuper:', isSuperAdmin, 'for user:', user.uid);
        setUserRole(roleValue);
        setIsSuper(isSuperAdmin);


        // Filter links based on user role - super admins see everything
        const allowedLinks = allSettingsLinks.filter(link =>
          isSuperAdmin || link.roles.includes(roleValue)
        );

        console.log('[SettingsLayout] Allowed links count:', allowedLinks.length, 'for role:', roleValue);
        setFilteredLinks(allowedLinks);
      } catch (error) {
        console.error('Error loading user role:', error);
        // Default to customer role with basic settings
        const customerLinks = allSettingsLinks.filter(link =>
          link.roles.includes('customer')
        );
        setFilteredLinks(customerLinks);
      }
    };

    loadUserRole();
  }, [user]);

  return (
    <RouteGuard
      allowedRoles={['owner', 'admin', 'staff', 'customer']}
      restrictedPaths={['/settings']}
      redirectTo="/dashboard"
    >
      <div className="min-h-screen bg-background/50">
        <div className="max-w-7xl mx-auto py-6 sm:py-8 lg:py-10 px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">Settings</h1>
            <p className="text-muted-foreground mt-2 text-base sm:text-lg max-w-2xl">
              Customize your workspace and account preferences to suit your needs.
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8 lg:gap-10">
            {/* Mobile/Tablet Navigation - Horizontal Scroll */}
            <nav className="lg:hidden -mx-4 px-4 overflow-x-auto no-scrollbar pb-2">
              <div className="flex items-center gap-2 min-w-max">
                {filteredLinks
                  .filter((link, index, self) =>
                    index === self.findIndex(l => l.href === link.href)
                  )
                  .map((link) => {
                    const Icon = link.icon;
                    const isActive = pathname === link.href ||
                      (link.href !== '/settings' && pathname?.startsWith(link.href));

                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        className={cn(
                          "flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-200 border shadow-sm",
                          isActive
                            ? "bg-primary text-primary-foreground border-primary shadow-primary/20 scale-105"
                            : "bg-card text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        {link.label}
                      </Link>
                    );
                  })}
              </div>
            </nav>

            {/* Desktop Sidebar Navigation */}
            <nav className="hidden lg:block w-72 flex-shrink-0">
              <div className="sticky top-24 space-y-6">
                <div>
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4 px-3">
                    Categories
                  </h3>
                  <div className="space-y-1.5">
                    {filteredLinks
                      .filter((link, index, self) =>
                        index === self.findIndex(l => l.href === link.href)
                      )
                      .map((link) => {
                        const Icon = link.icon;
                        const isActive = pathname === link.href ||
                          (link.href !== '/settings' && pathname?.startsWith(link.href));

                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            className={cn(
                              "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group relative",
                              isActive
                                ? "bg-primary/10 text-primary"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            )}
                          >
                            {isActive && (
                              <div className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-primary rounded-full" />
                            )}
                            <Icon className={cn(
                              "h-5 w-5 transition-transform duration-200 group-hover:scale-110",
                              isActive ? "text-primary" : "text-muted-foreground"
                            )} />
                            {link.label}
                          </Link>
                        );
                      })}
                  </div>
                </div>

                {/* Help section restored but only visible to Super Admin */}
                {isSuper && (
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-primary/5 to-violet-500/5 border border-primary/10">
                    <h4 className="font-semibold text-sm mb-2 text-foreground">Need help?</h4>
                    <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                      Check out our documentation for detailed guides.
                    </p>
                    <Link
                      href="/settings/help-center"
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      Go to Help Center →
                    </Link>
                  </div>
                )}

              </div>
            </nav>

            {/* Settings Content Area */}
            <div className="flex-1 w-full max-w-4xl mx-auto lg:mx-0">
              <Card className="border-none shadow-none lg:shadow-xl lg:border lg:bg-card overflow-hidden rounded-2xl transition-all duration-300">
                <CardContent className="p-0 sm:p-6 lg:p-8">
                  {children}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </RouteGuard>
  );
}

