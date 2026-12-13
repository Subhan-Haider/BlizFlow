'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import globalSettingsService, { GlobalSettings } from '@/services/globalSettingsService';

interface BrandLogoProps {
    size?: 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
    link?: boolean;
    href?: string;
    showText?: boolean;
    animate?: boolean;
    clickableLogo?: boolean;
    clickableText?: boolean;
    theme?: 'light' | 'dark' | 'auto';
}

// Update this version string whenever you change the logo file to bust browser caches
const LOGO_VERSION = 'emerald';

export function BrandLogo({
    size = 'md',
    className = '',
    link = false,
    href = '/dashboard',
    animate = true,
    clickableLogo = false,
    theme = 'auto',
}: BrandLogoProps) {
    const [settings, setSettings] = React.useState<GlobalSettings>(globalSettingsService.getCurrentSettings());

    React.useEffect(() => {
        const unsubscribe = globalSettingsService.subscribe((newSettings) => {
            setSettings(newSettings);
        });
        return unsubscribe;
    }, []);

    const sizes = {
        sm: 36,
        md: 56,
        lg: 80,
        xl: 110,
    };

    const iconSize = sizes[size] ?? sizes.md;

    // Build logo URL with cache-busting version param (local paths only)
    const rawUrl = settings.branding.logoUrl || '/logo.svg';
    const logoUrl = rawUrl.startsWith('/') ? `${rawUrl}${rawUrl.includes('?') ? '&' : '?'}v=${LOGO_VERSION}` : rawUrl;

    const LogoIcon = (
        <motion.div
            className={`relative flex items-center justify-center overflow-hidden select-none shrink-0`}
            style={{ height: iconSize, width: iconSize }}
            {...(animate ? { whileHover: { scale: 1.05 }, whileTap: { scale: 0.95 } } : {})}
        >
            {/* Standard img tag to bypass Next.js image optimizer cache */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={logoUrl}
                alt={settings.branding.appName || 'BlizFlow'}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
        </motion.div>
    );

    if (clickableLogo || link) {
        return (
            <Link
                href={href}
                className={`inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-full ${className}`}
            >
                {LogoIcon}
            </Link>
        );
    }

    return (
        <div className={`inline-flex items-center pointer-events-none select-none ${className}`}>
            {LogoIcon}
        </div>
    );
}
