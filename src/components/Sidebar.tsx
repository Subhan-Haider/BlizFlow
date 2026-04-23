'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  LogOut,
  Search,
  GripVertical
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { signOut } from 'firebase/auth';
import { auth } from '@/firebase';
import { BrandLogo } from './BrandLogo';
import { motion, AnimatePresence } from 'framer-motion';

// --- Interfaces & Helpers (Preserved & Enhanced) ---

export interface SidebarItem {
  href: string;
  label: string;
  icon: any; // LucideIcon
  feature?: string;
  badge?: string;
  customerOnly?: boolean;
  isAddon?: boolean; // For addon identification
  addonId?: string;
  // Added for handling active state matching more precisely if needed
  matchPrefix?: boolean;
}

export interface SidebarCategory {
  id: string;
  label: string;
  icon: any; // LucideIcon
  items: SidebarItem[];
}

export interface SidebarCustomization {
  collapsedWidth: number;
  expandedWidth: number;
  iconSize: number;
  textSize: 'xs' | 'sm' | 'base' | 'lg';
  itemPadding: number;
  itemSpacing: number;
  categoryIconSize: number;
  borderRadius: number;
  position: 'left' | 'right' | 'bottom';
  enableDragAndDrop?: boolean;
  categoryOrder?: string[];
  itemOrder?: Record<string, string[]>;
  showSearch?: boolean;
  showLogo?: boolean;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
}

export const DEFAULT_CUSTOMIZATION: SidebarCustomization = {
  collapsedWidth: 64,
  expandedWidth: 288,
  iconSize: 20,
  textSize: 'base',
  itemPadding: 12,
  itemSpacing: 4,
  categoryIconSize: 16,
  borderRadius: 8,
  position: 'left',
  enableDragAndDrop: false,
  categoryOrder: [],
  itemOrder: {},
  showSearch: true,
  showLogo: true,
};

export const saveSidebarCustomization = (customization: Partial<SidebarCustomization>) => {
  if (typeof window !== 'undefined') {
    const current = getSidebarCustomization();
    const updated = { ...current, ...customization };
    localStorage.setItem('sidebarCustomization', JSON.stringify(updated));
    window.dispatchEvent(new Event('sidebarCustomizationUpdated'));
    return updated;
  }
  return DEFAULT_CUSTOMIZATION;
};

export const getSidebarCustomization = (): SidebarCustomization => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('sidebarCustomization');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_CUSTOMIZATION, ...parsed };
      } catch {
        return DEFAULT_CUSTOMIZATION;
      }
    }
  }
  return DEFAULT_CUSTOMIZATION;
};

export const resetSidebarCustomization = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('sidebarCustomization');
    window.dispatchEvent(new Event('sidebarCustomizationUpdated'));
  }
  return DEFAULT_CUSTOMIZATION;
};

// --- Component ---

interface SidebarProps {
  categories: SidebarCategory[];
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onMobileClose: () => void;
  customization?: SidebarCustomization;
  // User & Auth
  // We can pass user object or just existence
  user?: any;
  onSignOut?: () => void;
  // Search
  onSearch?: (query: string) => void;
  searchQuery?: string;
}

// --- Sub-components (Defined outside to prevent re-mounting & scroll reset) ---

interface SidebarContentProps {
  categories: SidebarCategory[];
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onMobileClose: () => void;
  customization: SidebarCustomization;
  user?: any;
  handleSignOut: () => void;
  onSearch?: (query: string) => void;
  searchQuery: string;
  pathname: string;
  expandedCategories: Set<string>;
  setExpandedCategories: React.Dispatch<React.SetStateAction<Set<string>>>;
  renderCategory: (category: SidebarCategory) => React.ReactNode;
  navRef: React.RefObject<HTMLElement>;
}

function SidebarContent({
  categories,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onMobileClose,
  customization,
  user,
  handleSignOut,
  onSearch,
  searchQuery,
  navRef,
  renderCategory
}: SidebarContentProps) {
  return (
    <div className="flex flex-col h-full bg-background/80 backdrop-blur-md border-r border-border">
      {/* Header */}
      <div className="p-4 flex items-center justify-center relative border-b border-border min-h-[72px]">
        {!isCollapsed && (
          <BrandLogo size="xl" href={user ? "/dashboard" : "/"} animate={false} link={true} />
        )}
        {/* Show just Logo Icon when collapsed */}
        {isCollapsed && (
          <BrandLogo size="md" href={user ? "/dashboard" : "/"} animate={false} link={true} />
        )}

        {/* Mobile Close Button */}
        <div className="lg:hidden absolute right-2">
          <Button variant="ghost" size="icon" onClick={onMobileClose} className="hover:bg-accent hover:text-accent-foreground">
            <X className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Search */}
      {!isCollapsed && customization.showSearch !== false && (
        <div className="p-3 border-b border-border">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => onSearch?.(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-secondary/50 border border-transparent focus:border-ring focus:bg-background rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-ring/20 placeholder:text-muted-foreground/70"
            />
          </div>
        </div>
      )}

      {/* Scrollable Nav */}
      <nav
        ref={navRef}
        className="flex-1 py-3 px-2 overflow-y-auto scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent"
      >
        {categories.map(cat => renderCategory(cat))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-border bg-secondary/30">
        {!isCollapsed ? (
          <Button
            variant="ghost"
            className="w-full justify-start text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            onClick={handleSignOut}
          >
            <LogOut className="h-4 w-4 mr-2" />
            <span>Sign Out</span>
          </Button>
        ) : (
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center h-10 rounded-lg hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors"
            title="Sign Out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}

export function Sidebar({
  categories,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onMobileClose,
  customization = DEFAULT_CUSTOMIZATION,
  user,
  onSignOut,
  onSearch,
  searchQuery = ''
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  // State for expanded categories (accordion style)
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['core', 'business']));

  // Scroll position preservation
  const navRef = useRef<HTMLElement>(null);

  // Restore scroll position on mount or when categories change
  useEffect(() => {
    const savedScrollPos = sessionStorage.getItem('sidebar-scroll-pos');
    if (savedScrollPos && navRef.current) {
      navRef.current.scrollTop = parseInt(savedScrollPos, 10);
    }

    const handleScroll = () => {
      if (navRef.current) {
        sessionStorage.setItem('sidebar-scroll-pos', navRef.current.scrollTop.toString());
      }
    };

    const navElement = navRef.current;
    if (navElement) {
      navElement.addEventListener('scroll', handleScroll);
    }

    return () => {
      if (navElement) {
        navElement.removeEventListener('scroll', handleScroll);
      }
    };
  }, []);

  // Sync scroll position across route changes
  useEffect(() => {
    const savedScrollPos = sessionStorage.getItem('sidebar-scroll-pos');
    if (savedScrollPos && navRef.current) {
      navRef.current.scrollTop = parseInt(savedScrollPos, 10);
    }
  }, [pathname]);

  // Customization state (merged with props)
  // We use the prop directly usually, but if we wanted to support local override we could.
  // Using passed customization for styling.

  // Drag and Drop State
  const [draggedItem, setDraggedItem] = useState<{ type: 'category' | 'item', id: string, categoryId?: string } | null>(null);
  const [dragOver, setDragOver] = useState<{ type: 'category' | 'item', id: string, categoryId?: string } | null>(null);

  // Auto-expand categories
  useEffect(() => {
    if (pathname && !isCollapsed) {
      const activeCategory = categories.find(category =>
        category.items.some(item => pathname === item.href || pathname.startsWith(item.href + '/'))
      );
      if (activeCategory) {
        setExpandedCategories(prev => new Set(prev).add(activeCategory.id));
      }
    }
  }, [pathname, categories, isCollapsed]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      if (onSignOut) onSignOut();
      router.push('/sign-in');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const getTextSizeClass = (size: string) => {
    switch (size) {
      case 'xs': return 'text-xs';
      case 'sm': return 'text-sm';
      case 'lg': return 'text-lg';
      default: return 'text-base';
    }
  };

  // --- Drag and Drop Handlers ---
  const handleDragStart = (e: React.DragEvent, type: 'category' | 'item', id: string, categoryId?: string) => {
    if (!customization.enableDragAndDrop) return;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', ''); // Firefox required
    setDraggedItem({ type, id, categoryId });
  };

  const handleDragOver = (e: React.DragEvent, type: 'category' | 'item', id: string, categoryId?: string) => {
    if (!customization.enableDragAndDrop || !draggedItem) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOver({ type, id, categoryId });
  };

  const handleDragEnd = () => {
    // NOTE: The actual reordering logic dictates modifying the 'categories' order.
    // Since 'categories' is passed as a prop derived from 'layout', the Sidebar itself
    // shouldn't mutate it directly but should update the 'customization' preference.
    // However, for visual feedback during drag, we might need local state.
    // For now, we will assume the parent helps or we trigger a save which triggers a re-render.

    if (draggedItem && dragOver) {
      if (draggedItem.type === 'category' && dragOver.type === 'category') {
        // Calculate new order
        const currentOrder = customization.categoryOrder?.length
          ? customization.categoryOrder
          : categories.map(c => c.id);

        const fromIndex = currentOrder.indexOf(draggedItem.id);
        const toIndex = currentOrder.indexOf(dragOver.id);

        if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
          const newOrder = [...currentOrder];
          newOrder.splice(fromIndex, 1);
          newOrder.splice(toIndex, 0, draggedItem.id);
          saveSidebarCustomization({ categoryOrder: newOrder });
        }
      } else if (draggedItem.type === 'item' && dragOver.type === 'item' && draggedItem.categoryId === dragOver.categoryId) {
        const catId = draggedItem.categoryId!;
        // Get current item order for this cat
        const currentItems = customization.itemOrder?.[catId]
          ? customization.itemOrder[catId]
          : categories.find(c => c.id === catId)?.items.map(i => i.href) || [];

        const fromIndex = currentItems.indexOf(draggedItem.id);
        const toIndex = currentItems.indexOf(dragOver.id);

        if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
          const newItems = [...currentItems];
          newItems.splice(fromIndex, 1);
          newItems.splice(toIndex, 0, draggedItem.id);
          saveSidebarCustomization({
            itemOrder: {
              ...customization.itemOrder,
              [catId]: newItems
            }
          });
        }
      }
    }

    setDraggedItem(null);
    setDragOver(null);
  };

  const handleDragLeave = () => {
    setDragOver(null);
  };

  // --- Renderers ---

  const renderCategory = (category: SidebarCategory) => {
    const isExpanded = expandedCategories.has(category.id);
    const hasActiveItem = category.items.some(item =>
      pathname === item.href || pathname.startsWith(item.href + '/')
    );
    const CategoryIcon = category.icon;

    if (category.items.length === 0) return null;

    if (isCollapsed) {
      // Collapsed View: Just item icons (no category header icon to avoid duplication)
      return (
        <div key={category.id} className="mb-1">
          {category.items.slice(0, 3).map(item => renderItem(item, category.id, true))}
        </div>
      );
    }

    // Expanded View
    return (
      <div
        key={category.id}
        className="mb-1"
        draggable={customization.enableDragAndDrop}
        onDragStart={(e) => handleDragStart(e, 'category', category.id)}
        onDragOver={(e) => handleDragOver(e, 'category', category.id)}
        onDragEnd={handleDragEnd}
        onDragLeave={handleDragLeave}
      >
        <button
          onClick={() => {
            const next = new Set(expandedCategories);
            if (next.has(category.id)) next.delete(category.id);
            else next.add(category.id);
            setExpandedCategories(next);
          }}
          className={`w-full flex items-center justify-between px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors font-heading ${hasActiveItem
            ? 'text-primary'
            : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
            } ${draggedItem?.type === 'category' && draggedItem.id === category.id ? 'opacity-50' : ''} ${dragOver?.type === 'category' && dragOver.id === category.id ? 'border-t-2 border-primary' : ''
            }`}
          style={{ cursor: customization.enableDragAndDrop ? 'move' : 'pointer' }}
        >
          <div className="flex items-center gap-2">
            {customization.enableDragAndDrop && <GripVertical className="h-3 w-3 text-muted-foreground" />}
            <CategoryIcon className="h-3.5 w-3.5" />
            <span>{category.label}</span>
          </div>
          {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </button>

        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="space-y-0.5 mt-1">
                {category.items.map(item => renderItem(item, category.id, false))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const renderItem = (item: SidebarItem, categoryId: string, collapsed: boolean) => {
    const Icon = item.icon;
    const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
    const isDraggable = !collapsed && customization.enableDragAndDrop;

    if (collapsed) {
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={onMobileClose}
          className={`relative flex items-center justify-center h-10 w-10 mx-auto mb-1 rounded-lg transition-all ${isActive
            ? 'bg-primary text-primary-foreground shadow-md'
            : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
            }`}
          title={item.label}
        >
          <Icon className="h-5 w-5" />
          {isActive && (
            <span className="absolute left-0 top-1/2 transform -translate-y-1/2 w-1 h-6 bg-primary-foreground/30 rounded-r-full" />
          )}
        </Link>
      );
    }

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={(e) => {
          if (draggedItem) {
            e.preventDefault();
            return;
          }
          onMobileClose();
        }}
        draggable={isDraggable}
        onDragStart={(e) => handleDragStart(e, 'item', item.href, categoryId)}
        onDragOver={(e) => handleDragOver(e, 'item', item.href, categoryId)}
        onDragEnd={handleDragEnd}
        onDragLeave={handleDragLeave}
        className={`relative flex items-center gap-3 px-4 pl-8 py-2.5 transition-all duration-200 group rounded-md mx-2 ${isActive
          ? 'bg-primary text-primary-foreground shadow-sm font-medium'
          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
          } ${item.isAddon ? 'border-l-2 border-primary/30' : ''} ${draggedItem?.type === 'item' && draggedItem.id === item.href ? 'opacity-50' : ''
          } ${dragOver?.type === 'item' && dragOver.id === item.href ? 'border-t-2 border-primary' : ''
          }`}
        style={{ cursor: isDraggable ? 'move' : 'pointer' }}
      >
        {isActive && (
          <span className="absolute left-2 top-1/2 transform -translate-y-1/2 w-1.5 h-1.5 bg-white rounded-full" />
        )}
        {isDraggable && (
          <GripVertical className={`h-3 w-3 flex-shrink-0 ${isActive ? 'text-white/70' : 'text-muted-foreground'}`} />
        )}
        <Icon className={`h-4 w-4 flex-shrink-0 transition-transform group-hover:scale-110 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`} />

        <span className={`text-sm flex-1 truncate`}>
          {item.label}
        </span>

        {item.badge && (
          <span className="text-xs bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 px-1.5 py-0.5 rounded-full border border-yellow-200 dark:border-yellow-900">
            {item.badge}
          </span>
        )}
        {item.isAddon && (
          <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded ml-2">Add-on</span>
        )}
      </Link>
    );
  };

  // --- Main Render ---

  const sidebarContentProps: SidebarContentProps = {
    categories,
    isCollapsed,
    onToggleCollapse,
    isMobileOpen,
    onMobileClose,
    customization,
    user,
    handleSignOut,
    onSearch,
    searchQuery,
    pathname,
    expandedCategories,
    setExpandedCategories,
    renderCategory,
    navRef
  };

  return (
    <>
      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={onMobileClose}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-[280px] z-50 lg:hidden shadow-xl"
            >
              <SidebarContent {...sidebarContentProps} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-all duration-300 ease-in-out relative h-screen sticky top-0`}
        style={{ width: isCollapsed ? customization.collapsedWidth : customization.expandedWidth }}
      >
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          <SidebarContent {...sidebarContentProps} />
        </div>

        {/* Collapse Toggle */}
        <button
          onClick={onToggleCollapse}
          className="absolute -right-3 top-20 bg-background border border-border rounded-full p-1.5 shadow-lg hover:bg-accent hover:text-accent-foreground transition-colors z-10 flex items-center justify-center text-muted-foreground"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </aside>
    </>
  );
}
