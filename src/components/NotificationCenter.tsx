'use client';

import { useState, useEffect, useRef } from 'react';
import { Bell, BellOff, X, Check, Trash2, ExternalLink, Loader2, Bot } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import pushNotificationService, { PushNotification } from '@/services/pushNotificationService';
import { useUser } from '@/firebase/auth/use-user';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';

export function NotificationCenter() {
    const { user } = useUser();
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState<PushNotification[]>([]);
    const [loading, setLoading] = useState(true);
    const [unreadCount, setUnreadCount] = useState(0);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!user) return;

        loadNotifications();

        // In a real app, you might want a listener here
        // For now, we'll refresh when opened
    }, [user]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const loadNotifications = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const data = await pushNotificationService.getUserNotifications(user.uid);
            setNotifications(data);
            setUnreadCount(data.filter(n => !n.read).length);
        } catch (error) {
            console.error('Error loading notifications:', error);
        } finally {
            setLoading(false);
        }
    };

    const markAsRead = async (id: string) => {
        try {
            await pushNotificationService.markAsRead(id);
            setNotifications(notifications.map(n =>
                n.id === id ? { ...n, read: true } : n
            ));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    };

    const markAllAsRead = async () => {
        try {
            const unread = notifications.filter(n => !n.read);
            await Promise.all(unread.map(n => pushNotificationService.markAsRead(n.id!)));
            setNotifications(notifications.map(n => ({ ...n, read: true })));
            setUnreadCount(0);
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    const clearAll = async () => {
        // Note: pushNotificationService doesn't have delete but we can hide them or implement it
        // For now, we'll just filter them in UI if we had a delete service
        setNotifications([]);
        setUnreadCount(0);
    };

    const toggleOpen = () => {
        setIsOpen(!isOpen);
        if (!isOpen) {
            loadNotifications();
        }
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={toggleOpen}
                className="relative grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                aria-label={unreadCount ? `Notifications (${unreadCount} unread)` : 'Notifications'}
                aria-expanded={isOpen}
            >
                <Bell aria-hidden="true" className="size-[18px]" />
                <AnimatePresence>
                    {unreadCount > 0 && (
                        <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0 }}
                            className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-0.5 text-[9px] font-semibold text-white ring-2 ring-card"
                        >
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </motion.span>
                    )}
                </AnimatePresence>
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="absolute -right-10 z-50 mt-2 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden sm:right-0 sm:w-96"
                    >
                        <Card className="border-0 shadow-2xl bg-white/95 backdrop-blur-xl rounded-2xl overflow-hidden ring-1 ring-black/5">
                            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-emerald-500/5 pointer-events-none" />

                            <CardHeader className="pb-3 border-b border-gray-100">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Bot className="h-4 w-4 text-blue-500" />
                                        <CardTitle className="text-lg font-bold text-gray-900">Notifications</CardTitle>
                                    </div>
                                    {unreadCount > 0 && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={markAllAsRead}
                                            className="text-xs h-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 font-semibold"
                                        >
                                            Mark all read
                                        </Button>
                                    )}
                                </div>
                            </CardHeader>

                            <CardContent className="p-0 max-h-[480px] overflow-y-auto">
                                {loading ? (
                                    <div className="py-12 flex flex-col items-center justify-center gap-3">
                                        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                                        <p className="text-sm text-gray-500 font-medium">Fetching updates...</p>
                                    </div>
                                ) : notifications.length === 0 ? (
                                    <div className="py-20 text-center px-6">
                                        <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                            <BellOff className="h-8 w-8 text-gray-400" />
                                        </div>
                                        <p className="text-gray-900 font-bold mb-1">All caught up!</p>
                                        <p className="text-gray-500 text-sm">No new notifications at this time.</p>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-gray-100">
                                        {notifications.map((notif) => (
                                            <motion.div
                                                key={notif.id}
                                                layout
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                className={`p-4 hover:bg-gray-50 transition-colors group relative ${!notif.read ? 'bg-blue-50/30' : ''}`}
                                            >
                                                <div className="flex gap-4">
                                                    <div className={`mt-1 h-2 w-2 rounded-full flex-shrink-0 ${!notif.read ? 'bg-blue-500' : 'bg-transparent'}`} />
                                                    <div className="flex-1 min-w-0">
                                                        <h4 className={`text-sm font-bold text-gray-900 mb-1 ${!notif.read ? '' : 'opacity-80'}`}>
                                                            {notif.title}
                                                        </h4>
                                                        <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed mb-2">
                                                            {notif.body}
                                                        </p>
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-tight">
                                                                {notif.createdAt?.toDate ? formatDistanceToNow(notif.createdAt.toDate(), { addSuffix: true }) : 'Recently'}
                                                            </span>
                                                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                {!notif.read && (
                                                                    <button
                                                                        onClick={() => markAsRead(notif.id!)}
                                                                        className="p-1 px-2 text-[10px] font-bold text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100 transition-colors"
                                                                    >
                                                                        Mark as read
                                                                    </button>
                                                                )}
                                                                {notif.url && (
                                                                    <Link
                                                                        href={notif.url}
                                                                        onClick={() => setIsOpen(false)}
                                                                        className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                                                                    >
                                                                        <ExternalLink className="h-4 w-4" />
                                                                    </Link>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>

                            <div className="p-3 border-t border-gray-100 bg-gray-50/50">
                                <Link href="/notifications" onClick={() => setIsOpen(false)}>
                                    <Button variant="ghost" className="w-full h-9 text-xs text-gray-500 font-bold hover:text-blue-600">
                                        View all notifications
                                    </Button>
                                </Link>
                            </div>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
