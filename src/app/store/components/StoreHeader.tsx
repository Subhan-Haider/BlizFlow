'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { ShoppingBag, User, LogOut, Package, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useUser } from '@/firebase/auth/use-user';
import { auth } from '@/firebase';
import { signOut } from 'firebase/auth';
import CustomerLoginDialog from './CustomerLoginDialog';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'framer-motion';

interface StoreHeaderProps {
    ownerId: string;
    storeName: string;
    cartCount: number;
    primaryColor?: string;
    searchTerm?: string;
    onSearchChange?: (val: string) => void;
    showSearch?: boolean;
    logoUrl?: string;
    showName?: boolean;
    slug?: string;
}

export default function StoreHeader({
    ownerId,
    storeName,
    cartCount,
    primaryColor = '#3B82F6',
    searchTerm,
    onSearchChange,
    showSearch = true,
    logoUrl,
    showName = false,
    slug
}: StoreHeaderProps) {
    const { user } = useUser();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = async () => {
        try {
            await signOut(auth);
            setIsMenuOpen(false);
            toast.success('Logged out successfully');
        } catch (error) {
            toast.error('Failed to log out');
        }
    };

    return (
        <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b">
            <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
                {/* Logo/Name */}
                <Link
                    href={`/store/${ownerId}`}
                    className="flex-shrink-0 hover:opacity-80 transition-opacity flex items-center gap-3"
                >
                    {logoUrl && (
                        <img src={logoUrl} alt={storeName} className="h-8 md:h-10 w-auto object-contain" />
                    )}
                    {(showName || !logoUrl) && (
                        <span className="text-lg md:text-xl font-bold truncate max-w-[120px] sm:max-w-[200px] md:max-w-none">
                            {storeName}
                        </span>
                    )}
                </Link>

                {/* Search - Desktop */}
                {showSearch && onSearchChange && (
                    <div className="hidden md:flex items-center flex-grow max-w-md relative">
                        <Search className="absolute left-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search products..."
                            className="pl-10 h-9 bg-muted/50 border-transparent focus-visible:ring-primary"
                            value={searchTerm}
                            onChange={(e) => onSearchChange(e.target.value)}
                        />
                    </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                    {/* User Account */}
                    {user ? (
                        <div className="relative" ref={menuRef}>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="gap-2 px-2"
                                onClick={() => setIsMenuOpen(!isMenuOpen)}
                            >
                                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary" style={{ backgroundColor: `${primaryColor}1A`, color: primaryColor }}>
                                    {user.displayName?.[0] || user.email?.[0] || 'U'}
                                </div>
                                <span className="hidden sm:inline font-medium text-sm">Account</span>
                            </Button>

                            <AnimatePresence>
                                {isMenuOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: 10 }}
                                        className="absolute right-0 mt-2 w-56 bg-white border border-border rounded-lg shadow-lg py-2 z-[60]"
                                    >
                                        <div className="px-4 py-2 border-b border-border mb-1">
                                            <p className="text-sm font-semibold truncate">{user.displayName || 'Customer'}</p>
                                            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                                        </div>
                                        <Link
                                            href={`/store/${ownerId}/order/history`}
                                            className="flex items-center px-4 py-2 text-sm hover:bg-muted transition-colors"
                                            onClick={() => setIsMenuOpen(false)}
                                        >
                                            <Package className="h-4 w-4 mr-2" />
                                            My Orders
                                        </Link>
                                        <div className="border-t border-border my-1" />
                                        <button
                                            onClick={handleLogout}
                                            className="flex items-center w-full px-4 py-2 text-sm text-red-500 hover:bg-red-50 transition-colors"
                                        >
                                            <LogOut className="h-4 w-4 mr-2" />
                                            Logout
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    ) : (
                        <CustomerLoginDialog
                            ownerId={ownerId}
                            trigger={(
                                <Button variant="ghost" size="sm" className="gap-2">
                                    <User className="h-4 w-4" />
                                    <span className="hidden sm:inline">Sign In</span>
                                </Button>
                            )}
                        />
                    )}

                    {/* Cart Button */}
                    <div className="relative">
                        <Link href={slug ? `/store/${ownerId}/${slug}/cart` : '#'}>
                            <Button variant="ghost" size="sm" className="gap-2 px-2">
                                <ShoppingBag className="h-5 w-5" />
                                {cartCount > 0 && (
                                    <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-full" style={{ backgroundColor: primaryColor }}>
                                        {cartCount}
                                    </span>
                                )}
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>

            {/* Mobile Search */}
            {showSearch && onSearchChange && (
                <div className="md:hidden px-4 pb-3">
                    <div className="relative">
                        <Search className="absolute left-3 h-4 w-4 text-muted-foreground top-1/2 -translate-y-1/2" />
                        <Input
                            placeholder="Search products..."
                            className="pl-10 h-9 bg-muted/50 border-transparent focus-visible:ring-primary"
                            value={searchTerm}
                            onChange={(e) => onSearchChange(e.target.value)}
                        />
                    </div>
                </div>
            )}
        </header>
    );
}
