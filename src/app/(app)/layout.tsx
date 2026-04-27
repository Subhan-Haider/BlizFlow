'use client';

import { useUser } from '@/firebase/auth/use-user';
import { useSubscription } from '@/hooks/useSubscription';
import superAdminService from '@/services/superAdminService';
import { useRouter, usePathname } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { signOut } from 'firebase/auth';
import { auth, db } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
import {
  LayoutDashboard,
  FileText,
  Users,
  DollarSign,
  Package,
  Clock,
  BarChart3,
  FolderKanban,
  Handshake,
  Mail,
  Wallet,
  TrendingUp,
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
  StickyNote,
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
import { TrialExpiredBanner } from '@/components/TrialExpiredBanner';
import { AutoUpdater } from '@/components/AutoUpdater';
import { ConnectionStatus } from '@/components/ConnectionStatus';

import { GlobalNotes } from '@/components/GlobalNotes';
import { NotificationCenter } from '@/components/NotificationCenter';
import dynamic from 'next/dynamic';
import { getRequiredFeature, isAlwaysRestricted } from '@/lib/routePermissions';
import { registerServiceWorker, offlineCache } from '@/lib/offline';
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
    ],
  },
  {
    id: 'productivity',
    label: 'Productivity',
    icon: Clock,
    items: [
      { href: '/productivity', label: 'Productivity', icon: Clock, feature: 'time_tracking' },
      { href: '/projects', label: 'Projects', icon: FolderKanban, feature: 'projects' },
      { href: '/notes', label: 'Notes', icon: StickyNote, feature: 'notes' },
      { href: '/file-manager', label: 'File Manager', icon: Folder, feature: 'file_manager' },
      { href: '/documents', label: 'Documents', icon: FileStack, feature: 'documents' },
      { href: '/profit-split', label: 'Profit Split', icon: TrendingUp, feature: 'dashboard' },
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
  const { hasActiveSubscription, loading: subscriptionLoading } = useSubscription();
  const router = useRouter();
  const pathname = usePathname();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [checkingSuperAdmin, setCheckingSuperAdmin] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('');
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userPlan, setUserPlan] = useState<string>('free');
  const [accessibleFeatures, setAccessibleFeatures] = useState<Set<string>>(new Set());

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

  // Check if user is super admin, get role, and load accessible features
  useEffect(() => {
    const checkSuperAdminAndRole = async () => {
      if (user) {
        const isSuper = await superAdminService.isSuperAdmin(user.uid);
        setIsSuperAdmin(isSuper);

        // Get user role
        const roleService = (await import('@/services/roleService')).default;
        const role = await roleService.getUserRole(user.uid);
        setUserRole(role);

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
            '/subscription',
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

        // Owner ID check
        let currentOwnerIdForFeatures: string | null = null;
        if (role === 'staff' || role === 'customer') {
          currentOwnerIdForFeatures = await roleService.getOwnerId(user.uid);

          if (!currentOwnerIdForFeatures) {
            if (pathname !== '/account-deleted') {
              console.log(`[AppLayout] User ${user.uid} (role: ${role}) has no ownerId - redirecting to account-deleted`);
              router.push('/account-deleted');
              return;
            }
          }

          setOwnerId(currentOwnerIdForFeatures);

          // Check if user has an owner account (same email, different role)
          if (currentOwnerIdForFeatures && user.email) {
            try {
              const ownerDoc = await getDoc(doc(db, 'users', currentOwnerIdForFeatures));
              if (ownerDoc.exists()) {
                setHasOwnerAccount(true);
              }
            } catch (error) {
              console.error('Error checking owner account:', error);
            }
          }
        } else {
          setOwnerId(null);
          setHasOwnerAccount(false);
        }

        // Load permissions if user is staff or customer
        if (role === 'staff' || role === 'customer') {
          const permissionService = (await import('@/services/permissionService')).default;
          const userPermissions = await permissionService.getUserPermissions(user.uid);

          if (userPermissions) {
            setStaffPermissions(userPermissions.permissions || []);
            setDeniedPermissions(userPermissions.deniedPermissions || []);
          } else {
            setStaffPermissions([]);
            setDeniedPermissions([]);
          }
        } else {
          setStaffPermissions([]);
          setDeniedPermissions([]);
        }

        // Get user's plan and accessible features
        const subscriptionService = (await import('@/services/subscriptionService')).default;
        const featureManagementService = (await import('@/services/featureManagementService')).default;

        let effectiveUserId = user.uid;
        let effectivePlan: 'free' | 'basic' | 'standard' | 'premium' = 'free';

        if (role === 'staff' || role === 'customer') {
          if (currentOwnerIdForFeatures) {
            effectiveUserId = currentOwnerIdForFeatures;
            effectivePlan = await subscriptionService.getCurrentPlan(currentOwnerIdForFeatures) as 'free' | 'basic' | 'standard' | 'premium';
          }
        } else {
          effectivePlan = await subscriptionService.getCurrentPlan(user.uid) as 'free' | 'basic' | 'standard' | 'premium';
        }

        setUserPlan(effectivePlan);

        // For super admins, grant access to ALL features
        if (isSuper) {
          console.log('[Layout] Super admin detected - granting access to all features');
          const allFeatures = featureManagementService.getAllAvailableFeatures();
          const allFeatureIds = new Set(allFeatures.map(f => f.id));
          // Also add common features that might not be in the list
          allFeatureIds.add('dashboard');
          allFeatureIds.add('settings');
          allFeatureIds.add('admin');
          allFeatureIds.add('pos'); // POS system
          setAccessibleFeatures(allFeatureIds);
        } else {
          // For regular users (or staff using owner's plan), load features for the plan
          const features = await featureManagementService.getPlanFeatures(effectivePlan);
          const accessibleFeatureIds = new Set(
            features.filter(f => f.enabled && !f.locked).map(f => f.id)
          );

          // Always allow access to dashboard, settings, and common features
          accessibleFeatureIds.add('dashboard');
          accessibleFeatureIds.add('settings');
          accessibleFeatureIds.add('pos');



          setAccessibleFeatures(accessibleFeatureIds);
        }
      }
      setCheckingSuperAdmin(false);
    };

    if (user) {
      checkSuperAdminAndRole();
    } else {
      setCheckingSuperAdmin(false);
    }
  }, [user, pathname, router]);

  // Set up real-time listener for installed add-ons


  // Initialize desktop features
  useEffect(() => {
    // Register service worker for offline support
    if (typeof window !== 'undefined') {
      registerServiceWorker();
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
    const handleNavigationRestrictions = async () => {
      if (userLoading || subscriptionLoading || checkingSuperAdmin || !user || !userRole) {
        return;
      }

      // 1. Check Email Verification (Global Toggle)
      // Skip for super admin to prevent lockouts
      if (!isSuperAdmin) {
        try {
          const securitySettingsDoc = await getDoc(doc(db, 'systemSettings', 'security'));
          if (securitySettingsDoc.exists()) {
            const securityData = securitySettingsDoc.data();
            if (securityData.requireEmailVerification !== false && !user.emailVerified) {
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

      // 4. Other access rules
      if (pathname === '/subscription' && (userRole === 'owner' || userRole === 'admin')) {
        return;
      }

      if (pathname.startsWith('/settings') && (userRole === 'owner' || userRole === 'admin')) {
        return;
      }

      if (pathname === '/subscription' || pathname === '/profile' || pathname === '/checkout' || pathname.startsWith('/checkout')) {
        return;
      }

      // If user has active subscription, allow access
      if (hasActiveSubscription) {
        if (pathname === '/subscription') {
          return;
        }
      }
    };

    handleNavigationRestrictions();
  }, [user, userLoading, subscriptionLoading, checkingSuperAdmin, hasActiveSubscription, isSuperAdmin, pathname, router, userRole, staffPermissions, deniedPermissions]);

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

  if (userLoading || subscriptionLoading || checkingSuperAdmin) {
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
      // Super admin sees all items
      if (isSuperAdmin) return true;

      // Regular users don't see admin panel
      if (item.href === '/admin') return false;

      // Role-based visibility (using state)

      // Subscription page is ONLY for owners/admins - check before role filtering
      if (item.href === '/subscription') {
        return userRole === 'owner' || userRole === 'admin';
      }

      // Admin panel is ONLY for super admins - check before role filtering
      if (item.href === '/admin' || item.feature === 'admin') {
        return isSuperAdmin;
      }

      // Settings is ONLY for owners/admins - check before role filtering
      if (item.feature === 'settings') {
        return userRole === 'owner' || userRole === 'admin';
      }

      if (userRole === 'customer') {
        // Customers only see customer portal
        return (item as any).customerOnly === true;
      } else if (userRole === 'staff' || userRole === 'customer') {
        // Staff/Customers see ONLY items they have explicit permission for
        if ((item as any).customerOnly && userRole !== 'customer') return false;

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
            if (userRole === 'staff' || userRole === 'customer') {
              // If permissions are set, dashboard must be in allowed list
              if (staffPermissions.length > 0) {
                return staffPermissions.includes('dashboard');
              }
              // If no permissions set at all, don't show dashboard
              return false;
            }
            // For owners/admins, dashboard is always visible unless denied
            return true;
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
      } else if (userRole) {
        // Owner sees everything except customer-only (but still filtered by plan)
        if ((item as any).customerOnly) return false;
      }

      // Plan-based feature filtering - only show features user has access to
      if (item.feature) {
        // For staff/customers, they must have BOTH:
        // 1. Permission from owner (already checked above)
        // 2. Owner's plan includes this feature
        if (userRole === 'staff' || userRole === 'customer') {
          // CRITICAL: Staff/customers can ONLY see features explicitly allowed
          // They must have explicit permission AND owner's plan must include it
          if (!staffPermissions.includes(item.feature)) {
            return false; // No explicit permission = hidden
          }
          if (deniedPermissions.includes(item.feature)) {
            return false; // Explicitly denied = hidden
          }
          // Check if owner's plan includes this feature
          if (!accessibleFeatures.has(item.feature)) {
            return false; // Owner's plan doesn't include this feature
          }
          return true; // Has permission AND owner's plan includes it
        }

        // For owners, check plan-based access
        if (item.feature === 'dashboard' || item.feature === 'settings' ||
          item.feature === 'pos') {
          return true; // Core features always available
        }

        // Check if user has access to this feature via plan
        if (accessibleFeatures.has(item.feature)) {
          return true;
        }

        return false;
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
        {/* Trial Expired Banner */}
        <TrialExpiredBanner />
        <header className="border-b bg-background/80 backdrop-blur-md border-border flex items-center gap-4 px-4 lg:px-6 h-16 sticky top-0 z-30 transition-all duration-200">
          {/* Left: Mobile Menu Button */}
          <div className="flex items-center gap-3 flex-shrink-0">
            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 hover:bg-accent hover:text-accent-foreground rounded-md transition-colors"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            {/* Mobile Logo */}
            <div className="lg:hidden">
              <BrandLogo size="sm" showText={false} href="/dashboard" animate={false} clickableLogo={true} />
            </div>
          </div>

          {/* Center: Search Bar */}
          <div className="flex-1 max-w-xl lg:max-w-2xl xl:max-w-3xl mx-auto hidden md:block">
            <GlobalSearch placeholder="Search anything (clients, invoices, inventory...)" user={user} ownerId={ownerId || undefined} />
          </div>

          {/* Mobile Search */}
          {!mobileMenuOpen && (
            <div className="flex-1 mx-2 md:hidden">
              <GlobalSearch isMobile placeholder="Search..." user={user} ownerId={ownerId || undefined} />
            </div>
          )}

          {/* Right: User Controls */}
          <div className="flex items-center gap-2 lg:gap-3 flex-shrink-0">
            {isSuperAdmin && (
              <span className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 rounded-full text-xs font-semibold hidden lg:flex items-center gap-1">
                👑 Super Admin
              </span>
            )}

            {/* Theme Toggle */}
            <button
              onClick={toggleDarkMode}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
              aria-label="Toggle theme"
            >
              {isDarkMode ? (
                <Sun className="h-5 w-5 text-gray-600 dark:text-gray-400" />
              ) : (
                <Moon className="h-5 w-5 text-gray-600 dark:text-gray-400" />
              )}
            </button>

            {/* Notification Center */}
            {user && (
              <div className="flex items-center">
                <NotificationCenter />
              </div>
            )}

            {/* Profile Picture */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center focus:outline-none rounded-full transition-all ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                aria-label="User menu"
              >
                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center text-primary-foreground font-bold text-sm cursor-pointer shadow-lg hover:shadow-primary/25 transition-all">
                  {user.email?.charAt(0).toUpperCase() || 'U'}
                </div>
              </button>

              {/* User Dropdown Menu */}
              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-card/95 backdrop-blur-sm rounded-xl shadow-xl border border-border z-50 animate-in fade-in slide-in-from-top-2 duration-200">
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

                    {/* Only show subscription/billing to owners */}
                    {(userRole === 'owner' || userRole === 'admin') && (
                      <Link
                        href="/subscription"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent hover:text-accent-foreground active:bg-accent/80 transition-colors"
                      >
                        <CreditCard className="h-4 w-4 flex-shrink-0" />
                        <span>Billing</span>
                      </Link>
                    )}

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

