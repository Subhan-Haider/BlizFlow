'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
    Search, X, LayoutDashboard, FileText, Users, DollarSign, Package,
    BarChart3, Settings, Bot, Zap, Clock, Wallet, TrendingUp, MessageSquare,
    Plug, Store, Calendar, Shield, User, CreditCard, HelpCircle, Activity,
    ShoppingCart, FolderKanban, StickyNote, Folder, Mail, Handshake,
    GraduationCap, MapPin, Briefcase, Building2, Receipt, ArrowRight,
} from 'lucide-react';
import { db } from '@/firebase';
import { collection, getDocs, query as firestoreQuery, limit } from 'firebase/firestore';
import roleService from '@/services/roleService';

// ---- Search index ----
const SEARCH_INDEX = [
    // --- Core ---
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, category: 'Pages', keywords: ['home', 'overview', 'stats'] },
    { label: 'Invoices', href: '/invoices', icon: FileText, category: 'Pages', keywords: ['bill', 'payment', 'invoice'] },
    { label: 'Clients', href: '/clients', icon: Users, category: 'Pages', keywords: ['customer', 'contact', 'client'] },
    { label: 'Reports & Analytics', href: '/reports', icon: BarChart3, category: 'Pages', keywords: ['report', 'analytics', 'chart', 'stats'] },
    // --- Business ---
    { label: 'Expense Tracking', href: '/expenses', icon: DollarSign, category: 'Pages', keywords: ['expense', 'spend', 'cost', 'money'] },
    { label: 'Inventory', href: '/inventory', icon: Package, category: 'Pages', keywords: ['stock', 'product', 'inventory'] },
    { label: 'Point of Sale', href: '/pos', icon: ShoppingCart, category: 'Pages', keywords: ['pos', 'sale', 'register', 'checkout'] },
    { label: 'Business', href: '/business', icon: Building2, category: 'Pages', keywords: ['business', 'company', 'orders'] },
    { label: 'CRM', href: '/crm', icon: Handshake, category: 'Pages', keywords: ['crm', 'leads', 'deals', 'pipeline'] },
    // --- Productivity ---
    { label: 'Productivity', href: '/productivity', icon: Clock, category: 'Pages', keywords: ['time', 'track', 'hours', 'productivity'] },
    { label: 'Projects', href: '/projects', icon: FolderKanban, category: 'Pages', keywords: ['project', 'kanban', 'task', 'board'] },
    { label: 'Notes', href: '/notes', icon: StickyNote, category: 'Pages', keywords: ['note', 'memo', 'write'] },
    { label: 'File Manager', href: '/file-manager', icon: Folder, category: 'Pages', keywords: ['file', 'document', 'upload', 'storage'] },
    // --- AI ---
    { label: 'AI Tools', href: '/ai-tools', icon: Bot, category: 'Pages', keywords: ['ai', 'artificial intelligence', 'assistant', 'automation'] },
    // --- Integrations ---
    { label: 'Integrations', href: '/integrations', icon: Plug, category: 'Pages', keywords: ['integration', 'api', 'connect', 'third-party'] },
    // --- Settings ---
    { label: 'Settings', href: '/settings', icon: Settings, category: 'Settings', keywords: ['settings', 'config', 'configure', 'preference'] },
    { label: 'Profile Settings', href: '/settings/profile', icon: User, category: 'Settings', keywords: ['profile', 'avatar', 'name', 'bio'] },
    { label: 'Security Settings', href: '/settings/security', icon: Shield, category: 'Settings', keywords: ['security', 'password', 'two-factor', '2fa', 'auth'] },
    { label: 'Subscription & Billing', href: '/subscription', icon: CreditCard, category: 'Settings', keywords: ['subscription', 'billing', 'plan', 'upgrade', 'payment'] },
    { label: 'Notifications Settings', href: '/settings/notifications', icon: MessageSquare, category: 'Settings', keywords: ['notification', 'alert', 'reminder', 'email'] },
    { label: 'Help Center', href: '/guides', icon: HelpCircle, category: 'Help', keywords: ['help', 'support', 'guide', 'faq', 'docs'] },
    // --- Admin ---
    { label: 'Admin Panel', href: '/admin', icon: Settings, category: 'Admin', keywords: ['admin', 'manage', 'system', 'panel'] },
];

const CATEGORY_ORDER = ['Pages', 'Clients', 'Invoices', 'Products', 'Expenses', 'Suppliers', 'Settings', 'Help', 'Admin'];

interface SearchResult {
    label: string;
    href: string;
    icon: React.ElementType;
    category: string;
    keywords: string[];
}

interface GlobalSearchProps {
    className?: string;
    placeholder?: string;
    isMobile?: boolean;
    user?: any;
    ownerId?: string;
}

export function GlobalSearch({ className = '', placeholder = 'Search anything (clients, invoices, inventory...)', isMobile = false, user, ownerId }: GlobalSearchProps) {
    const router = useRouter();
    const [query, setQuery] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const [dynamicResults, setDynamicResults] = useState<SearchResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const staticResults: SearchResult[] = query.trim().length < 1 ? [] : SEARCH_INDEX.filter(item => {
        const q = query.toLowerCase();
        return (
            item.label.toLowerCase().includes(q) ||
            item.keywords.some(k => k.includes(q)) ||
            item.category.toLowerCase().includes(q)
        );
    });

    const results = [...staticResults, ...dynamicResults].slice(0, 20);

    // Group results by category
    const grouped = CATEGORY_ORDER.reduce((acc, cat) => {
        const items = results.filter(r => r.category === cat);
        if (items.length > 0) acc[cat] = items;
        return acc;
    }, {} as Record<string, SearchResult[]>);

    const flatResults = Object.values(grouped).flat();

    const navigate = useCallback((href: string) => {
        router.push(href);
        setQuery('');
        setIsOpen(false);
        inputRef.current?.blur();
    }, [router]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (!isOpen || flatResults.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex(i => Math.min(i + 1, flatResults.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex(i => Math.max(i - 1, 0));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (flatResults[activeIndex]) navigate(flatResults[activeIndex].href);
        } else if (e.key === 'Escape') {
            setIsOpen(false);
            setQuery('');
            inputRef.current?.blur();
        }
    };

    // Reset active index when results change
    useEffect(() => { setActiveIndex(0); }, [query, dynamicResults]);

    // Dynamic search logic
    useEffect(() => {
        if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

        if (query.trim().length < 2 || !user) {
            setDynamicResults([]);
            return;
        }

        searchTimeoutRef.current = setTimeout(async () => {
            setIsSearching(true);
            try {
                const effectiveOwnerId = ownerId || (user ? await roleService.getOwnerId(user.uid) || user.uid : null);
                if (!effectiveOwnerId) return;
                
                const searchQ = query.toLowerCase().trim();
                const newDynamicResults: SearchResult[] = [];

                // 1. Search Clients
                const clientsRef = collection(db, 'users', effectiveOwnerId, 'clients');
                const clientsSnap = await getDocs(firestoreQuery(clientsRef, limit(20)));
                clientsSnap.docs.forEach(doc => {
                    const data = doc.data();
                    const name = data.name || data.clientName || '';
                    if (name.toLowerCase().includes(searchQ) || (data.email && data.email.toLowerCase().includes(searchQ))) {
                        newDynamicResults.push({
                            label: name,
                            href: `/clients?id=${doc.id}`,
                            icon: Users,
                            category: 'Clients',
                            keywords: [data.email, data.phone, data.company].filter(Boolean)
                        });
                    }
                });

                // 2. Search Invoices
                const invoicesRef = collection(db, 'users', effectiveOwnerId, 'invoices');
                const invoicesSnap = await getDocs(firestoreQuery(invoicesRef, limit(20)));
                invoicesSnap.docs.forEach(doc => {
                    const data = doc.data();
                    const invNum = data.invoiceNumber || '';
                    const clientName = data.clientName || '';
                    if (invNum.toLowerCase().includes(searchQ) || clientName.toLowerCase().includes(searchQ)) {
                        newDynamicResults.push({
                            label: `Invoice ${invNum} - ${clientName}`,
                            href: `/invoices?id=${doc.id}`,
                            icon: FileText,
                            category: 'Invoices',
                            keywords: [data.status, data.total].filter(Boolean).map(String)
                        });
                    }
                });

                // 3. Search Inventory/Products
                const inventoryRef = collection(db, 'users', effectiveOwnerId, 'inventory');
                const inventorySnap = await getDocs(firestoreQuery(inventoryRef, limit(20)));
                inventorySnap.docs.forEach(doc => {
                    const data = doc.data();
                    const prodName = data.name || '';
                    if (prodName.toLowerCase().includes(searchQ) || (data.sku && data.sku.toLowerCase().includes(searchQ))) {
                        newDynamicResults.push({
                            label: prodName,
                            href: `/inventory?id=${doc.id}`,
                            icon: Package,
                            category: 'Products',
                            keywords: [data.sku, data.category].filter(Boolean)
                        });
                    }
                });

                // 4. Search Expenses
                const expensesRef = collection(db, 'users', effectiveOwnerId, 'expenses');
                const expensesSnap = await getDocs(firestoreQuery(expensesRef, limit(20)));
                expensesSnap.docs.forEach(doc => {
                    const data = doc.data();
                    const desc = data.description || '';
                    if (desc.toLowerCase().includes(searchQ) || (data.category && data.category.toLowerCase().includes(searchQ))) {
                        newDynamicResults.push({
                            label: desc,
                            href: `/expenses?id=${doc.id}`,
                            icon: DollarSign,
                            category: 'Expenses',
                            keywords: [data.category, data.amount].filter(Boolean).map(String)
                        });
                    }
                });

                // 5. Search Suppliers
                const suppliersRef = collection(db, 'users', effectiveOwnerId, 'suppliers');
                const suppliersSnap = await getDocs(firestoreQuery(suppliersRef, limit(20)));
                suppliersSnap.docs.forEach(doc => {
                    const data = doc.data();
                    const sName = data.name || data.supplierName || '';
                    if (sName.toLowerCase().includes(searchQ)) {
                        newDynamicResults.push({
                            label: sName,
                            href: `/business?tab=suppliers&id=${doc.id}`,
                            icon: Building2,
                            category: 'Suppliers',
                            keywords: [data.email, data.phone].filter(Boolean)
                        });
                    }
                });

                setDynamicResults(newDynamicResults);
            } catch (err) {
                console.error('Dynamic search error:', err);
            } finally {
                setIsSearching(false);
            }
        }, 400);
    }, [query, user]);

    // Close on outside click
    useEffect(() => {
        const handle = (e: MouseEvent) => {
            if (
                dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
                inputRef.current && !inputRef.current.contains(e.target as Node)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handle);
        return () => document.removeEventListener('mousedown', handle);
    }, []);

    // Global keyboard shortcut: Ctrl+K / Cmd+K
    useEffect(() => {
        const handle = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                inputRef.current?.focus();
                setIsOpen(true);
            }
        };
        document.addEventListener('keydown', handle);
        return () => document.removeEventListener('keydown', handle);
    }, []);

    let flatIndex = 0;

    return (
        <div className={`relative ${className}`}>
            {/* Input */}
            <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={e => { setQuery(e.target.value); setIsOpen(true); }}
                    onFocus={() => setIsOpen(true)}
                    onKeyDown={handleKeyDown}
                    placeholder={isMobile ? "Search..." : "Search clients, invoices, expenses, inventory, suppliers..."}
                    className={`w-full pl-12 pr-10 py-2.5 bg-secondary/50 border border-transparent focus:bg-background focus:border-input rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-ring/20 placeholder:text-muted-foreground transition-all shadow-sm focus:shadow-md ${isMobile ? 'py-2 pl-10' : ''}`}
                />
                {isSearching && (
                    <div className="absolute right-10 top-1/2 -translate-y-1/2">
                        <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                )}
                {query && !isSearching && (
                    <button
                        onClick={() => { setQuery(''); setIsOpen(false); inputRef.current?.focus(); }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                )}
                {!query && !isMobile && (
                    <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden lg:flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground bg-muted rounded border border-border">
                        ⌘K
                    </kbd>
                )}
            </div>

            {/* Dropdown */}
            {isOpen && query.trim().length > 0 && (
                <div
                    ref={dropdownRef}
                    className="absolute top-full mt-2 left-0 right-0 bg-card border border-border rounded-xl shadow-2xl z-50 overflow-hidden max-h-[420px] overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-150"
                >
                    {flatResults.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
                            <Search className="h-8 w-8 opacity-30" />
                            <p className="text-sm">No results for <span className="font-medium text-foreground">"{query}"</span></p>
                        </div>
                    ) : (
                        <div className="py-1">
                            {Object.entries(grouped).map(([category, items]) => (
                                <div key={category}>
                                    <div className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                                        {category}
                                    </div>
                                    {items.map(item => {
                                        const Icon = item.icon;
                                        const isActive = flatIndex === activeIndex;
                                        const currentIndex = flatIndex++;
                                        return (
                                            <button
                                                key={item.href}
                                                onMouseEnter={() => setActiveIndex(currentIndex)}
                                                onClick={() => navigate(item.href)}
                                                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors group/item ${isActive ? 'bg-primary/10 text-primary' : 'text-foreground hover:bg-accent'}`}
                                            >
                                                <div className={`flex items-center justify-center h-8 w-8 rounded-lg shrink-0 transition-colors ${isActive ? 'bg-primary/15 text-primary' : 'bg-secondary text-muted-foreground group-hover/item:bg-accent-foreground/10'}`}>
                                                    <Icon className="h-4 w-4" />
                                                </div>
                                                <span className="flex-1 truncate font-medium">{item.label}</span>
                                                <ArrowRight className={`h-3.5 w-3.5 shrink-0 transition-opacity ${isActive ? 'opacity-100 text-primary' : 'opacity-0 group-hover/item:opacity-50'}`} />
                                            </button>
                                        );
                                    })}
                                </div>
                            ))}
                            <div className="px-4 py-2 border-t border-border mt-1 flex items-center gap-3 text-[10px] text-muted-foreground">
                                <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 bg-muted rounded border border-border font-mono">↑↓</kbd> navigate</span>
                                <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 bg-muted rounded border border-border font-mono">↵</kbd> open</span>
                                <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 bg-muted rounded border border-border font-mono">esc</kbd> close</span>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
