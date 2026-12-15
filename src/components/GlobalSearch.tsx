'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
    Search, X, LayoutDashboard, FileText, Users, DollarSign, Package,
    BarChart3, Settings, Bot, Zap, Wallet, TrendingUp, MessageSquare,
    Plug, Store, Calendar, Shield, User, HelpCircle, Activity,
    ShoppingCart, FolderKanban, StickyNote, Folder, Mail, Handshake,
    GraduationCap, MapPin, Briefcase, Building2, Receipt, ArrowRight,
} from 'lucide-react';
import { db } from '@/firebase';
import { collection, getDocs, query as firestoreQuery, limit } from 'firebase/firestore';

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
    { label: 'Projects', href: '/projects', icon: FolderKanban, category: 'Pages', keywords: ['project', 'kanban', 'task', 'board'] },
    { label: 'Notes', href: '/notes', icon: StickyNote, category: 'Pages', keywords: ['note', 'memo', 'write'] },
    // --- AI ---
    // --- Integrations ---
    { label: 'Integrations', href: '/settings/integrations', icon: Plug, category: 'Settings', keywords: ['integration', 'api', 'connect', 'third-party'] },
    // --- Settings ---
    { label: 'Settings', href: '/settings', icon: Settings, category: 'Settings', keywords: ['settings', 'config', 'configure', 'preference'] },
    { label: 'Profile Settings', href: '/settings/profile', icon: User, category: 'Settings', keywords: ['profile', 'avatar', 'name', 'bio'] },
    { label: 'Security Settings', href: '/settings/security', icon: Shield, category: 'Settings', keywords: ['security', 'password', 'two-factor', '2fa', 'auth'] },
    { label: 'Notifications Settings', href: '/settings/notifications', icon: MessageSquare, category: 'Settings', keywords: ['notification', 'alert', 'reminder', 'email'] },
    { label: 'Support', href: '/support', icon: HelpCircle, category: 'Help', keywords: ['help', 'support', 'guide', 'faq', 'docs'] },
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

const searchCollections = ['clients', 'invoices', 'inventory', 'expenses', 'suppliers'] as const;

function readSearchDocuments(workspaceId: string) {
    let complete = true;
    return Promise.all(searchCollections.map(async name => {
        try {
            const ref = collection(db, 'users', workspaceId, name);
            return (await getDocs(firestoreQuery(ref, limit(20)))).docs;
        } catch (error) {
            complete = false;
            console.warn('Could not search collection:', name, error);
            return [];
        }
    })).then(docs => ({ docs, complete }));
}

interface GlobalSearchProps {
    className?: string;
    placeholder?: string;
    isMobile?: boolean;
    workspaceId: string;
}

export function GlobalSearch({ className = '', placeholder = 'Search anything (clients, invoices, inventory...)', isMobile = false, workspaceId }: GlobalSearchProps) {
    const router = useRouter();
    const [query, setQuery] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const [dynamicResults, setDynamicResults] = useState<SearchResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const searchCache = useRef<{
        workspaceId: string;
        expires: number;
        request: ReturnType<typeof readSearchDocuments>;
    } | null>(null);

    useEffect(() => {
        return () => { searchCache.current = null; };
    }, [workspaceId, isOpen]);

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

    useEffect(() => {
        setDynamicResults([]);
        setIsSearching(false);
        const searchQ = query.trim().toLowerCase();
        if (!searchQ) searchCache.current = null;
        if (searchQ.length < 2 || !isOpen) return;

        let active = true;
        const cached = searchCache.current;
        const reuse = cached?.workspaceId === workspaceId && cached.expires > Date.now();
        const timeout = setTimeout(async () => {
            setIsSearching(true);
            try {
                let entry = searchCache.current;
                if (!entry || entry.workspaceId !== workspaceId || entry.expires <= Date.now()) {
                    entry = { workspaceId, expires: Date.now() + 15000, request: readSearchDocuments(workspaceId) };
                    searchCache.current = entry;
                }
                const { docs, complete } = await entry.request;
                if (!complete && searchCache.current === entry) searchCache.current = null;
                const [clients, invoices, inventory, expenses, suppliers] = docs;
                if (!active) return;
                const newDynamicResults: SearchResult[] = [];

                // 1. Search Clients
                clients.forEach(doc => {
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
                invoices.forEach(doc => {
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
                inventory.forEach(doc => {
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
                expenses.forEach(doc => {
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
                suppliers.forEach(doc => {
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
            } catch (error) {
                console.error('Dynamic search error:', error);
            } finally {
                if (active) setIsSearching(false);
            }
        }, reuse ? 0 : 160);

        return () => {
            active = false;
            clearTimeout(timeout);
        };
    }, [query, isOpen, workspaceId]);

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
        <div className={`lg:relative ${className}`}>
            {/* Input */}
            <div className="relative group">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={e => { setQuery(e.target.value); setIsOpen(true); }}
                    onFocus={() => setIsOpen(true)}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    aria-label="Search workspace"
                    className="h-11 w-full rounded-lg border border-border bg-muted/40 pl-9 pr-10 text-base lg:h-10 lg:text-sm placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:ring-2 focus:ring-emerald-600/40 lg:pr-16"
                />
                {isSearching && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                )}
                {query && !isSearching && (
                    <button
                        aria-label="Clear search"
                        onClick={() => { setQuery(''); setIsOpen(false); inputRef.current?.focus(); }}
                        className="absolute right-0.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:right-2 lg:size-7"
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
                    className="absolute inset-x-2.5 top-full z-50 mt-2 max-h-[min(420px,50dvh)] overflow-y-auto overscroll-contain rounded-xl border border-border bg-card shadow-2xl lg:inset-x-0"
                >
                    {flatResults.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
                            <Search className="h-8 w-8 opacity-30" />
                            <p className="max-w-full break-words px-4 text-center text-sm">No results for <span className="font-medium text-foreground">"{query}"</span></p>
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
