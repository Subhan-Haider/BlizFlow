'use client';

import { useUser } from '@/firebase/auth/use-user';
import permissionService from '@/services/permissionService';
import type { UserRole } from '@/services/roleService';
import { useRouter, usePathname } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { signOut } from 'firebase/auth';
import { auth, db } from '@/firebase';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import {
  LayoutDashboard,
  FileText,
  Users,
  DollarSign,
  Package,
  BarChart3,
  Handshake,
  Mail,
  Wallet,
  FileStack,
  Settings,
  LogOut,
  Bot,
  Search,
  Cloud,
  User,
  CreditCard,
  Calendar,
  Gift,
  Palette,
  Plug,
  Archive,
  Menu,
  X,
  MessageSquare,
  Store,
  Layout,
  CheckSquare,
  Folder,
  Sparkles,
  Zap,
  HelpCircle,
  MessageCircle,
  Briefcase,
  Activity,
  ShoppingCart,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Building2,
  Workflow,
  Scan,
  Receipt,
  GraduationCap,
  UserCircle,
  UserCog,
  MapPin,
  Bell,
  Sun,
  Moon,
  GripVertical,
} from 'lucide-react';
import { AutoUpdater } from '@/components/AutoUpdater';
import { ConnectionStatus } from '@/components/ConnectionStatus';

import { GlobalNotes } from '@/components/GlobalNotes';
import dynamic from 'next/dynamic';
import { getRequiredFeature, isAlwaysRestricted } from '@/lib/routePermissions';
import { offlineCache } from '@/lib/offline';
import { isElectron, getElectronAPI } from '@/lib/desktop';
import { toast } from 'sonner';
import { Sidebar, getSidebarCustomization, saveSidebarCustomization, DEFAULT_CUSTOMIZATION, SidebarCategory } from '@/components/Sidebar';
import { BrandLogo } from '@/components/BrandLogo';
import { GlobalSearch } from '@/components/GlobalSearch';

// AdDisplay component - conditionally loaded to prevent webpack errors
const AdDisplay = dynamic(
  () => {
    if (typeof window === 'undefined') {
      // Server-side: return no-op
      return Promise.resolve({ default: () => null });
    }
    // Client-side: try to load the component
    return import('@/components/AdDisplay').catch((err) => {
      console.warn('AdDisplay failed to load:', err);
      return { default: () => null };
    });
  },
  {
    ssr: false,
    loading: () => null
  }
);

// Organized menu items by category
const menuCategories: SidebarCategory[] = [
  {
    id: 'core',
    label: 'Core',
    icon: LayoutDashboard,
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, feature: 'dashboard' },
      { href: '/invoices', label: 'Invoices', icon: FileText, feature: 'invoices' },
      { href: '/clients', label: 'Clients', icon: Users, feature: 'clients' },
      { href: '/reports', label: 'Reports & Analytics', icon: BarChart3, feature: 'reports' },
    ],
  },
  {
    id: 'business',
    label: 'Business',
    icon: Building2,
    items: [
      { href: '/expenses', label: 'Expense Tracking', icon: DollarSign, feature: 'expenses' },
      { href: '/inventory', label: 'Inventory', icon: Package, feature: 'inventory' },
      { href: '/pos', label: 'Point of Sale', icon: ShoppingCart, feature: 'pos' },
      { href: '/business', label: 'Business', icon: Package, feature: 'orders' },
      { href: '/crm', label: 'CRM', icon: Handshake, feature: 'crm' },
      { href: '/profit-split', label: 'Profit Split', icon: Wallet, feature: 'profit_split' },
    ],
  },
  {
    id: 'customer',
    label: 'Customer Portal',
    icon: Users,
    items: [
      { href: '/customer-portal', label: 'Products', icon: Package, customerOnly: true, feature: 'customer_portal' },
      { href: '/customer-portal/orders', label: 'My Orders', icon: Package, customerOnly: true, feature: 'customer_orders' },
    ],
  },

  {
    id: 'system',
    label: 'System',
    icon: Settings,
    items: [
      { href: '/admin', label: 'Admin Panel', icon: Settings, feature: 'admin', badge: '👑' },
      { href: '/settings', label: 'Settings', icon: Settings, feature: 'settings' },
    ],
  },
];

// Flatten for backward compatibility
const menuItems = menuCategories.flatMap(category => category.items);

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading: userLoading } = useUser();
  const router = useRouter();
  const pathname = usePathname();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [checkingSuperAdmin, setCheckingSuperAdmin] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('');
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [savedAvatar, setSavedAvatar] = useState<{ uid: string; url: string } | null>(null);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const userId = user?.uid;
  const avatarUrl = (savedAvatar?.uid === userId ? savedAvatar?.url : '') || user?.photoURL || '';

  useEffect(() => {
    if (!userId) return;

    return onSnapshot(doc(db, 'users', userId), (snapshot) => {
      const avatar = snapshot.data()?.avatar;
      setSavedAvatar({ uid: userId, url: typeof avatar === 'string' ? avatar.trim() : '' });
    }, () => {
      setSavedAvatar({ uid: userId, url: '' });
    });
  }, [userId]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [staffPermissions, setStaffPermissions] = useState<string[]>([]);
  const [deniedPermissions, setDeniedPermissions] = useState<string[]>([]);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [hasOwnerAccount, setHasOwnerAccount] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['core', 'business']));
  const [searchQuery, setSearchQuery] = useState('');
  const [headerSearchQuery, setHeaderSearchQuery] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sidebarCollapsed') === 'true';
    }
    return false;
  });
  const [sidebarCustomization, setSidebarCustomization] = useState(() => {
    if (typeof window !== 'undefined') {
      return getSidebarCustomization();
    }
    return DEFAULT_CUSTOMIZATION;
  });
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [draggedItem, setDraggedItem] = useState<{ type: 'category' | 'item', id: string, categoryId?: string } | null>(null);
  const [dragOver, setDragOver] = useState<{ type: 'category' | 'item', id: string, categoryId?: string } | null>(null);
  const [reorderedCategories, setReorderedCategories] = useState(menuCategories);
  const [reorderedItems, setReorderedItems] = useState<Record<string, typeof menuItems>>({});

  // Initialize reordered categories and items
  useEffect(() => {
    if (sidebarCustomization.categoryOrder && sidebarCustomization.categoryOrder.length > 0) {
      const ordered = [...menuCategories].sort((a, b) => {
        const aIndex = sidebarCustomization.categoryOrder!.indexOf(a.id);
        const bIndex = sidebarCustomization.categoryOrder!.indexOf(b.id);
        if (aIndex === -1 && bIndex === -1) return 0;
        if (aIndex === -1) return 1;
        if (bIndex === -1) return -1;
        return aIndex - bIndex;
      });
      setReorderedCategories(ordered);
    } else {
      setReorderedCategories(menuCategories);
    }

    // Initialize item orders
    const itemOrders: Record<string, typeof menuItems> = {};
    menuCategories.forEach(category => {
      if (sidebarCustomization.itemOrder?.[category.id] && sidebarCustomization.itemOrder[category.id].length > 0) {
        const ordered = [...category.items].sort((a, b) => {
          const aIndex = sidebarCustomization.itemOrder![category.id].indexOf(a.href);
          const bIndex = sidebarCustomization.itemOrder![category.id].indexOf(b.href);
          if (aIndex === -1 && bIndex === -1) return 0;
          if (aIndex === -1) return 1;
          if (bIndex === -1) return -1;
          return aIndex - bIndex;
        });
        itemOrders[category.id] = ordered;
      } else {
        itemOrders[category.id] = category.items;
      }
    });
    setReorderedItems(itemOrders);
  }, [sidebarCustomization.categoryOrder, sidebarCustomization.itemOrder]);

  // Initialize theme on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('theme');
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark = savedTheme === 'dark' || (!savedTheme && prefersDark);

      setIsDarkMode(shouldBeDark);
      if (shouldBeDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, []);

  // Persist sidebar collapsed state
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('sidebarCollapsed', sidebarCollapsed.toString());
    }
  }, [sidebarCollapsed]);

  // Load sidebar customization and listen for changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const loadCustomization = () => {
        setSidebarCustomization(getSidebarCustomization());
      };

      // Load on mount
      loadCustomization();

      // Listen for storage changes (when settings are updated in other tabs)
      window.addEventListener('storage', loadCustomization);

      // Listen for custom event (when settings are updated in same tab)
      const handleCustomStorageChange = () => {
        loadCustomization();
      };
      window.addEventListener('sidebarCustomizationUpdated', handleCustomStorageChange);

      // Also check periodically (fallback for same-tab updates)
      const interval = setInterval(loadCustomization, 1000);

      return () => {
        window.removeEventListener('storage', loadCustomization);
        window.removeEventListener('sidebarCustomizationUpdated', handleCustomStorageChange);
        clearInterval(interval);
      };
    }
  }, []);

  // Toggle dark mode
  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    if (newMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  // Auto-expand categories with active items
  useEffect(() => {
    if (pathname) {
      const activeCategory = menuCategories.find(category =>
        category.items.some(item => pathname === item.href || pathname.startsWith(item.href + '/'))
      );
      if (activeCategory) {
        setExpandedCategories(prev => new Set([...prev, activeCategory.id]));
      }
    }
  }, [pathname]);

  // Auto-expand categories with active items

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };

    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/sign-in');
    }
  }, [user, userLoading, router]);

  useEffect(() => {
    if (!user) {
      setCheckingSuperAdmin(false);
      return;
    }

    let cancelled = false;
    const loadAccountAccess = async () => {
      try {
        const profile = await getDoc(doc(db, 'users', user.uid));
        if (cancelled) return;

        const data = profile.data();
        const role: UserRole | null = data ? data.role || 'owner' : null;

        // Block staff/employees from accessing restricted pages, 
        // but allow specific "built-in" settings sections
        if (role === 'staff' || role === 'customer') {
          const allowedSettingsPaths = [
            '/settings/profile',
            '/settings/security',
            '/settings/notifications',
            '/settings/appearance',
            '/settings/backup-restore',
            '/settings/help-center',
          ];

          // If they are on the root /settings page, redirect to profile
          if (pathname === '/settings' || pathname === '/settings/') {
            router.push('/settings/profile');
            return;
          }

          // List of restricted paths that staff/employees cannot access
          const restrictedPaths = [
            '/settings', // This will be checked against the allowed list below
            '/admin',
            '/business/invitations',
          ];

          // Check if current path is restricted
          const isRestrictedBase = restrictedPaths.some(path => pathname.startsWith(path));
          const isAllowedSubPath = allowedSettingsPaths.some(path => pathname.startsWith(path));

          if (isRestrictedBase && !isAllowedSubPath) {
            // Redirect to dashboard if it's a restricted base path but NOT an allowed sub-path
            console.log(`[AppLayout] Access restricted for role ${role} to ${pathname}`);
            router.push('/dashboard');
            return;
          }
        }

        const isStaffOrCustomer = role === 'staff' || role === 'customer';
        const workspaceOwnerId = isStaffOrCustomer ? data?.ownerId || null : null;
        if (isStaffOrCustomer && !workspaceOwnerId && pathname !== '/account-deleted') {
          router.push('/account-deleted');
          return;
        }

        const permissions = isStaffOrCustomer
          ? await permissionService.getUserPermissions(user.uid, profile)
          : null;
        if (cancelled) return;

        setIsSuperAdmin(data?.isSuperAdmin === true || role === 'super_admin');
        setOwnerId(workspaceOwnerId);
        setHasOwnerAccount(false);
        setStaffPermissions(permissions?.permissions || []);
        setDeniedPermissions(permissions?.deniedPermissions || []);
        setUserRole(role);

        if (workspaceOwnerId && user.email) {
          void getDoc(doc(db, 'users', workspaceOwnerId))
            .then(owner => {
              if (!cancelled) setHasOwnerAccount(owner.exists());
            })
            .catch(error => console.error('Error checking owner account:', error));
        }
      } catch (error) {
        if (cancelled) return;
        console.error('Error loading account access:', error);
        setIsSuperAdmin(false);
        setUserRole(null);
        setOwnerId(null);
        setHasOwnerAccount(false);
        setStaffPermissions([]);
        setDeniedPermissions([]);
      } finally {
        if (!cancelled) setCheckingSuperAdmin(false);
      }
    };

    void loadAccountAccess();
    return () => { cancelled = true; };
  }, [user, pathname, router]);

  // Set up real-time listener for installed add-ons


  // Initialize desktop features
  useEffect(() => {
    if (typeof window !== 'undefined') {
      offlineCache.setupListeners(
        () => {
          console.log('Online - syncing data...');
        },
        () => {
          console.log('Offline - using cached data');
        }
      );
    }

    // Setup Electron navigation listeners
    if (isElectron()) {
      const api = getElectronAPI();
      if (api) {
        api.onNavigate((path: string) => {
          router.push(path);
        });
      }
    }
  }, [router]);

  // Listen for sidebar customization updates
  useEffect(() => {
    const handleCustomizationUpdate = () => {
      setSidebarCustomization(getSidebarCustomization());
    };

    window.addEventListener('sidebarCustomizationUpdated', handleCustomizationUpdate);
    return () => {
      window.removeEventListener('sidebarCustomizationUpdated', handleCustomizationUpdate);
    };
  }, []);

  // Check subscription, role restrictions, and email verification (skip for super admin)
  useEffect(() => {
    let cancelled = false;
    const handleNavigationRestrictions = async () => {
      if (userLoading || checkingSuperAdmin || !user || !userRole) {
        return;
      }

      // 1. Check Email Verification (Global Toggle)
      // Skip for super admin to prevent lockouts
      if (!isSuperAdmin && !user.emailVerified) {
        try {
          const securitySettingsDoc = await getDoc(doc(db, 'systemSettings', 'security'));
          if (cancelled) return;
          if (securitySettingsDoc.exists()) {
            const securityData = securitySettingsDoc.data();
            if (securityData.requireEmailVerification !== false) {
              // Email verification required but user not verified
              if (pathname !== '/verify-email') {
                router.push(`/verify-email?email=${encodeURIComponent(user.email || '')}&userId=${user.uid}`);
                return;
              }
            }
          }
        } catch (settingsError) {
          console.warn('Error fetching security settings in layout:', settingsError);
        }
      }

      if (cancelled) return;

      // 2. Super admin - allow access to ALL pages, don't restricted anything else
      if (isSuperAdmin) {
        return;
      }

      // 3. Block staff/employees from accessing restricted pages
      if (userRole === 'staff' || userRole === 'customer') {
        // Check if dashboard is denied
        if (pathname === '/dashboard' && deniedPermissions.includes('dashboard')) {
          // Dashboard is denied - redirect to first allowed page
          const firstAllowedPage = menuCategories
            .flatMap(cat => cat.items)
            .find(item => {
              if (!item.feature) return false;
              if (deniedPermissions.includes(item.feature)) return false;
              if (userRole === 'staff' || userRole === 'customer') {
                if (staffPermissions.length === 0) return false;
                return staffPermissions.includes(item.feature);
              }
              return true;
            });

          if (firstAllowedPage) {
            router.push(firstAllowedPage.href);
          } else {
            router.push('/profile');
          }
          return;
        }

        // Explicitly handle /settings root for staff/customers
        if (pathname === '/settings') {
          router.push('/settings/profile');
          return;
        }

        // Check if path is always restricted (settings, admin, etc.)
        const allowedSettingsPaths = [
          '/settings/profile',
          '/settings/security',
          '/settings/notifications',
          '/settings/appearance',
          '/settings/backup-restore',
          '/settings/help-center',
        ];

        const isAllowedSettingsPath = allowedSettingsPaths.some(path => pathname.startsWith(path));

        if (isAlwaysRestricted(pathname) && !isAllowedSettingsPath) {
          if (!deniedPermissions.includes('dashboard') && staffPermissions.includes('dashboard')) {
            router.push('/dashboard');
          } else {
            const firstAllowedPage = menuCategories
              .flatMap(cat => cat.items)
              .find(item => {
                if (!item.feature) return false;
                if (deniedPermissions.includes(item.feature)) return false;
                if (staffPermissions.length === 0) return false;
                return staffPermissions.includes(item.feature);
              });
            router.push(firstAllowedPage?.href || '/profile');
          }
          return;
        }

        // Feature permission checks
        if (!isAllowedSettingsPath) {
          const requiredFeature = getRequiredFeature(pathname);
          if (requiredFeature) {
            if (deniedPermissions.includes(requiredFeature) || !staffPermissions.includes(requiredFeature)) {
              toast.error(deniedPermissions.includes(requiredFeature) ? 'You do not have access to this feature' : 'You do not have permission to access this feature');
              if (!deniedPermissions.includes('dashboard') && staffPermissions.includes('dashboard')) {
                router.push('/dashboard');
              } else {
                router.push('/profile');
              }
              return;
            }
          }
        }
      }

    };

    void handleNavigationRestrictions();
    return () => { cancelled = true; };
  }, [user, userLoading, checkingSuperAdmin, isSuperAdmin, pathname, router, userRole, staffPermissions, deniedPermissions]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      router.push('/sign-in');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, type: 'category' | 'item', id: string, categoryId?: string) => {
    if (!sidebarCustomization.enableDragAndDrop) return;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', ''); // Required for Firefox
    setDraggedItem({ type, id, categoryId });
  };

  const handleDragOver = (e: React.DragEvent, type: 'category' | 'item', id: string, categoryId?: string) => {
    if (!sidebarCustomization.enableDragAndDrop || !draggedItem) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOver({ type, id, categoryId });
  };

  const handleDragEnd = () => {
    if (!draggedItem || !dragOver) {
      setDraggedItem(null);
      setDragOver(null);
      return;
    }

    if (draggedItem.type === 'category' && dragOver.type === 'category') {
      // Reorder categories
      const newOrder = [...reorderedCategories];
      const draggedIndex = newOrder.findIndex(c => c.id === draggedItem.id);
      const dropIndex = newOrder.findIndex(c => c.id === dragOver.id);

      if (draggedIndex !== -1 && dropIndex !== -1 && draggedIndex !== dropIndex) {
        const [removed] = newOrder.splice(draggedIndex, 1);
        newOrder.splice(dropIndex, 0, removed);
        setReorderedCategories(newOrder);

        // Save to customization
        const categoryOrder = newOrder.map(c => c.id);
        const updated = { ...sidebarCustomization, categoryOrder };
        setSidebarCustomization(updated);
        saveSidebarCustomization(updated);
      }
    } else if (draggedItem.type === 'item' && dragOver.type === 'item' && draggedItem.categoryId === dragOver.categoryId) {
      // Reorder items within same category
      const categoryId = draggedItem.categoryId!;
      const items = reorderedItems[categoryId] || menuCategories.find(c => c.id === categoryId)?.items || [];
      const newItems = [...items];
      const draggedIndex = newItems.findIndex(i => i.href === draggedItem.id);
      const dropIndex = newItems.findIndex(i => i.href === dragOver.id);

      if (draggedIndex !== -1 && dropIndex !== -1 && draggedIndex !== dropIndex) {
        const [removed] = newItems.splice(draggedIndex, 1);
        newItems.splice(dropIndex, 0, removed);
        setReorderedItems({ ...reorderedItems, [categoryId]: newItems });

        // Save to customization
        const itemOrder = { ...sidebarCustomization.itemOrder || {}, [categoryId]: newItems.map(i => i.href) };
        const updated = { ...sidebarCustomization, itemOrder };
        setSidebarCustomization(updated);
        saveSidebarCustomization(updated);
      }
    }

    setDraggedItem(null);
    setDragOver(null);
  };

  const handleDragLeave = () => {
    setDragOver(null);
  };

  if (userLoading || checkingSuperAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Loading...</p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Calculate visible categories based on permissions and search
  const displayCategories = reorderedCategories.map((category) => {
    // Get items (use reordered if available, otherwise use original)
    const categoryItems = reorderedItems[category.id] || category.items;

    // Filter items based on permissions
    const filteredItems = categoryItems.filter(item => {
      if ('customerOnly' in item && item.customerOnly) {
        return userRole === 'customer' && !isSuperAdmin;
      }
      if (isSuperAdmin) return true;

      // Regular users don't see admin panel
      if (item.href === '/admin') return false;

      // Role-based visibility (using state)


      // Admin panel is ONLY for super admins - check before role filtering
      if (item.href === '/admin' || item.feature === 'admin') {
        return isSuperAdmin;
      }

      // Settings is ONLY for owners/admins - check before role filtering
      if (item.feature === 'settings') {
        return userRole === 'owner' || userRole === 'admin';
      }

      if (userRole === 'customer') return false;
      if (userRole === 'staff') {
        // If item has a feature, check if user has permission
        if (item.feature) {
          // First check if feature is explicitly denied
          if (deniedPermissions.includes(item.feature)) {
            return false; // Explicitly denied - never show
          }

          // Dashboard - respect denied permissions
          if (item.feature === 'dashboard') {
            // If dashboard is explicitly denied, never show it
            if (deniedPermissions.includes('dashboard')) {
              return false;
            }
            // For staff/customers, also check if they have explicit permission
            return staffPermissions.includes('dashboard');
          }

          // For all other features, check if user has explicit permission
          // If no permissions are set, staff/customer sees nothing (owner must grant permissions)
          if (staffPermissions.length === 0) {
            return false; // No permissions = no access
          }

          // Check if user has permission for this specific feature
          if (!staffPermissions.includes(item.feature)) {
            return false; // Feature not in allowed permissions
          }
        } else {
          // Items without feature tags - only show if explicitly allowed
          // For now, hide items without feature tags for staff/customers
          return false;
        }
      }

      // Default: show item if no feature specified (for backward compatibility)
      return true;
    }).filter(item => {
      // Apply search filter
      if (searchQuery) {
        return item.label.toLowerCase().includes(searchQuery.toLowerCase());
      }
      return true;
    });

    // Don't show category if no items match
    if (filteredItems.length === 0) return null;

    return {
      ...category,
      items: filteredItems
    };
  }).filter(Boolean) as SidebarCategory[];

  return (
    <div className={`h-screen bg-background ${sidebarCustomization.position === 'bottom' ? 'flex flex-col' : 'flex'
      }`}>
      <Sidebar
        categories={displayCategories}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        isMobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
        customization={sidebarCustomization}
        user={user}
        onSignOut={handleSignOut}
        searchQuery={searchQuery}
        onSearch={setSearchQuery}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden w-full lg:w-auto">
        {/* Connection Status Banner */}
        <ConnectionStatus />
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-border/80 bg-card px-2.5 text-card-foreground sm:gap-4 sm:px-4 lg:px-6">
          {/* Left: Mobile Menu Button */}
          <div className="flex shrink-0 items-center gap-1 lg:hidden">
            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            {/* Mobile Logo */}
            <div className="hidden sm:block">
              <BrandLogo size="sm" showText={false} href="/dashboard" animate={false} clickableLogo={true} />
            </div>
          </div>

          <div className="min-w-0 flex-1 lg:max-w-xl">
            <GlobalSearch placeholder="Search workspace" user={user} ownerId={ownerId || undefined} />
          </div>

          {/* Right: User Controls */}
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            {isSuperAdmin && (
              <span className="mr-2 hidden rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100 lg:inline-block">
                Super Admin
              </span>
            )}

            {/* Theme Toggle */}
            <button
              onClick={toggleDarkMode}
              className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Toggle theme"
            >
              {isDarkMode ? (
                <Sun className="size-[18px]" />
              ) : (
                <Moon className="size-[18px]" />
              )}
            </button>

            {/* Profile Picture */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center focus:outline-none rounded-full transition-all ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                aria-label="User menu"
                aria-expanded={userMenuOpen}
              >
                <div className="grid size-9 place-items-center overflow-hidden rounded-full bg-emerald-100 text-sm font-semibold text-emerald-950 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-100 dark:ring-emerald-800">
                  {avatarUrl && avatarUrl !== failedAvatarUrl ? (
                    // The saved profile photo may come from an external storage provider.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarUrl} alt="" referrerPolicy="no-referrer" className="size-full object-cover"
                      onError={() => setFailedAvatarUrl(avatarUrl)} />
                  ) : (
                    (user.displayName?.trim() || user.email || 'U').charAt(0).toUpperCase()
                  )}
                </div>
              </button>

              {/* User Dropdown Menu */}
              {userMenuOpen && (
                <div className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-border bg-card shadow-lg">
                  <div className="py-1">
                    {/* Header */}
                    <div className="px-4 py-3 border-b border-border bg-muted/30">
                      <div className="text-sm font-semibold text-foreground truncate">{user.email}</div>
                      {userName && (
                        <div className="text-xs text-muted-foreground mt-0.5 truncate">{userName}</div>
                      )}
                    </div>

                    {/* Menu Items */}
                    <Link
                      href="/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent hover:text-accent-foreground active:bg-accent/80 transition-colors"
                    >
                      <User className="h-4 w-4 flex-shrink-0" />
                      <span>Profile</span>
                    </Link>

                    {/* Only show settings to owners/admins - never to staff/employees */}
                    {(userRole === 'owner' || userRole === 'admin') && (
                      <Link
                        href="/settings"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent hover:text-accent-foreground active:bg-accent/80 transition-colors"
                      >
                        <Settings className="h-4 w-4 flex-shrink-0" />
                        <span>Settings</span>
                      </Link>
                    )}

                    {/* Switch Role Option */}
                    {(userRole === 'staff' || userRole === 'customer') && hasOwnerAccount && ownerId && !isSuperAdmin && (
                      <>
                        <div className="border-t border-border my-1"></div>
                        <button
                          onClick={async () => {
                            setUserMenuOpen(false);
                            try {
                              const roleService = (await import('@/services/roleService')).default;
                              // Switch to owner account by updating role
                              const userDoc = await getDoc(doc(db, 'users', user.uid));
                              if (userDoc.exists()) {
                                const userData = userDoc.data();
                                // Check if there's an owner account with same email
                                const ownerDoc = await getDoc(doc(db, 'users', ownerId));
                                if (ownerDoc.exists()) {
                                  // Redirect to owner account or switch role
                                  router.push('/dashboard');
                                  window.location.reload();
                                }
                              }
                            } catch (error) {
                              console.error('Error switching to owner account:', error);
                            }
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent hover:text-accent-foreground active:bg-accent/80 transition-colors text-left"
                        >
                          <UserCog className="h-4 w-4 flex-shrink-0" />
                          <span>Switch to Owner Account</span>
                        </button>
                      </>
                    )}



                    {/* Separator */}
                    <div className="border-t border-border my-1"></div>

                    {/* Log Out */}
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        handleSignOut();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-destructive/10 hover:text-destructive active:bg-destructive/20 transition-colors text-left"
                    >
                      <LogOut className="h-4 w-4 flex-shrink-0" />
                      <span>Log out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto bg-background p-3 sm:p-4 lg:p-6 pb-6">
          {/* Top Banner Ads */}
          <AdDisplay type="banner" position="top" className="mb-4" />
          {children}
          {/* Bottom Banner Ads */}
          <AdDisplay type="banner" position="bottom" className="mt-4" />
        </main>
      </div>





      {/* GlobalNotes handles its own conditional rendering internally */}
      <GlobalNotes />
      <AutoUpdater />
    </div>
  );
}

